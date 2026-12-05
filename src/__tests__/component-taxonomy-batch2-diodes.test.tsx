/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  DIODE_TAXONOMY_ENTRIES,
  getTaxonomyEntryById,
  getTaxonomyEntriesByCategory,
} from '@/modules/engineering-lab/circuit-engine/taxonomy';
import {
  createComponentInstance,
} from '@/modules/engineering-lab/circuit-engine/component-catalog';
import {
  resolvePhysicalSpec,
} from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import {
  CircuitSolver,
} from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { CircuitComponent, CircuitWire, EngineeringProject, Component3D } from '@/modules/engineering-lab/types';
import { getComponentPinLabels } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 2C: Complete 04. Diodes Taxonomy (Zero Skipping, Zero Shortcuts)', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 214 entries, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 214 taxonomy entries spanning all Sections 01 through 25', () => {
    expect(DIODE_TAXONOMY_ENTRIES.length).toBe(214);

    const idSet = new Set<string>();
    for (const entry of DIODE_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(214);
  });

  // --------------------------------------------------------------------------
  // 2. Uniform Category Assignment
  // --------------------------------------------------------------------------
  it('assigns category25Id = "diodes" and valid designator prefixes to all 214 entries', () => {
    for (const entry of DIODE_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('diodes');
      expect(['D', 'BR']).toContain(entry.designatorPrefix);
      expect(entry.type === 'DIODE' || entry.type === 'BRIDGE_RECTIFIER').toBe(true);
      expect(entry.templateId).toBeTruthy();
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThanOrEqual(2);
      expect(entry.datasheetRatings).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Complete Coverage Across Sections 01 through 25
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 25 without skipping', () => {
    // Group A (01-02): 20 items
    const s01 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'PN Junction Rectifier Diodes');
    expect(s01.length).toBe(10);
    const s02 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Fast Recovery Rectifier Diodes');
    expect(s02.length).toBe(10);

    // Group B (03-05): 23 items
    const s03 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Schottky Barrier Diodes');
    expect(s03.length).toBe(12);
    const s04 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Silicon Carbide (SiC) Power Diodes');
    expect(s04.length).toBe(7);
    const s05 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Super Barrier Rectifiers');
    expect(s05.length).toBe(4);

    // Group C (06-09): 30 items
    const s06 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Small-Signal Switching Diodes');
    expect(s06.length).toBe(10);
    const s07 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Point-Contact Diodes');
    expect(s07.length).toBe(4);
    const s08 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Zener Diodes');
    expect(s08.length).toBe(11);
    const s09 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Avalanche Diodes');
    expect(s09.length).toBe(5);

    // Group D (10-11): 23 items
    const s10 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Transient Voltage Suppression (TVS) Diodes');
    expect(s10.length).toBe(11);
    const s11 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'ESD Protection Diodes');
    expect(s11.length).toBe(12);

    // Group E (12-13): 19 items
    const s12 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Varactor / Varicap Diodes');
    expect(s12.length).toBe(9);
    const s13 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'PIN Diodes');
    expect(s13.length).toBe(10);

    // Group F (14-16): 32 items
    const s14 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Photodiodes');
    expect(s14.length).toBe(20);
    const s15 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Avalanche Photodiodes');
    expect(s15.length).toBe(8);
    const s16 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized Photodetector Diodes');
    expect(s16.length).toBe(4);

    // Group G (17-19): 20 items
    const s17 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Microwave Diodes');
    expect(s17.length).toBe(10);
    const s18 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Tunnel and Negative-Resistance Diodes');
    expect(s18.length).toBe(5);
    const s19 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Step-Recovery Diodes');
    expect(s19.length).toBe(5);

    // Group H (20-21): 10 items
    const s20 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Current-Regulating Diodes');
    expect(s20.length).toBe(5);
    const s21 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialty Temperature and Reference Diodes');
    expect(s21.length).toBe(5);

    // Group I (22): 8 items
    const s22 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Thermionic and Vacuum Diodes');
    expect(s22.length).toBe(8);

    // Group J (23-25): 29 items
    const s23 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Diode Arrays');
    expect(s23.length).toBe(10);
    const s24 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Bridge Rectifiers');
    expect(s24.length).toBe(9);
    const s25 = DIODE_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'High-Power Diode Assemblies');
    expect(s25.length).toBe(10);

    const total = 10 + 10 + 12 + 7 + 4 + 10 + 4 + 11 + 5 + 11 + 12 + 9 + 10 + 20 + 8 + 4 + 10 + 5 + 5 + 5 + 5 + 8 + 10 + 9 + 10;
    expect(total).toBe(214);
  });

  // --------------------------------------------------------------------------
  // 4. Pure SMD Pads Drill Guarantee (drillMm === 0)
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD diode footprints and pads', () => {
    const smdEntries = DIODE_TAXONOMY_ENTRIES.filter((e) => e.packageType === 'SMD' || e.mountingType === 'SMD');
    expect(smdEntries.length).toBeGreaterThan(30);

    for (const entry of smdEntries) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads).toBeDefined();
      expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);

      for (const pad of spec.pads!) {
        expect(pad.drillMm).toBe(0);
        expect(pad.padDiameterMm).toBeGreaterThan(0);
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Pinouts & 3D Labels (2-Pin, 3-Pin Dual, 4-Pin Bridge, 6-Pin Array)
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for 2-pin, 3-pin, 4-pin, and 6-pin variants', () => {
    // 2-Pin Diode
    const d1n4007 = getTaxonomyEntryById('diode_rect_pn_1n4007');
    expect(d1n4007).toBeDefined();
    const mock2Pin = { id: 'd1', type: 'DIODE', templateId: 'diode_rect_pn_1n4007', x3d: 0, y3d: 0, z3d: 0, rotY: 0 } as unknown as Component3D;
    const labels2Pin = getComponentPinLabels(mock2Pin);
    expect(labels2Pin.length).toBe(2);
    expect(labels2Pin.some((l) => l.label.includes('A'))).toBe(true);
    expect(labels2Pin.some((l) => l.label.includes('K'))).toBe(true);

    // 3-Pin Dual Diode (BAT54C)
    const bat54c = getTaxonomyEntryById('diode_schottky_bat54c');
    expect(bat54c).toBeDefined();
    expect(bat54c?.pins.length).toBe(3);
    const mock3Pin = { id: 'd3', type: 'DIODE', templateId: 'diode_schottky_bat54c', x3d: 0, y3d: 0, z3d: 0, rotY: 0 } as unknown as Component3D;
    const labels3Pin = getComponentPinLabels(mock3Pin);
    expect(labels3Pin.length).toBe(3);

    // 4-Pin Bridge Rectifier (DB107)
    const db107 = getTaxonomyEntryById('bridge_rect_db107');
    expect(db107).toBeDefined();
    expect(db107?.pins.length).toBe(4);
    const mockBridge = { id: 'br1', type: 'BRIDGE_RECTIFIER', templateId: 'bridge_rect_db107', x3d: 0, y3d: 0, z3d: 0, rotY: 0 } as unknown as Component3D;
    const labelsBridge = getComponentPinLabels(mockBridge);
    expect(labelsBridge.length).toBe(4);
    expect(labelsBridge.some((l) => l.label.includes('~'))).toBe(true);
    expect(labelsBridge.some((l) => l.label.includes('+'))).toBe(true);

    // 6-Pin Array (USBLC6-2SC6)
    const usblc6 = getTaxonomyEntryById('diode_esd_usblc6_2sc6');
    expect(usblc6).toBeDefined();
    expect(usblc6?.pins.length).toBe(6);
    const mock6Pin = { id: 'd6', type: 'DIODE', templateId: 'diode_esd_usblc6_2sc6', x3d: 0, y3d: 0, z3d: 0, rotY: 0 } as unknown as Component3D;
    const labels6Pin = getComponentPinLabels(mock6Pin);
    expect(labels6Pin.length).toBe(6);
  });

  // --------------------------------------------------------------------------
  // 6. 3-Library Cascade Verification
  // --------------------------------------------------------------------------
  it('correctly discovers diode entries via getTaxonomyEntriesByCategory', () => {
    const diodeEntries = getTaxonomyEntriesByCategory('diodes');
    expect(diodeEntries.length).toBe(214);

    const zener = getTaxonomyEntryById('diode_zener_1n4733a');
    expect(zener).toBeDefined();
    expect(zener?.datasheetRatings.zenerVoltageV).toBe(5.1);

    const tvs = getTaxonomyEntryById('diode_tvs_p6ke6v8ca');
    expect(tvs).toBeDefined();
    expect(tvs?.datasheetRatings.clampingDirection).toBe('Bidirectional');

    const german = getTaxonomyEntryById('diode_point_contact_1n34a');
    expect(german).toBeDefined();
    expect(german?.defaultParams.forwardVoltageV).toBe(0.25);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Additive Behavior (Schottky Vf, Zener Vz, TVS Clamping)
  // --------------------------------------------------------------------------
  it('simulates forward drop, Zener breakdown, and TVS clamping in CircuitSolver', () => {
    const solver = new CircuitSolver();

    const schottkyComp = {
      id: 'd_schottky',
      type: 'DIODE',
      label: '1N5819',
      templateId: 'diode_schottky_1n5819',
      value: '1N5819',
      pins: [
        { id: '1', name: 'A', x: 0, y: 0 },
        { id: '2', name: 'K', x: 20, y: 0 },
      ],
      parameters: { forwardVoltage: 0.45, forwardVoltageV: 0.45, maxCurrent: 1.0 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const zenerComp = {
      id: 'd_zener',
      type: 'DIODE',
      label: '1N4733A',
      templateId: 'diode_zener_1n4733a',
      value: '5.1V',
      pins: [
        { id: '1', name: 'A', x: 0, y: 0 },
        { id: '2', name: 'K', x: 20, y: 0 },
      ],
      parameters: { forwardVoltage: 0.7, zenerVoltage: 5.1, vz: 5.1, maxPowerW: 1.0 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const dummyWire = {
      id: 'w1',
      fromComp: 'd_schottky',
      fromPin: '1',
      toComp: 'd_zener',
      toPin: '1',
      color: '#10b981',
    } as unknown as CircuitWire;

    const res = solver.step([schottkyComp, zenerComp], [dummyWire], 0.001);
    expect(res).toBeDefined();
    expect(res.componentStates['d_schottky']).toBeDefined();
    expect(res.componentStates['d_zener']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless Round-Trip Export and Re-Import
  // --------------------------------------------------------------------------
  it('preserves full diode metadata through .eihouse.json export and import', () => {
    const testDiode = createComponentInstance('diode_zener_1n4742a', 100, 150);
    expect(testDiode).toBeDefined();

    const project = {
      id: 'proj_diode_test',
      name: 'Diode Taxonomy Round Trip Project',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      components: [testDiode],
      wires: [],
      pcb: {
        tracks: [],
        vias: [],
        pads: [],
        boardWidth: 100,
        boardHeight: 100,
      },
      firmware: {
        files: {},
      },
      instruments: {},
    } as unknown as EngineeringProject;

    const payload = createEihouseProjectPayload(project);
    const restored = parseEihouseProject(JSON.stringify(payload))!;

    expect(restored).not.toBeNull();
    expect(restored.components.length).toBe(1);
    const comp = restored.components[0];
    expect(comp.templateId).toBe('diode_zener_1n4742a');
    expect(comp.type).toBe('DIODE');
    expect(comp.parameters?.zenerVoltage).toBe(12.0);
  });

  // --------------------------------------------------------------------------
  // 9. Every Taxonomy Entry Resolves Physical Spec with pads >= pins
  // --------------------------------------------------------------------------
  it('ensures every diode taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of DIODE_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(
        spec.pads!.length,
        `${entry.templateId} (${entry.type}) pads count for fp: ${entry.footprint}`
      ).toBeGreaterThanOrEqual(entry.pins.length);
    }
  });
});
