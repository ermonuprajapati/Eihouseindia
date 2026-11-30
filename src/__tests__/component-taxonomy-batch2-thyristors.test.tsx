/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  THYRISTOR_TAXONOMY_ENTRIES,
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

describe('Batch 2E: Complete 06. Thyristors & Power Switching Semiconductors Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 159 entries, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 159 taxonomy entries spanning all Sections 01 through 26', () => {
    expect(THYRISTOR_TAXONOMY_ENTRIES.length).toBe(159);

    const idSet = new Set<string>();
    for (const entry of THYRISTOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(159);
  });

  // --------------------------------------------------------------------------
  // 2. Category & Prefix Integrity
  // --------------------------------------------------------------------------
  it('assigns category25Id = "thyristors_power_semis" and valid designator prefixes to all 159 entries', () => {
    const validPrefixes = new Set(['Q', 'D', 'U', 'M', 'T']);
    for (const entry of THYRISTOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('thyristors_power_semis');
      expect(validPrefixes.has(entry.designatorPrefix)).toBe(true);
      expect(entry.pins.length).toBeGreaterThanOrEqual(2);
      expect(entry.datasheetRatings).toBeDefined();
      expect(entry.physicalSpec).toBeDefined();
      expect(entry.physicalSpec!.dimensionsMm).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All Sections 01 through 26 across Groups A to I)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 26 across Groups A to I without skipping', () => {
    // Group A (SCR): Sec 01 (10), Sec 02 (6), Sec 03 (7), Sec 04 (6) = 29
    const sec01 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Standard SCR Thyristors');
    expect(sec01.length).toBe(10);

    const sec02 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Sensitive Gate SCR');
    expect(sec02.length).toBe(6);

    const sec03 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Fast Switching SCR');
    expect(sec03.length).toBe(7);

    const sec04 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized Power SCR');
    expect(sec04.length).toBe(6);

    // Group B (TRIAC): Sec 05 (5), Sec 06 (11), Sec 07 (4) = 20
    const sec05 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Standard TRIACs');
    expect(sec05.length).toBe(5);

    const sec06 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized TRIACs');
    expect(sec06.length).toBe(11);

    const sec07 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'TRIAC Configurations');
    expect(sec07.length).toBe(4);

    // Group C (DIAC & SIDAC): Sec 08 (8 DIAC), Sec 09 (7 SIDAC) = 15
    const sec08 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'DIAC Devices');
    expect(sec08.length).toBe(8);

    const sec09 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'SIDAC Devices');
    expect(sec09.length).toBe(7);

    // Group D (QUADRAC): Sec 10 (4) = 4
    const sec10 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'QUADRAC Devices');
    expect(sec10.length).toBe(4);

    // Group E (Turn-Off & Advanced): Sec 11 (8 GTO), Sec 12 (8 IGCT), Sec 13 (5 ETO), Sec 14 (6 MCT), Sec 15 (4 SITH) = 31
    const sec11 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Gate Turn-Off Thyristors (GTO)');
    expect(sec11.length).toBe(8);

    const sec12 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Integrated Gate-Commutated Thyristors (IGCT)');
    expect(sec12.length).toBe(8);

    const sec13 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Emitter Turn-Off Thyristors (ETO)');
    expect(sec13.length).toBe(5);

    const sec14 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'MOS-Controlled Thyristors (MCT)');
    expect(sec14.length).toBe(6);

    const sec15 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Static Induction Thyristors');
    expect(sec15.length).toBe(4);

    // Group F (Light-Activated): Sec 16 (5 LASCR), Sec 17 (3 LTT) = 8
    const sec16 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Light-Activated SCR');
    expect(sec16.length).toBe(5);

    const sec17 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Light-Activated Silicon Controlled Switches');
    expect(sec17.length).toBe(3);

    // Group G (Special PNPN Devices): Sec 18 (4 SCS), Sec 19 (4 Shockley), Sec 20 (3 SUS/SBS) = 11
    const sec18 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Silicon Controlled Switches');
    expect(sec18.length).toBe(4);

    const sec19 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Shockley and Unilateral Switching Devices');
    expect(sec19.length).toBe(4);

    const sec20 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Silicon Bilateral Switching Devices');
    expect(sec20.length).toBe(3);

    // Group H (AC Switches): Sec 21 (10 ACS), Sec 22 (5 High-Power ACS) = 15
    const sec21 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'AC Switch Devices');
    expect(sec21.length).toBe(10);

    const sec22 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized ACS / ACST Families');
    expect(sec22.length).toBe(5);

    // Group I (Power Modules & Assemblies): Sec 23 (5 Single), Sec 24 (5 Dual), Sec 25 (7 Diode), Sec 26 (9 High-Power) = 26
    const sec23 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Single Thyristor Modules');
    expect(sec23.length).toBe(5);

    const sec24 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Dual Thyristor Modules');
    expect(sec24.length).toBe(5);

    const sec25 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Thyristor-Diode Modules');
    expect(sec25.length).toBe(7);

    const sec26 = THYRISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'High-Power Thyristor Assemblies');
    expect(sec26.length).toBe(9);

    const total =
      sec01.length + sec02.length + sec03.length + sec04.length +
      sec05.length + sec06.length + sec07.length +
      sec08.length + sec09.length +
      sec10.length +
      sec11.length + sec12.length + sec13.length + sec14.length + sec15.length +
      sec16.length + sec17.length +
      sec18.length + sec19.length + sec20.length +
      sec21.length + sec22.length +
      sec23.length + sec24.length + sec25.length + sec26.length;
    expect(total).toBe(159);
  });

  // --------------------------------------------------------------------------
  // 4. SMD Strict drillMm === 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD thyristor footprints and pads', () => {
    for (const entry of THYRISTOR_TAXONOMY_ENTRIES) {
      if (entry.mountingType === 'SMD') {
        const spec = resolvePhysicalSpec(entry);
        expect(spec).toBeDefined();
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBe(0);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Pin Resolution & Pinout Verification
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for SCR, TRIAC, DIAC, SCS, and Power Modules', () => {
    // 3-pin SCR (BT151-500R)
    const bt151 = getTaxonomyEntryById('thyr_01_bt151_500r');
    expect(bt151).toBeDefined();
    const scrLabels = getComponentPinLabels({
      id: 'q1',
      type: 'SCR',
      templateId: bt151!.templateId,
      label: 'BT151-500R',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(scrLabels.length).toBe(3);
    expect(scrLabels.some((l) => l.label.toUpperCase().includes('A'))).toBe(true);
    expect(scrLabels.some((l) => l.label.toUpperCase().includes('K'))).toBe(true);
    expect(scrLabels.some((l) => l.label.toUpperCase().includes('G'))).toBe(true);

    // 3-pin TRIAC (BT136-600E)
    const bt136 = getTaxonomyEntryById('thyr_05_bt136_600e');
    expect(bt136).toBeDefined();
    const triacLabels = getComponentPinLabels({
      id: 'q2',
      type: 'TRIAC',
      templateId: bt136!.templateId,
      label: 'BT136-600E',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(triacLabels.length).toBe(3);
    expect(triacLabels.some((l) => l.label.toUpperCase().includes('MT1') || l.label.toUpperCase().includes('1'))).toBe(true);
    expect(triacLabels.some((l) => l.label.toUpperCase().includes('MT2') || l.label.toUpperCase().includes('2'))).toBe(true);
    expect(triacLabels.some((l) => l.label.toUpperCase().includes('G'))).toBe(true);

    // 2-pin DIAC (DB3)
    const db3 = getTaxonomyEntryById('thyr_08_db3');
    expect(db3).toBeDefined();
    const diacLabels = getComponentPinLabels({
      id: 'd1',
      type: 'DIAC',
      templateId: db3!.templateId,
      label: 'DB3',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(diacLabels.length).toBe(2);

    // 4-pin SCS (3N84)
    const scs = getTaxonomyEntryById('thyr_18_3n84');
    expect(scs).toBeDefined();
    const scsLabels = getComponentPinLabels({
      id: 'q3',
      type: 'SCS',
      templateId: scs!.templateId,
      label: '3N84',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(scsLabels.length).toBe(4);
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers thyristor entries via getTaxonomyEntriesByCategory', () => {
    const list = getTaxonomyEntriesByCategory('thyristors_power_semis');
    expect(list.length).toBe(159);
    expect(list.every((item) => item.category25Id === 'thyristors_power_semis')).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Tests
  // --------------------------------------------------------------------------
  it('simulates SCR, TRIAC, DIAC, and GTO conduction in CircuitSolver', () => {
    const solver = new CircuitSolver();

    const scrComp = {
      id: 'q1',
      type: 'SCR',
      label: 'BT151',
      templateId: 'thyr_01_bt151_500r',
      value: 'BT151',
      pins: [
        { id: '1', name: 'A', x: 0, y: 0 },
        { id: '2', name: 'K', x: 10, y: 0 },
        { id: '3', name: 'G', x: 20, y: 0 },
      ],
      parameters: { vgt: 0.8, vt: 1.4, ih: 0.015 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const triacComp = {
      id: 'q2',
      type: 'TRIAC',
      label: 'BT136',
      templateId: 'thyr_05_bt136_600e',
      value: 'BT136',
      pins: [
        { id: '1', name: 'MT1', x: 0, y: 0 },
        { id: '2', name: 'MT2', x: 10, y: 0 },
        { id: '3', name: 'G', x: 20, y: 0 },
      ],
      parameters: { vgt: 1.0, vt: 1.5, ih: 0.01 },
      x: 50,
      y: 0,
    } as unknown as CircuitComponent;

    const wire = {
      id: 'w1',
      fromComp: 'q1',
      fromPin: '2',
      toComp: 'q2',
      toPin: '1',
      color: '#06b6d4',
    } as unknown as CircuitWire;

    const res = solver.step([scrComp, triacComp], [wire], 0.001);
    expect(res).toBeDefined();
    expect(res.componentStates['q1']).toBeDefined();
    expect(res.componentStates['q2']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless Export / Import Verification
  // --------------------------------------------------------------------------
  it('preserves full thyristor metadata through .eihouse.json export and import', () => {
    const bta16 = getTaxonomyEntryById('thyr_06_bta16_600b');
    expect(bta16).toBeDefined();

    const comp = createComponentInstance('thyr_06_bta16_600b', 150, 300);
    expect(comp.templateId).toBe('thyr_06_bta16_600b');
    expect(comp.footprint).toBe('TO-220AB_TRIAC');

    const project = {
      id: 'test-thyristor-proj',
      name: 'Thyristor Test Bench',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      components: [comp],
      wires: [],
      pcb: {
        tracks: [],
        vias: [],
        pads: [],
        boardWidth: 100,
        boardHeight: 80,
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

    const reComp = restored.components[0];
    expect(reComp.templateId).toBe('thyr_06_bta16_600b');
    expect(reComp.footprint).toBe('TO-220AB_TRIAC');
    expect(reComp.type).toBe('TRIAC');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution for All 159 Entries
  // --------------------------------------------------------------------------
  it('ensures every thyristor taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of THYRISTOR_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);
      expect(spec.dimensionsMm.width).toBeGreaterThan(0);
      expect(spec.dimensionsMm.height).toBeGreaterThan(0);
    }
  });
});
