/**
 * Authentic 830-Point Solderless Breadboard (MB-102 Standard) Topology
 * 
 * Dimensions: 165mm x 55mm x 8.5mm
 * Pitch: 2.54mm (0.1 in standard pitch)
 * Total tie points: 830
 * - 63 Columns (1..63)
 * - Rows A, B, C, D, E (Terminal Strip Top) -> 315 holes
 * - Rows F, G, H, I, J (Terminal Strip Bottom) -> 315 holes
 * - Top Power Rails: Positive (+, Red) and Negative (-, Blue) -> 100 holes
 * - Bottom Power Rails: Positive (+, Red) and Negative (-, Blue) -> 100 holes
 */

import type { Component3D } from '../types';
import { findCatalogTemplate } from '../circuit-engine/component-catalog';
import { getTaxonomyEntryById } from '../circuit-engine/taxonomy';
import {
  Component3DMeta,
  getDynamicTaxonomyPins3D,
  isSmdComponent,
  resolve3DModelType,
} from './resolve-3d-model';
import {
  OLED_DISPLAY_SPEC,
  getComponentPinDescriptors3D,
  resolveOledPinDescriptors3D,
} from './component-pin-descriptors';

export function isBreadboardMountableComponent(comp: {
  type: string;
  footprint?: string;
  packageType?: string;
  mountingType?: string;
  templateId?: string;
  parameters?: Record<string, unknown>;
}): boolean {
  const effOrig = String(comp.parameters?.originalType || comp.type || '').toUpperCase();
  const mappedU = String(comp.type || '').toUpperCase();
  const pkg = String(comp.packageType || comp.parameters?.packageType || '').toUpperCase();
  const mt = String(comp.mountingType || comp.parameters?.mountingType || '').toUpperCase();
  if (pkg === 'CHASSIS' || mt === 'CHASSIS' || mt === 'PANEL_DIN') return false;
  if (isSmdComponent(effOrig || mappedU, comp.footprint, comp.parameters)) return false;

  const isOledPart =
    effOrig.includes('OLED') ||
    effOrig.includes('SSD1306') ||
    String(comp.footprint || '').toUpperCase().includes('OLED') ||
    String(comp.parameters?.model3d || '').toUpperCase().includes('OLED');

  // Explicitly off-board tabletop / chassis equipment
  if (
    mappedU === 'ARDUINO_UNO' ||
    mappedU === 'ARDUINO_MEGA' ||
    mappedU === 'RASPBERRY_PI_4' ||
    mappedU === 'RPI4' ||
    effOrig === 'MCU_ARDUINO_UNO' ||
    effOrig === 'ARDUINO_UNO' ||
    effOrig === 'ARDUINO_MEGA' ||
    effOrig === 'RASPBERRY_PI_4' ||
    effOrig.includes('UNO') ||
    effOrig.includes('MEGA') ||
    (!isOledPart && (mappedU === 'LCD_1602' || mappedU === 'DISPLAY_LCD1602')) ||
    effOrig === 'LCD_1602' ||
    effOrig === 'DISPLAY_LCD1602' ||
    mappedU === 'SERVO_SG90' ||
    mappedU === 'ACTUATOR_SERVO_SG90' ||
    effOrig === 'SERVO_SG90' ||
    effOrig === 'ACTUATOR_SERVO_SG90' ||
    mappedU === 'BATTERY_9V' ||
    mappedU === 'BATTERY' ||
    effOrig.includes('BATTERY') ||
    effOrig === 'DC_VOLTAGE' ||
    effOrig.includes('SUPPLY') ||
    effOrig.startsWith('AC_MAINS') ||
    effOrig.startsWith('AC_SOURCE') ||
    effOrig.startsWith('POWER_SOURCE') ||
    effOrig.startsWith('SIM_') ||
    mappedU === 'ELECTRIC_MOTOR' ||
    effOrig.startsWith('MOTOR_') ||
    effOrig === 'VFD_DRIVE' ||
    effOrig === 'SOFT_STARTER' ||
    mappedU === 'MEASURING_INSTRUMENT' ||
    mappedU === 'SWITCHGEAR_CONTACTOR' ||
    mappedU === 'PROTECTION_FUSE_BREAKER' ||
    mappedU === 'SOLAR_POWER_SOURCE' ||
    effOrig.startsWith('METER_') ||
    effOrig.startsWith('CONTACTOR') ||
    effOrig.startsWith('STARTER') ||
    effOrig.startsWith('VFD') ||
    effOrig.includes('SOLAR')
  ) {
    return false;
  }
  return true;
}

export function resolveComp3DMeta(
  type: string,
  metaOrComp?: Component3DMeta | Component3D
): Component3DMeta | undefined {
  const anyMeta = (metaOrComp || {}) as Component3DMeta & Partial<Component3D>;
  const tid = anyMeta.templateId;
  const lookupType = String(anyMeta.parameters?.originalType || type || '').toUpperCase();
  const tax =
    (tid ? getTaxonomyEntryById(tid) : undefined) ||
    findCatalogTemplate(lookupType, tid);
  if (!metaOrComp && !tax) return undefined;
  const fp = anyMeta.footprint || tax?.footprint || '';
  const pins = (anyMeta.pins && anyMeta.pins.length > 0 ? anyMeta.pins : tax?.pins) || undefined;
  const mt = anyMeta.mountingType || String(anyMeta.parameters?.mountingType || '') || tax?.mountingType;
  const pt = anyMeta.packageType || String(anyMeta.parameters?.packageType || '') || tax?.packageType;
  if (!tid && !fp && !pins?.length && !mt && !pt && !anyMeta.parameters) {
    return undefined;
  }
  return {
    templateId: tid,
    footprint: fp,
    mountingType: mt,
    packageType: pt,
    pins,
    parameters: anyMeta.parameters,
    value: anyMeta.value || tax?.defaultValue,
    label: anyMeta.label,
    partNumber: anyMeta.partNumber || tax?.partNumber,
  };
}

export interface BreadboardHole3D {
  id: string;
  name: string;
  x: number;
  y: number; // surface elevation (y = BB830_HEIGHT = 8.5mm when resting on y = 0 floor)
  z: number;
  section: 'terminal_top' | 'terminal_bottom' | 'rail_top_pos' | 'rail_top_neg' | 'rail_bottom_pos' | 'rail_bottom_neg';
  tieGroup: string;
  column?: number;
  row?: string;
}

export const BB830_WIDTH = 165; // mm along X
export const BB830_DEPTH = 55;  // mm along Z
export const BB830_HEIGHT = 8.5; // mm along Y

// =========================================================================
// Grounding & Surface Elevation Physics Constants
// =========================================================================
export const WORKBENCH_TOP_Y = 0.0; // Grounded antistatic ESD mat top surface
export const BREADBOARD_TOP_Y = BB830_HEIGHT; // Top plastic face of 830-point solderless breadboard (8.5mm)
export const BREADBOARD_INSERTION_DEPTH = 3.6; // Realistic pin insertion into internal spring clips (3.6mm, approx 35-42% of 9-11mm pins)
export const BREADBOARD_PITCH = 2.54; // Standard 0.1-inch solderless breadboard pitch (mm)

export interface Component3DElevationSpec {
  isThroughHole: boolean;
  pinLength: number;
  localMinY: number; // lowest point (usually pin tip) in local group coordinates
  localMinBodyY: number; // base of component body / package in local group coordinates
  packageHeight?: number;
}

export function getComponentFootprint(type: string): { halfW: number; halfD: number } {
  const t = (type || '').toUpperCase();
  switch (t) {
    case 'ARDUINO_UNO':
      return { halfW: 34.3, halfD: 26.65 };
    case 'ARDUINO_MEGA':
      return { halfW: 50.8, halfD: 26.65 };
    case 'ARDUINO_NANO':
      return { halfW: 21.6, halfD: 9.0 };
    case 'ESP32_DEVKIT':
    case 'ESP32_S3':
    case 'ESP32_C3':
      return { halfW: 27.5, halfD: 14.0 };
    case 'ESP8266_NODEMCU':
    case 'NODEMCU':
      return { halfW: 24.5, halfD: 12.7 };
    case 'STM32_BLUEPILL':
    case 'STM32F103':
    case 'BLUEPILL':
      return { halfW: 26.7, halfD: 11.5 };
    case 'RASPBERRY_PI_4':
    case 'RPI4':
      return { halfW: 42.5, halfD: 28.0 };
    case 'RASPBERRY_PI_PICO':
    case 'RASPBERRY_PI_PICO2':
      return { halfW: 25.5, halfD: 10.5 };
    case 'LCD_1602':
    case 'DISPLAY_LCD1602':
      return { halfW: 40.0, halfD: 18.0 };
    case 'DISPLAY_OLED_SSD1306':
    case 'DISPLAY_OLED_I2C':
    case 'DISPLAY_HARDWARE':
    case 'OLED':
      return { halfW: 15.0, halfD: 14.0 };
    case 'MODULE_BLUETOOTH_HC05':
    case 'BLUETOOTH':
    case 'HC05':
    case 'HC06':
    case 'RF_BLUETOOTH':
      return { halfW: 9.0, halfD: 19.0 };
    case 'HC_SR04':
    case 'SENSOR_ULTRASONIC':
      return { halfW: 22.5, halfD: 10.0 };
    case 'SERVO_SG90':
    case 'ACTUATOR_SERVO_SG90':
      return { halfW: 16.0, halfD: 12.0 };
    case 'MODULE_RELAY_SPDT':
    case 'RELAY':
      return { halfW: 20.0, halfD: 15.0 };
    case 'MOTOR_DRIVER_L298N':
    case 'L298N':
      return { halfW: 21.5, halfD: 21.5 };
    case 'BATTERY_9V':
    case 'BATTERY':
    case 'DC_VOLTAGE':
      return { halfW: 13.0, halfD: 8.5 };
    case 'POTENTIOMETER':
    case 'POTENTIOMETER_ROTARY':
      return { halfW: 5.0, halfD: 5.0 };
    case 'PUSHBUTTON':
    case 'PUSHBUTTON_TACTILE':
    case 'PUSHBUTTON_NO':
    case 'PUSHBUTTON_NC':
    case 'EMERGENCY_STOP':
      return { halfW: 4.0, halfD: 4.0 };
    case 'SLIDE_SWITCH':
    case 'SWITCH_SLIDE_SPDT':
    case 'SWITCH_SPST':
      return { halfW: 4.5, halfD: 2.5 };
    case 'BUZZER':
    case 'BUZZER_ACTIVE':
    case 'ACTUATOR_BUZZER_ACTIVE':
      return { halfW: 6.0, halfD: 6.0 };
    case 'TIMER_555':
    case 'DIP_IC':
    case 'ATMEGA328P':
    case 'OPAMP_LM358':
    case 'OPAMP_LM741':
    case 'COMPARATOR_LM393':
      return { halfW: 5.5, halfD: 4.0 };
    case 'LED_RGB':
    case 'ACTUATOR_RGB_LED':
      return { halfW: 3.0, halfD: 3.0 };
    case 'LED':
      return { halfW: 2.8, halfD: 2.8 };
    case 'RESISTOR':
      return { halfW: 6.0, halfD: 2.0 };
    case 'INDUCTOR':
      return { halfW: 6.0, halfD: 2.2 };
    case 'DIODE':
    case 'DIODE_1N4007':
      return { halfW: 5.5, halfD: 2.0 };
    case 'BJT_NPN':
    case 'BJT_PNP':
    case 'TRANSISTOR_NPN':
    case 'TRANSISTOR_PNP':
      return { halfW: 3.5, halfD: 2.5 };
    case 'MOSFET_N':
    case 'MOSFET_P':
    case 'REGULATOR_7805':
    case 'REGULATOR_LM317':
      return { halfW: 5.5, halfD: 3.0 };
    case 'SENSOR_LDR':
      return { halfW: 3.0, halfD: 3.0 };
    case 'CAPACITOR':
    case 'CAPACITOR_ELECTROLYTIC':
    case 'CAPACITOR_CERAMIC':
      return { halfW: 3.5, halfD: 3.5 };
    case 'SENSOR_PIR':
    case 'PIR':
      return { halfW: 16.0, halfD: 12.0 };
    case 'MPU6050':
    case 'SENSOR_MPU6050':
    case 'GY521':
      return { halfW: 11.0, halfD: 8.0 };
    case 'DHT11':
    case 'DHT22':
      return { halfW: 8.0, halfD: 10.0 };
    case 'TRANSFORMER':
      return { halfW: 9.0, halfD: 8.0 };
    case 'PROTECTION_FUSE_BREAKER':
      return { halfW: 9.0, halfD: 10.0 };
    case 'SWITCHGEAR_CONTACTOR':
      return { halfW: 11.0, halfD: 12.0 };
    case 'ELECTRIC_MOTOR':
      return { halfW: 11.0, halfD: 8.0 };
    case 'MEASURING_INSTRUMENT':
      return { halfW: 10.0, halfD: 6.0 };
    case 'SOLAR_POWER_SOURCE':
      return { halfW: 14.0, halfD: 10.0 };
    case 'SMD_CHIP_IC':
      return { halfW: 3.5, halfD: 3.5 };
    case 'TERMINAL_BLOCK':
      return { halfW: 6.0, halfD: 4.5 };
    case 'CRYSTAL_RESONATOR':
      return { halfW: 5.5, halfD: 2.3 };
    case 'MODULE_LORA_SX1278':
    case 'LORA':
      return { halfW: 11.5, halfD: 8.2 };
    case 'SENSOR_TRANSDUCER':
      return { halfW: 10.0, halfD: 7.0 };
    default:
      if (t.includes('OLED')) return { halfW: 15.0, halfD: 14.0 };
      if (t.includes('MPU6050') || t.includes('GY521')) return { halfW: 11.0, halfD: 8.0 };
      return { halfW: 6.0, halfD: 4.0 };
  }
}

export function doesFootprintOverlapBreadboard(
  type: string,
  targetX: number,
  targetZ: number,
  breadboardCount: number = 1
): boolean {
  const fp = getComponentFootprint(type);
  const minX = targetX - fp.halfW;
  const maxX = targetX + fp.halfW;
  const minZ = targetZ - fp.halfD;
  const maxZ = targetZ + fp.halfD;

  for (let b = 0; b < breadboardCount; b++) {
    const bZ = -b * BREADBOARD_SPACING_Z;
    const bbMinX = -BB830_WIDTH / 2;
    const bbMaxX = BB830_WIDTH / 2;
    const bbMinZ = bZ - BB830_DEPTH / 2;
    const bbMaxZ = bZ + BB830_DEPTH / 2;

    if (maxX > bbMinX && minX < bbMaxX && maxZ > bbMinZ && minZ < bbMaxZ) {
      return true;
    }
  }
  return false;
}

export function getComponentElevationSpec(
  type: string,
  metaOrComp?: Component3DMeta | Component3D
): Component3DElevationSpec {
  const t = (type || '').toUpperCase();
  const meta = resolveComp3DMeta(type, metaOrComp);

  // Taxonomy-aware SMD / Chassis / Panel / Module elevation rules
  if (meta) {
    const isSmd = isSmdComponent(type, meta.footprint, {
      ...(meta.parameters || {}),
      ...(meta.mountingType ? { mountingType: meta.mountingType } : {}),
      ...(meta.packageType ? { packageType: meta.packageType } : {}),
      ...(meta.templateId ? { templateId: meta.templateId } : {}),
    });
    if (isSmd) {
      return {
        isThroughHole: false,
        pinLength: 0,
        localMinY: 0.0,
        localMinBodyY: 0.0,
        packageHeight: 2.5,
      };
    }
    const mt = (meta.mountingType || '').toUpperCase();
    const pt = (meta.packageType || '').toUpperCase();
    if (mt === 'CHASSIS' || mt === 'PANEL_DIN' || mt === 'BOARD_OFFBOARD' || pt === 'CHASSIS') {
      return {
        isThroughHole: false,
        pinLength: 0,
        localMinY: 0.0,
        localMinBodyY: 0.0,
        packageHeight: 15.0,
      };
    }
  }

  const rawModuleHint = `${t} ${String(meta?.parameters?.originalType || '')} ${meta?.footprint || ''} ${meta?.value || ''} ${meta?.label || ''}`.toUpperCase();
  const isThtBreadboardModule =
    (meta?.mountingType || '').toUpperCase() !== 'SMD' &&
    (meta?.packageType || '').toUpperCase() !== 'SMD' &&
    (rawModuleHint.includes('MODULE_LORA') ||
      rawModuleHint.includes('MODULE_NRF24') ||
      rawModuleHint.includes('MODULE_WIFI') ||
      rawModuleHint.includes('MODULE_ESP01') ||
      rawModuleHint.includes('LORA') ||
      rawModuleHint.includes('SX127') ||
      rawModuleHint.includes('SR04') ||
      rawModuleHint.includes('ULTRASONIC') ||
      rawModuleHint.includes('BLUETOOTH') ||
      rawModuleHint.includes('HC05') ||
      rawModuleHint.includes('HC06') ||
      rawModuleHint.includes('OLED') ||
      rawModuleHint.includes('DHT') ||
      rawModuleHint.includes('PIR') ||
      rawModuleHint.includes('MPU6050') ||
      rawModuleHint.includes('SENSOR_IR') ||
      rawModuleHint.includes('PINHEADER_1X'));

  // 1. SMD / Flat Boards / Console-mount parts (No protruding bottom pins; mesh base at y = 0.0)
  // Note: THT taxonomy entries (mountingType === 'THT') bypass generic offboard suppression below unless explicitly Chassis/Motor/Meter/Breaker.
  const isExplicitTaxTht =
    Boolean(meta?.templateId) &&
    (meta?.mountingType || '').toUpperCase() === 'THT' &&
    !t.startsWith('MOTOR_') &&
    !t.startsWith('METER_') &&
    !t.startsWith('CONTACTOR') &&
    !t.startsWith('STARTER') &&
    !t.startsWith('VFD') &&
    !t.includes('MCB') &&
    !t.includes('MCCB') &&
    !t.includes('RCCB') &&
    !t.includes('BREAKER') &&
    !t.includes('SOLAR') &&
    !(meta?.footprint || '').toUpperCase().includes('DIN-MCB');

  if (
    !isExplicitTaxTht &&
    !isThtBreadboardModule &&
    (
    (t.includes('MEGA') && !t.includes('ATMEGA')) ||
    t === 'ARDUINO_UNO' ||
    t.includes('BATTERY') ||
    t === 'DC_VOLTAGE' ||
    t.includes('LCD') ||
    t.includes('SERVO') ||
    t.includes('L298N') ||
    t.includes('MOTOR_DRIVER') ||
    t.includes('RELAY') ||
    t.startsWith('ELECTROMAGNET') ||
    t === 'TRANSFORMER' ||
    t === 'PROTECTION_FUSE_BREAKER' ||
    t === 'SWITCHGEAR_CONTACTOR' ||
    t === 'ELECTRIC_MOTOR' ||
    t === 'MEASURING_INSTRUMENT' ||
    t === 'SOLAR_POWER_SOURCE' ||
    t === 'SMD_CHIP_IC' ||
    t === 'SENSOR_TRANSDUCER' ||
    t === 'TERMINAL_BLOCK' ||
    t === 'BRIDGE_RECTIFIER' ||
    t.startsWith('MOTOR_') ||
    t.startsWith('STEPPER_') ||
    t.startsWith('GEAR_MOTOR') ||
    t.startsWith('BRAKE_MOTOR') ||
    t.startsWith('DRIVE_') ||
    t.startsWith('GENERATOR') ||
    t.includes('LINEAR_ACTUATOR') ||
    t.startsWith('METER_') ||
    t.includes('OSCILLOSCOPE') ||
    t.includes('SIGNAL_GEN') ||
    t.startsWith('CONTACTOR') ||
    t.startsWith('STARTER') ||
    t.startsWith('SOFTSTARTER') ||
    t.startsWith('VFD') ||
    t.startsWith('SWITCHGEAR_') ||
    t.startsWith('OVERLOAD_') ||
    t.startsWith('SAFETY_') ||
    t.startsWith('AUX_') ||
    t.startsWith('PILOT_') ||
    t.startsWith('SWITCH_ISOLATOR') ||
    t.startsWith('SWITCH_CHANGEOVER') ||
    t.startsWith('ISOLATOR_') ||
    t.startsWith('CHANGEOVER_') ||
    t.startsWith('ATS_') ||
    t.startsWith('STS_') ||
    t.startsWith('CAM_SWITCH') ||
    t.startsWith('KEY_SELECTOR') ||
    t.startsWith('CONTROL_STATION') ||
    t.startsWith('PENDANT_STATION') ||
    t.startsWith('ESTOP') ||
    t.startsWith('EFUSE') ||
    t.startsWith('PROTECTION_') ||
    t.includes('HAPTIC') ||
    t === 'MCU_32BIT' ||
    t === 'WIRELESS_MCU' ||
    t === 'DSC' ||
    t === 'DSP' ||
    t.startsWith('MPU_') ||
    t === 'GPU_NPU' ||
    t === 'CPLD' ||
    t === 'FPGA' ||
    t === 'SOC_FPGA' ||
    t === 'OPTICAL_TRANSCEIVER' ||
    t.startsWith('FUSE') ||
    t.startsWith('MCB') ||
    t.startsWith('MCCB') ||
    t.startsWith('ACB') ||
    t.startsWith('MPCB') ||
    t.startsWith('ECB') ||
    t.startsWith('CBE') ||
    t.startsWith('DC_BREAKER') ||
    t.startsWith('VCB') ||
    t.startsWith('SF6') ||
    t.startsWith('GIS') ||
    t.startsWith('RCCB') ||
    t.startsWith('RCBO') ||
    t.startsWith('RCM') ||
    t.startsWith('AFDD') ||
    t.startsWith('ARC_') ||
    t.startsWith('SPD') ||
    t.startsWith('GDT') ||
    t.startsWith('MOV') ||
    t.startsWith('MLV') ||
    t.startsWith('PPTC') ||
    t.startsWith('TVS') ||
    t.startsWith('ESD') ||
    t.startsWith('HOTSWAP') ||
    t.startsWith('INRUSH') ||
    t === 'TCO' ||
    t.startsWith('THERMAL_') ||
    t.startsWith('PSU_') ||
    t.startsWith('DCDC_') ||
    t.startsWith('POWER_SUPPLY') ||
    t.startsWith('DC_SUPPLY') ||
    t.startsWith('AC_MAINS') ||
    t.startsWith('AC_SOURCE') ||
    t.startsWith('BENCH_') ||
    t.includes('SOLAR') ||
    t.includes('HARVESTER') ||
    t.includes('FUEL_CELL') ||
    t.startsWith('POWER_SOURCE') ||
    t.startsWith('CONN_') ||
    t.startsWith('HEADER_') ||
    t.startsWith('TERMINAL_') ||
    t.includes('POWER_DISTRIBUTION') ||
    t.startsWith('SUPERCAPACITOR') ||
    ((t.includes('MOTOR') || t.includes('STEPPER') || t.includes('FAN') || t.includes('VFD') || t.includes('SOFT_STARTER')) && !t.includes('DRIVER'))
    )
  ) {
    return {
      isThroughHole: false,
      pinLength: 0,
      localMinY: 0.0,
      localMinBodyY: 0.0,
      packageHeight: t.includes('BATTERY') ? 48.0 : t.includes('LCD') ? 10.0 : 15.0,
    };
  }

  // 1b. Crystal Resonators (mesh body y=0.5..4.5, pins y=-1.5..+1.5)
  if (t === 'CRYSTAL_RESONATOR' || t.includes('CRYSTAL')) {
    return {
      isThroughHole: true,
      pinLength: 3.0,
      localMinY: -1.5,
      localMinBodyY: 0.5,
      packageHeight: 4.5,
    };
  }

  // 2. DIP ICs & Real DIP Packages (NE555, LM358, LM741, 74HC, CD40, ULN, L293, LM324, ATmega328P, AT89S52)
  if (
    t === 'TIMER_555' ||
    t === 'DIP_IC' ||
    t === 'DIP_PACKAGE' ||
    t.endsWith('_IC') ||
    t === 'MCU_8BIT' ||
    t === 'MCU_16BIT' ||
    t === 'MCU_ATMEGA328P' ||
    t === 'DRIVER_IR2104' ||
    t.startsWith('LOGIC_') ||
    t.startsWith('IC_') ||
    t.includes('OPAMP') ||
    t.includes('COMPARATOR') ||
    t.includes('DIP') ||
    t.includes('74HC') ||
    t.includes('CD40') ||
    t.includes('ULN') ||
    t.includes('L293') ||
    t.includes('LM324') ||
    t.includes('ATMEGA')
  ) {
    return {
      isThroughHole: true,
      pinLength: 5.6,
      localMinY: -5.6,
      localMinBodyY: 0.0,
      packageHeight: 4.0,
    };
  }

  // 3. Compact MCU Breakouts (Nano, ESP32, NodeMCU, Pico, STM32)
  if (t.includes('NANO') || t.includes('ESP32') || t.includes('NODEMCU') || t.includes('ESP8266') || t.includes('PICO') || t.includes('STM32') || t.includes('BLUEPILL')) {
    return {
      isThroughHole: true,
      pinLength: 5.5,
      localMinY: -7.75,
      localMinBodyY: -2.4, // Bottom of black plastic pin header shroud
      packageHeight: 7.0,
    };
  }

  // 4. Sensor, OLED & Wireless Modules (OLED / LoRa / RF / Header modules use flush -5.6mm seating; HC-SR04/Bluetooth/DHT keep legacy 6.0/-5.7 contract)
  const isFlushHeaderModule =
    rawModuleHint.includes('OLED') ||
    rawModuleHint.includes('MPU6050') ||
    rawModuleHint.includes('GY521') ||
    rawModuleHint.includes('LORA') ||
    rawModuleHint.includes('SX127') ||
    rawModuleHint.includes('MODULE_NRF24') ||
    rawModuleHint.includes('MODULE_WIFI') ||
    rawModuleHint.includes('MODULE_ESP01') ||
    rawModuleHint.includes('SENSOR_IR') ||
    rawModuleHint.includes('PINHEADER_1X');

  if (
    isThtBreadboardModule ||
    t.includes('SR04') ||
    t.includes('ULTRASONIC') ||
    t.includes('BLUETOOTH') ||
    t.includes('HC05') ||
    t.includes('HC06') ||
    t.includes('OLED') ||
    t.includes('DHT') ||
    t.includes('PIR') ||
    t.includes('MPU6050') ||
    t.includes('LORA')
  ) {
    const isHc05 = t.includes('HC05') || t.includes('BLUETOOTH') || rawModuleHint.includes('HC05') || rawModuleHint.includes('BLUETOOTH');
    if (isFlushHeaderModule && !isHc05) {
      const isOledHint = rawModuleHint.includes('OLED') || t.includes('OLED');
      return {
        isThroughHole: true,
        pinLength: isOledHint ? OLED_DISPLAY_SPEC.pinLength : 5.6,
        localMinY: isOledHint ? OLED_DISPLAY_SPEC.leadBottomY : -5.6,
        localMinBodyY: isOledHint ? OLED_DISPLAY_SPEC.localMinBodyY : 0.0,
        packageHeight: 20.0,
      };
    }
    return {
      isThroughHole: true,
      pinLength: 6.0,
      localMinY: isHc05 ? -4.5 : -5.7,
      localMinBodyY: isHc05 ? 1.25 : 0.0,
      packageHeight: 20.0,
    };
  }

  // 5. Through-Hole 3-pin Transistors & Thyristors (TO-92, TO-220, Regulators, SCR, TRIAC, IGBT)
  if (
    t.includes('TRANSISTOR') ||
    t.includes('BJT') ||
    t.includes('MOSFET') ||
    t.includes('JFET') ||
    t.includes('IGBT') ||
    t === 'UJT' ||
    t === 'PUT' ||
    t === 'PHOTOTRANSISTOR' ||
    t === 'SCR' ||
    t === 'QUADRAC' ||
    t === 'GTO' ||
    t === 'IGCT' ||
    t === 'ETO' ||
    t === 'MCT' ||
    t === 'SITH' ||
    t === 'LASCR' ||
    t === 'SCS' ||
    t === 'SBS' ||
    t === 'AC_SWITCH' ||
    t.includes('TRIAC') ||
    t.includes('THYRISTOR') ||
    t.includes('TO92') ||
    t.includes('TO220') ||
    t.includes('REGULATOR') ||
    t.includes('7805') ||
    t.includes('LM317')
  ) {
    const isTo220 =
      t.includes('REGULATOR') ||
      t.includes('MOSFET') ||
      t.includes('IGBT') ||
      t === 'SCR' ||
      t === 'QUADRAC' ||
      t === 'GTO' ||
      t === 'IGCT' ||
      t === 'ETO' ||
      t === 'MCT' ||
      t === 'SITH' ||
      t === 'LASCR' ||
      t === 'AC_SWITCH' ||
      t.includes('TRIAC') ||
      t.includes('THYRISTOR') ||
      t.includes('TO220');
    return {
      isThroughHole: true,
      pinLength: isTo220 ? 9.0 : 8.5,
      localMinY: -7.0,
      localMinBodyY: isTo220 ? 2.0 : 2.6,
      packageHeight: isTo220 ? 15.0 : 6.0,
    };
  }

  // 6. Switches & Trimmers (Pushbutton, Slide Switch, Potentiometer)
  if (t.includes('BUTTON') || t.includes('SWITCH') || t.includes('POTENTIOMETER')) {
    const isButton = t.includes('BUTTON');
    return {
      isThroughHole: true,
      pinLength: isButton ? 5.0 : 6.0,
      localMinY: isButton ? -4.5 : -4.0,
      localMinBodyY: 0.5,
      packageHeight: isButton ? 5.0 : 12.0,
    };
  }

  // 7. RGB LED 5mm 4-Pin Through-Hole
  if (t.includes('RGB') || t === 'ACTUATOR_RGB_LED') {
    return {
      isThroughHole: true,
      pinLength: 10.4,
      localMinY: -9.8,
      localMinBodyY: 1.5,
      packageHeight: 9.0,
    };
  }

  // 8. Ceramic Disc Capacitor
  if (t.includes('CERAMIC') || t.includes('CAPACITOR_CERAMIC')) {
    return {
      isThroughHole: true,
      pinLength: 7.0,
      localMinY: -5.3,
      localMinBodyY: 2.0,
      packageHeight: 5.0,
    };
  }

  // 8b. THT Taxonomy Hardware Parts (using HardwarePinPost leadBottomY = -5.6)
  if (meta?.templateId) {
    const resolvedModel = resolve3DModelType(type, meta.footprint, {
      ...(meta.parameters || {}),
      ...(meta.templateId ? { templateId: meta.templateId } : {}),
      ...(meta.mountingType ? { mountingType: meta.mountingType } : {}),
      ...(meta.packageType ? { packageType: meta.packageType } : {}),
    });
    if (
      resolvedModel === 'RESISTOR' ||
      resolvedModel === 'DIODE' ||
      resolvedModel === 'CAPACITOR_CERAMIC' ||
      resolvedModel === 'CAPACITOR_ELECTROLYTIC' ||
      resolvedModel === 'INDUCTOR' ||
      resolvedModel === 'LED' ||
      resolvedModel === 'LED_RGB' ||
      resolvedModel === 'TRANSISTOR_TO92' ||
      resolvedModel === 'TRANSISTOR_TO220' ||
      resolvedModel === 'POTENTIOMETER' ||
      resolvedModel === 'DIP_PACKAGE'
    ) {
      // Uses the dedicated component elevation specs matched below
    } else {
      return {
        isThroughHole: true,
        pinLength: 5.6,
        localMinY: -5.6,
        localMinBodyY: 0.4,
        packageHeight: 8.0,
      };
    }
  }

  // 9. Axial & Radial 2-Pin Passives (Resistor, LED, Capacitor, Diode, Inductor, Buzzer, LDR)
  return {
    isThroughHole: true,
    pinLength: 11.0,
    localMinY: -8.0,
    localMinBodyY: 2.0,
    packageHeight: t.includes('BUZZER') ? 10.0 : t.includes('LED') ? 9.0 : 5.0,
  };
}

export function getComponentPinOffsets(
  type: string,
  metaOrComp?: Component3DMeta | Component3D
): Array<{ x: number; z: number }> {
  const t = (type || '').toUpperCase();
  const meta = resolveComp3DMeta(type, metaOrComp);
  const effectiveType = String(meta?.parameters?.originalType || type);
  const metaT = effectiveType.toUpperCase();
  const isSignatureLegacyBoardOrModule =
    !meta?.templateId &&
    (metaT.includes('ARDUINO') ||
    metaT.includes('ESP32') ||
    metaT.includes('ESP8266') ||
    metaT.includes('NODEMCU') ||
    metaT.includes('STM32') ||
    metaT.includes('BLUEPILL') ||
    metaT.includes('PICO') ||
    metaT.includes('RASPBERRY') ||
    (metaT.includes('OLED') && (!metaOrComp || !meta?.pins || meta.pins.length === 0)) ||
    metaT.includes('DHT') ||
    (metaT.includes('MPU6050') && (!metaOrComp || !meta?.pins || meta.pins.length === 0 || meta.pins.length === 8)) ||
    metaT.includes('BLUETOOTH') ||
    metaT.includes('HC05') ||
    metaT === 'SERVO_SG90' ||
    metaT === 'ACTUATOR_SERVO_SG90' ||
    metaT === 'LCD_1602' ||
    metaT === 'DISPLAY_LCD1602');
  if (meta && !isSignatureLegacyBoardOrModule && (meta.templateId || (meta.pins && meta.pins.length > 0))) {
    const dynPins = getDynamicTaxonomyPins3D(effectiveType, meta);
    if (dynPins && dynPins.length > 0) {
      return dynPins.map((p) => ({ x: p.x, z: p.z }));
    }
  }
  if (
    t === 'RESISTOR' ||
    t.startsWith('RESISTOR_') ||
    t === 'FUSIBLE_RESISTOR' ||
    t === 'DIODE' ||
    t === 'DIODE_1N4007' ||
    t.startsWith('DIODE_') ||
    t === 'DIAC' ||
    t === 'SIDAC' ||
    t === 'SHOCKLEY_DIODE' ||
    t === 'INDUCTOR' ||
    t.includes('INDUCTOR') ||
    t.includes('CHOKE') ||
    t.includes('FERRITE_BEAD')
  ) {
    return [{ x: -5.08, z: 0 }, { x: 5.08, z: 0 }];
  }
  if (
    t === 'LED' ||
    t === 'IR_EMITTER' ||
    t === 'LASER_DIODE' ||
    t === 'SENSOR_LDR' ||
    t === 'CAPACITOR' ||
    t === 'CAPACITOR_ELECTROLYTIC' ||
    t === 'CAPACITOR_CERAMIC' ||
    t.startsWith('CAPACITOR_') ||
    t === 'CRYSTAL_RESONATOR' ||
    t.includes('CRYSTAL')
  ) {
    return [{ x: -2.54, z: 0 }, { x: 2.54, z: 0 }];
  }
  if (
    t === 'BUZZER' ||
    t === 'BUZZER_ACTIVE' ||
    t === 'ACTUATOR_BUZZER_ACTIVE' ||
    t.startsWith('BUZZER') ||
    t.startsWith('SPEAKER')
  ) {
    return [{ x: -2.54, z: 0 }, { x: 2.54, z: 0 }];
  }
  if (t === 'SLIDE_SWITCH' || t === 'SWITCH_SLIDE_SPDT' || t.startsWith('SWITCH_SLIDE') || t === 'SWITCH_SPDT') {
    return [{ x: -2.54, z: 0 }, { x: 0, z: 0 }, { x: 2.54, z: 0 }];
  }
  if (t === 'POTENTIOMETER' || t === 'POTENTIOMETER_ROTARY' || t.includes('POTENTIOMETER')) {
    return [{ x: -2.54, z: 0 }, { x: 0, z: 2.54 }, { x: 2.54, z: 0 }];
  }
  if (
    t.includes('TRANSISTOR') ||
    t.includes('BJT') ||
    t.includes('MOSFET') ||
    t.includes('JFET') ||
    t.includes('IGBT') ||
    t === 'UJT' ||
    t === 'PUT' ||
    t === 'PHOTOTRANSISTOR' ||
    t === 'SCR' ||
    t === 'QUADRAC' ||
    t === 'GTO' ||
    t === 'IGCT' ||
    t === 'ETO' ||
    t === 'MCT' ||
    t === 'SITH' ||
    t === 'LASCR' ||
    t === 'SCS' ||
    t === 'SBS' ||
    t === 'AC_SWITCH' ||
    t.includes('TRIAC') ||
    t.includes('THYRISTOR') ||
    t.includes('TO92') ||
    t.includes('TO220') ||
    t.includes('REGULATOR')
  ) {
    return [{ x: -2.54, z: 0 }, { x: 0, z: 0 }, { x: 2.54, z: 0 }];
  }
  if (
    t === 'PUSHBUTTON' ||
    t === 'PUSHBUTTON_TACTILE' ||
    t.startsWith('PUSHBUTTON') ||
    t === 'SWITCH_TACTILE' ||
    t === 'SWITCH_PUSHBUTTON' ||
    t === 'SWITCH_SPST'
  ) {
    return [
      { x: -2.54, z: -2.54 },
      { x: 2.54, z: -2.54 },
      { x: -2.54, z: 2.54 },
      { x: 2.54, z: 2.54 },
    ];
  }
  if (t === 'LED_RGB' || t === 'ACTUATOR_RGB_LED') {
    return [
      { x: -3.81, z: 0 },
      { x: -1.27, z: 0 },
      { x: 1.27, z: 0 },
      { x: 3.81, z: 0 },
    ];
  }
  if (t === 'HC_SR04' || t === 'SENSOR_ULTRASONIC') {
    return [
      { x: -3.81, z: 0 },
      { x: -1.27, z: 0 },
      { x: 1.27, z: 0 },
      { x: 3.81, z: 0 },
    ];
  }
  if (
    t.includes('BLUETOOTH') ||
    t === 'HC05' ||
    t === 'HC06' ||
    t === 'MODULE_BLUETOOTH_HC05' ||
    t === 'RF_BLUETOOTH'
  ) {
    return [
      { x: -6.35, z: 0 },
      { x: -3.81, z: 0 },
      { x: -1.27, z: 0 },
      { x: 1.27, z: 0 },
      { x: 3.81, z: 0 },
      { x: 6.35, z: 0 },
    ];
  }
  if (t.includes('OLED') || metaT.includes('OLED')) {
    return resolveOledPinDescriptors3D({
      type: metaT || t,
      footprint: meta?.footprint || metaOrComp?.footprint,
      templateId: meta?.templateId || metaOrComp?.templateId,
      pins: meta?.pins || (metaOrComp as { pins?: Array<{ id: string; name?: string }> } | undefined)?.pins,
      parameters: meta?.parameters || metaOrComp?.parameters,
    }).map((p) => ({ x: p.x, z: p.z }));
  }
  if (t.includes('DHT11') || t.includes('DHT22') || metaT.includes('DHT11') || metaT.includes('DHT22')) {
    return [
      { x: -3.81, z: 0 },
      { x: -1.27, z: 0 },
      { x: 1.27, z: 0 },
      { x: 3.81, z: 0 },
    ];
  }
  if (t.includes('PIR') || t.includes('RELAY')) {
    return [
      { x: -2.54, z: 0 },
      { x: 0, z: 0 },
      { x: 2.54, z: 0 },
    ];
  }
  if (
    t.includes('LORA') ||
    metaT.includes('LORA') ||
    t.includes('MODULE_LORA') ||
    (t === 'SENSOR_TRANSDUCER' &&
      (metaT.includes('SX127') ||
        String(metaOrComp?.value || '').toUpperCase().includes('LORA') ||
        String(metaOrComp?.label || '').toUpperCase().includes('LORA')))
  ) {
    return [
      { x: 3.81, z: -6.35 },
      { x: 1.27, z: -6.35 },
      { x: -1.27, z: -6.35 },
      { x: -3.81, z: -6.35 },
      { x: -3.81, z: 6.35 },
      { x: -1.27, z: 6.35 },
      { x: 1.27, z: 6.35 },
      { x: 3.81, z: 6.35 },
    ];
  }
  if (t.includes('MPU6050') || t.includes('GY521') || metaT.includes('MPU6050') || metaT.includes('GY521')) {
    return [
      { x: -8.89, z: 0 },
      { x: -6.35, z: 0 },
      { x: -3.81, z: 0 },
      { x: -1.27, z: 0 },
      { x: 1.27, z: 0 },
      { x: 3.81, z: 0 },
      { x: 6.35, z: 0 },
      { x: 8.89, z: 0 },
    ];
  }
  if (
    t === 'TIMER_555' ||
    t === 'DIP_IC' ||
    t === 'DIP_PACKAGE' ||
    t === 'ANALOG_SWITCH_IC' ||
    t === 'VOLTAGE_REF_IC' ||
    t === 'TIMER_IC' ||
    t === 'CLOCK_IC' ||
    t === 'SUPERVISOR_IC' ||
    t === 'ADC_IC' ||
    t === 'DAC_IC' ||
    t === 'CODEC_IC' ||
    t === 'DC_DC_IC' ||
    t === 'PMIC_IC' ||
    t === 'DRIVER_IC' ||
    t === 'DISPLAY_DRIVER_IC' ||
    t === 'INTERFACE_IC' ||
    t === 'ISOLATOR_IC' ||
    t === 'RF_IC' ||
    t === 'AUDIO_IC' ||
    t === 'VIDEO_IC' ||
    t === 'SENSOR_IC' ||
    t === 'AUTOMATION_IC' ||
    t === 'SECURITY_IC' ||
    t.includes('OPAMP') ||
    t.includes('COMPARATOR')
  ) {
    return [
      { x: 3.81, z: -3.81 },
      { x: 1.27, z: -3.81 },
      { x: -1.27, z: -3.81 },
      { x: -3.81, z: -3.81 },
      { x: -3.81, z: 3.81 },
      { x: -1.27, z: 3.81 },
      { x: 1.27, z: 3.81 },
      { x: 3.81, z: 3.81 },
    ];
  }
  if (t.includes('595') || t.includes('4017') || t.includes('2003') || t.includes('293') || t.includes('DIP_16') || t.includes('DIP16')) {
    return [
      { x: 8.89, z: -3.81 },
      { x: 6.35, z: -3.81 },
      { x: 3.81, z: -3.81 },
      { x: 1.27, z: -3.81 },
      { x: -1.27, z: -3.81 },
      { x: -3.81, z: -3.81 },
      { x: -6.35, z: -3.81 },
      { x: -8.89, z: -3.81 },
      { x: -8.89, z: 3.81 },
      { x: -6.35, z: 3.81 },
      { x: -3.81, z: 3.81 },
      { x: -1.27, z: 3.81 },
      { x: 1.27, z: 3.81 },
      { x: 3.81, z: 3.81 },
      { x: 6.35, z: 3.81 },
      { x: 8.89, z: 3.81 },
    ];
  }
  if (t === 'IC_74HC14' || t === 'LOGIC_IC' || t.includes('74HC') || t.includes('DIP_14') || t.includes('DIP14') || t.includes('LM324')) {
    return [
      { x: 7.62, z: -3.81 },
      { x: 5.08, z: -3.81 },
      { x: 2.54, z: -3.81 },
      { x: 0, z: -3.81 },
      { x: -2.54, z: -3.81 },
      { x: -5.08, z: -3.81 },
      { x: -7.62, z: -3.81 },
      { x: -7.62, z: 3.81 },
      { x: -5.08, z: 3.81 },
      { x: -2.54, z: 3.81 },
      { x: 0, z: 3.81 },
      { x: 2.54, z: 3.81 },
      { x: 5.08, z: 3.81 },
      { x: 7.62, z: 3.81 },
    ];
  }
  if (t.includes('ATMEGA328P') || t.includes('DIP_28') || t.includes('DIP28') || t === 'MEMORY_IC' || t === 'ASIC_IC' || t === 'MCU_8BIT' || t === 'MCU_16BIT') {
    const metaHint = `${t} ${(metaOrComp as { footprint?: string } | undefined)?.footprint || ''} ${(metaOrComp as { templateId?: string } | undefined)?.templateId || ''} ${(metaOrComp as { value?: string; defaultValue?: string } | undefined)?.value || ''} ${(metaOrComp as { label?: string } | undefined)?.label || ''}`.toUpperCase();
    const metaPins = (metaOrComp as { pins?: unknown[] } | undefined)?.pins;
    const dipMatch = metaHint.match(/DIP[-_]?(\d+)/);
    const isDip40 =
      metaHint.includes('DIP_40') ||
      metaHint.includes('DIP-40') ||
      metaHint.includes('DIP40') ||
      metaHint.includes('AT89S52') ||
      metaHint.includes('89S52') ||
      metaHint.includes('AT89C51') ||
      metaHint.includes('8051') ||
      metaPins?.length === 40 ||
      dipMatch?.[1] === '40';
    const isDip20 = metaPins?.length === 20 || dipMatch?.[1] === '20';
    const isDip24 = metaPins?.length === 24 || dipMatch?.[1] === '24';
    const pinTotal = isDip40 ? 40 : isDip24 ? 24 : isDip20 ? 20 : metaPins?.length && metaPins.length >= 4 && metaPins.length % 2 === 0 ? metaPins.length : 28;
    const half = Math.floor(pinTotal / 2);
    const rz = isDip40 || metaHint.includes('15.24') || metaHint.includes('600') ? 7.62 : 3.81;
    const pins: Array<{ x: number; z: number }> = [];
    const startX = -((half - 1) * 2.54) / 2;
    for (let i = 0; i < half; i++) {
      pins.push({ x: -startX - i * 2.54, z: -rz });
    }
    for (let i = 0; i < half; i++) {
      pins.push({ x: startX + i * 2.54, z: rz });
    }
    return pins;
  }
  if (t === 'ARDUINO_NANO') {
    const pins: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 15; i++) {
      pins.push({ x: -17.78 + i * 2.54, z: -7.62 });
      pins.push({ x: 17.78 - i * 2.54, z: 7.62 });
    }
    return pins;
  }
  if (t === 'ESP32_DEVKIT' || t === 'ESP32_S3' || t === 'ESP32_C3' || t === 'ESP8266_NODEMCU' || t.includes('NODEMCU')) {
    const pins: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 15; i++) {
      pins.push({ x: -17.78 + i * 2.54, z: -11.43 });
      pins.push({ x: 17.78 - i * 2.54, z: 11.43 });
    }
    return pins;
  }
  if (t === 'STM32_BLUEPILL' || t === 'STM32F103' || t.includes('BLUEPILL')) {
    const pins: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 20; i++) {
      pins.push({ x: -24.13 + i * 2.54, z: -7.62 });
      pins.push({ x: 24.13 - i * 2.54, z: 7.62 });
    }
    return pins;
  }
  if (t === 'RASPBERRY_PI_PICO' || t === 'RASPBERRY_PI_PICO2') {
    const pins: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 20; i++) {
      pins.push({ x: -8.89, z: -24.13 + i * 2.54 });
      pins.push({ x: 8.89, z: -24.13 + i * 2.54 });
    }
    return pins;
  }
  return [];
}

export const BREADBOARD_SPACING_Z = 60.0;

export function areAllPinsInBreadboardHoles(
  type: string,
  targetX: number,
  targetZ: number,
  rotationYRad: number = 0,
  breadboardCount: number = 1,
  metaOrComp?: Component3DMeta | Component3D
): boolean {
  const pinOffsets = getComponentPinOffsets(type, metaOrComp);
  if (!pinOffsets || pinOffsets.length === 0) return false;

  const cos = Math.cos(rotationYRad);
  const sin = Math.sin(rotationYRad);

  for (const p of pinOffsets) {
    const rx = p.x * cos + p.z * sin;
    const rz = -p.x * sin + p.z * cos;
    const wx = targetX + rx;
    const wz = targetZ + rz;

    const hole = findNearestHole830(wx, wz, 2.0, breadboardCount);
    if (!hole) {
      return false;
    }
  }

  return true;
}

/**
 * Calculates exact zero-sinking elevation Y for any component based on its location:
 * - On Workbench (table surface): minY === WORKBENCH_TOP_Y (lowest pin tip rests on table sheet; never sinks).
 * - On Breadboard (Holes): lower 35-42% of pins inserted into holes; body sits cleanly ABOVE BREADBOARD_TOP_Y.
 * - On Breadboard (Solid Plastic/Margin/Ravine): clamped flush to BREADBOARD_TOP_Y; never sinks into plastic!
 */
export function computeComponentGroundElevation(
  type: string,
  targetX: number,
  targetZ: number,
  hasBreadboard: boolean,
  rotationYRad: number = 0,
  breadboardCount: number = 1,
  metaOrComp?: Component3DMeta | Component3D
): number {
  const spec = getComponentElevationSpec(type, metaOrComp);
  const lowestLocalY = Math.min(spec.localMinY, spec.localMinBodyY);

  const isOverBoard = hasBreadboard && (
    !spec.isThroughHole
      ? doesFootprintOverlapBreadboard(type, targetX, targetZ, breadboardCount)
      : Array.from({ length: breadboardCount }).some((_, b) => {
          const bZ = -b * BREADBOARD_SPACING_Z;
          return (
            Math.abs(targetX) <= (BB830_WIDTH / 2) &&
            Math.abs(targetZ - bZ) <= (BB830_DEPTH / 2)
          );
        })
  );

  if (!spec.isThroughHole || !hasBreadboard) {
    const surfaceTopY = isOverBoard ? BREADBOARD_TOP_Y : WORKBENCH_TOP_Y;
    const benchY = surfaceTopY - lowestLocalY;
    return Math.round(benchY * 100) / 100;
  }

  const allPinsInHoles = areAllPinsInBreadboardHoles(type, targetX, targetZ, rotationYRad, breadboardCount, metaOrComp);

  if (allPinsInHoles) {
    // DIP ICs & 2.54mm flush header modules sit on lead shoulders (~0.35mm above breadboard top) with >=3.6mm pin insertion.
    const isStandardPinSeat =
      (spec.pinLength === 5.6 || (spec.pinLength === 6.0 && spec.localMinBodyY >= 0 && spec.localMinBodyY <= 0.5)) &&
      spec.localMinY === -5.6 &&
      spec.localMinBodyY <= 0.5;
    const insertionDepth = isStandardPinSeat
      ? Math.max(BREADBOARD_INSERTION_DEPTH, Math.abs(spec.localMinY) - 0.35)
      : Math.min(BREADBOARD_INSERTION_DEPTH, spec.pinLength * 0.42);
    // Strict Anti-Sink Rule: component PCB/housing bottom (elevatedY + spec.localMinBodyY) must NEVER sink below BREADBOARD_TOP_Y + 0.35mm
    const minBodyAllowedElevatedY = BREADBOARD_TOP_Y + 0.35 - spec.localMinBodyY;
    const standardElevatedY = BREADBOARD_TOP_Y - insertionDepth - spec.localMinY;
    const elevatedY = Math.max(minBodyAllowedElevatedY, standardElevatedY);
    return Math.round(elevatedY * 100) / 100;
  }

  // Off-hole placement: clamp lowest mesh point strictly flush at surface top (BREADBOARD_TOP_Y if over board, else WORKBENCH_TOP_Y)
  const surfaceTopY = isOverBoard ? BREADBOARD_TOP_Y : WORKBENCH_TOP_Y;
  const clampedY = surfaceTopY - lowestLocalY;
  return Math.round(clampedY * 100) / 100;
}

export const PITCH_X = 2.54;
export const PITCH_Z = 2.54;

export const START_X = -((63 - 1) * PITCH_X) / 2; // -78.74 mm
export const ROW_Z_MAP: Record<string, number> = {
  // Upper terminal rows A..E (above trough)
  A: -13.97,
  B: -11.43,
  C: -8.89,
  D: -6.35,
  E: -3.81,
  // Lower terminal rows F..J (below trough)
  F: 3.81,
  G: 6.35,
  H: 8.89,
  I: 11.43,
  J: 13.97,
};

export const RAIL_Z_MAP = {
  top_pos: -22.0,
  top_neg: -18.5,
  bottom_pos: 18.5,
  bottom_neg: 22.0,
};

// Generate full 830 holes list
export function generate830BreadboardHoles(): BreadboardHole3D[] {
  const holes: BreadboardHole3D[] = [];

  // 1. Terminal Rows A..E and F..J for 63 Columns (630 holes)
  for (let col = 1; col <= 63; col++) {
    const x = START_X + (col - 1) * PITCH_X;

    // Rows A..E (Top terminal strip)
    ['A', 'B', 'C', 'D', 'E'].forEach((row) => {
      const z = ROW_Z_MAP[row];
      holes.push({
        id: `bb_col_${col}_${row}`,
        name: `Col ${col}, Row ${row}`,
        x,
        y: BB830_HEIGHT,
        z,
        section: 'terminal_top',
        tieGroup: `bb_tie_col_${col}_top`,
        column: col,
        row,
      });
    });

    // Rows F..J (Bottom terminal strip)
    ['F', 'G', 'H', 'I', 'J'].forEach((row) => {
      const z = ROW_Z_MAP[row];
      holes.push({
        id: `bb_col_${col}_${row}`,
        name: `Col ${col}, Row ${row}`,
        x,
        y: BB830_HEIGHT,
        z,
        section: 'terminal_bottom',
        tieGroup: `bb_tie_col_${col}_bottom`,
        column: col,
        row,
      });
    });
  }

  // 2. Power Rails (50 holes each rail: 5 groups of 5 holes with 1-pitch gaps)
  // Top Rails
  for (let i = 0; i < 50; i++) {
    // 5 blocks of 5 pairs, standard MB-102 spacing
    const block = Math.floor(i / 10);
    const inBlock = i % 10;
    const x = START_X + (block * 12 + inBlock) * PITCH_X;

    holes.push({
      id: `bb_rail_top_pos_${i + 1}`,
      name: `Top Rail [+] Hole ${i + 1}`,
      x,
      y: BB830_HEIGHT,
      z: RAIL_Z_MAP.top_pos,
      section: 'rail_top_pos',
      tieGroup: 'bb_tie_rail_top_pos',
    });

    holes.push({
      id: `bb_rail_top_neg_${i + 1}`,
      name: `Top Rail [-] Hole ${i + 1}`,
      x,
      y: BB830_HEIGHT,
      z: RAIL_Z_MAP.top_neg,
      section: 'rail_top_neg',
      tieGroup: 'bb_tie_rail_top_neg',
    });

    // Bottom Rails
    holes.push({
      id: `bb_rail_bottom_pos_${i + 1}`,
      name: `Bottom Rail [+] Hole ${i + 1}`,
      x,
      y: BB830_HEIGHT,
      z: RAIL_Z_MAP.bottom_pos,
      section: 'rail_bottom_pos',
      tieGroup: 'bb_tie_rail_bottom_pos',
    });

    holes.push({
      id: `bb_rail_bottom_neg_${i + 1}`,
      name: `Bottom Rail [-] Hole ${i + 1}`,
      x,
      y: BB830_HEIGHT,
      z: RAIL_Z_MAP.bottom_neg,
      section: 'rail_bottom_neg',
      tieGroup: 'bb_tie_rail_bottom_neg',
    });
  }

  return holes;
}

export const ALL_830_HOLES = generate830BreadboardHoles();

/**
 * Finds the nearest local power/ground rail hole directly in or closest to a specific breadboard column.
 * Guarantees zero wire stacking: never selects an already occupied rail hole.
 */
export function findNearestRailHoleForColumn(
  col: number,
  railType: 'rail_top_pos' | 'rail_top_neg' | 'rail_bottom_pos' | 'rail_bottom_neg',
  occupiedHoleIds?: Set<string>
): string {
  const targetX = START_X + (Math.max(1, Math.min(63, col)) - 1) * PITCH_X;
  const candidateHoles = ALL_830_HOLES.filter(
    (h) => h.section === railType && (!occupiedHoleIds || !occupiedHoleIds.has(h.id))
  );

  if (candidateHoles.length === 0) {
    // Fallback if all holes in this rail section are currently occupied
    return ALL_830_HOLES.find((h) => h.section === railType)?.id || `bb_${railType}_1`;
  }

  let bestHole = candidateHoles[0].id;
  let minDx = Infinity;

  for (const h of candidateHoles) {
    const dx = Math.abs(h.x - targetX);
    if (dx < minDx) {
      minDx = dx;
      bestHole = h.id;
    }
  }

  return bestHole;
}

/**
 * Finds the nearest unoccupied hole in the same tieGroup, or in the same rail section.
 * Prevents multiple jumper wires from stacking into the same hole.
 */
export function findNearestUnoccupiedHole(
  holeId: string,
  occupiedHoleIds: Set<string>
): string {
  const idPrefix = holeId.startsWith('bb3_') ? 'bb3_' : holeId.startsWith('bb2_') ? 'bb2_' : '';
  const baseHoleId = idPrefix ? 'bb_' + holeId.slice(4) : holeId;
  const toPrefixedId = (id: string) => (idPrefix ? idPrefix + id.slice(3) : id);

  const targetHole = HOLE_BY_ID.get(baseHoleId);
  if (!targetHole) return holeId;
  if (!occupiedHoleIds.has(holeId)) return holeId;

  // 1. Try other holes in the exact same tieGroup (e.g. adjacent holes in same column or tie segment)
  const tieGroupHoles = HOLES_BY_TIE_GROUP.get(targetHole.tieGroup) || [];
  const freeInTieGroup = tieGroupHoles.filter((h) => !occupiedHoleIds.has(toPrefixedId(h.id)));
  if (freeInTieGroup.length > 0) {
    let best = freeInTieGroup[0];
    let minD = Math.hypot(best.x - targetHole.x, best.z - targetHole.z);
    for (const h of freeInTieGroup) {
      const d = Math.hypot(h.x - targetHole.x, h.z - targetHole.z);
      if (d < minD) {
        minD = d;
        best = h;
      }
    }
    return toPrefixedId(best.id);
  }

  // 2. If it's a rail and tieGroup is full, check the entire rail section
  if (targetHole.section.startsWith('rail_')) {
    const railHoles = ALL_830_HOLES.filter(
      (h) => h.section === targetHole.section && !occupiedHoleIds.has(toPrefixedId(h.id))
    );
    if (railHoles.length > 0) {
      let best = railHoles[0];
      let minD = Math.abs(best.x - targetHole.x);
      for (const h of railHoles) {
        const d = Math.abs(h.x - targetHole.x);
        if (d < minD) {
          minD = d;
          best = h;
        }
      }
      return toPrefixedId(best.id);
    }
  }

  return holeId;
}

// Fast O(1) Map for lookup
export const HOLE_BY_ID = new Map<string, BreadboardHole3D>(
  ALL_830_HOLES.map((h) => [h.id, h])
);

// Map of holes grouped by strict internal spring-clip tieGroup
export const HOLES_BY_TIE_GROUP = new Map<string, BreadboardHole3D[]>();
ALL_830_HOLES.forEach((h) => {
  const existing = HOLES_BY_TIE_GROUP.get(h.tieGroup);
  if (existing) {
    existing.push(h);
  } else {
    HOLES_BY_TIE_GROUP.set(h.tieGroup, [h]);
  }
});

/**
 * Fast spatial snap lookup for breadboard holes within snap radius
 */
export function findNearestHole830(
  wx: number,
  wz: number,
  maxDistSq = 9.0, // 3.0mm radius squared
  breadboardCount = 1
): BreadboardHole3D | null {
  let nearest: BreadboardHole3D | null = null;
  let minDistSq = maxDistSq;

  for (let b = 0; b < breadboardCount; b++) {
    const boardZ = -b * BREADBOARD_SPACING_Z;
    if (
      wx < -BB830_WIDTH / 2 - 3 ||
      wx > BB830_WIDTH / 2 + 3 ||
      wz < boardZ - BB830_DEPTH / 2 - 3 ||
      wz > boardZ + BB830_DEPTH / 2 + 3
    ) {
      continue;
    }

    // Narrow down candidate column
    const approxCol = Math.round((wx - START_X) / PITCH_X) + 1;
    const minCol = Math.max(1, approxCol - 2);
    const maxCol = Math.min(63, approxCol + 2);

    for (let c = minCol; c <= maxCol; c++) {
      const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
      for (const r of rows) {
        const baseH = HOLE_BY_ID.get(`bb_col_${c}_${r}`);
        if (baseH) {
          const actualZ = baseH.z + boardZ;
          const dx = baseH.x - wx;
          const dz = actualZ - wz;
          const dSq = dx * dx + dz * dz;
          if (dSq < minDistSq) {
            minDistSq = dSq;
            nearest = b === 0 ? baseH : {
              ...baseH,
              id: `bb${b + 1}_col_${c}_${r}`,
              name: `Board ${b + 1} Col ${c}, Row ${r}`,
              z: actualZ,
              tieGroup: `bb${b + 1}_tie_col_${c}_${r <= 'E' ? 'top' : 'bottom'}`,
            };
          }
        }
      }
    }

    // Check rails on this board
    for (let i = 0; i < 50; i++) {
      const rails = [
        `bb_rail_top_pos_${i + 1}`,
        `bb_rail_top_neg_${i + 1}`,
        `bb_rail_bottom_pos_${i + 1}`,
        `bb_rail_bottom_neg_${i + 1}`,
      ];
      for (const rId of rails) {
        const baseH = HOLE_BY_ID.get(rId);
        if (baseH) {
          const actualZ = baseH.z + boardZ;
          const dx = baseH.x - wx;
          const dz = actualZ - wz;
          const dSq = dx * dx + dz * dz;
          if (dSq < minDistSq) {
            minDistSq = dSq;
            nearest = b === 0 ? baseH : {
              ...baseH,
              id: `bb${b + 1}_` + rId.replace(/^bb_/, ''),
              z: actualZ,
              tieGroup: `bb${b + 1}_` + baseH.tieGroup.replace(/^bb_/, ''),
            };
          }
        }
      }
    }
  }

  return nearest;
}

/**
 * Finds an unoccupied adjacent hole in the exact same 5-hole vertical terminal strip (tieGroup)
 * Strict Rule: 1 hole = 1 pin! Never insert multiple pins/wires into the same hole.
 */
export function findFreeAdjacentHoleInTieGroup(
  tieGroup: string,
  occupiedHoleIds: Set<string>
): BreadboardHole3D | null {
  const holes = HOLES_BY_TIE_GROUP.get(tieGroup);
  if (!holes || holes.length === 0) return null;
  // Return the first hole that is not currently occupied
  for (const h of holes) {
    if (!occupiedHoleIds.has(h.id)) {
      return h;
    }
  }
  return null;
}

/**
 * Find nearest unoccupied hole on breadboard to avoid collisions
 */
export function findNearestFreeHole830(
  wx: number,
  wz: number,
  occupiedHoleIds: Set<string>,
  maxDistSq = 25.0
): BreadboardHole3D | null {
  const nearest = findNearestHole830(wx, wz, maxDistSq);
  if (nearest && !occupiedHoleIds.has(nearest.id)) {
    return nearest;
  }
  // If nearest is occupied, find free adjacent hole in same tieGroup
  if (nearest) {
    const freeInGroup = findFreeAdjacentHoleInTieGroup(nearest.tieGroup, occupiedHoleIds);
    if (freeInGroup) return freeInGroup;
  }
  return null;
}

export interface OccupantRecord {
  type: 'component_pin' | 'wire_end';
  ownerId: string;
  pinId?: string;
  label?: string;
}

/**
 * Deterministic 830-Point Breadboard Occupancy Map
 * Enforces the strict Zero-Shared-Holes & One-Wire-Per-Hole Rule:
 * Phase 1 reserves exact hole coordinates for all component pins.
 * Phase 2 routes wires exclusively to unoccupied holes in the corresponding tie group or power rail.
 */
export class BreadboardOccupancyMap {
  private occupancy = new Map<string, OccupantRecord>();

  public get(holeId: string): OccupantRecord | undefined {
    return this.occupancy.get(holeId);
  }

  public isOccupied(holeId: string): boolean {
    return this.occupancy.has(holeId);
  }

  public occupy(holeId: string, record: OccupantRecord): boolean {
    if (this.occupancy.has(holeId)) return false;
    this.occupancy.set(holeId, record);
    return true;
  }

  public forceOccupy(holeId: string, record: OccupantRecord): void {
    this.occupancy.set(holeId, record);
  }

  public release(holeId: string): boolean {
    return this.occupancy.delete(holeId);
  }

  public releaseOwner(ownerId: string): void {
    for (const [id, rec] of this.occupancy.entries()) {
      if (rec.ownerId === ownerId) {
        this.occupancy.delete(id);
      }
    }
  }

  public getOccupiedIds(): Set<string> {
    return new Set(this.occupancy.keys());
  }

  public clear(): void {
    this.occupancy.clear();
  }

  /**
   * Find an unoccupied hole in the given tie group (e.g. bb_tie_col_31_top, or bb2_tie_col_31_top).
   * Preference is given to holes adjacent to the component lead to keep jumper lengths clean.
   */
  public findFreeHoleInTieGroup(tieGroup: string, preferInnerRow: boolean = false): BreadboardHole3D | null {
    const isBoard2 = tieGroup.startsWith('bb2_');
    const isBoard3 = tieGroup.startsWith('bb3_');
    const baseGroup = (isBoard2 || isBoard3) ? 'bb_' + tieGroup.slice(4) : tieGroup;
    const offsetZ = isBoard3 ? -120.0 : isBoard2 ? -60.0 : 0.0;
    const idPrefix = isBoard3 ? 'bb3_' : isBoard2 ? 'bb2_' : '';

    const holes = HOLES_BY_TIE_GROUP.get(baseGroup);
    if (!holes || holes.length === 0) return null;
    // Prefer outermost rail-edge holes by default (Row A on top, Row J on bottom), or inner ravine-facing rows
    // when a front-header -Z display module (e.g. OLED) sits on top strip (Row E..A clear in front of display PCB)
    const isBottom = baseGroup.endsWith('_bottom');
    const useReversed = preferInnerRow ? !isBottom : isBottom;
    const orderedHoles = useReversed ? [...holes].reverse() : holes;
    for (const h of orderedHoles) {
      const fullId = (isBoard2 || isBoard3) ? idPrefix + h.id.slice(3) : h.id;
      if (!this.occupancy.has(fullId)) {
        return (isBoard2 || isBoard3)
          ? { ...h, id: fullId, z: h.z + offsetZ, tieGroup }
          : h;
      }
    }
    return null;
  }

  /**
   * Find an unoccupied hole in the given power/ground rail section closest to the specified column.
   * Supports multi-breadboard search via boardPrefix ('bb_', 'bb2_', 'bb3_').
   */
  public findFreeRailHole(
    col: number,
    railType: 'rail_top_pos' | 'rail_top_neg' | 'rail_bottom_pos' | 'rail_bottom_neg',
    boardPrefix: string = 'bb_'
  ): BreadboardHole3D | null {
    const targetX = START_X + (Math.max(1, Math.min(63, col)) - 1) * PITCH_X;
    const isBoard2 = boardPrefix === 'bb2_';
    const isBoard3 = boardPrefix === 'bb3_';
    const offsetZ = isBoard3 ? -120.0 : isBoard2 ? -60.0 : 0.0;
    const idPrefix = isBoard3 ? 'bb3_' : isBoard2 ? 'bb2_' : 'bb_';

    const candidates = ALL_830_HOLES.filter(
      (h) => h.section === railType && !this.occupancy.has(idPrefix + h.id.slice(3))
    );
    if (candidates.length === 0) return null;
    let best = candidates[0];
    let minDx = Math.abs(best.x - targetX);
    for (const h of candidates) {
      const dx = Math.abs(h.x - targetX);
      if (dx < minDx) {
        minDx = dx;
        best = h;
      }
    }
    return (isBoard2 || isBoard3)
      ? { ...best, id: idPrefix + best.id.slice(3), z: best.z + offsetZ }
      : best;
  }
}

export function getTieGroupForHole(holeId: string): string | undefined {
  if (holeId.startsWith('bb2_')) {
    const baseId = 'bb_' + holeId.slice(4);
    const baseGroup = HOLE_BY_ID.get(baseId)?.tieGroup;
    return baseGroup ? 'bb2_' + baseGroup.slice(3) : undefined;
  }
  if (holeId.startsWith('bb3_')) {
    const baseId = 'bb_' + holeId.slice(4);
    const baseGroup = HOLE_BY_ID.get(baseId)?.tieGroup;
    return baseGroup ? 'bb3_' + baseGroup.slice(3) : undefined;
  }
  return HOLE_BY_ID.get(holeId)?.tieGroup;
}

export function getAllHolesInTieGroup(tieGroup: string): BreadboardHole3D[] {
  if (tieGroup.startsWith('bb2_')) {
    const baseGroup = 'bb_' + tieGroup.slice(4);
    const baseHoles = HOLES_BY_TIE_GROUP.get(baseGroup) || [];
    return baseHoles.map((h) => ({
      ...h,
      id: 'bb2_' + h.id.slice(3),
      z: h.z - 60.0,
      tieGroup,
    }));
  }
  if (tieGroup.startsWith('bb3_')) {
    const baseGroup = 'bb_' + tieGroup.slice(4);
    const baseHoles = HOLES_BY_TIE_GROUP.get(baseGroup) || [];
    return baseHoles.map((h) => ({
      ...h,
      id: 'bb3_' + h.id.slice(3),
      z: h.z - 120.0,
      tieGroup,
    }));
  }
  return HOLES_BY_TIE_GROUP.get(tieGroup) || [];
}

/**
 * Normalizes an angle in degrees after applying a delta in 45-degree increments.
 * Result stays within [-180, 180].
 */
export function stepAngle45(current: number, delta: number): number {
  let next = Math.round((current + delta) / 45) * 45;
  next = ((next % 360) + 360) % 360;
  if (next > 180) next -= 360;
  return next;
}

/**
 * Nudges a 3D component along a distinct world axis (X, Y, or Z).
 * Y translation is clamped at minGroundY (or WORKBENCH_TOP_Y) to prevent sinking below sheet.
 */
export function nudgeComponent3D(
  comp: Component3D,
  axis: 'x' | 'y' | 'z',
  delta: number,
  minGroundY?: number
): Component3D {
  if (axis === 'x') {
    return { ...comp, x3d: Math.round((comp.x3d + delta) * 100) / 100 };
  }
  if (axis === 'z') {
    return { ...comp, z3d: Math.round((comp.z3d + delta) * 100) / 100 };
  }
  // Y axis
  const floorY = minGroundY !== undefined ? minGroundY : computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, false);
  const nextY = Math.max(floorY, Math.round((comp.y3d + delta) * 100) / 100);
  const nextParams = { ...(comp.parameters || {}) };
  if (nextY > floorY + 0.05) {
    nextParams.manualElevation = true;
  } else {
    delete nextParams.manualElevation;
  }
  return { ...comp, y3d: nextY, parameters: nextParams };
}

/**
 * Rotates a 3D component by 45 degrees along a distinct axis (yaw=Y, pitch=X, roll=Z).
 */
export function rotateComponent45(
  comp: Component3D,
  axis: 'yaw' | 'pitch' | 'roll',
  direction: 1 | -1
): Component3D {
  const delta = direction * 45;
  if (axis === 'yaw') {
    return { ...comp, rotY: stepAngle45(comp.rotY || 0, delta) };
  }
  if (axis === 'pitch') {
    return { ...comp, rotX: stepAngle45(comp.rotX || 0, delta) };
  }
  // roll
  return { ...comp, rotZ: stepAngle45(comp.rotZ || 0, delta) };
}

/**
 * Resets a 3D component orientation back to 0 degrees for all 3 axes.
 */
export function resetComponentOrientation(comp: Component3D): Component3D {
  return { ...comp, rotX: 0, rotY: 0, rotZ: 0 };
}

/**
 * Drops / snaps a 3D component:
 * 1. Immediately aligns X and Z cleanly to the nearest 2.54mm breadboard/grid point.
 * 2. Snaps Y cleanly onto BREADBOARD_TOP_Y (if over breadboard) or WORKBENCH_TOP_Y (if on sheet) with zero sinking.
 */
export function snapComponentToSurface(
  comp: Component3D,
  hasBreadboard: boolean = true,
  breadboardCount: number = 1,
  forceSeatOnBoard: boolean = false
): Component3D {
  if (!hasBreadboard) {
    const snappedX = Math.round(comp.x3d / PITCH_X) * PITCH_X;
    const snappedZ = Math.round(comp.z3d / PITCH_Z) * PITCH_Z;
    const rotYRad = ((comp.rotY || 0) * Math.PI) / 180;
    const groundY = computeComponentGroundElevation(comp.type, snappedX, snappedZ, false, rotYRad, 1, comp);
    return {
      ...comp,
      x3d: Math.round(snappedX * 100) / 100,
      y3d: Math.round(groundY * 100) / 100,
      z3d: Math.round(snappedZ * 100) / 100,
    };
  }

  // Find closest breadboard index (0..breadboardCount-1)
  let bestBoard = 0;
  let minBoardDist = Infinity;
  for (let b = 0; b < breadboardCount; b++) {
    const bZ = -b * BREADBOARD_SPACING_Z;
    const dist = Math.abs(comp.z3d - bZ);
    if (dist < minBoardDist) {
      minBoardDist = dist;
      bestBoard = b;
    }
  }
  const boardCenterZ = -bestBoard * BREADBOARD_SPACING_Z;

  const isMountable = isBreadboardMountableComponent(comp);
  const compMeta = resolveComp3DMeta(comp.type, comp);
  const compOffsets = getComponentPinOffsets(comp.type, compMeta);
  const elevSpec = getComponentElevationSpec(comp.type, compMeta);
  const upper = comp.type.toUpperCase();
  const isOverBoard =
    (forceSeatOnBoard && isMountable) ||
    (Math.abs(comp.x3d) <= BB830_WIDTH / 2 + (isMountable && elevSpec.isThroughHole ? 4.0 : 0) &&
      minBoardDist <= BB830_DEPTH / 2 + (isMountable && elevSpec.isThroughHole ? 4.0 : 0)) ||
    (isMountable && elevSpec.isThroughHole && doesFootprintOverlapBreadboard(comp.type, comp.x3d, comp.z3d, breadboardCount));

  let effectiveRotY = comp.rotY || 0;
  // Pico's 2x20 header runs 48.26mm along local Z, so auto-orient 90° when placed onto a breadboard
  if (
    isOverBoard &&
    (upper.includes('PICO') || upper.includes('RASPBERRY_PI_PICO')) &&
    Math.abs(Math.sin((effectiveRotY * Math.PI) / 180)) < 0.5
  ) {
    effectiveRotY = 90;
  } else if (
    isOverBoard &&
    compOffsets.length >= 3 &&
    compOffsets.every((o) => Math.abs(o.z) < 0.3) &&
    Math.abs(Math.sin((effectiveRotY * Math.PI) / 180)) > 0.1
  ) {
    // Keep inline single-row header modules (OLED, MPU6050, HC-SR04, HC-05, DHT) horizontal so pins never short in one column
    effectiveRotY = Math.cos((effectiveRotY * Math.PI) / 180) < -0.5 ? 180 : 0;
  }

  const rotYRad = (effectiveRotY * Math.PI) / 180;
  const cosY = Math.cos(rotYRad);
  const sinY = Math.sin(rotYRad);
  const rotOffsets = compOffsets.map((p) => ({
    x: p.x * cosY + p.z * sinY,
    z: -p.x * sinY + p.z * cosY,
  }));

  const isHalfPitchRotated =
    rotOffsets.length >= 2 &&
    rotOffsets.some((o) => Math.abs((Math.abs(o.x) % PITCH_X) - PITCH_X / 2) < 0.25);

  const isEvenPinPart =
    rotOffsets.length >= 2
      ? isHalfPitchRotated
      : [
          'LED_RGB',
          'ACTUATOR_RGB_LED',
          'HC_SR04',
          'SENSOR_ULTRASONIC',
          'TIMER_555',
          'DIP_IC',
          'OPAMP_LM358',
          'MODULE_BLUETOOTH_HC05',
          'BLUETOOTH',
          'HC05',
          'DHT11',
          'DHT22',
          'OLED',
          'LORA',
          'MODULE_LORA',
          'SX127',
        ].some((k) => upper.includes(k));

  let snappedX: number;
  let snappedZ: number;

  if (isOverBoard) {
    if (rotOffsets.length > 0 && elevSpec.isThroughHole) {
      const minRelX = Math.min(...rotOffsets.map((o) => o.x));
      const maxRelX = Math.max(...rotOffsets.map((o) => o.x));
      if (isEvenPinPart) {
        const minK = Math.max(1, Math.ceil(0.5 - (minRelX + 0.05) / PITCH_X));
        const maxK = Math.min(63, Math.floor(62.5 - (maxRelX - 0.05) / PITCH_X));
        const rawCol = Math.round((comp.x3d - START_X) / PITCH_X - 0.5) + 1;
        const nearestCol = Math.max(minK, Math.min(maxK, rawCol));
        snappedX = START_X + (nearestCol - 0.5) * PITCH_X;
      } else {
        const minK = Math.max(1, Math.ceil(1 - (minRelX + 0.05) / PITCH_X));
        const maxK = Math.min(63, Math.floor(63 - (maxRelX - 0.05) / PITCH_X));
        const rawCol = Math.round((comp.x3d - START_X) / PITCH_X) + 1;
        const nearestCol = Math.max(minK, Math.min(maxK, rawCol));
        snappedX = START_X + (nearestCol - 1) * PITCH_X;
      }
    } else if (isEvenPinPart) {
      const nearestCol = Math.max(2, Math.min(61, Math.round((comp.x3d - START_X) / PITCH_X - 0.5) + 1));
      snappedX = START_X + (nearestCol - 0.5) * PITCH_X;
    } else {
      const nearestCol = Math.max(1, Math.min(63, Math.round((comp.x3d - START_X) / PITCH_X) + 1));
      snappedX = START_X + (nearestCol - 1) * PITCH_X;
    }

    const relZ = comp.z3d - boardCenterZ;
    const validRowZs = Object.values(ROW_Z_MAP);
    const uniquePinZs = Array.from(new Set(rotOffsets.map((o) => Math.round(o.z * 100) / 100)));
    const validCandRelZs: number[] = [];

    if (elevSpec.isThroughHole && uniquePinZs.length > 0) {
      const baseZ = uniquePinZs[0];
      for (const rz of validRowZs) {
        const cand = Math.round((rz - baseZ) * 100) / 100;
        if (uniquePinZs.every((uz) => validRowZs.some((targetRz) => Math.abs(cand + uz - targetRz) < 0.25))) {
          if (!validCandRelZs.some((existing) => Math.abs(existing - cand) < 0.05)) {
            validCandRelZs.push(cand);
          }
        }
      }
    }

    if (validCandRelZs.length > 0) {
      const isSymRavineStraddler =
        uniquePinZs.length === 2 &&
        Math.abs(uniquePinZs[0] + uniquePinZs[1]) < 0.1 &&
        Math.min(...uniquePinZs) < -3.0 &&
        Math.max(...uniquePinZs) > 3.0;
      const zeroCand = validCandRelZs.find((cand) => Math.abs(cand) < 0.05);
      if (isSymRavineStraddler && zeroCand !== undefined && Math.abs(relZ) > 3.0) {
        snappedZ = boardCenterZ + zeroCand;
      } else {
        let bestRelZ = validCandRelZs[0];
        let minScore = Infinity;
        for (const cand of validCandRelZs) {
          const diff = Math.abs(cand - relZ);
          if (diff < minScore - 0.01 || (Math.abs(diff - minScore) <= 0.01 && Math.abs(cand) < Math.abs(bestRelZ))) {
            minScore = diff;
            bestRelZ = cand;
          }
        }
        snappedZ = boardCenterZ + bestRelZ;
      }
    } else {
      let bestRowZ = ROW_Z_MAP.C;
      let minRowDiff = Infinity;
      for (const rz of validRowZs) {
        const diff = Math.abs(relZ - rz);
        if (diff < minRowDiff) {
          minRowDiff = diff;
          bestRowZ = rz;
        }
      }
      snappedZ = boardCenterZ + bestRowZ;
    }
  } else {
    snappedX = Math.round(comp.x3d / PITCH_X) * PITCH_X;
    snappedZ = Math.round(comp.z3d / PITCH_Z) * PITCH_Z;
  }

  const groundY = computeComponentGroundElevation(comp.type, snappedX, snappedZ, hasBreadboard, rotYRad, breadboardCount, compMeta);

  // Final sub-0.001mm hole-anchor correction: align anchor pin directly onto its exact HOLE_BY_ID (x, z)
  let anchoredX = (Math.round(snappedX * 100) / 100) || 0;
  let anchoredZ = (Math.round(snappedZ * 100) / 100) || 0;
  if (isOverBoard && rotOffsets.length > 0 && elevSpec.isThroughHole) {
    const anchorOff = rotOffsets[0];
    const hole = findNearestHole830(anchoredX + anchorOff.x, anchoredZ + anchorOff.z, 2.0, breadboardCount);
    if (hole) {
      const candidateX = (Math.round((hole.x - anchorOff.x) * 100) / 100) || 0;
      const candidateZ = (Math.round((hole.z - anchorOff.z) * 100) / 100) || 0;
      if (areAllPinsInBreadboardHoles(comp.type, candidateX, candidateZ, rotYRad, breadboardCount, compMeta)) {
        anchoredX = candidateX;
        anchoredZ = candidateZ;
      }
    }
  }

  const cleanedParams = comp.parameters?.manualElevation
    ? (() => {
        const rest = { ...comp.parameters };
        delete rest.manualElevation;
        return rest;
      })()
    : comp.parameters;

  return {
    ...comp,
    ...(cleanedParams ? { parameters: cleanedParams } : {}),
    rotY: effectiveRotY,
    x3d: anchoredX,
    y3d: (Math.round(groundY * 100) / 100) || 0,
    z3d: anchoredZ,
  };
}

export interface ResolvedBreadboardPin {
  pinId: string;
  holeId: string;
  tieGroup: string;
  row: string;
  col: number;
  x: number;
  y: number;
  z: number;
}

function normalizePinAliasToken(s: string): string {
  const low = (s || '').trim().toLowerCase();
  if (low === '3.3v' || low === '3v3' || low === 'vdd' || low === '5v' || low === '+5v' || low === 'vcc' || low === '+v') return 'vcc';
  if (low === 'ground' || low === 'gnd_1' || low === 'gnd_2' || low === 'gnd_3' || low === 'vss' || low === 'gnd') return 'gnd';
  if (low === 'sck' || low === 'scl0' || low === 'scl') return 'scl';
  if (low === 'sda0' || low === 'sda') return 'sda';
  if (low === 'rst' || low === 'res' || low === 'reset') return 'reset';
  if (low === 'cs' || low === 'csn' || low === 'ss' || low === 'nss') return 'nss';
  if (low === 'irq' || low === 'g0' || low === 'dio' || low === 'dio0') return 'dio0';
  if (low === 'anode' || low === 'a') return 'anode';
  if (low === 'cathode' || low === 'k') return 'cathode';
  return low;
}

/**
 * Single Source of Truth: resolves exact local pin offsets + pin IDs/aliases for any breadboard-mountable component.
 */
export function resolveComponentPinDescriptors3D(
  comp: Component3D
): Array<{ id: string; aliases: string[]; x: number; z: number }> {
  const rawOrigType = String((comp.parameters as Record<string, unknown> | undefined)?.originalType || comp.type || '');
  const effType =
    !((comp.parameters as Record<string, unknown> | undefined)?.originalType) &&
    `${comp.type} ${comp.footprint || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase().includes('LORA')
      ? 'MODULE_LORA_SX1278'
      : rawOrigType;
  const effUpper = effType.toUpperCase();
  const typeUpper = (comp.type || '').toUpperCase();
  const meta = resolveComp3DMeta(effType, comp);

  // Unified OLED descriptors (handles both 4-pin I2C DISPLAY_OLED_SSD1306 / OLED_DISPLAY and 8-pin SPI OLED)
  if (effUpper.includes('OLED') || typeUpper === 'DISPLAY_OLED_SSD1306' || typeUpper === 'MODULE_OLED_I2C') {
    return resolveOledPinDescriptors3D({
      type: effType,
      footprint: meta?.footprint || comp.footprint,
      templateId: meta?.templateId || comp.templateId,
      pins: meta?.pins || comp.pins,
      parameters: meta?.parameters || comp.parameters,
    }).map((p) => ({
      id: p.id,
      aliases: p.aliases,
      x: p.x,
      z: p.z,
    }));
  }

  // Explicit pin descriptors from catalog/component take priority for multi-pin modules & DIPs
  if (meta?.pins && meta.pins.length > 0 && !effUpper.includes('ARDUINO_UNO') && !effUpper.includes('ARDUINO_MEGA')) {
    const offsets = getComponentPinOffsets(comp.type, comp);
    if (offsets.length === meta.pins.length) {
      return meta.pins.map((p, idx) => ({
        id: p.id,
        aliases: [p.id.toLowerCase(), (p.name || '').toLowerCase(), String(idx + 1)].filter(Boolean),
        x: offsets[idx].x,
        z: offsets[idx].z,
      }));
    }
    const dyn = getDynamicTaxonomyPins3D(effType, meta);
    if (dyn && dyn.length > 0) {
      return dyn.map((dp, idx) => ({
        id: dp.id,
        aliases: [dp.id.toLowerCase(), (dp.label || '').toLowerCase(), String(idx + 1)].filter(Boolean),
        x: dp.x,
        z: dp.z,
      }));
    }
  }

  const offsets = getComponentPinOffsets(comp.type, comp);
  if (typeUpper === 'LED') {
    return [
      { id: 'anode', aliases: ['anode', 'a', '1', '+'], x: offsets[0]?.x ?? -2.54, z: offsets[0]?.z ?? 0 },
      { id: 'cathode', aliases: ['cathode', 'k', '2', '-'], x: offsets[1]?.x ?? 2.54, z: offsets[1]?.z ?? 0 },
    ];
  }
  if (typeUpper === 'DIODE' || typeUpper === 'DIODE_1N4007') {
    return [
      { id: '1', aliases: ['1', 'anode', 'a'], x: offsets[0]?.x ?? -5.08, z: offsets[0]?.z ?? 0 },
      { id: '2', aliases: ['2', 'cathode', 'k'], x: offsets[1]?.x ?? 5.08, z: offsets[1]?.z ?? 0 },
    ];
  }
  if (typeUpper === 'RESISTOR' || typeUpper === 'INDUCTOR') {
    return [
      { id: '1', aliases: ['1', 'a'], x: offsets[0]?.x ?? -5.08, z: offsets[0]?.z ?? 0 },
      { id: '2', aliases: ['2', 'b'], x: offsets[1]?.x ?? 5.08, z: offsets[1]?.z ?? 0 },
    ];
  }
  if (typeUpper === 'CAPACITOR' || typeUpper === 'CAPACITOR_ELECTROLYTIC') {
    return [
      { id: '1', aliases: ['1', '+', 'pos', 'anode'], x: offsets[0]?.x ?? -2.54, z: offsets[0]?.z ?? 0 },
      { id: '2', aliases: ['2', '-', 'neg', 'cathode'], x: offsets[1]?.x ?? 2.54, z: offsets[1]?.z ?? 0 },
    ];
  }
  if (typeUpper === 'LED_RGB' || typeUpper === 'ACTUATOR_RGB_LED' || comp.parameters?.model3d === 'led_rgb_5mm') {
    return [
      { id: 'r', aliases: ['r', '1', 'red'], x: offsets[0]?.x ?? -3.81, z: offsets[0]?.z ?? 0 },
      { id: 'cc', aliases: ['cc', 'c', 'com', 'gnd', 'cathode', '-', '2'], x: offsets[1]?.x ?? -1.27, z: offsets[1]?.z ?? 0 },
      { id: 'g', aliases: ['g', '3', 'green'], x: offsets[2]?.x ?? 1.27, z: offsets[2]?.z ?? 0 },
      { id: 'b', aliases: ['b', '4', 'blue'], x: offsets[3]?.x ?? 3.81, z: offsets[3]?.z ?? 0 },
    ];
  }
  if (typeUpper === 'HC_SR04' || typeUpper === 'SENSOR_ULTRASONIC') {
    return [
      { id: 'vcc', aliases: ['vcc', '1', '5v'], x: offsets[0]?.x ?? -3.81, z: offsets[0]?.z ?? 0 },
      { id: 'trig', aliases: ['trig', '2', 'trigger'], x: offsets[1]?.x ?? -1.27, z: offsets[1]?.z ?? 0 },
      { id: 'echo', aliases: ['echo', '3'], x: offsets[2]?.x ?? 1.27, z: offsets[2]?.z ?? 0 },
      { id: 'gnd', aliases: ['gnd', '4', 'ground', '-'], x: offsets[3]?.x ?? 3.81, z: offsets[3]?.z ?? 0 },
    ];
  }
  if (effUpper.includes('MPU6050') || effUpper.includes('GY521')) {
    if (offsets.length === 4) {
      return [
        { id: 'vcc', aliases: ['vcc', '1', '5v', '3v3'], x: offsets[0].x, z: offsets[0].z },
        { id: 'gnd', aliases: ['gnd', '2', '-'], x: offsets[1].x, z: offsets[1].z },
        { id: 'scl', aliases: ['scl', '3', 'sck'], x: offsets[2].x, z: offsets[2].z },
        { id: 'sda', aliases: ['sda', '4'], x: offsets[3].x, z: offsets[3].z },
      ];
    }
    return [
      { id: 'vcc', aliases: ['vcc', '1'], x: offsets[0]?.x ?? -8.89, z: 0 },
      { id: 'gnd', aliases: ['gnd', '2'], x: offsets[1]?.x ?? -6.35, z: 0 },
      { id: 'scl', aliases: ['scl', '3'], x: offsets[2]?.x ?? -3.81, z: 0 },
      { id: 'sda', aliases: ['sda', '4'], x: offsets[3]?.x ?? -1.27, z: 0 },
      { id: 'xda', aliases: ['xda', '5'], x: offsets[4]?.x ?? 1.27, z: 0 },
      { id: 'xcl', aliases: ['xcl', '6'], x: offsets[5]?.x ?? 3.81, z: 0 },
      { id: 'ad0', aliases: ['ad0', '7'], x: offsets[6]?.x ?? 6.35, z: 0 },
      { id: 'int', aliases: ['int', '8'], x: offsets[7]?.x ?? 8.89, z: 0 },
    ];
  }
  if (typeUpper === 'TIMER_555' || typeUpper === 'OPAMP_LM358' || typeUpper === 'OPAMP_LM741' || typeUpper === 'COMPARATOR_LM393') {
    const isOpamp = typeUpper !== 'TIMER_555';
    return offsets.map((off, idx) => {
      const pNum = idx + 1;
      const aliases = [String(pNum)];
      if (!isOpamp) {
        if (pNum === 1) aliases.push('gnd', 'vss');
        else if (pNum === 2) aliases.push('trig', 'trigger');
        else if (pNum === 3) aliases.push('out', 'output');
        else if (pNum === 4) aliases.push('reset', 'rst');
        else if (pNum === 5) aliases.push('ctrl', 'control', 'cv');
        else if (pNum === 6) aliases.push('thres', 'thresh', 'threshold');
        else if (pNum === 7) aliases.push('disch', 'discharge', 'dis');
        else if (pNum === 8) aliases.push('vcc', 'vdd', '+v');
      }
      return { id: String(pNum), aliases, x: off.x, z: off.z };
    });
  }

  return offsets.map((off, idx) => ({
    id: String(idx + 1),
    aliases: [String(idx + 1)],
    x: off.x,
    z: off.z,
  }));
}

/**
 * Single Source of Truth: returns exact breadboard hole & world (x, y, z) for a seated component pin.
 * Returns null if off-board or out of valid terminal hole bounds (col 1..63, row A..E / F..J).
 */
export function getBreadboardPinAssignment(
  comp: Component3D | null | undefined,
  pinId: string,
  breadboardCount: number = 3
): ResolvedBreadboardPin | null {
  if (!comp || !pinId) return null;

  // Explicit pinHoles map override if attached to component
  const customComp = comp as Component3D & { pinHoles?: Record<string, string>; parameters?: { pinHoles?: Record<string, string> } };
  const ph = customComp.pinHoles || customComp.parameters?.pinHoles;
  if (ph) {
    const rawH =
      ph[pinId] ||
      ph[pinId.toLowerCase()] ||
      (pinId === 'a' ? ph.anode : undefined) ||
      (pinId === 'k' ? ph.cathode : undefined) ||
      (pinId === 'anode' ? ph.a : undefined) ||
      (pinId === 'cathode' ? ph.k : undefined) ||
      (pinId === '1' ? ph.a || ph.anode : undefined) ||
      (pinId === '2' ? ph.k || ph.cathode : undefined);
    if (rawH) {
      const bPrefix = rawH.startsWith('bb3_') ? 'bb3_' : rawH.startsWith('bb2_') ? 'bb2_' : 'bb_';
      const baseH = rawH.startsWith('bb2_') || rawH.startsWith('bb3_') ? `bb_${rawH.slice(4)}` : rawH;
      const hole = HOLE_BY_ID.get(baseH);
      if (hole) {
        const offZ = bPrefix === 'bb3_' ? -120.0 : bPrefix === 'bb2_' ? -60.0 : 0.0;
        const tg = `${bPrefix}${hole.tieGroup.slice(3)}`;
        return {
          pinId,
          holeId: rawH,
          tieGroup: tg,
          row: hole.row || '',
          col: hole.column || 1,
          x: hole.x,
          y: hole.y,
          z: hole.z + offZ,
        };
      }
    }
  }

  if (!isBreadboardMountableComponent(comp)) return null;
  if (typeof comp.x3d !== 'number' || typeof comp.z3d !== 'number') return null;

  // Strictly enforce breadboard horizontal/vertical footprint bounds (no silent clamping to col_63!)
  if (Math.abs(comp.x3d) > BB830_WIDTH / 2 + 1.0) return null;
  const maxBoardZ = BB830_DEPTH / 2 + 1.0;
  const minBoardZ = -(Math.max(1, breadboardCount) - 1) * BREADBOARD_SPACING_Z - BB830_DEPTH / 2 - 1.0;
  if (comp.z3d > maxBoardZ || comp.z3d < minBoardZ) return null;

  const descriptors = resolveComponentPinDescriptors3D(comp);
  if (descriptors.length === 0) return null;

  const pLow = pinId.trim().toLowerCase();
  const pAlias = normalizePinAliasToken(pLow);
  const pNum = parseInt(pinId, 10);
  const matched =
    descriptors.find(
      (d) =>
        d.id.toLowerCase() === pLow ||
        d.aliases.includes(pLow) ||
        normalizePinAliasToken(d.id) === pAlias ||
        d.aliases.some((a) => normalizePinAliasToken(a) === pAlias)
    ) || (!isNaN(pNum) && pNum >= 1 && pNum <= descriptors.length ? descriptors[pNum - 1] : undefined);

  if (!matched) return null;

  const rotRad = ((comp.rotY || 0) * Math.PI) / 180;
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  const wx = comp.x3d + (matched.x * cos + matched.z * sin);
  const wz = comp.z3d + (-matched.x * sin + matched.z * cos);

  const hole = findNearestHole830(wx, wz, 1.35, Math.max(1, breadboardCount));
  if (!hole || !hole.column || !hole.row) return null;

  return {
    pinId,
    holeId: hole.id,
    tieGroup: hole.tieGroup,
    row: hole.row,
    col: hole.column,
    x: hole.x,
    y: hole.y,
    z: hole.z,
  };
}

/**
 * Resolves all breadboard pin hole assignments for a component into a clean lookup table.
 */
export function resolveBreadboardPinTable(
  comp: Component3D,
  breadboardCount: number = 3
): Map<string, ResolvedBreadboardPin> {
  const table = new Map<string, ResolvedBreadboardPin>();
  if (!isBreadboardMountableComponent(comp)) return table;
  const descriptors = resolveComponentPinDescriptors3D(comp);
  for (const d of descriptors) {
    const res = getBreadboardPinAssignment(comp, d.id, breadboardCount);
    if (res) {
      table.set(d.id, res);
    }
  }
  return table;
}

/**
 * Visibly flips/mirrors a 3D component orientation by 180 degrees around its vertical Yaw axis (Y-axis),
 * cleanly reversing pin order and updating both the 3D transform and pin coordinates used by wires.
 */
export function flipComponent3D(comp: Component3D): Component3D {
  const nextRotY = stepAngle45(comp.rotY || 0, 180);
  const nextMirrored = !comp.parameters?.mirrored;
  return {
    ...comp,
    rotY: nextRotY,
    parameters: {
      ...comp.parameters,
      mirrored: nextMirrored,
      rotY: nextRotY,
    },
  };
}


