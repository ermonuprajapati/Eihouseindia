import { EngineeringProject } from '../types';
import { safeParseProjectJson } from './export-helpers';

export const CURRENT_NE555_TEMPLATE_REVISION = '2026-12-ne555-v2';

export interface LabProjectIndexEntry {
  id: string;
  title: string;
  updatedAt: string;
  componentCount: number;
  wireCount: number;
}

export interface SaveUserExplicitProjectResult {
  saved: boolean;
  skippedReason?: 'unmodified-starter' | 'ssr' | 'error';
}

interface StockStarterComponentSpec {
  type: string;
  value: string;
  parameters: Record<string, number | string | boolean>;
}

const LAYOUT_PARAMETER_KEYS = new Set(['rotY', 'rotX', 'rotZ']);

const STOCK_NE555_COMPONENTS: Record<string, StockStarterComponentSpec> = {
  bat1: {
    type: 'BATTERY',
    value: '9V',
    parameters: { voltage: 9.0, internalResistance: 0.2 },
  },
  gnd1: {
    type: 'GROUND',
    value: '0V',
    parameters: { voltage: 0 },
  },
  ic1: {
    type: 'TIMER_555',
    value: 'NE555P',
    parameters: { vcc: 9.0 },
  },
  r1: {
    type: 'RESISTOR',
    value: '10kΩ',
    parameters: { resistance: 10000, powerRatingW: 0.25, tolerancePercent: 5 },
  },
  r2: {
    type: 'RESISTOR',
    value: '47kΩ',
    parameters: { resistance: 47000, powerRatingW: 0.25, tolerancePercent: 5 },
  },
  c1: {
    type: 'CAPACITOR',
    value: '10µF',
    parameters: { capacitance: 0.00001, voltageRatingV: 25, polarized: true },
  },
  c2: {
    type: 'CAPACITOR',
    value: '10nF',
    parameters: { capacitance: 0.00000001, voltageRatingV: 50, polarized: false },
  },
  r_led: {
    type: 'RESISTOR',
    value: '330Ω',
    parameters: { resistance: 330, powerRatingW: 0.25, tolerancePercent: 5 },
  },
  led1: {
    type: 'LED',
    value: 'Red LED',
    parameters: { color: 'Red', forwardVoltageV: 2.0 },
  },
};

function normalizeWireEndpointPair(
  fromCompId: string,
  fromPinId: string,
  toCompId: string,
  toPinId: string
): string {
  const a = `${fromCompId}:${fromPinId}`;
  const b = `${toCompId}:${toPinId}`;
  return a <= b ? `${a}<->${b}` : `${b}<->${a}`;
}

const STOCK_NE555_WIRE_PAIRS: readonly string[] = [
  normalizeWireEndpointPair('bat1', 'n', 'gnd1', '1'),
  normalizeWireEndpointPair('bat1', 'p', 'ic1', '8'),
  normalizeWireEndpointPair('ic1', '8', 'ic1', '4'),
  normalizeWireEndpointPair('bat1', 'p', 'r1', '1'),
  normalizeWireEndpointPair('r1', '2', 'ic1', '7'),
  normalizeWireEndpointPair('ic1', '7', 'r2', '1'),
  normalizeWireEndpointPair('r2', '2', 'ic1', '6'),
  normalizeWireEndpointPair('ic1', '6', 'ic1', '2'),
  normalizeWireEndpointPair('ic1', '2', 'c1', '1'),
  normalizeWireEndpointPair('c1', '2', 'gnd1', '1'),
  normalizeWireEndpointPair('ic1', '1', 'gnd1', '1'),
  normalizeWireEndpointPair('ic1', '3', 'r_led', '1'),
  normalizeWireEndpointPair('r_led', '2', 'led1', 'a'),
  normalizeWireEndpointPair('led1', 'k', 'gnd1', '1'),
  normalizeWireEndpointPair('ic1', '5', 'c2', '1'),
  normalizeWireEndpointPair('c2', '2', 'gnd1', '1'),
].sort();

const STOCK_NE555_FIRMWARE_CODE = `// NE555 Hardware Timer Demo
// The 555 generates external clock pulses without software intervention.
// Connect pin 3 to Arduino pin 2 to count external pulse frequency:

volatile unsigned long pulseCount = 0;

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT);
  Serial.println("NE555 Hardware Pulse Counter Initialized.");
}

void loop() {
  int pinState = digitalRead(2);
  Serial.print("Pin 2 Logic Level: ");
  Serial.println(pinState);
  delay(250);
}`.replace(/\r\n/g, '\n').trim();

function extractElectricalParams(
  params: Record<string, unknown> | undefined
): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {};
  if (!params || typeof params !== 'object') return out;
  for (const [k, v] of Object.entries(params)) {
    if (LAYOUT_PARAMETER_KEYS.has(k) || v === undefined) continue;
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

function sameElectricalParams(
  actual: Record<string, unknown> | undefined,
  expected: Record<string, number | string | boolean>
): boolean {
  const cleanActual = extractElectricalParams(actual);
  const actualKeys = Object.keys(cleanActual);
  const expectedKeys = Object.keys(expected);
  if (actualKeys.length !== expectedKeys.length) return false;
  return expectedKeys.every((key) => cleanActual[key] === expected[key]);
}

/**
 * Returns true ONLY when `project` is an unedited snapshot of the stock NE555 starter template
 * (ignoring cosmetic/3D layout properties such as x, y, rotation, width, height, x3d, y3d, z3d, rot3d, rotY,
 * and wire waypoints). Any custom/OLED/Arduino project, `userEdited: true` project, or change to any
 * component/type/value/electrical parameter/wire endpoint/firmware code returns false.
 */
export function isUnmodifiedStarter555Snapshot(project: EngineeringProject | null | undefined): boolean {
  if (!project || typeof project !== 'object') return false;
  if (project.userEdited === true) return false;
  if (project.id !== 'tmpl_555_astable') return false;
  if (!Array.isArray(project.components) || !Array.isArray(project.wires)) return false;

  const expectedCompIds = Object.keys(STOCK_NE555_COMPONENTS);
  if (project.components.length !== expectedCompIds.length) return false;

  const seenCompIds = new Set<string>();
  for (const comp of project.components) {
    if (!comp || typeof comp.id !== 'string' || seenCompIds.has(comp.id)) return false;
    const expected = STOCK_NE555_COMPONENTS[comp.id];
    if (!expected) return false;
    seenCompIds.add(comp.id);
    if (comp.type !== expected.type) return false;
    if (comp.value !== expected.value) return false;
    if (!sameElectricalParams(comp.parameters, expected.parameters)) return false;
  }

  if (project.wires.length !== STOCK_NE555_WIRE_PAIRS.length) return false;
  const actualWirePairs = project.wires
    .map((w) => {
      if (!w || typeof w.fromCompId !== 'string' || typeof w.fromPinId !== 'string' || typeof w.toCompId !== 'string' || typeof w.toPinId !== 'string') {
        return '';
      }
      return normalizeWireEndpointPair(w.fromCompId, w.fromPinId, w.toCompId, w.toPinId);
    })
    .sort();
  for (let i = 0; i < STOCK_NE555_WIRE_PAIRS.length; i++) {
    if (actualWirePairs[i] !== STOCK_NE555_WIRE_PAIRS[i]) return false;
  }

  const normalizedFirmware =
    typeof project.firmware?.code === 'string'
      ? project.firmware.code.replace(/\r\n/g, '\n').trim()
      : '';
  if (normalizedFirmware !== '' && normalizedFirmware !== STOCK_NE555_FIRMWARE_CODE) {
    return false;
  }

  return true;
}

/**
 * Returns true strictly when `project` is an unmodified stock NE555 starter snapshot AND comes from an older
 * template revision (missing `ic1.width === 80`, missing `w5` waypoints, or mismatched `templateRevision`).
 */
export function isStaleStarter555Snapshot(project: EngineeringProject | null | undefined): boolean {
  if (!project || !isUnmodifiedStarter555Snapshot(project)) return false;

  const ic1 = project.components.find((c) => c.id === 'ic1');
  if (!ic1 || ic1.width !== 80) return true;

  const w5Pair = normalizeWireEndpointPair('r1', '2', 'ic1', '7');
  const w5 = project.wires.find(
    (w) =>
      w.id === 'w5' ||
      normalizeWireEndpointPair(w.fromCompId, w.fromPinId, w.toCompId, w.toPinId) === w5Pair
  );
  if (!w5 || !Array.isArray(w5.points) || w5.points.length === 0) return true;

  if (project.templateRevision && project.templateRevision !== CURRENT_NE555_TEMPLATE_REVISION) {
    return true;
  }

  return false;
}

/**
 * Resolves a namespace-isolated localStorage key for the given user.
 * Ensures strict multi-user isolation so different user accounts on the
 * same machine NEVER leak or overwrite each other's circuits.
 */
export function getUserProjectStorageKey(userId: string | null | undefined): string {
  if (userId && typeof userId === 'string' && userId.trim() && userId.trim() !== 'guest') {
    return `eihouse_saved_project_${userId.trim()}`;
  }
  return 'eihouse_saved_project_guest';
}

export function getUserProjectsIndexKey(userId: string | null | undefined): string {
  if (userId && typeof userId === 'string' && userId.trim() && userId.trim() !== 'guest') {
    return `eihouse_projects_index_${userId.trim()}`;
  }
  return 'eihouse_projects_index_guest';
}

/**
 * Persists the user's circuit state ONLY when explicitly saved by the user (Save button / Ctrl+S).
 * Namespaced strictly by the authenticated userId.
 * Refuses to freeze an unmodified stock NE555 starter into the active slot so template updates propagate cleanly.
 */
export function saveUserExplicitProject(
  userId: string | null | undefined,
  project: EngineeringProject
): SaveUserExplicitProjectResult {
  if (typeof window === 'undefined') return { saved: false, skippedReason: 'ssr' };
  try {
    const storageKey = getUserProjectStorageKey(userId);
    if (isUnmodifiedStarter555Snapshot(project)) {
      const existingRaw = localStorage.getItem(storageKey);
      if (existingRaw) {
        try {
          const existingParsed = JSON.parse(existingRaw) as EngineeringProject;
          if (isUnmodifiedStarter555Snapshot(existingParsed)) {
            clearUserExplicitProject(userId);
          }
        } catch {
          // Leave unreadable entries alone
        }
      }
      return { saved: false, skippedReason: 'unmodified-starter' };
    }

    const projectToSave: EngineeringProject = {
      ...project,
      templateRevision:
        project.id === 'tmpl_555_astable'
          ? CURRENT_NE555_TEMPLATE_REVISION
          : project.templateRevision,
    };

    const jsonStr = JSON.stringify(projectToSave);
    localStorage.setItem(storageKey, jsonStr);

    // Also persist under direct project ID for explicit share links
    if (projectToSave.id) {
      localStorage.setItem(`ei_lab_${projectToSave.id}`, jsonStr);
    }

    // Maintain per-user project catalog index
    const indexList = getUserProjectsIndex(userId);
    const existingIdx = indexList.findIndex((item) => item.id === projectToSave.id);
    const entry: LabProjectIndexEntry = {
      id: projectToSave.id,
      title: projectToSave.title,
      updatedAt: new Date().toISOString(),
      componentCount: Array.isArray(projectToSave.components) ? projectToSave.components.length : 0,
      wireCount: Array.isArray(projectToSave.wires) ? projectToSave.wires.length : 0,
    };

    if (existingIdx >= 0) {
      indexList[existingIdx] = entry;
    } else {
      indexList.unshift(entry);
    }
    saveUserProjectsIndex(userId, indexList);
    return { saved: true };
  } catch (err) {
    console.warn('[Storage] Failed to explicitly save project locally:', err);
    return { saved: false, skippedReason: 'error' };
  }
}

/**
 * Loads the last explicitly saved project for the authenticated user.
 * Automatically clears & skips stale unmodified pre-365351e NE555 starter snapshots so users upgrade cleanly
 * to the live TEMPLATE_555_ASTABLE without touching genuine user-edited or custom/OLED circuits.
 */
export function loadUserExplicitProject(userId: string | null | undefined): EngineeringProject | null {
  if (typeof window === 'undefined') return null;
  try {
    const storageKey = getUserProjectStorageKey(userId);
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;

    const parsed = safeParseProjectJson(raw);
    if (parsed && Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
      if (isStaleStarter555Snapshot(parsed)) {
        clearUserExplicitProject(userId);
        return null;
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[Storage] Failed to parse saved project:', err);
  }
  return null;
}

/**
 * Clears ONLY the active saved-workspace key (`eihouse_saved_project_<uid/guest>`) for the specified user,
 * leaving unrelated `ei_lab_*` projects and `eihouse_projects_index_*` intact.
 */
export function clearUserExplicitProject(userId: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  try {
    const storageKey = getUserProjectStorageKey(userId);
    localStorage.removeItem(storageKey);
  } catch {}
}

/**
 * Retrieves the project index list for the specified user.
 */
export function getUserProjectsIndex(userId: string | null | undefined): LabProjectIndexEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const key = getUserProjectsIndexKey(userId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

/**
 * Saves the project index list for the specified user.
 */
export function saveUserProjectsIndex(userId: string | null | undefined, list: LabProjectIndexEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getUserProjectsIndexKey(userId);
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

/**
 * Deletes a project from the specified user's index and storage.
 */
export function deleteUserProject(userId: string | null | undefined, projectId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`ei_lab_${projectId}`);
    const indexList = getUserProjectsIndex(userId);
    const updated = indexList.filter((p) => p.id !== projectId);
    saveUserProjectsIndex(userId, updated);
  } catch {}
}

// Aliases for compatibility
export const saveUserActiveProject = saveUserExplicitProject;
export const loadUserActiveProject = loadUserExplicitProject;
export const clearUserActiveProject = clearUserExplicitProject;
