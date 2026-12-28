import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { EngineeringProject } from '@/modules/engineering-lab/types';
import {
  CURRENT_NE555_TEMPLATE_REVISION,
  getUserProjectStorageKey,
  getUserProjectsIndexKey,
  isStaleStarter555Snapshot,
  isUnmodifiedStarter555Snapshot,
  loadUserExplicitProject,
  saveUserExplicitProject,
} from '@/modules/engineering-lab/utils/storage-persistence';

function cloneProject(proj: EngineeringProject): EngineeringProject {
  return JSON.parse(JSON.stringify(proj)) as EngineeringProject;
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('Workspace persistence stale starter upgrade & custom circuit isolation', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    if (typeof window !== 'undefined') {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: memoryStorage,
      });
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('clears pre-365351e unmodified NE555 snapshot and returns null while keeping unrelated keys intact', () => {
    const uid = 'uid_test_123';
    const staleStarter = cloneProject(TEMPLATE_555_ASTABLE);
    // Simulate pre-365351e layout: old coords, missing ic1.width=80, missing wire points, stamped 3D coords
    const ic1 = staleStarter.components.find((c) => c.id === 'ic1')!;
    delete ic1.width;
    delete ic1.height;
    ic1.x = 340;
    ic1.y = 210;
    ic1.x3d = 12;
    ic1.y3d = 8.5;
    ic1.z3d = 0;
    ic1.rot3d = 90;
    ic1.parameters = { ...ic1.parameters, rotY: 90 };

    const r1 = staleStarter.components.find((c) => c.id === 'r1')!;
    r1.rotation = 0;
    r1.x = 180;
    r1.y = 120;

    staleStarter.wires = staleStarter.wires.map((w) => {
      const { points: _pts, ...rest } = w;
      return rest;
    });

    const activeKey = getUserProjectStorageKey(uid);
    const indexKey = getUserProjectsIndexKey(uid);
    const unrelatedProjKey = 'ei_lab_proj_custom_unrelated';
    const unrelatedSiteKey = 'eihouse_theme_pref';

    localStorage.setItem(activeKey, JSON.stringify(staleStarter));
    localStorage.setItem(indexKey, JSON.stringify([{ id: 'proj_custom_unrelated', title: 'Keep Me' }]));
    localStorage.setItem(unrelatedProjKey, JSON.stringify({ id: 'proj_custom_unrelated', components: [], wires: [] }));
    localStorage.setItem(unrelatedSiteKey, 'dark');

    expect(isUnmodifiedStarter555Snapshot(staleStarter)).toBe(true);
    expect(isStaleStarter555Snapshot(staleStarter)).toBe(true);

    const restored = loadUserExplicitProject(uid);
    expect(restored).toBeNull();
    expect(localStorage.getItem(activeKey)).toBeNull();
    expect(localStorage.getItem(indexKey)).not.toBeNull();
    expect(localStorage.getItem(unrelatedProjKey)).not.toBeNull();
    expect(localStorage.getItem(unrelatedSiteKey)).toBe('dark');
  });

  it('preserves NE555 snapshot when even 1 resistor value/parameter is modified', () => {
    const uid = 'uid_mod_res';
    const modified = cloneProject(TEMPLATE_555_ASTABLE);
    const ic1 = modified.components.find((c) => c.id === 'ic1')!;
    delete ic1.width;
    const r1 = modified.components.find((c) => c.id === 'r1')!;
    r1.value = '22kΩ';
    r1.parameters = { ...r1.parameters, resistance: 22000 };

    localStorage.setItem(getUserProjectStorageKey(uid), JSON.stringify(modified));

    expect(isUnmodifiedStarter555Snapshot(modified)).toBe(false);
    expect(isStaleStarter555Snapshot(modified)).toBe(false);

    const restored = loadUserExplicitProject(uid);
    expect(restored).not.toBeNull();
    expect(restored?.components.find((c) => c.id === 'r1')?.parameters.resistance).toBe(22000);
    expect(localStorage.getItem(getUserProjectStorageKey(uid))).not.toBeNull();
  });

  it('preserves NE555 snapshot when a wire is added or removed, or when firmware code is edited', () => {
    const uidWire = 'uid_mod_wire';
    const extraWireProj = cloneProject(TEMPLATE_555_ASTABLE);
    const ic1A = extraWireProj.components.find((c) => c.id === 'ic1')!;
    delete ic1A.width;
    extraWireProj.wires.push({
      id: 'w_custom',
      fromCompId: 'ic1',
      fromPinId: '3',
      toCompId: 'bat1',
      toPinId: 'n',
    });

    localStorage.setItem(getUserProjectStorageKey(uidWire), JSON.stringify(extraWireProj));
    expect(isUnmodifiedStarter555Snapshot(extraWireProj)).toBe(false);
    expect(loadUserExplicitProject(uidWire)?.wires).toHaveLength(17);

    const uidRemovedWire = 'uid_removed_wire';
    const removedWireProj = cloneProject(TEMPLATE_555_ASTABLE);
    removedWireProj.wires.pop();
    localStorage.setItem(getUserProjectStorageKey(uidRemovedWire), JSON.stringify(removedWireProj));
    expect(loadUserExplicitProject(uidRemovedWire)?.wires).toHaveLength(15);

    const uidFirmware = 'uid_mod_fw';
    const editedFirmwareProj = cloneProject(TEMPLATE_555_ASTABLE);
    const ic1B = editedFirmwareProj.components.find((c) => c.id === 'ic1')!;
    delete ic1B.width;
    editedFirmwareProj.firmware.code = `${editedFirmwareProj.firmware.code}\n// custom tweak`;
    localStorage.setItem(getUserProjectStorageKey(uidFirmware), JSON.stringify(editedFirmwareProj));
    expect(loadUserExplicitProject(uidFirmware)?.firmware.code).toContain('// custom tweak');
  });

  it('preserves NE555 snapshot when userEdited is true even without ic1.width=80 or w5.points', () => {
    const uid = 'uid_user_edited';
    const editedLayoutProj = cloneProject(TEMPLATE_555_ASTABLE);
    const ic1 = editedLayoutProj.components.find((c) => c.id === 'ic1')!;
    delete ic1.width;
    editedLayoutProj.wires = editedLayoutProj.wires.map(({ points: _pts, ...rest }) => rest);
    editedLayoutProj.userEdited = true;

    localStorage.setItem(getUserProjectStorageKey(uid), JSON.stringify(editedLayoutProj));

    expect(isUnmodifiedStarter555Snapshot(editedLayoutProj)).toBe(false);
    expect(isStaleStarter555Snapshot(editedLayoutProj)).toBe(false);

    const restored = loadUserExplicitProject(uid);
    expect(restored).not.toBeNull();
    expect(restored?.userEdited).toBe(true);
  });

  it('preserves custom Arduino Uno + OLED SSD1306 projects untouched', () => {
    const uid = 'uid_uno_oled';
    const unoOledProject: EngineeringProject = {
      ...cloneProject(TEMPLATE_555_ASTABLE),
      id: 'proj_uno_oled_i2c',
      title: 'Arduino Uno + SSD1306 I2C Demo',
      components: [
        {
          id: 'uno1',
          type: 'MCU_ARDUINO_UNO',
          designator: 'U1',
          label: 'Arduino Uno R3',
          category: 'active',
          x: 200,
          y: 200,
          rotation: 0,
          value: 'ATmega328P',
          parameters: {},
          pins: [],
          footprint: 'Module',
        },
        {
          id: 'oled1',
          type: 'DISPLAY_OLED_SSD1306',
          designator: 'DISP1',
          label: 'OLED 128x64',
          category: 'active',
          x: 420,
          y: 200,
          rotation: 0,
          value: 'SSD1306',
          parameters: { address: '0x3C' },
          pins: [],
          footprint: 'Module',
        },
      ],
      wires: [
        { id: 'w_sda', fromCompId: 'uno1', fromPinId: 'A4', toCompId: 'oled1', toPinId: 'SDA' },
        { id: 'w_scl', fromCompId: 'uno1', fromPinId: 'A5', toCompId: 'oled1', toPinId: 'SCL' },
      ],
    };

    const saveRes = saveUserExplicitProject(uid, unoOledProject);
    expect(saveRes.saved).toBe(true);

    const restored = loadUserExplicitProject(uid);
    expect(restored).not.toBeNull();
    expect(restored?.id).toBe('proj_uno_oled_i2c');
    expect(restored?.components.map((c) => c.type)).toEqual(['MCU_ARDUINO_UNO', 'DISPLAY_OLED_SSD1306']);
    expect(restored?.wires).toHaveLength(2);
  });

  it('skips freezing unmodified stock NE555 on saveUserExplicitProject and stamps templateRevision on edited saves', () => {
    const uid = 'uid_save_behavior';
    const freshStock = cloneProject(TEMPLATE_555_ASTABLE);
    // Suppose a stale pre-365351e starter was still sitting in storage
    const staleInStorage = cloneProject(TEMPLATE_555_ASTABLE);
    delete staleInStorage.components.find((c) => c.id === 'ic1')!.width;
    localStorage.setItem(getUserProjectStorageKey(uid), JSON.stringify(staleInStorage));

    const resUnmod = saveUserExplicitProject(uid, freshStock);
    expect(resUnmod).toEqual({ saved: false, skippedReason: 'unmodified-starter' });
    expect(localStorage.getItem(getUserProjectStorageKey(uid))).toBeNull();

    const editedStock = cloneProject(TEMPLATE_555_ASTABLE);
    editedStock.userEdited = true;
    const resMod = saveUserExplicitProject(uid, editedStock);
    expect(resMod).toEqual({ saved: true });

    const restored = loadUserExplicitProject(uid);
    expect(restored?.templateRevision).toBe(CURRENT_NE555_TEMPLATE_REVISION);
    expect(restored?.userEdited).toBe(true);
  });

  it('does NOT wipe an existing saved custom/OLED project when skipping an unmodified starter save', () => {
    const uid = 'uid_preserve_custom_on_skip';
    const customOledProject: EngineeringProject = {
      ...cloneProject(TEMPLATE_555_ASTABLE),
      id: 'proj_uno_oled_saved',
      title: 'Saved Uno + OLED Project',
      components: [
        {
          id: 'uno1',
          type: 'MCU_ARDUINO_UNO',
          designator: 'U1',
          label: 'Arduino Uno R3',
          category: 'active',
          x: 200,
          y: 200,
          rotation: 0,
          value: 'ATmega328P',
          parameters: {},
          pins: [],
          footprint: 'Module',
        },
        {
          id: 'oled1',
          type: 'DISPLAY_OLED_SSD1306',
          designator: 'DISP1',
          label: 'OLED 128x64',
          category: 'active',
          x: 420,
          y: 200,
          rotation: 0,
          value: 'SSD1306',
          parameters: { address: '0x3C' },
          pins: [],
          footprint: 'Module',
        },
      ],
      wires: [{ id: 'w_sda', fromCompId: 'uno1', fromPinId: 'A4', toCompId: 'oled1', toPinId: 'SDA' }],
    };

    expect(saveUserExplicitProject(uid, customOledProject).saved).toBe(true);

    // User opens NE555 Astable Demo and presses Save without modifying it
    const freshStock = cloneProject(TEMPLATE_555_ASTABLE);
    const skipRes = saveUserExplicitProject(uid, freshStock);
    expect(skipRes).toEqual({ saved: false, skippedReason: 'unmodified-starter' });

    // Stored OLED project remains 100% intact
    const restored = loadUserExplicitProject(uid);
    expect(restored?.id).toBe('proj_uno_oled_saved');
    expect(restored?.title).toBe('Saved Uno + OLED Project');
  });
});
