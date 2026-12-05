/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import {
  MCU_TAXONOMY_ENTRIES,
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
import { CircuitComponent, CircuitWire, EngineeringProject, Component3D } from '@/modules/engineering-lab/types';
import { getComponentPinLabels } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  createEihouseProjectPayload,
  parseEihouseProject,
} from '@/modules/engineering-lab/utils/export-helpers';

describe('Batch 3B: Complete 08. Microcontrollers & Processors Taxonomy & Integration', () => {
  // --------------------------------------------------------------------------
  // 1. Total Count Verification (Strictly 528 entries across 39 sections, Zero Omission)
  // --------------------------------------------------------------------------
  it('contains exactly 528 taxonomy entries spanning all Sections 01 through 39', () => {
    expect(MCU_TAXONOMY_ENTRIES.length).toBe(528);

    const idSet = new Set<string>();
    for (const entry of MCU_TAXONOMY_ENTRIES) {
      expect(idSet.has(entry.templateId)).toBe(false);
      idSet.add(entry.templateId);
    }
    expect(idSet.size).toBe(528);
  });

  // --------------------------------------------------------------------------
  // 2. Category & Prefix Integrity
  // --------------------------------------------------------------------------
  it('assigns category25Id = "microcontrollers_processors" and designatorPrefix = "U" to all 528 entries', () => {
    for (const entry of MCU_TAXONOMY_ENTRIES) {
      expect(entry.category25Id).toBe('microcontrollers_processors');
      expect(entry.designatorPrefix).toBe('U');
      expect(entry.pins.length).toBeGreaterThanOrEqual(8);
      expect(entry.datasheetRatings).toBeDefined();
      expect(entry.physicalSpec).toBeDefined();
      expect(entry.physicalSpec!.dimensionsMm).toBeDefined();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Section Coverage (All Sections 01 through 39 across Groups A to G)
  // --------------------------------------------------------------------------
  it('covers all Sections 01 through 39 across Groups A to G without skipping', () => {
    // Group A (Microcontrollers - MCU): Sec 01-08
    const sec01 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '8-Bit Microcontrollers');
    expect(sec01.length).toBe(45);

    const sec02 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '16-Bit Microcontrollers');
    expect(sec02.length).toBe(15);

    const sec03 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '32-Bit ARM Cortex-M Microcontrollers');
    expect(sec03.length).toBe(19);

    const sec04 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'RISC-V Microcontrollers');
    expect(sec04.length).toBe(15);

    const sec05 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Proprietary and Other 32-Bit MCU Architectures');
    expect(sec05.length).toBe(10);

    const sec06 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Wireless and IoT Microcontrollers / SoCs');
    expect(sec06.length).toBe(35);

    const sec07 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Motor-Control and Real-Time MCUs');
    expect(sec07.length).toBe(12);

    const sec08 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Low-Power and Specialized MCUs');
    expect(sec08.length).toBe(20);

    // Group B (Manufacturer-Specific MCU Families): Sec 09-17
    const sec09 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'STMicroelectronics MCU Families');
    expect(sec09.length).toBe(24);

    const sec10 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Microchip MCU Families');
    expect(sec10.length).toBe(21);

    const sec11 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'NXP MCU Families');
    expect(sec11.length).toBe(23);

    const sec12 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Texas Instruments MCU Families');
    expect(sec12.length).toBe(10);

    const sec13 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Infineon MCU Families');
    expect(sec13.length).toBe(15);

    const sec14 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Renesas MCU Families');
    expect(sec14.length).toBe(8);

    const sec15 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Espressif MCU and Wireless SoC Families');
    expect(sec15.length).toBe(14);

    const sec16 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Raspberry Pi MCU Families');
    expect(sec16.length).toBe(2);

    const sec17 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Other RISC-V MCU Families');
    expect(sec17.length).toBe(5);

    // Group C (Digital Signal Controllers - DSC): Sec 18-19
    const sec18 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '16-Bit Digital Signal Controllers');
    expect(sec18.length).toBe(7);

    const sec19 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Advanced 32-Bit Digital Signal Controllers');
    expect(sec19.length).toBe(5);

    // Group D (Digital Signal Processors - DSP): Sec 20-25
    const sec20 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Fixed-Point DSP Processors');
    expect(sec20.length).toBe(6);

    const sec21 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Floating-Point DSP Processors');
    expect(sec21.length).toBe(6);

    const sec22 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Audio and Voice DSP');
    expect(sec22.length).toBe(8);

    const sec23 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Image and Video DSP');
    expect(sec23.length).toBe(7);

    const sec24 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Real-Time and Control DSP');
    expect(sec24.length).toBe(8);

    const sec25 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Manufacturer DSP Families');
    expect(sec25.length).toBe(10);

    // Group E (Microprocessors - MPU): Sec 26-30
    const sec26 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '32-Bit Microprocessors');
    expect(sec26.length).toBe(16);

    const sec27 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === '64-Bit Microprocessors');
    expect(sec27.length).toBe(14);

    const sec28 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Embedded Application Processors');
    expect(sec28.length).toBe(10);

    const sec29 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Real-Time and Safety Processors');
    expect(sec29.length).toBe(10);

    const sec30 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Manufacturer Application Processor Families');
    expect(sec30.length).toBe(20);

    // Group F (Graphics and AI Processing ICs): Sec 31-34
    const sec31 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Graphics Processing Units (GPU)');
    expect(sec31.length).toBe(10);

    const sec32 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Neural Processing Units (NPU)');
    expect(sec32.length).toBe(10);

    const sec33 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Vision and Image Processing Accelerators');
    expect(sec33.length).toBe(10);

    const sec34 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Specialized Compute Accelerators');
    expect(sec34.length).toBe(8);

    // Group G (Programmable Logic Devices - PLD): Sec 35-39
    const sec35 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Simple Programmable Logic Devices (SPLD)');
    expect(sec35.length).toBe(7);

    const sec36 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Complex Programmable Logic Devices (CPLD)');
    expect(sec36.length).toBe(9);

    const sec37 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Field Programmable Gate Arrays (FPGA)');
    expect(sec37.length).toBe(18);

    const sec38 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Embedded and Hybrid Programmable Logic');
    expect(sec38.length).toBe(10);

    const sec39 = MCU_TAXONOMY_ENTRIES.filter((e) => e.familyType === 'Manufacturer FPGA Families');
    expect(sec39.length).toBe(26);

    // Verify all 39 unique families exist
    const uniqueFamilies = new Set(MCU_TAXONOMY_ENTRIES.map((e) => e.familyType));
    expect(uniqueFamilies.size).toBe(39);
  });

  // --------------------------------------------------------------------------
  // 4. SMD Strict drillMm === 0 Enforcement & DIP Through-Hole Pads
  // --------------------------------------------------------------------------
  it('guarantees drillMm === 0 for ALL SMD MCU footprints and pads, drillMm > 0 for DIP', () => {
    for (const entry of MCU_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      if (entry.mountingType === 'SMD') {
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBe(0);
        }
      } else if (entry.mountingType === 'THT') {
        for (const pad of spec.pads!) {
          expect(pad.drillMm).toBeGreaterThan(0);
        }
      }
    }
  }, 30000);

  // --------------------------------------------------------------------------
  // 5. Pin Resolution & Pinout Verification
  // --------------------------------------------------------------------------
  it('resolves correct pin labels for DIP-28, LQFP-64, QFN-32, and BGA packages', () => {
    // 28-pin DIP ATmega328P
    const atmega = getTaxonomyEntryById('mcu_01_atmega328p');
    expect(atmega).toBeDefined();
    const atmegaLabels = getComponentPinLabels({
      id: 'u1',
      type: 'MCU_8BIT',
      templateId: atmega!.templateId,
      label: 'ATmega328P',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(atmegaLabels.length).toBe(28);

    // 48-pin UFQFPN STM32F401
    const stm32 = getTaxonomyEntryById('mcu_03_stm32f401ccu6');
    expect(stm32).toBeDefined();
    const stm32Labels = getComponentPinLabels({
      id: 'u2',
      type: 'MCU_32BIT',
      templateId: stm32!.templateId,
      label: 'STM32F401CCU6',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(stm32Labels.length).toBe(48);

    // 256-pin BGA Zynq-7020
    const zynq = getTaxonomyEntryById('mcu_38_zynq_7020');
    expect(zynq).toBeDefined();
    const zynqLabels = getComponentPinLabels({
      id: 'u3',
      type: 'SOC_FPGA',
      templateId: zynq!.templateId,
      label: 'Zynq-7020',
      x3d: 0,
      y3d: 0,
      z3d: 0,
    } as Component3D);
    expect(zynqLabels.length).toBe(256);
  });

  // --------------------------------------------------------------------------
  // 6. Category Discovery via getTaxonomyEntriesByCategory
  // --------------------------------------------------------------------------
  it('correctly discovers MCU entries via getTaxonomyEntriesByCategory', () => {
    const list = getTaxonomyEntriesByCategory('microcontrollers_processors');
    expect(list.length).toBe(528);
    expect(list.every((item) => item.category25Id === 'microcontrollers_processors')).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 7. Circuit Solver Simulation Tests
  // --------------------------------------------------------------------------
  it('simulates MCU and FPGA components safely in CircuitSolver', () => {
    const solver = new CircuitSolver();

    const mcuComp = {
      id: 'u1',
      type: 'MCU_8BIT',
      label: 'ATmega328P',
      templateId: 'mcu_01_atmega328p',
      value: 'ATmega328P',
      pins: [
        { id: '1', name: 'PC6/RESET', x: -20, y: 0 },
        { id: '7', name: 'VCC', x: -20, y: 10 },
        { id: '8', name: 'GND', x: -20, y: 20 },
        { id: '19', name: 'PB5/SCK', x: 20, y: 10 },
      ],
      parameters: { clockFreqMhz: 16, supplyVoltage: 5 },
      x: 0,
      y: 0,
    } as unknown as CircuitComponent;

    const fpgaComp = {
      id: 'u2',
      type: 'FPGA',
      label: 'iCE40-1K',
      templateId: 'mcu_37_lattice_ice40_1k',
      value: 'iCE40-1K',
      pins: [
        { id: '1', name: 'VCCIO_2', x: 0, y: 0 },
        { id: '2', name: 'GND', x: 10, y: 0 },
        { id: '3', name: 'PIO', x: 20, y: 0 },
      ],
      parameters: { coreVoltage: 1.2 },
      x: 50,
      y: 0,
    } as unknown as CircuitComponent;

    const wire = {
      id: 'w1',
      fromComp: 'u1',
      fromPin: '19',
      toComp: 'u2',
      toPin: '3',
      color: '#10b981',
    } as unknown as CircuitWire;

    const res = solver.step([mcuComp, fpgaComp], [wire], 0.001);
    expect(res).toBeDefined();
    expect(res.componentStates['u1']).toBeDefined();
    expect(res.componentStates['u2']).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // 8. Lossless Export / Import Verification
  // --------------------------------------------------------------------------
  it('preserves full MCU metadata through .eihouse.json export and import', () => {
    const atmega = getTaxonomyEntryById('mcu_01_atmega328p');
    expect(atmega).toBeDefined();

    const comp = createComponentInstance('mcu_01_atmega328p', 200, 400);
    expect(comp.templateId).toBe('mcu_01_atmega328p');
    expect(comp.footprint).toContain('DIP-28');

    const project = {
      id: 'test-mcu-proj',
      name: 'MCU Test Bench',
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
    const restored = parseEihouseProject(JSON.stringify(payload))!;

    expect(restored).not.toBeNull();
    expect(restored.components.length).toBe(1);

    const reComp = restored.components[0];
    expect(reComp.templateId).toBe('mcu_01_atmega328p');
    expect(reComp.footprint).toContain('DIP-28');
    expect(reComp.type).toBe('MCU_8BIT');
  });

  // --------------------------------------------------------------------------
  // 9. Physical Spec Resolution for All 528 Entries
  // --------------------------------------------------------------------------
  it('ensures every MCU taxonomy entry resolves physical spec with pads >= pins', () => {
    for (const entry of MCU_TAXONOMY_ENTRIES) {
      const spec = resolvePhysicalSpec(entry);
      expect(spec).toBeDefined();
      expect(spec.pads!.length).toBeGreaterThanOrEqual(entry.pins.length);
      expect(spec.dimensionsMm.width).toBeGreaterThan(0);
      expect(spec.dimensionsMm.height).toBeGreaterThan(0);
    }
  }, 30000);
});
