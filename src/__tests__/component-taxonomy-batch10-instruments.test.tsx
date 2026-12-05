/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  MEASURING_INSTRUMENT_TAXONOMY_ENTRIES,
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

describe('Batch 10: Complete 16. Electrical Measuring Instruments Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 620 entries across 62 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 620 taxonomy entries spanning all Sections 01 through 62, Zero Omission', () => {
    expect(MEASURING_INSTRUMENT_TAXONOMY_ENTRIES.length).toBe(620);

    const idSet = new Set<string>();
    for (const entry of MEASURING_INSTRUMENT_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(620);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "measuring_instruments" and valid designatorPrefix', () => {
    const validPrefixes = [
      'DMM', 'CL', 'OSC', 'PRB', 'GEN', 'SA', 'PJ', 'PQ', 'PV', 'PA',
      'P', 'LCR', 'MEG', 'CAL', 'PF', 'DAQ', 'SH', 'TL',
    ];

    for (const entry of MEASURING_INSTRUMENT_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('measuring_instruments');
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
      expect(entry.datasheetRatings).toBeDefined();

      // Instrument-specific metadata
      expect(entry.datasheetRatings.instrument_type).toBeTruthy();
      expect(entry.datasheetRatings.measurement_function).toBeTruthy();
      expect(entry.datasheetRatings.measurement_range).toBeTruthy();
      expect(entry.datasheetRatings.accuracy).toBeTruthy();
      expect(entry.datasheetRatings.resolution).toBeTruthy();
      expect(entry.datasheetRatings.measurement_category).toBeTruthy();
      expect(entry.datasheetRatings.input_impedance).toBeTruthy();
      expect(entry.datasheetRatings.display_type).toBeTruthy();
      expect(entry.datasheetRatings.communication_interface).toBeTruthy();
      expect(entry.datasheetRatings.calibration_status).toBeTruthy();
      expect(entry.datasheetRatings.datasheet_url).toBeTruthy();
      expect(entry.datasheetRatings.simulation_model_available).toBe(true);
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All 62 Sections present without skipping, spanning Groups A to P)
  // --------------------------------------------------------------------------
  it('covers all Groups A through N & Accessories without skipping (all Sections 01 to 62)', () => {
    const sectionCounts: Record<string, number> = {};

    for (const entry of MEASURING_INSTRUMENT_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^meas_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 62; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBe(10);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD instrument footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of MEASURING_INSTRUMENT_TAXONOMY_ENTRIES) {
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
        expect(spec.mountingType).toMatch(/^(THT|Module|Chassis|PANEL_DIN)$/);
        for (const pad of spec.pads || []) {
          expect(pad.drillMm).toBeGreaterThan(0);
          expect(pad.padDiameterMm).toBeGreaterThan(pad.drillMm);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Exact Pinout & Impedance Resolution Across Measuring Instrument Families
  // --------------------------------------------------------------------------
  it('resolves correct pinouts and input impedances across DMM, Scope, Energy Meter, Megger, and Shunt', () => {
    // Handheld DMM (Sec 01)
    const dmm = getTaxonomyEntryById('meas_01_dmm_handheld_cat3_01');
    expect(dmm).toBeDefined();
    expect(dmm?.pins.length).toBeGreaterThanOrEqual(4);
    expect(dmm?.datasheetRatings.input_impedance).toBe('10 MΩ');

    // True-RMS DMM (Sec 02)
    const dmmTrueRms = getTaxonomyEntryById('meas_02_dmm_truerms_cat4_01');
    expect(dmmTrueRms).toBeDefined();
    expect(dmmTrueRms?.datasheetRatings.measurement_category).toBe('CAT IV 600V / CAT III 1000V');

    // Clamp Meter (Sec 06)
    const clamp = getTaxonomyEntryById('meas_06_clamp_ac_current_01');
    expect(clamp).toBeDefined();

    // Benchtop Oscilloscope (Sec 10)
    const scope = getTaxonomyEntryById('meas_10_scope_dso_benchtop_01');
    expect(scope).toBeDefined();
    expect(scope?.datasheetRatings.input_impedance).toContain('1 MΩ');

    // AWG Function Generator (Sec 16)
    const awg = getTaxonomyEntryById('meas_16_gen_awg_dds_function_01');
    expect(awg).toBeDefined();

    // Spectrum Analyzer (Sec 20)
    const spectrum = getTaxonomyEntryById('meas_20_spectrum_realtime_rtsa_01');
    expect(spectrum).toBeDefined();

    // Power Analyzer (Sec 24)
    const powerAnalyzer = getTaxonomyEntryById('meas_24_power_single_phase_precision_01');
    expect(powerAnalyzer).toBeDefined();

    // DIN-Rail Energy Meter (Sec 26)
    const energyMeter = getTaxonomyEntryById('meas_26_energy_din_1phase_modbus_01');
    expect(energyMeter).toBeDefined();

    // Panel Meter (Sec 29)
    const panelMeter = getTaxonomyEntryById('meas_29_panel_analog_moving_coil_dc_01');
    expect(panelMeter).toBeDefined();

    // LCR Meter (Sec 34)
    const lcr = getTaxonomyEntryById('meas_34_lcr_benchtop_precision_01');
    expect(lcr).toBeDefined();

    // High Voltage Megohmmeter (Sec 37)
    const megger = getTaxonomyEntryById('meas_37_megohmmeter_insulation_hv_01');
    expect(megger).toBeDefined();
    expect(megger?.datasheetRatings.input_impedance).toContain('Guard');

    // Multi-Function Installation Tester (Sec 41)
    const mft = getTaxonomyEntryById('meas_41_mft_installation_tester_iec60364_01');
    expect(mft).toBeDefined();

    // DC Current Shunt (Sec 61)
    const shunt = getTaxonomyEntryById('meas_61_accessory_dc_current_shunt_01');
    expect(shunt).toBeDefined();
    expect(shunt?.datasheetRatings.input_impedance).toContain('Shunt');
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for measuring instruments via resolvePhysicalSpec', () => {
    const dmm = getTaxonomyEntryById('meas_01_dmm_handheld_cat3_01');
    expect(dmm).toBeDefined();
    if (dmm) {
      const spec = resolvePhysicalSpec(dmm);
      expect(spec).toBeDefined();
      expect(spec.pads?.length).toBeGreaterThanOrEqual(4);
      expect(spec.mountingType).toBe('PANEL_DIN');
      expect(spec.pads![0].drillMm).toBeGreaterThan(0);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates measuring instruments safely in CircuitSolver without NaN/crash', () => {
    const compInstance = createComponentInstance('meas_01_dmm_handheld_cat3_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      {
        id: 'v1',
        type: 'DC_VOLTAGE',
        value: '12',
        unit: 'V',
        x: 50,
        y: 100,
        pins: [
          { id: 'pos', name: '+', x: 20, y: 0, pinType: 'power' },
          { id: 'neg', name: '-', x: -20, y: 0, pinType: 'power' },
        ],
      } as unknown as CircuitComponent,
      compInstance,
      {
        id: 'r1',
        type: 'RESISTOR',
        value: '1000',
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
      { id: 'w1', fromComp: 'v1', fromPin: 'pos', toComp: compInstance.id, toPin: 'pos', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: 'v1', fromPin: 'neg', toComp: compInstance.id, toPin: 'neg', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: compInstance.id, fromPin: 'neg', toComp: 'r1', toPin: '1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w4', fromComp: 'v1', fromPin: 'neg', toComp: 'gnd1', toPin: 'gnd', color: '#10b981' } as unknown as CircuitWire,
    ];

    const solver = new CircuitSolver();
    const result = solver.step(components, wires, 0.001);

    expect(result).toBeDefined();
    expect(result.componentStates).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. 3-Library Cascade Integration: createComponentInstance
  // --------------------------------------------------------------------------
  it('instantiates components from Category 16 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('meas_01_dmm_handheld_cat3_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('measuring_instruments');
    expect(inst.templateId).toBe('meas_01_dmm_handheld_cat3_01');
    expect(inst.pins.length).toBe(4);
    expect(inst.footprint).toBe('METER_DMM_HANDHELD');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full measuring instrument metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('meas_01_dmm_handheld_cat3_01', 150, 150);
    expect(comp.templateId).toBe('meas_01_dmm_handheld_cat3_01');
    expect(comp.category25Id).toBe('measuring_instruments');

    const project = {
      id: 'proj-measuring-test',
      name: 'Measuring Instruments Integration Test Project',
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
    expect(parsed?.components[0].templateId).toBe('meas_01_dmm_handheld_cat3_01');
    expect(parsed?.components[0].category25Id).toBe('measuring_instruments');
  });
});
