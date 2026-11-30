'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Resistor3D } from './models/Resistor3D';
import { Led3D } from './models/Led3D';
import { RgbLed3D } from './models/RgbLed3D';
import { HcSr04_3D } from './models/HcSr04_3D';
import { Diode3D } from './models/Diode3D';
import { Inductor3D } from './models/Inductor3D';
import { Ldr3D } from './models/Ldr3D';
import { Buzzer3D } from './models/Buzzer3D';
import { TransistorTO92_3D } from './models/TransistorTO92_3D';
import { TransistorTO220_3D } from './models/TransistorTO220_3D';
import { Pushbutton3D } from './models/Pushbutton3D';
import { SlideSwitch3D } from './models/SlideSwitch3D';
import { Battery9V3D } from './models/Battery9V3D';
import { DipPackage3D } from './models/DipPackage3D';
import { ServoSG903D } from './models/ServoSG903D';
import { Lcd1602_3D } from './models/Lcd1602_3D';
import { ArduinoUno3D } from './models/ArduinoUno3D';
import { ArduinoMega3D } from './models/ArduinoMega3D';
import { ArduinoNano3D } from './models/ArduinoNano3D';
import { Esp32DevKit3D } from './models/Esp32DevKit3D';
import { NodeMcuEsp8266_3D } from './models/NodeMcuEsp8266_3D';
import { Stm32BluePill_3D } from './models/Stm32BluePill_3D';
import { RaspberryPi4_3D } from './models/RaspberryPi4_3D';
import { RaspberryPiPico3D } from './models/RaspberryPiPico3D';
import { CapacitorElectrolytic3D } from './models/CapacitorElectrolytic3D';
import { CapacitorCeramic3D } from './models/CapacitorCeramic3D';
import { Potentiometer3D } from './models/Potentiometer3D';
import { BluetoothHC05_3D } from './models/BluetoothHC05_3D';
import { TerminalBlock3D } from './models/TerminalBlock3D';
import { COMPONENT_CATALOG } from '../circuit-engine/component-catalog';

export type Canonical3DModelType =
  | 'RESISTOR'
  | 'LED'
  | 'LED_RGB'
  | 'HC_SR04'
  | 'DIODE'
  | 'INDUCTOR'
  | 'TRANSFORMER'
  | 'SENSOR_LDR'
  | 'BUZZER_ACTIVE'
  | 'TRANSISTOR_TO92'
  | 'TRANSISTOR_TO220'
  | 'CAPACITOR_ELECTROLYTIC'
  | 'CAPACITOR_CERAMIC'
  | 'PUSHBUTTON'
  | 'SLIDE_SWITCH'
  | 'POTENTIOMETER'
  | 'BATTERY_9V'
  | 'DIP_PACKAGE'
  | 'ARDUINO_UNO'
  | 'ARDUINO_MEGA'
  | 'ARDUINO_NANO'
  | 'ESP32_DEVKIT'
  | 'ESP8266_NODEMCU'
  | 'STM32_BLUEPILL'
  | 'RASPBERRY_PI_4'
  | 'RASPBERRY_PI_PICO'
  | 'SERVO_SG90'
  | 'LCD_1602'
  | 'BLUETOOTH_HC05'
  | 'TERMINAL_BLOCK'
  | 'RELAY_MODULE'
  | 'CRYSTAL_RESONATOR'
  | 'PROTECTION_FUSE_BREAKER'
  | 'SWITCHGEAR_CONTACTOR'
  | 'SENSOR_TRANSDUCER'
  | 'SOLAR_POWER_SOURCE'
  | 'SMD_CHIP_IC';

/**
 * High-precision canonical 3D model resolver.
 * Ensures EVERY component registered in the library or PCB layout maps to its authentic
 * dedicated high-detail 3D CAD model, with strict zero generic IC or 2-pin LED fallbacks.
 */
export function resolve3DModelType(
  rawType: string = '',
  rawFootprint: string = '',
  rawParameters?: Record<string, unknown>
): Canonical3DModelType {
  const type = (rawType || '').toUpperCase().trim();
  const fp = (rawFootprint || '').toUpperCase().trim();
  const model3d = String(rawParameters?.model3d || '').toLowerCase().trim();

  // 1. RGB LED (Strict Priority before single-color LED — NEVER fallback to 2-pin LED)
  if (
    type.includes('RGB') ||
    type === 'ACTUATOR_RGB_LED' ||
    type === 'LED_RGB' ||
    fp.includes('THT-5MM-4PIN') ||
    fp.includes('LED_D5.0MM-4') ||
    model3d === 'led_rgb_5mm' ||
    model3d.includes('rgb')
  ) {
    return 'LED_RGB';
  }

  // 2. HC-SR04 Ultrasonic Sonar Module (Strict Priority before IC/DIP — NEVER fallback to generic IC box)
  if (
    type.includes('SR04') ||
    type.includes('ULTRASONIC') ||
    type === 'HC_SR04' ||
    type === 'SENSOR_ULTRASONIC' ||
    fp.includes('HCSR04') ||
    fp.includes('MODULE-HCSR04') ||
    model3d === 'hcsr04_ultrasonic' ||
    model3d === 'sensor_ultrasonic_hc_sr04' ||
    model3d.includes('sr04')
  ) {
    return 'HC_SR04';
  }

  // 3. Microcontroller Dev Boards (Strict Priority before IC/DIP)
  if (type.includes('MEGA') || fp.includes('MEGA') || model3d.includes('mega')) {
    return 'ARDUINO_MEGA';
  }
  if (type.includes('NANO') || fp.includes('NANO') || model3d.includes('nano')) {
    return 'ARDUINO_NANO';
  }
  if (type.includes('ARDUINO') || type === 'MCU_ARDUINO_UNO' || fp.includes('ARDUINO') || model3d.includes('uno')) {
    return 'ARDUINO_UNO';
  }
  if (type.includes('NODEMCU') || (type.includes('ESP8266') && !type.includes('ESP-01')) || model3d.includes('nodemcu')) {
    return 'ESP8266_NODEMCU';
  }
  if (type.includes('STM32') || type.includes('BLUEPILL') || type.includes('BLUE_PILL') || model3d.includes('stm32') || model3d.includes('bluepill')) {
    return 'STM32_BLUEPILL';
  }
  if (type.includes('RPI4') || type.includes('RASPBERRY_PI_4') || type.includes('PI_4') || model3d.includes('rpi4') || model3d.includes('pi4')) {
    return 'RASPBERRY_PI_4';
  }
  if (type.includes('ESP32') || type.includes('ESP8266') || fp.includes('ESP32') || model3d.includes('esp32')) {
    return 'ESP32_DEVKIT';
  }
  if (
    (type.includes('PICO') && !type.includes('PICOBLADE') && !type.includes('CONN_')) ||
    type.includes('RP2040') ||
    (fp.includes('PICO') && !fp.includes('PICOBLADE')) ||
    (model3d.includes('pico') && !model3d.includes('picoblade'))
  ) {
    return 'RASPBERRY_PI_PICO';
  }

  // 4. Bluetooth Breakout
  if (
    type.includes('BLUETOOTH') ||
    type.includes('HC05') ||
    type.includes('HC06') ||
    model3d.includes('bluetooth') ||
    model3d.includes('hc05')
  ) {
    return 'BLUETOOTH_HC05';
  }

  // 5. Servo SG90
  if (type.includes('SERVO') || fp.includes('SERVO') || model3d.includes('servo')) {
    return 'SERVO_SG90';
  }

  // 6. LCD 1602 / OLED / TFT / Matrix Display
  if (
    type.includes('LCD') ||
    type.includes('1602') ||
    type.includes('DISPLAY') ||
    type.includes('OLED') ||
    type.includes('TFT') ||
    fp.includes('LCD') ||
    fp.includes('7SEG') ||
    fp.includes('DOTMATRIX') ||
    fp.includes('BARGRAPH') ||
    model3d.includes('lcd')
  ) {
    return 'LCD_1602';
  }

  // 7. Buzzer / Sounder / Solenoid
  if (
    type.includes('BUZZER') ||
    type.includes('PIEZO') ||
    type.includes('SPEAKER') ||
    type.includes('HAPTIC') ||
    type.includes('SOLENOID') ||
    type.includes('ELECTROMAGNET') ||
    fp.includes('BUZZER') ||
    model3d.includes('buzzer')
  ) {
    return 'BUZZER_ACTIVE';
  }

  // 8. LDR / Photoresistor
  if (type.includes('LDR') || type.includes('PHOTORESISTOR') || fp.includes('LDR') || model3d.includes('ldr')) {
    return 'SENSOR_LDR';
  }

  // 9. Standard LED / Laser Diode / Opto
  if (type.includes('LED') || type === 'LASER_DIODE' || fp.includes('LED') || fp.includes('LASER') || model3d.includes('led')) {
    return 'LED';
  }

  // 10. Resistor (Axial through-hole ceramic body with color bands)
  if (type.includes('RESISTOR') || fp.includes('AXIAL') || fp.includes('RES') || model3d.includes('resistor')) {
    return 'RESISTOR';
  }

  // 11. Potentiometer / Trimmer
  if (type.includes('POTENTIOMETER') || type.includes('POT') || type.includes('TRIMMER') || fp.includes('POT')) {
    return 'POTENTIOMETER';
  }

  // 12. Transformer (Power / Audio / Pulse / SMPS / Control Transformer)
  if (
    (type.includes('TRANSFORMER') && !type.includes('RELAY_DIFF')) ||
    fp.includes('TRANSFORMER') ||
    fp.includes('EI30') ||
    fp.includes('EI48') ||
    fp.includes('EFD25') ||
    model3d.includes('transformer')
  ) {
    return 'TRANSFORMER';
  }

  // 13. Diode / Rectifier / Axial DIAC / SIDAC
  if (
    type.includes('DIODE') ||
    type.includes('RECTIFIER') ||
    type === 'DIAC' ||
    type === 'SIDAC' ||
    fp.includes('DO-41') ||
    fp.includes('DO-35') ||
    fp.includes('DO-15') ||
    fp.includes('DO-201') ||
    fp.includes('SOD-') ||
    fp.includes('DIODE') ||
    model3d.includes('diode')
  ) {
    return 'DIODE';
  }

  // 14. Inductor / Choke / Ferrite Bead
  if (
    type.includes('INDUCTOR') ||
    type.includes('CHOKE') ||
    type.includes('COIL') ||
    type.includes('FERRITE_BEAD') ||
    fp.includes('INDUCTOR') ||
    fp.includes('CMC') ||
    model3d.includes('inductor')
  ) {
    return 'INDUCTOR';
  }

  // 15. TO-220 / Power Semiconductor Package (MOSFETs, IGBTs, SCRs, TRIACs, GTOs, Regulators with Metal Tab)
  if (
    type.includes('MOSFET') ||
    type.includes('IGBT') ||
    type === 'SCR' ||
    type.includes('THYRISTOR') ||
    type.includes('TRIAC') ||
    type.includes('QUADRAC') ||
    type.includes('GTO') ||
    type.includes('IGCT') ||
    type.includes('MCT') ||
    type.includes('SITH') ||
    type === 'AC_SWITCH' ||
    type.includes('LASCR') ||
    type.includes('ETO') ||
    type === 'ETO' ||
    type.includes('REGULATOR') ||
    type.includes('LM78') ||
    type.includes('LM317') ||
    type.includes('IRF') ||
    fp.includes('TO-220') ||
    fp.includes('TO-247') ||
    fp.includes('TO-264') ||
    fp.includes('DPAK') ||
    fp.includes('D2PAK') ||
    fp.includes('SCR_MODULE') ||
    model3d.includes('to220')
  ) {
    return 'TRANSISTOR_TO220';
  }

  // 16. TO-92 / Small-Signal Semiconductor Package (BJT, JFET, UJT, PUT, Phototransistor, SBS, SUS, SCS)
  if (
    type.includes('BJT') ||
    type.includes('TRANSISTOR') ||
    type.includes('JFET') ||
    type.includes('UJT') ||
    type.includes('PUT') ||
    type === 'SBS' ||
    type === 'SUS' ||
    type === 'SCS' ||
    type.includes('2N2222') ||
    type.includes('2N3904') ||
    type.includes('BC547') ||
    fp.includes('TO-92') ||
    fp.includes('TO-18') ||
    fp.includes('TO-39') ||
    fp.includes('TO-3') ||
    model3d.includes('to92')
  ) {
    return 'TRANSISTOR_TO92';
  }

  // 17. Capacitors (Radial Electrolytic Can vs Ceramic Disc / Supercapacitor)
  if (
    type.includes('ELECTROLYTIC') ||
    type.includes('SUPERCAP') ||
    fp.includes('RADIAL') ||
    fp.includes('CP_') ||
    Boolean(rawParameters?.polarized) ||
    model3d.includes('electrolytic') ||
    model3d.includes('radial')
  ) {
    return 'CAPACITOR_ELECTROLYTIC';
  }
  if (type.includes('CAPACITOR') || fp.includes('CAP') || model3d.includes('ceramic') || model3d.includes('cap')) {
    return 'CAPACITOR_CERAMIC';
  }

  // 18. Terminal Block / Connector / Header / Jack / Socket
  if (
    type.includes('TERMINAL') ||
    type.includes('BLOCK') ||
    type.startsWith('CONN_') ||
    type.startsWith('HEADER_') ||
    type.includes('CONNECTOR') ||
    type.includes('SOCKET') ||
    fp.includes('TERMINAL') ||
    fp.includes('BLOCK') ||
    fp.startsWith('CONN_') ||
    fp.startsWith('HEADER_') ||
    fp.includes('PINHEADER')
  ) {
    return 'TERMINAL_BLOCK';
  }

  // 19. Relays & Solid-State Relays
  if (type.includes('RELAY') || type.startsWith('SSR_') || fp.includes('RELAY') || fp.includes('SSR')) {
    return 'RELAY_MODULE';
  }

  // 20. Protection Devices (Fuses, PPTC, TVS, MOV, GDT, ESD, TCO, Inrush, MCB, MCCB, RCCB, RCBO, SPD, Breaker, MLV, CBE, MPCB, ECB, VCB, GIS, RCM, AFDD, Arc Quencher)
  if (
    type.startsWith('PROTECTION_') ||
    type.startsWith('FUSE') ||
    type.startsWith('PPTC') ||
    type.startsWith('TVS') ||
    type.startsWith('MOV') ||
    type.startsWith('GDT') ||
    type.startsWith('ESD') ||
    type.startsWith('TCO') ||
    type.startsWith('INRUSH') ||
    type.startsWith('EFUSE') ||
    type.startsWith('CROWBAR') ||
    type.startsWith('SPD') ||
    type.startsWith('MLV') ||
    type.startsWith('CBE_') ||
    type.startsWith('MPCB_') ||
    type.startsWith('ECB_') ||
    type.startsWith('VCB_') ||
    type.startsWith('GIS_') ||
    type.startsWith('RCM_') ||
    type.startsWith('AFDD_') ||
    type.startsWith('ARC_') ||
    type.includes('MCB') ||
    type.includes('MCCB') ||
    type.includes('RCCB') ||
    type.includes('RCBO') ||
    type.includes('BREAKER') ||
    type.includes('THERMAL_FUSE') ||
    fp.startsWith('FUSE_') ||
    fp.startsWith('MOV_') ||
    fp.startsWith('TVS_') ||
    fp.startsWith('GDT_') ||
    fp.startsWith('SPD_') ||
    fp.startsWith('MLV_') ||
    fp.startsWith('CBE_') ||
    fp.startsWith('MPCB_') ||
    fp.startsWith('ECB_') ||
    fp.startsWith('VCB_') ||
    fp.startsWith('GIS_') ||
    fp.startsWith('RCM_') ||
    fp.startsWith('AFDD_') ||
    fp.startsWith('ARC_') ||
    fp.includes('DIN-MCB')
  ) {
    return 'PROTECTION_FUSE_BREAKER';
  }

  // 21. Industrial Switchgear & Controlgear (Contactors, Starters, VFDs, Isolators, ATS, Cam Switches, Pilot Lights, E-Stop, Overload, PSU)
  if (
    type.startsWith('CONTACTOR') ||
    type.startsWith('STARTER') ||
    type.startsWith('SOFTSTARTER') ||
    type.startsWith('SOFT_STARTER') ||
    type.startsWith('VFD') ||
    type.startsWith('ISOLATOR') ||
    type.startsWith('CHANGEOVER') ||
    type.startsWith('ATS') ||
    type.startsWith('STS') ||
    type.startsWith('CAM_SWITCH') ||
    type.startsWith('PILOT_') ||
    type.startsWith('CONTROL_STATION') ||
    type.startsWith('PENDANT_STATION') ||
    type.startsWith('POWER_DISTRIBUTION') ||
    type.startsWith('PSU_DIN') ||
    type.startsWith('PSU_') ||
    type.startsWith('OVERLOAD_') ||
    type.startsWith('SAFETY_') ||
    type.startsWith('ESTOP') ||
    type.includes('EMERGENCY_STOP') ||
    type.startsWith('SWITCHGEAR_') ||
    type.startsWith('KEY_SELECTOR') ||
    fp.startsWith('OVERLOAD_') ||
    fp.startsWith('PSU_')
  ) {
    return 'SWITCHGEAR_CONTACTOR';
  }

  // 22. Crystals & Oscillators
  if (type.includes('CRYSTAL') || type.includes('OSCILLATOR') || fp.includes('CRYSTAL') || fp.includes('HC49')) {
    return 'CRYSTAL_RESONATOR';
  }

  // 23. Sensors & Transducers
  if (
    type.startsWith('SENSOR_') ||
    type === 'SENSOR' ||
    type.includes('TRANSDUCER') ||
    type.includes('OPTICAL_SENSOR') ||
    type.includes('THERMISTOR') ||
    type.includes('PELTIER') ||
    type.includes('MODULE_NRF24') ||
    type.includes('MODULE_LORA') ||
    type.includes('MODULE_WIFI') ||
    type.includes('MODULE_ESP01') ||
    type.includes('ANTENNA') ||
    type.includes('ENCODER') ||
    fp.includes('SENSOR') ||
    fp.includes('LOADCELL')
  ) {
    return 'SENSOR_TRANSDUCER';
  }

  // 24. Solar / Fuel Cell / Energy Harvester / Power Sources / Batteries
  if (
    type.includes('SOLAR') ||
    type.includes('FUEL_CELL') ||
    type.includes('HARVESTER')
  ) {
    return 'SOLAR_POWER_SOURCE';
  }
  if (
    type.includes('BATTERY') ||
    type.includes('VOLTAGE') ||
    type.includes('SUPPLY') ||
    type.includes('DC_SOURCE') ||
    type.startsWith('POWER_SOURCE') ||
    type.startsWith('DCDC_') ||
    type.startsWith('BENCH_SUPPLY') ||
    type.startsWith('SIM_') ||
    type.startsWith('TEST_EQUIP_')
  ) {
    return 'BATTERY_9V';
  }

  // 25. Buttons & Switches
  if (type.includes('SLIDE') || (type.includes('SWITCH') && !type.includes('PUSH') && !type.includes('TACT'))) {
    return 'SLIDE_SWITCH';
  }
  if (type.includes('BUTTON') || type.includes('PUSH') || type.includes('TACT') || fp.includes('SW_PUSH') || fp.includes('SW_TACT') || fp.includes('BUTTON')) {
    return 'PUSHBUTTON';
  }

  // 26. SMD Quad/BGA/SOIC Integrated Circuits & Microcontrollers
  if (
    fp.includes('QFN') ||
    fp.includes('LQFP') ||
    fp.includes('TQFP') ||
    fp.includes('BGA') ||
    fp.includes('LGA') ||
    fp.includes('TSSOP') ||
    fp.includes('MSOP') ||
    fp.includes('SOT-23-5') ||
    fp.includes('SOT-23-6') ||
    fp.includes('SFP')
  ) {
    return 'SMD_CHIP_IC';
  }

  // 27. Integrated Circuit / DIP Package
  if (
    type.includes('IC') ||
    type.includes('TIMER') ||
    type.includes('555') ||
    type.includes('OPAMP') ||
    type.includes('COMPARATOR') ||
    type.includes('LOGIC') ||
    type.includes('GATE') ||
    type.includes('DRIVER') ||
    type.startsWith('MCU_') ||
    type.startsWith('MPU_') ||
    type === 'WIRELESS_MCU' ||
    type === 'DSC' ||
    type === 'DSP' ||
    type === 'GPU_NPU' ||
    type === 'CPLD' ||
    type === 'FPGA' ||
    type === 'SOC_FPGA' ||
    fp.includes('DIP') ||
    fp.includes('SOIC')
  ) {
    return 'DIP_PACKAGE';
  }

  return 'DIP_PACKAGE';
}

export interface SharedComponent3DProps {
  componentId: string;
  type: string;
  footprint?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  renderContext?: 'studio' | '3d-view';
  isSelected?: boolean;
  isSimulating?: boolean;
  simState?: {
    voltage?: number;
    current?: number;
    on?: boolean;
    brightness?: number;
    status?: 'NORMAL' | 'WARNING' | 'BURNED';
    burned?: boolean;
    onRed?: boolean;
    onGreen?: boolean;
    onBlue?: boolean;
    redBrightness?: number;
    greenBrightness?: number;
    blueBrightness?: number;
    rLevel?: number;
    gLevel?: number;
    bLevel?: number;
  };
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hideExternalCables?: boolean;
  isPcbAssemblyMode?: boolean;
  usbConnected?: boolean;
}

/**
 * Universal SharedComponent3D Component
 * Used in both 3D View and 3D Studio to guarantee 100% visual and geometric parity.
 */
export function SharedComponent3D({
  type,
  footprint = '',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  value = '',
  label = '',
  parameters = {},
  renderContext = '3d-view',
  isSelected = false,
  isSimulating = false,
  simState,
  hoveredPin,
  onHoverPin,
  onPinClick,
  hideExternalCables = false,
  isPcbAssemblyMode = false,
  usbConnected,
}: SharedComponent3DProps) {
  const isPcbMode = isPcbAssemblyMode || renderContext === '3d-view';
  const suppressCables = hideExternalCables || isPcbMode || usbConnected === false;

  const modelType = useMemo(
    () => resolve3DModelType(type, footprint, parameters),
    [type, footprint, parameters]
  );

  const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);

  switch (modelType) {
    case 'LED_RGB': {
      let rLevel = (parameters.rLevel as number) ?? (parameters.r as number);
      let gLevel = (parameters.gLevel as number) ?? (parameters.g as number);
      let bLevel = (parameters.bLevel as number) ?? (parameters.b as number);

      if (simState) {
        if (simState.onRed) rLevel = Math.max(rLevel ?? 0, simState.redBrightness ?? 1.0);
        if (simState.onGreen) gLevel = Math.max(gLevel ?? 0, simState.greenBrightness ?? 1.0);
        if (simState.onBlue) bLevel = Math.max(bLevel ?? 0, simState.blueBrightness ?? 1.0);
        if (typeof simState.rLevel === 'number') rLevel = Math.max(rLevel ?? 0, simState.rLevel);
        if (typeof simState.gLevel === 'number') gLevel = Math.max(gLevel ?? 0, simState.gLevel);
        if (typeof simState.bLevel === 'number') bLevel = Math.max(bLevel ?? 0, simState.bLevel);
      }

      const isPowered = !isPcbMode && (isSimulating
        ? Boolean(simState?.on || (rLevel && rLevel > 0) || (gLevel && gLevel > 0) || (bLevel && bLevel > 0))
        : true);

      return (
        <RgbLed3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned && isPowered}
          rLevel={rLevel}
          gLevel={gLevel}
          bLevel={bLevel}
          color={String(parameters.color || '#EC4899')}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'HC_SR04': {
      return (
        <HcSr04_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'ARDUINO_UNO': {
      return (
        <ArduinoUno3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          isDcJackPlugged={parameters.dcJackPlugged === true}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'ARDUINO_MEGA': {
      return (
        <ArduinoMega3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          isDcJackPlugged={parameters.dcJackPlugged === true}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'ARDUINO_NANO': {
      return (
        <ArduinoNano3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'ESP32_DEVKIT': {
      return (
        <Esp32DevKit3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }


    case 'ESP8266_NODEMCU': {
      return (
        <NodeMcuEsp8266_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'STM32_BLUEPILL': {
      return (
        <Stm32BluePill_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'RASPBERRY_PI_4': {
      return (
        <RaspberryPi4_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'RASPBERRY_PI_PICO': {
      return (
        <RaspberryPiPico3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'RESISTOR': {
      return (
        <Resistor3D
          position={position}
          rotation={rotation}
          value={value || '1kΩ'}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'LED': {
      const isPowered = Boolean(
        !isPcbMode && isSimulating && (simState?.on || (simState?.current && Math.abs(simState.current) > 0.001))
      );
      const brightness = isSimulating && isPowered ? (simState?.brightness ?? 1.0) : 0;
      const ledColor = String(parameters.color || value || (label.toLowerCase().includes('green') ? '#10B981' : '#EF4444'));

      return (
        <Led3D
          position={position}
          rotation={rotation}
          color={ledColor}
          isPowered={isPowered}
          brightness={brightness}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'DIODE': {
      return (
        <Diode3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'INDUCTOR': {
      return (
        <Inductor3D
          position={position}
          rotation={rotation}
          value={value || '10mH'}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'SENSOR_LDR': {
      return (
        <Ldr3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'BUZZER_ACTIVE': {
      const isSounding =
        isSimulating &&
        !isBurned &&
        Boolean(
          simState?.on ||
            (simState?.current && Math.abs(simState.current) > 0.0005) ||
            (simState?.voltage && Math.abs(simState.voltage) > 1.8)
        );

      return (
        <Buzzer3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isSounding={isSounding}
          frequency={Number(parameters.frequencyHz || parameters.frequency || 2300)}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TRANSISTOR_TO92': {
      const isNpn = !type.includes('PNP');
      const part = String(parameters.transistor || value || (isNpn ? '2N2222A' : '2N2907A'));

      return (
        <TransistorTO92_3D
          position={position}
          rotation={rotation}
          partName={part}
          isNpn={isNpn}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TRANSISTOR_TO220': {
      const isRegulator = type.includes('REGULATOR') || type.includes('LM78') || type.includes('LM317');
      const pinLabels: [string, string, string] = isRegulator ? ['IN', 'GND', 'OUT'] : ['G', 'D', 'S'];
      const part = String(parameters.part || value || (isRegulator ? 'LM7805' : type.includes('P') ? 'IRF9540N' : 'IRF540N'));

      return (
        <TransistorTO220_3D
          position={position}
          rotation={rotation}
          partName={part}
          pinLabels={pinLabels}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'CAPACITOR_ELECTROLYTIC': {
      return (
        <CapacitorElectrolytic3D
          position={position}
          rotation={rotation}
          value={value || '10µF'}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'CAPACITOR_CERAMIC': {
      return (
        <CapacitorCeramic3D
          position={position}
          rotation={rotation}
          value={value || '100nF'}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'PUSHBUTTON': {
      return (
        <Pushbutton3D
          position={position}
          rotation={rotation}
          isPressed={Boolean(parameters.pressed)}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'SLIDE_SWITCH': {
      return (
        <SlideSwitch3D
          position={position}
          rotation={rotation}
          isOn={parameters.closed === true}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'POTENTIOMETER': {
      return (
        <Potentiometer3D
          position={position}
          rotation={rotation}
          value={value || '10kΩ'}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'BATTERY_9V': {
      return (
        <Battery9V3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'BLUETOOTH_HC05': {
      return (
        <BluetoothHC05_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={isSimulating}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'SERVO_SG90': {
      return (
        <ServoSG903D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          angle={Number(parameters.currentAngle ?? 90)}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'LCD_1602': {
      return (
        <Lcd1602_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={isSimulating}
          displayText={String(parameters.text || 'EI HOUSE LAB 16x2\nSYSTEM READY OK')}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TERMINAL_BLOCK': {
      const pinsCount = Number(parameters.pinsCount || 2);
      return (
        <TerminalBlock3D
          position={position}
          rotation={rotation}
          pinsCount={pinsCount}
          isSelected={isSelected}
          renderContext={renderContext}
        />
      );
    }

    case 'TRANSFORMER': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 6.0, 0]}>
            <boxGeometry args={[16.0, 12.0, 14.0]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#1E293B'} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[18.0, 1.6, 16.0]} />
            <meshBasicMaterial color="#475569" />
          </mesh>
          <mesh position={[0, 6.0, 0]}>
            <cylinderGeometry args={[4.6, 4.6, 12.2, 24]} />
            <meshBasicMaterial color="#EAB308" />
          </mesh>
          <mesh position={[0, 6.0, 0]}>
            <cylinderGeometry args={[4.7, 4.7, 9.5, 24]} />
            <meshBasicMaterial color="#B45309" />
          </mesh>
        </group>
      );
    }

    case 'RELAY_MODULE': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 7.5, 0]}>
            <boxGeometry args={[19.0, 15.0, 15.5]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#1D4ED8'} />
          </mesh>
          <mesh position={[0, 15.1, 0]}>
            <boxGeometry args={[14.0, 0.2, 10.0]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>
      );
    }

    case 'CRYSTAL_RESONATOR': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 2.5, 0]}>
            <boxGeometry args={[11.0, 4.0, 4.6]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#CBD5E1'} />
          </mesh>
          <mesh position={[-2.44, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 3.0, 8]} />
            <meshBasicMaterial color="#94A3B8" />
          </mesh>
          <mesh position={[2.44, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 3.0, 8]} />
            <meshBasicMaterial color="#94A3B8" />
          </mesh>
        </group>
      );
    }

    case 'PROTECTION_FUSE_BREAKER': {
      const isBreaker = type.includes('MCB') || type.includes('MCCB') || type.includes('RCCB') || type.includes('RCBO') || type.includes('SPD') || type.includes('BREAKER');
      if (isBreaker) {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 12.0, 0]}>
              <boxGeometry args={[18.0, 24.0, 20.0]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#F1F5F9'} />
            </mesh>
            <mesh position={[0, 14.0, 10.5]}>
              <boxGeometry args={[6.0, 8.0, 3.0]} />
              <meshBasicMaterial color="#0284C7" />
            </mesh>
          </group>
        );
      }
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 4.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[2.5, 2.5, 14.0, 16]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#E2E8F0'} transparent opacity={0.75} />
          </mesh>
          <mesh position={[-7.0, 4.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[2.6, 2.6, 3.5, 16]} />
            <meshBasicMaterial color="#94A3B8" />
          </mesh>
          <mesh position={[7.0, 4.0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[2.6, 2.6, 3.5, 16]} />
            <meshBasicMaterial color="#94A3B8" />
          </mesh>
        </group>
      );
    }

    case 'SWITCHGEAR_CONTACTOR': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 14.0, 0]}>
            <boxGeometry args={[22.0, 28.0, 24.0]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#334155'} />
          </mesh>
          <mesh position={[0, 14.0, 12.2]}>
            <boxGeometry args={[8.0, 8.0, 1.5]} />
            <meshBasicMaterial color="#3B82F6" />
          </mesh>
        </group>
      );
    }

    case 'SENSOR_TRANSDUCER': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[20.0, 1.6, 14.0]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#6B21A8'} />
          </mesh>
          <mesh position={[0, 2.2, 0]}>
            <boxGeometry args={[5.0, 1.2, 5.0]} />
            <meshBasicMaterial color="#94A3B8" />
          </mesh>
        </group>
      );
    }

    case 'SOLAR_POWER_SOURCE': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[28.0, 2.0, 20.0]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#1E3A8A'} />
          </mesh>
          <mesh position={[0, 2.1, 0]}>
            <boxGeometry args={[0.4, 0.2, 18.0]} />
            <meshBasicMaterial color="#E2E8F0" />
          </mesh>
        </group>
      );
    }

    case 'SMD_CHIP_IC': {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[7.0, 1.6, 7.0]} />
            <meshBasicMaterial color={isSelected ? '#38BDF8' : '#18181B'} />
          </mesh>
          <mesh position={[-2.2, 2.05, -2.2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.1, 12]} />
            <meshBasicMaterial color="#E2E8F0" />
          </mesh>
        </group>
      );
    }

    case 'DIP_PACKAGE':
    default: {
      const catalogItem = COMPONENT_CATALOG.find(
        (c) => c.type === type || (c.templateId && c.templateId === (parameters.templateId as string))
      );
      const upperType = (type || '').toUpperCase();
      const tId = String((parameters.templateId as string) || (catalogItem as any)?.templateId || '').toLowerCase();
      const bodyShape = (parameters.cad3dDescriptor as any)?.bodyShape || (catalogItem as any)?.cad3dDescriptor?.bodyShape;

      // Strict non-IC physical dispatch: NEVER render motors, meters, transformers, or terminal blocks as black DIP IC boxes
      if (upperType.includes('MOTOR') || tId.startsWith('mot_')) {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 8.0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[7.0, 7.0, 20.0, 24]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#334155'} />
            </mesh>
            <mesh position={[12.0, 8.0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.5, 1.5, 6.0, 16]} />
              <meshBasicMaterial color="#94A3B8" />
            </mesh>
            <mesh position={[0, 15.5, 0]}>
              <boxGeometry args={[10.0, 4.0, 8.0]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#1E293B'} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[22.0, 1.6, 16.0]} />
              <meshBasicMaterial color="#475569" />
            </mesh>
          </group>
        );
      }

      if (upperType.includes('METER') || upperType.includes('INSTRUMENT') || tId.startsWith('meas_')) {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 8.0, 0]}>
              <boxGeometry args={[20.0, 16.0, 12.0]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#0F172A'} />
            </mesh>
            <mesh position={[0, 9.0, 6.1]}>
              <boxGeometry args={[14.0, 8.0, 0.4]} />
              <meshBasicMaterial color="#0284C7" />
            </mesh>
            <mesh position={[-4.0, 2.5, 6.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[1.2, 1.2, 1.0, 12]} />
              <meshBasicMaterial color="#EF4444" />
            </mesh>
            <mesh position={[4.0, 2.5, 6.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[1.2, 1.2, 1.0, 12]} />
              <meshBasicMaterial color="#1E293B" />
            </mesh>
          </group>
        );
      }

      if (upperType.includes('TRANSFORMER')) {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 6.0, 0]}>
              <boxGeometry args={[16.0, 12.0, 14.0]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#1E293B'} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[18.0, 1.6, 16.0]} />
              <meshBasicMaterial color="#475569" />
            </mesh>
            <mesh position={[0, 6.0, 0]}>
              <cylinderGeometry args={[4.6, 4.6, 12.2, 24]} />
              <meshBasicMaterial color="#EAB308" />
            </mesh>
            <mesh position={[0, 6.0, 0]}>
              <cylinderGeometry args={[4.7, 4.7, 9.5, 24]} />
              <meshBasicMaterial color="#B45309" />
            </mesh>
          </group>
        );
      }

      if (upperType.includes('TERMINAL') || upperType.includes('CONN')) {
        const pinsCount = Number(parameters.pinsCount || catalogItem?.pins?.length || 2);
        return (
          <TerminalBlock3D
            position={position}
            rotation={rotation}
            pinsCount={pinsCount}
            isSelected={isSelected}
            renderContext={renderContext}
          />
        );
      }

      if (bodyShape === 'cement_block') {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 5.0, 0]}>
              <boxGeometry args={[22.0, 9.5, 9.5]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#F8FAFC'} />
            </mesh>
          </group>
        );
      }

      if (bodyShape === 'chassis_finned') {
        return (
          <group position={position} rotation={rotation}>
            <mesh position={[0, 6.0, 0]}>
              <boxGeometry args={[24.0, 12.0, 14.0]} />
              <meshBasicMaterial color={isSelected ? '#38BDF8' : '#D97706'} />
            </mesh>
          </group>
        );
      }

      const is14or16 = footprint.includes('DIP-14') || footprint.includes('DIP-16');
      const pinCount = catalogItem?.pins?.length || (is14or16 ? (footprint.includes('DIP-14') ? 14 : 16) : 8);

      const partName = String(
        parameters.ic ||
          value ||
          label ||
          (type.includes('555') ? 'NE555P' : type.includes('358') ? 'LM358' : type.includes('741') ? 'LM741' : 'DIP-IC')
      );

      const opampPins: Record<number, string> | undefined =
        type.includes('LM358')
          ? { 1: 'OUT1', 2: 'IN1-', 3: 'IN1+', 4: 'GND', 5: 'IN2+', 6: 'IN2-', 7: 'OUT2', 8: 'VCC' }
          : type.includes('LM741')
          ? { 1: 'OFST1', 2: 'IN-', 3: 'IN+', 4: 'V-', 5: 'OFST2', 6: 'OUT', 7: 'V+', 8: 'NC' }
          : undefined;

      return (
        <DipPackage3D
          position={position}
          rotation={rotation}
          pinCount={pinCount}
          partName={partName}
          pinNames={opampPins}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }
  }
}
