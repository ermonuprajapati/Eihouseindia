/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  OPTO_TAXONOMY_ENTRIES,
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

describe('Batch 3C: Complete 09. Optoelectronic Components & Displays Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 631 entries across 64 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 631 taxonomy entries spanning all Sections 01 through 64', () => {
    expect(OPTO_TAXONOMY_ENTRIES.length).toBe(631);

    const idSet = new Set<string>();
    for (const entry of OPTO_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(631);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "optoelectronics_displays" and valid designatorPrefix to all 631 entries', () => {
    for (const entry of OPTO_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('optoelectronics_displays');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');

      // 'D' for LEDs and Lasers, 'U' for Optocouplers, ICs, Displays
      if (entry.type === 'LED' || entry.type === 'IR_EMITTER' || entry.type === 'LASER_DIODE') {
        expect(entry.designatorPrefix).toBe('D');
      } else {
        expect(entry.designatorPrefix).toBe('U');
      }

      // Mandatory fields
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.subSubType).toBeTruthy();
      expect(entry.packageType).toMatch(/^(SMD|THT)$/);
      expect(entry.mountingType).toMatch(/^(SMD|THT)$/);
      expect(entry.footprint).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThan(0);
      expect(entry.physicalSpec).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All 64 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 64 across Groups A to N without skipping', () => {
    const sectionCounts: Record<string, number> = {};
    for (const entry of OPTO_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^opto_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 64; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBeGreaterThan(0);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD opto footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of OPTO_TAXONOMY_ENTRIES) {
      const spec = entry.physicalSpec!;
      expect(spec).toBeDefined();

      if (entry.packageType === 'SMD' || entry.mountingType === 'SMD') {
        expect(spec.mountingType).toBe('SMD');
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBe(0);
        }
      } else {
        expect(spec.mountingType).toBe('THT');
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBeGreaterThan(0);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Pin Label Resolution Across Families
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for LED, Laser, Optocoupler, 7-Segment, and Display packages', () => {
    // LED 3mm
    const led3 = getTaxonomyEntryById('opto_01_red_3mm_tht');
    expect(led3).toBeDefined();
    expect(led3?.pins.length).toBe(2);
    expect(led3?.pins[0].name).toBe('A');
    expect(led3?.pins[1].name).toBe('K');

    // Laser TO-56
    const laser = getTaxonomyEntryById('opto_12_laser_red_650nm_5mw_to18');
    expect(laser).toBeDefined();
    expect(laser?.pins.length).toBe(3);
    expect(laser?.pins.some((p) => p.name === 'LDA')).toBe(true);

    // Optocoupler DIP-4
    const opto4 = getTaxonomyEntryById('opto_16_pc817');
    expect(opto4).toBeDefined();
    expect(opto4?.pins.length).toBe(4);
    expect(opto4?.pins[0].name).toBe('A');
    expect(opto4?.pins[1].name).toBe('K');
    expect(opto4?.pins[2].name).toBe('E');
    expect(opto4?.pins[3].name).toBe('C');

    // 7-Segment Single Digit DIP-10
    const seg1 = getTaxonomyEntryById('opto_34_7seg_0_56_red_ca_1digit');
    expect(seg1).toBeDefined();
    expect(seg1?.pins.length).toBe(10);

    // OLED I2C 4-Pin
    const oled = getTaxonomyEntryById('opto_52_oled_0_91_128x32_ssd1306_i2c');
    expect(oled).toBeDefined();
    expect(oled?.pins.length).toBe(4);
    expect(oled?.pins[0].name).toBe('GND');
    expect(oled?.pins[1].name).toBe('VDD');

    // LCD Header 16-Pin
    const lcd = getTaxonomyEntryById('opto_40_lcd_char_16x2_hd44780_parallel');
    expect(lcd).toBeDefined();
    expect(lcd?.pins.length).toBe(16);
    expect(lcd?.pins[0].name).toBe('VSS');
    expect(lcd?.pins[1].name).toBe('VDD');
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers opto entries via getTaxonomyEntriesByCategory', () => {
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
  it('simulates optoelectronic components safely in CircuitSolver', () => {
    const optoEntry = getTaxonomyEntryById('opto_16_pc817');
    expect(optoEntry).toBeDefined();

    const compInstance = createComponentInstance('opto_16_pc817', 100, 100);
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
      { id: 'w3', fromComp: compInstance.id, fromPin: '2', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
    ];

    const solver = new CircuitSolver();
    const result = solver.step(components, wires, 0.001);

    expect(result).toBeDefined();
    expect(result.componentStates).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full optoelectronic metadata through .eihouse.json export and import', () => {
    const optoEntry = getTaxonomyEntryById('opto_01_red_3mm_tht');
    expect(optoEntry).toBeDefined();

    const comp = createComponentInstance('opto_01_red_3mm_tht', 150, 150);
    expect(comp.templateId).toBe('opto_01_red_3mm_tht');
    expect(comp.footprint).toBe('LED_D3.0mm');

    const project = {
      id: 'proj-opto-test',
      name: 'Optoelectronics Integration Test Project',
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
    expect(restored.components[0].templateId).toBe('opto_01_red_3mm_tht');
    expect(restored.components[0].category25Id).toBe('optoelectronics_displays');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution Consistency
  // --------------------------------------------------------------------------
  it(
    'ensures every opto taxonomy entry resolves physical spec with pads >= pins',
    () => {
      for (const entry of OPTO_TAXONOMY_ENTRIES) {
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
    30000
  );
});
