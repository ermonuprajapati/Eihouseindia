/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  INDUCTOR_TAXONOMY_ENTRIES,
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
import { CircuitComponent, CircuitWire, EngineeringProject } from '@/modules/engineering-lab/types';
import { getComponentPinLabels } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 2B: Complete 03. Inductors & Magnetic Components Taxonomy (Zero Skipping)', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 307 entries, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 307 taxonomy entries spanning all Sections 01 through 34', () => {
    expect(INDUCTOR_TAXONOMY_ENTRIES.length).toBe(307);

    // Verify all templateIds are unique
    const idSet = new Set<string>();
    for (const entry of INDUCTOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(307);
  });

  // --------------------------------------------------------------------------
  // 2. Uniform Category Assignment
  // --------------------------------------------------------------------------
  it('assigns category25Id = "inductors_transformers" and valid designator prefixes to all 307 entries', () => {
    for (const entry of INDUCTOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('inductors_transformers');
      expect(['L', 'T', 'FB', 'TR', 'WPT', 'M', 'CT']).toContain(entry.designatorPrefix);
      expect(entry.type === 'INDUCTOR' || entry.type === 'TRANSFORMER').toBe(true);
      expect(entry.templateId).toBeTruthy();
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThanOrEqual(2);
    }
  });

  // --------------------------------------------------------------------------
  // 3. Complete Coverage Across Sections 01 through 34
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 34 without skipping', () => {
    // Fixed Inductors (01-09)
    const fixedInductors = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Fixed Inductors');
    expect(fixedInductors.length).toBe(46);
    expect(fixedInductors.filter((e) => e.subType.includes('Wire-Wound')).length).toBe(8);
    expect(fixedInductors.filter((e) => e.subType.includes('Multilayer')).length).toBe(5);
    expect(fixedInductors.filter((e) => e.subType.includes('Thin-Film')).length).toBe(5);
    expect(fixedInductors.filter((e) => e.subType.includes('Molded')).length).toBe(5);
    expect(fixedInductors.filter((e) => e.subType.includes('Flat-Wire')).length).toBe(4);
    expect(fixedInductors.filter((e) => e.subType.includes('Foil-Wound')).length).toBe(4);
    expect(fixedInductors.filter((e) => e.subType.includes('Planar')).length).toBe(5);
    expect(fixedInductors.filter((e) => e.subType.includes('Integrated')).length).toBe(5);
    expect(fixedInductors.filter((e) => e.subType.includes('Toroidal')).length).toBe(5);

    // Core-Based & Special Inductors (10-12)
    const coreSpecial = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Core-Based'));
    expect(coreSpecial.length).toBe(33);
    expect(coreSpecial.filter((e) => e.subType.includes('Adjustable')).length).toBe(8);
    expect(coreSpecial.filter((e) => e.subType.includes('Specialized Power')).length).toBe(10);
    expect(coreSpecial.filter((e) => e.subType.includes('RF and Signal')).length).toBe(15);

    // Chokes & EMI Suppression (13-17)
    const chokes = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Chokes'));
    expect(chokes.length).toBe(35);
    expect(chokes.filter((e) => e.subType.includes('RF Chokes')).length).toBe(5);
    expect(chokes.filter((e) => e.subType.includes('Power Chokes')).length).toBe(8);
    expect(chokes.filter((e) => e.subType.includes('Common-Mode')).length).toBe(8);
    expect(chokes.filter((e) => e.subType.includes('Differential-Mode')).length).toBe(4);
    expect(chokes.filter((e) => e.subType.includes('Ferrite Beads')).length).toBe(10);

    // Coupled Inductors (18-19)
    const coupled = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Coupled'));
    expect(coupled.length).toBe(16);
    expect(coupled.filter((e) => e.subType.includes('Coupled Inductors')).length).toBe(11);
    expect(coupled.filter((e) => e.subType.includes('Dual and Multi-Winding')).length).toBe(5);

    // Transformers (20-26)
    const transformers = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Transformers');
    expect(transformers.length).toBe(92);
    expect(transformers.filter((e) => e.subType.includes('Power Transformers')).length).toBe(20);
    expect(transformers.filter((e) => e.subType.includes('SMPS')).length).toBe(12);
    expect(transformers.filter((e) => e.subType.includes('Pulse and Gate')).length).toBe(9);
    expect(transformers.filter((e) => e.subType.includes('Instrument')).length).toBe(12);
    expect(transformers.filter((e) => e.subType.includes('Audio')).length).toBe(10);
    expect(transformers.filter((e) => e.subType.includes('RF and Communication')).length).toBe(16);
    expect(transformers.filter((e) => e.subType.includes('Special-Purpose')).length).toBe(13);

    // Reactors & Industrial Components (27-29)
    const reactors = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Reactors'));
    expect(reactors.length).toBe(26);

    // Magnetic Core Library (30-34)
    const coreLib = INDUCTOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Magnetic Core Library'));
    expect(coreLib.length).toBe(59);
  });

  // --------------------------------------------------------------------------
  // 4. SMD Pure 0-Drill Enforcement (No 0.0001 Hack)
  // --------------------------------------------------------------------------
  it('enforces exact drillMm === 0 on all SMD inductor pads without 0.0001 hack', () => {
    const smdEntries = INDUCTOR_TAXONOMY_ENTRIES.filter(
      (e) => e.packageType === 'SMD' || e.mountingType === 'SMD'
    );
    expect(smdEntries.length).toBeGreaterThanOrEqual(50);

    for (const entry of smdEntries) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec.mountingType).toBe('SMD');
      expect(spec.pads!.length).toBeGreaterThanOrEqual(2);
      for (const pad of spec.pads!) {
        expect(pad.drillMm).toBe(0);
        expect(pad.drillMm).not.toBe(0.0001);
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. 2-Pin vs Multi-Pin Pinouts & 3D Pin Labels
  // --------------------------------------------------------------------------
  it('correctly defines 2-pin vs multi-pin pinouts and resolves 3D pin labels', () => {
    // 2-pin fixed inductor
    const fixedInd = getTaxonomyEntryById('ind_ww_axial_al0307_1u');
    expect(fixedInd).toBeDefined();
    expect(fixedInd!.pins.length).toBe(2);
    expect(fixedInd!.pins[0].id).toBe('1');
    expect(fixedInd!.pins[1].id).toBe('2');

    const indLabels = getComponentPinLabels({
      id: 'L1',
      type: 'INDUCTOR',
      templateId: 'ind_ww_axial_al0307_1u',
      pins: fixedInd!.pins,
    } as unknown as CircuitComponent);
    expect(indLabels.map((p) => p.label)).toEqual(['1', '2']);

    // 4-pin transformer
    const xfmr = getTaxonomyEntryById('trans_pwr_ei30_230v_12v_2va');
    expect(xfmr).toBeDefined();
    expect(xfmr!.pins.length).toBe(4);

    const xfmrLabels = getComponentPinLabels({
      id: 'T1',
      type: 'TRANSFORMER',
      templateId: 'trans_pwr_ei30_230v_12v_2va',
      pins: xfmr!.pins,
    } as unknown as CircuitComponent);
    expect(xfmrLabels.map((p) => p.label)).toEqual(['PRI 1', 'PRI 2', 'SEC 1', 'SEC 2']);

    // 4-pin Common-Mode Choke
    const cmc = getTaxonomyEntryById('chk_cm_toroid_ac_line_10m_1a5');
    expect(cmc).toBeDefined();
    expect(cmc!.pins.length).toBe(4);

    const cmcLabels = getComponentPinLabels({
      id: 'L_CMC1',
      type: 'INDUCTOR',
      templateId: 'chk_cm_toroid_ac_line_10m_1a5',
      pins: cmc!.pins,
    } as unknown as CircuitComponent);
    expect(cmcLabels.map((p) => p.label)).toEqual(['L1 In', 'L1 Out', 'L2 In', 'L2 Out']);
  });

  // --------------------------------------------------------------------------
  // 6. 3-Library Cascade Integration
  // --------------------------------------------------------------------------
  it('resolves inductor entries seamlessly through the 3-library cascade', () => {
    const entry = getTaxonomyEntryById('ind_ww_radial_pk0810_100u');
    expect(entry).toBeDefined();
    expect(entry?.defaultParams.inductance).toBe(0.0001);

    const inst = createComponentInstance(entry!, 50, 60);
    expect(inst.id).toBeDefined();
    expect(inst.templateId).toBe('ind_ww_radial_pk0810_100u');
    expect(entry?.category25Id).toBe('inductors_transformers');
    expect(inst.type).toBe('INDUCTOR');
    expect(inst.parameters.inductance).toBe(0.0001);

    const categoryEntries = getTaxonomyEntriesByCategory('inductors_transformers');
    expect(categoryEntries.length).toBe(307);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver MNA Simulation with Inductor
  // --------------------------------------------------------------------------
  it('successfully computes MNA simulation for an RL circuit containing an inductor', () => {
    const solver = new CircuitSolver();

    const indEntry = getTaxonomyEntryById('ind_ww_axial_al0307_1u')!;
    const lComp = createComponentInstance(indEntry, 100, 100);
    lComp.id = 'L_DUT';
    lComp.parameters = { inductance: 0.001, dcrOhm: 0.5 };

    const rComp: CircuitComponent = {
      id: 'R1',
      type: 'RESISTOR',
      designator: 'R1',
      label: 'R1',
      value: '100Ω',
      footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
      x: 200,
      y: 100,
      rotation: 0,
      category: 'passive',
      pins: [
        { id: '1', name: '1', x: -10, y: 0, pinType: 'passive' },
        { id: '2', name: '2', x: 10, y: 0, pinType: 'passive' },
      ],
      parameters: { resistance: 100 },
    };

    const vSrc: CircuitComponent = {
      id: 'V1',
      type: 'BATTERY',
      designator: 'V1',
      label: 'V1',
      value: '5V',
      footprint: 'Battery',
      x: 50,
      y: 100,
      rotation: 0,
      category: 'sources',
      pins: [
        { id: 'pos', name: '+', x: 0, y: -10, pinType: 'power' },
        { id: 'neg', name: '-', x: 0, y: 10, pinType: 'power' },
      ],
      parameters: { voltage: 5.0 },
    };

    const gnd: CircuitComponent = {
      id: 'GND1',
      type: 'GROUND',
      designator: 'GND1',
      label: 'GND',
      value: '0V',
      footprint: 'GND',
      x: 50,
      y: 200,
      rotation: 0,
      category: 'sources',
      pins: [{ id: '1', name: 'GND', x: 0, y: 0, pinType: 'power' }],
      parameters: {},
    };

    const wires: CircuitWire[] = [
      { id: 'w1', fromCompId: 'V1', fromPinId: 'pos', toCompId: 'L_DUT', toPinId: '1', color: 'red' },
      { id: 'w2', fromCompId: 'L_DUT', toPinId: '2', toCompId: 'R1', fromPinId: '1', color: 'blue' },
      { id: 'w3', fromCompId: 'R1', fromPinId: '2', toCompId: 'GND1', toPinId: '1', color: 'black' },
      { id: 'w4', fromCompId: 'V1', fromPinId: 'neg', toCompId: 'GND1', toPinId: '1', color: 'black' },
    ];

    const result = solver.step([vSrc, lComp, rComp, gnd], wires, 0.0001);
    expect(result).toBeDefined();
    expect(result.componentStates['L_DUT']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless .eihouse.json Round-trip
  // --------------------------------------------------------------------------
  it('preserves complete inductor taxonomy specifications across .eihouse.json export and re-import', () => {
    const origTmpl = getTaxonomyEntryById('ind_ww_radial_pk0810_100u')!;
    const origComp = createComponentInstance(origTmpl, 150, 250);
    origComp.parameters = {
      ...origComp.parameters,
      inductance: 0.0001,
      dcrOhm: 0.35,
      maxCurrentA: 0.65,
      coreMaterial: 'Ferrite Drum Core',
      partNumber: 'IND_WW-103',
    };

    const project: EngineeringProject = {
      version: '2.0.0',
      id: 'test_proj_inductor',
      title: 'Inductor Taxonomy Test',
      description: 'Test project for 03. Inductors & Magnetic Components taxonomy',
      components: [origComp],
      wires: [],
      probes: [],
      firmware: {
        currentFile: '',
        files: {},
        compilerOutput: '',
        compiling: false,
        flashing: false,
        deviceTarget: 'atmega328p',
      },
      pcb: {
        components: [],
        traces: [],
        vias: [],
        boardWidth: 100,
        boardHeight: 100,
        layers: 2,
        gridSpacing: 1.27,
      },
      instruments: {
        oscilloscope: { enabled: false, channelA: null, channelB: null, timebase: 1e-3, voltsPerDivA: 1, voltsPerDivB: 1 },
        multimeter: { enabled: false, mode: 'voltage', probePositive: null, probeNegative: null },
        logicAnalyzer: { enabled: false, channels: [] },
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as unknown as EngineeringProject;

    const payload = createEihouseProjectPayload(project);
    const restored = parseEihouseProject(JSON.stringify(payload))!;

    expect(restored).not.toBeNull();
    expect(restored.components.length).toBe(1);
    const restoredComp = restored.components[0];
    expect(restoredComp.templateId).toBe('ind_ww_radial_pk0810_100u');
    expect(restoredComp.parameters?.inductance).toBe(0.0001);
    expect(restoredComp.parameters?.dcrOhm).toBe(0.35);
    expect(restoredComp.parameters?.maxCurrentA).toBe(0.65);
    expect(restoredComp.parameters?.coreMaterial).toBe('Ferrite Drum Core');
    expect(restoredComp.parameters?.partNumber).toBe('IND_WW-103');
  });

  // --------------------------------------------------------------------------
  // 9. Every Taxonomy Entry Resolves Physical Spec with pads >= pins
  // --------------------------------------------------------------------------
  it('ensures every inductor taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of INDUCTOR_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec.pads!.length, `${entry.templateId} (${entry.type}) pads count for fp: ${entry.footprint}`).toBeGreaterThanOrEqual(entry.pins.length);
    }
  });
});
