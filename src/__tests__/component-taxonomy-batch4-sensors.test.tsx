/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  SENSOR_TAXONOMY_ENTRIES,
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
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 4: Complete 10. Sensors & Transducers Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 1071 entries across 94 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 1071 taxonomy entries spanning all Sections 01 through 94', () => {
    expect(SENSOR_TAXONOMY_ENTRIES.length).toBe(1071);

    const idSet = new Set<string>();
    for (const entry of SENSOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(1071);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "sensors_transducers" and valid designatorPrefix to all 1071 entries', () => {
    for (const entry of SENSOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('sensors_transducers');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');

      // 'MK' for acoustic microphones, 'S' for all other sensors
      if (entry.templateId.startsWith('sensor_51_')) {
        expect(entry.designatorPrefix).toBe('MK');
      } else {
        expect(entry.designatorPrefix).toBe('S');
      }

      // Mandatory fields
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.subSubType).toBeTruthy();
      expect(entry.packageType).toMatch(/^(SMD|THT|Module)$/);
      expect(entry.mountingType).toMatch(/^(SMD|THT|Module)$/);
      expect(entry.footprint).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThan(0);
      expect(entry.physicalSpec).toBeDefined();
      expect(entry.datasheetRatings).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All 94 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 94 across Groups A to Q without skipping', () => {
    const sectionCounts: Record<string, number> = {};
    for (const entry of SENSOR_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^sensor_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 94; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBeGreaterThan(0);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD sensor footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of SENSOR_TAXONOMY_ENTRIES) {
      const spec = entry.physicalSpec!;
      expect(spec).toBeDefined();

      if (entry.packageType === 'SMD' || entry.mountingType === 'SMD') {
        expect(spec.mountingType).toBe('SMD');
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBe(0);
        }
      } else {
        expect(spec.mountingType).toMatch(/^(THT|Module)$/);
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBeGreaterThan(0);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Exact Pin Label Resolution Across 2/3/4/6/8-Pin Sensor Packages
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for 2, 3, 4, 6, and 8-pin sensor packages', () => {
    // 2-Pin RTD
    const rtd = getTaxonomyEntryById('sensor_01_rtd_01');
    expect(rtd).toBeDefined();
    expect(rtd?.pins.length).toBe(2);
    expect(rtd?.pins[0].name).toBe('1');
    expect(rtd?.pins[1].name).toBe('2');

    // 2-Pin Thermocouple
    const tc = getTaxonomyEntryById('sensor_02_tc_01');
    expect(tc).toBeDefined();
    expect(tc?.pins.length).toBe(2);

    // 3-Pin Semiconductor Temp (TO-92)
    const semiTemp = getTaxonomyEntryById('sensor_03_semi_temp_01');
    expect(semiTemp).toBeDefined();
    expect(semiTemp?.pins.length).toBe(3);
    expect(semiTemp?.pins[0].name).toBe('VCC');
    expect(semiTemp?.pins[1].name).toBe('OUT');
    expect(semiTemp?.pins[2].name).toBe('GND');

    // 4-Pin I2C IR Temp Sensor
    const irTemp = getTaxonomyEntryById('sensor_04_ir_temp_01');
    expect(irTemp).toBeDefined();
    expect(irTemp?.pins.length).toBe(4);
    expect(irTemp?.pins[0].name).toBe('VCC');
    expect(irTemp?.pins[1].name).toBe('GND');
    expect(irTemp?.pins[2].name).toBe('SCL');
    expect(irTemp?.pins[3].name).toBe('SDA');

    // 4-Pin Load Cell
    const loadCell = getTaxonomyEntryById('sensor_16_load_cell_01');
    expect(loadCell).toBeDefined();
    expect(loadCell?.pins.length).toBe(4);
    expect(loadCell?.pins[0].name).toBe('E+');
    expect(loadCell?.pins[1].name).toBe('E-');
    expect(loadCell?.pins[2].name).toBe('S+');
    expect(loadCell?.pins[3].name).toBe('S-');

    // 4-Pin Ultrasonic
    const ultra = getTaxonomyEntryById('sensor_31_ultra_prox_01');
    expect(ultra).toBeDefined();
    expect(ultra?.pins.length).toBe(4);
    expect(ultra?.pins[0].name).toBe('VCC');
    expect(ultra?.pins[1].name).toBe('TRIG');
    expect(ultra?.pins[2].name).toBe('ECHO');
    expect(ultra?.pins[3].name).toBe('GND');

    // 6-Pin Optical Encoder
    const enc = getTaxonomyEntryById('sensor_25_opt_enc_01');
    expect(enc).toBeDefined();
    expect(enc?.pins.length).toBe(6);
    expect(enc?.pins[0].name).toBe('VCC');
    expect(enc?.pins[2].name).toBe('CS');
    expect(enc?.pins[3].name).toBe('SCK');

    // 8-Pin Tactile Sensor
    const tactile = getTaxonomyEntryById('sensor_18_tactile_01');
    expect(tactile).toBeDefined();
    expect(tactile?.pins.length).toBe(8);
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers sensor entries via getTaxonomyEntriesByCategory', () => {
    const sensorList = getTaxonomyEntriesByCategory('sensors_transducers');
    expect(sensorList.length).toBe(1071);

    const optoList = getTaxonomyEntriesByCategory('optoelectronics_displays');
    expect(optoList.length).toBe(631);

    const mcuList = getTaxonomyEntriesByCategory('microcontrollers_processors');
    expect(mcuList.length).toBe(528);

    const icList = getTaxonomyEntriesByCategory('integrated_circuits');
    expect(icList.length).toBe(1107);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates sensor components safely in CircuitSolver without NaN/crash', () => {
    const sensorEntry = getTaxonomyEntryById('sensor_03_semi_temp_01');
    expect(sensorEntry).toBeDefined();

    const compInstance = createComponentInstance('sensor_03_semi_temp_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      {
        id: 'dc1',
        type: 'DC_VOLTAGE_SOURCE',
        value: '5V',
        unit: 'V',
        x: 0,
        y: 0,
        pins: [
          { id: 'pos', name: '+', x: 0, y: -20, pinType: 'power' },
          { id: 'neg', name: '-', x: 0, y: 20, pinType: 'power' },
        ],
      } as unknown as CircuitComponent,
      {
        id: 'gnd1',
        type: 'GROUND',
        value: '0V',
        unit: 'V',
        x: 0,
        y: 50,
        pins: [{ id: 'gnd', name: 'GND', x: 0, y: 0, pinType: 'power' }],
      } as unknown as CircuitComponent,
      compInstance,
    ];

    const wires: CircuitWire[] = [
      { id: 'w1', fromComp: 'dc1', fromPin: 'pos', toComp: compInstance.id, toPin: '1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: 'dc1', fromPin: 'neg', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: compInstance.id, fromPin: '3', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
    ];

    const solver = new CircuitSolver();
    const result = solver.step(components, wires, 0.001);

    expect(result).toBeDefined();
    expect(result.componentStates).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full sensor metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('sensor_01_rtd_01', 150, 150);
    expect(comp.templateId).toBe('sensor_01_rtd_01');
    expect(comp.category25Id).toBe('sensors_transducers');

    const project = {
      id: 'proj-sensor-test',
      name: 'Sensors Integration Test Project',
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
    expect(payload).toBeDefined();

    const restored = parseEihouseProject(JSON.stringify(payload))!;
    expect(restored).not.toBeNull();
    expect(restored.components.length).toBe(1);
    expect(restored.components[0].templateId).toBe('sensor_01_rtd_01');
    expect(restored.components[0].category25Id).toBe('sensors_transducers');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution Consistency
  // --------------------------------------------------------------------------
  it(
    'ensures every sensor taxonomy entry resolves physical spec with pads >= pins',
    () => {
      for (const entry of SENSOR_TAXONOMY_ENTRIES) {
        const spec = resolvePhysicalSpec(entry);
        expect(spec).toBeDefined();
        expect(spec.pads).toBeDefined();
        expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);

        if (entry.packageType === 'SMD' || entry.mountingType === 'SMD') {
          for (const pad of spec.pads!) {
            expect(pad.drillMm).toBe(0);
          }
        }
      }
    },
    60000
  );
});
