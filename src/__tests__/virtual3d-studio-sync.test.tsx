vi.mock('@/modules/engineering-lab/circuit-engine/taxonomy', () => ({
  MASTER_TAXONOMY_ENTRIES: [],
  getTaxonomyEntryById: () => undefined,
}));

import React, { useState } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { createComponentInstance } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import {
  PITCH_X,
  ROW_Z_MAP,
  START_X,
  areAllPinsInBreadboardHoles,
  snapComponentToSurface,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import { getComponentPinHole, getHoleTieGroup } from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import type { CircuitComponent, CircuitWire, Component3D, Wire3D } from '@/modules/engineering-lab/types';

let latestCanvasProps: {
  components3d: Component3D[];
  wires3d: Wire3D[];
  onUpdateComponent3D: (comp: Component3D) => void;
  onAddWire3D: (wire: Wire3D) => void;
  onDeleteWire3D: (wireId: string) => void;
} | null = null;

vi.mock('@/modules/engineering-lab/studio-3d/Studio3DCanvas', () => ({
  Studio3DCanvas: (props: {
    components3d: Component3D[];
    wires3d: Wire3D[];
    onUpdateComponent3D: (comp: Component3D) => void;
    onAddWire3D: (wire: Wire3D) => void;
    onDeleteWire3D: (wireId: string) => void;
  }) => {
    latestCanvasProps = props;
    return <div data-testid="mock-studio-3d-canvas" />;
  },
}));

vi.mock('@/components/engineering-lab/Shared/UniversalExportMenu', () => ({
  UniversalExportMenu: () => null,
}));

vi.mock('@/modules/engineering-lab/export-engine/universal-exporter', () => ({
  runUniversalExport: vi.fn(),
}));

vi.mock('@/modules/engineering-lab/templates/starter-templates', () => ({
  TEMPLATE_555_ASTABLE: { id: 'tpl_555', name: '555', components: [], wires: [] },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('lucide-react', () => {
  const Icon = (props: Record<string, unknown>) => <svg {...props} />;
  return {
    Box: Icon,
    FilePlus: Icon,
    RefreshCw: Icon,
    Save: Icon,
    RotateCcw: Icon,
    RotateCw: Icon,
    Sliders: Icon,
    FlipHorizontal: Icon,
    Usb: Icon,
    Trash2: Icon,
  };
});

import { Virtual3dStudio, VIRTUAL_3D_STORAGE_KEY } from '@/components/engineering-lab/Panels/Virtual3dStudio';

describe('Virtual3dStudio Bidirectional Auto-Sync (Schematic <-> 3D Studio)', () => {
  beforeEach(() => {
    latestCanvasProps = null;
    try {
      localStorage.removeItem(VIRTUAL_3D_STORAGE_KEY);
    } catch {}
  });

  it('syncs Arduino Uno + OLED (4 wires) 1:1 into seated breadboard holes, follows OLED drags, and reverse-syncs 3D wires to Schematic', () => {
    try {
      localStorage.setItem(
        VIRTUAL_3D_STORAGE_KEY,
        JSON.stringify({ version: '1.2', projectId: 'tmpl_555_astable', components3d: [{ id: 'stale_555', type: 'TIMER_555' }], wires3d: [] })
      );
    } catch {}
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 450, 200, [uno]);
    const initialWires: CircuitWire[] = [
      { id: 'w1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc' },
      { id: 'w2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd' },
      { id: 'w3', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda' },
      { id: 'w4', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl' },
    ];

    let currentSchComps: CircuitComponent[] = [uno, oled];
    let currentSchWires: CircuitWire[] = initialWires;
    const onDeleteWireSpy = vi.fn();

    function Harness() {
      const [comps, setComps] = useState<CircuitComponent[]>([uno, oled]);
      const [wrs, setWrs] = useState<CircuitWire[]>(initialWires);
      currentSchComps = comps;
      currentSchWires = wrs;
      return (
        <Virtual3dStudio
          components={comps}
          wires={wrs}
          selectedCompId={null}
          onAddComponent={(c) => setComps((prev) => [...prev, c])}
          onAddWire={(w) => setWrs((prev) => [...prev, { ...w, id: w.id || `w_${prev.length}` }])}
          onDeleteWire={(wireId) => {
            onDeleteWireSpy(wireId);
            setWrs((prev) => prev.filter((w) => w.id !== wireId));
          }}
          onSyncProjectSnapshot={(nextC, nextW) => {
            setComps(nextC);
            setWrs(nextW);
          }}
          isSimulating={false}
          simulationStates={{}}
          isAuthenticated={true}
        />
      );
    }

    render(<Harness />);
    expect(latestCanvasProps).not.toBeNull();
    try {
      expect(localStorage.getItem(VIRTUAL_3D_STORAGE_KEY)).toBeNull();
    } catch {}
    expect(latestCanvasProps!.components3d.some((c) => c.id === 'stale_555')).toBe(false);

    // 1. OLED is seated inside breadboard 2.54mm holes (never floating outside right edge)
    const oled3d = latestCanvasProps!.components3d.find((c) => c.id === oled.id)!;
    expect(oled3d).toBeDefined();
    expect(Math.abs(oled3d.x3d)).toBeLessThan(80);
    expect(areAllPinsInBreadboardHoles(oled3d.type, oled3d.x3d, oled3d.z3d, 0, 1, oled3d)).toBe(true);

    // 2. All 4 wires are present (never collapsed to 2), each connecting Uno pin -> matching OLED tieGroup
    expect(latestCanvasProps!.wires3d).toHaveLength(4);
    const expectedPairs: Array<{ unoPin: string; oledPin: string }> = [
      { unoPin: '5V', oledPin: 'vcc' },
      { unoPin: 'GND', oledPin: 'gnd' },
      { unoPin: 'A4', oledPin: 'sda' },
      { unoPin: 'A5', oledPin: 'scl' },
    ];
    for (const pair of expectedPairs) {
      const oledHole = getComponentPinHole(oled3d, pair.oledPin)!;
      const oledTg = getHoleTieGroup(oledHole);
      expect(oledTg).toBeTruthy();

      const matchingWire = latestCanvasProps!.wires3d.find(
        (w) =>
          (w.fromPin.compId === uno.id && w.fromPin.pinId === pair.unoPin && w.toPin.compId === 'breadboard') ||
          (w.toPin.compId === uno.id && w.toPin.pinId === pair.unoPin && w.fromPin.compId === 'breadboard')
      );
      expect(matchingWire).toBeDefined();
      const bbHoleId = matchingWire!.fromPin.compId === 'breadboard' ? matchingWire!.fromPin.pinId : matchingWire!.toPin.pinId;
      expect(getHoleTieGroup(bbHoleId)).toBe(oledTg);
      expect(bbHoleId).not.toBe(oledHole);
    }

    // 3. Move OLED to column 42, Row C (top strip): all 4 wires follow OLED's new tieGroups (never jump to left rail)
    const movedOled = snapComponentToSurface(
      { ...oled3d, x3d: START_X + 41 * PITCH_X, z3d: ROW_Z_MAP.C },
      true,
      1,
      true
    );
    act(() => {
      latestCanvasProps!.onUpdateComponent3D(movedOled);
    });

    const oled3dAfter = latestCanvasProps!.components3d.find((c) => c.id === oled.id)!;
    expect(areAllPinsInBreadboardHoles(oled3dAfter.type, oled3dAfter.x3d, oled3dAfter.z3d, 0, 1, oled3dAfter)).toBe(true);
    expect(latestCanvasProps!.wires3d).toHaveLength(4);
    for (const pair of expectedPairs) {
      const newOledHole = getComponentPinHole(oled3dAfter, pair.oledPin)!;
      const newOledTg = getHoleTieGroup(newOledHole)!;
      const matchingWire = latestCanvasProps!.wires3d.find(
        (w) =>
          (w.fromPin.compId === uno.id && w.fromPin.pinId === pair.unoPin) ||
          (w.toPin.compId === uno.id && w.toPin.pinId === pair.unoPin)
      )!;
      const bbHoleId = matchingWire.fromPin.compId === 'breadboard' ? matchingWire.fromPin.pinId : matchingWire.toPin.pinId;
      expect(getHoleTieGroup(bbHoleId)).toBe(newOledTg);
      expect(bbHoleId).not.toContain('rail_');
    }

    // 4. Reverse sync (3D Studio -> Schematic): drawing a wire from Uno D2 to OLED SDA's hole adds a wire in Schematic
    const sdaHole = getComponentPinHole(oled3dAfter, 'sda')!;
    const sdaColNum = sdaHole.match(/col_(\d+)_/)![1];
    act(() => {
      latestCanvasProps!.onAddWire3D({
        id: 'wire3d_manual_d2',
        fromPin: { compId: uno.id, pinId: 'D2' },
        toPin: { compId: 'breadboard', pinId: `bb_col_${sdaColNum}_A` },
        color: '#F97316',
      });
    });

    expect(currentSchComps).toHaveLength(2);
    expect(currentSchWires.some((w) => w.fromPinId === 'D2' || w.toPinId === 'D2')).toBe(true);

    // 5. Deleting a wire in 3D Studio calls parent onDeleteWire(wire.id) directly and updates Schematic + 3D immediately
    const countBeforeDel = currentSchWires.length;
    act(() => {
      latestCanvasProps!.onDeleteWire3D('w4');
    });
    expect(onDeleteWireSpy).toHaveBeenCalledWith('w4');
    expect(currentSchWires).toHaveLength(countBeforeDel - 1);
    expect(currentSchWires.some((w) => w.id === 'w4')).toBe(false);
    expect(latestCanvasProps!.wires3d.some((w) => w.id === 'w4')).toBe(false);
  });
});
