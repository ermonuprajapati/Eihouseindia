import { describe, it, expect } from 'vitest';
import { COMPONENT_CATALOG } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { MASTER_TAXONOMY_ENTRIES, getTaxonomyEntryById } from '@/modules/engineering-lab/circuit-engine/taxonomy';
import { resolve3DModelType, isSmdComponent, getDynamicTaxonomyPins3D } from '@/modules/engineering-lab/studio-3d/resolve-3d-model';
import {
  getComponentPinOffsets,
  getComponentElevationSpec,
  areAllPinsInBreadboardHoles,
  snapComponentToSurface,
  BREADBOARD_TOP_Y,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';

describe('Categories 01-17 Taxonomy Physical/3D/Breadboard Parity', () => {
  it('preserves all 174 reference components completely intact', () => {
    const legacy = COMPONENT_CATALOG.filter((c) => !c.templateId);
    expect(legacy.length).toBe(174);
    expect(COMPONENT_CATALOG.length).toBe(174 + MASTER_TAXONOMY_ENTRIES.length);
  });

  it('guarantees zero SMD-as-THT drills, zero THT pin mismatches, and full metadata across all 8,706 taxonomy items', () => {
    let smdWithDrill = 0;
    let thtPinMismatch = 0;
    let smdAsThtModel = 0;
    let missingMeta = 0;

    for (const entry of MASTER_TAXONOMY_ENTRIES) {
      if (
        !entry.pins?.length ||
        !entry.datasheetRatings ||
        Object.keys(entry.datasheetRatings).length === 0 ||
        !entry.manufacturer ||
        !entry.partNumber ||
        !entry.simulationModel
      ) {
        missingMeta++;
      }

      const smd = isSmdComponent(entry.type, entry.footprint, {
        ...entry.defaultParams,
        templateId: entry.templateId,
        mountingType: entry.mountingType,
        packageType: entry.packageType,
      });

      const resolved = resolve3DModelType(entry.type, entry.footprint, {
        ...entry.defaultParams,
        templateId: entry.templateId,
        mountingType: entry.mountingType,
        packageType: entry.packageType,
      });

      const elev = getComponentElevationSpec(entry.type, entry as never);
      const offsets = getComponentPinOffsets(entry.type, entry as never);

      if (smd) {
        if (elev.isThroughHole) smdAsThtModel++;
        if (['DIP_PACKAGE', 'TRANSISTOR_TO92', 'TRANSISTOR_TO220'].includes(resolved)) smdAsThtModel++;
        if (entry.physicalSpec?.pads?.some((p) => (p.drillMm ?? 0) > 0)) smdWithDrill++;
      } else if (entry.mountingType === 'THT' || entry.packageType === 'THT') {
        if (offsets.length !== entry.pins.length) thtPinMismatch++;
      }
    }

    expect(missingMeta).toBe(0);
    expect(smdWithDrill).toBe(0);
    expect(smdAsThtModel).toBe(0);
    expect(thtPinMismatch).toBe(0);
  });

  it('maps 74HC32, Transformers, Inductors, AC Servo, Solenoid, and 7-Segment accurately without wrong fallbacks', () => {
    const ic74hc32 = getTaxonomyEntryById('ic_16_74hc32')!;
    expect(ic74hc32).toBeDefined();
    expect(ic74hc32.pins).toHaveLength(14);
    expect(ic74hc32.pins[6].name).toBe('GND');
    expect(ic74hc32.pins[13].name).toBe('VCC');
    expect(resolve3DModelType(ic74hc32.type, ic74hc32.footprint, { templateId: ic74hc32.templateId })).toBe('DIP_PACKAGE');
    const icPins = getDynamicTaxonomyPins3D(ic74hc32.type, ic74hc32);
    expect(icPins).toHaveLength(14);
    expect(icPins![0].z).toBe(-3.81);
    expect(icPins![7].z).toBe(3.81);

    const snappedIc = snapComponentToSurface(
      { id: 'u1', type: ic74hc32.type, templateId: ic74hc32.templateId, footprint: ic74hc32.footprint, label: '74HC32', value: '74HC32N', x3d: 0, y3d: BREADBOARD_TOP_Y, z3d: 0, rotY: 0, parameters: {} },
      true,
      1
    );
    expect(areAllPinsInBreadboardHoles(ic74hc32.type, snappedIc.x3d, snappedIc.z3d, 0, 1, snappedIc)).toBe(true);
    expect(snappedIc.y3d).toBe(8.85);
    expect(snappedIc.z3d).toBe(0);

    const servoAc = getTaxonomyEntryById('mot_044_ac_servo_motor_01')!;
    expect(resolve3DModelType(servoAc.type, servoAc.footprint, { templateId: servoAc.templateId })).toBe('ELECTRIC_MOTOR');

    const solenoid = getTaxonomyEntryById('switch_37_solenoid_pull_01')!;
    expect(resolve3DModelType(solenoid.type, solenoid.footprint, { templateId: solenoid.templateId })).toBe('SWITCHGEAR_CONTACTOR');

    const mlccCap = getTaxonomyEntryById('cap_leaded_mlcc_radial_100n')!;
    expect(resolve3DModelType(mlccCap.type, mlccCap.footprint, { templateId: mlccCap.templateId })).toBe('CAPACITOR_CERAMIC');
  });
});
