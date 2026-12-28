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
  | 'DISPLAY_OLED_SSD1306'
  | 'LCD_1602'
  | 'BLUETOOTH_HC05'
  | 'TERMINAL_BLOCK'
  | 'RELAY_MODULE'
  | 'CRYSTAL_RESONATOR'
  | 'PROTECTION_FUSE_BREAKER'
  | 'SWITCHGEAR_CONTACTOR'
  | 'SENSOR_TRANSDUCER'
  | 'SOLAR_POWER_SOURCE'
  | 'SMD_CHIP_IC'
  | 'ELECTRIC_MOTOR'
  | 'MEASURING_INSTRUMENT';

/**
 * Pure helper detecting whether a component uses Surface-Mount Technology (SMD/SMT).
 */
/**
 * Shared guard determining whether a power component should render as the classic upright 9V Alkaline block
 * with top snap studs (`y = 48`) vs a chassis/bench/pack power supply in SensorAndPower3D.
 */
export function isGenuine9VBatteryModel(meta?: {
  type?: string;
  templateId?: string;
  value?: string;
  label?: string;
  model3d?: unknown;
}): boolean {
  const upperT = String(meta?.type || '').toUpperCase().trim();
  const tidLower = String(meta?.templateId || '').toLowerCase().trim();
  const valU = String(meta?.value || '').toUpperCase();
  const lblU = String(meta?.label || '').toUpperCase();
  const m3d = String(meta?.model3d || '').toLowerCase();

  const non9VVoltageRegex = /(?:^|[^0-9.])(?:12|24|5|3\.3|3\.7|3\.9|230|400|1\.5)V\b/;
  const explicitNon9V =
    /(?:^|[^A-Z0-9])(?:18650|21700|CR2032|LIPO|LEAD[\s_-]?ACID|SLA)(?:$|[^A-Z0-9])/.test(`${upperT} ${valU} ${lblU}`) ||
    /\bAA\b/.test(`${valU} ${lblU}`) ||
    upperT === 'BATTERY_AA' ||
    upperT === 'BATTERY_CR2032' ||
    upperT === 'BATTERY_LEAD_ACID' ||
    upperT === 'DC_VOLTAGE' ||
    upperT === 'AC_VOLTAGE' ||
    lblU.includes('18650') ||
    lblU.includes('21700') ||
    lblU.includes('CR2032') ||
    lblU.includes('LIPO') ||
    lblU.includes('LEAD') ||
    /(?:^|[^0-9.])(?:1\.5|12)V\b/.test(lblU) ||
    lblU.includes('SMPS') ||
    lblU.includes('BENCH SUPPLY') ||
    lblU.includes('LAB SUPPLY') ||
    lblU.includes('1-PHASE') ||
    lblU.includes('3-PHASE') ||
    upperT.startsWith('BENCH_') ||
    upperT.startsWith('PSU_') ||
    upperT.includes('POWER_SUPPLY');
  if (explicitNon9V) return false;

  const isExplicit9VIdentity =
    upperT === 'BATTERY_9V' ||
    /(?:^|[_-])9v(?:$|[_-])/.test(tidLower) ||
    (m3d.includes('battery_9v') &&
      (/(?:^|[^0-9.])9V\b/.test(lblU) || lblU.includes('PP3') || lblU.includes('MAIN DC SUPPLY') || !non9VVoltageRegex.test(valU)));
  if (isExplicit9VIdentity) return true;

  if (non9VVoltageRegex.test(valU)) return false;

  return (
    m3d.includes('battery_9v') ||
    (upperT === 'BATTERY' && !tidLower && (/(?:^|[^0-9.])9V\b/.test(valU) || !valU.trim()))
  );
}

export function isSmdComponent(
  rawType: string = '',
  rawFootprint: string = '',
  rawParameters?: Record<string, unknown>
): boolean {
  const mt = String(rawParameters?.mountingType || '').toUpperCase();
  const pt = String(rawParameters?.packageType || '').toUpperCase();
  if (mt === 'SMD' || pt === 'SMD') return true;
  if (mt === 'CHASSIS' || pt === 'CHASSIS' || mt === 'PANEL_DIN' || mt === 'BOARD_OFFBOARD') return false;
  if (mt === 'THT' || pt === 'THT') {
    const fp = (rawFootprint || '').toUpperCase();
    if (!fp) return false;
  }

  const fp = (rawFootprint || '').toUpperCase();
  const tid = String(rawParameters?.templateId || '').toUpperCase();
  const bs = String(rawParameters?.bodyShape || '').toLowerCase();
  if (bs === 'smd_chip') return true;
  if (rawFootprint && fp.includes('THT')) return false;

  const smdPattern =
    /(^|[:_-])(SMD|SMT|0201|0402|0603|0805|1206|1210|1812|2010|2512|MELF|SOT-\d+|SOT(?:23|89|223|323|363|523|663|723)\b|SOD-?\d+|SOIC-?\d*|SOP-?\d*|SSOP-?\d*|TSSOP-?\d*|MSOP-?\d*|QFN-?\d*|DFN-?\d*|LQFP-?\d*|TQFP-?\d*|PQFP|BGA-?\d*|LGA-?\d*|PLCC-?\d*|SMA\b|SMB\b|SMC\b|DO-214|DPAK|D2PAK|TO-252|TO-263|5050|3528|2835|WS2812|FPC_)/i;
  if (smdPattern.test(fp) || /_SMD\b|SMD_/.test(rawType.toUpperCase()) || tid.includes('_SMD')) {
    return true;
  }
  return false;
}

/**
 * High-precision canonical 3D model resolver.
 * Guarantees 100% compatibility with all 39 Canonical3DModelType buckets while eliminating
 * false fallbacks across Categories 01-17.
 */
export function resolve3DModelType(
  rawType: string = '',
  rawFootprint: string = '',
  rawParameters?: Record<string, unknown>
): Canonical3DModelType {
  const type = (rawType || '').toUpperCase().trim();
  const fp = (rawFootprint || '').toUpperCase().trim();
  const model3d = String(rawParameters?.model3d || '').toLowerCase().trim();
  const tid = String(rawParameters?.templateId || '').toLowerCase().trim();
  const isSmd = isSmdComponent(rawType, rawFootprint, rawParameters);

  // 1. RGB LED (Strict Priority before single-color LED)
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

  // 1b. Optoelectronic & Graphic Displays (OLED distinct first, then TFT/LCD/7-Seg/Dot Matrix)
  const isOledGraphicDisplay =
    !type.endsWith('_IC') &&
    !type.includes('_IC_') &&
    !type.startsWith('METER_') &&
    (type.includes('OLED') ||
      fp.includes('OLED') ||
      model3d.includes('oled'));
  if (isOledGraphicDisplay) {
    return 'DISPLAY_OLED_SSD1306';
  }

  const isGraphicDisplay =
    !type.endsWith('_IC') &&
    !type.includes('_IC_') &&
    !type.startsWith('METER_') &&
    !type.includes('OPTICAL_SENSOR') &&
    type !== 'IR_EMITTER' &&
    (type.includes('LCD') ||
      type.includes('1602') ||
      type.includes('DISPLAY') ||
      type.includes('OLED') ||
      type.includes('TFT') ||
      type.includes('EPAPER') ||
      type.includes('TOUCH_PANEL') ||
      fp.includes('LCD') ||
      fp.includes('7SEG') ||
      fp.includes('DOTMATRIX') ||
      fp.includes('BARGRAPH') ||
      fp.includes('TFT_SPI') ||
      fp.includes('OLED_I2C') ||
      model3d.includes('lcd'));
  if (isGraphicDisplay) {
    return 'LCD_1602';
  }

  // 2. HC-SR04 Ultrasonic Sonar Module
  const isNonSonarOverride =
    type.includes('MPU') ||
    type.includes('MQ') ||
    type.includes('GAS') ||
    type.includes('IMU') ||
    type.includes('OLED');
  if (
    !isNonSonarOverride &&
    (type.includes('SR04') ||
      type.includes('ULTRASONIC') ||
      type === 'HC_SR04' ||
      type === 'SENSOR_ULTRASONIC' ||
      fp.includes('HCSR04') ||
      fp.includes('MODULE-HCSR04') ||
      model3d === 'hcsr04_ultrasonic' ||
      model3d === 'sensor_ultrasonic_hc_sr04' ||
      model3d.includes('sr04'))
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

  // 5. Servo SG90 (Hobby micro servo ONLY; industrial IEC AC Servo Motors go to ELECTRIC_MOTOR)
  if (
    (type === 'SERVO_SG90' ||
      type === 'ACTUATOR_SERVO_SG90' ||
      type === 'SERVO' ||
      fp.includes('SG90') ||
      model3d.includes('servo')) &&
    !fp.startsWith('MOTOR_') &&
    !tid.startsWith('mot_')
  ) {
    return 'SERVO_SG90';
  }

  // 5b. Electric Motors & Drives (Strict Priority before Capacitor/Switch/Terminal/DIP)
  if (
    ((type.startsWith('MOTOR_') ||
      type === 'ACTUATOR_DC_MOTOR' ||
      type === 'ACTUATOR_DC_FAN' ||
      type === 'ACTUATOR_STEPPER_NEMA17' ||
      type.includes('DC_MOTOR') ||
      type.includes('DC_FAN')) &&
      !type.includes('DRIVER')) ||
    type.startsWith('STEPPER_') ||
    (type.includes('STEPPER') && !type.includes('DRIVER')) ||
    type.startsWith('GEAR_MOTOR') ||
    type.startsWith('BRAKE_MOTOR') ||
    type.startsWith('DRIVE_') ||
    type === 'SERVO_MOTOR' ||
    type === 'GENERATOR' ||
    type.startsWith('GENERATOR_') ||
    type.includes('LINEAR_ACTUATOR') ||
    fp.startsWith('MOTOR_')
  ) {
    return 'ELECTRIC_MOTOR';
  }

  // 5c. Electrical Measuring Instruments & Function Generators
  if (
    type.startsWith('METER_') ||
    type.includes('MULTIMETER') ||
    type.includes('OSCILLOSCOPE') ||
    type.includes('SIGNAL_GEN') ||
    type.includes('FUNCTION_GEN') ||
    type.includes('VOLTMETER') ||
    type.includes('AMMETER') ||
    fp.startsWith('METER_')
  ) {
    return 'MEASURING_INSTRUMENT';
  }

  // 5d. Dedicated ICs (TO-220-3/5 regulators/audio ICs -> TRANSISTOR_TO220; SMD ICs -> SMD_CHIP_IC; THT DIP -> DIP_PACKAGE)
  if (type.endsWith('_IC') || type.includes('_IC_')) {
    if (isSmd) {
      return 'SMD_CHIP_IC';
    }
    if (fp.includes('TO-220') || fp.includes('TO-247') || fp.includes('TO-264') || fp.includes('TO-126') || fp.includes('TO-225')) {
      return 'TRANSISTOR_TO220';
    }
    return 'DIP_PACKAGE';
  }

  // 5d-bis. Solar / Fuel Cell / Energy Harvester (checked BEFORE Industrial Switchgear so HARVESTER_ELECTROMAGNETIC isn't caught by ELECTROMAGNET)
  if (type.includes('SOLAR') || type.includes('FUEL_CELL') || type.includes('HARVESTER')) {
    return 'SOLAR_POWER_SOURCE';
  }

  // 5e. Industrial Switchgear, Controlgear & Actuators (Solenoids/Haptic/Electromagnets/Contactors)
  if (
    type.startsWith('CONTACTOR') ||
    type.startsWith('STARTER') ||
    type.startsWith('SOFTSTARTER') ||
    type.startsWith('SOFT_STARTER') ||
    type.startsWith('VFD') ||
    type.startsWith('ISOLATOR') ||
    type.includes('ISOLATOR') ||
    type.startsWith('CHANGEOVER') ||
    type.includes('CHANGEOVER') ||
    type.startsWith('ATS') ||
    type.startsWith('STS') ||
    type.startsWith('CAM_SWITCH') ||
    type.startsWith('AUX_CONTACT') ||
    type.includes('AUXILIARY_CONTACT') ||
    type.startsWith('AUX_TIMER') ||
    type.startsWith('PILOT_') ||
    type.includes('PILOT_LAMP') ||
    type.startsWith('PLC_') ||
    type.startsWith('CONTROL_STATION') ||
    type.startsWith('PENDANT_STATION') ||
    type.startsWith('POWER_DISTRIBUTION') ||
    type.startsWith('PSU_DIN') ||
    type.startsWith('PSU_') ||
    type.startsWith('OVERLOAD_') ||
    type.startsWith('SAFETY_') ||
    type.includes('ESTOP') ||
    type.includes('EMERGENCY_STOP') ||
    type.startsWith('SWITCHGEAR_') ||
    type.startsWith('KEY_SELECTOR') ||
    type.includes('SOLENOID') ||
    type.includes('ELECTROMAGNET') ||
    type.includes('HAPTIC') ||
    fp.startsWith('OVERLOAD_') ||
    fp.startsWith('PSU_')
  ) {
    return 'SWITCHGEAR_CONTACTOR';
  }

  // 5e-bis. Optocouplers & Solid-State PhotoMOS Relays in DIP/SOP packages
  if (type === 'SOLID_STATE_RELAY' || type === 'OPTOCOUPLER') {
    if (isSmd || fp.includes('SOP') || fp.includes('SOIC')) {
      return 'SMD_CHIP_IC';
    }
    if (fp.includes('DIP')) {
      return 'DIP_PACKAGE';
    }
    return 'RELAY_MODULE';
  }

  // 5e-ter. Relays (both RELAY_*, SSR_* and ACTUATOR_RELAY_*)
  if (type.startsWith('RELAY_') || type.startsWith('SSR_') || type.includes('RELAY')) {
    return 'RELAY_MODULE';
  }

  // 5f. Protection Devices
  if (
    type.startsWith('PROTECTION_') ||
    type.startsWith('FUSE') ||
    type.startsWith('PPTC') ||
    type.startsWith('TVS') ||
    type.startsWith('MOV') ||
    type.startsWith('GDT') ||
    type.startsWith('ESD') ||
    type.startsWith('TCO') ||
    type.startsWith('THERMAL_CUTOFF') ||
    type.startsWith('THERMAL_SWITCH') ||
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

  // 5g. Solar / Fuel Cell / Energy Harvester
  if (type.includes('SOLAR') || type.includes('FUEL_CELL') || type.includes('HARVESTER')) {
    return 'SOLAR_POWER_SOURCE';
  }

  // 6. Optoelectronic & Graphic Displays handled by `isGraphicDisplay` in section 1b above.

  // 7. Buzzer / Piezo / Speaker
  if (type.includes('BUZZER') || type.includes('PIEZO') || type.includes('SPEAKER') || fp.includes('BUZZER') || model3d.includes('buzzer')) {
    return 'BUZZER_ACTIVE';
  }

  // 8. LDR / Photoresistor (Checked before generic SENSOR_TRANSDUCER)
  if (type.includes('LDR') || type.includes('PHOTORESISTOR') || fp.includes('LDR') || model3d.includes('ldr')) {
    return 'SENSOR_LDR';
  }

  // 8a. Crystals & Oscillators (Checked BEFORE Capacitor/Diode fallback so CRYSTAL_RTC resolves to CRYSTAL_RESONATOR)
  if (type.includes('CRYSTAL') || type.includes('OSCILLATOR') || fp.includes('CRYSTAL') || fp.includes('HC49')) {
    return 'CRYSTAL_RESONATOR';
  }

  // 8b. Sensors, Transducers, RF Modules, Thermals & Encoders (Checked BEFORE Diode/Resistor/Capacitor so SENSOR_LM35 etc. never fall back to glass diodes)
  if (
    type.startsWith('SENSOR_') ||
    type === 'SENSOR' ||
    type.includes('TRANSDUCER') ||
    type.includes('OPTICAL_SENSOR') ||
    type.includes('OPTICAL_TRANSCEIVER') ||
    type.includes('THERMISTOR') ||
    type.includes('PELTIER') ||
    type.includes('HEATSINK') ||
    type.includes('MODULE_NRF24') ||
    type.includes('MODULE_LORA') ||
    type.includes('MODULE_WIFI') ||
    type.includes('MODULE_ESP01') ||
    type.includes('ANTENNA') ||
    type.includes('ENCODER') ||
    type.startsWith('KEYPAD_') ||
    fp.includes('SENSOR') ||
    fp.includes('LOADCELL') ||
    fp.includes('SFP')
  ) {
    return 'SENSOR_TRANSDUCER';
  }

  // 9. Standard LED / Laser Diode / Opto Emitter
  if (type.includes('LED') || type === 'LASER_DIODE' || type === 'IR_EMITTER' || fp.includes('LED') || fp.includes('LASER') || model3d.includes('led')) {
    return 'LED';
  }

  // 10. Resistor (never intercept capacitors, inductors, diodes, thyristors, or transistors)
  if (
    type.includes('RESISTOR') ||
    model3d.includes('resistor') ||
    (!type.includes('CAPACITOR') &&
      !type.includes('INDUCTOR') &&
      !type.includes('CHOKE') &&
      !type.includes('DIODE') &&
      !type.includes('DIAC') &&
      !type.includes('SIDAC') &&
      !type.includes('THYRISTOR') &&
      !type.includes('BJT') &&
      !type.includes('TRANSISTOR') &&
      !type.includes('IR_EMITTER') &&
      !type.includes('SWITCH') &&
      !type.includes('SENSOR') &&
      !type.includes('ANTENNA') &&
      !fp.includes('COAXIAL') &&
      (fp.includes('AXIAL') || fp.includes('R_AXIAL') || fp.includes('RES_')))
  ) {
    return 'RESISTOR';
  }

  // 11. Potentiometer / Trimmer
  if (type.includes('POTENTIOMETER') || type.includes('POT') || type.includes('TRIMMER') || fp.includes('POT')) {
    return 'POTENTIOMETER';
  }

  // 12. Inductor / Choke / Sine-Wave Filter Reactor / Ferrite Bead (Checked BEFORE Transformer so EI48 filter reactors render as 3-phase/toroid reactors)
  if (
    !type.includes('TRANSFORMER') &&
    (type.includes('INDUCTOR') ||
      type.includes('CHOKE') ||
      type.includes('COIL') ||
      type.includes('REACTOR') ||
      type.includes('FERRITE_BEAD') ||
      tid.startsWith('ind_') ||
      tid.startsWith('chk_') ||
      tid.startsWith('rct_') ||
      tid.startsWith('geom_') ||
      fp.includes('INDUCTOR') ||
      fp.includes('CMC') ||
      model3d.includes('inductor'))
  ) {
    return 'INDUCTOR';
  }

  // 13. Transformer (Never intercept trans_01..trans_29 transistors/IGBTs/MOSFETs from 05-transistors.ts)
  const isSemiconductorFamily =
    type.includes('IGBT') ||
    type.includes('MOSFET') ||
    type.includes('BJT') ||
    type.includes('JFET') ||
    type.includes('UJT') ||
    type === 'PUT' ||
    type.includes('TRANSISTOR') ||
    type === 'SCR' ||
    type.includes('THYRISTOR') ||
    type.includes('TRIAC');
  const isTransformerTid = /^trans_(?!\d)/i.test(tid);
  if (
    !isSemiconductorFamily &&
    ((type.includes('TRANSFORMER') && !type.includes('RELAY_DIFF')) ||
      isTransformerTid ||
      fp.includes('TRANSFORMER') ||
      fp.includes('EI30') ||
      fp.includes('EI48') ||
      fp.includes('EFD25') ||
      model3d.includes('transformer'))
  ) {
    return 'TRANSFORMER';
  }

  // 13. Diode / Rectifier / DIAC / SIDAC (TO-220/TO-247 power diodes -> TO220; multi-pin SOT/TSSOP arrays -> SMD_CHIP_IC)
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
    if (fp.includes('TO-220') || fp.includes('TO-247') || fp.includes('TO-264')) {
      return 'TRANSISTOR_TO220';
    }
    if (fp.includes('SOT-') || fp.includes('TSSOP') || fp.includes('SOIC') || fp.includes('DFN')) {
      return 'SMD_CHIP_IC';
    }
    return 'DIODE';
  }

  // 14. Legacy Inductor check (handled in step 12 above)

  // 15 & 16. Discrete Semiconductors (SMD SOT-23/SOT-89/SOT-223/DPAK/D2PAK -> SMD_CHIP_IC; THT Power -> TO220; THT Small -> TO92)
  const isDiscreteSemi =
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
    type.includes('BC547');

  if (isDiscreteSemi) {
    if (isSmd || fp.includes('SOT-') || fp.includes('DPAK') || fp.includes('D2PAK') || fp.includes('TO-252') || fp.includes('TO-263')) {
      return 'SMD_CHIP_IC';
    }
    if (fp.includes('DIP')) {
      return 'DIP_PACKAGE';
    }
    if (fp.includes('TO-92') || fp.includes('TO-18')) {
      return 'TRANSISTOR_TO92';
    }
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
      type.includes('REGULATOR') ||
      type.includes('LM78') ||
      type.includes('LM317') ||
      type.includes('IRF') ||
      fp.includes('TO-220') ||
      fp.includes('TO-247') ||
      fp.includes('TO-264') ||
      fp.includes('TO-126') ||
      fp.includes('TO-225') ||
      fp.includes('SCR_MODULE') ||
      model3d.includes('to220')
    ) {
      return 'TRANSISTOR_TO220';
    }
    return 'TRANSISTOR_TO92';
  }

  // 17. Capacitors (Pol. Electrolytic/Supercap/Tantalum Can vs Ceramic/Film/MLCC Non-Polarized)
  // Note: Battery-packaged supercapacitors (BATTERY_18650 / BATTERY_PACK / BATTERY_COIN) route to BATTERY_9V holder hardware.
  if (
    !fp.startsWith('BATTERY') &&
    (type.includes('ELECTROLYTIC') ||
      type.includes('SUPERCAP') ||
      type.includes('TANTALUM') ||
      fp.includes('CP_') ||
      fp.includes('ELECTROLYTIC') ||
      Boolean(rawParameters?.polarized) ||
      model3d.includes('electrolytic'))
  ) {
    return 'CAPACITOR_ELECTROLYTIC';
  }
  if (!fp.startsWith('BATTERY') && (type.includes('CAPACITOR') || fp.includes('CAP') || fp.includes('C_DISC') || fp.includes('C_RADIAL') || fp.includes('C_AXIAL') || model3d.includes('ceramic') || model3d.includes('cap'))) {
    return 'CAPACITOR_CERAMIC';
  }

  // 17b. Power Sources, Batteries, DC Rails & 1-Phase/3-Phase AC Mains Supplies (Strict Priority before Connector PinHeader)
  if (
    !type.startsWith('CONN_') &&
    !type.startsWith('HEADER_') &&
    !type.includes('TERMINAL') &&
    !type.includes('CONNECTOR') &&
    !type.includes('REGULATOR') &&
    !type.includes('DRIVER') &&
    !type.endsWith('_IC') &&
    !type.includes('_IC_') &&
    (type.includes('BATTERY') ||
      type.includes('VOLTAGE') ||
      type.includes('SUPPLY') ||
      type.includes('DC_SOURCE') ||
      type.startsWith('AC_MAINS') ||
      type.startsWith('AC_SOURCE') ||
      type.startsWith('THREE_PHASE_SUPPLY') ||
      type.startsWith('3PHASE_SUPPLY') ||
      type.startsWith('POWER_SOURCE') ||
      type.startsWith('POWER_SUPPLY') ||
      type.startsWith('DC_SUPPLY') ||
      type.startsWith('DCDC_') ||
      type.startsWith('BENCH_SUPPLY') ||
      type.startsWith('SIM_') ||
      type.startsWith('TEST_EQUIP_') ||
      fp.startsWith('BATTERY'))
  ) {
    return 'BATTERY_9V';
  }

  // 18. Explicit Connectors & Terminal Blocks (generic PinHeader fallback deferred until after Sensors/Switches/Modules)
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
    fp.includes('FPC_')
  ) {
    return 'TERMINAL_BLOCK';
  }

  // 19. Crystals & Oscillators
  if (type.includes('CRYSTAL') || type.includes('OSCILLATOR') || fp.includes('CRYSTAL') || fp.includes('HC49')) {
    return 'CRYSTAL_RESONATOR';
  }

  // 20. Sensors, Transducers, RF Transceivers, Keypads & Thermal Modules
  if (
    type.startsWith('SENSOR_') ||
    type === 'SENSOR' ||
    type.includes('TRANSDUCER') ||
    type.includes('OPTICAL_SENSOR') ||
    type.includes('OPTICAL_TRANSCEIVER') ||
    type.includes('THERMISTOR') ||
    type.includes('PELTIER') ||
    type.includes('HEATSINK') ||
    type.includes('MODULE_NRF24') ||
    type.includes('MODULE_LORA') ||
    type.includes('MODULE_WIFI') ||
    type.includes('MODULE_ESP01') ||
    type.includes('ANTENNA') ||
    type.includes('ENCODER') ||
    type.startsWith('KEYPAD_') ||
    fp.includes('SENSOR') ||
    fp.includes('LOADCELL') ||
    fp.includes('SFP')
  ) {
    return 'SENSOR_TRANSDUCER';
  }

  // 21. Power Sources & Batteries
  if (
    type.includes('BATTERY') ||
    type.includes('VOLTAGE') ||
    type.includes('SUPPLY') ||
    type.includes('DC_SOURCE') ||
    type.startsWith('POWER_SOURCE') ||
    type.startsWith('DCDC_') ||
    type.startsWith('BENCH_SUPPLY') ||
    type.startsWith('SIM_') ||
    type.startsWith('TEST_EQUIP_') ||
    fp.startsWith('BATTERY')
  ) {
    return 'BATTERY_9V';
  }

  // 22. Buttons & Switches (Slide/Toggle/Rocker checked BEFORE fp.includes('BUTTON') because KiCad lib is Button_Switch_THT:SW_Slide...)
  if (type.includes('SLIDE') || fp.includes('SLIDE')) {
    return 'SLIDE_SWITCH';
  }
  if (
    type.includes('BUTTON') ||
    type.includes('PUSH') ||
    type.includes('TACT') ||
    type.includes('VANDAL') ||
    fp.includes('SW_PUSH') ||
    fp.includes('SW_TACT') ||
    fp.includes('BUTTON')
  ) {
    return 'PUSHBUTTON';
  }
  if (type.includes('SWITCH') || fp.startsWith('SW_')) {
    return 'SLIDE_SWITCH';
  }

  // 22b. Integrated Circuit / DIP / Amplifier Module (before generic PinHeader fallback)
  if (
    type.includes('IC') ||
    type.includes('TIMER') ||
    type.includes('555') ||
    type.includes('OPAMP') ||
    type.includes('COMPARATOR') ||
    type.includes('LOGIC') ||
    type.includes('GATE') ||
    type.includes('DRIVER') ||
    type.startsWith('AMPLIFIER') ||
    type.startsWith('MCU_') ||
    type.startsWith('MPU_') ||
    type === 'WIRELESS_MCU' ||
    type === 'DSC' ||
    type === 'DSP' ||
    type === 'GPU_NPU' ||
    type === 'CPLD' ||
    type === 'FPGA' ||
    type === 'SOC_FPGA' ||
    fp.includes('DIP')
  ) {
    return isSmd ? 'SMD_CHIP_IC' : 'DIP_PACKAGE';
  }

  // 23. Generic Pin-Header Connectors (only after Sensors, Modules, Buttons, Switches & ICs are handled)
  if (fp.includes('PINHEADER')) {
    return 'TERMINAL_BLOCK';
  }

  // 24. Remaining SMD Packages (SOIC, QFN, LQFP, TQFP, BGA, LGA, TSSOP, MSOP, SOT)
  if (isSmd) {
    return 'SMD_CHIP_IC';
  }

  return 'DIP_PACKAGE';
}


export interface Component3DMeta {
  footprint?: string;
  mountingType?: string;
  packageType?: string;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  parameters?: Record<string, unknown>;
  templateId?: string;
  value?: string;
  label?: string;
  partNumber?: string;
}

/**
 * Extracts a crisp, short hardware marking string for silkscreen/laser printing
 * on 3D component bodies across Categories 01-17.
 */
export function resolve3DPartMarking(
  rawType: string = '',
  value: string = '',
  label: string = '',
  parameters?: Record<string, unknown>
): string {
  const explicit =
    (typeof parameters?.markingText === 'string' && parameters.markingText) ||
    (typeof parameters?.partNumber === 'string' && parameters.partNumber) ||
    (typeof parameters?.ic === 'string' && parameters.ic) ||
    (typeof parameters?.part === 'string' && parameters.part) ||
    (typeof parameters?.transistor === 'string' && parameters.transistor);

  if (explicit && explicit.trim().length > 0 && explicit.trim().length <= 16) {
    return explicit.trim().toUpperCase();
  }
  const cleanVal = (value || '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanVal && cleanVal.length <= 14) return cleanVal.toUpperCase();
  if (explicit) return explicit.trim().split(/\s+/)[0].slice(0, 14).toUpperCase();
  const cleanLabel = (label || rawType || 'COMP').replace(/#\d+$/, '').trim();
  const skipWords = new Set(['ELECTRONIC', 'MANUAL', 'INDUSTRIAL', 'STANDARD', 'MINIATURE', 'COMPACT', 'GENERAL']);
  const words = cleanLabel.toUpperCase().split(/\s+/).filter(Boolean);
  const meaningful = words.find((w) => !skipWords.has(w)) || words[0] || 'COMP';
  return meaningful.slice(0, 14);
}

/**
 * Computes exact 3D local pin coordinates for any component (taxonomy or custom)
 * so visual leads, InteractivePinTerminals, 3D wires, and breadboard holes match 1:1.
 */
export function getDynamicTaxonomyPins3D(
  rawType: string,
  meta?: Component3DMeta
): Array<{ id: string; label: string; x: number; y: number; z: number }> | null {
  const pins = meta?.pins;
  if (!pins || pins.length === 0) return null;

  const model = resolve3DModelType(rawType, meta?.footprint || '', {
    ...(meta?.parameters || {}),
    ...(meta?.templateId ? { templateId: meta.templateId } : {}),
    ...(meta?.mountingType ? { mountingType: meta.mountingType } : {}),
    ...(meta?.packageType ? { packageType: meta.packageType } : {}),
  });
  const upperType = (rawType || '').toUpperCase();
  const fp = (meta?.footprint || '').toUpperCase();
  const isSmd = isSmdComponent(rawType, meta?.footprint || '', {
    ...(meta?.parameters || {}),
    ...(meta?.mountingType ? { mountingType: meta.mountingType } : {}),
    ...(meta?.packageType ? { packageType: meta.packageType } : {}),
  });

  // 1. SMD Chips & Discretes: metal pads/leads flush near PCB top surface (y = 0.25mm)
  if (isSmd) {
    const n = pins.length;
    if (n === 2) {
      const span = fp.includes('0402') ? 1.0 : fp.includes('0603') ? 1.5 : fp.includes('1206') ? 3.0 : fp.includes('2512') ? 5.6 : fp.includes('SMA') ? 4.2 : fp.includes('SMC') ? 6.6 : 2.1;
      const half = span / 2;
      return [
        { id: pins[0].id, label: pins[0].name || pins[0].id, x: -half, y: 0.35, z: 0 },
        { id: pins[1].id, label: pins[1].name || pins[1].id, x: half, y: 0.35, z: 0 },
      ];
    }
    if (n === 3) {
      if (fp.includes('DPAK') || fp.includes('TO-252') || fp.includes('TO-263') || fp.includes('D2PAK') || fp.includes('SOT-223')) {
        return [
          { id: pins[0].id, label: pins[0].name || pins[0].id, x: -2.28, y: 0.3, z: 3.1 },
          { id: pins[1].id, label: pins[1].name || pins[1].id, x: 0, y: 0.3, z: -2.8 },
          { id: pins[2].id, label: pins[2].name || pins[2].id, x: 2.28, y: 0.3, z: 3.1 },
        ];
      }
      return [
        { id: pins[0].id, label: pins[0].name || pins[0].id, x: -0.95, y: 0.25, z: 1.1 },
        { id: pins[1].id, label: pins[1].name || pins[1].id, x: 0.95, y: 0.25, z: 1.1 },
        { id: pins[2].id, label: pins[2].name || pins[2].id, x: 0, y: 0.25, z: -1.1 },
      ];
    }
    const isTwoRowSmd =
      fp.includes('SOIC') ||
      fp.includes('SOP') ||
      fp.includes('TSSOP') ||
      fp.includes('MSOP') ||
      fp.includes('SSOP') ||
      fp.includes('SOT-23-5') ||
      fp.includes('SOT-23-6');
    if (n >= 4 && (fp.includes('QFP') || fp.includes('QFN') || fp.includes('BGA') || fp.includes('LGA') || fp.includes('PLCC') || (n >= 24 && !isTwoRowSmd))) {
      // Quad 4-sided perimeter placement: JEDEC CCW starting at Top-Right -> Top-Left -> Bottom-Left -> Bottom-Right
      const perSide = Math.max(4, Math.ceil(n / 4));
      const pitch = Math.min(1.0, Math.max(0.75, 11.2 / Math.max(perSide, 4)));
      const bodySide = Math.max(5.6, (perSide - 1) * pitch + 1.8);
      const halfSide = bodySide / 2 + 1.15;
      return pins.map((p, idx) => {
        const side = Math.min(3, Math.floor(idx / perSide));
        const posInSide = idx % perSide;
        const offset = -((perSide - 1) * pitch) / 2 + posInSide * pitch;
        let x = 0;
        let z = 0;
        if (side === 0) { x = -offset; z = -halfSide; }
        else if (side === 1) { x = -halfSide; z = offset; }
        else if (side === 2) { x = offset; z = halfSide; }
        else { x = halfSide; z = -offset; }
        return { id: p.id, label: p.name || p.id, x, y: 0.25, z };
      });
    }
    // SOIC / SOP / TSSOP / MSOP / SOT-23-5/6 dual-row gullwing (JEDEC CCW: Top-Right 1 -> Top-Left half -> Bottom-Left half+1 -> Bottom-Right N)
    const half = Math.ceil(n / 2);
    const pitch = 1.27;
    const startX = -((half - 1) * pitch) / 2;
    const bodyD = fp.includes('SOT') ? 2.1 : fp.includes('TSSOP') || fp.includes('MSOP') ? 3.8 : 4.2;
    const rowZ = bodyD / 2 + 0.9;
    return pins.map((p, idx) => {
      const isTop = idx < half;
      return {
        id: p.id,
        label: p.name || p.id,
        x: isTop ? -startX - idx * pitch : startX + (idx - half) * pitch,
        y: 0.25,
        z: isTop ? -rowZ : rowZ,
      };
    });
  }

  // 2. Transformers (p1, p2 left primary; s1, s2 right secondary)
  if (model === 'TRANSFORMER' && pins.length >= 4) {
    const startZ = -2.54;
    return pins.map((p, idx) => {
      const isPri = idx < Math.ceil(pins.length / 2);
      const localIdx = isPri ? idx : idx - Math.ceil(pins.length / 2);
      return {
        id: p.id,
        label: p.name || p.id,
        x: isPri ? -5.08 : 5.08,
        y: 0,
        z: startZ + localIdx * 5.08,
      };
    });
  }

  // 3. Electric Motors (Chassis/DIN: top terminal box lugs at y = 17.5, top-left-to-right)
  if (model === 'ELECTRIC_MOTOR') {
    const isStepper = upperType.includes('STEPPER') || upperType.includes('NEMA');
    if (isStepper && pins.length === 4) {
      const startX = -((pins.length - 1) * 2.54) / 2;
      return pins.map((p, idx) => ({
        id: p.id,
        label: p.name || p.id,
        x: startX + idx * 2.54,
        y: 17.5,
        z: 6.5,
      }));
    }
    if (pins.length === 6) {
      // 2x3 IEC motor terminal block (Top row: U1, V1, W1 left-to-right; Bottom row: U2, V2, W2 left-to-right)
      return pins.map((p, idx) => ({
        id: p.id,
        label: p.name || p.id,
        x: ((idx % 3) - 1) * 3.0,
        y: 17.5,
        z: idx < 3 ? -2.2 : 2.2,
      }));
    }
    const startX = -((pins.length - 1) * 2.54) / 2;
    return pins.map((p, idx) => ({
      id: p.id,
      label: p.name || p.id,
      x: startX + idx * 2.54,
      y: 17.5,
      z: 0,
    }));
  }

  // 3b. Power Supplies, 12V DC Rails, 1-Phase/3-Phase AC Mains & Batteries
  if (model === 'BATTERY_9V') {
    const isGenuine9V = isGenuine9VBatteryModel({
      type: upperType,
      templateId: meta?.templateId,
      value: meta?.value,
      label: meta?.label,
      model3d: meta?.parameters?.model3d,
    });
    if (isGenuine9V && pins.length === 2) {
      return [
        { id: pins[0].id, label: pins[0].name || pins[0].id, x: -6.5, y: 48.0, z: 0 },
        { id: pins[1].id, label: pins[1].name || pins[1].id, x: 6.5, y: 48.0, z: 0 },
      ];
    }
    const isChassisSupply =
      upperType === 'DC_SUPPLY_12V' ||
      upperType === 'DC_VOLTAGE' ||
      upperType === 'AC_VOLTAGE' ||
      upperType.startsWith('AC_MAINS') ||
      upperType.startsWith('AC_SOURCE') ||
      upperType === 'POWER_SUPPLY_24V' ||
      upperType.startsWith('POWER_SUPPLY') ||
      upperType.includes('SUPPLY') ||
      upperType.includes('PSU') ||
      upperType.includes('LEAD_ACID') ||
      upperType.startsWith('BENCH_SUPPLY') ||
      upperType.startsWith('SIM_') ||
      upperType.startsWith('TEST_EQUIP_') ||
      fp.includes('PSU') ||
      fp.includes('SLA') ||
      meta?.packageType === 'Chassis';
    if (isChassisSupply) {
      if (pins.length === 5) {
        // e.g. POWER_SUPPLY_24V: top row input L,N,PE (-Z), bottom/front row output +24V,0V (+Z) left-to-right
        return pins.map((p, idx) => ({
          id: p.id,
          label: p.name || p.id,
          x: idx < 3 ? (idx - 1) * 4.0 : (idx - 3.5) * 5.08,
          y: 0,
          z: idx < 3 ? -8.2 : 8.2,
        }));
      }
      const step = pins.length > 3 ? 3.8 : 5.08;
      const startX = -((pins.length - 1) * step) / 2;
      return pins.map((p, idx) => ({
        id: p.id,
        label: p.name || p.id,
        x: startX + idx * step,
        y: 0,
        z: 8.2,
      }));
    }
  }

  // 4. Measuring Instruments (front banana jack terminals at z = 6.8, y = 2.5)
  if (model === 'MEASURING_INSTRUMENT') {
    const span = 8.0;
    const startX = -span / 2;
    const step = pins.length > 1 ? span / (pins.length - 1) : 0;
    return pins.map((p, idx) => ({
      id: p.id,
      label: p.name || p.id,
      x: startX + idx * step,
      y: 2.5,
      z: 6.8,
    }));
  }

  // 5. Switchgear / Contactors vs Compact Solenoids & Haptic Coin Actuators
  if (model === 'SWITCHGEAR_CONTACTOR') {
    const isLowActuator =
      upperType.includes('SOLENOID') ||
      upperType.includes('ELECTROMAGNET') ||
      upperType.includes('HAPTIC') ||
      fp.includes('SOLENOID') ||
      fp.includes('COIN_10MM');
    if (isLowActuator) {
      const startX = -((pins.length - 1) * 2.54) / 2;
      return pins.map((p, idx) => ({
        id: p.id,
        label: p.name || p.id,
        x: startX + idx * 2.54,
        y: 0,
        z: 0,
      }));
    }
    const isTopBottomBank =
      upperType.includes('SOFT_STARTER') ||
      upperType.includes('SOFTSTARTER') ||
      upperType.includes('CHANGEOVER') ||
      upperType.includes('VFD');
    if (isTopBottomBank && pins.length >= 4) {
      const topCount = Math.ceil(pins.length / 2);
      const botCount = Math.max(1, pins.length - topCount);
      return pins.map((p, idx) => {
        const isTop = idx < topCount;
        const rowLen = isTop ? topCount : botCount;
        const posInRow = isTop ? idx : idx - topCount;
        const rowStartX = -((rowLen - 1) * 5.08) / 2;
        return {
          id: p.id,
          label: p.name || p.id,
          x: rowStartX + posInRow * 5.08,
          y: fp.includes('PCB') ? 0 : 25.5,
          z: isTop ? -8.5 : 8.5,
        };
      });
    }
    const cols = Math.ceil(pins.length / 2);
    const startX = -((cols - 1) * 5.08) / 2;
    return pins.map((p, idx) => {
      const row = idx % 2 === 0 ? -3.81 : 3.81;
      const col = Math.floor(idx / 2);
      return {
        id: p.id,
        label: p.name || p.id,
        x: startX + col * 5.08,
        y: fp.includes('PCB') ? 0 : 27.5,
        z: row,
      };
    });
  }

  // 5b. DIN MCB / Circuit Breakers (brass terminals at ±5.08, y = 2.0)
  if (model === 'PROTECTION_FUSE_BREAKER' && (upperType.includes('MCB') || upperType.includes('MCCB') || upperType.includes('RCCB') || upperType.includes('RCBO') || upperType.includes('BREAKER') || fp.includes('DIN-MCB'))) {
    const cols = Math.max(1, Math.ceil(pins.length / 2));
    if (pins.length === 2) {
      return [
        { id: pins[0].id, label: pins[0].name || pins[0].id, x: -5.08, y: 2.0, z: 0 },
        { id: pins[1].id, label: pins[1].name || pins[1].id, x: 5.08, y: 2.0, z: 0 },
      ];
    }
    const startX = -((cols - 1) * 2.54) / 2;
    return pins.map((p, idx) => ({
      id: p.id,
      label: p.name || p.id,
      x: startX + Math.floor(idx / 2) * 2.54,
      y: 2.0,
      z: idx % 2 === 0 ? -2.54 : 2.54,
    }));
  }

  // 5c. TO-220-2/3/4/5 / TO-247-3/4 Power Transistors, 4-Pin Kelvin IGBTs/SiC FETs & Power ICs (2.54mm grid)
  if (model === 'TRANSISTOR_TO220' && pins.length >= 2 && pins.length <= 5) {
    if (pins.length === 2) {
      return [
        { id: pins[0].id, label: pins[0].name || pins[0].id, x: -2.54, y: 0, z: 0 },
        { id: pins[1].id, label: pins[1].name || pins[1].id, x: 2.54, y: 0, z: 0 },
      ];
    }
    const startX = -((pins.length - 1) * 2.54) / 2;
    return pins.map((p, idx) => ({
      id: p.id,
      label: p.name || p.id,
      x: Math.round((startX + idx * 2.54) * 100) / 100,
      y: 0,
      z: 0,
    }));
  }

  // 6. DIP Packages, DIP Switches & DIP Optocouplers / SSRs (4..40 pins straddling 2.54mm breadboard ravine)
  if (
    (model === 'DIP_PACKAGE' || (model === 'SLIDE_SWITCH' && (upperType.includes('DIP') || fp.includes('DIP')))) &&
    pins.length >= 4 &&
    pins.length % 2 === 0 &&
    !fp.includes('TO-') &&
    !fp.includes('SIP') &&
    !fp.includes('SINGLE')
  ) {
    const half = pins.length / 2;
    const startX = -((half - 1) * 2.54) / 2;
    const wide =
      fp.includes('15.24') ||
      fp.includes('600') ||
      fp.includes('DIP-40') ||
      (fp.includes('DIP-28') && !fp.includes('7.62') && upperType.includes('MCU'));
    const rowZ = wide ? 7.62 : 3.81;
    return pins.map((p, idx) => {
      const isTop = idx < half;
      const lx = isTop ? -startX - idx * 2.54 : startX + (idx - half) * 2.54;
      const lz = isTop ? -rowZ : rowZ;
      return { id: p.id, label: p.name || p.id, x: lx, y: 0, z: lz };
    });
  }

  // 7. 7-Segment DIP-10 / Matrix Displays (straddling z = ±3.81 if DIP10/14/16, else 1-row 2.54mm at y=0)
  if (model === 'LCD_1602' && fp.includes('DIP') && pins.length >= 8 && pins.length % 2 === 0) {
    const half = pins.length / 2;
    const startX = -((half - 1) * 2.54) / 2;
    return pins.map((p, idx) => {
      const isTop = idx < half;
      const lx = isTop ? -startX - idx * 2.54 : startX + (idx - half) * 2.54;
      return { id: p.id, label: p.name || p.id, x: lx, y: 0, z: isTop ? -3.81 : 3.81 };
    });
  }

  // 8. Pushbutton / Tactile Switch 4-pin THT square
  if (model === 'PUSHBUTTON' && pins.length === 4) {
    return [
      { id: pins[0].id, label: pins[0].name || pins[0].id, x: -2.54, y: 0, z: -2.54 },
      { id: pins[1].id, label: pins[1].name || pins[1].id, x: 2.54, y: 0, z: -2.54 },
      { id: pins[2].id, label: pins[2].name || pins[2].id, x: -2.54, y: 0, z: 2.54 },
      { id: pins[3].id, label: pins[3].name || pins[3].id, x: 2.54, y: 0, z: 2.54 },
    ];
  }

  // 9. Standard 2-pin THT Axial vs Radial
  if (pins.length === 2) {
    const isAxial =
      (model === 'RESISTOR' && !fp.includes('DISC') && !fp.includes('RV_')) ||
      model === 'DIODE' ||
      (model === 'PROTECTION_FUSE_BREAKER' && (upperType.includes('FUSE') || fp.includes('5X20') || fp.includes('6.3X32')) && !upperType.includes('PPTC') && !upperType.includes('MOV')) ||
      fp.includes('AXIAL') ||
      fp.includes('DO-') ||
      fp.includes('5X20') ||
      fp.includes('6.3X32') ||
      (model === 'INDUCTOR' && fp.includes('L_AXIAL'));
    const halfX = isAxial ? 5.08 : 2.54;
    return [
      { id: pins[0].id, label: pins[0].name || pins[0].id, x: -halfX, y: 0, z: 0 },
      { id: pins[1].id, label: pins[1].name || pins[1].id, x: halfX, y: 0, z: 0 },
    ];
  }

  // 10. Standard 3-pin THT (Transistors, Thyristors, Slide switches, Potentiometers, 3-pin sensors)
  if (pins.length === 3) {
    const isPot = model === 'POTENTIOMETER';
    return [
      { id: pins[0].id, label: pins[0].name || pins[0].id, x: -2.54, y: 0, z: 0 },
      { id: pins[1].id, label: pins[1].name || pins[1].id, x: 0, y: 0, z: isPot ? 2.54 : 0 },
      { id: pins[2].id, label: pins[2].name || pins[2].id, x: 2.54, y: 0, z: 0 },
    ];
  }

  // 10b. Dual-Row LoRa SX1278 / Ra-02 Module (2x4 pins at z = ±6.35mm straddling breadboard center ravine: Row D & Row G)
  const metaOrigType = String(meta?.parameters?.originalType || '').toUpperCase();
  const isDualRowLoraModule =
    !isSmd &&
    !fp.includes('DIP') &&
    pins.length === 8 &&
    (upperType.includes('MODULE_LORA') ||
      upperType === 'LORA' ||
      metaOrigType.includes('MODULE_LORA') ||
      metaOrigType === 'LORA' ||
      fp.includes('LORA') ||
      fp.includes('RA-02') ||
      fp.includes('RA02') ||
      fp.includes('PINHEADER_2X04') ||
      (upperType === 'SENSOR_TRANSDUCER' &&
        (String(meta?.value || '').toUpperCase().includes('LORA') ||
          String(meta?.label || '').toUpperCase().includes('LORA') ||
          metaOrigType.includes('LORA'))));
  if (isDualRowLoraModule) {
    const half = 4;
    const startX = -((half - 1) * 2.54) / 2; // -3.81mm
    const rowZ = 6.35; // 12.70mm spacing -> seats into Row D (-6.35) & Row G (+6.35) across center trough
    return pins.map((p, idx) => {
      const isTop = idx < half;
      const lx = isTop ? -startX - idx * 2.54 : startX + (idx - half) * 2.54;
      const lz = isTop ? -rowZ : rowZ;
      return { id: p.id, label: p.name || p.id, x: lx, y: 0, z: lz };
    });
  }

  // 11. General Single-Row / Dual-Row 2.54mm THT Header / Sensor / Relay / Resistor Network (all pins cleanly seated at y = 0 on 2.54mm X grid)
  if (pins.length >= 10 && fp.includes('2X')) {
    const cols = Math.ceil(pins.length / 2);
    const startX = -((cols - 1) * 2.54) / 2;
    return pins.map((p, idx) => ({
      id: p.id,
      label: p.name || p.id,
      x: startX + Math.floor(idx / 2) * 2.54,
      y: 0,
      z: idx % 2 === 0 ? -1.27 : 1.27,
    }));
  }

  const startX = -((pins.length - 1) * 2.54) / 2;
  return pins.map((p, idx) => ({
    id: p.id,
    label: p.name || p.id,
    x: startX + idx * 2.54,
    y: 0,
    z: 0,
  }));
}
