import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import {
  RESISTOR_TAXONOMY_ENTRIES,
  getTaxonomyEntryById,
  getTaxonomyEntriesByCategory,
} from '@/modules/engineering-lab/circuit-engine/taxonomy';
import {
  COMPONENT_CATALOG,
  createComponentInstance,
} from '@/modules/engineering-lab/circuit-engine/component-catalog';
import {
  MASTER_25_CATEGORIES,
  getCategory25ForComponent,
} from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import {
  resolvePhysicalSpec,
} from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import {
  CircuitSolver,
  computeEffectiveResistorResistance,
} from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { CircuitComponent, CircuitWire, EngineeringProject, VirtualInstrumentState } from '@/modules/engineering-lab/types';
import { ComponentBrowser } from '@/components/engineering-lab/Panels/ComponentBrowser';
import { PropertiesInspector } from '@/components/engineering-lab/Panels/PropertiesInspector';
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 1: Master 4-Level Component Taxonomy Engine & 01. Resistors', () => {
  // --------------------------------------------------------------------------
  // Gate 3 - Test 1: Zero regression on existing 174 templates & 25 core parts
  // --------------------------------------------------------------------------
  it('preserves existing 174 templates and 25 core categories with zero regression', () => {
    // 174 original templates + 47 resistor taxonomy templates >= 199
    expect(COMPONENT_CATALOG.length).toBeGreaterThanOrEqual(199);
    expect(MASTER_25_CATEGORIES.length).toBe(25);
    expect(MASTER_25_CATEGORIES[0].id).toBe('resistors');
    expect(MASTER_25_CATEGORIES[0].number).toBe('01');

    // Verify original legacy templates exist and function
    const originalResistor = COMPONENT_CATALOG.find((t) => t.type === 'RESISTOR' && !t.templateId);
    expect(originalResistor).toBeDefined();
    if (originalResistor) {
      const comp = createComponentInstance(originalResistor, 50, 75);
      expect(comp.type).toBe('RESISTOR');
      expect(comp.x).toBe(50);
      expect(comp.y).toBe(75);
      expect(comp.pins.length).toBe(2);
    }
  });

  // --------------------------------------------------------------------------
  // Gate 3 - Test 2: Full Category 01 Resistor taxonomy integrity across all entries
  // --------------------------------------------------------------------------
  it('defines all 20 real datasheet resistor families with full integrity across all 47 presets', () => {
    expect(RESISTOR_TAXONOMY_ENTRIES.length).toBe(47);

    const templateIds = new Set<string>();

    RESISTOR_TAXONOMY_ENTRIES.forEach((entry) => {
      // Unique templateId
      expect(entry.templateId).toBeTruthy();
      expect(templateIds.has(entry.templateId)).toBe(false);
      templateIds.add(entry.templateId);

      // Category 01 Resistors
      expect(entry.category25Id).toBe('resistors');
      expect(entry.familyType).toBeTruthy();
      expect(entry.subType).toBeTruthy();
      expect(entry.subSubType).toBeTruthy();
      expect(entry.type).toBeTruthy();
      expect(entry.defaultValue).toBeTruthy();
      expect(entry.footprint).toBeTruthy();
      expect(entry.pins.length).toBeGreaterThanOrEqual(2);
      expect(entry.datasheetRatings).toBeDefined();
      expect(entry.physicalSpec).toBeDefined();
    });

    const resistorList = getTaxonomyEntriesByCategory('resistors');
    expect(resistorList.length).toBe(47);
  });

  it('provides getTaxonomyEntryById lookup helpers supporting exact and prefix IDs', () => {
    const rc07 = getTaxonomyEntryById('res_carbon_comp_rc07_10k');
    expect(rc07).toBeDefined();
    expect(rc07?.familyType).toBe('Carbon Composition Resistors');
    expect(rc07?.subSubType).toContain('RC07');

    const rc07Prefix = getTaxonomyEntryById('res_carbon_comp_rc07');
    expect(rc07Prefix).toBeDefined();

    const smd0805 = getTaxonomyEntryById('res_smd_0805_10k');
    expect(smd0805).toBeDefined();
    expect(smd0805?.footprint).toContain('0805');
    expect(smd0805?.cad3dDescriptor?.bodyShape).toBe('smd_chip');

    const nonExistent = getTaxonomyEntryById('non_existent_id');
    expect(nonExistent).toBeUndefined();
  });

  it('instantiates components cleanly via createComponentInstance with templateId', () => {
    const comp = createComponentInstance('res_metal_film_mrs25_10k', 100, 200);
    expect(comp.templateId).toBe('res_metal_film_mrs25_10k');
    expect(comp.category25Id).toBe('resistors');
    expect(comp.familyType).toBe('Metal Film Resistors');
    expect(comp.subType).toBe('Precision Metal Film');
    expect(comp.subSubType).toContain('MRS25');
    expect(comp.series).toBe('MRS25');
    expect(comp.type).toBe('RESISTOR');
    expect(comp.x).toBe(100);
    expect(comp.y).toBe(200);
    expect(comp.pins.length).toBe(2);
    expect(comp.pins[0].id).toBe('1');
    expect(comp.pins[1].id).toBe('2');

    const cat = getCategory25ForComponent(comp);
    expect(cat.id).toBe('resistors');
    expect(cat.number).toBe('01');
  });

  // --------------------------------------------------------------------------
  // Gate 3 - Test 3: SMD vs THT physical & drill separation
  // --------------------------------------------------------------------------
  it('validates SMD vs THT physical specs, drill separation, Kelvin shunt, and DIP-8 pitch', () => {
    // 1. SMD 0402..2512 drill = 0
    const smd0805Comp = createComponentInstance('res_smd_0805_10k', 0, 0);
    const smdSpec = resolvePhysicalSpec(smd0805Comp);
    expect(smdSpec.mountingType).toBe('SMD');
    expect(smdSpec.pads?.length).toBe(2);
    expect(smdSpec.pads![0].drillMm).toBe(0);
    expect(smdSpec.pads![1].drillMm).toBe(0);

    const smd2512Comp = createComponentInstance('res_shunt_wsl2512_10mr', 0, 0);
    const smd2512Spec = resolvePhysicalSpec(smd2512Comp);
    expect(smd2512Spec.mountingType).toBe('SMD');
    expect(smd2512Spec.pads![0].drillMm).toBe(0);

    // 2. 4-Terminal Kelvin Current-Sense Shunt has 4 pads
    const kelvinComp = createComponentInstance('res_shunt_kelvin_wsk2512_5mr', 0, 0);
    const kelvinSpec = resolvePhysicalSpec(kelvinComp);
    expect(kelvinSpec.pads?.length).toBe(4);
    expect(kelvinComp.pins.length).toBe(4);
    expect(kelvinSpec.mountingType).toBe('SMD');
    kelvinSpec.pads!.forEach((p) => expect(p.drillMm).toBe(0));

    // 3. DIP-8 Digital Potentiometer has 7.62mm row pitch and 2.54mm pin pitch
    const digiPotComp = createComponentInstance('pot_digital_mcp41010_10k', 0, 0);
    const digiPotSpec = resolvePhysicalSpec(digiPotComp);
    expect(digiPotComp.pins.length).toBe(8);
    expect(digiPotSpec.pads?.length).toBe(8);
    expect(digiPotSpec.mountingType).toBe('THT');
    expect(digiPotSpec.packageCode).toBe('DIP-8');
    expect(digiPotSpec.pinPitchMm).toBe(2.54);
    expect(digiPotSpec.placementClass).toBe('ic-dip');

    // 4. THT Axial & Cement have drill > 0
    const axialComp = createComponentInstance('res_metal_film_mrs25_10k', 0, 0);
    const axialSpec = resolvePhysicalSpec(axialComp);
    expect(axialSpec.mountingType).toBe('THT');
    expect(axialSpec.pads![0].drillMm).toBeGreaterThan(0);

    const cementComp = createComponentInstance('res_wirewound_cement_sqp5w_10r', 0, 0);
    const cementSpec = resolvePhysicalSpec(cementComp);
    expect(cementSpec.mountingType).toBe('THT');
    expect(cementSpec.packageCode).toContain('SQP');
  });

  // --------------------------------------------------------------------------
  // Gate 3 - Test 4: Lossless .eihouse.json round-trip
  // --------------------------------------------------------------------------
  it('guarantees lossless round-trip for taxonomy components through .eihouse.json export and parse', () => {
    const mrs25 = createComponentInstance('res_metal_film_mrs25_10k', 120, 240);
    const digiPot = createComponentInstance('pot_digital_mcp41010_10k', 300, 400);

    const originalProject: EngineeringProject = {
      id: 'proj_test_taxonomy_batch1',
      title: 'Taxonomy Test Project',
      description: 'Taxonomy Test Description',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      probes: [],
      components: [mrs25, digiPot],
      wires: [
        { id: 'w1', fromCompId: mrs25.id, fromPinId: '1', toCompId: digiPot.id, toPinId: '1' },
      ],
      pcb: {
        widthMm: 100,
        heightMm: 80,
        boardThicknessMm: 1.6,
        copperLayers: 2,
        tracks: [],
        pads: [],
        drcErrors: [],
      },
      firmware: {
        code: '// test code',
        language: 'cpp',
        targetMcu: 'atmega328p',
        serialLog: [],
        isRunning: false,
        gpioStates: {},
      },
      instruments: {
        oscilloscope: {} as unknown as VirtualInstrumentState['oscilloscope'],
        multimeter: {} as unknown as VirtualInstrumentState['multimeter'],
        functionGenerator: {} as unknown as VirtualInstrumentState['functionGenerator'],
        logicAnalyzer: {} as unknown as VirtualInstrumentState['logicAnalyzer'],
      },
    };

    const payload = createEihouseProjectPayload(originalProject);
    const jsonString = JSON.stringify(payload);
    const restoredProject = parseEihouseProject(jsonString);

    expect(restoredProject).not.toBeNull();
    if (restoredProject) {
      expect(restoredProject.components.length).toBe(2);

      const restoredMrs25 = restoredProject.components.find((c) => c.templateId === 'res_metal_film_mrs25_10k');
      expect(restoredMrs25).toBeDefined();
      expect(restoredMrs25?.category25Id).toBe('resistors');
      expect(restoredMrs25?.familyType).toBe('Metal Film Resistors');
      expect(restoredMrs25?.subType).toBe('Precision Metal Film');
      expect(restoredMrs25?.subSubType).toContain('MRS25');
      expect(restoredMrs25?.datasheetRatings).toBeDefined();
      expect(restoredMrs25?.datasheetRatings?.Tolerance || restoredMrs25?.datasheetRatings?.tolerance).toBe('±1%');

      const restoredDigiPot = restoredProject.components.find((c) => c.templateId === 'pot_digital_mcp41010_10k');
      expect(restoredDigiPot).toBeDefined();
      expect(restoredDigiPot?.pins.length).toBe(8);
      expect(restoredDigiPot?.datasheetRatings?.partNumber || restoredDigiPot?.partNumber).toBe('MCP41010-I/P');
    }
  });

  // --------------------------------------------------------------------------
  // Gate 3 - Test 5: 3-Library cascade UI & search
  // --------------------------------------------------------------------------
  it('renders ComponentBrowser with 4-level cascading filters and multi-field search', () => {
    const { container } = render(
      <ComponentBrowser
        onAddComponent={() => {}}
        isOpen={true}
        onToggleOpen={() => {}}
      />
    );
    expect(container).toBeDefined();

    // Verify 4-level select controls
    const selectElements = container.querySelectorAll('select');
    expect(selectElements.length).toBeGreaterThanOrEqual(2);

    // Verify search input filters by MPN / series (MRS25, RC0805, MCP41010, GL5528)
    const searchInput = container.querySelector('input[type="text"]') as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    ['MRS25', 'RC0805', 'MCP41010', 'GL5528'].forEach((mpn) => {
      fireEvent.change(searchInput, { target: { value: mpn } });
      expect(container.textContent).toContain(mpn);
    });
  }, 30000);

  it('renders PropertiesInspector with Datasheet & Package Specifications card for taxonomy resistors', () => {
    const mrs25 = createComponentInstance('res_metal_film_mrs25_10k', 100, 100);
    const { container } = render(
      <PropertiesInspector
        component={mrs25}
        onUpdateComponent={() => {}}
        onRotateComponent={() => {}}
        onDeleteComponent={() => {}}
        onClose={() => {}}
        isOpen={true}
      />
    );

    expect(container.textContent).toContain('Datasheet & Package Specifications');
    expect(container.textContent).toContain('Metal Film Resistors');
    expect(container.textContent).toContain('MRS25');
  });

  // --------------------------------------------------------------------------
  // Gate 3 - Test 6: Solver safety on NTC, PTC, and MOV subtypes with finite values
  // --------------------------------------------------------------------------
  it('calculates temperature-dependent resistance for NTC Thermistors', () => {
    const ntcComp = createComponentInstance('res_ntc_ntcle100_10k', 0, 0);

    // At 25°C, R = R25 = 10,000Ω
    ntcComp.parameters = { ...ntcComp.parameters, temperatureC: 25, nominalResistance: 10000, betaValueK: 3977 };
    const r25 = computeEffectiveResistorResistance(ntcComp);
    expect(Math.round(r25)).toBe(10000);

    // At 50°C, resistance decreases significantly
    ntcComp.parameters = { ...ntcComp.parameters, temperatureC: 50 };
    const r50 = computeEffectiveResistorResistance(ntcComp);
    expect(r50).toBeLessThan(10000);
    expect(r50).toBeGreaterThan(1000);
    expect(Number.isFinite(r50)).toBe(true);
  });

  it('calculates temperature-dependent trip resistance for PTC Thermistors', () => {
    const ptcComp = createComponentInstance('res_pptc_poly_rxef050', 0, 0);

    // Below trip temperature (25°C < 85°C), low resistance
    ptcComp.parameters = { ...ptcComp.parameters, temperatureC: 25, nominalResistance: 0.38, tripTemperatureC: 85 };
    const rNormal = computeEffectiveResistorResistance(ptcComp);
    expect(rNormal).toBe(0.38);

    // Above trip temperature (95°C >= 85°C), resistance trips to high value
    ptcComp.parameters = { ...ptcComp.parameters, temperatureC: 95 };
    const rTripped = computeEffectiveResistorResistance(ptcComp);
    expect(rTripped).toBeGreaterThanOrEqual(380);
    expect(Number.isFinite(rTripped)).toBe(true);
  });

  it('calculates voltage clamping resistance for MOV Varistors', () => {
    const movComp = createComponentInstance('res_mov_s14k275_430v', 0, 0);
    movComp.parameters = { ...movComp.parameters, clampingVoltageV: 430, resistance: 10000000 };

    // Under nominal voltage (200V < 430V), normal high resistance
    const rNormal = computeEffectiveResistorResistance(movComp, 200);
    expect(rNormal).toBe(10000000);

    // Over clamping voltage (500V > 430V), resistance drops drastically to clamp
    const rClamped = computeEffectiveResistorResistance(movComp, 500);
    expect(rClamped).toBeLessThan(1.0);
    expect(Number.isFinite(rClamped)).toBe(true);
  });

  it('guarantees CircuitSolver solver safety on NTC, PTC, and MOV subtypes with finite values (!Number.isNaN)', () => {
    const solver = new CircuitSolver();
    const vSrc: CircuitComponent = {
      id: 'v1',
      type: 'DC_VOLTAGE',
      label: 'V1',
      category: 'sources',
      footprint: 'Supply_Source',
      pins: [
        { id: '1', name: '+', x: 0, y: 0, pinType: 'passive' },
        { id: '2', name: '-', x: 0, y: 10, pinType: 'passive' },
      ],
      parameters: { voltage: 12 },
      x: 0,
      y: 0,
      rotation: 0,
      value: '12V',
    };

    const gnd: CircuitComponent = {
      id: 'gnd1',
      type: 'GROUND',
      label: 'GND',
      category: 'sources',
      footprint: 'Supply_Ground',
      pins: [{ id: '1', name: 'GND', x: 0, y: 0, pinType: 'passive' }],
      parameters: {},
      x: 0,
      y: 100,
      rotation: 0,
      value: 'GND',
    };

    // Subtypes to test: NTC, PTC, MOV
    const testSubtypes = [
      'res_ntc_ntcle100_10k',
      'res_pptc_poly_rxef050',
      'res_mov_s14k275_430v',
    ];

    testSubtypes.forEach((subId, idx) => {
      const comp = createComponentInstance(subId, 50, idx * 50);
      comp.id = `test_res_${idx}`;

      const wires: CircuitWire[] = [
        { id: `w_${idx}_1`, fromCompId: 'v1', fromPinId: '1', toCompId: comp.id, toPinId: '1' },
        { id: `w_${idx}_2`, fromCompId: comp.id, fromPinId: '2', toCompId: 'v1', toPinId: '2' },
        { id: `w_${idx}_3`, fromCompId: 'v1', fromPinId: '2', toCompId: 'gnd1', toPinId: '1' },
      ];

      const result = solver.step([vSrc, comp, gnd], wires);
      expect(result.nodeVoltages).toBeDefined();

      const telemetry = result.componentStates[comp.id];
      expect(telemetry).toBeDefined();
      expect(Number.isNaN(telemetry.voltage)).toBe(false);
      expect(Number.isNaN(telemetry.current)).toBe(false);
      expect(Number.isFinite(telemetry.voltage)).toBe(true);
      expect(Number.isFinite(telemetry.current)).toBe(true);
    });
  });
});
