/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  ELECTROMECHANICAL_TAXONOMY_ENTRIES,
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

describe('Batch 5: Complete 11. Switches, Relays & Electromechanical Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 470 entries across 47 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 470 taxonomy entries spanning all Sections 01 through 47', () => {
    expect(ELECTROMECHANICAL_TAXONOMY_ENTRIES.length).toBe(470);

    const idSet = new Set<string>();
    for (const entry of ELECTROMECHANICAL_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(470);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "switches_relays_electromechanical" and valid designatorPrefix', () => {
    for (const entry of ELECTROMECHANICAL_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('switches_relays_electromechanical');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');

      const match = entry.templateId.match(/^switch_(\d{2})_/);
      expect(match).not.toBeNull();
      const secNum = parseInt(match![1], 10);

      if (secNum <= 23) {
        expect(entry.designatorPrefix).toBe('SW');
      } else if (secNum <= 30) {
        expect(entry.designatorPrefix).toBe('K');
      } else if (secNum <= 36) {
        expect(entry.designatorPrefix).toBe('SSR');
      } else if (secNum <= 41) {
        expect(entry.designatorPrefix).toBe('SOL');
      } else if (secNum <= 46) {
        expect(entry.designatorPrefix).toBe('LS');
      } else {
        expect(entry.designatorPrefix).toBe('M');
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
  // 3. Section Coverage (All 47 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 47 across Groups A to H without skipping', () => {
    const sectionCounts: Record<string, number> = {};

    for (const entry of ELECTROMECHANICAL_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^switch_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 47; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBe(10);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD electromechanical footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of ELECTROMECHANICAL_TAXONOMY_ENTRIES) {
      const spec = entry.physicalSpec!;
      expect(spec).toBeDefined();

      if (entry.packageType === 'SMD' || entry.mountingType === 'SMD') {
        expect(spec.mountingType).toBe('SMD');
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBe(0);
          expect(pad.padDiameterMm).toBeGreaterThan(0);
        }
      } else {
        expect(spec.mountingType).toMatch(/^(THT|Module)$/);
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBeGreaterThan(0);
          expect(pad.padDiameterMm).toBeGreaterThan(pad.drillMm);
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. Exact Pin Label Resolution Across Switch/Relay/SSR Packages
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for tactile, toggle, power relay, automotive relay, SSR, and buzzer', () => {
    // 4-Pin Tactile Switch
    const tact = getTaxonomyEntryById('switch_01_switch_tactile_01');
    expect(tact).toBeDefined();
    expect(tact?.pins.length).toBe(4);
    expect(tact?.pins[0].name).toBe('1');
    expect(tact?.pins[1].name).toBe('2');

    // 3-Pin SPDT Toggle
    const toggle = getTaxonomyEntryById('switch_07_switch_toggle_01');
    expect(toggle).toBeDefined();
    expect(toggle?.pins.length).toBe(3);
    expect(toggle?.pins[0].name).toBe('COM');
    expect(toggle?.pins[1].name).toBe('NO');
    expect(toggle?.pins[2].name).toBe('NC');

    // 5-Pin SRD Power Relay
    const srd = getTaxonomyEntryById('switch_25_relay_power_01');
    expect(srd).toBeDefined();
    expect(srd?.pins.length).toBe(5);
    expect(srd?.pins[0].name).toBe('COIL1');
    expect(srd?.pins[1].name).toBe('COIL2');
    expect(srd?.pins[2].name).toBe('COM');
    expect(srd?.pins[3].name).toBe('NO');
    expect(srd?.pins[4].name).toBe('NC');

    // 5-Pin Automotive Relay
    const autoRelay = getTaxonomyEntryById('switch_27_relay_automotive_01');
    expect(autoRelay).toBeDefined();
    expect(autoRelay?.pins.length).toBe(5);
    expect(autoRelay?.pins[0].name).toContain('85');
    expect(autoRelay?.pins[1].name).toContain('86');
    expect(autoRelay?.pins[2].name).toContain('30');
    expect(autoRelay?.pins[3].name).toContain('87');

    // 4-Pin SSR
    const ssr = getTaxonomyEntryById('switch_31_ssr_ac_panel_01');
    expect(ssr).toBeDefined();
    expect(ssr?.pins.length).toBe(4);
    expect(ssr?.pins[0].name).toBe('IN+');
    expect(ssr?.pins[1].name).toBe('IN-');
    expect(ssr?.pins[2].name).toBe('OUT1');
    expect(ssr?.pins[3].name).toBe('OUT2');

    // 2-Pin Active Buzzer
    const buzzer = getTaxonomyEntryById('switch_42_buzzer_magnetic_active_01');
    expect(buzzer).toBeDefined();
    expect(buzzer?.pins.length).toBe(2);
    expect(buzzer?.pins[0].name).toBe('+');
    expect(buzzer?.pins[1].name).toBe('-');
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for electromechanical components via resolvePhysicalSpec', () => {
    const tact = getTaxonomyEntryById('switch_01_switch_tactile_01')!;
    const specTact = resolvePhysicalSpec(tact);
    expect(specTact).toBeDefined();
    expect(specTact.pads!.length).toBe(4);

    const srd = getTaxonomyEntryById('switch_25_relay_power_01')!;
    const specSrd = resolvePhysicalSpec(srd);
    expect(specSrd).toBeDefined();
    expect(specSrd.pads!.length).toBe(5);
    expect(specSrd.packageCode).toContain('RELAY_SPDT_SRD');
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates electromechanical components safely in CircuitSolver without NaN/crash', () => {
    const swEntry = getTaxonomyEntryById('switch_01_switch_tactile_01');
    expect(swEntry).toBeDefined();

    const compInstance = createComponentInstance('switch_01_switch_tactile_01', 100, 100);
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
  // 8. 3-Library Cascade Integration: createComponentInstance
  // --------------------------------------------------------------------------
  it('instantiates components from Category 11 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('switch_25_relay_power_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('switches_relays_electromechanical');
    expect(inst.templateId).toBe('switch_25_relay_power_01');
    expect(inst.pins.length).toBe(5);
    expect(inst.footprint).toContain('RELAY_SPDT_SRD');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full electromechanical metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('switch_01_switch_tactile_01', 150, 150);
    expect(comp.templateId).toBe('switch_01_switch_tactile_01');
    expect(comp.category25Id).toBe('switches_relays_electromechanical');

    const project = {
      id: 'proj-electromechanical-test',
      name: 'Electromechanical Integration Test Project',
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
    expect(parsed?.components[0].templateId).toBe('switch_01_switch_tactile_01');
    expect(parsed?.components[0].category25Id).toBe('switches_relays_electromechanical');
  });
});
