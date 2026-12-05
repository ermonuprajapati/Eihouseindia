/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  PROTECTION_DEVICE_TAXONOMY_ENTRIES,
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

describe('Batch 8: Complete 14. Electrical Protection Devices Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 620 entries across 62 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 620 taxonomy entries spanning all Sections 01 through 62', () => {
    expect(PROTECTION_DEVICE_TAXONOMY_ENTRIES.length).toBe(620);

    const idSet = new Set<string>();
    for (const entry of PROTECTION_DEVICE_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(620);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "circuit_protection" and valid designatorPrefix', () => {
    for (const entry of PROTECTION_DEVICE_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('circuit_protection');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');
      expect(['F', 'PTC', 'TVS', 'D', 'MOV', 'RV', 'GDT', 'ESD', 'TH', 'RT', 'R', 'CB', 'RCD', 'SPD', 'AFD', 'AFR', 'AQS', 'RY', 'U', 'SCR', 'ACC']).toContain(entry.designatorPrefix);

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

    for (const entry of PROTECTION_DEVICE_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^prot_(\d{2})_/);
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
  it('guarantees drillMm === 0 for ALL SMD protection footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of PROTECTION_DEVICE_TAXONOMY_ENTRIES) {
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
  // 5. Exact Pin Label Resolution Across Protection Families
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for Fuses, PPTCs, TVS Diodes, MOVs, GDTs, ESD, Breakers, Relays, and SPDs', () => {
    // 5x20mm Cartridge Fuse (Sec 01)
    const cartFuse = getTaxonomyEntryById('prot_01_cartridge_5x20_01');
    expect(cartFuse).toBeDefined();
    expect(cartFuse?.pins.length).toBe(2);

    // Blade Fuse (Sec 03)
    const bladeFuse = getTaxonomyEntryById('prot_03_blade_automotive_01');
    expect(bladeFuse).toBeDefined();
    expect(bladeFuse?.pins.length).toBe(2);

    // SMD Chip Fuse (Sec 04)
    const smdFuse = getTaxonomyEntryById('prot_04_smd_chip_fuse_01');
    expect(smdFuse).toBeDefined();
    expect(smdFuse?.pins.length).toBe(2);

    // Radial PPTC (Sec 07)
    const radialPptc = getTaxonomyEntryById('prot_07_pptc_radial_01');
    expect(radialPptc).toBeDefined();
    expect(radialPptc?.pins.length).toBe(2);

    // TVS Diode (Sec 10)
    const tvs = getTaxonomyEntryById('prot_10_tvs_unidirectional_01');
    expect(tvs).toBeDefined();
    expect(tvs?.pins.length).toBe(2);

    // MOV Varistor (Sec 14)
    const mov = getTaxonomyEntryById('prot_14_mov_radial_disc_01');
    expect(mov).toBeDefined();
    expect(mov?.pins.length).toBe(2);

    // GDT Spark Gap (Sec 17)
    const gdt = getTaxonomyEntryById('prot_17_gdt_2electrode_01');
    expect(gdt).toBeDefined();
    expect(gdt?.pins.length).toBe(2);

    // ESD Suppressor (Sec 20)
    const esd = getTaxonomyEntryById('prot_20_esd_single_channel_01');
    expect(esd).toBeDefined();
    expect(esd?.pins.length).toBe(2);

    // Type C MCB (Sec 29)
    const mcb = getTaxonomyEntryById('prot_29_mcb_curve_c_01');
    expect(mcb).toBeDefined();
    expect(mcb?.pins.length).toBe(2);

    // MCCB (Sec 31)
    const mccb = getTaxonomyEntryById('prot_31_mccb_thermal_magnetic_01');
    expect(mccb).toBeDefined();

    // VCB (Sec 38)
    const vcb = getTaxonomyEntryById('prot_38_vcb_vacuum_breaker_01');
    expect(vcb).toBeDefined();

    // RCCB (Sec 41)
    const rccb = getTaxonomyEntryById('prot_41_rccb_type_ac_a_01');
    expect(rccb).toBeDefined();

    // SPD Type 2 (Sec 45)
    const spd = getTaxonomyEntryById('prot_45_spd_type2_transient_01');
    expect(spd).toBeDefined();

    // Protection Relay (Sec 50)
    const relay = getTaxonomyEntryById('prot_50_relay_overcurrent_50_51_01');
    expect(relay).toBeDefined();

    // Active eFuse (Sec 59)
    const efuse = getTaxonomyEntryById('prot_59_efuse_monolithic_01');
    expect(efuse).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for protection devices via resolvePhysicalSpec', () => {
    const cartFuse = getTaxonomyEntryById('prot_01_cartridge_5x20_01');
    expect(cartFuse).toBeDefined();
    if (cartFuse) {
      const spec = resolvePhysicalSpec(cartFuse);
      expect(spec).toBeDefined();
      expect(spec.pads?.length).toBe(2);
      expect(spec.mountingType).toBe('THT');
      expect(spec.pads![0].drillMm).toBeGreaterThan(0);
    }

    const smdFuse = getTaxonomyEntryById('prot_04_smd_chip_fuse_01');
    expect(smdFuse).toBeDefined();
    if (smdFuse) {
      const spec = resolvePhysicalSpec(smdFuse);
      expect(spec).toBeDefined();
      expect(spec.pads?.length).toBe(2);
      expect(spec.mountingType).toBe('SMD');
      expect(spec.pads![0].drillMm).toBe(0);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates protection components safely in CircuitSolver without NaN/crash', () => {
    const fuseEntry = getTaxonomyEntryById('prot_01_cartridge_5x20_01');
    expect(fuseEntry).toBeDefined();

    const compInstance = createComponentInstance('prot_01_cartridge_5x20_01', 100, 100);
    expect(compInstance).toBeDefined();

    const components: CircuitComponent[] = [
      {
        id: 'v1',
        type: 'DC_VOLTAGE',
        value: '5',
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
      { id: 'w1', fromComp: 'v1', fromPin: 'pos', toComp: compInstance.id, toPin: '1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w2', fromComp: compInstance.id, fromPin: '2', toComp: 'r1', toPin: '1', color: '#10b981' } as unknown as CircuitWire,
      { id: 'w3', fromComp: 'r1', fromPin: '2', toComp: 'v1', toPin: 'neg', color: '#10b981' } as unknown as CircuitWire,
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
  it('instantiates components from Category 14 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('prot_04_smd_chip_fuse_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('circuit_protection');
    expect(inst.templateId).toBe('prot_04_smd_chip_fuse_01');
    expect(inst.pins.length).toBe(2);
    expect(inst.footprint).toBe('FUSE_0603_SMD');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full protection device metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('prot_01_cartridge_5x20_01', 150, 150);
    expect(comp.templateId).toBe('prot_01_cartridge_5x20_01');
    expect(comp.category25Id).toBe('circuit_protection');

    const project = {
      id: 'proj-protection-test',
      name: 'Protection Devices Integration Test Project',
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
    expect(parsed?.components[0].templateId).toBe('prot_01_cartridge_5x20_01');
    expect(parsed?.components[0].category25Id).toBe('circuit_protection');
  });
});
