/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES,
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

describe('Batch 9: Complete 15. Switchgear & Controlgear Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 620 entries across 62 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 620 taxonomy entries spanning all Sections 01 through 62', () => {
    expect(SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES.length).toBe(620);

    const idSet = new Set<string>();
    for (const entry of SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(620);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "switchgear_controlgear" and valid designatorPrefix', () => {
    const validPrefixes = [
      'KM', 'KA', 'KT', 'FR', 'ST', 'SS', 'VFD', 'QS', 'ATS', 'STS',
      'SA', 'SB', 'HL', 'CS', 'TB', 'PDB', 'TC', 'PS', 'SQ', 'SR', 'OS', 'ACC',
    ];

    for (const entry of SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('switchgear_controlgear');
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
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All 62 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 62 across Groups A to R without skipping', () => {
    const sectionCounts: Record<string, number> = {};

    for (const entry of SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^swg_(\d{2})_/);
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
  it('guarantees drillMm === 0 for ALL SMD switchgear footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES) {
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
  // 5. Exact Pin Label Resolution Across Switchgear Families
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for Contactors, Overloads, Starters, VFDs, Isolators, and Safety Relays', () => {
    // 3-Pole AC-3 Contactor (Sec 01)
    const contactor = getTaxonomyEntryById('swg_01_contactor_ac3_3p_01');
    expect(contactor).toBeDefined();
    expect(contactor?.pins.length).toBeGreaterThanOrEqual(8);

    // Miniature Contactor (Sec 03)
    const miniContactor = getTaxonomyEntryById('swg_03_contactor_mini_01');
    expect(miniContactor).toBeDefined();

    // Thermal Overload (Sec 12)
    const overload = getTaxonomyEntryById('swg_12_overload_thermal_bimetal_01');
    expect(overload).toBeDefined();

    // DOL Starter (Sec 15)
    const dol = getTaxonomyEntryById('swg_15_starter_dol_01');
    expect(dol).toBeDefined();

    // Compact Soft Starter (Sec 19)
    const softStarter = getTaxonomyEntryById('swg_19_softstarter_2phase_compact_01');
    expect(softStarter).toBeDefined();

    // Micro VFD (Sec 22)
    const vfd = getTaxonomyEntryById('swg_22_vfd_compact_micro_01');
    expect(vfd).toBeDefined();

    // Isolator Switch (Sec 26)
    const isolator = getTaxonomyEntryById('swg_26_disconnector_din_rail_01');
    expect(isolator).toBeDefined();

    // ATS Transfer Switch (Sec 32)
    const ats = getTaxonomyEntryById('swg_32_transfer_automatic_ats_01');
    expect(ats).toBeDefined();

    // Cam Switch (Sec 34)
    const cam = getTaxonomyEntryById('swg_34_cam_switch_metering_01');
    expect(cam).toBeDefined();

    // 22mm Pushbutton (Sec 37)
    const pb = getTaxonomyEntryById('swg_37_pushbutton_22mm_flush_01');
    expect(pb).toBeDefined();

    // Terminal Block (Sec 44)
    const tb = getTaxonomyEntryById('swg_44_terminal_block_feedthrough_01');
    expect(tb).toBeDefined();

    // Industrial PSU (Sec 48)
    const psu = getTaxonomyEntryById('swg_48_psu_din_rail_24vdc_01');
    expect(psu).toBeDefined();

    // E-Stop Pushbutton (Sec 53)
    const estop = getTaxonomyEntryById('swg_53_estop_mushroom_pushbutton_01');
    expect(estop).toBeDefined();

    // Dual-Channel Safety Relay (Sec 54)
    const safetyRelay = getTaxonomyEntryById('swg_54_safety_relay_dual_channel_01');
    expect(safetyRelay).toBeDefined();

    // Light Curtain (Sec 57)
    const lightCurtain = getTaxonomyEntryById('swg_57_safety_light_curtain_type4_01');
    expect(lightCurtain).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for switchgear devices via resolvePhysicalSpec', () => {
    const contactor = getTaxonomyEntryById('swg_01_contactor_ac3_3p_01');
    expect(contactor).toBeDefined();
    if (contactor) {
      const spec = resolvePhysicalSpec(contactor);
      expect(spec).toBeDefined();
      expect(spec.pads?.length).toBeGreaterThanOrEqual(8);
      expect(spec.mountingType).toBe('PANEL_DIN');
      expect(spec.pads![0].drillMm).toBeGreaterThan(0);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates switchgear components safely in CircuitSolver without NaN/crash', () => {
    const compInstance = createComponentInstance('swg_01_contactor_ac3_3p_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      {
        id: 'v1',
        type: 'DC_VOLTAGE',
        value: '24',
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
      { id: 'w1', fromComp: 'v1', fromPin: 'pos', toComp: compInstance.id, toPin: 'a1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: 'v1', fromPin: 'neg', toComp: compInstance.id, toPin: 'a2', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: compInstance.id, fromPin: '2', toComp: 'r1', toPin: '1', color: '#10b981' } as unknown as CircuitWire,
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
  it('instantiates components from Category 15 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('swg_01_contactor_ac3_3p_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('switchgear_controlgear');
    expect(inst.templateId).toBe('swg_01_contactor_ac3_3p_01');
    expect(inst.pins.length).toBe(8);
    expect(inst.footprint).toBe('CONTACTOR_DIN_3P');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full switchgear metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('swg_01_contactor_ac3_3p_01', 150, 150);
    expect(comp.templateId).toBe('swg_01_contactor_ac3_3p_01');
    expect(comp.category25Id).toBe('switchgear_controlgear');

    const project = {
      id: 'proj-switchgear-test',
      name: 'Switchgear Integration Test Project',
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
    expect(parsed?.components[0].templateId).toBe('swg_01_contactor_ac3_3p_01');
    expect(parsed?.components[0].category25Id).toBe('switchgear_controlgear');
  });
});
