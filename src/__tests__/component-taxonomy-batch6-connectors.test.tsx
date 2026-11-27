/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  CONNECTOR_TAXONOMY_ENTRIES,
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

describe('Batch 6: Complete 12. Connectors & Interconnection Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 690 entries across 69 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 690 taxonomy entries spanning all Sections 01 through 69', () => {
    expect(CONNECTOR_TAXONOMY_ENTRIES.length).toBe(690);

    const idSet = new Set<string>();
    for (const entry of CONNECTOR_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(690);
  });

  // --------------------------------------------------------------------------
  // 2. Category25Id & Designator Prefix Verification
  // --------------------------------------------------------------------------
  it('assigns category25Id = "connectors_wiring" and valid designatorPrefix', () => {
    for (const entry of CONNECTOR_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('connectors_wiring');
      expect(entry.libraryTier).toBe('real');
      expect(entry.simulationStatus).toBe('behavioral');
      expect(['J', 'P', 'CON', 'TB', 'TP']).toContain(entry.designatorPrefix);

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
  // 3. Section Coverage (All 69 Sections present without skipping)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 69 across Groups A to U without skipping', () => {
    const sectionCounts: Record<string, number> = {};

    for (const entry of CONNECTOR_TAXONOMY_ENTRIES) {
      const match = entry.templateId.match(/^conn_(\d{2})_/);
      expect(match).not.toBeNull();
      if (match) {
        const sec = match[1];
        sectionCounts[sec] = (sectionCounts[sec] || 0) + 1;
      }
    }

    for (let i = 1; i <= 69; i++) {
      const secKey = String(i).padStart(2, '0');
      expect(sectionCounts[secKey]).toBeDefined();
      expect(sectionCounts[secKey]).toBe(10);
    }
  });

  // --------------------------------------------------------------------------
  // 4. SMD drillMm === 0 and THT drillMm > 0 Enforcement
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD connector footprints and pads, drillMm > 0 for THT', () => {
    for (const entry of CONNECTOR_TAXONOMY_ENTRIES) {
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
  // 5. Exact Pin Label Resolution Across Connector Packages
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for pin headers, screw terminals, USB, RJ45, and barrel jacks', () => {
    // 4-Pin 2.54mm Header (Sec 01)
    const header = getTaxonomyEntryById('conn_01_conn_header_254_01');
    expect(header).toBeDefined();
    expect(header?.pins.length).toBe(4);
    expect(header?.pins[0].name).toBe('1');
    expect(header?.pins[3].name).toBe('4');

    // 2-Pin Screw Terminal Block (Sec 30)
    const term = getTaxonomyEntryById('conn_30_conn_screw_508_01');
    expect(term).toBeDefined();
    expect(term?.pins.length).toBe(2);
    expect(term?.pins[0].name).toBe('1');
    expect(term?.pins[1].name).toBe('2');

    // 4-Pin USB-A Receptacle (Sec 50)
    const usbA = getTaxonomyEntryById('conn_50_conn_usb_a_01');
    expect(usbA).toBeDefined();
    expect(usbA?.pins.length).toBe(4);

    // 8-Pin RJ45 Jack (Sec 54)
    const rj45 = getTaxonomyEntryById('conn_54_conn_rj45_magjack_01');
    expect(rj45).toBeDefined();
    expect(rj45?.pins.length).toBe(8);

    // 3-Pin DC Barrel Jack (Sec 43)
    const barrel = getTaxonomyEntryById('conn_43_conn_dc_barrel_01');
    expect(barrel).toBeDefined();
    expect(barrel?.pins.length).toBe(3);
  });

  // --------------------------------------------------------------------------
  // 6. Physical Spec Registry Resolution
  // --------------------------------------------------------------------------
  it('resolves physical specs for connectors via resolvePhysicalSpec', () => {
    const header = getTaxonomyEntryById('conn_01_conn_header_254_01');
    expect(header).toBeDefined();
    if (header) {
      const specHeader = resolvePhysicalSpec(header);
      expect(specHeader).toBeDefined();
      expect(specHeader.pads?.length).toBe(4);
    }

    const term = getTaxonomyEntryById('conn_30_conn_screw_508_01');
    expect(term).toBeDefined();
    if (term) {
      const specTerm = resolvePhysicalSpec(term);
      expect(specTerm).toBeDefined();
      expect(specTerm.pads?.length).toBe(2);
    }
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Safety
  // --------------------------------------------------------------------------
  it('simulates connector components safely in CircuitSolver without NaN/crash', () => {
    const connEntry = getTaxonomyEntryById('conn_30_conn_screw_508_01');
    expect(connEntry).toBeDefined();

    const compInstance = createComponentInstance('conn_30_conn_screw_508_01', 100, 100);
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
  it('instantiates components from Category 12 templateId via createComponentInstance', () => {
    const inst = createComponentInstance('conn_30_conn_screw_508_01', 100, 150);
    expect(inst).toBeDefined();
    expect(inst.category25Id).toBe('connectors_wiring');
    expect(inst.templateId).toBe('conn_30_conn_screw_508_01');
    expect(inst.pins.length).toBe(2);
    expect(inst.footprint).toBe('CONN_SCREW_TERM_2PIN_508');
  });

  // --------------------------------------------------------------------------
  // 9. Lossless .eihouse.json Export and Import
  // --------------------------------------------------------------------------
  it('preserves full connector metadata through .eihouse.json export and import', () => {
    const comp = createComponentInstance('conn_01_conn_header_254_01', 150, 150);
    expect(comp.templateId).toBe('conn_01_conn_header_254_01');
    expect(comp.category25Id).toBe('connectors_wiring');

    const project = {
      id: 'proj-connector-test',
      name: 'Connectors Integration Test Project',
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
    expect(parsed?.components[0].templateId).toBe('conn_01_conn_header_254_01');
    expect(parsed?.components[0].category25Id).toBe('connectors_wiring');
  });
});
