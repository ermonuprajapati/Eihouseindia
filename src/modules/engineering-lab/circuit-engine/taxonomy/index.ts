export * from './types';
export * from './01-resistors';
export * from './02-capacitors';
export * from './03-inductors';
export * from './04-diodes';
export * from './05-transistors';
export * from './06-thyristors';
export * from './07-integrated-circuits';
export * from './08-microcontrollers';
export * from './09-optoelectronics';
export * from './10-sensors';
export * from './11-electromechanical';
export * from './12-connectors';
export * from './13-batteries-power-sources';
export * from './14-protection-devices';
export * from './15-switchgear-controlgear';
export * from './16-measuring-instruments';
export * from './17-electric-motors';

import { ComponentTaxonomyEntry } from './types';
import { enforceCatalogDatasheetStandard } from '../../../datasheets/catalog-datasheet-resolver';
import { RESISTOR_TAXONOMY_ENTRIES } from './01-resistors';
import { CAPACITOR_TAXONOMY_ENTRIES } from './02-capacitors';
import { INDUCTOR_TAXONOMY_ENTRIES } from './03-inductors';
import { DIODE_TAXONOMY_ENTRIES } from './04-diodes';
import { TRANSISTOR_TAXONOMY_ENTRIES } from './05-transistors';
import { THYRISTOR_TAXONOMY_ENTRIES } from './06-thyristors';
import { IC_TAXONOMY_ENTRIES } from './07-integrated-circuits';
import { MCU_TAXONOMY_ENTRIES } from './08-microcontrollers';
import { OPTO_TAXONOMY_ENTRIES } from './09-optoelectronics';
import { SENSOR_TAXONOMY_ENTRIES } from './10-sensors';
import { ELECTROMECHANICAL_TAXONOMY_ENTRIES } from './11-electromechanical';
import { CONNECTOR_TAXONOMY_ENTRIES } from './12-connectors';
import { BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES } from './13-batteries-power-sources';
import { PROTECTION_DEVICE_TAXONOMY_ENTRIES } from './14-protection-devices';
import { SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES } from './15-switchgear-controlgear';
import { MEASURING_INSTRUMENT_TAXONOMY_ENTRIES } from './16-measuring-instruments';
import { ELECTRIC_MOTOR_TAXONOMY_ENTRIES } from './17-electric-motors';

export const MASTER_TAXONOMY_ENTRIES: ComponentTaxonomyEntry[] = [
  ...RESISTOR_TAXONOMY_ENTRIES,
  ...CAPACITOR_TAXONOMY_ENTRIES,
  ...INDUCTOR_TAXONOMY_ENTRIES,
  ...DIODE_TAXONOMY_ENTRIES,
  ...TRANSISTOR_TAXONOMY_ENTRIES,
  ...THYRISTOR_TAXONOMY_ENTRIES,
  ...IC_TAXONOMY_ENTRIES,
  ...MCU_TAXONOMY_ENTRIES,
  ...OPTO_TAXONOMY_ENTRIES,
  ...SENSOR_TAXONOMY_ENTRIES,
  ...ELECTROMECHANICAL_TAXONOMY_ENTRIES,
  ...CONNECTOR_TAXONOMY_ENTRIES,
  ...BATTERY_POWER_SOURCE_TAXONOMY_ENTRIES,
  ...PROTECTION_DEVICE_TAXONOMY_ENTRIES,
  ...SWITCHGEAR_CONTROLGEAR_TAXONOMY_ENTRIES,
  ...MEASURING_INSTRUMENT_TAXONOMY_ENTRIES,
  ...ELECTRIC_MOTOR_TAXONOMY_ENTRIES,
];

const taxonomyIdMap = new Map<string, ComponentTaxonomyEntry>();
MASTER_TAXONOMY_ENTRIES.forEach((entry) => {
  enforceCatalogDatasheetStandard(entry);
  taxonomyIdMap.set(entry.templateId, entry);
});

export function getTaxonomyEntryById(templateId?: string): ComponentTaxonomyEntry | undefined {
  if (!templateId) return undefined;
  const exact = taxonomyIdMap.get(templateId);
  if (exact) return exact;
  return MASTER_TAXONOMY_ENTRIES.find((e) => e.templateId.startsWith(templateId));
}

export function getTaxonomyEntriesByCategory(category25Id: string): ComponentTaxonomyEntry[] {
  if (category25Id === 'protection_devices' || category25Id === 'circuit_protection') {
    return MASTER_TAXONOMY_ENTRIES.filter(
      (e) => e.category25Id === 'protection_devices' || e.category25Id === 'circuit_protection'
    );
  }
  return MASTER_TAXONOMY_ENTRIES.filter((e) => e.category25Id === category25Id);
}
