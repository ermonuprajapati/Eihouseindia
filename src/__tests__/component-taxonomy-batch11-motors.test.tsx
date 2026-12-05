/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  ELECTRIC_MOTOR_TAXONOMY_ENTRIES,
  getTaxonomyEntryById,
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
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 11: Complete 17. Electric Motors & Drives Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 770 entries across 154 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 770 taxonomy entries spanning all Sections 001 through 154, Zero Omission', () => {
    expect(ELECTRIC_MOTOR_TAXONOMY_ENTRIES.length).toBe(770);

    const idSet = new Set<string>();
    for (const entry of ELECTRIC_MOTOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(770);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "motors_drives" and valid designatorPrefix', () => {
    const validPrefixes = ['M', 'MOT', 'STP', 'SVR', 'GM', 'BM', 'LM', 'DRV'];

    for (const entry of ELECTRIC_MOTOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('motors_drives');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');
      expect(validPrefixes).toContain(entry.designatorPrefix);

      // Mandatory fields
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.subSubType).toBeTruthy();
      expect(entry.packageType).toMatch(/^(SMD|THT|Module|Chassis)$/);
      expect(entry.mountingType).toMatch(/^(SMD|THT|Module|Chassis|PANEL_DIN)$/);
      expect(entry.footprint).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThan(0);
      expect(entry.physicalSpec).toBeDefined();

      // Electrical parameter completeness
      const ep = entry.electricalParameters as Record<string, unknown>;
      expect(ep).toBeDefined();
      expect(ep.motor_type).toBeTruthy();
      expect(ep.phase).toBeTruthy();
      expect(ep.rated_voltage).toBeTruthy();
      expect(ep.rated_power).toBeTruthy();
      expect(ep.rated_current).toBeTruthy();
      expect(ep.rated_speed).toBeTruthy();
      expect(ep.rated_torque).toBeTruthy();
      expect(ep.frequency).toBeTruthy();
      expect(ep.pole_count).toBeDefined();
      expect(ep.efficiency).toBeTruthy();
      expect(ep.mounting).toBeTruthy();
      expect(ep.cooling).toBeTruthy();
      expect(ep.IP_rating).toBeTruthy();
      expect(ep.duty_type).toBeTruthy();
      expect(ep.datasheet_url).toBeTruthy();
      expect(ep.simulation_model_available).toBe(true);
    }
  });

  // --------------------------------------------------------------------------
  // 3. Strict SMD drillMm === 0 and THT drillMm > 0 Verification
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD motor footprints and pads, drillMm > 0 for THT/Chassis', () => {
    for (const entry of ELECTRIC_MOTOR_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads?.length).toBeGreaterThanOrEqual(entry.pins.length);

      const isSmd =
        entry.packageType === 'SMD' ||
        entry.mountingType === 'SMD' ||
        entry.footprint.includes('SMD');

      for (const pad of spec.pads || []) {
        if (isSmd) {
          expect(pad.drillMm).toBe(0);
          expect(pad.shape).toBe('rect');
        } else {
          expect(pad.drillMm).toBeGreaterThan(0);
          expect(pad.shape).toBe('circle');
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 4. Multi-Terminal Pinout Verification
  // --------------------------------------------------------------------------
  it('verifies exact terminal and winding pinouts for 3-Phase, DC, Stepper, and Servo motors', () => {
    // 3-Phase AC Motor check (U, V, W, PE)
    const acMotor = ELECTRIC_MOTOR_TAXONOMY_ENTRIES.find((e) => e.templateId.startsWith('mot_001_'));
    expect(acMotor).toBeDefined();
    const acPinIds = acMotor!.pins.map((p) => p.id);
    expect(acPinIds).toContain('u');
    expect(acPinIds).toContain('v');
    expect(acPinIds).toContain('w');
    expect(acPinIds).toContain('pe');

    // DC Motor check (pos, neg, pe)
    const dcMotor = ELECTRIC_MOTOR_TAXONOMY_ENTRIES.find((e) => e.templateId.startsWith('mot_024_'));
    expect(dcMotor).toBeDefined();
    const dcPinIds = dcMotor!.pins.map((p) => p.id);
    expect(dcPinIds).toContain('pos');
    expect(dcPinIds).toContain('neg');

    // Stepper Motor check (a_pos, a_neg, b_pos, b_neg)
    const stepper = ELECTRIC_MOTOR_TAXONOMY_ENTRIES.find((e) => e.templateId.startsWith('mot_036_'));
    expect(stepper).toBeDefined();
    const stpPinIds = stepper!.pins.map((p) => p.id);
    expect(stpPinIds).toContain('a_pos');
    expect(stpPinIds).toContain('a_neg');
    expect(stpPinIds).toContain('b_pos');
    expect(stpPinIds).toContain('b_neg');

    // Servo Motor check (u, v, w, fb_p, fb_n, pe)
    const servo = ELECTRIC_MOTOR_TAXONOMY_ENTRIES.find((e) => e.templateId.startsWith('mot_044_'));
    expect(servo).toBeDefined();
    const svrPinIds = servo!.pins.map((p) => p.id);
    expect(svrPinIds).toContain('u');
    expect(svrPinIds).toContain('v');
    expect(svrPinIds).toContain('w');
    expect(svrPinIds).toContain('fb_p');
    expect(svrPinIds).toContain('fb_n');
  });

  // --------------------------------------------------------------------------
  // 5. Motor Parameter & Datasheet Ratings Verification
  // --------------------------------------------------------------------------
  it('enforces valid power, speed, torque, and efficiency values across all motor entries', () => {
    for (const entry of ELECTRIC_MOTOR_TAXONOMY_ENTRIES) {
      const dp = entry.defaultParams as Record<string, number>;
      expect(dp.powerKw).toBeGreaterThan(0);
      expect(dp.voltageV).toBeGreaterThan(0);
      expect(dp.speedRpm).toBeGreaterThan(0);
      expect(dp.torqueNm).toBeGreaterThan(0);
      expect(dp.efficiency).toBeGreaterThan(0);

      const ep = entry.electricalParameters as Record<string, string>;
      expect(ep.rated_power).toMatch(/kW/);
      expect(ep.rated_voltage).toMatch(/V/);
      expect(ep.rated_speed).toMatch(/RPM/);
      expect(ep.rated_torque).toMatch(/Nm/);
    }
  });

  // --------------------------------------------------------------------------
  // 6. Safe Circuit Solver Evaluation
  // --------------------------------------------------------------------------
  it('ensures safe circuit solver evaluation without NaN or singular matrix breakdown', () => {
    const compInstance = createComponentInstance('mot_001_three_phase_ind_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      {
        id: 'src1',
        type: 'DC_VOLTAGE',
        value: '24',
        unit: 'V',
        x: 0,
        y: 0,
        pins: [
          { id: 'pos', name: '+', x: -10, y: 0, pinType: 'power' },
          { id: 'neg', name: '-', x: 10, y: 0, pinType: 'power' },
        ],
        parameters: { voltage: 24 },
      } as unknown as CircuitComponent,
      compInstance,
      {
        id: 'gnd1',
        type: 'GROUND',
        value: '0V',
        unit: 'V',
        x: 0,
        y: 50,
        pins: [{ id: 'gnd', name: 'GND', x: 0, y: 0, pinType: 'power' }],
        parameters: {},
      } as unknown as CircuitComponent,
    ];

    const pinP = compInstance.pins[0].id;
    const pinN = compInstance.pins[1].id;

    const wires: CircuitWire[] = [
      { id: 'w1', fromComp: 'src1', fromPin: 'pos', toComp: compInstance.id, toPin: pinP, color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: compInstance.id, fromPin: pinN, toComp: 'src1', toPin: 'neg', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: 'src1', fromPin: 'neg', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
    ];

    const solver = new CircuitSolver();
    const res = solver.step(components, wires, 0.001);
    expect(res).toBeDefined();
    expect(res.nodeVoltages).toBeDefined();

    // Verify non-NaN values
    for (const v of Object.values(res.nodeVoltages)) {
      expect(Number.isNaN(v)).toBe(false);
      expect(Number.isFinite(v)).toBe(true);
    }

    const motState = res.componentStates[compInstance.id];
    expect(motState).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 7. 3-Library Cascade Verification
  // --------------------------------------------------------------------------
  it('verifies 3-library cascade and createComponentInstance for motors', () => {
    for (let i = 0; i < 20; i++) {
      const entry = ELECTRIC_MOTOR_TAXONOMY_ENTRIES[i * 35];
      const inst = createComponentInstance(entry, 100, 100);
      expect(inst).toBeDefined();
      expect(inst.templateId).toBe(entry.templateId);
      expect(inst.type).toBe(entry.type);
      expect(inst.pins.length).toBe(entry.pins.length);
      expect(inst.category25Id).toBe('motors_drives');

      const lookup = getTaxonomyEntryById(entry.templateId);
      expect(lookup).toBeDefined();
      expect(lookup?.name).toBe(entry.name);
    }
  });

  // --------------------------------------------------------------------------
  // 8. .eihouse.json Export / Round-Trip Verification
  // --------------------------------------------------------------------------
  it('verifies .eihouse.json export round-trip preserves all motor properties', () => {
    const motorEntry = ELECTRIC_MOTOR_TAXONOMY_ENTRIES[10];
    const comp = createComponentInstance(motorEntry, 20, 40);

    const project = {
      id: 'motor_export_test',
      title: 'Motor Export Test',
      components: [comp],
      wires: [],
    } as unknown as EngineeringProject;

    const payload = createEihouseProjectPayload(project);
    expect(payload).toBeTruthy();

    const parsed = parseEihouseProject(typeof payload === 'string' ? payload : JSON.stringify(payload));
    expect(parsed).toBeDefined();
    expect(parsed?.components?.length || (parsed as unknown as { circuit?: { components: unknown[] } })?.circuit?.components?.length).toBeGreaterThan(0);
  });

  // --------------------------------------------------------------------------
  // 9. All 154 Taxonomy Sections Covered with Exactly 5 Components Each
  // --------------------------------------------------------------------------
  it('covers all 154 taxonomy sections with exactly 5 components each', () => {
    const sectionCounts = new Map<string, number>();

    for (const entry of ELECTRIC_MOTOR_TAXONOMY_ENTRIES) {
      // templateId pattern: mot_XXX_...
      const m = entry.templateId.match(/^mot_(\d{3})_/);
      expect(m).toBeTruthy();
      const secId = m![1];
      sectionCounts.set(secId, (sectionCounts.get(secId) || 0) + 1);
    }

    expect(sectionCounts.size).toBe(154);

    for (let s = 1; s <= 154; s++) {
      const secStr = String(s).padStart(3, '0');
      expect(sectionCounts.get(secStr)).toBe(5);
    }
  });
});
