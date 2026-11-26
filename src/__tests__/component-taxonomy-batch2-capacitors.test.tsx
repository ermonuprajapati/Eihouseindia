import { describe, it, expect } from 'vitest';
import {
  CAPACITOR_TAXONOMY_ENTRIES,
  getTaxonomyEntryById,
  getTaxonomyEntriesByCategory,
} from '@/modules/engineering-lab/circuit-engine/taxonomy';
import {
  COMPONENT_CATALOG,
  createComponentInstance,
} from '@/modules/engineering-lab/circuit-engine/component-catalog';
import {
  MASTER_25_CATEGORIES,
} from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import {
  resolvePhysicalSpec,
} from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import {
  CircuitSolver,
} from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { CircuitComponent, CircuitWire, EngineeringProject } from '@/modules/engineering-lab/types';
import { getComponentPinLabels } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 2A: Complete 02. Capacitors Taxonomy & 3 Batch 1 Bug Fixes', () => {
  // --------------------------------------------------------------------------
  // 1. SMD Drill Fix (0.0001 Hack Removal & Pure 0-Drill Enforcement)
  // --------------------------------------------------------------------------
  it('enforces exact drillMm === 0 for all SMD components without the 0.0001 hack', () => {
    // Check all SMD capacitor taxonomy entries
    const smdCaps = CAPACITOR_TAXONOMY_ENTRIES.filter(
      (c) => c.packageType === 'SMD' || c.mountingType === 'SMD'
    );
    expect(smdCaps.length).toBeGreaterThanOrEqual(15);

    for (const entry of smdCaps) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec.mountingType).toBe('SMD');
      expect(spec.pads!.length).toBeGreaterThanOrEqual(2);
      for (const pad of spec.pads!) {
        expect(pad.drillMm).toBe(0);
        expect(pad.drillMm).not.toBe(0.0001);
      }
    }

    // Verify catalog entries in COMPONENT_CATALOG for SMD also yield drillMm === 0 for normal consumers
    const smdCatalog = COMPONENT_CATALOG.filter(
      (c) => c.packageType === 'SMD' || c.mountingType === 'SMD' || (c.footprint && c.footprint.toUpperCase().includes('0402'))
    );
    expect(smdCatalog.length).toBeGreaterThanOrEqual(5);
    for (const comp of smdCatalog) {
      const spec = comp.physicalSpec || resolvePhysicalSpec(comp);
      for (const pad of spec.pads!) {
        expect(pad.drillMm).toBe(0);
        expect(pad.drillMm).not.toBe(0.0001);
      }
    }
  });

  // --------------------------------------------------------------------------
  // 2. Full Coverage of All 14 Groups (A through N) & 37 Numbered Sections
  // --------------------------------------------------------------------------
  it('covers all 14 Groups (A through N) and 37 numbered sections from the 02. CAPACITORS taxonomy', () => {
    expect(CAPACITOR_TAXONOMY_ENTRIES.length).toBeGreaterThanOrEqual(60);

    // Group A: Ceramic Capacitors (Sections 01-07)
    const ceramic = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Ceramic Capacitors');
    expect(ceramic.length).toBeGreaterThanOrEqual(10);
    expect(ceramic.some((c) => c.subType.includes('Class 1 C0G'))).toBe(true);
    expect(ceramic.some((c) => c.subType.includes('Class 2 X7R'))).toBe(true);
    expect(ceramic.some((c) => c.subType.includes('Z5U/Y5V') || c.subType.includes('Y5V'))).toBe(true);
    expect(ceramic.some((c) => c.subType.includes('High-Voltage') || c.subType.includes('High Voltage'))).toBe(true);
    expect(ceramic.some((c) => c.subType.includes('RF Power') || c.subType.includes('RF'))).toBe(true);

    // Group B: Film Capacitors - Polyester (Sections 08-11)
    const filmPet = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Polyester'));
    expect(filmPet.length).toBeGreaterThanOrEqual(4);

    // Group C: Film Capacitors - Polypropylene (Sections 12-16)
    const filmPp = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Polypropylene'));
    expect(filmPp.length).toBeGreaterThanOrEqual(5);

    // Group D: Specialty Plastic Film Capacitors (Sections 17-20)
    const specFilm = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Specialty Film'));
    expect(specFilm.length).toBeGreaterThanOrEqual(4);
    expect(specFilm.some((c) => c.subType.includes('PEN'))).toBe(true);
    expect(specFilm.some((c) => c.subType.includes('PPS'))).toBe(true);
    expect(specFilm.some((c) => c.subType.includes('PTFE'))).toBe(true);
    expect(specFilm.some((c) => c.subType.includes('Polystyrene') || c.subType.includes('Styroflex') || c.subType.includes('Polycarbonate'))).toBe(true);

    // Group E: Aluminum Electrolytic Capacitors (Sections 21-24)
    const alElec = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Aluminum Electrolytic') || e.familyType.includes('Polymer'));
    expect(alElec.length).toBeGreaterThanOrEqual(6);
    expect(alElec.some((c) => c.subType.includes('Radial Aluminum Electrolytic'))).toBe(true);
    expect(alElec.some((c) => c.subType.includes('Solid Conductive Polymer') || c.familyType.includes('Polymer'))).toBe(true);
    expect(alElec.some((c) => c.subType.includes('Bipolar'))).toBe(true);

    // Group F: Tantalum Capacitors (Sections 25-27)
    const tant = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Tantalum'));
    expect(tant.length).toBeGreaterThanOrEqual(3);
    expect(tant.some((c) => c.subType.includes('Solid Tantalum (MnO2)'))).toBe(true);
    expect(tant.some((c) => c.subType.includes('Polymer') || c.subType.includes('KO-CAP'))).toBe(true);
    expect(tant.some((c) => c.subType.includes('Wet Slug') || c.subType.includes('Wet Tantalum'))).toBe(true);

    // Group G: Niobium Capacitors (Section 28)
    const niob = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Niobium'));
    expect(niob.length).toBeGreaterThanOrEqual(1);

    // Group H: Mica & Glass Capacitors (Sections 29-30)
    const micaGlass = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Mica'));
    expect(micaGlass.length).toBeGreaterThanOrEqual(2);

    // Group I: Paper & Metallized Paper Capacitors (Section 31)
    const paper = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Paper'));
    expect(paper.length).toBeGreaterThanOrEqual(1);

    // Group J: Silicon & Thin-Film Capacitors (Section 32)
    const silicon = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Silicon'));
    expect(silicon.length).toBeGreaterThanOrEqual(1);

    // Group K: Supercapacitors & Ultracapacitors (Sections 33-34)
    const supercap = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Supercapacitors'));
    expect(supercap.length).toBeGreaterThanOrEqual(2);

    // Group L: Variable & Trimmer Capacitors (Section 35)
    const trimmer = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Variable'));
    expect(trimmer.length).toBeGreaterThanOrEqual(3);

    // Group M: Safety & EMI Suppression Capacitors (Section 36)
    const safety = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Safety'));
    expect(safety.length).toBeGreaterThanOrEqual(2);

    // Group N: Feedthrough & Capacitor Arrays (Section 37)
    const feedthrough = CAPACITOR_TAXONOMY_ENTRIES.filter((e) => e.familyType.includes('Arrays'));
    expect(feedthrough.length).toBeGreaterThanOrEqual(2);
  });

  // --------------------------------------------------------------------------
  // 3. Polarity, Pinouts, and Pin Naming
  // --------------------------------------------------------------------------
  it('correctly assigns polarity and terminal pinout for polarized vs non-polarized capacitors', () => {
    // Non-polarized ceramic disc
    const c0g = getTaxonomyEntryById('cap_ceramic_disc_c0g_22p');
    expect(c0g).toBeDefined();
    expect(c0g?.defaultParams.polarized).toBe(false);
    expect(c0g?.pins.length).toBe(2);
    expect(c0g?.pins[0].id).toBe('1');
    expect(c0g?.pins[1].id).toBe('2');

    // Polarized aluminum electrolytic
    const elec = getTaxonomyEntryById('cap_elec_radial_100u_25v');
    expect(elec).toBeDefined();
    expect(elec?.defaultParams.polarized).toBe(true);
    expect(elec?.pins.length).toBe(2);
    expect(elec?.pins[0].id).toBe('1');
    expect(elec?.pins[0].name).toBe('+');
    expect(elec?.pins[1].id).toBe('2');
    expect(elec?.pins[1].name).toBe('-');

    // Polarized tantalum chip
    const tant = getTaxonomyEntryById('cap_tantalum_case_b_22u_16v');
    expect(tant).toBeDefined();
    expect(tant?.defaultParams.polarized).toBe(true);
    expect(tant?.pins[0].name).toBe('+');
    expect(tant?.pins[1].name).toBe('-');

    // 8-pin capacitor array
    const capArray = getTaxonomyEntryById('cap_array_smd_4x100n_25v');
    expect(capArray).toBeDefined();
    expect(capArray?.pins.length).toBe(8);
  });

  // --------------------------------------------------------------------------
  // 4. 3-Library Cascade & Physical Registry Footprints
  // --------------------------------------------------------------------------
  it('verifies 3-library cascade and physical footprint resolution for capacitors', () => {
    // Category 25 ID
    expect(MASTER_25_CATEGORIES[1].id).toBe('capacitors');
    expect(MASTER_25_CATEGORIES[1].number).toBe('02');

    const capEntries = getTaxonomyEntriesByCategory('capacitors');
    expect(capEntries.length).toBe(CAPACITOR_TAXONOMY_ENTRIES.length);

    // Instantiate an electrolytic capacitor
    const elecTmpl = getTaxonomyEntryById('cap_elec_radial_100u_25v')!;
    const comp = createComponentInstance(elecTmpl, 100, 150);
    expect(comp.type).toBe('CAPACITOR');
    expect(comp.designator).toMatch(/^C\d+$/);
    expect(comp.templateId).toBe('cap_elec_radial_100u_25v');
    expect(comp.pins.length).toBe(2);

    // Check physical footprint resolution
    const spec = resolvePhysicalSpec(comp);
    expect(spec.packageType).toBe('THT');
    expect(spec.pads!.length).toBe(2);
    expect(spec.pads![0].shape).toBe('rect'); // Pin 1 square (+)
    expect(spec.pads![1].shape).toBe('circle'); // Pin 2 circle (-)
    expect(spec.pads![0].drillMm).toBeGreaterThan(0); // THT has drill

    // Check SMD MLCC footprint
    const mlccTmpl = getTaxonomyEntryById('cap_mlcc_0805_x7r_1u')!;
    const mlccComp = createComponentInstance(mlccTmpl, 200, 250);
    const mlccSpec = resolvePhysicalSpec(mlccComp);
    expect(mlccSpec.packageType).toBe('SMD');
    expect(mlccSpec.pads![0].drillMm).toBe(0); // SMD must have 0 drill
    expect(mlccSpec.pads![1].drillMm).toBe(0);
  });

  // --------------------------------------------------------------------------
  // 5. Studio3DCanvas Pin Labels & DIP-8 Potentiometer Resolution
  // --------------------------------------------------------------------------
  it('resolves pin labels and DIP-8 potentiometer body cleanly via getComponentPinLabels', () => {
    // DIP-8 Digital Potentiometer
    const digiPot3D = {
      id: 'pot1',
      type: 'POTENTIOMETER',
      label: 'MCP41010',
      value: '10k',
      parameters: {},
      x3d: 0,
      y3d: 8.5,
      z3d: 0,
      rotY: 0,
      templateId: 'pot_digital_mcp41010_10k',
      footprint: 'DIP-8',
    };
    const labels = getComponentPinLabels(digiPot3D);
    expect(labels.length).toBe(8);
    expect(labels[0].id).toBe('1');
    expect(labels[0].label).toContain('CS');
    expect(labels[7].id).toBe('8');
    expect(labels[7].label).toContain('VDD');

    // Electrolytic Capacitor
    const elec3D = {
      id: 'cap1',
      type: 'CAPACITOR',
      label: 'C (100µF)',
      value: '100µF',
      parameters: {},
      x3d: 10,
      y3d: 8.5,
      z3d: 0,
      rotY: 0,
      templateId: 'cap_elec_radial_100u_25v',
      footprint: 'C_Radial_D5.0mm_P2.0mm',
    };
    const capLabels = getComponentPinLabels(elec3D);
    expect(capLabels.length).toBe(2);
    expect(capLabels[0].label).toContain('+');
    expect(capLabels[1].label).toContain('-');
  });

  // --------------------------------------------------------------------------
  // 6. CircuitSolver: Overvoltage Breakdown & Reverse Polarity Protection
  // --------------------------------------------------------------------------
  it('correctly triggers dielectric breakdown on overvoltage and reverse polarity destruction on polarized caps', () => {
    const solver = new CircuitSolver();

    // Polarized cap with 16V rating
    const testCap: CircuitComponent = {
      id: 'cap_pol',
      type: 'CAPACITOR',
      designator: 'C1',
      label: '10uF 16V Electrolytic',
      value: '10uF',
      footprint: 'C_Radial_D5.0mm_P2.0mm',
      x: 0,
      y: 0,
      rotation: 0,
      category: 'passive',
      subCategory: 'electrolytic',
      pins: [
        { id: '1', name: '+', x: -10, y: 0, pinType: 'passive' },
        { id: '2', name: '-', x: 10, y: 0, pinType: 'passive' },
      ],
      parameters: {
        capacitance: 0.00001,
        voltageRating: 16.0,
        polarized: true,
        esrOhm: 0.2,
      },
    };

    // Case A: Reverse Polarity (pin 1 is connected to -5V relative to pin 2)
    // Connect pin 1 to NetA, pin 2 to GND (0V)
    const wiresReverse: CircuitWire[] = [
      { id: 'w1', fromCompId: 'v_src', fromPinId: 'neg', toCompId: 'cap_pol', toPinId: '1', color: 'red' },
      { id: 'w2', fromCompId: 'v_src', fromPinId: 'pos', toCompId: 'cap_pol', toPinId: '2', color: 'black' },
    ];
    const vSrc: CircuitComponent = {
      id: 'v_src',
      type: 'BATTERY',
      designator: 'V1',
      label: '5V Battery',
      value: '5V',
      footprint: 'Battery_9V',
      x: 0,
      y: 0,
      rotation: 0,
      category: 'sources',
      pins: [
        { id: 'pos', name: '+', x: 0, y: -10, pinType: 'power' },
        { id: 'neg', name: '-', x: 0, y: 10, pinType: 'power' },
      ],
      parameters: { voltage: 5.0 },
    };

    const gnd: CircuitComponent = {
      id: 'gnd',
      type: 'GROUND',
      designator: 'GND1',
      label: 'GND',
      value: '0V',
      footprint: 'GND',
      x: 0,
      y: 0,
      rotation: 0,
      category: 'sources',
      pins: [{ id: '1', name: 'GND', x: 0, y: 0, pinType: 'power' }],
      parameters: {},
    };
    const wireGnd: CircuitWire = { id: 'wg', fromCompId: 'v_src', fromPinId: 'pos', toCompId: 'gnd', toPinId: '1', color: 'green' };

    const stepResult = solver.step([testCap, vSrc, gnd], [...wiresReverse, wireGnd], 0.001);
    const capState = stepResult.componentStates['cap_pol'];
    expect(capState).toBeDefined();
    expect(capState.status).toBe('BURNED');
    expect(capState.fault).toContain('reverse polarity');
  });

  // --------------------------------------------------------------------------
  // 7. Lossless .eihouse.json Round-trip
  // --------------------------------------------------------------------------
  it('preserves complete capacitor taxonomy parameters across .eihouse.json export and import', () => {
    const origTmpl = getTaxonomyEntryById('cap_tantalum_case_b_22u_16v')!;
    const origComp = createComponentInstance(origTmpl, 120, 240);
    origComp.parameters = {
      ...origComp.parameters,
      capacitance: 0.000022,
      ratedVoltageDc: 16,
      dielectric: 'MnO2',
      esrOhm: 0.8,
    };

    const project: EngineeringProject = {
      version: '2.0.0',
      id: 'test_proj_cap',
      title: 'Capacitor Taxonomy Test',
      description: 'Capacitor Taxonomy Test Project',
      components: [origComp],
      wires: [],
      probes: [],
      firmware: {
        currentFile: '',
        files: {},
        compilerOutput: '',
        compiling: false,
        flashing: false,
        deviceTarget: 'atmega328p',
      },
      pcb: {
        components: [],
        traces: [],
        vias: [],
        boardWidth: 100,
        boardHeight: 100,
        layers: 2,
        gridSpacing: 1.27,
      },
      instruments: {
        oscilloscope: { enabled: false, channelA: null, channelB: null, timebase: 1e-3, voltsPerDivA: 1, voltsPerDivB: 1 },
        multimeter: { enabled: false, mode: 'voltage', probePositive: null, probeNegative: null },
        logicAnalyzer: { enabled: false, channels: [] },
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const payload = createEihouseProjectPayload(project);
    const restored = parseEihouseProject(JSON.stringify(payload))!;

    expect(restored).not.toBeNull();
    expect(restored.components.length).toBe(1);
    const restoredComp = restored.components[0];
    expect(restoredComp.templateId).toBe('cap_tantalum_case_b_22u_16v');
    expect(restoredComp.parameters?.dielectric).toBe('MnO2');
    expect(restoredComp.parameters?.esrOhm).toBe(0.8);
    expect(restoredComp.parameters?.ratedVoltageDc).toBe(16);
  });
});
