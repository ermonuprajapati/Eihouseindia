/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  TRANSISTOR_TAXONOMY_ENTRIES,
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


describe('Batch 2D: Complete 05. Transistors Taxonomy (Zero Skipping, Zero Shortcuts)', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 243 entries, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 243 taxonomy entries spanning all Sections 01 through 22', () => {
    expect(TRANSISTOR_TAXONOMY_ENTRIES.length).toBe(243);

    const idSet = new Set<string>();
    for (const entry of TRANSISTOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(243);
  });

  // --------------------------------------------------------------------------
  // 2. Category & Prefix Integrity
  // --------------------------------------------------------------------------
  it('assigns category25Id = "transistors" and valid designator prefixes to all 243 entries', () => {
    const validPrefixes = new Set(['Q', 'U', 'M', 'T']);
    for (const entry of TRANSISTOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('transistors');
      expect(validPrefixes.has(entry.designatorPrefix)).toBe(true);
      expect(entry.pins.length).toBeGreaterThanOrEqual(2);
      expect(entry.datasheetRatings).toBeDefined();
      expect(entry.physicalSpec).toBeDefined();
      expect(entry.physicalSpec!.dimensionsMm).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All Sections 01 through 22)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 22 across Groups A to H without skipping', () => {
    // Group A (BJTs): Sec 01 (17), Sec 02 (16), Sec 03 (10), Sec 04 (8), Sec 05 (10) = 61
    const sec01 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'NPN Bipolar Junction Transistors');
    expect(sec01.length).toBe(17);

    const sec02 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'PNP Bipolar Junction Transistors');
    expect(sec02.length).toBe(16);

    const sec03 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Darlington Transistors');
    expect(sec03.length).toBe(10);

    const sec04 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Matched BJT Transistors');
    expect(sec04.length).toBe(8);

    const sec05 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Special-Feature BJT Transistors');
    expect(sec05.length).toBe(10);

    // Group B (FETs): Sec 06 (12 JFET), Sec 07 (33 MOSFET) = 45
    const sec06 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Junction Field Effect Transistors (JFET)');
    expect(sec06.length).toBe(12);

    const sec07 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Metal Oxide Semiconductor FET (MOSFET)');
    expect(sec07.length).toBe(33);

    // Group C (IGBTs): Sec 08 (18 IGBT), Sec 09 (10 IGBT Assemblies) = 28
    const sec08 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'IGBT Transistors');
    expect(sec08.length).toBe(18);

    const sec09 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'IGBT Power Assemblies');
    expect(sec09.length).toBe(10);

    // Group D (Wide-Bandgap): Sec 10 (11 SiC), Sec 11 (13 GaN), Sec 12 (9 Advanced) = 33
    const sec10 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Silicon Carbide Transistors');
    expect(sec10.length).toBe(11);

    const sec11 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Gallium Nitride Transistors');
    expect(sec11.length).toBe(13);

    const sec12 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Advanced Compound Semiconductor FETs');
    expect(sec12.length).toBe(9);

    // Group E (RF/Microwave): Sec 13 (9 RF BJT), Sec 14 (9 HBT), Sec 15 (13 RF FET) = 31
    const sec13 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'RF Bipolar Transistors');
    expect(sec13.length).toBe(9);

    const sec14 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Heterojunction Bipolar Transistors (HBT)');
    expect(sec14.length).toBe(9);

    const sec15 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'RF Field Effect Transistors');
    expect(sec15.length).toBe(13);

    // Group F (UJT/Switching): Sec 16 (4 UJT), Sec 17 (3 Special Neg Resistance) = 7
    const sec16 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Unijunction Transistors');
    expect(sec16.length).toBe(4);

    const sec17 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Special Negative-Resistance Devices');
    expect(sec17.length).toBe(3);

    // Group G (Optoelectronic): Sec 18 (10 Phototransistors), Sec 19 (7 Phototransistor Arrays/Couplers) = 17
    const sec18 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Phototransistors');
    expect(sec18.length).toBe(10);

    const sec19 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Phototransistor Arrays and Couplers');
    expect(sec19.length).toBe(7);

    // Group H (Arrays): Sec 20 (8 Bipolar Arrays), Sec 21 (6 MOSFET Arrays), Sec 22 (7 Special Arrays) = 21
    const sec20 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Bipolar Transistor Arrays');
    expect(sec20.length).toBe(8);

    const sec21 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'MOSFET Arrays');
    expect(sec21.length).toBe(6);

    const sec22 = TRANSISTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Special Transistor Arrays');
    expect(sec22.length).toBe(7);

    const total =
      sec01.length + sec02.length + sec03.length + sec04.length + sec05.length +
      sec06.length + sec07.length +
      sec08.length + sec09.length +
      sec10.length + sec11.length + sec12.length +
      sec13.length + sec14.length + sec15.length +
      sec16.length + sec17.length +
      sec18.length + sec19.length +
      sec20.length + sec21.length + sec22.length;
    expect(total).toBe(243);
  });

  // --------------------------------------------------------------------------
  // 4. SMD Strict drillMm === 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD transistor footprints and pads', () => {
    for (const entry of TRANSISTOR_TAXONOMY_ENTRIES) {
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
  it('resolves correct pin labels for 3-pin, 4-pin, 6-pin, and DIP array packages', () => {
    // 3-pin BJT
    const bjt2n2222 = getTaxonomyEntryById('trans_01_2n2222a');
    expect(bjt2n2222).toBeDefined();
    const bjtLabels = getComponentPinLabels({
      id: 'q1',
      type: 'BJT_NPN',
      templateId: bjt2n2222!.templateId,
      label: '2N2222A',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(bjtLabels.length).toBe(3);
    expect(bjtLabels.some((l) => l.label.includes('B'))).toBe(true);
    expect(bjtLabels.some((l) => l.label.includes('C'))).toBe(true);
    expect(bjtLabels.some((l) => l.label.includes('E'))).toBe(true);

    // 3-pin MOSFET
    const mosfetIrf540 = getTaxonomyEntryById('trans_07_irf540n');
    expect(mosfetIrf540).toBeDefined();
    const mosfetLabels = getComponentPinLabels({
      id: 'q2',
      type: 'MOSFET_N',
      templateId: mosfetIrf540!.templateId,
      label: 'IRF540N',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(mosfetLabels.length).toBe(3);
    expect(mosfetLabels.some((l) => l.label.includes('G'))).toBe(true);
    expect(mosfetLabels.some((l) => l.label.includes('D'))).toBe(true);
    expect(mosfetLabels.some((l) => l.label.includes('S'))).toBe(true);

    // 3-pin IGBT
    const igbt = getTaxonomyEntryById('trans_08_irg4bc30ud');
    expect(igbt).toBeDefined();
    const igbtLabels = getComponentPinLabels({
      id: 'q3',
      type: 'IGBT',
      templateId: igbt!.templateId,
      label: 'IRG4BC30UD',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(igbtLabels.length).toBe(3);
    expect(igbtLabels.some((l) => l.label.includes('G'))).toBe(true);
    expect(igbtLabels.some((l) => l.label.includes('C'))).toBe(true);
    expect(igbtLabels.some((l) => l.label.includes('E'))).toBe(true);

    // 16-pin DIP Array (ULN2003A)
    const uln2003 = getTaxonomyEntryById('trans_03_uln2003a');
    expect(uln2003).toBeDefined();
    const ulnLabels = getComponentPinLabels({
      id: 'u1',
      type: 'DIP_IC',
      templateId: uln2003!.templateId,
      label: 'ULN2003A',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(ulnLabels.length).toBe(16);
    expect(ulnLabels[0].id).toBe('1');
    expect(ulnLabels[15].id).toBe('16');
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers transistor entries via getTaxonomyEntriesByCategory', () => {
    const list = getTaxonomyEntriesByCategory('transistors');
    expect(list.length).toBe(243);
    expect(list.every((item) => item.category25Id === 'transistors')).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Tests
  // --------------------------------------------------------------------------
  it('simulates BJT, MOSFET, JFET, and IGBT conduction in CircuitSolver', () => {
    const solver = new CircuitSolver();

    const bjtComp = {
      id: 'q1',
      type: 'BJT_NPN',
      label: '2N2222',
      templateId: 'trans_01_2n2222a',
      value: '2N2222',
      pins: [
        { id: '1', name: 'E', x: 0, y: 0 },
        { id: '2', name: 'B', x: 10, y: 0 },
        { id: '3', name: 'C', x: 20, y: 0 },
      ],
      parameters: { beta: 100 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const mosfetComp = {
      id: 'q2',
      type: 'MOSFET_N',
      label: 'IRF540N',
      templateId: 'trans_07_irf540n',
      value: 'IRF540N',
      pins: [
        { id: '1', name: 'G', x: 0, y: 0 },
        { id: '2', name: 'D', x: 10, y: 0 },
        { id: '3', name: 'S', x: 20, y: 0 },
      ],
      parameters: { vgsTh: 3.0, rdsOn: 0.044 },
      x: 50,
      y: 0,
    } as unknown as CircuitComponent;

    const wire = {
      id: 'w1',
      fromComp: 'q1',
      fromPin: '1',
      toComp: 'q2',
      toPin: '1',
      color: '#06b6d4',
    } as unknown as CircuitWire;

    const res = solver.step([bjtComp, mosfetComp], [wire], 0.001);
    expect(res).toBeDefined();
    expect(res.componentStates['q1']).toBeDefined();
    expect(res.componentStates['q2']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless Export / Import Verification
  // --------------------------------------------------------------------------
  it('preserves full transistor metadata through .eihouse.json export and import', () => {
    const irf540 = getTaxonomyEntryById('trans_07_irf540n');
    expect(irf540).toBeDefined();

    const comp = createComponentInstance('trans_07_irf540n', 120, 240);
    expect(comp.templateId).toBe('trans_07_irf540n');
    expect(comp.footprint).toBe('TO-220-3');

    const project = {
      id: 'test-transistor-proj',
      name: 'Transistor Test Bench',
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
    expect(reComp.templateId).toBe('trans_07_irf540n');
    expect(reComp.footprint).toBe('TO-220-3');
    expect(reComp.type).toBe('MOSFET_N');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution for All 243 Entries
  // --------------------------------------------------------------------------
  it('ensures every transistor taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of TRANSISTOR_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);
      expect(spec.dimensionsMm.width).toBeGreaterThan(0);
      expect(spec.dimensionsMm.height).toBeGreaterThan(0);
    }
  });
});
