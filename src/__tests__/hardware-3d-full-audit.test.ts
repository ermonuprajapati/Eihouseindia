import { describe, it, expect } from 'vitest';
import { COMPONENT_CATALOG, createComponentInstance, findCatalogTemplate } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { MASTER_TAXONOMY_ENTRIES, getTaxonomyEntryById } from '@/modules/engineering-lab/circuit-engine/taxonomy';
import { buildGenericQuadPads } from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { VirtualMcuRuntime } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import {
  resolve3DModelType,
  resolve3DPartMarking,
  getDynamicTaxonomyPins3D,
  isGenuine9VBatteryModel,
  isSmdComponent,
  Canonical3DModelType,
} from '@/modules/engineering-lab/studio-3d/resolve-3d-model';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { resolve3DWireToSchematicConnections, getComponentPinHole } from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import {
  WORKBENCH_TOP_Y,
  BREADBOARD_TOP_Y,
  BREADBOARD_INSERTION_DEPTH,
  BREADBOARD_PITCH,
  START_X,
  PITCH_X,
  areAllPinsInBreadboardHoles,
  getComponentElevationSpec,
  getComponentPinOffsets,
  snapComponentToSurface,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import { getComponentPinLabels } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import { buildWire3DCurvePoints } from '@/modules/engineering-lab/studio-3d/Wire3DTube';
import * as THREE from 'three';
import { mapCircuitCompTo3DType, compute3DSnapshotDiff } from '@/components/engineering-lab/Panels/Virtual3dStudio';
import { PcbGenerator } from '@/modules/engineering-lab/pcb-engine/pcb-generator';

describe('0.0001% ZERO-SKIP: All 8,880 Entries, 3D Hardware CAD, Top-Left Pin Order, Supplies, Motors & AT89S52', () => {
  it('verifies ALL 8,880 catalog entries (174 legacy + 8,706 taxonomy) resolve valid 3D models, pins, labels & elevations with ZERO skips', () => {
    expect(MASTER_TAXONOMY_ENTRIES.length).toBe(8706);
    expect(COMPONENT_CATALOG.length).toBe(174 + 8706);

    expect(WORKBENCH_TOP_Y).toBe(0.0);
    expect(BREADBOARD_TOP_Y).toBe(8.5);
    expect(BREADBOARD_INSERTION_DEPTH).toBe(3.6);
    expect(BREADBOARD_PITCH).toBe(2.54);

    const badThtOffsets: Array<{ id: string; type: string; pins: number; offsets: number; fp: string }> = [];
    const badTaxFootprints: Array<{ id: string; fp: string; expected: number; actual: number }> = [];
    const badGenericPins: string[] = [];
    const missingRatings: string[] = [];
    const duplicatePinIds: string[] = [];
    const badThtDrills: string[] = [];
    let verifiedCount = 0;
    for (const tmpl of COMPONENT_CATALOG) {
      const id = tmpl.templateId || tmpl.type;
      const dsRatings = (tmpl as { datasheetRatings?: Record<string, unknown> }).datasheetRatings;
      if (!dsRatings || Object.keys(dsRatings).length === 0) {
        missingRatings.push(id);
      }
      if (!tmpl.manufacturer || !tmpl.partNumber) {
        missingRatings.push(`meta:${id}`);
      }
      const pSet = new Set(tmpl.pins.map((p) => p.id));
      if (pSet.size !== tmpl.pins.length) {
        duplicatePinIds.push(id);
      }
      if (tmpl.templateId) {
        if (tmpl.pins.some((p) => /^Pin \d+$/i.test(p.name || ''))) {
          badGenericPins.push(tmpl.templateId);
        }
        const fpMatch = (tmpl.footprint || '').toUpperCase().match(/(?:^|[:_\-])(DIP|SOIC|SOP|TSSOP|MSOP|SSOP|LQFP|TQFP|QFP|QFN|BGA|LGA|PLCC)-(\d+)/);
        if (fpMatch) {
          const expected = parseInt(fpMatch[2], 10);
          if (tmpl.pins.length !== expected) {
            badTaxFootprints.push({ id: tmpl.templateId, fp: tmpl.footprint || '', expected, actual: tmpl.pins.length });
          }
        }
        if (tmpl.mountingType === 'THT' && tmpl.physicalSpec?.pads?.some((p) => !p.drillMm || p.drillMm <= 0)) {
          badThtDrills.push(tmpl.templateId);
        }
      }
      const model: Canonical3DModelType = resolve3DModelType(tmpl.type, tmpl.footprint, {
        ...(tmpl.defaultParams || {}),
        ...(tmpl.templateId ? { templateId: tmpl.templateId } : {}),
        ...(tmpl.mountingType ? { mountingType: tmpl.mountingType } : {}),
        ...(tmpl.packageType ? { packageType: tmpl.packageType } : {}),
      });
      expect(typeof model).toBe('string');
      expect(model.length).toBeGreaterThan(0);

      const dynPins = getDynamicTaxonomyPins3D(tmpl.type, {
        templateId: tmpl.templateId,
        footprint: tmpl.footprint,
        mountingType: tmpl.mountingType,
        packageType: tmpl.packageType,
        pins: tmpl.pins,
        parameters: tmpl.defaultParams,
        value: tmpl.defaultValue,
        partNumber: tmpl.partNumber,
      });
      expect(dynPins).not.toBeNull();
      expect(dynPins!.length).toBe(tmpl.pins.length);
      for (const p of dynPins!) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(Number.isFinite(p.z)).toBe(true);
      }

      const elev = getComponentElevationSpec(tmpl.type, {
        templateId: tmpl.templateId,
        footprint: tmpl.footprint,
        mountingType: tmpl.mountingType,
        packageType: tmpl.packageType,
        pins: tmpl.pins,
      });
      expect(Number.isFinite(elev.localMinY)).toBe(true);
      expect(Number.isFinite(elev.localMinBodyY)).toBe(true);

      const offsets = getComponentPinOffsets(tmpl.type, {
        templateId: tmpl.templateId,
        footprint: tmpl.footprint,
        mountingType: tmpl.mountingType,
        packageType: tmpl.packageType,
        pins: tmpl.pins,
      });
      if (tmpl.templateId && tmpl.mountingType === 'THT' && offsets.length !== tmpl.pins.length) {
        badThtOffsets.push({
          id: tmpl.templateId || tmpl.type,
          type: tmpl.type,
          pins: tmpl.pins.length,
          offsets: offsets.length,
          fp: tmpl.footprint || '',
        });
      }

      const compInst = createComponentInstance(tmpl.templateId || tmpl.type, 100, 100);
      const mapped = mapCircuitCompTo3DType(compInst);
      expect(typeof mapped).toBe('string');
      expect(mapped.length).toBeGreaterThan(0);

      const labels = getComponentPinLabels({
        id: compInst.id,
        type: mapped,
        templateId: compInst.templateId,
        footprint: compInst.footprint,
        label: compInst.label,
        value: compInst.value,
        parameters: { ...(compInst.parameters || {}), originalType: compInst.type },
        x3d: 0,
        y3d: 0,
        z3d: 0,
        rotY: 0,
      });
      expect(labels.length).toBeGreaterThan(0);
      verifiedCount++;
    }
    expect(missingRatings).toEqual([]);
    expect(duplicatePinIds).toEqual([]);
    expect(badGenericPins).toEqual([]);
    expect(badTaxFootprints).toEqual([]);
    expect(badThtDrills).toEqual([]);
    expect(badThtOffsets).toEqual([]);
    expect(verifiedCount).toBe(8880);
  });

  it('verifies 12V DC supply, 1-Phase 230VAC, 3-Phase 400VAC, 24V SMPS & motors never render as 2-pin connectors or DIP fallbacks', () => {
    expect(resolve3DModelType('DC_SUPPLY_12V', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical')).toBe('BATTERY_9V');
    expect(resolve3DModelType('AC_MAINS_230V', 'Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical')).toBe('BATTERY_9V');
    expect(resolve3DModelType('POWER_SUPPLY_24V', 'Chassis')).toBe('BATTERY_9V');
    expect(resolve3DModelType('ACTUATOR_DC_MOTOR', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical')).toBe('ELECTRIC_MOTOR');
    expect(resolve3DModelType('ACTUATOR_DC_FAN', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical')).toBe('ELECTRIC_MOTOR');
    expect(resolve3DModelType('ACTUATOR_STEPPER_NEMA17', 'Chassis')).toBe('ELECTRIC_MOTOR');
    expect(resolve3DModelType('MOTOR_3PHASE', 'Chassis')).toBe('ELECTRIC_MOTOR');
  });

  it('verifies Top-Right -> Top-Left JEDEC CCW Pin 1 orientation across SOIC, QFP/QFN, and wide DIP-40 (AT89S52)', () => {
    // SOIC-8: Pins 1..4 on TOP row (z < 0) right-to-left (Pin 1 Top-Right, Pin 4 Top-Left), Pin 5..8 bottom left-to-right
    const soicPins = getDynamicTaxonomyPins3D('OPAMP_IC', {
      footprint: 'Package_SO:SOIC-8_3.9x4.9mm_P1.27mm',
      mountingType: 'SMD',
      packageType: 'SMD',
      pins: Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), name: String(i + 1) })),
    });
    expect(soicPins).not.toBeNull();
    expect(soicPins![0].z).toBeLessThan(0);
    expect(soicPins![0].x).toBeGreaterThan(soicPins![3].x);
    expect(soicPins![7].z).toBeGreaterThan(0);
    expect(soicPins![7].x).toBeGreaterThan(soicPins![4].x);

    // QFP-32 Quad: Pin 1 starts Top-Right (> 0, -halfSpan) and proceeds CCW through Top-Left -> Bottom-Left -> Bottom-Right
    const qfpPads = buildGenericQuadPads(
      Array.from({ length: 32 }, (_, i) => ({ id: String(i + 1) })),
      32,
      0.8,
      7.0
    );
    expect(qfpPads[0].yMm).toBeCloseTo(-3.5, 2);
    expect(qfpPads[0].xMm).toBeGreaterThan(0);
    expect(qfpPads[31].xMm).toBeCloseTo(3.5, 2);

    // AT89S52 (DIP-40 wide 15.24mm): Pin 1 Top-Right (+x, -7.62) -> Pin 20 Top-Left (-x, -7.62) -> Pin 21 Bottom-Left (-x, +7.62) -> Pin 40 VCC Bottom-Right (+x, +7.62)
    const at89 = getTaxonomyEntryById('mcu_01_89s52')!;
    expect(at89).toBeDefined();
    expect(at89.pins).toHaveLength(40);
    // Vertical 2D schematic pins: Pin 1 starts Top-Right (+x, -y) -> Pin 20 Bottom-Right -> Pin 21 Bottom-Left -> Pin 40 ends Top-Left (-x, -y)
    expect(at89.pins[0].x).toBeGreaterThan(0);
    expect(at89.pins[0].y).toBeLessThan(0);
    expect(at89.pins[19].x).toBeGreaterThan(0);
    expect(at89.pins[19].y).toBeGreaterThan(0);
    expect(at89.pins[20].x).toBeLessThan(0);
    expect(at89.pins[20].y).toBeGreaterThan(0);
    expect(at89.pins[39].x).toBeLessThan(0);
    expect(at89.pins[39].y).toBeLessThan(0);
    expect(resolve3DModelType(at89.type, at89.footprint, { templateId: at89.templateId })).toBe('DIP_PACKAGE');
    const at89Pins3d = getDynamicTaxonomyPins3D(at89.type, at89);
    expect(at89Pins3d).not.toBeNull();
    expect(at89Pins3d![0].z).toBeCloseTo(-7.62, 2);
    expect(at89Pins3d![19].z).toBeCloseTo(-7.62, 2);
    expect(at89Pins3d![0].x).toBeGreaterThan(at89Pins3d![19].x);
    expect(at89Pins3d![39].z).toBeCloseTo(7.62, 2);
    expect(at89Pins3d![39].x).toBeCloseTo(at89Pins3d![0].x, 2);

    // Verify AT89S52 DIP-40 PCB pad width is 15.24mm (+/- 7.62mm)
    const at89Inst = createComponentInstance('mcu_01_89s52', 100, 100);
    const pcbPads = PcbGenerator.calculateFootprintPads(at89Inst, 100, 100, 0);
    expect(pcbPads).toHaveLength(40);
    const p1 = pcbPads.find((p) => p.pinId === '1')!;
    const p40 = pcbPads.find((p) => p.pinId === '40')!;
    expect(Math.abs(p1.y - p40.y)).toBeCloseTo(15.24, 1);

    // Verify AT89S52 (600mil wide DIP-40: ±7.62mm) snaps cleanly to ±1.27mm so rows align to Row D (-6.35) & Row H (+8.89)
    const snapped = snapComponentToSurface(
      {
        id: 'u_89s52',
        type: 'MCU_8BIT',
        templateId: 'mcu_01_89s52',
        footprint: at89.footprint,
        label: 'AT89S52',
        value: '89S52',
        parameters: {},
        x3d: 0,
        y3d: 0,
        z3d: 1,
        rotY: 0,
      },
      true,
      1
    );
    expect(Math.abs(snapped.z3d)).toBeCloseTo(1.27, 2);
    expect(areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, 0, 1, snapped)).toBe(true);
    expect(snapped.y3d).toBeGreaterThanOrEqual(8.5);
  });

  it('verifies CircuitSolver working logic: 12V Supply, 1-Phase/3-Phase AC Mains, DC/Stepper/3-Phase Motors, AT89S52 & Drivers', () => {
    const solver = new CircuitSolver();

    // 1. 12V Supply driving 12V DC Fan + AT89S52 (8051 runtime) + L293D / ULN2003
    const gnd = createComponentInstance('GROUND', 0, 100);
    const sup12 = createComponentInstance('DC_SUPPLY_12V', 0, 0);
    const fan12 = createComponentInstance('ACTUATOR_DC_FAN', 100, 0);
    const dcMotor = createComponentInstance('ACTUATOR_DC_MOTOR', 150, 0);
    const stepper = createComponentInstance('ACTUATOR_STEPPER_NEMA17', 200, 0);
    const res = solver.step(
      [gnd, sup12, fan12, dcMotor, stepper],
      [
        { id: 'w0', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: sup12.id, toPinId: 'n', points: [] },
        { id: 'w1', fromCompId: sup12.id, fromPinId: 'p', toCompId: fan12.id, toPinId: 'p', points: [] },
        { id: 'w2', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: fan12.id, toPinId: 'n', points: [] },
        { id: 'w3', fromCompId: sup12.id, fromPinId: 'p', toCompId: dcMotor.id, toPinId: 'p', points: [] },
        { id: 'w4', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: dcMotor.id, toPinId: 'n', points: [] },
        { id: 'w5', fromCompId: sup12.id, fromPinId: 'p', toCompId: stepper.id, toPinId: 'a1', points: [] },
        { id: 'w6', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: stepper.id, toPinId: 'a2', points: [] },
      ],
      0.01
    );
    expect(res.componentStates[sup12.id].voltage).toBeCloseTo(12.0, 1);
    expect(res.componentStates[fan12.id].on).toBe(true);
    expect(res.componentStates[fan12.id].rpm).toBeGreaterThan(100);
    expect(res.componentStates[dcMotor.id].on).toBe(true);
    expect(res.componentStates[dcMotor.id].current).toBeGreaterThan(0.3);
    expect(res.componentStates[stepper.id].on).toBe(true);

    // 2. 1-Phase 230VAC Mains + 3-Phase VFD + 3-Phase Induction Motor
    solver.reset();
    const ac1 = createComponentInstance('AC_MAINS_230V', 0, 200);
    const vfd = createComponentInstance('VFD_DRIVE', 100, 200);
    const m3p = createComponentInstance('MOTOR_3PHASE', 200, 200);
    const gndAc = createComponentInstance('GROUND', 0, 300);
    const resAc = solver.step(
      [gndAc, ac1, vfd, m3p],
      [
        { id: 'wa0', fromCompId: gndAc.id, fromPinId: 'gnd', toCompId: ac1.id, toPinId: 'n', points: [] },
        { id: 'wa1', fromCompId: ac1.id, fromPinId: 'l', toCompId: vfd.id, toPinId: 'l1', points: [] },
        { id: 'wa2', fromCompId: vfd.id, fromPinId: 'u', toCompId: m3p.id, toPinId: 'u1', points: [] },
        { id: 'wa3', fromCompId: vfd.id, fromPinId: 'v', toCompId: m3p.id, toPinId: 'v1', points: [] },
        { id: 'wa4', fromCompId: vfd.id, fromPinId: 'w', toCompId: m3p.id, toPinId: 'w1', points: [] },
        // Star neutral tie on u2, v2, w2
        { id: 'wa5', fromCompId: m3p.id, fromPinId: 'u2', toCompId: m3p.id, toPinId: 'v2', points: [] },
        { id: 'wa6', fromCompId: m3p.id, fromPinId: 'v2', toCompId: m3p.id, toPinId: 'w2', points: [] },
      ],
      0.005 // 1/4 cycle @ 50Hz => Peak 325.27V
    );
    expect(Math.abs(resAc.componentStates[ac1.id].voltage)).toBeGreaterThan(200);
    expect(resAc.componentStates[m3p.id].on).toBe(true);
    expect(resAc.componentStates[m3p.id].current).toBeGreaterThan(5);
    expect(resAc.componentStates[m3p.id].rpm).toBeGreaterThan(500);

    // 3. AT89S52 VirtualMcuRuntime + CircuitSolver GPIO -> Pin 1 (P1.0)
    const runtime = new VirtualMcuRuntime();
    const tick = runtime.executeCycle({
      code: 'void setup(){ pinMode(P1_0, OUTPUT); } void loop(){ digitalWrite(P1_0, HIGH); }',
      language: 'cpp',
      targetMcu: 'AT89S52',
      boardId: 'at89s52',
      serialLog: [],
      isRunning: true,
      gpioStates: {},
    });
    expect(tick.executionError).toBeUndefined();
    expect(tick.gpioUpdates['P1.0']?.value).toBe(1);

    solver.reset();
    const at89Comp = createComponentInstance('mcu_01_89s52', 100, 100);
    const vcc8051 = createComponentInstance('DC_VOLTAGE', 0, 100);
    vcc8051.parameters = { ...vcc8051.parameters, voltage: 5 };
    const rLimit = createComponentInstance('RESISTOR', 150, 100);
    rLimit.parameters = { ...rLimit.parameters, resistance: 220 };
    const led8051 = createComponentInstance('LED', 200, 100);
    const gnd8051 = createComponentInstance('GROUND', 0, 200);
    const res8051 = solver.step(
      [gnd8051, vcc8051, at89Comp, rLimit, led8051],
      [
        { id: 'w8_vcc', fromCompId: vcc8051.id, fromPinId: 'p', toCompId: at89Comp.id, toPinId: '40', points: [] },
        { id: 'w8_gnd', fromCompId: vcc8051.id, fromPinId: 'n', toCompId: gnd8051.id, toPinId: 'gnd', points: [] },
        { id: 'w8_icg', fromCompId: at89Comp.id, fromPinId: '20', toCompId: gnd8051.id, toPinId: 'gnd', points: [] },
        { id: 'w8_1', fromCompId: at89Comp.id, fromPinId: '1', toCompId: rLimit.id, toPinId: '1', points: [] },
        { id: 'w8_1b', fromCompId: rLimit.id, fromPinId: '2', toCompId: led8051.id, toPinId: 'a', points: [] },
        { id: 'w8_2', fromCompId: led8051.id, fromPinId: 'k', toCompId: gnd8051.id, toPinId: 'gnd', points: [] },
      ],
      0.01,
      1.0,
      undefined,
      tick.gpioUpdates
    );
    expect(res8051.componentStates[led8051.id].on).toBe(true);
    expect(res8051.componentStates[led8051.id].voltage).toBeGreaterThan(1.5);
  });

  it('verifies O(1) catalog template lookups and MCU real-time Fault/Reset lock & unlock behavior', () => {
    // 1. O(1) catalog resolution parity
    expect(findCatalogTemplate('AT89S52', 'mcu_01_89s52')?.templateId).toBe('mcu_01_89s52');
    expect(findCatalogTemplate('DC_SUPPLY_12V')?.type).toBe('DC_SUPPLY_12V');
    expect(findCatalogTemplate('AC_MAINS_230V')?.type).toBe('AC_MAINS_230V');
    expect(findCatalogTemplate('MOTOR_3PHASE')?.type).toBe('MOTOR_3PHASE');

    // 2. MCU Fault Lock latches execution cleanly and unlocks on Reset/Resume
    const rt = new VirtualMcuRuntime();
    const fw = {
      code: 'void setup(){ pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, HIGH); Serial.println("TICK"); }',
      language: 'cpp' as const,
      targetMcu: 'ATmega328P',
      boardId: 'arduino-uno',
      serialLog: [],
      isRunning: true,
      gpioStates: {},
    };
    const r1 = rt.executeCycle(fw, { isPowered: true, isFaultLocked: false });
    expect(r1.gpioUpdates[13]?.value).toBe(1);
    expect(r1.serialLines.some((l) => l.includes('TICK'))).toBe(true);

    // Latch fault lock -> execution halts cleanly with zero new serial/GPIO progression
    rt.pause();
    const rLocked = rt.executeCycle(
      { ...fw, code: 'void setup(){ pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, LOW); Serial.println("SHOULD_NOT_RUN"); }' },
      { isPowered: true, isFaultLocked: true }
    );
    expect(rLocked.serialLines).toEqual([]);
    expect(rLocked.gpioUpdates[13]?.value).toBe(1);

    // Reset & Unlock -> MCU resumes clean real-time execution
    rt.resetGpio();
    rt.resume();
    const rUnlocked = rt.executeCycle(
      { ...fw, code: 'void setup(){ pinMode(13, OUTPUT); } void loop(){ digitalWrite(13, LOW); Serial.println("UNLOCKED"); }' },
      { isPowered: true, isFaultLocked: false }
    );
    expect(rUnlocked.serialLines.some((l) => l.includes('UNLOCKED'))).toBe(true);
    expect(rUnlocked.gpioUpdates[13]?.value).toBe(0);
  });

  it('verifies Virtual3dStudio mapped supplies/displays/motors retain originalType pins & SIM/TEST_EQUIP sources solve', () => {
    // 1. Mapped 3D bucket types with originalType preserve chassis supply & motor & display pinouts
    const sup12Labels = getComponentPinLabels({
      id: 'sup12',
      type: 'BATTERY_9V',
      label: '12V Supply',
      value: '12V',
      parameters: { originalType: 'DC_SUPPLY_12V' },
      x3d: 0,
      y3d: 0,
      z3d: 0,
      rotY: 0,
    });
    expect(sup12Labels.map((p) => p.id)).toEqual(['p', 'n']);
    expect(sup12Labels[0].localPos[2]).toBeCloseTo(8.2, 2);

    const ac1Labels = getComponentPinLabels({
      id: 'ac1',
      type: 'BATTERY_9V',
      label: '1-Phase 230VAC',
      value: '230V 50Hz',
      parameters: { originalType: 'AC_MAINS_230V' },
      x3d: 0,
      y3d: 0,
      z3d: 0,
      rotY: 0,
    });
    expect(ac1Labels.map((p) => p.id)).toEqual(['l', 'n', 'pe']);
    expect(ac1Labels[0].localPos[2]).toBeCloseTo(8.2, 2);

    const simLabels = getComponentPinLabels({
      id: 'sim1',
      type: 'BATTERY_9V',
      templateId: 'batt_53_sim_voltage_source_01',
      label: 'Sim 5V',
      value: '5V',
      parameters: { originalType: 'SIM_VOLTAGE_SOURCE' },
      x3d: 0,
      y3d: 0,
      z3d: 0,
      rotY: 0,
    });
    expect(simLabels).toHaveLength(2);

    // 2. SIM_VOLTAGE_SOURCE & TEST_EQUIP_SOURCE solve electrically even as bare instances
    const solver = new CircuitSolver();
    const simSrc = createComponentInstance('batt_53_sim_voltage_source_01', 0, 0);
    const loadR = createComponentInstance('RESISTOR', 100, 0);
    loadR.parameters = { ...loadR.parameters, resistance: 100 };
    const gndSim = createComponentInstance('GROUND', 0, 100);
    const simRes = solver.step(
      [gndSim, simSrc, loadR],
      [
        { id: 'ws0', fromCompId: gndSim.id, fromPinId: 'gnd', toCompId: simSrc.id, toPinId: 'neg', points: [] },
        { id: 'ws1', fromCompId: simSrc.id, fromPinId: 'pos', toCompId: loadR.id, toPinId: '1', points: [] },
        { id: 'ws2', fromCompId: loadR.id, fromPinId: '2', toCompId: gndSim.id, toPinId: 'gnd', points: [] },
      ],
      0.01
    );
    expect(simRes.componentStates[loadR.id].voltage).toBeCloseTo(5.0, 1);
    expect(simRes.componentStates[loadR.id].current).toBeCloseTo(0.05, 2);
  });

  it('verifies screenshot 1_2.png hardware CAD fixes (5V mini motor, changeover switch, soft starter, 3P sinewave reactor) & non-overlapping quad IC pins', () => {
    // 1. 5V DC Mini Motor -> ELECTRIC_MOTOR (never TERMINAL_BLOCK)
    const miniMotor = findCatalogTemplate('ACTUATOR_DC_MOTOR')!;
    expect(resolve3DModelType(miniMotor.type, miniMotor.footprint, { model3d: miniMotor.model3d })).toBe('ELECTRIC_MOTOR');

    // 2. Manual 3-Phase Changeover Switch -> SWITCHGEAR_CONTACTOR (never TERMINAL_BLOCK) + MNA 3-phase switching
    const changeover = findCatalogTemplate('SWITCH_CHANGEOVER')!;
    expect(resolve3DModelType(changeover.type, changeover.footprint, { model3d: changeover.model3d })).toBe('SWITCHGEAR_CONTACTOR');
    const swPins = getDynamicTaxonomyPins3D(changeover.type, changeover)!;
    expect(swPins).toHaveLength(6);
    expect(swPins[0].z).toBeLessThan(0);
    expect(swPins[3].z).toBeGreaterThan(0);

    // Verify 3-Phase Changeover Switch conducts S1 -> LOAD electrically in CircuitSolver
    const swSolver = new CircuitSolver();
    const acGrid = createComponentInstance('AC_MAINS_230V', 0, 0);
    const cos = createComponentInstance('SWITCH_CHANGEOVER', 100, 0);
    const rLoad = createComponentInstance('RESISTOR', 200, 0);
    rLoad.parameters = { ...rLoad.parameters, resistance: 100 };
    const gndSw = createComponentInstance('GROUND', 0, 100);
    const cosRes = swSolver.step(
      [gndSw, acGrid, cos, rLoad],
      [
        { id: 'c0', fromCompId: gndSw.id, fromPinId: 'gnd', toCompId: acGrid.id, toPinId: 'n', points: [] },
        { id: 'c1', fromCompId: acGrid.id, fromPinId: 'l', toCompId: cos.id, toPinId: 's1_l1', points: [] },
        { id: 'c2', fromCompId: cos.id, fromPinId: 'load_l1', toCompId: rLoad.id, toPinId: '1', points: [] },
        { id: 'c3', fromCompId: rLoad.id, fromPinId: '2', toCompId: gndSw.id, toPinId: 'gnd', points: [] },
      ],
      0.005
    );
    expect(Math.abs(cosRes.componentStates[rLoad.id].voltage)).toBeGreaterThan(200);

    // 3. Electronic 3-Phase Thyristor Soft Starter -> SWITCHGEAR_CONTACTOR & real marking (never 'ELECTRONIC')
    const softStarter = findCatalogTemplate('SOFT_STARTER')!;
    expect(resolve3DModelType(softStarter.type, softStarter.footprint, { model3d: softStarter.model3d })).toBe('SWITCHGEAR_CONTACTOR');
    expect(resolve3DPartMarking(softStarter.type, softStarter.defaultValue, softStarter.name)).not.toBe('ELECTRONIC');

    // 4. 3-Phase Sine-Wave Filter Reactor -> INDUCTOR (never TRANSFORMER / XFMR EI-ISO)
    const sineReactor = getTaxonomyEntryById('rct_line_sine_wave_filter_reactor')!;
    expect(sineReactor).toBeDefined();
    expect(resolve3DModelType(sineReactor.type, sineReactor.footprint, { templateId: sineReactor.templateId })).toBe('INDUCTOR');

    // 5. No overlapping ("chipki") quad QFP/QFN pins up to 64 pins, and SOIC-28 stays dual-row
    const qfp64Pins = getDynamicTaxonomyPins3D('MCU_32BIT', {
      footprint: 'Package_QFP:LQFP-64_10x10mm_P0.5mm',
      mountingType: 'SMD',
      packageType: 'SMD',
      pins: Array.from({ length: 64 }, (_, i) => ({ id: String(i + 1), name: `P${i + 1}` })),
    })!;
    expect(qfp64Pins).toHaveLength(64);
    for (let i = 0; i < qfp64Pins.length; i++) {
      for (let j = i + 1; j < qfp64Pins.length; j++) {
        const dx = qfp64Pins[i].x - qfp64Pins[j].x;
        const dz = qfp64Pins[i].z - qfp64Pins[j].z;
        expect(Math.hypot(dx, dz)).toBeGreaterThanOrEqual(0.7);
      }
    }
    const soic28Pins = getDynamicTaxonomyPins3D('LOGIC_IC', {
      footprint: 'Package_SO:SOIC-28W_7.5x17.9mm_P1.27mm',
      mountingType: 'SMD',
      packageType: 'SMD',
      pins: Array.from({ length: 28 }, (_, i) => ({ id: String(i + 1), name: `P${i + 1}` })),
    })!;
    expect(soic28Pins[0].z).toBeLessThan(0);
    expect(soic28Pins[13].z).toBeLessThan(0);
    expect(soic28Pins[14].z).toBeGreaterThan(0);
  });

  it('verifies screenshot 2.jpg fix: Arduino Uno D13 + 330kΩ + Red LED does NOT trigger false 45mA fault, while true >40mA overload still faults and resets', () => {
    const solver = new CircuitSolver();
    const uno = createComponentInstance('ARDUINO_UNO', 0, 0);
    const r330k = createComponentInstance('RESISTOR', 120, 0);
    r330k.value = '330kΩ';
    r330k.parameters = { ...r330k.parameters, resistance: 330000 };
    const ledRed = createComponentInstance('LED', 220, 0);
    ledRed.parameters = { ...ledRed.parameters, color: 'red' };
    const gpioHigh = { 13: { mode: 'OUTPUT' as const, value: 1 as const, analogVal: 0 } };

    // 1. Valid 330kΩ + Red LED on D13 -> ~9µA, NO false 45mA fault!
    const okRes = solver.step(
      [uno, r330k, ledRed],
      [
        { id: 'w1', fromCompId: uno.id, fromPinId: 'D13', toCompId: r330k.id, toPinId: '1', points: [] },
        { id: 'w2', fromCompId: r330k.id, fromPinId: '2', toCompId: ledRed.id, toPinId: 'a', points: [] },
        { id: 'w3', fromCompId: ledRed.id, fromPinId: 'k', toCompId: uno.id, toPinId: 'GND_3', points: [] },
      ],
      0.01,
      1.0,
      undefined,
      gpioHigh
    );
    expect(okRes.faults?.some((f) => f.compId === uno.id)).toBeFalsy();
    expect(okRes.componentStates[uno.id]?.status).not.toBe('BURNED');
    expect(okRes.componentStates[uno.id]?.burned).toBeFalsy();
    expect(Math.abs(okRes.componentStates[r330k.id]?.current || 0)).toBeLessThan(0.0001);
    expect(Math.abs(okRes.wireCurrents?.['w1'] || 0)).toBeLessThan(0.0001);

    // 2. Valid 220Ω + Red LED on D13 -> ~13.6mA, NO fault!
    solver.reset();
    const r220 = createComponentInstance('RESISTOR', 120, 0);
    r220.value = '220Ω';
    r220.parameters = { ...r220.parameters, resistance: 220 };
    const safe220Res = solver.step(
      [uno, r220, ledRed],
      [
        { id: 'w1', fromCompId: uno.id, fromPinId: 'D13', toCompId: r220.id, toPinId: '1', points: [] },
        { id: 'w2', fromCompId: r220.id, fromPinId: '2', toCompId: ledRed.id, toPinId: 'a', points: [] },
        { id: 'w3', fromCompId: ledRed.id, fromPinId: 'k', toCompId: uno.id, toPinId: 'GND_3', points: [] },
      ],
      0.01,
      1.0,
      undefined,
      gpioHigh
    );
    expect(safe220Res.faults?.some((f) => f.compId === uno.id)).toBeFalsy();
    expect(safe220Res.componentStates[ledRed.id]?.on).toBe(true);

    // 3. Genuine overload: D13 directly into 10Ω -> GND (500mA > 40mA) MUST fault & allow reset!
    solver.reset();
    const rShort = createComponentInstance('RESISTOR', 120, 0);
    rShort.value = '10Ω';
    rShort.parameters = { ...rShort.parameters, resistance: 10, powerRating: 10 };
    const faultRes = solver.step(
      [uno, rShort],
      [
        { id: 'ws1', fromCompId: uno.id, fromPinId: 'D13', toCompId: rShort.id, toPinId: '1', points: [] },
        { id: 'ws2', fromCompId: rShort.id, fromPinId: '2', toCompId: uno.id, toPinId: 'GND_3', points: [] },
      ],
      0.01,
      1.0,
      undefined,
      gpioHigh
    );
    expect(faultRes.componentStates[uno.id]?.status).toBe('BURNED');
    expect(faultRes.faults?.some((f) => f.message.includes('GPIO pin D13 damaged'))).toBe(true);

    // Fix circuit back to 330kΩ and Reset Faults -> runs cleanly!
    solver.resetBurntComponents();
    const afterReset = solver.step(
      [uno, r330k, ledRed],
      [
        { id: 'w1', fromCompId: uno.id, fromPinId: 'D13', toCompId: r330k.id, toPinId: '1', points: [] },
        { id: 'w2', fromCompId: r330k.id, fromPinId: '2', toCompId: ledRed.id, toPinId: 'a', points: [] },
        { id: 'w3', fromCompId: ledRed.id, fromPinId: 'k', toCompId: uno.id, toPinId: 'GND_3', points: [] },
      ],
      0.01,
      1.0,
      undefined,
      gpioHigh
    );
    expect(afterReset.componentStates[uno.id]?.status).not.toBe('BURNED');
    expect(afterReset.faults?.some((f) => f.compId === uno.id)).toBeFalsy();
  });

  it('verifies 9V battery top snap terminals (y=48, never inside body y=0), 4-pin IGBTs / TO-247-4, and all 05-transistors resolve transistor 3D models (never TRANSFORMER)', () => {
    // 1. Legacy 9V Battery (`type: BATTERY`, `value: 9V`) and mapped `BATTERY_9V` keep exact top snap terminals at y = 48
    const batInst = createComponentInstance('BATTERY', 0, 0);
    const batMapped = {
      id: batInst.id,
      type: 'BATTERY_9V',
      label: batInst.label,
      value: batInst.value || '9V',
      pins: batInst.pins,
      parameters: { ...batInst.parameters, originalType: 'BATTERY' },
      x3d: -95,
      y3d: 0,
      z3d: 0,
      rotY: 0,
    };
    const batLabels = getComponentPinLabels(batMapped);
    expect(batLabels).toHaveLength(2);
    expect(batLabels[0].localPos).toEqual([-6.5, 48, 0]);
    expect(batLabels[1].localPos).toEqual([6.5, 48, 0]);

    // 2. ALL entries in 05-transistors (trans_01..trans_29) resolve semiconductor 3D models, NEVER 'TRANSFORMER'
    const badTransistors = COMPONENT_CATALOG.filter((c) => c.templateId?.startsWith('trans_') && /^trans_\d+/.test(c.templateId))
      .filter((c) => resolve3DModelType(c.type, c.footprint, { ...c.defaultParams, templateId: c.templateId, mountingType: c.mountingType, packageType: c.packageType }) === 'TRANSFORMER');
    expect(badTransistors).toEqual([]);

    // 3. 4-pin IGBT (APT40GF120J SOT-227) & 4-pin TO-247-4 SiC (C3M0075120K, UF3C120080K4S) have 4 datasheet pins, THT drillMm > 0, and solve cleanly
    const apt40 = getTaxonomyEntryById('trans_08_apt40gf120j')!;
    expect(apt40.pins.map((p) => p.id)).toEqual(['g', 'c', 'e', 'ke']);
    expect(resolve3DModelType(apt40.type, apt40.footprint, { templateId: apt40.templateId })).toBe('TRANSISTOR_TO220');
    const aptPins3d = getDynamicTaxonomyPins3D(apt40.type, apt40)!;
    expect(aptPins3d).toHaveLength(4);

    const c3m = findCatalogTemplate('MOSFET_N', 'trans_10_c3m0075120k')!;
    expect(c3m.mountingType).toBe('THT');
    expect(c3m.physicalSpec?.pads?.every((p) => (p.drillMm ?? 0) > 0)).toBe(true);
    expect(c3m.pins.map((p) => p.name)).toEqual(['D (Drain)', 'S (Source)', 'KS (Kelvin Source)', 'G (Gate)']);
    expect(resolve3DModelType(c3m.type, c3m.footprint, { templateId: c3m.templateId, mountingType: c3m.mountingType })).toBe('TRANSISTOR_TO220');

    // 4. IGBT_N & 4-pin IGBT conduct cleanly in CircuitSolver
    const igbtSolver = new CircuitSolver();
    const gnd = createComponentInstance('GROUND', 0, 100);
    const vcc = createComponentInstance('DC_VOLTAGE', 0, 0);
    vcc.parameters = { ...vcc.parameters, voltage: 24 };
    const vGate = createComponentInstance('DC_VOLTAGE', -50, 0);
    vGate.parameters = { ...vGate.parameters, voltage: 15 };
    const igbt4 = createComponentInstance('trans_08_apt40gf120j', 100, 0);
    const rLoad = createComponentInstance('RESISTOR', 150, 0);
    rLoad.parameters = { ...rLoad.parameters, resistance: 100, powerRating: 10 };
    const igbtRes = igbtSolver.step(
      [gnd, vcc, vGate, igbt4, rLoad],
      [
        { id: 'wi0', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: vcc.id, toPinId: 'n', points: [] },
        { id: 'wi1', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: vGate.id, toPinId: 'n', points: [] },
        { id: 'wi2', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: igbt4.id, toPinId: 'e', points: [] },
        { id: 'wi3', fromCompId: gnd.id, fromPinId: 'gnd', toCompId: igbt4.id, toPinId: 'ke', points: [] },
        { id: 'wi4', fromCompId: vGate.id, fromPinId: 'p', toCompId: igbt4.id, toPinId: 'g', points: [] },
        { id: 'wi5', fromCompId: vcc.id, fromPinId: 'p', toCompId: rLoad.id, toPinId: '1', points: [] },
        { id: 'wi6', fromCompId: rLoad.id, fromPinId: '2', toCompId: igbt4.id, toPinId: 'c', points: [] },
      ],
      0.01
    );
    expect(igbtRes.componentStates[igbt4.id]?.on).toBe(true);
    expect(igbtRes.componentStates[rLoad.id]?.current).toBeGreaterThan(0.15);

    // 5. FUNCTION_GENERATOR resolves MEASURING_INSTRUMENT (never TERMINAL_BLOCK)
    expect(resolve3DModelType('FUNCTION_GENERATOR', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical')).toBe('MEASURING_INSTRUMENT');

    // 6. All legacy/taxonomy CAD mis-routings fixed (DISPLAY_OLED_SSD1306, SENSOR_LM35, CRYSTAL_RTC, SWITCH_SLIDE_SPDT, ACTUATOR_RELAY_5V, HARVESTER_ELECTROMAGNETIC)
    expect(resolve3DModelType('DISPLAY_OLED_SSD1306', 'Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical', { model3d: 'hcsr04_ultrasonic' })).toBe('LCD_1602');
    expect(resolve3DModelType('SENSOR_LM35', 'Package_TO_SOT_THT:TO-92_Inline', { model3d: 'diode_do35_glass' })).toBe('SENSOR_TRANSDUCER');
    expect(resolve3DModelType('CRYSTAL_RTC', 'Crystal:Crystal_C38-LF_d3.0mm_l8.0mm_Horizontal', { model3d: 'capacitor_radial_can' })).toBe('CRYSTAL_RESONATOR');
    expect(resolve3DModelType('SWITCH_SLIDE_SPDT', 'Button_Switch_THT:SW_Slide_1P2T_CK_OS102011MA1QN1')).toBe('SLIDE_SWITCH');
    expect(resolve3DModelType('ACTUATOR_RELAY_5V', 'Relay_THT:Relay_SPDT_Songle_SRD-Series', { model3d: 'dip8_integrated_circuit' })).toBe('RELAY_MODULE');
    expect(resolve3DModelType('HARVESTER_ELECTROMAGNETIC', 'ENERGY_HARVESTER_MOD')).toBe('SOLAR_POWER_SOURCE');

    // 7. All SMD 2-pin diodes place Cathode at +X (pins[1].x > 0 > pins[0].x)
    const badSmdDiodes = COMPONENT_CATALOG.filter(
      (c) => (c.category25Id === 'diodes' || c.type.includes('DIODE')) && c.pins.length === 2
    ).filter((c) => {
      const dyn = getDynamicTaxonomyPins3D(c.type, c)!;
      return !(dyn[0].x < 0 && dyn[1].x > 0);
    });
    expect(badSmdDiodes).toEqual([]);
  });

  it('0.0001% ZERO-SKIP: mapCircuitCompTo3DType matches resolve3DModelType across all 8,880 entries and fixes IC/sensor/relay/9V/keypad regressions', () => {
    const allowedLegacyAliases = new Set([
      'GROUND',
      'EARTH_PE',
      'CAPACITOR',
      'TIMER_555',
      'BRIDGE_RECTIFIER',
      'MODULE_BLUETOOTH_HC05',
      'BJT_NPN',
      'BJT_PNP',
      'MOSFET_N',
      'MOSFET_P',
      'JFET_N',
      'JFET_P',
      'IGBT',
      'PHOTOTRANSISTOR',
      'UJT',
      'REGULATOR_7805',
      'REGULATOR_LM317',
    ]);

    const mismatches: Array<{ id: string; resolved: string; mapped: string }> = [];
    for (const entry of COMPONENT_CATALOG) {
      const inst = createComponentInstance(entry.templateId || entry.type, 0, 0);
      const resolved = resolve3DModelType(entry.type, entry.footprint, {
        ...(entry.defaultParams || {}),
        ...(entry.templateId ? { templateId: entry.templateId } : {}),
        ...(entry.mountingType ? { mountingType: entry.mountingType } : {}),
        ...(entry.packageType ? { packageType: entry.packageType } : {}),
      });
      const mapped = mapCircuitCompTo3DType(inst);
      if (resolved !== mapped && !(!entry.templateId && allowedLegacyAliases.has(mapped))) {
        mismatches.push({ id: entry.templateId || entry.type, resolved, mapped });
      }
    }
    expect(mismatches).toEqual([]);

    // Regression checks for prior mis-classified taxonomy/legacy hardware
    const checkResolved = (idOrType: string) => {
      const entry = findCatalogTemplate(idOrType, idOrType)!;
      expect(entry).toBeDefined();
      return resolve3DModelType(entry.type, entry.footprint, {
        ...(entry.defaultParams || {}),
        ...(entry.templateId ? { templateId: entry.templateId } : {}),
        ...(entry.mountingType ? { mountingType: entry.mountingType } : {}),
        ...(entry.packageType ? { packageType: entry.packageType } : {}),
      });
    };

    expect(checkResolved('ic_46_st7789v')).toBe('DIP_PACKAGE');
    expect(checkResolved('opto_28_vl53l0x_time_of_flight')).toBe('SENSOR_TRANSDUCER');
    expect(checkResolved('ic_56_adum1201')).toBe('DIP_PACKAGE');
    expect(checkResolved('ic_68_lm35dz')).toBe('DIP_PACKAGE');
    expect(checkResolved('ic_32_lm7805')).toBe('TRANSISTOR_TO220');
    expect(checkResolved('switch_03_switch_estop_01')).toBe('SWITCHGEAR_CONTACTOR');
    expect(checkResolved('conn_46_conn_battery_clip_01')).toBe('TERMINAL_BLOCK');
    expect(checkResolved('SWITCH_SPST')).toBe('SLIDE_SWITCH');
    const liMetal = getTaxonomyEntryById('batt_23_battery_li_metal_recharge_01')!;
    const liMetalPins = getDynamicTaxonomyPins3D(liMetal.type, liMetal)!;
    expect(liMetalPins[0].y).toBe(0);

    // Legacy relays & RF modules must preserve exact catalog pin label counts in Studio3DCanvas
    for (const legacyType of [
      'RELAY_ELECTROMECHANICAL',
      'RELAY_TIMER',
      'RELAY_THERMAL_OVERLOAD',
      'RELAY_SSR',
      'MODULE_NRF24L01',
      'MODULE_LORA_SX1278',
      'MODULE_WIFI_ESP01',
    ]) {
      const tmpl = findCatalogTemplate(legacyType)!;
      expect(tmpl).toBeDefined();
      const inst = createComponentInstance(legacyType, 0, 0);
      const mappedType = mapCircuitCompTo3DType(inst);
      const labels = getComponentPinLabels({
        id: inst.id,
        type: mappedType,
        label: inst.label,
        value: inst.value,
        pins: inst.pins,
        parameters: { ...inst.parameters, originalType: inst.type },
        x3d: 0,
        y3d: 0,
        z3d: 0,
        rotY: 0,
      });
      expect(labels.length).toBe(tmpl.pins.length);
    }

    // 2.png regression guard: TEMPLATE_555_ASTABLE bat1 ("Main DC Supply", value: "9V", model3d: "battery_9v_block")
    // MUST stay a genuine 9V battery with y=48 studs (NEVER turn into "12V DC RAIL")
    const starterBat = TEMPLATE_555_ASTABLE.components.find((c) => c.id === 'bat1')!;
    expect(starterBat).toBeDefined();
    expect(
      isGenuine9VBatteryModel({
        type: starterBat.type,
        templateId: starterBat.templateId,
        value: starterBat.value,
        label: starterBat.label,
        model3d: starterBat.model3d,
      })
    ).toBe(true);
    // BT1 ("9V Alkaline Battery (PP3)") and starter bat1 must keep upright 9V model across voltage edits
    for (const editedVal of ['13.2V', '13.3V', '13.4V', '13.5V', '13.7V', '13.9V', '12V', '5V', '3.3V']) {
      expect(
        isGenuine9VBatteryModel({
          type: 'BATTERY',
          value: editedVal,
          label: '9V Alkaline Battery 1',
          model3d: 'battery_9v_block',
        })
      ).toBe(true);
      expect(
        isGenuine9VBatteryModel({
          type: starterBat.type,
          templateId: starterBat.templateId,
          value: editedVal,
          label: starterBat.label,
          model3d: starterBat.model3d,
        })
      ).toBe(true);
    }
    // Non-9V batteries (18650, 1.5V AA, CR2032, 12V Lead-Acid) and DC/bench supplies must remain false
    expect(
      isGenuine9VBatteryModel({
        type: 'BATTERY',
        value: '3.7V',
        label: '3.7V 18650 Li-Ion Cell 1',
        model3d: 'battery_9v_block',
      })
    ).toBe(false);
    expect(
      isGenuine9VBatteryModel({
        type: 'BATTERY_AA',
        value: '1.5V AA',
        label: '1.5V Alkaline AA Battery Cell 1',
        model3d: 'battery_9v_block',
      })
    ).toBe(false);
    expect(
      isGenuine9VBatteryModel({
        type: 'BATTERY_CR2032',
        value: '3.0V Coin',
        label: '3V CR2032 Lithium Coin Cell 1',
        model3d: 'capacitor_radial_can',
      })
    ).toBe(false);
    expect(
      isGenuine9VBatteryModel({
        type: 'BATTERY_LEAD_ACID',
        value: '12V 7.0Ah',
        label: '12V 7Ah Sealed Lead-Acid 1',
        model3d: 'battery_9v_block',
      })
    ).toBe(false);
    expect(
      isGenuine9VBatteryModel({
        type: 'DC_VOLTAGE',
        value: '12V',
        label: '12V DC RAIL',
      })
    ).toBe(false);
    expect(
      isGenuine9VBatteryModel({
        type: liMetal.type,
        templateId: liMetal.templateId,
        value: liMetal.defaultValue,
        label: liMetal.name,
      })
    ).toBe(false);
    // Taxonomy power supplies (SIM_VOLTAGE_SOURCE, TEST_EQUIP_SOURCE) must remain false
    const simSupply = COMPONENT_CATALOG.find((c) => c.type === 'SIM_VOLTAGE_SOURCE')!;
    expect(simSupply).toBeDefined();
    expect(
      isGenuine9VBatteryModel({
        type: simSupply.type,
        templateId: simSupply.templateId,
        value: simSupply.defaultValue,
        label: simSupply.name,
        model3d: simSupply.model3d,
      })
    ).toBe(false);
    const testEquipSupply = COMPONENT_CATALOG.find((c) => c.type === 'TEST_EQUIP_SOURCE')!;
    expect(testEquipSupply).toBeDefined();
    expect(
      isGenuine9VBatteryModel({
        type: testEquipSupply.type,
        templateId: testEquipSupply.templateId,
        value: testEquipSupply.defaultValue,
        label: testEquipSupply.name,
        model3d: testEquipSupply.model3d,
      })
    ).toBe(false);
    // Generic BT1 with battery_9v_block model3d keeps upright 9V model & y=48 pin anchors at 13.5V even if label is renamed
    expect(
      isGenuine9VBatteryModel({
        type: 'BATTERY',
        value: '13.5V',
        label: 'BT1',
        model3d: 'battery_9v_block',
      })
    ).toBe(true);
    const editedBatLabels = getComponentPinLabels({
      id: 'bat1_edited',
      type: 'BATTERY_9V',
      label: '9V Alkaline Battery 1',
      value: '13.5V',
      pins: starterBat.pins,
      parameters: { ...starterBat.parameters, originalType: 'BATTERY', model3d: 'battery_9v_block' },
      x3d: -95,
      y3d: 0,
      z3d: 0,
      rotY: 0,
    });
    expect(editedBatLabels[0].localPos).toEqual([-6.5, 48, 0]);
    expect(editedBatLabels[1].localPos).toEqual([6.5, 48, 0]);

    // THT vs SMD pin & breadboard wire resolver parity across SMD components
    const smdSample = COMPONENT_CATALOG.find(
      (c) => c.mountingType === 'SMD' && c.templateId && c.pins.length >= 2
    )!;
    expect(isSmdComponent(smdSample.type, smdSample.footprint, { mountingType: smdSample.mountingType })).toBe(true);
    expect(
      getComponentPinHole(
        {
          id: 'smd_test',
          type: resolve3DModelType(smdSample.type, smdSample.footprint, { templateId: smdSample.templateId, mountingType: smdSample.mountingType }),
          templateId: smdSample.templateId,
          footprint: smdSample.footprint,
          label: smdSample.name,
          value: smdSample.defaultValue,
          pins: smdSample.pins,
          parameters: { mountingType: smdSample.mountingType || 'SMD', originalType: smdSample.type },
          x3d: -40,
          y3d: 0,
          z3d: 40,
          rotY: 0,
        },
        smdSample.pins[0].id
      )
    ).toBeNull();
  });

  it('verifies real-time RGB LED channel mixing (9V + 220Ω resistors, zero false burnout) & HC-SR04/IR/OLED/RF-LoRa CAD resolution', () => {
    const rgbSolver = new CircuitSolver();
    const gnd = createComponentInstance('GROUND', 0, 100);
    const bat = createComponentInstance('BATTERY', -100, 0);
    const rRed = createComponentInstance('RESISTOR', 0, 0);
    rRed.parameters = { ...rRed.parameters, resistance: 220, powerRating: 0.5 };
    const rGrn = createComponentInstance('RESISTOR', 0, 50);
    rGrn.parameters = { ...rGrn.parameters, resistance: 220, powerRating: 0.5 };
    const rgb = createComponentInstance('ACTUATOR_RGB_LED', 100, 0);

    // 1. Common Cathode wired to GND, Red & Green channels via 220Ω -> glows Yellow (R + G ON, B OFF, zero false burnout)
    const closedRes = rgbSolver.step(
      [gnd, bat, rRed, rGrn, rgb],
      [
        { id: 'w1', fromCompId: gnd.id, fromPinId: '1', toCompId: bat.id, toPinId: 'n', points: [] },
        { id: 'w2', fromCompId: gnd.id, fromPinId: '1', toCompId: rgb.id, toPinId: 'cc', points: [] },
        { id: 'w3', fromCompId: bat.id, fromPinId: 'p', toCompId: rRed.id, toPinId: '1', points: [] },
        { id: 'w4', fromCompId: rRed.id, fromPinId: '2', toCompId: rgb.id, toPinId: 'r', points: [] },
        { id: 'w5', fromCompId: bat.id, fromPinId: 'p', toCompId: rGrn.id, toPinId: '1', points: [] },
        { id: 'w6', fromCompId: rGrn.id, fromPinId: '2', toCompId: rgb.id, toPinId: 'g', points: [] },
      ],
      0.01
    );
    expect(closedRes.componentStates[rgb.id]?.status).not.toBe('BURNED');
    expect(closedRes.componentStates[rgb.id]?.on).toBe(true);
    expect(closedRes.componentStates[rgb.id]?.onRed).toBe(true);
    expect(closedRes.componentStates[rgb.id]?.onGreen).toBe(true);
    expect(closedRes.componentStates[rgb.id]?.onBlue).toBe(false);

    // 2. Floating COM clamps all channels cleanly OFF
    const openRes = rgbSolver.step(
      [gnd, bat, rRed, rgb],
      [
        { id: 'ow1', fromCompId: gnd.id, fromPinId: '1', toCompId: bat.id, toPinId: 'n', points: [] },
        { id: 'ow2', fromCompId: bat.id, fromPinId: 'p', toCompId: rRed.id, toPinId: '1', points: [] },
        { id: 'ow3', fromCompId: rRed.id, fromPinId: '2', toCompId: rgb.id, toPinId: 'r', points: [] },
      ],
      0.01
    );
    expect(openRes.componentStates[rgb.id]?.on).toBe(false);
    expect(openRes.componentStates[rgb.id]?.current).toBe(0);

    // 3. Dedicated CAD checks for HC-SR04, IR Obstacle, OLED, RF/LoRa, Bluetooth HC-05
    expect(resolve3DModelType('SENSOR_ULTRASONIC', 'Sensor:MODULE-HCSR04')).toBe('HC_SR04');
    expect(resolve3DModelType('SENSOR_IR_OBSTACLE')).toBe('SENSOR_TRANSDUCER');
    expect(resolve3DModelType('DISPLAY_OLED_SSD1306')).toBe('LCD_1602');
    expect(resolve3DModelType('MODULE_NRF24L01')).toBe('SENSOR_TRANSDUCER');
    expect(resolve3DModelType('MODULE_LORA_SX1278')).toBe('SENSOR_TRANSDUCER');
    expect(resolve3DModelType('MODULE_WIFI_ESP01')).toBe('SENSOR_TRANSDUCER');
    expect(resolve3DModelType('MODULE_BLUETOOTH_HC05')).toBe('BLUETOOTH_HC05');
  });

  it('seats EVERY IC, microcontroller (Nano/ESP32/NodeMCU/Pico/BluePill) & THT catalog pin cleanly inside breadboard col 1..63 holes even at edges', () => {
    const mcusAndDips = [
      { id: 't_555', type: 'TIMER_555', footprint: 'DIP-8', label: 'NE555', value: 'NE555' },
      { id: 't_74hc14', type: 'IC_74HC14', footprint: 'DIP-14', label: '74HC14', value: '74HC14' },
      { id: 't_74hc595', type: 'IC_74HC595', footprint: 'DIP-16', label: '74HC595', value: '74HC595' },
      { id: 't_328p', type: 'MCU_ATMEGA328P', footprint: 'DIP-28', label: 'ATmega328P', value: 'ATmega328P' },
      { id: 't_dip40', type: 'MCU_8BIT', footprint: 'DIP-40 15.24mm', label: 'AT89S52', value: 'AT89S52' },
      { id: 't_nano', type: 'ARDUINO_NANO', footprint: 'DIP-30', label: 'Nano', value: 'Nano' },
      { id: 't_esp32', type: 'ESP32_DEVKIT', footprint: 'DEVKIT-30', label: 'ESP32', value: 'ESP32' },
      { id: 't_nodemcu', type: 'ESP8266_NODEMCU', footprint: 'NODEMCU-30', label: 'NodeMCU', value: 'ESP8266' },
      { id: 't_pico', type: 'RASPBERRY_PI_PICO', footprint: 'DIP-40', label: 'Pico', value: 'RP2040' },
      { id: 't_bluepill', type: 'STM32_BLUEPILL', footprint: 'DIP-40', label: 'BluePill', value: 'STM32F103' },
    ];

    for (const seedX of [-80, 0, 80]) {
      for (const spec of mcusAndDips) {
        const snapped = snapComponentToSurface(
          {
            ...spec,
            parameters: { originalType: spec.type },
            x3d: seedX,
            y3d: 8.5,
            z3d: 0,
            rotY: 0,
          },
          true,
          1
        );
        const rotRad = ((snapped.rotY || 0) * Math.PI) / 180;
        expect(
          areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, rotRad, 1, snapped),
          `${spec.id} at seedX=${seedX} failed hole seating (snapped x=${snapped.x3d}, z=${snapped.z3d}, rotY=${snapped.rotY})`
        ).toBe(true);

        const offsets = getComponentPinOffsets(snapped.type, snapped);
        const cos = Math.cos(rotRad);
        const sin = Math.sin(rotRad);
        for (const p of offsets) {
          const wx = snapped.x3d + p.x * cos + p.z * sin;
          const wz = snapped.z3d + (-p.x * sin + p.z * cos);
          expect(wx).toBeGreaterThanOrEqual(START_X - 0.15);
          expect(wx).toBeLessThanOrEqual(START_X + 62 * PITCH_X + 0.15);
          expect(Math.abs(wz)).toBeLessThanOrEqual(14.1);
        }
      }
    }

    // Also audit ALL THT breadboardable entries across COMPONENT_CATALOG (0.0001% zero-skip)
    const badBreadboardEntries: string[] = [];
    for (const tmpl of COMPONENT_CATALOG) {
      const probe = {
        id: `probe_${tmpl.type}`,
        type: tmpl.type,
        templateId: tmpl.templateId,
        footprint: tmpl.footprint,
        label: tmpl.name,
        value: tmpl.defaultValue,
        pins: tmpl.pins,
        parameters: {
          ...(tmpl.defaultParams || {}),
          originalType: tmpl.type,
          ...(tmpl.mountingType ? { mountingType: tmpl.mountingType } : {}),
          ...(tmpl.packageType ? { packageType: tmpl.packageType } : {}),
        },
        x3d: -75,
        y3d: 8.5,
        z3d: 0,
        rotY: 0,
      };
      const elev = getComponentElevationSpec(tmpl.type, probe);
      if (!elev.isThroughHole) continue;
      const offsets = getComponentPinOffsets(tmpl.type, probe);
      if (offsets.length === 0) continue;
      const xSpan = Math.max(...offsets.map((o) => o.x)) - Math.min(...offsets.map((o) => o.x));
      const zSpan = Math.max(...offsets.map((o) => o.z)) - Math.min(...offsets.map((o) => o.z));
      if (xSpan > 62 * PITCH_X || zSpan > 27.94) continue;

      const snapped = snapComponentToSurface(probe, true, 1);
      const rotRad = ((snapped.rotY || 0) * Math.PI) / 180;
      if (!areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, rotRad, 1, snapped)) {
        badBreadboardEntries.push(`${tmpl.templateId || tmpl.type} (${tmpl.footprint})`);
      }
    }
    expect(badBreadboardEntries).toEqual([]);
  });

  it('enforces immediate open-circuit = power off physics on wire disconnect across sources, NE555, switches, buzzers, capacitors, displays & FETS', () => {
    const solver = new CircuitSolver();

    // 1. Battery + Switch + Buzzer + LED + Resistor + Capacitor + LCD + Bluetooth
    const gnd = createComponentInstance('GROUND', 0, 100);
    const bat = createComponentInstance('BATTERY', -100, 0);
    const sw = createComponentInstance('SWITCH_SPST', -40, 0);
    sw.parameters = { ...sw.parameters, closed: true };
    const r1 = createComponentInstance('RESISTOR', 20, 0);
    r1.parameters = { ...r1.parameters, resistance: 470, powerRating: 0.5 };
    const led = createComponentInstance('LED', 80, 0);
    const bz = createComponentInstance('ACTUATOR_BUZZER_ACTIVE', 80, 60);
    const lcd = createComponentInstance('DISPLAY_LCD1602', 140, 0);
    const bt = createComponentInstance('MODULE_BLUETOOTH_HC05', 140, 60);
    const cap = createComponentInstance('CAPACITOR_ELECTROLYTIC', 20, 60);
    const jfetP = createComponentInstance('JFET_P', 200, 0);
    const ldr = createComponentInstance('SENSOR_LDR', 200, 60);
    const opamp = createComponentInstance('OPAMP_LM741', 260, 0);

    const allComps = [gnd, bat, sw, r1, led, bz, lcd, bt, cap, jfetP, ldr, opamp];
    const closedWires = [
      { id: 'wc_gnd', fromCompId: bat.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'wc_sw1', fromCompId: bat.id, fromPinId: 'p', toCompId: sw.id, toPinId: '1', points: [] },
      { id: 'wc_r1', fromCompId: sw.id, fromPinId: '2', toCompId: r1.id, toPinId: '1', points: [] },
      { id: 'wc_led1', fromCompId: r1.id, fromPinId: '2', toCompId: led.id, toPinId: 'a', points: [] },
      { id: 'wc_led2', fromCompId: led.id, fromPinId: 'k', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'wc_bz1', fromCompId: sw.id, fromPinId: '2', toCompId: bz.id, toPinId: 'p', points: [] },
      { id: 'wc_bz2', fromCompId: bz.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'wc_lcd1', fromCompId: sw.id, fromPinId: '2', toCompId: lcd.id, toPinId: 'vdd', points: [] },
      { id: 'wc_lcd2', fromCompId: lcd.id, fromPinId: 'vss', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'wc_bt1', fromCompId: sw.id, fromPinId: '2', toCompId: bt.id, toPinId: 'vcc', points: [] },
      { id: 'wc_bt2', fromCompId: bt.id, fromPinId: 'gnd', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'wc_cap1', fromCompId: sw.id, fromPinId: '2', toCompId: cap.id, toPinId: 'p', points: [] },
      { id: 'wc_cap2', fromCompId: cap.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1', points: [] },
    ];

    // Closed: active power & current everywhere connected
    const resClosed = solver.step(allComps, closedWires, 0.005);
    expect(resClosed.componentStates[led.id]?.on).toBe(true);
    expect(resClosed.componentStates[bz.id]?.on).toBe(true);
    expect(resClosed.componentStates[lcd.id]?.on).toBe(true);
    expect(resClosed.componentStates[bt.id]?.on).toBe(true);
    expect(resClosed.wireCurrents?.['wc_sw1']).toBeGreaterThan(0.01);
    // Unwired devices (jfetP, ldr, opamp) MUST remain strictly OFF with 0 wires
    expect(resClosed.componentStates[jfetP.id]?.on).toBe(false);
    expect(resClosed.componentStates[ldr.id]?.on).toBe(false);
    expect(resClosed.componentStates[opamp.id]?.on).toBe(false);

    // 2. Open switch -> all downstream loads & wires power OFF in a single step
    sw.parameters = { ...sw.parameters, closed: false };
    const resSwitchOpen = solver.step(allComps, closedWires, 0.001);
    expect(resSwitchOpen.componentStates[led.id]?.on).toBe(false);
    expect(resSwitchOpen.componentStates[led.id]?.current).toBe(0);
    expect(resSwitchOpen.componentStates[bz.id]?.on).toBe(false);
    expect(resSwitchOpen.componentStates[bz.id]?.voltage).toBe(0);
    expect(resSwitchOpen.componentStates[lcd.id]?.on).toBe(false);
    expect(resSwitchOpen.componentStates[bt.id]?.on).toBe(false);
    for (const w of closedWires) {
      expect(Math.abs(resSwitchOpen.wireCurrents?.[w.id] ?? 0)).toBe(0);
    }

    // 3. Re-close switch, then cut negative battery wire -> ALL loads & wires drop to 0 immediately
    sw.parameters = { ...sw.parameters, closed: true };
    solver.step(allComps, closedWires, 0.001);
    const wiresNoBatGnd = closedWires.filter((w) => w.id !== 'wc_gnd');
    const resBatCut = solver.step(allComps, wiresNoBatGnd, 0.001);
    expect(resBatCut.componentStates[led.id]?.on).toBe(false);
    expect(resBatCut.componentStates[bz.id]?.on).toBe(false);
    expect(resBatCut.componentStates[cap.id]?.on).toBe(false);
    expect(resBatCut.componentStates[lcd.id]?.on).toBe(false);
    for (const w of wiresNoBatGnd) {
      expect(Math.abs(resBatCut.wireCurrents?.[w.id] ?? 0)).toBe(0);
    }

    // 4. NE555 Astable: disconnect VCC wire mid-run -> flipFlop resets & output drops immediately
    const solver555 = new CircuitSolver();
    const tComps = TEMPLATE_555_ASTABLE.components;
    const tWires = TEMPLATE_555_ASTABLE.wires;
    let active555 = false;
    for (let s = 0; s < 30; s++) {
      const r555 = solver555.step(tComps, tWires, 0.01);
      if (r555.componentStates['ic1']?.on) active555 = true;
    }
    expect(active555).toBe(true);
    const wiresCut555Vcc = tWires.filter((w) => !(w.fromCompId === 'ic1' && w.fromPinId === '8') && !(w.toCompId === 'ic1' && w.toPinId === '8'));
    const res555Cut = solver555.step(tComps, wiresCut555Vcc, 0.01);
    expect(res555Cut.componentStates['ic1']?.on).toBe(false);
    expect(res555Cut.componentStates['ic1']?.voltage).toBe(0);
    expect(res555Cut.componentStates['led1']?.on).toBe(false);

    // 5. Cut Battery Red (+) wire on BOTH NE555 Astable and Battery+Resistor+LED -> LED drops OFF immediately (brightness=0, current=0)
    const wiresCutBatPos555 = tWires.filter((w) => !(w.fromCompId === 'bat1' && w.fromPinId === 'p') && !(w.toCompId === 'bat1' && w.toPinId === 'p'));
    solver555.step(tComps, tWires, 0.01);
    const res555RedCut = solver555.step(tComps, wiresCutBatPos555, 0.01);
    expect(res555RedCut.componentStates['ic1']?.on).toBe(false);
    expect(res555RedCut.componentStates['led1']?.on).toBe(false);
    expect(res555RedCut.componentStates['led1']?.brightness).toBe(0);
    expect(res555RedCut.componentStates['led1']?.current).toBe(0);

    // Simple Bat + 220Ω + LED (no separate GND): cut battery red (+) wire
    const simpleSolver = new CircuitSolver();
    const sBat = createComponentInstance('BATTERY', -100, 0);
    const sRes = createComponentInstance('RESISTOR', 0, 0);
    sRes.parameters = { ...sRes.parameters, resistance: 220, powerRating: 0.5 };
    const sLed = createComponentInstance('LED', 80, 0);
    const sComps = [sBat, sRes, sLed];
    const sWires = [
      { id: 'sw_pos', fromCompId: sBat.id, fromPinId: 'p', toCompId: sRes.id, toPinId: '1', points: [] },
      { id: 'sw_mid', fromCompId: sRes.id, fromPinId: '2', toCompId: sLed.id, toPinId: 'a', points: [] },
      { id: 'sw_neg', fromCompId: sLed.id, fromPinId: 'k', toCompId: sBat.id, toPinId: 'n', points: [] },
    ];
    const sOn = simpleSolver.step(sComps, sWires, 0.005);
    expect(sOn.componentStates[sLed.id]?.on).toBe(true);
    expect(sOn.componentStates[sLed.id]?.brightness).toBeGreaterThan(0.5);
    const sOff = simpleSolver.step(sComps, sWires.filter((w) => w.id !== 'sw_pos'), 0.001);
    expect(sOff.componentStates[sLed.id]?.on).toBe(false);
    expect(sOff.componentStates[sLed.id]?.brightness).toBe(0);
    expect(sOff.componentStates[sLed.id]?.current).toBe(0);
    expect(Math.abs(sOff.wireCurrents?.['sw_mid'] ?? 0)).toBe(0);
    expect(Math.abs(sOff.wireCurrents?.['sw_neg'] ?? 0)).toBe(0);
  });

  it('verifies rotated DIP top/bottom pin direction, pin-wise IC working logic (595/4017/L293D/ULN2003), AT89S52/OLED seating, fault recovery & 3D Undo diff sync', () => {
    // 1. Rotated DIP-16 (74HC595) & DIP-40 (AT89S52) breadboard hole parity + rotated solver tie mapping
    const ic595 = createComponentInstance('LOGIC_74HC595', 0, 0);
    const snapped595 = snapComponentToSurface(
      {
        id: ic595.id,
        type: 'LOGIC_74HC595',
        footprint: ic595.footprint,
        label: 'U1',
        value: '74HC595',
        pins: ic595.pins,
        parameters: {},
        x3d: 0,
        y3d: 8.5,
        z3d: 0,
        rotY: 0,
      },
      true,
      1
    );
    const p1Hole = getComponentPinHole(snapped595, '1');
    const p8Hole = getComponentPinHole(snapped595, '8');
    const p9Hole = getComponentPinHole(snapped595, '9');
    const p16Hole = getComponentPinHole(snapped595, '16');
    expect(p1Hole).toMatch(/^bb_col_\d+_E$/);
    expect(p8Hole).toMatch(/^bb_col_\d+_E$/);
    expect(p9Hole).toMatch(/^bb_col_\d+_F$/);
    expect(p16Hole).toMatch(/^bb_col_\d+_F$/);
    // JEDEC CCW Top-Right Pin 1 -> Top-Left Pin 8 -> Bottom-Left Pin 9 -> Bottom-Right Pin 16
    const c1 = Number(p1Hole!.match(/col_(\d+)_/)![1]);
    const c8 = Number(p8Hole!.match(/col_(\d+)_/)![1]);
    const c9 = Number(p9Hole!.match(/col_(\d+)_/)![1]);
    const c16 = Number(p16Hole!.match(/col_(\d+)_/)![1]);
    expect(c1).toBeGreaterThan(c8);
    expect(c9).toBe(c8);
    expect(c16).toBe(c1);

    // When flipped 180° (rotY = 180), Pin 1 moves to Bottom-Left (_F) and Pin 16 moves to Top-Left (_E)
    const flipped595 = { ...snapped595, rotY: 180 };
    expect(getComponentPinHole(flipped595, '1')).toMatch(/^bb_col_\d+_F$/);
    expect(getComponentPinHole(flipped595, '16')).toMatch(/^bb_col_\d+_E$/);
    expect(getComponentPinHole(flipped595, '1')?.replace('_F', '')).toBe(p8Hole?.replace('_E', ''));

    // 2. OLED SSD1306 front header localPos & breadboard hole seating across A..J without row-shift bug
    const oledPins = getComponentPinLabels({
      id: 'oled1',
      type: 'DISPLAY_OLED_SSD1306',
      label: 'OLED1',
      value: 'SSD1306',
      parameters: {},
      x3d: 0,
      y3d: 8.5,
      z3d: -8.89,
      rotY: 0,
    });
    expect(oledPins.map((p) => p.localPos)).toEqual([
      [-3.81, 0, 0],
      [-1.27, 0, 0],
      [1.27, 0, 0],
      [3.81, 0, 0],
    ]);

    const at89Entry = getTaxonomyEntryById('mcu_01_89s52')!;
    const at89Snap = snapComponentToSurface(
      {
        id: 'mcu_89s52',
        type: at89Entry.type,
        templateId: at89Entry.templateId,
        footprint: at89Entry.footprint,
        label: 'U_89S52',
        value: at89Entry.defaultValue,
        pins: at89Entry.pins,
        parameters: {},
        x3d: 0,
        y3d: 8.5,
        z3d: 1,
        rotY: 0,
      },
      true,
      1
    );
    expect(areAllPinsInBreadboardHoles(at89Snap.type, at89Snap.x3d, at89Snap.z3d, 0, 1, at89Snap)).toBe(true);
    expect(getComponentPinHole(at89Snap, '1')).toMatch(/^bb_col_\d+_D$/);
    expect(getComponentPinHole(at89Snap, '20')).toMatch(/^bb_col_\d+_D$/);
    expect(getComponentPinHole(at89Snap, '21')).toMatch(/^bb_col_\d+_H$/);
    expect(getComponentPinHole(at89Snap, '40')).toMatch(/^bb_col_\d+_H$/);

    // 3. Pin-wise rotated DIP-14 inverter (74HC14 rotated 180° on breadboard: Pin 14 top row ties vs Pin 7 bottom row ties)
    const logicSolver = new CircuitSolver();
    const gnd = createComponentInstance('GROUND', 0, 0);
    const vccBat = createComponentInstance('BATTERY', -100, 0);
    vccBat.parameters = { ...vccBat.parameters, voltage: 5 };
    const uInv = createComponentInstance('IC_74HC14', 0, 0);
    uInv.x3d = START_X + 25 * PITCH_X;
    uInv.z3d = 0;
    uInv.rot3d = 180;
    // With rot3d=180, Pin 14 (was Top-Left) moves to Bottom-Right, same column as Pin 7 (was Top-Right -> Bottom-Left).
    // Connect explicit wires cleanly and verify powered inversion works & unpowered drops to 0V
    const invWires = [
      { id: 'lw1', fromCompId: vccBat.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1', points: [] },
      { id: 'lw2', fromCompId: vccBat.id, fromPinId: 'p', toCompId: uInv.id, toPinId: '14', points: [] },
      { id: 'lw3', fromCompId: gnd.id, fromPinId: '1', toCompId: uInv.id, toPinId: '7', points: [] },
      { id: 'lw4', fromCompId: gnd.id, fromPinId: '1', toCompId: uInv.id, toPinId: '1', points: [] },
    ];
    const rInvOn = logicSolver.step([gnd, vccBat, uInv], invWires, 0.005);
    const outNetInv = logicSolver.getNetForPin(uInv.id, '2');
    expect(outNetInv).toBeDefined();
    expect(rInvOn.nodeVoltages[outNetInv!]).toBeGreaterThan(4.0);
    // Remove VCC wire -> output must drop to 0V immediately
    const rInvOff = logicSolver.step([gnd, vccBat, uInv], invWires.filter((w) => w.id !== 'lw2'), 0.005);
    expect(rInvOff.nodeVoltages[outNetInv!]).toBe(0);

    // 4. Fault recovery & wire-restore sync: overvoltage faults NE555, resetBurntComponents + normal 9V recovers cleanly
    const fSolver = new CircuitSolver();
    const fComps = TEMPLATE_555_ASTABLE.components.map((c) =>
      c.id === 'bat1' ? { ...c, parameters: { ...c.parameters, voltage: 20 } } : { ...c }
    );
    const fRes1 = fSolver.step(fComps, TEMPLATE_555_ASTABLE.wires, 0.005);
    expect(fRes1.faults?.length ?? 0).toBeGreaterThan(0);
    expect(fRes1.componentStates['ic1']?.burned).toBe(true);
    // Reset faults and restore 9V battery
    fSolver.resetBurntComponents();
    const recoveredComps = TEMPLATE_555_ASTABLE.components.map((c) => ({ ...c }));
    const fRes2 = fSolver.step(recoveredComps, TEMPLATE_555_ASTABLE.wires, 0.01);
    expect(fRes2.faults?.length ?? 0).toBe(0);
    expect(fRes2.componentStates['ic1']?.burned).toBe(false);

    // 5. 3D Undo snapshot diff synchronization restores deleted components and wires back into schematic state
    const undoLed = createComponentInstance('LED', 100, 100);
    undoLed.id = 'led_undo_1';
    const snapshot3dComps = [
      {
        id: 'led_undo_1',
        type: 'LED',
        label: 'D1',
        value: 'Red LED',
        pins: undoLed.pins,
        parameters: {},
        x3d: START_X + 10 * PITCH_X,
        y3d: 8.5,
        z3d: -8.89,
        rotY: 0,
      },
    ];
    const snapshot3dWires = [
      {
        id: 'wire3d_test_1',
        fromPin: { compId: 'led_undo_1', pinId: 'anode' },
        toPin: { compId: 'breadboard', pinId: 'bb_col_10_C' },
        color: '#EF4444',
      },
    ];
    const diffAfterUndo = compute3DSnapshotDiff(snapshot3dComps, snapshot3dWires, [], []);
    expect(diffAfterUndo.compsToAdd.map((c) => c.id)).toContain('led_undo_1');

    // 6. LoRa SX1278 8-pin dual-row module seats cleanly straddling breadboard ravine (Row D & Row G)
    const loraComp = createComponentInstance('MODULE_LORA_SX1278', 0, 0);
    const lora3dType = resolve3DModelType(loraComp.type, loraComp.footprint, loraComp.parameters);
    const loraSnap = snapComponentToSurface(
      {
        id: loraComp.id,
        type: lora3dType,
        templateId: loraComp.templateId,
        footprint: loraComp.footprint,
        label: loraComp.label,
        value: loraComp.value,
        pins: loraComp.pins,
        parameters: { ...loraComp.parameters, originalType: loraComp.type },
        x3d: 0,
        y3d: 8.5,
        z3d: -8.89,
        rotY: 0,
      },
      true,
      1
    );
    expect(areAllPinsInBreadboardHoles(loraSnap.type, loraSnap.x3d, loraSnap.z3d, 0, 1, loraSnap)).toBe(true);
    expect(getComponentPinHole(loraSnap, 'gnd')).toMatch(/^bb_col_\d+_D$/);
    expect(getComponentPinHole(loraSnap, 'dio0')).toMatch(/^bb_col_\d+_G$/);

    // 7. VirtualMcuRuntime brownout/power-loss immediately drops driven GPIO outputs to 0V
    const mcu = new VirtualMcuRuntime();
    const blinkFw = {
      boardId: 'arduino-uno',
      targetMcu: 'ATmega328P',
      language: 'cpp' as const,
      code: 'void setup() { pinMode(13, OUTPUT); digitalWrite(13, HIGH); }\nvoid loop() { digitalWrite(13, HIGH); }',
      serialLog: [],
      isRunning: true,
      gpioStates: {},
    };
    const mcuOn = mcu.executeCycle(blinkFw, { isPowered: true });
    expect(mcuOn.gpioUpdates[13]?.value).toBe(1);
    const mcuOff = mcu.executeCycle(blinkFw, { isPowered: false });
    expect(mcuOff.gpioUpdates[13]?.value).toBe(0);
    expect(mcuOff.gpioUpdates[13]?.analogVal).toBe(0);

    // 8. Open-circuit SWITCH_SPST (1 pin disconnected) reports 0A current & off state in CircuitSolver
    const swSolver = new CircuitSolver();
    const swBat = createComponentInstance('BATTERY', -100, 0);
    const swPart = createComponentInstance('SWITCH_SPST', 0, 0);
    swPart.parameters = { ...swPart.parameters, closed: true };
    const swGnd = createComponentInstance('GROUND', -100, 100);
    const swRes = swSolver.step(
      [swBat, swPart, swGnd],
      [
        { id: 'w_bg', fromCompId: swBat.id, fromPinId: 'n', toCompId: swGnd.id, toPinId: '1', color: '#000' },
        { id: 'w_open_sw', fromCompId: swBat.id, fromPinId: 'p', toCompId: swPart.id, toPinId: '1', color: '#f00' },
      ],
      0.01
    );
    expect(swRes.componentStates[swPart.id]?.current).toBe(0);
    expect(swRes.componentStates[swPart.id]?.on).toBe(false);

    // 9. LoRa SX1278, OLED SSD1306, and AT89S52 sink >= 3.6mm inside breadboard holes (never float above surface)
    const loraElev = getComponentElevationSpec(loraSnap.type, loraSnap);
    expect(loraElev.isThroughHole).toBe(true);
    expect(loraSnap.y3d + loraElev.localMinY).toBeLessThanOrEqual(BREADBOARD_TOP_Y - BREADBOARD_INSERTION_DEPTH + 0.05);

    const oledInst = createComponentInstance('DISPLAY_OLED_SSD1306', 0, 0);
    const oledSnap = snapComponentToSurface(
      {
        id: oledInst.id,
        type: resolve3DModelType(oledInst.type, oledInst.footprint, oledInst.parameters),
        templateId: oledInst.templateId,
        footprint: oledInst.footprint,
        label: oledInst.label,
        value: oledInst.value,
        pins: oledInst.pins,
        parameters: { ...oledInst.parameters, originalType: oledInst.type },
        x3d: 0,
        y3d: 8.5,
        z3d: -8.89,
        rotY: 0,
      },
      true,
      1
    );
    const oledElev = getComponentElevationSpec(oledSnap.type, oledSnap);
    expect(areAllPinsInBreadboardHoles(oledSnap.type, oledSnap.x3d, oledSnap.z3d, 0, 1, oledSnap)).toBe(true);
    expect(oledSnap.y3d).toBeLessThanOrEqual(9.5);
    expect(oledSnap.y3d + oledElev.localMinY).toBeLessThanOrEqual(BREADBOARD_TOP_Y - BREADBOARD_INSERTION_DEPTH + 0.05);

    const at89Elev = getComponentElevationSpec(at89Snap.type, at89Snap);
    expect(at89Snap.y3d + at89Elev.localMinY).toBeLessThanOrEqual(BREADBOARD_TOP_Y - BREADBOARD_INSERTION_DEPTH + 0.05);

    // 10. Console Undo (compute3DSnapshotDiff) restores NE555/LED non-wire3d_ schematic wires via wireSourceMap
    const schLed = createComponentInstance('LED', 100, 100);
    schLed.id = 'led_sch_1';
    const schIc = createComponentInstance('TIMER_555', 0, 0);
    schIc.id = 'ic_sch_1';
    const origWire = {
      id: 'w_out_led',
      fromCompId: 'ic_sch_1',
      fromPinId: '3',
      toCompId: 'led_sch_1',
      toPinId: 'a',
      color: '#10B981',
    };
    const wire3dSnapshot = [
      {
        id: 'wire_leaf_leaf_ic_sch_1_led_sch_1',
        fromPin: { compId: 'ic_sch_1', pinId: '3' },
        toPin: { compId: 'led_sch_1', pinId: 'a' },
        color: '#10B981',
      },
    ];
    const restoredSchDiff = compute3DSnapshotDiff(
      [
        { id: 'ic_sch_1', type: 'TIMER_555', label: 'U1', parameters: {}, x3d: 0, y3d: 8.85, z3d: 0, rotY: 0 },
        { id: 'led_sch_1', type: 'LED', label: 'D1', parameters: {}, x3d: 25.4, y3d: 10.5, z3d: -8.89, rotY: 0 },
      ],
      wire3dSnapshot,
      [schIc, schLed],
      [],
      [origWire],
      { wire_leaf_leaf_ic_sch_1_led_sch_1: ['w_out_led'] }
    );
    expect(restoredSchDiff.wiresToAdd.map((w) => w.id)).toContain('w_out_led');

    // 11. Pure Schematic open circuit (disconnected battery negative & stale overlapping x3d) drops LED to 0V / off
    const pureSchSolver = new CircuitSolver();
    const batOpen = createComponentInstance('BATTERY', 0, 0);
    const ledOpen = createComponentInstance('LED', 100, 0);
    batOpen.x3d = 0; batOpen.y3d = 8.5; batOpen.z3d = -8.89;
    ledOpen.x3d = 0; ledOpen.y3d = 8.5; ledOpen.z3d = -8.89;
    const openSchRes = pureSchSolver.step(
      [batOpen, ledOpen],
      [{ id: 'w_pos_only', fromCompId: batOpen.id, fromPinId: 'p', toCompId: ledOpen.id, toPinId: 'a', color: '#f00' }],
      0.01
    );
    expect(openSchRes.componentStates[ledOpen.id]?.on).toBe(false);
    expect(openSchRes.componentStates[ledOpen.id]?.current).toBe(0);

    // 12. Schematic Net Labels (wire.netName) & FUNCTION_GENERATOR COM return conduct real KCL/KVL current and drop to 0 on disconnect
    const nlSolver = new CircuitSolver();
    const nlBat = createComponentInstance('BATTERY', -100, 0);
    const nlRes = createComponentInstance('RESISTOR', 0, 0);
    nlRes.parameters = { ...nlRes.parameters, resistance: 1000 };
    const nlLed = createComponentInstance('LED', 100, 0);
    const nlWires = [
      { id: 'w_b_p', fromCompId: nlBat.id, fromPinId: 'p', toCompId: nlRes.id, toPinId: '1', color: '#ef4444' },
      { id: 'w_r_net', fromCompId: nlRes.id, fromPinId: '2', toCompId: nlRes.id, toPinId: '2', color: '#10b981', netName: 'SIG_NODE' },
      { id: 'w_l_net', fromCompId: nlLed.id, fromPinId: 'a', toCompId: nlLed.id, toPinId: 'a', color: '#10b981', netName: 'SIG_NODE' },
      { id: 'w_l_gnd', fromCompId: nlLed.id, fromPinId: 'k', toCompId: nlBat.id, toPinId: 'n', color: '#64748b' },
    ];
    const nlClosed = nlSolver.step([nlBat, nlRes, nlLed], nlWires, 0.01);
    expect(nlClosed.componentStates[nlLed.id]?.on).toBe(true);
    expect(nlClosed.componentStates[nlLed.id]?.current).toBeGreaterThan(0.005);

    const nlCut = nlSolver.step(
      [nlBat, nlRes, nlLed],
      nlWires.filter((w) => w.id !== 'w_l_gnd'),
      0.01
    );
    expect(nlCut.componentStates[nlLed.id]?.on).toBe(false);
    expect(nlCut.componentStates[nlLed.id]?.current).toBe(0);

    const fgSolver = new CircuitSolver();
    const fgSrc = createComponentInstance('FUNCTION_GENERATOR', -100, 0);
    fgSrc.parameters = { ...fgSrc.parameters, waveform: 'square', amplitude: 5.0, offset: 5.0, frequency: 1, dutyCycle: 0.9 };
    const fgRes = createComponentInstance('RESISTOR', 0, 0);
    fgRes.parameters = { ...fgRes.parameters, resistance: 1000 };
    const fgStepped = fgSolver.step(
      [fgSrc, fgRes],
      [
        { id: 'w_fg_p', fromCompId: fgSrc.id, fromPinId: 'p', toCompId: fgRes.id, toPinId: '1', color: '#f00' },
        { id: 'w_fg_n', fromCompId: fgSrc.id, fromPinId: 'n', toCompId: fgRes.id, toPinId: '2', color: '#000' },
      ],
      0.01
    );
    expect(Math.abs(fgStepped.componentStates[fgRes.id]?.current || 0)).toBeGreaterThan(0.001);

    // 13. 3D Breadboard ties & Schematic Net Labels sync into PCB pads and routed copper tracks
    const syncR1 = createComponentInstance('RESISTOR', 0, 0);
    const syncL1 = createComponentInstance('LED', 100, 0);
    const syncPcb = PcbGenerator.generatePcbFromSchematic(
      [syncR1, syncL1],
      [
        { id: 'w_bb_r', fromCompId: syncR1.id, fromPinId: '2', toCompId: 'breadboard', toPinId: 'bb_col_12_A', color: '#10b981' },
        { id: 'w_bb_l', fromCompId: syncL1.id, fromPinId: 'a', toCompId: 'breadboard', toPinId: 'bb_col_12_B', color: '#10b981' },
      ],
      80,
      60
    );
    expect(syncPcb.tracks.length).toBeGreaterThan(0);

    // 14. LoRa (MODULE_LORA_SX1278) exposes all 8 dual-row pin offsets even without metaOrComp & straddles ravine cleanly (Row D & Row G)
    const bareLoraOffsets = getComponentPinOffsets('MODULE_LORA_SX1278');
    expect(bareLoraOffsets.length).toBe(8);
    expect(bareLoraOffsets.some((p) => p.z < -3.0)).toBe(true);
    expect(bareLoraOffsets.some((p) => p.z > 3.0)).toBe(true);
    expect(areAllPinsInBreadboardHoles('MODULE_LORA_SX1278', START_X + 7.5 * PITCH_X, 0, 0, 1)).toBe(true);

    // 15. NE555 Astable Schematic KCL/KVL Wire Currents: all active branches carry signed current & reverse on discharge
    const kcl555Solver = new CircuitSolver();
    let seenHigh = false;
    let seenLow = false;
    for (let i = 0; i < 600; i++) {
      const r = kcl555Solver.step(TEMPLATE_555_ASTABLE.components, TEMPLATE_555_ASTABLE.wires, 0.002);
      const wc = r.wireCurrents!;
      if (r.componentStates['ic1']?.on && r.componentStates['led1']?.on && !seenHigh) {
        seenHigh = true;
        // Battery+, IC VCC, Timing chain w4..w10, IC GND, Output w12..w14, and Battery- return w1 ALL flow with exact KCL signs
        expect(wc['w2']).toBeGreaterThan(0.015);
        expect(wc['w4']).toBeGreaterThan(0.00001);
        expect(wc['w5']).toBeGreaterThan(0.00001);
        expect(wc['w6']).toBeGreaterThan(0.00001);
        expect(wc['w7']).toBeGreaterThan(0.00001);
        expect(wc['w8']).toBeGreaterThan(0.00001);
        expect(wc['w9']).toBeGreaterThan(0.00001);
        expect(wc['w10']).toBeGreaterThan(0.00001);
        expect(wc['w11']).toBeGreaterThan(0.002);
        expect(wc['w12']).toBeGreaterThan(0.01);
        expect(wc['w13']).toBeGreaterThan(0.01);
        expect(wc['w14']).toBeGreaterThan(0.01);
        expect(wc['w1']).toBeLessThan(-0.015);
        // Exact KCL at battery: return current (-w1) equals supply current (w2 + w4)
        expect(-wc['w1']).toBeCloseTo(wc['w2'] + wc['w4'], 4);
      }
      if (seenHigh && !r.componentStates['ic1']?.on && !r.componentStates['led1']?.on) {
        seenLow = true;
        // When NE555 OUT drops to V_OL (~0.1V), LED is sub-threshold OFF (< 1µA off-state leakage)
        expect(Math.abs(wc['w12'])).toBeLessThan(1e-6);
        expect(Math.abs(wc['w13'])).toBeLessThan(1e-6);
        expect(Math.abs(wc['w14'])).toBeLessThan(1e-6);
        // Capacitor C1 discharges backwards through w9 -> w8 -> w7 -> R2 -> w6 into NE555 DISCH (pin 7)
        expect(wc['w9']).toBeLessThan(-0.00001);
        expect(wc['w6']).toBeLessThan(-0.00001);
        break;
      }
    }
    expect(seenHigh).toBe(true);
    expect(seenLow).toBe(true);
  });

  it('verifies LoRa 2x4 PCB pads align with breadboard seating, rail wires preserve round-trip IDs, and real-time MCU RGB PWM works for Common Cathode & Common Anode without false overload', () => {
    // 1. LoRa SX1278 dual-row 2x4 PCB pads match 3D breadboard offsets (ox = ±3.81, ±1.27; oy = ±6.35; 0.9mm THT drill)
    const lora = createComponentInstance('MODULE_LORA_SX1278', 200, 200);
    const loraPcb = PcbGenerator.generatePcbFromSchematic([lora], [], 80, 60);
    const loraPads = loraPcb.pads.filter((p) => p.componentId === lora.id);
    expect(loraPads.length).toBe(8);
    expect(loraPads.every((p) => p.holeMm === 0.9 && p.layer === 'all')).toBe(true);
    const distinctPadYs = new Set(loraPads.map((p) => Math.round(p.y * 100) / 100));
    expect(distinctPadYs.size).toBe(2);
    const padRowYs = Array.from(distinctPadYs).sort((a, b) => a - b);
    expect(padRowYs[1] - padRowYs[0]).toBeCloseTo(12.7, 2);

    // 2. LoRa GND & 3.3V connected to breadboard power rails resolve cleanly to GROUND & BATTERY schematic wires
    const bat = createComponentInstance('BATTERY', 80, 120);
    const gnd = createComponentInstance('GROUND', 80, 260);
    const loraSnap = snapComponentToSurface(
      {
        id: lora.id,
        type: 'MODULE_LORA_SX1278',
        templateId: lora.templateId,
        footprint: lora.footprint,
        label: lora.label,
        value: lora.value,
        pins: lora.pins,
        parameters: { ...lora.parameters, originalType: lora.type },
        x3d: START_X + 32 * PITCH_X,
        y3d: 8.5,
        z3d: 0,
        rotY: 0,
      },
      true,
      1
    );
    const gndHole = getComponentPinHole(loraSnap, 'gnd')!;
    const vccHole = getComponentPinHole(loraSnap, 'vcc')!;
    expect(gndHole).toMatch(/^bb_col_\d+_D$/);
    expect(vccHole).toMatch(/^bb_col_\d+_D$/);
    const wGnd = {
      id: 'wire3d_lora_gnd',
      fromPin: { compId: 'breadboard', pinId: gndHole },
      toPin: { compId: 'breadboard', pinId: 'bb_rail_top_neg_15' },
      color: '#1E293B',
    };
    const wVcc = {
      id: 'wire3d_lora_vcc',
      fromPin: { compId: 'breadboard', pinId: vccHole },
      toPin: { compId: 'breadboard', pinId: 'bb_rail_top_pos_16' },
      color: '#EF4444',
    };
    const resolvedGnd = resolve3DWireToSchematicConnections(wGnd, [wGnd, wVcc], [loraSnap], [lora, bat, gnd], []);
    const resolvedVcc = resolve3DWireToSchematicConnections(wVcc, [wGnd, wVcc], [loraSnap], [lora, bat, gnd], []);
    expect(resolvedGnd.some((r) => r.fromCompId === lora.id && r.fromPinId === 'gnd' && r.toCompId === gnd.id)).toBe(true);
    expect(resolvedVcc.some((r) => r.fromCompId === lora.id && r.fromPinId === 'vcc' && r.toCompId === bat.id)).toBe(true);

    // 3. Real-time ESP32 (3.3V) & Arduino Uno (5V) RGB PWM programming (Common Cathode + Common Anode) with zero false faults
    const esp = createComponentInstance('ESP32_DEVKIT', 120, 200);
    const rgbCc = createComponentInstance('ACTUATOR_RGB_LED', 340, 200);
    rgbCc.parameters = { ...rgbCc.parameters, commonType: 'cathode' };
    const r1 = createComponentInstance('RESISTOR', 220, 140);
    r1.value = '100Ω';
    r1.parameters = { ...r1.parameters, resistance: 100 };
    const r2 = createComponentInstance('RESISTOR', 220, 200);
    r2.value = '47Ω';
    r2.parameters = { ...r2.parameters, resistance: 47 };
    const r3 = createComponentInstance('RESISTOR', 220, 260);
    r3.value = '47Ω';
    r3.parameters = { ...r3.parameters, resistance: 47 };
    const espGnd = createComponentInstance('GROUND', 340, 320);

    const espRgbWires = [
      { id: 'er1', fromCompId: esp.id, fromPinId: 'D13', toCompId: r1.id, toPinId: '1', points: [] },
      { id: 'er2', fromCompId: r1.id, fromPinId: '2', toCompId: rgbCc.id, toPinId: 'r', points: [] },
      { id: 'eg1', fromCompId: esp.id, fromPinId: 'D12', toCompId: r2.id, toPinId: '1', points: [] },
      { id: 'eg2', fromCompId: r2.id, fromPinId: '2', toCompId: rgbCc.id, toPinId: 'g', points: [] },
      { id: 'eb1', fromCompId: esp.id, fromPinId: 'D14', toCompId: r3.id, toPinId: '1', points: [] },
      { id: 'eb2', fromCompId: r3.id, fromPinId: '2', toCompId: rgbCc.id, toPinId: 'b', points: [] },
      { id: 'ec1', fromCompId: rgbCc.id, fromPinId: 'cc', toCompId: espGnd.id, toPinId: '1', points: [] },
      { id: 'egnd', fromCompId: esp.id, fromPinId: 'GND', toCompId: espGnd.id, toPinId: '1', points: [] },
    ];

    const mcuRuntime = new VirtualMcuRuntime();
    const espFw = {
      boardId: 'esp32-devkit',
      targetMcu: 'ESP32-WROOM',
      language: 'cpp' as const,
      code: [
        'void setup() { ledcSetup(0, 5000, 10); ledcAttachPin(13, 0); ledcSetup(1, 5000, 10); ledcAttachPin(12, 1); ledcSetup(2, 5000, 10); ledcAttachPin(14, 2); }',
        'void loop() { ledcWrite(0, 1023); ledcWrite(1, 512); ledcWrite(2, 0); }',
      ].join('\n'),
      serialLog: [],
      isRunning: true,
      gpioStates: {},
    };
    const mcuOut = mcuRuntime.executeCycle(espFw, { isPowered: true });
    expect(mcuOut.gpioUpdates['13']?.analogVal).toBe(255);
    expect(mcuOut.gpioUpdates['12']?.analogVal).toBe(128);
    expect(mcuOut.gpioUpdates['14']?.analogVal).toBe(0);

    const espSolver = new CircuitSolver();
    const espRes = espSolver.step([esp, r1, r2, r3, rgbCc, espGnd], espRgbWires, 0.005, 1.0, undefined, mcuOut.gpioUpdates);
    expect(espRes.faults?.length ?? 0).toBe(0);
    const rgbState = espRes.componentStates[rgbCc.id] as {
      onRed?: boolean;
      onGreen?: boolean;
      onBlue?: boolean;
      redBrightness?: number;
      greenBrightness?: number;
      blueBrightness?: number;
    };
    expect(rgbState.onRed).toBe(true);
    expect(rgbState.onGreen).toBe(true);
    expect(rgbState.onBlue).toBe(false);
    expect((rgbState.redBrightness ?? 0)).toBeGreaterThan((rgbState.greenBrightness ?? 0));

    // Arduino 5V Common Anode full-bright white check (all 3 channels sinking together must NOT trigger false 45mA MCU pin sum fault)
    const uno = createComponentInstance('ARDUINO_UNO', 100, 200);
    const rgbCa = createComponentInstance('ACTUATOR_RGB_LED', 340, 200);
    rgbCa.parameters = { ...rgbCa.parameters, commonType: 'anode' };
    const uGnd = createComponentInstance('GROUND', 100, 320);
    const rA1 = createComponentInstance('RESISTOR', 220, 140);
    rA1.value = '220Ω';
    rA1.parameters = { ...rA1.parameters, resistance: 220 };
    const rA2 = createComponentInstance('RESISTOR', 220, 200);
    rA2.value = '220Ω';
    rA2.parameters = { ...rA2.parameters, resistance: 220 };
    const rA3 = createComponentInstance('RESISTOR', 220, 260);
    rA3.value = '220Ω';
    rA3.parameters = { ...rA3.parameters, resistance: 220 };
    const caWires = [
      { id: 'cr1', fromCompId: uno.id, fromPinId: 'D9', toCompId: rA1.id, toPinId: '1', points: [] },
      { id: 'cr2', fromCompId: rA1.id, fromPinId: '2', toCompId: rgbCa.id, toPinId: 'r', points: [] },
      { id: 'cg1', fromCompId: uno.id, fromPinId: 'D10', toCompId: rA2.id, toPinId: '1', points: [] },
      { id: 'cg2', fromCompId: rA2.id, fromPinId: '2', toCompId: rgbCa.id, toPinId: 'g', points: [] },
      { id: 'cb1', fromCompId: uno.id, fromPinId: 'D11', toCompId: rA3.id, toPinId: '1', points: [] },
      { id: 'cb2', fromCompId: rA3.id, fromPinId: '2', toCompId: rgbCa.id, toPinId: 'b', points: [] },
      { id: 'cca', fromCompId: rgbCa.id, fromPinId: 'cc', toCompId: uno.id, toPinId: '5V', points: [] },
      { id: 'cug', fromCompId: uno.id, fromPinId: 'GND', toCompId: uGnd.id, toPinId: '1', points: [] },
    ];
    const caGpio = {
      9: { mode: 'OUTPUT' as const, value: 0 as const, analogVal: 0 },
      10: { mode: 'OUTPUT' as const, value: 0 as const, analogVal: 0 },
      11: { mode: 'OUTPUT' as const, value: 0 as const, analogVal: 0 },
    };
    const caSolver = new CircuitSolver();
    const caRes = caSolver.step([uno, rA1, rA2, rA3, rgbCa, uGnd], caWires, 0.005, 1.0, undefined, caGpio);
    expect(caRes.faults?.length ?? 0).toBe(0);
    const caState = caRes.componentStates[rgbCa.id] as { onRed?: boolean; onGreen?: boolean; onBlue?: boolean };
    expect(caState.onRed).toBe(true);
    expect(caState.onGreen).toBe(true);
    expect(caState.onBlue).toBe(true);

    // 4. Clean low-profile 3D wire arch stays compact when clear and lifts conditionally only with obstacleApexY
    const clearPts = buildWire3DCurvePoints(new THREE.Vector3(-20, 8.5, -5.08), new THREE.Vector3(20, 8.5, -5.08), undefined, 0, 0, 12);
    const clearMaxY = Math.max(...clearPts.map((p) => p.y));
    expect(clearMaxY).toBeLessThanOrEqual(8.5 + 6.0 + 4.9);
    const liftedPts = buildWire3DCurvePoints(new THREE.Vector3(-20, 8.5, -5.08), new THREE.Vector3(20, 8.5, -5.08), 22.0, 0, 0, 12);
    expect(Math.max(...liftedPts.map((p) => p.y))).toBeGreaterThanOrEqual(21.5);

    // 5. 9V Battery top terminal wire routed around battery casing avoids entering [cx±13.5, y<47, cz±9.5]
    const batClearedPts = buildWire3DCurvePoints(
      new THREE.Vector3(-101.5, 48, 0),
      new THREE.Vector3(-78.74, 8.5, -18.88),
      50.5,
      0,
      -10.5,
      12
    );
    const hitsBatBody = batClearedPts.slice(1, -1).some(
      (pt) => pt.y < 47.0 && Math.abs(pt.x - -95) < 13.5 && Math.abs(pt.z - 0) < 9.5
    );
    expect(hitsBatBody).toBe(false);
  });
});
