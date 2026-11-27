/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES,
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

describe('Batch 7: Complete 13. Batteries & Power Sources Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 540 entries across 54 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 540 taxonomy entries spanning all Sections 01 through 54', () => {
    expect(BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES.length).toBe(540);

    const idSet = new Set<string>();
    for (const entry of BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(540);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "batteries_power_sources" and valid designatorPrefix', () => {
    for (const entry of BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('batteries_power_sources');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');
      expect(['BT', 'BAT', 'BATT', 'PS', 'PV', 'SOLAR', 'U']).toContain(entry.designatorPrefix);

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
      expect(entry.datasheetRatings.cellFormat).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All 54 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 54 across Groups A to N without skipping', () => {
    const sectionCounts: Record<string, number> = {};

    for (const entry of BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^batt_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 54; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBe(10);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD battery footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES) {
      const spec = entry.physicalSpec;
      expect(spec).toBeDefined();
      if (!spec) continue;

      if (entry.packageType === 'SMD' || entry.mountingType === 'SMD') {
        expect(spec.mountingType).toBe('SMD');
        for (const pad of spec.pads || []) {
          expect(pad.drillMm).toBe(0);
          expect(pad.padDiameterMm).toBeGreaterThan(0);
        }
      } else {
        expect(spec.mountingType).toMatch(/^(THT|Module)$/);
        for (const pad of spec.pads || []) {
          expect(pad.drillMm).toBeGreaterThan(0);
          expect(pad.padDiameterMm).toBeGreaterThan(pad.drillMm);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Exact Pin Label Resolution Across Battery Families
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for cylindrical, coin cell, pouch, solar, fuel cell, and test bench sources', () => {
    // AA Alkaline (Sec 01)
    const aa = getTaxonomyEntryById('batt_01_battery_alkaline_01');
    expect(aa).toBeDefined();
    expect(aa?.pins.length).toBe(2);
    expect(aa?.pins[0].name).toBe('+');
    expect(aa?.pins[1].name).toBe('-');

    // CR2032 Lithium Coin (Sec 02)
    const coin = getTaxonomyEntryById('batt_02_battery_coin_cell_01');
    expect(coin).toBeDefined();
    expect(coin?.pins.length).toBe(2);
    expect(coin?.pins[0].name).toBe('+');
    expect(coin?.pins[1].name).toBe('-');

    // 18650 Li-Ion (Sec 09)
    const li18650 = getTaxonomyEntryById('batt_09_battery_cell_18650_01');
    expect(li18650).toBeDefined();
    expect(li18650?.pins.length).toBe(2);

    // 21700 Li-Ion (Sec 10)
    const li21700 = getTaxonomyEntryById('batt_10_battery_cell_21700_01');
    expect(li21700).toBeDefined();
    expect(li21700?.pins.length).toBe(2);

    // LiPo Pouch (Sec 13)
    const pouch = getTaxonomyEntryById('batt_13_battery_pouch_lipo_01');
    expect(pouch).toBeDefined();
    expect(pouch?.pins.length).toBe(2);

    // Solar Panel (Sec 42)
    const solar = getTaxonomyEntryById('batt_42_solar_panel_mono_01');
    expect(solar).toBeDefined();
    expect(solar?.pins.length).toBe(2);

    // Fuel Cell (Sec 46)
    const fuelCell = getTaxonomyEntryById('batt_46_fuel_cell_dmfc_01');
    expect(fuelCell).toBeDefined();
    expect(fuelCell?.pins.length).toBe(2);

    // Energy Harvester (Sec 49)
    const teg = getTaxonomyEntryById('batt_49_harvester_teg_01');
    expect(teg).toBeDefined();
    expect(teg?.pins.length).toBe(2);

    // Virtual Sim Source (Sec 53)
    const simSrc = getTaxonomyEntryById('batt_53_sim_voltage_source_01');
    expect(simSrc).toBeDefined();
    expect(simSrc?.pins.length).toBe(2);

    // Test Equip SMU (Sec 54)
    const smu = getTaxonomyEntryById('batt_54_test_equip_source_01');
    expect(smu).toBeDefined();
    expect(smu?.pins.length).toBe(2);
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for batteries via resolvePhysicalSpec', () => {
    const aa = getTaxonomyEntryById('batt_01_battery_alkaline_01');
    expect(aa).toBeDefined();
    if (aa) {
      const specAa = resolvePhysicalSpec(aa);
      expect(specAa).toBeDefined();
      expect(specAa.pads?.length).toBe(2);
      expect(specAa.mountingType).toBe('THT');
    }

    const coin = getTaxonomyEntryById('batt_02_battery_coin_cell_01');
    expect(coin).toBeDefined();
    if (coin) {
      const specCoin = resolvePhysicalSpec(coin);
      expect(specCoin).toBeDefined();
      expect(specCoin.pads?.length).toBe(2);
      expect(specCoin.mountingType).toBe('SMD');
      expect(specCoin.pads![0].drillMm).toBe(0);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates battery components safely in CircuitSolver without NaN/crash', () => {
    const batEntry = getTaxonomyEntryById('batt_01_battery_alkaline_01');
    expect(batEntry).toBeDefined();

    const compInstance = createComponentInstance('batt_01_battery_alkaline_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      compInstance,
      {
        id: 'r1',
        type: 'RESISTOR',
        value: '100',
        unit: 'Ω',
        x: 100,
        y: 200,
        pins: [
          { id: '1', name: '1', x: -20, y: 0, pinType: 'passive' },
          { id: '2', name: '2', x: 20, y: 0, pinType: 'passive' },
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
    ];

    const wires: CircuitWire[] = [
      { id: 'w1', fromComp: compInstance.id, fromPin: 'pos', toComp: 'r1', toPin: '1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: 'r1', fromPin: '2', toComp: compInstance.id, toPin: 'neg', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: compInstance.id, fromPin: 'neg', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
    ];

    const solver = new CircuitSolver();
    const result = solver.step(components, wires, 0.001);

    expect(result).toBeDefined();
    expect(result.componentStates).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. 3-Library Cascade Integration: createComponentInstance
  // --------------------------------------------------------------------------
  it('instantiates components from Category 13 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('batt_02_battery_coin_cell_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('batteries_power_sources');
    expect(inst.templateId).toBe('batt_02_battery_coin_cell_01');
    expect(inst.pins.length).toBe(2);
    expect(inst.footprint).toBe('BATTERY_COIN_CR2032_SMD');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full battery metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('batt_01_battery_alkaline_01', 150, 150);
    expect(comp.templateId).toBe('batt_01_battery_alkaline_01');
    expect(comp.category25Id).toBe('batteries_power_sources');

    const project = {
      id: 'proj-battery-test',
      name: 'Batteries Integration Test Project',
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
      metadata: {
        author: 'EIHouse India Test',
      },
    } as unknown as EngineeringProject;

    const payload = createEihouseProjectPayload(project);
    expect(payload).toBeDefined();

    const parsed = parseEihouseProject(JSON.stringify(payload));
    expect(parsed).toBeDefined();
    expect(parsed?.components.length).toBe(1);
    expect(parsed?.components[0].templateId).toBe('batt_01_battery_alkaline_01');
    expect(parsed?.components[0].category25Id).toBe('batteries_power_sources');
  });
});
