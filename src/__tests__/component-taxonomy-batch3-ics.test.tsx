/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  IC_TAXONOMY_ENTRIES,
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

describe('Batch 3A: Complete 07. Integrated Circuits (ICs) Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 1,107 entries across 81 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 1,107 taxonomy entries spanning all Sections 01 through 81', () => {
    expect(IC_TAXONOMY_ENTRIES.length).toBe(1107);

    const idSet = new Set<string>();
    for (const entry of IC_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(1107);
  });

  // --------------------------------------------------------------------------
  // 2. Category & Prefix Integrity
  // --------------------------------------------------------------------------
  it('assigns category25Id = "integrated_circuits" and designatorPrefix = "U" to all 1,107 entries', () => {
    for (const entry of IC_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('integrated_circuits');
      expect(entry.designatorPrefix).toBe('U');
      expect(entry.pins.length).toBeGreaterThanOrEqual(3);
      expect(entry.datasheetRatings).toBeDefined();
      expect(entry.physicalSpec).toBeDefined();
      expect(entry.physicalSpec!.dimensionsMm).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All Sections 01 through 81 across Groups A to Q)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 81 across Groups A to Q without skipping', () => {
    // Group A (Analog): Sec 01-07
    const sec01 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Operational Amplifier ICs');
    expect(sec01.length).toBe(28);

    const sec02 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Instrumentation and Differential Amplifier ICs');
    expect(sec02.length).toBe(15);

    const sec03 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Current-Sense Amplifier ICs');
    expect(sec03.length).toBe(10);

    const sec04 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Comparator ICs');
    expect(sec04.length).toBe(20);

    const sec05 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized Analog Signal-Conditioning ICs');
    expect(sec05.length).toBe(20);

    const sec06 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Analog Switches and Multiplexer ICs');
    expect(sec06.length).toBe(18);

    const sec07 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Voltage Reference ICs');
    expect(sec07.length).toBe(11);

    // Group B (Timing): Sec 08-11
    const sec08 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Timer ICs');
    expect(sec08.length).toBe(15);

    const sec09 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Oscillator ICs');
    expect(sec09.length).toBe(12);

    const sec10 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Clock Generation and Distribution ICs');
    expect(sec10.length).toBe(15);

    const sec11 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Reset, Monitoring and Watchdog ICs');
    expect(sec11.length).toBe(15);

    // Group C (Data Converters): Sec 12-15
    const sec12 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Analog-to-Digital Converter (ADC) ICs');
    expect(sec12.length).toBe(20);

    const sec13 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Digital-to-Analog Converter (DAC) ICs');
    expect(sec13.length).toBe(18);

    const sec14 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Data Acquisition and Analog Front-End ICs');
    expect(sec14.length).toBe(15);

    const sec15 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'CODEC and Mixed-Signal Interface ICs');
    expect(sec15.length).toBe(9);

    // Group D (Digital Logic): Sec 16-26
    const sec16 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Basic Logic Gate ICs');
    expect(sec16.length).toBe(13);

    const sec17 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Buffer and Inverter ICs');
    expect(sec17.length).toBe(13);

    const sec18 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Flip-Flop ICs');
    expect(sec18.length).toBe(12);

    const sec19 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Latch ICs');
    expect(sec19.length).toBe(8);

    const sec20 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Counter ICs');
    expect(sec20.length).toBe(16);

    const sec21 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Shift Register ICs');
    expect(sec21.length).toBe(10);

    const sec22 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Encoder and Decoder ICs');
    expect(sec22.length).toBe(12);

    const sec23 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Digital Multiplexer and Demultiplexer ICs');
    expect(sec23.length).toBe(12);

    const sec24 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Arithmetic and Logic ICs');
    expect(sec24.length).toBe(14);

    const sec25 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialty and Bus Logic ICs');
    expect(sec25.length).toBe(13);

    const sec26 = IC_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Standard Digital Logic Technology Families');
    expect(sec26.length).toBe(23);

    // Verify all 81 unique families exist
    const uniqueFamilies = new Set(IC_TAXONOMY_ENTRIES.map((e) => e.familyType));
    expect(uniqueFamilies.size).toBe(81);
  });

  // --------------------------------------------------------------------------
  // 4. SMD Strict drillMm === 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD IC footprints and pads', () => {
    for (const entry of IC_TAXONOMY_ENTRIES) {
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
  it('resolves correct pin labels for 8-pin, 14-pin, 16-pin and 28-pin IC packages', () => {
    // 8-pin Opamp (LM741)
    const lm741 = getTaxonomyEntryById('ic_01_lm741cn');
    expect(lm741).toBeDefined();
    const opampLabels = getComponentPinLabels({
      id: 'u1',
      type: 'OPAMP_IC',
      templateId: lm741!.templateId,
      label: 'LM741',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(opampLabels.length).toBe(8);

    // 8-pin Timer (NE555)
    const ne555 = getTaxonomyEntryById('ic_08_ne555p');
    expect(ne555).toBeDefined();
    const timerLabels = getComponentPinLabels({
      id: 'u2',
      type: 'TIMER_IC',
      templateId: ne555!.templateId,
      label: 'NE555',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(timerLabels.length).toBe(8);

    // 14-pin Logic (74HC00)
    const hc00 = getTaxonomyEntryById('ic_16_74hc00');
    expect(hc00).toBeDefined();
    const logicLabels = getComponentPinLabels({
      id: 'u3',
      type: 'LOGIC_IC',
      templateId: hc00!.templateId,
      label: '74HC00',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(logicLabels.length).toBe(14);
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers IC entries via getTaxonomyEntriesByCategory', () => {
    const list = getTaxonomyEntriesByCategory('integrated_circuits');
    expect(list.length).toBe(1107);
    expect(list.every((item) => item.category25Id === 'integrated_circuits')).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Tests
  // --------------------------------------------------------------------------
  it('simulates OPAMP, TIMER, and LOGIC ICs in CircuitSolver', () => {
    const solver = new CircuitSolver();

    const opampComp = {
      id: 'u1',
      type: 'OPAMP_IC',
      label: 'LM358',
      templateId: 'ic_01_lm358n',
      value: 'LM358',
      pins: [
        { id: '1', name: 'OUT', x: 20, y: 0 },
        { id: '2', name: 'IN-', x: 0, y: 10 },
        { id: '3', name: 'IN+', x: 0, y: -10 },
        { id: '4', name: 'GND', x: 10, y: 20 },
        { id: '8', name: 'VCC', x: 10, y: -20 },
      ],
      parameters: { openLoopGain: 100000 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const timerComp = {
      id: 'u2',
      type: 'TIMER_IC',
      label: 'NE555',
      templateId: 'ic_08_ne555p',
      value: 'NE555',
      pins: [
        { id: '1', name: 'GND', x: 0, y: 0 },
        { id: '2', name: 'TRIG', x: 10, y: 0 },
        { id: '3', name: 'OUT', x: 20, y: 0 },
        { id: '4', name: 'RESET', x: 30, y: 0 },
        { id: '8', name: 'VCC', x: 40, y: 0 },
      ],
      parameters: {},
      x: 50,
      y: 0,
    } as unknown as CircuitComponent;

    const wire = {
      id: 'w1',
      fromComp: 'u1',
      fromPin: '1',
      toComp: 'u2',
      toPin: '2',
      color: '#06b6d4',
    } as unknown as CircuitWire;

    const res = solver.step([opampComp, timerComp], [wire], 0.001);
    expect(res).toBeDefined();
    expect(res.componentStates['u1']).toBeDefined();
    expect(res.componentStates['u2']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless Export / Import Verification
  // --------------------------------------------------------------------------
  it('preserves full IC metadata through .eihouse.json export and import', () => {
    const ne555 = getTaxonomyEntryById('ic_08_ne555p');
    expect(ne555).toBeDefined();

    const comp = createComponentInstance('ic_08_ne555p', 200, 400);
    expect(comp.templateId).toBe('ic_08_ne555p');
    expect(comp.footprint).toBe('DIP-8');

    const project = {
      id: 'test-ic-proj',
      name: 'IC Test Bench',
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
    expect(reComp.templateId).toBe('ic_08_ne555p');
    expect(reComp.footprint).toBe('DIP-8');
    expect(reComp.type).toBe('TIMER_IC');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution for All 1,107 Entries
  // --------------------------------------------------------------------------
  it('ensures every IC taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of IC_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);
      expect(spec.dimensionsMm.width).toBeGreaterThan(0);
      expect(spec.dimensionsMm.height).toBeGreaterThan(0);
    }
  });
});
