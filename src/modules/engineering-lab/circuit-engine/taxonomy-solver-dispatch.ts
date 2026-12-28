import { CircuitComponent, ComponentPin } from '../types';

export type SolverFamily =
  | 'SERVO_PWM'
  | 'SERVO_3PHASE'
  | 'DIODE'
  | 'THYRISTOR_SCR'
  | 'THYRISTOR_TRIAC'
  | 'THYRISTOR_DIAC'
  | 'POTENTIOMETER'
  | 'TRANSFORMER'
  | 'RELAY_DYNAMIC'
  | 'POWER_SUPPLY_REG'
  | 'VFD_MOTOR_DRIVE'
  | 'SOFT_STARTER_DRIVE'
  | 'TAXONOMY_SENSOR'
  | 'DISPLAY_7SEG'
  | 'KEYPAD_4X4'
  | 'SWITCH_MULTI'
  | null;

const LEGACY_BEHAVIORAL_SENSORS = new Set([
  'SENSOR_LM35',
  'SENSOR_SOIL',
  'SENSOR_MQ2',
  'SENSOR_PIR',
  'SENSOR_IR_OBSTACLE',
  'SENSOR_HALL',
  'SENSOR_ACS712',
  'SENSOR_LDR',
  'SENSOR_DS18B20',
  'SENSOR_DHT11',
  'SENSOR_DHT22',
  'SENSOR_LOAD_CELL',
  'HC_SR04',
]);

export const TAXONOMY_SENSOR_TYPES = new Set([
  'SENSOR_TEMPERATURE',
  'SENSOR_HUMIDITY',
  'SENSOR_PRESSURE',
  'SENSOR_FORCE',
  'SENSOR_POSITION',
  'SENSOR_PROXIMITY',
  'SENSOR_IMU',
  'SENSOR_MAGNETIC',
  'SENSOR_OPTICAL',
  'SENSOR_ACOUSTIC',
  'SENSOR_GAS',
  'SENSOR_LEVEL',
  'SENSOR_FLOW',
  'SENSOR_CURRENT',
  'SENSOR_ENVIRONMENTAL',
  'SENSOR_CHEMICAL',
  'SENSOR_BIOMEDICAL',
]);

function pinTokens(pin: ComponentPin): string[] {
  const tokens = new Set<string>();
  const add = (raw?: string) => {
    if (!raw) return;
    const lower = raw.trim().toLowerCase();
    if (!lower) return;
    tokens.add(lower);
    // Split forms like "1/L1", "A1_IN+", "FB+" -> individual aliases
    for (const part of lower.split(/[\/()\s,]+/)) {
      if (part) tokens.add(part);
    }
  };
  add(pin.id);
  add(pin.name);
  return Array.from(tokens);
}

/** Find a component pin's mapped net ID matching any alias (id or name). */
export function findComponentPinNet(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  aliases: string[]
): { pinId: string; net: string } | undefined {
  const lowerAliases = aliases.map((a) => a.toLowerCase());
  const pinTokenCache = (comp.pins || []).map((pin) => ({
    pinId: pin.id,
    tokens: pinTokens(pin),
  }));
  // Match aliases in priority order so semantic names (e.g. 'vcc', 'gnd') win over numeric pin fallbacks
  for (const alias of lowerAliases) {
    for (const entry of pinTokenCache) {
      if (entry.tokens.includes(alias)) {
        const net = netMap.get(`${comp.id}:${entry.pinId}`);
        if (net) return { pinId: entry.pinId, net };
      }
    }
  }
  for (const alias of aliases) {
    const direct = netMap.get(`${comp.id}:${alias}`);
    if (direct) return { pinId: alias, net: direct };
  }
  return undefined;
}

function hasAnyPinAlias(comp: CircuitComponent, aliases: string[]): boolean {
  const lowerAliases = aliases.map((a) => a.toLowerCase());
  return (comp.pins || []).some((p) => {
    const tokens = pinTokens(p);
    return lowerAliases.some((alias) => tokens.includes(alias));
  });
}

/** True if component is one of the 17 taxonomy behavioral sensor families (excluding legacy explicit models and SENSOR_IC). */
export function isTaxonomyBehavioralSensor(comp: CircuitComponent): boolean {
  if (LEGACY_BEHAVIORAL_SENSORS.has(comp.type) || comp.type === 'SENSOR_IC') return false;
  if (TAXONOMY_SENSOR_TYPES.has(comp.type)) return true;
  return comp.type.startsWith('SENSOR_');
}

/** Resolve taxonomy/variant component types onto proven MNA solver families. */
export function resolveSolverFamily(comp: CircuitComponent): SolverFamily {
  const t = comp.type || '';

  if (t === 'ACTUATOR_SERVO_SG90' || t === 'SERVO_SG90' || t === 'SERVO' || t.startsWith('SERVO_')) {
    const hasPwmControl = hasAnyPinAlias(comp, ['pwm', 'sig', 'vcc', '5v']);
    const hasThreePhase = hasAnyPinAlias(comp, ['u']) && hasAnyPinAlias(comp, ['v']) && hasAnyPinAlias(comp, ['w']);
    return hasThreePhase && !hasPwmControl ? 'SERVO_3PHASE' : 'SERVO_PWM';
  }

  if (
    t === 'DIODE' ||
    t === 'ZENER_DIODE' ||
    t === 'SCHOTTKY_DIODE' ||
    t === 'TVS_DIODE' ||
    t.startsWith('DIODE_')
  ) {
    return 'DIODE';
  }

  if (t === 'SCR' || t === 'THYRISTOR_MODULE' || t === 'THYRISTOR_SCR' || t === 'LASCR' || t === 'SCS' || t === 'GTO' || t === 'IGCT' || t === 'ETO' || t === 'MCT' || t === 'SITH') {
    return 'THYRISTOR_SCR';
  }
  if (t === 'TRIAC' || t === 'THYRISTOR_TRIAC' || t === 'QUADRAC' || t === 'AC_SWITCH') {
    return 'THYRISTOR_TRIAC';
  }
  if (t === 'DIAC' || t === 'THYRISTOR_DIAC' || t === 'SIDAC' || t === 'SBS') {
    return 'THYRISTOR_DIAC';
  }

  if (t === 'POTENTIOMETER' || t.startsWith('POTENTIOMETER_')) {
    return 'POTENTIOMETER';
  }

  if (t === 'TRANSFORMER' || t === 'CONTROL_TRANSFORMER' || t.startsWith('TRANSFORMER_')) {
    return 'TRANSFORMER';
  }

  if (t === 'VFD_DRIVE' || (t.startsWith('VFD_') && hasAnyPinAlias(comp, ['u']) && hasAnyPinAlias(comp, ['l1', '1/l1']))) {
    return 'VFD_MOTOR_DRIVE';
  }

  if (t === 'SOFT_STARTER' || (t.startsWith('SOFTSTARTER_') && hasAnyPinAlias(comp, ['1_l1', '2_t1']))) {
    return 'SOFT_STARTER_DRIVE';
  }

  if (
    t === 'POWER_SUPPLY_24V' ||
    (t.startsWith('PSU_') && hasAnyPinAlias(comp, ['v_pos', 'v_neg', 'v+', 'out+', 'vo+']))
  ) {
    return 'POWER_SUPPLY_REG';
  }

  if (
    t === 'CONTACTOR_MAIN' ||
    t === 'INDUSTRIAL_RELAY_24V' ||
    t === 'ACTUATOR_RELAY_5V' ||
    t === 'RELAY_ELECTROMECHANICAL' ||
    t === 'RELAY_TIMER' ||
    t === 'AUXILIARY_CONTACT_BLOCK' ||
    t.startsWith('RELAY_') ||
    t.startsWith('SSR_') ||
    t.startsWith('CONTACTOR_') ||
    t.startsWith('OVERLOAD_') ||
    t.startsWith('SOFTSTARTER_') ||
    t.startsWith('VFD_') ||
    t.startsWith('PSU_') ||
    t.startsWith('STARTER_') ||
    t.startsWith('ATS_') ||
    t.startsWith('STS_') ||
    t.startsWith('SAFETY_') ||
    t.startsWith('AUX_') ||
    t.startsWith('ISOLATOR_') ||
    t.startsWith('CAM_') ||
    t.startsWith('SWITCHGEAR_') ||
    t.startsWith('CONTROL_') ||
    t.startsWith('PENDANT_') ||
    t.startsWith('ESTOP_') ||
    t.startsWith('KEY_') ||
    t.startsWith('PILOT_') ||
    (t.startsWith('CHANGEOVER_') && hasAnyPinAlias(comp, ['a1', '1/l1', 'l1']))
  ) {
    return 'RELAY_DYNAMIC';
  }

  if (t === 'DISPLAY_7SEG' || (t === 'LED_DISPLAY' && hasAnyPinAlias(comp, ['a']) && hasAnyPinAlias(comp, ['b', 'c', 'd']))) {
    return 'DISPLAY_7SEG';
  }

  if (t === 'KEYPAD_4X4' || t.startsWith('KEYPAD_')) {
    return 'KEYPAD_4X4';
  }

  if (
    t === 'SWITCH_SPDT' ||
    t === 'SWITCH_DPDT' ||
    (t.startsWith('SWITCH_') && t !== 'SWITCH_CHANGEOVER' && hasAnyPinAlias(comp, ['nc', 'nc1', 'b', 'b1', 't2']))
  ) {
    return 'SWITCH_MULTI';
  }

  if (isTaxonomyBehavioralSensor(comp)) {
    return 'TAXONOMY_SENSOR';
  }

  return null;
}

/** Unified parameter extraction for diode, Zener, Schottky, and TVS devices. */
export function resolveDiodeParams(comp: CircuitComponent): {
  vf: number;
  vz: number;
  vbr: number;
  maxI: number;
  maxVr: number;
  isBidirectional: boolean;
  crdLimitA: number;
  rForward: number;
} {
  const p = comp.parameters || {};
  const t = comp.type || '';
  const isSchottky = t === 'SCHOTTKY_DIODE' || t.includes('SCHOTTKY');
  const vf = Number(p.forwardVoltage ?? p.forwardVoltageV ?? p.forwardDropV ?? (isSchottky ? 0.35 : 0.7));
  const vz = Number(p.zenerVoltage ?? p.zenerVoltageV ?? p.vz ?? 0);
  const vbr = Number(p.clampingVoltage ?? p.breakdownVoltageV ?? p.vbr ?? 0);
  const maxI = Number(p.maxCurrent ?? p.maxCurrentA ?? p.peakCurrentA ?? 1.0);
  const maxVr = Number(p.maxReverseVoltage ?? p.maxReverseVoltageV ?? p.standoffVoltageV ?? 100.0);
  const subLower = (comp.subType || '').toLowerCase();
  const isBidirectional =
    Boolean(p.bidirectional) ||
    subLower.includes('bidirectional') ||
    subLower.includes('bidir');
  const crdLimitA = p.pinchOffCurrentMa ? Number(p.pinchOffCurrentMa) / 1000 : 0;
  const rForward = isSchottky ? 8.0 : 15.0;
  return { vf, vz, vbr, maxI, maxVr, isBidirectional, crdLimitA, rForward };
}

/** Resolve potentiometer wiper fraction (supports both 0..1 and 0..100 percent forms and position/wiper aliases). */
export function resolvePotentiometerWiperAlpha(comp: CircuitComponent): number {
  const raw = Number(
    comp.parameters?.wiperPosition ??
      comp.parameters?.wiper ??
      comp.parameters?.position ??
      0.5
  );
  if (!Number.isFinite(raw)) return 0.5;
  const frac = raw > 1.0 && raw <= 100.0 ? raw / 100.0 : raw;
  return Math.max(0.001, Math.min(0.999, frac));
}

/** Resolve transformer turns ratio Np/Ns from explicit ratio or primary/secondary voltages. */
export function resolveTransformerTurnsRatio(comp: CircuitComponent): number {
  const p = comp.parameters || {};
  const explicit = Number(p.turnsRatio ?? p.ratio);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const primaryV = Number(p.primaryV ?? p.primaryVoltageV ?? 230);
  const secondaryV = Math.max(0.1, Number(p.secondaryV ?? p.secondaryVoltageV ?? 12));
  const computed = primaryV / secondaryV;
  return Number.isFinite(computed) && computed > 0 ? computed : 19.16;
}

export interface DynamicRelayTopology {
  coilA?: string;
  coilB?: string;
  noPairs: Array<[string, string]>;
  ncPairs: Array<[string, string]>;
  isSsr: boolean;
  isOverload: boolean;
  isManualSwitchgear: boolean;
  ratedV: number;
  pickupV: number;
  rCoil: number;
}

/**
 * Dynamically resolve coil/control input nets and switched NO/NC/pole net pairs
 * for all legacy and taxonomy RELAY_*, SSR_*, CONTACTOR_*, OVERLOAD_* components.
 */
export function resolveDynamicRelayTopology(
  comp: CircuitComponent,
  netMap: Map<string, string>
): DynamicRelayTopology {
  const hasExplicitCoil = hasAnyPinAlias(comp, [
    'a1',
    'a2',
    'c1',
    'c2',
    'coil1',
    'coil2',
    'coil+',
    'coil-',
    'in+',
    'in-',
    'a1_in+',
    'a2_in-',
  ]);

  const coilCandidates: Array<[string[], string[]]> = [
    [['a1', 'a1_in+'], ['a2', 'a2_in-']],
    [['c1'], ['c2']],
    [['coil1'], ['coil2']],
    [['coil+', 'coil_pos'], ['coil-', 'coil_neg']],
    [['in+'], ['in-']],
  ];
  if (!hasExplicitCoil) {
    coilCandidates.push([['13'], ['14']]);
  }

  let coilA: string | undefined;
  let coilB: string | undefined;
  const usedCoilPinIds = new Set<string>();

  for (const [aliasesA, aliasesB] of coilCandidates) {
    const mA = findComponentPinNet(comp, netMap, aliasesA);
    const mB = findComponentPinNet(comp, netMap, aliasesB);
    if (mA && mB && mA.pinId !== mB.pinId) {
      coilA = mA.net;
      coilB = mB.net;
      usedCoilPinIds.add(mA.pinId);
      usedCoilPinIds.add(mB.pinId);
      break;
    }
  }

  const noPairs: Array<[string, string]> = [];
  const ncPairs: Array<[string, string]> = [];
  const seenPairs = new Set<string>();

  const pushPair = (target: Array<[string, string]>, netA?: string, netB?: string, idA?: string, idB?: string) => {
    if (!netA || !netB) return;
    if (idA && usedCoilPinIds.has(idA)) return;
    if (idB && usedCoilPinIds.has(idB)) return;
    const key = netA < netB ? `${netA}|${netB}` : `${netB}|${netA}`;
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    target.push([netA, netB]);
  };

  // 1. Dynamic COM/NO/NC pole groups ("", "1", "2", "3", "4")
  for (const suffix of ['', '1', '2', '3', '4']) {
    const com = findComponentPinNet(comp, netMap, [`com${suffix}`]);
    const no = findComponentPinNet(comp, netMap, [`no${suffix}`]);
    const nc = findComponentPinNet(comp, netMap, [`nc${suffix}`]);
    if (com && no) pushPair(noPairs, com.net, no.net, com.pinId, no.pinId);
    if (com && nc) pushPair(ncPairs, com.net, nc.net, com.pinId, nc.pinId);
  }

  const isOverload = comp.type.startsWith('OVERLOAD_');
  const isSsr = comp.type.startsWith('SSR_');
  const isManualSwitchgear =
    comp.type.startsWith('ISOLATOR_') ||
    comp.type.startsWith('CAM_') ||
    comp.type.startsWith('ESTOP_') ||
    comp.type.startsWith('KEY_') ||
    comp.type.startsWith('PENDANT_') ||
    comp.type.startsWith('CONTROL_') ||
    comp.type.startsWith('AUX_');

  // 2. Three-phase / industrial L-T power poles & SSR output pairs
  const powerPoleCandidates: Array<[string[], string[]]> = [
    [['l1', '1/l1', '1_l1'], ['t1', '2/t1', '2_t1']],
    [['l2', '3/l2', '3_l2'], ['t2', '4/t2', '4_t2']],
    [['l3', '5/l3', '5_l3'], ['t3', '6/t3', '6_t3']],
    [['out1'], ['out2']],
    [['load+'], ['load-']],
    [['ac1'], ['ac2']],
  ];
  for (const [aAliases, bAliases] of powerPoleCandidates) {
    const mA = findComponentPinNet(comp, netMap, aAliases);
    const mB = findComponentPinNet(comp, netMap, bAliases);
    if (mA && mB && mA.pinId !== mB.pinId) {
      // Overload thermal elements conduct L->T in normal (un-tripped/un-energized) state and open on trip
      pushPair(isOverload ? ncPairs : noPairs, mA.net, mB.net, mA.pinId, mB.pinId);
    }
  }

  // 3. Classic legacy pin numbering (only when not already claimed as coil or L/T pole)
  const legacyNo: Array<[string, string]> = [
    ['1', '2'],
    ['3', '4'],
    ['5', '6'],
    ['13', '14'],
    ['53', '54'],
    ['5', '9'],
    ['8', '12'],
    ['97', '98'],
  ];
  for (const [idA, idB] of legacyNo) {
    const nA = netMap.get(`${comp.id}:${idA}`);
    const nB = netMap.get(`${comp.id}:${idB}`);
    if (nA && nB) {
      const target = isOverload && (idA === '1' || idA === '3' || idA === '5') ? ncPairs : noPairs;
      pushPair(target, nA, nB, idA, idB);
    }
  }

  const legacyNc: Array<[string, string]> = [
    ['21', '22'],
    ['61', '62'],
    ['1', '9'],
    ['4', '12'],
    ['16', '15'],
    ['95', '96'],
  ];
  for (const [idA, idB] of legacyNc) {
    const nA = netMap.get(`${comp.id}:${idA}`);
    const nB = netMap.get(`${comp.id}:${idB}`);
    if (nA && nB) pushPair(ncPairs, nA, nB, idA, idB);
  }

  const p = comp.parameters || {};
  const defaultRatedV = isSsr
    ? 3.3
    : comp.type === 'ACTUATOR_RELAY_5V' || comp.type === 'RELAY_SIGNAL'
      ? 5.0
      : 24.0;
  const ratedV = Number(p.coilVoltageV ?? p.ratedVoltageV ?? p.voltageRating ?? defaultRatedV) || defaultRatedV;
  const pickupV = isSsr
    ? Number(p.inputThresholdV ?? 2.0)
    : ratedV * 0.7;
  const rCoil = Math.max(Number(p.coilResistance ?? (isSsr ? 1000.0 : 360.0)), 10.0);

  return {
    coilA,
    coilB,
    noPairs,
    ncPairs,
    isSsr,
    isOverload,
    isManualSwitchgear,
    ratedV,
    pickupV,
    rCoil,
  };
}

function parseMeasurementRange(raw: unknown): [number, number] | null {
  if (typeof raw !== 'string') return null;
  const matches = raw.match(/(-?\d+(?:\.\d+)?)\s*(?:to|-|–)\s*(-?\d+(?:\.\d+)?)/i);
  if (!matches) return null;
  const lo = parseFloat(matches[1]);
  const hi = parseFloat(matches[2]);
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return null;
  return [lo, hi];
}

/** Parse numeric values cleanly from either raw numbers or unit-suffixed strings (e.g. "230 V", "1500 RPM", "5:1"). */
export function parseNumericParam(raw: unknown, fallback: number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  if (typeof raw === 'string') {
    const m = raw.match(/-?\d+(?:\.\d+)?/);
    if (m) {
      const parsed = parseFloat(m[0]);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return fallback;
}

export interface TaxonomySensorControlSpec {
  paramKey: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

const SENSOR_CONTROL_DEFAULTS: Record<string, TaxonomySensorControlSpec> = {
  SENSOR_TEMPERATURE: { paramKey: 'temperatureC', label: 'Temperature', unit: '°C', min: -40, max: 125, step: 1, defaultValue: 25 },
  SENSOR_HUMIDITY: { paramKey: 'humidityPercent', label: 'Humidity', unit: '%RH', min: 0, max: 100, step: 1, defaultValue: 50 },
  SENSOR_PRESSURE: { paramKey: 'pressureKpa', label: 'Pressure', unit: 'kPa', min: 0, max: 200, step: 1, defaultValue: 101.3 },
  SENSOR_FORCE: { paramKey: 'forceN', label: 'Applied Force', unit: 'N', min: 0, max: 100, step: 1, defaultValue: 25 },
  SENSOR_POSITION: { paramKey: 'positionMm', label: 'Position / Angle', unit: 'units', min: 0, max: 360, step: 1, defaultValue: 90 },
  SENSOR_PROXIMITY: { paramKey: 'distanceCm', label: 'Target Distance', unit: 'cm', min: 1, max: 25, step: 0.5, defaultValue: 12 },
  SENSOR_IMU: { paramKey: 'accelX', label: 'Accel X Axis', unit: 'g', min: -2, max: 2, step: 0.1, defaultValue: 1.0 },
  SENSOR_MAGNETIC: { paramKey: 'magneticFieldGauss', label: 'Magnetic Flux', unit: 'G', min: 0, max: 500, step: 5, defaultValue: 100 },
  SENSOR_OPTICAL: { paramKey: 'lux', label: 'Illuminance', unit: 'Lux', min: 0, max: 1000, step: 10, defaultValue: 400 },
  SENSOR_ACOUSTIC: { paramKey: 'soundDb', label: 'Sound Level', unit: 'dB', min: 30, max: 120, step: 1, defaultValue: 60 },
  SENSOR_GAS: { paramKey: 'gasPpm', label: 'Gas Concentration', unit: 'PPM', min: 0, max: 2000, step: 25, defaultValue: 400 },
  SENSOR_LEVEL: { paramKey: 'levelPercent', label: 'Fluid Level', unit: '%', min: 0, max: 100, step: 1, defaultValue: 50 },
  SENSOR_FLOW: { paramKey: 'flowLpm', label: 'Flow Rate', unit: 'L/min', min: 0, max: 30, step: 0.5, defaultValue: 10 },
  SENSOR_CURRENT: { paramKey: 'currentA', label: 'Sensed Current', unit: 'A', min: -30, max: 30, step: 0.5, defaultValue: 5 },
  SENSOR_ENVIRONMENTAL: { paramKey: 'aqi', label: 'Air Quality Index', unit: 'AQI', min: 0, max: 500, step: 5, defaultValue: 75 },
  SENSOR_CHEMICAL: { paramKey: 'ph', label: 'Solution Acidity', unit: 'pH', min: 0, max: 14, step: 0.1, defaultValue: 7.0 },
  SENSOR_BIOMEDICAL: { paramKey: 'heartRateBpm', label: 'Heart Rate', unit: 'BPM', min: 40, max: 200, step: 1, defaultValue: 75 },
};

/** Return the primary physical slider specification for any taxonomy SENSOR_* component. */
export function getTaxonomySensorControlSpec(comp: CircuitComponent): TaxonomySensorControlSpec {
  const base = SENSOR_CONTROL_DEFAULTS[comp.type] ?? {
    paramKey: 'value',
    label: 'Sensor Value',
    unit: '',
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 50,
  };
  const parsedRange = parseMeasurementRange(comp.parameters?.measurementRange);
  if (parsedRange) {
    const span = parsedRange[1] - parsedRange[0];
    return {
      ...base,
      min: parsedRange[0],
      max: parsedRange[1],
      step: span <= 15 ? 0.1 : span <= 100 ? 1 : Math.max(1, Math.round(span / 100)),
    };
  }
  return base;
}

function resolveTaxonomySensorReading(comp: CircuitComponent): {
  normalized: number;
  isTriggered: boolean;
} {
  const p = comp.parameters || {};
  const t = comp.type || '';
  const spec = getTaxonomySensorControlSpec(comp);

  let val: number | undefined;
  const minVal = spec.min;
  const maxVal = spec.max;

  if (t === 'SENSOR_TEMPERATURE') {
    val = Number(p.temperatureC ?? p.tempC ?? p.temperature ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_HUMIDITY') {
    val = Number(p.humidityPercent ?? p.humidity ?? p.rh ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_PRESSURE') {
    val = Number(p.pressureKpa ?? p.pressureHpa ?? p.pressureBar ?? p.pressure ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_FORCE') {
    val = Number(p.forceN ?? p.weightG ?? p.loadKg ?? p.strain ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_POSITION') {
    val = Number(p.positionMm ?? p.angleDeg ?? p.distanceMm ?? p.displacement ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_PROXIMITY') {
    val = Number(p.distanceCm ?? p.distanceMm ?? p.distance ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_IMU') {
    val = Number(p.accelX ?? p.pitchDeg ?? p.tiltDeg ?? p.gyroX ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_MAGNETIC') {
    val = Number(p.magneticFieldGauss ?? p.fluxMt ?? p.fieldStrength ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_OPTICAL') {
    val = Number(p.lux ?? p.lightIntensity ?? p.illuminance ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_ACOUSTIC') {
    val = Number(p.soundDb ?? p.splDb ?? p.amplitude ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_GAS') {
    val = Number(p.gasPpm ?? p.co2Ppm ?? p.vocPpb ?? p.concentrationPpm ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_LEVEL') {
    val = Number(p.levelPercent ?? p.levelCm ?? p.waterLevel ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_FLOW') {
    val = Number(p.flowLpm ?? p.flowRate ?? p.velocityMs ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_CURRENT') {
    val = Number(p.currentA ?? p.currentMa ?? p.sensedCurrentA ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_ENVIRONMENTAL') {
    val = Number(p.aqi ?? p.vocIndex ?? p.temperatureC ?? p.pressureHpa ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_CHEMICAL') {
    val = Number(p.ph ?? p.ecMsCm ?? p.tdsPpm ?? p.concentration ?? p.value ?? spec.defaultValue);
  } else if (t === 'SENSOR_BIOMEDICAL') {
    val = Number(p.heartRateBpm ?? p.spo2Percent ?? p.ecgMv ?? p.value ?? spec.defaultValue);
  } else {
    val = Number(p.value ?? p.reading ?? spec.defaultValue);
  }

  const numVal = Number.isFinite(val) ? val : (minVal + maxVal) / 2;
  const span = Math.max(0.001, maxVal - minVal);
  const rawNorm = (numVal - minVal) / span;
  const normalized = Math.max(0.02, Math.min(0.98, rawNorm));

  const explicitTrigger =
    p.triggered === true ||
    p.alarm === true ||
    p.motionDetected === true ||
    p.obstacleDetected === true ||
    p.objectDetected === true ||
    p.targetDetected === true ||
    p.southPoleDetected === true;

  const thresholdNorm = Number(p.thresholdNormalized ?? 0.5);
  const isTriggered = explicitTrigger || normalized >= thresholdNorm;

  return { normalized, isTriggered };
}

export interface TaxonomySensorEvaluation {
  vccNet?: string;
  gndNet?: string;
  isPwrConn: boolean;
  vGnd: number;
  vVcc: number;
  vSup: number;
  normalized: number;
  isTriggered: boolean;
  digitalOut?: number;
  supplyConductance: number;
  analogTargets: Array<{ net: string; targetV: number }>;
  digitalTargets: Array<{ net: string; targetV: number }>;
}

/**
 * Compute powered behavioral analog/digital output targets across all 17 taxonomy
 * SENSOR_* families when a valid VCC-GND differential is present.
 */
export function evaluateTaxonomySensor(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): TaxonomySensorEvaluation {
  const pwrMatch = findComponentPinNet(comp, netMap, ['vcc', 'vdd', '5v', '3v3', 'vs', 'vin', 'e+', 'v+']);
  const gndMatch = findComponentPinNet(comp, netMap, ['gnd', 'vss', '0v', 'e-', 'v-', 'com']);
  const vccNet = pwrMatch?.net;
  const gndNet = gndMatch?.net;
  const isPwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );

  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vVcc = vccNet ? (nodeVoltages[vccNet] || 0) : 0;
  const vSup = isPwrConn ? vVcc - vGnd : 0;

  const { normalized, isTriggered } = resolveTaxonomySensorReading(comp);

  if (!isPwrConn || vSup < 1.8) {
    return {
      vccNet,
      gndNet,
      isPwrConn: false,
      vGnd,
      vVcc,
      vSup: 0,
      normalized,
      isTriggered: false,
      digitalOut: undefined,
      supplyConductance: 0,
      analogTargets: [],
      digitalTargets: [],
    };
  }

  const p = comp.parameters || {};
  const supplyMa = Math.max(0.2, Math.min(50, Number(p.supplyCurrentMa ?? 5)));
  const supplyConductance = (supplyMa / 1000) / Math.max(vSup, 1.0);

  const outputTypeLower = String(p.outputType ?? p.interfaceProtocol ?? '').toLowerCase();
  const isDigitalOnlyOut =
    outputTypeLower.includes('digital') ||
    outputTypeLower.includes('switch') ||
    outputTypeLower.includes('comparator');

  const clampSupplyV = (rawOffset: number) =>
    vGnd + Math.max(0, Math.min(vSup, rawOffset));

  const analogTargets: Array<{ net: string; targetV: number }> = [];
  const digitalTargets: Array<{ net: string; targetV: number }> = [];
  const seenNets = new Set<string>();

  const addUnique = (list: Array<{ net: string; targetV: number }>, net: string | undefined, targetV: number) => {
    if (!net || net === vccNet || net === gndNet || seenNets.has(net)) return;
    seenNets.add(net);
    list.push({ net, targetV });
  };

  // Explicit analog output pins
  for (const alias of ['ao', 'aout', 'vout', 'vo', 'sig', 'signal', 'analog', 'dac', 'ldr', 'echo']) {
    const m = findComponentPinNet(comp, netMap, [alias]);
    if (m) addUnique(analogTargets, m.net, clampSupplyV(normalized * vSup));
  }

  // Wheatstone differential bridge outputs (e.g. load cell / force sensors)
  const sPos = findComponentPinNet(comp, netMap, ['s+']);
  const sNeg = findComponentPinNet(comp, netMap, ['s-']);
  if (sPos && sNeg) {
    const mid = vSup * 0.5;
    const diff = (normalized - 0.5) * (vSup * 0.4);
    addUnique(analogTargets, sPos.net, clampSupplyV(mid + diff));
    addUnique(analogTargets, sNeg.net, clampSupplyV(mid - diff));
  } else if (sPos) {
    addUnique(analogTargets, sPos.net, clampSupplyV(normalized * vSup));
  }

  // Explicit digital threshold output pins
  for (const alias of ['do', 'dout', 'dig', 'trig', 'int', 'int1', 'int2', 'alr', 'alert', 'comp']) {
    const m = findComponentPinNet(comp, netMap, [alias]);
    if (m) addUnique(digitalTargets, m.net, isTriggered ? vVcc : vGnd);
  }

  // Generic OUT pin follows analog vs digital outputType parameter
  const outPin = findComponentPinNet(comp, netMap, ['out']);
  if (outPin) {
    if (isDigitalOnlyOut) {
      addUnique(digitalTargets, outPin.net, isTriggered ? vVcc : vGnd);
    } else {
      addUnique(analogTargets, outPin.net, clampSupplyV(normalized * vSup));
    }
  }

  return {
    vccNet,
    gndNet,
    isPwrConn: true,
    vGnd,
    vVcc,
    vSup,
    normalized,
    isTriggered,
    digitalOut: isTriggered ? 1 : 0,
    supplyConductance,
    analogTargets,
    digitalTargets,
  };
}

export type SevenSegName = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp';

export interface SevenSegTopology {
  comNets: string[];
  segmentNets: Partial<Record<SevenSegName, string>>;
  isCommonAnode: boolean;
  vf: number;
}

const SEVEN_SEG_NAMES: SevenSegName[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];

/**
 * Resolve common pin(s), segment nets (a..g, dp), and polarity for
 * DISPLAY_7SEG and 10-pin LED_DISPLAY 7-segment components.
 */
export function resolveSevenSegmentTopology(
  comp: CircuitComponent,
  netMap: Map<string, string>
): SevenSegTopology {
  const comNetsSet = new Set<string>();
  const comAliases = new Set(['com', 'cc', 'ca', 'com1', 'com2', 'anode', 'cathode']);

  for (const pin of comp.pins || []) {
    const tokens = pinTokens(pin);
    if (tokens.some((tok) => comAliases.has(tok))) {
      const net = netMap.get(`${comp.id}:${pin.id}`);
      if (net) comNetsSet.add(net);
    }
  }
  for (const alias of ['com', 'cc', 'ca', 'com1', 'com2']) {
    const direct = netMap.get(`${comp.id}:${alias}`);
    if (direct) comNetsSet.add(direct);
  }

  const segmentNets: Partial<Record<SevenSegName, string>> = {};
  for (const seg of SEVEN_SEG_NAMES) {
    const match = findComponentPinNet(comp, netMap, [seg]);
    if (match && !comNetsSet.has(match.net)) {
      segmentNets[seg] = match.net;
    }
  }

  const p = comp.parameters || {};
  const polLower = String(p.polarity ?? p.commonType ?? '').toLowerCase();
  const hasCaPin = (comp.pins || []).some((pin) => pinTokens(pin).includes('ca'));
  const hasCcPin = (comp.pins || []).some((pin) => pinTokens(pin).includes('cc'));
  const isCommonAnode =
    polLower === 'ca' ||
    polLower === 'anode' ||
    polLower === 'common_anode' ||
    (hasCaPin && !hasCcPin);

  const vf = Math.max(1.2, Number(p.forwardVoltage ?? p.vf ?? 1.8));
  return {
    comNets: Array.from(comNetsSet),
    segmentNets,
    isCommonAnode,
    vf,
  };
}

const KEYPAD_4X4_KEYMAP: Record<string, [string, string]> = {
  '1': ['r1', 'c1'],
  '2': ['r1', 'c2'],
  '3': ['r1', 'c3'],
  A: ['r1', 'c4'],
  '4': ['r2', 'c1'],
  '5': ['r2', 'c2'],
  '6': ['r2', 'c3'],
  B: ['r2', 'c4'],
  '7': ['r3', 'c1'],
  '8': ['r3', 'c2'],
  '9': ['r3', 'c3'],
  C: ['r3', 'c4'],
  '*': ['r4', 'c1'],
  '0': ['r4', 'c2'],
  '#': ['r4', 'c3'],
  D: ['r4', 'c4'],
};

/** Resolve active Row<->Col conduction pairs for a pressed KEYPAD_4X4 key. */
export function resolveKeypadActivePairs(
  comp: CircuitComponent,
  netMap: Map<string, string>
): Array<[string, string]> {
  const p = comp.parameters || {};
  const pairs: Array<[string, string]> = [];
  const rawActive = String(p.activeKey ?? p.pressedKey ?? '').trim();

  if (rawActive) {
    for (const token of rawActive.split(/[,\s]+/)) {
      const mapping = KEYPAD_4X4_KEYMAP[token.trim().toUpperCase()];
      if (!mapping) continue;
      const rMatch = findComponentPinNet(comp, netMap, [mapping[0]]);
      const cMatch = findComponentPinNet(comp, netMap, [mapping[1]]);
      if (rMatch && cMatch && rMatch.net !== cMatch.net) {
        pairs.push([rMatch.net, cMatch.net]);
      }
    }
  } else if (p.activeRow && p.activeCol) {
    const rMatch = findComponentPinNet(comp, netMap, [String(p.activeRow)]);
    const cMatch = findComponentPinNet(comp, netMap, [String(p.activeCol)]);
    if (rMatch && cMatch && rMatch.net !== cMatch.net) {
      pairs.push([rMatch.net, cMatch.net]);
    }
  }

  return pairs;
}

/** Resolve active throw conduction pairs (COM->NO/A vs COM->NC/B) for multi-throw switches. */
export function resolveSwitchThrowPairs(
  comp: CircuitComponent,
  netMap: Map<string, string>
): { activePairs: Array<[string, string]>; activeThrow: 'A' | 'B' | 'OFF' } {
  const p = comp.parameters || {};
  const posRaw = p.position ?? p.throw ?? p.state;
  let activeThrow: 'A' | 'B' | 'OFF' = 'A';

  if (posRaw !== undefined) {
    const posStr = String(posRaw).trim().toUpperCase();
    if (posStr === '0' || posStr === 'OFF' || posStr === 'NONE') {
      activeThrow = 'OFF';
    } else if (posStr === '2' || posStr === 'B' || posStr === 'NC' || posStr === 'RIGHT' || posStr === 'DOWN') {
      activeThrow = 'B';
    } else {
      activeThrow = 'A';
    }
  } else if (p.closed === false) {
    activeThrow = 'B';
  }

  if (activeThrow === 'OFF') {
    return { activePairs: [], activeThrow };
  }

  const candidateGroups: Array<[string[], string[]]> =
    activeThrow === 'A'
      ? [
          [['com'], ['no', 'a', 't1', '1']],
          [['com1'], ['no1', 'a1']],
          [['com2'], ['no2', 'a2']],
          [['2'], ['1']],
        ]
      : [
          [['com'], ['nc', 'b', 't2', '3']],
          [['com1'], ['nc1', 'b1']],
          [['com2'], ['nc2', 'b2']],
          [['2'], ['3']],
        ];

  const activePairs: Array<[string, string]> = [];
  const seen = new Set<string>();
  for (const [comAliases, throwAliases] of candidateGroups) {
    const comMatch = findComponentPinNet(comp, netMap, comAliases);
    const throwMatch = findComponentPinNet(comp, netMap, throwAliases);
    if (comMatch && throwMatch && comMatch.pinId !== throwMatch.pinId && comMatch.net !== throwMatch.net) {
      const k = `${comMatch.net}|${throwMatch.net}`;
      if (!seen.has(k)) {
        seen.add(k);
        activePairs.push([comMatch.net, throwMatch.net]);
      }
    }
  }

  return { activePairs, activeThrow };
}

export interface MixedOrDigitalIcEval {
  isPowered: boolean;
  vGnd: number;
  vVcc: number;
  vSup: number;
  vccNet?: string;
  gndNet?: string;
  vccbNet?: string;
  vVccb?: number;
  supplyConductance: number;
  icEnabled: boolean;
  outputTargets: Array<{ net: string; voltage: number }>;
  digitalOut?: number;
  icState?: {
    family: 'LOGIC' | 'ADC' | 'DAC' | 'MEMORY' | 'INTERFACE' | 'RF' | 'PMIC' | 'DISPLAY_DRIVER' | 'AMPLIFIER' | 'ASIC';
    mode: string;
    enabled: boolean;
    chipSelected?: boolean;
    outputEnabled?: boolean;
    writeEnabled?: boolean;
    addressDataReady?: boolean;
    biasVoltageV?: number;
  };
}

type GateOp = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR' | 'BUFFER' | 'MUX' | 'COMPARATOR';

const GATE_TRUTH_EVAL: Record<GateOp, (inputs: boolean[], voltages?: number[]) => boolean> = {
  AND: (ins) => ins.length > 0 && ins.every(Boolean),
  OR: (ins) => ins.some(Boolean),
  NOT: (ins) => !(ins[0] ?? false),
  BUFFER: (ins) => Boolean(ins[0]),
  NAND: (ins) => !(ins.length > 0 && ins.every(Boolean)),
  NOR: (ins) => !ins.some(Boolean),
  XOR: (ins) => ins.filter(Boolean).length % 2 === 1,
  XNOR: (ins) => ins.filter(Boolean).length % 2 === 0,
  MUX: (ins) => {
    const sel = ins.length > 2 && ins[2] ? 1 : 0;
    return Boolean(ins[sel]);
  },
  COMPARATOR: (_ins, vs = []) => (vs[0] ?? 0) > (vs[1] ?? 0),
};

const GATE_OP_RULES: Array<{ op: GateOp; pattern: RegExp }> = [
  { op: 'XNOR', pattern: /\b(?:XNOR|74[A-Z]*266)\b/ },
  { op: 'XOR', pattern: /\b(?:XOR|74[A-Z]*86[A-Z]*|CD4070)\b/ },
  { op: 'NAND', pattern: /\b(?:NAND|74[A-Z]*00[A-Z]*|74[A-Z]*10[A-Z]*|74[A-Z]*20[A-Z]*|CD4011)\b/ },
  { op: 'NOR', pattern: /\b(?:NOR|74[A-Z]*02[A-Z]*|74[A-Z]*27[A-Z]*|CD4001)\b/ },
  { op: 'MUX', pattern: /\b(?:MUX|MULTIPLEX(?:ER)?|74[A-Z]*151|74[A-Z]*153|74[A-Z]*157|74[A-Z]*251|74[A-Z]*257|CD405[123]B?)\b/ },
  { op: 'COMPARATOR', pattern: /\b(?:COMPARATOR|LM393|LM339|74[A-Z]*85|74[A-Z]*688|74[A-Z]*521|74[A-Z]*682|CD4585)\b/ },
  { op: 'NOT', pattern: /\b(?:NOT|INVERT(?:ER)?|74[A-Z]*04[A-Z]*|74[A-Z]*14[A-Z]*|74[A-Z]*1G(?:04|14)|CD4069|CD40106|CD4049)\b/ },
  { op: 'OR', pattern: /\b(?:OR|74[A-Z]*32[A-Z]*|CD4071)\b/ },
  { op: 'BUFFER', pattern: /\b(?:BUFFER|DRIVER|74[A-Z]*125|74[A-Z]*244|74[A-Z]*245|74[A-Z]*541|CD4050)\b/ },
];

function inferGateOp(comp: CircuitComponent): GateOp {
  const hint = `${comp.type} ${comp.subType || ''} ${comp.label || ''} ${comp.value || ''} ${comp.templateId || ''} ${String(comp.parameters?.logicOp ?? '')}`.toUpperCase();
  for (const rule of GATE_OP_RULES) {
    if (rule.pattern.test(hint)) return rule.op;
  }
  return 'AND';
}

function resolveIcSupplyConductance(comp: CircuitComponent, vSup: number, activeMaFallback: number, enabled: boolean): number {
  const qMa = parseNumericParam(comp.parameters?.quiescentCurrentMa, activeMaFallback);
  const effMa = enabled ? Math.max(0.2, qMa) : Math.max(0.02, qMa * 0.05);
  return (effMa / 1000) / Math.max(1.0, vSup);
}

function isActiveLowPinMatch(comp: CircuitComponent, pinId: string): boolean {
  const pin = (comp.pins || []).find((p) => p.id === pinId);
  const raw = `${pin?.id || ''} ${pin?.name || ''}`.toLowerCase();
  return raw.includes('~') || raw.includes('/') || /_(n|b|bar)\b|\bn_(cs|ce|oe|we|re|en)\b/.test(raw);
}

function evaluateMemoryIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const highThresh = vGnd + 0.5 * vSup;
  const outputTargets: Array<{ net: string; voltage: number }> = [];

  const csExplicit = findComponentPinNet(comp, netMap, ['cs', '~cs', 'cs_n', 'ce', '~ce', 'ce_n', 'ss']);
  const csMatch = csExplicit ?? findComponentPinNet(comp, netMap, ['in1']);
  const oeMatch = findComponentPinNet(comp, netMap, ['oe', '~oe', 'oe_n', 'rd']);
  const weMatch = findComponentPinNet(comp, netMap, ['we', '~we', 'we_n', 'wr']);
  const wpMatch = findComponentPinNet(comp, netMap, ['wp', '~wp']);
  const outMatch = findComponentPinNet(comp, netMap, ['out', 'dout', 'miso', 'so', 'q', 'd0']);

  const claimedPins = new Set<string>(
    [csMatch?.pinId, oeMatch?.pinId, weMatch?.pinId, wpMatch?.pinId, outMatch?.pinId].filter(Boolean) as string[]
  );

  const csConn = Boolean(csMatch && isNetExternallyConnected(csMatch.net));
  const oeConn = Boolean(oeMatch && isNetExternallyConnected(oeMatch.net));
  const weConn = Boolean(weMatch && isNetExternallyConnected(weMatch.net));
  const wpConn = Boolean(wpMatch && isNetExternallyConnected(wpMatch.net));

  // CS/CE, OE, WE are active-low on standard EEPROM/Flash/SRAM unless explicitly active-high
  const csActive = csConn ? (nodeVoltages[csMatch!.net] ?? 0) < highThresh : true;
  const oeActive = oeConn ? (nodeVoltages[oeMatch!.net] ?? 0) < highThresh : true;
  const wpProtected = wpConn ? (nodeVoltages[wpMatch!.net] ?? 0) >= highThresh : false;
  const weActive = weConn && !wpProtected ? (nodeVoltages[weMatch!.net] ?? 0) < highThresh : false;

  let addrDataPins = 0;
  let addrValue = 0;
  for (const pin of comp.pins || []) {
    if (claimedPins.has(pin.id)) continue;
    const net = netMap.get(`${comp.id}:${pin.id}`);
    if (!net || net === vccNet || net === gndNet || net === outMatch?.net) continue;
    if (!isNetExternallyConnected(net)) continue;
    const tokens = pinTokens(pin);
    if (tokens.some((tok) => /^(a\d*|d\d*|io\d+|in\d+|sck|scl|mosi|sda|addr|data)$/i.test(tok))) {
      addrDataPins++;
      if ((nodeVoltages[net] ?? 0) >= highThresh) {
        addrValue = (addrValue << 1) | 1;
      } else {
        addrValue <<= 1;
      }
    }
  }

  const addressDataReady =
    addrDataPins > 0 ||
    comp.parameters?.address !== undefined ||
    comp.parameters?.storedByte !== undefined ||
    csConn;
  const readActive = isPowered && csActive && oeActive && !weActive;
  const writeActive = isPowered && csActive && weActive;
  const icEnabled = isPowered && csActive;

  const storedBit = comp.parameters?.storedByte !== undefined
    ? ((Number(comp.parameters.storedByte) ^ addrValue) & 1) === 1
    : true;
  const outV = readActive ? (storedBit ? vVcc : vGnd) : (isPowered ? vGnd : 0);

  if (outMatch) {
    outputTargets.push({ net: outMatch.net, voltage: outV });
  }

  const mode = !isPowered
    ? 'UNPOWERED'
    : !csActive
      ? 'STANDBY'
      : writeActive
        ? 'WRITE'
        : readActive
          ? 'READ'
          : 'OUTPUT_DISABLED';

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 2.0, icEnabled) : 0,
    icEnabled,
    outputTargets,
    digitalOut: readActive && storedBit ? 1 : 0,
    icState: {
      family: 'MEMORY',
      mode,
      enabled: icEnabled,
      chipSelected: isPowered && csActive,
      outputEnabled: isPowered && csActive && oeActive,
      writeEnabled: writeActive,
      addressDataReady: isPowered && addressDataReady,
    },
  };
}

function evaluateInterfaceIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const vccbMatch = findComponentPinNet(comp, netMap, ['vccb', 'hv', 'vcc2', 'vdd2']);
  const vccbNet = vccbMatch && vccbMatch.net !== vccNet ? vccbMatch.net : undefined;
  const vccbConn = Boolean(vccbNet && isNetExternallyConnected(vccbNet));
  const vVccb = vccbConn && vccbNet ? (nodeVoltages[vccbNet] || 0) : vVcc;
  const effectivePowered = vccbNet ? isPowered && vccbConn && (vVccb - vGnd) >= 1.2 : isPowered;
  const highThreshA = vGnd + 0.5 * vSup;
  const highThreshB = vGnd + 0.5 * Math.max(1.2, vVccb - vGnd);

  const enMatch = findComponentPinNet(comp, netMap, ['en', 'oe', '~oe', 'oe_n', 'de', '~en', 'en_n']);
  const csMatch = findComponentPinNet(comp, netMap, ['cs', '~cs', 'cs_n', 'ss']);
  const shdnMatch = findComponentPinNet(comp, netMap, ['shdn', 'pwdn', 'pdn', '~shdn']);
  const reMatch = findComponentPinNet(comp, netMap, ['re', '~re', 're_n']);
  const dirMatch = findComponentPinNet(comp, netMap, ['dir']);

  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const csConn = Boolean(csMatch && isNetExternallyConnected(csMatch.net));
  const shdnConn = Boolean(shdnMatch && isNetExternallyConnected(shdnMatch.net));
  const reConn = Boolean(reMatch && isNetExternallyConnected(reMatch.net));
  const dirConn = Boolean(dirMatch && isNetExternallyConnected(dirMatch.net));

  const enActive = enConn
    ? isActiveLowPinMatch(comp, enMatch!.pinId)
      ? (nodeVoltages[enMatch!.net] ?? 0) < highThreshA
      : (nodeVoltages[enMatch!.net] ?? 0) >= highThreshA
    : true;
  const csActive = csConn ? (nodeVoltages[csMatch!.net] ?? 0) < highThreshA : true;
  const notShutdown = shdnConn
    ? isActiveLowPinMatch(comp, shdnMatch!.pinId)
      ? (nodeVoltages[shdnMatch!.net] ?? 0) >= highThreshA
      : (nodeVoltages[shdnMatch!.net] ?? 0) < highThreshA
    : true;
  const reActive = reConn ? (nodeVoltages[reMatch!.net] ?? 0) < highThreshA : true;
  const dirAtoB = dirConn ? (nodeVoltages[dirMatch!.net] ?? 0) >= highThreshA : true;

  const icEnabled = effectivePowered && enActive && csActive && notShutdown;
  const outputTargets: Array<{ net: string; voltage: number }> = [];

  const aPin = findComponentPinNet(comp, netMap, ['a1', 'a', 'in1', 'di', 'tx', 'txd', 'in']);
  const bPin = findComponentPinNet(comp, netMap, ['b1', 'b', 'out', 'y', 'canh', 'ro', 'rx', 'rxd']);
  const bNegPin = findComponentPinNet(comp, netMap, ['z', 'canl', 'b_neg']);

  let outHigh = false;
  if (dirAtoB) {
    if (bPin && bPin.net !== vccNet && bPin.net !== gndNet && bPin.net !== vccbNet) {
      const inHigh = aPin && isNetExternallyConnected(aPin.net)
        ? (nodeVoltages[aPin.net] ?? 0) >= highThreshA
        : false;
      outHigh = icEnabled && inHigh;
      const targetHigh = vccbNet ? vVccb : vVcc;
      outputTargets.push({ net: bPin.net, voltage: effectivePowered ? (outHigh ? targetHigh : vGnd) : 0 });
      if (bNegPin && bNegPin.net !== bPin.net) {
        outputTargets.push({ net: bNegPin.net, voltage: effectivePowered ? (icEnabled && !inHigh ? targetHigh : vGnd) : 0 });
      }
    }
  } else {
    if (aPin && aPin.net !== vccNet && aPin.net !== gndNet && aPin.net !== vccbNet) {
      const inHigh = bPin && isNetExternallyConnected(bPin.net)
        ? (nodeVoltages[bPin.net] ?? 0) >= highThreshB
        : false;
      outHigh = icEnabled && reActive && inHigh;
      outputTargets.push({ net: aPin.net, voltage: effectivePowered ? (outHigh ? vVcc : vGnd) : 0 });
    }
  }

  const mode = !effectivePowered
    ? 'UNPOWERED'
    : !icEnabled
      ? 'DISABLED'
      : vccbNet
        ? (dirAtoB ? 'TRANSLATE_A_TO_B' : 'TRANSLATE_B_TO_A')
        : 'ACTIVE';

  return {
    isPowered: effectivePowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    vccbNet,
    vVccb,
    supplyConductance: effectivePowered ? resolveIcSupplyConductance(comp, vSup, 3.0, icEnabled) : 0,
    icEnabled,
    outputTargets,
    digitalOut: icEnabled && outHigh ? 1 : 0,
    icState: {
      family: 'INTERFACE',
      mode,
      enabled: icEnabled,
      chipSelected: effectivePowered && csActive,
      outputEnabled: effectivePowered && enActive,
    },
  };
}

function evaluateRfIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const highThresh = vGnd + 0.5 * vSup;

  const enMatch = findComponentPinNet(comp, netMap, ['en', 'ce', 'tx_en', 'rx_en', '~shdn']);
  const shdnMatch = findComponentPinNet(comp, netMap, ['shdn', 'pwdn', 'pdn', '~en']);
  const csMatch = findComponentPinNet(comp, netMap, ['cs', '~cs', 'cs_n']);
  const inMatch = findComponentPinNet(comp, netMap, ['rf_in', 'rfin', 'in1', 'in']);
  const biasMatch = findComponentPinNet(comp, netMap, ['vbias', 'bias', 'vctrl']);
  const outMatch = findComponentPinNet(comp, netMap, ['rf_out', 'rfout', 'pa_out', 'out']);

  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const shdnConn = Boolean(shdnMatch && isNetExternallyConnected(shdnMatch.net));
  const csConn = Boolean(csMatch && isNetExternallyConnected(csMatch.net));

  const enActive = enConn
    ? isActiveLowPinMatch(comp, enMatch!.pinId)
      ? (nodeVoltages[enMatch!.net] ?? 0) < highThresh
      : (nodeVoltages[enMatch!.net] ?? 0) >= highThresh
    : true;
  const notShutdown = shdnConn
    ? isActiveLowPinMatch(comp, shdnMatch!.pinId)
      ? (nodeVoltages[shdnMatch!.net] ?? 0) >= highThresh
      : (nodeVoltages[shdnMatch!.net] ?? 0) < highThresh
    : true;
  const csActive = csConn ? (nodeVoltages[csMatch!.net] ?? 0) < highThresh : true;

  const rfEnabled = isPowered && enActive && notShutdown && csActive;
  const biasVoltageV = rfEnabled
    ? Math.round((vGnd + Math.min(vSup * 0.85, Number(comp.parameters?.biasVoltageV ?? vSup * 0.5))) * 1000) / 1000
    : 0;

  const outputTargets: Array<{ net: string; voltage: number }> = [];
  if (biasMatch && biasMatch.net !== vccNet && biasMatch.net !== gndNet) {
    outputTargets.push({ net: biasMatch.net, voltage: rfEnabled ? biasVoltageV : (isPowered ? vGnd : 0) });
  }
  if (outMatch && outMatch.net !== vccNet && outMatch.net !== gndNet) {
    let outV = 0;
    if (rfEnabled) {
      if (inMatch && isNetExternallyConnected(inMatch.net)) {
        const gain = Math.max(1.0, Number(comp.parameters?.gainLinear ?? 2.0));
        const vIn = Math.max(0, (nodeVoltages[inMatch.net] ?? 0) - vGnd);
        outV = vGnd + Math.min(vSup, Math.max(biasVoltageV - vGnd, vIn * gain));
      } else {
        outV = biasVoltageV;
      }
    } else if (isPowered) {
      outV = vGnd;
    }
    outputTargets.push({ net: outMatch.net, voltage: outV });
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 12.0, rfEnabled) : 0,
    icEnabled: rfEnabled,
    outputTargets,
    digitalOut: rfEnabled ? 1 : 0,
    icState: {
      family: 'RF',
      mode: !isPowered ? 'UNPOWERED' : rfEnabled ? 'ACTIVE_BIAS' : 'SHUTDOWN',
      enabled: rfEnabled,
      chipSelected: isPowered && csActive,
      outputEnabled: rfEnabled,
      biasVoltageV,
    },
  };
}

const SPECIALIZED_ASIC_IC_TYPES = new Set([
  'ASIC_IC',
  'DRIVER_IC',
  'SENSOR_IC',
  'AUTOMATION_IC',
  'SUPERVISOR_IC',
  'CLOCK_IC',
  'SECURITY_IC',
  'ISOLATOR_IC',
  'VIDEO_IC',
  'ANALOG_SWITCH_IC',
  'VOLTAGE_REF_IC',
  'CODEC_IC',
]);

const MIXED_OR_DIGITAL_IC_EXACT = new Set([
  'LOGIC_IC',
  'ADC_IC',
  'DAC_IC',
  'MEMORY_IC',
  'INTERFACE_IC',
  'RF_IC',
  'PMIC_IC',
  'DISPLAY_DRIVER_IC',
  'AUDIO_IC',
  ...SPECIALIZED_ASIC_IC_TYPES,
]);

export function isMixedOrDigitalIcType(comp: CircuitComponent): boolean {
  const t = comp.type || '';
  if (
    t === 'LOGIC_74HC595' ||
    t === 'LOGIC_CD4017' ||
    t === 'LOGIC_74HC74' ||
    t === 'IC_L293D' ||
    t === 'DRIVER_L298N' ||
    t === 'IC_ULN2003' ||
    t === 'DRIVER_IR2104'
  ) {
    return false;
  }
  return t.startsWith('LOGIC_') || t.startsWith('AMPLIFIER_') || MIXED_OR_DIGITAL_IC_EXACT.has(t);
}

function evaluateAmplifierIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const highThresh = vGnd + 0.5 * vSup;
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'mute', '~shdn', 'shdn', 'pwdn']);
  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const enActive = enConn
    ? (enMatch!.pinId.toLowerCase().includes('shdn') || enMatch!.pinId.toLowerCase().includes('mute') || enMatch!.pinId.toLowerCase().includes('pwdn'))
      ? isActiveLowPinMatch(comp, enMatch!.pinId)
        ? (nodeVoltages[enMatch!.net] ?? 0) >= highThresh
        : (nodeVoltages[enMatch!.net] ?? 0) < highThresh
      : (nodeVoltages[enMatch!.net] ?? 0) >= highThresh
    : true;

  const ampEnabled = isPowered && enActive;
  const gainDb = parseNumericParam(comp.parameters?.gainDb, 24);
  const gainLinear = Math.max(1.0, Math.min(100, parseNumericParam(comp.parameters?.gainLinear, Math.pow(10, gainDb / 20))));
  const vMid = vGnd + 0.5 * vSup;
  const outputTargets: Array<{ net: string; voltage: number }> = [];

  const clampRail = (v: number) => Math.max(vGnd, Math.min(vVcc, v));

  // BTL stereo amplifier outputs (e.g., AMPLIFIER_PAM8403: l_in/r_in -> l_out_p/l_out_n, r_out_p/r_out_n)
  const channels: Array<{ inAliases: string[]; outP: string[]; outN: string[] }> = [
    { inAliases: ['l_in', 'lin', 'in_l'], outP: ['l_out_p', 'lout+', 'out_l+'], outN: ['l_out_n', 'lout-', 'out_l-'] },
    { inAliases: ['r_in', 'rin', 'in_r'], outP: ['r_out_p', 'rout+', 'out_r+'], outN: ['r_out_n', 'rout-', 'out_r-'] },
  ];
  let handledBtl = false;
  let anyClipped = false;

  for (const ch of channels) {
    const inM = findComponentPinNet(comp, netMap, ch.inAliases);
    const outPM = findComponentPinNet(comp, netMap, ch.outP);
    const outNM = findComponentPinNet(comp, netMap, ch.outN);
    if (!outPM && !outNM) continue;
    handledBtl = true;
    const vIn = inM && isNetExternallyConnected(inM.net) ? (nodeVoltages[inM.net] ?? vMid) - vGnd : 0;
    const vAc = inM && isNetExternallyConnected(inM.net) ? vIn - (vSup * 0.5) : 0;
    const rawDiff = vAc * gainLinear;
    if (Math.abs(rawDiff) > vSup) anyClipped = true;
    const halfSwing = Math.max(-0.5 * vSup, Math.min(0.5 * vSup, rawDiff * 0.5));
    if (outPM) outputTargets.push({ net: outPM.net, voltage: ampEnabled ? clampRail(vMid + halfSwing) : (isPowered ? vGnd : 0) });
    if (outNM) outputTargets.push({ net: outNM.net, voltage: ampEnabled ? clampRail(vMid - halfSwing) : (isPowered ? vGnd : 0) });
  }

  // Generic single-ended AUDIO_IC (`IN1`, `OUT`)
  if (!handledBtl) {
    const inM = findComponentPinNet(comp, netMap, ['in1', 'in', 'ain']);
    const outM = findComponentPinNet(comp, netMap, ['out', 'aout', 'vo']);
    if (outM && outM.net !== vccNet && outM.net !== gndNet) {
      const vIn = inM && isNetExternallyConnected(inM.net) ? Math.max(0, (nodeVoltages[inM.net] ?? 0) - vGnd) : 0;
      const rawOut = vGnd + vIn * gainLinear;
      if (rawOut > vVcc) anyClipped = true;
      const outV = ampEnabled ? (inM && isNetExternallyConnected(inM.net) ? clampRail(rawOut) : vMid) : (isPowered ? vGnd : 0);
      outputTargets.push({ net: outM.net, voltage: outV });
    }
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 10.0, ampEnabled) : 0,
    icEnabled: ampEnabled,
    outputTargets,
    digitalOut: ampEnabled ? 1 : 0,
    icState: {
      family: 'AMPLIFIER',
      mode: !isPowered ? 'UNPOWERED' : !ampEnabled ? 'STANDBY' : anyClipped ? 'CLIPPING' : 'ACTIVE_GAIN',
      enabled: ampEnabled,
      outputEnabled: ampEnabled,
      biasVoltageV: ampEnabled ? Math.round(vMid * 1000) / 1000 : 0,
    },
  };
}

function evaluatePmicIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const highThresh = vGnd + 0.5 * vSup;
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'pwron', 'pwr_en', 'in1']);
  const shdnMatch = findComponentPinNet(comp, netMap, ['shdn', '~shdn', 'nshdn']);
  const outMatch = findComponentPinNet(comp, netMap, ['out', 'vout', 'pgood', 'sys']);

  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const shdnConn = Boolean(shdnMatch && isNetExternallyConnected(shdnMatch.net));
  const enActive = enConn ? (nodeVoltages[enMatch!.net] ?? 0) >= highThresh : true;
  const notShdn = shdnConn
    ? isActiveLowPinMatch(comp, shdnMatch!.pinId)
      ? (nodeVoltages[shdnMatch!.net] ?? 0) >= highThresh
      : (nodeVoltages[shdnMatch!.net] ?? 0) < highThresh
    : true;

  const pmicEnabled = isPowered && enActive && notShdn;
  const reqOutV = parseNumericParam(comp.parameters?.vOut ?? comp.parameters?.outputVoltageV, Math.min(3.3, vSup));
  const targetOutV = pmicEnabled ? vGnd + Math.min(vSup, Math.max(0.8, reqOutV)) : (isPowered ? vGnd : 0);

  const outputTargets: Array<{ net: string; voltage: number }> = [];
  if (outMatch && outMatch.net !== vccNet && outMatch.net !== gndNet) {
    outputTargets.push({ net: outMatch.net, voltage: targetOutV });
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 5.0, pmicEnabled) : 0,
    icEnabled: pmicEnabled,
    outputTargets,
    digitalOut: pmicEnabled ? 1 : 0,
    icState: {
      family: 'PMIC',
      mode: !isPowered ? 'UNPOWERED' : pmicEnabled ? 'POWER_GOOD' : 'DISABLED',
      enabled: pmicEnabled,
      outputEnabled: pmicEnabled,
    },
  };
}

function evaluateDisplayDriverIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const highThresh = vGnd + 0.5 * vSup;
  const csMatch = findComponentPinNet(comp, netMap, ['cs', '~cs', 'cs_n', 'in1']);
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'oe', 'blank', '~oe']);
  const outMatch = findComponentPinNet(comp, netMap, ['out', 'seg', 'dout', 'q']);

  const csConn = Boolean(csMatch && isNetExternallyConnected(csMatch.net));
  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const csActive = csConn
    ? csMatch!.pinId.toLowerCase() === 'in1'
      ? (nodeVoltages[csMatch!.net] ?? 0) >= highThresh || (nodeVoltages[csMatch!.net] ?? 0) < highThresh
      : (nodeVoltages[csMatch!.net] ?? 0) < highThresh
    : true;
  const enActive = enConn
    ? (enMatch!.pinId.toLowerCase().includes('blank') || isActiveLowPinMatch(comp, enMatch!.pinId))
      ? (nodeVoltages[enMatch!.net] ?? 0) < highThresh
      : (nodeVoltages[enMatch!.net] ?? 0) >= highThresh
    : true;

  // If generic IN1 is connected and explicitly 0V while IO2/data is absent, drive active when cs/en valid
  const dataPin = findComponentPinNet(comp, netMap, ['sda', 'mosi', 'din', 'io2', 'in1']);
  const dataHigh = dataPin && isNetExternallyConnected(dataPin.net) ? (nodeVoltages[dataPin.net] ?? 0) >= highThresh : true;
  const driverActive = isPowered && csActive && enActive && dataHigh;

  const outputTargets: Array<{ net: string; voltage: number }> = [];
  if (outMatch && outMatch.net !== vccNet && outMatch.net !== gndNet) {
    outputTargets.push({ net: outMatch.net, voltage: driverActive ? vVcc : (isPowered ? vGnd : 0) });
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 6.0, driverActive) : 0,
    icEnabled: isPowered && csActive && enActive,
    outputTargets,
    digitalOut: driverActive ? 1 : 0,
    icState: {
      family: 'DISPLAY_DRIVER',
      mode: !isPowered ? 'UNPOWERED' : driverActive ? 'DRIVE_ACTIVE' : 'BLANKED',
      enabled: isPowered && csActive && enActive,
      chipSelected: isPowered && csActive,
      outputEnabled: driverActive,
    },
  };
}

function evaluateSpecializedAsicOrAnalogIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  pwr: { isPowered: boolean; vGnd: number; vVcc: number; vSup: number; vccNet?: string; gndNet?: string }
): MixedOrDigitalIcEval {
  const { isPowered, vGnd, vVcc, vSup, vccNet, gndNet } = pwr;
  const t = comp.type || '';
  const highThresh = vGnd + 0.5 * vSup;
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'oe', '~shdn', 'shdn', 'cs', '~cs']);
  const inMatch = findComponentPinNet(comp, netMap, ['in1', 'in', 'ain', 'io2']);
  const outMatch = findComponentPinNet(comp, netMap, ['out', 'vout', 'q', 'y']);

  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const enActive = enConn
    ? (enMatch!.pinId.toLowerCase().includes('shdn') || enMatch!.pinId.toLowerCase().includes('cs') || isActiveLowPinMatch(comp, enMatch!.pinId))
      ? (nodeVoltages[enMatch!.net] ?? 0) < highThresh
      : (nodeVoltages[enMatch!.net] ?? 0) >= highThresh
    : true;
  const icEnabled = isPowered && enActive;

  let outV = 0;
  let digitalOut = 0;
  let mode = !isPowered ? 'UNPOWERED' : !icEnabled ? 'DISABLED' : 'ACTIVE';

  if (icEnabled) {
    if (t === 'VOLTAGE_REF_IC') {
      const refV = parseNumericParam(comp.parameters?.vRef ?? comp.parameters?.referenceVoltageV, Math.min(2.5, vSup));
      outV = vGnd + Math.min(vSup, Math.max(0.5, refV));
      digitalOut = 1;
      mode = 'VREF_LOCKED';
    } else if (t === 'SUPERVISOR_IC') {
      const vSense = inMatch && isNetExternallyConnected(inMatch.net) ? (nodeVoltages[inMatch.net] ?? 0) - vGnd : vSup;
      const vReset = parseNumericParam(comp.parameters?.resetThresholdV, Math.min(2.93, vSup * 0.8));
      const healthy = vSense >= vReset;
      outV = healthy ? vVcc : vGnd;
      digitalOut = healthy ? 1 : 0;
      mode = healthy ? 'POWER_OK' : 'RESET_ASSERTED';
    } else if (t === 'ANALOG_SWITCH_IC') {
      const ctrlMatch = findComponentPinNet(comp, netMap, ['sel', 'ctrl', 'io2', 'en']);
      const swClosed = ctrlMatch && isNetExternallyConnected(ctrlMatch.net) ? (nodeVoltages[ctrlMatch.net] ?? 0) >= highThresh : true;
      const vIn = inMatch && isNetExternallyConnected(inMatch.net) ? (nodeVoltages[inMatch.net] ?? 0) : vGnd;
      outV = swClosed ? vIn : vGnd;
      digitalOut = swClosed && outV >= highThresh ? 1 : 0;
      mode = swClosed ? 'SWITCH_CLOSED' : 'SWITCH_OPEN';
    } else {
      const inConn = Boolean(inMatch && isNetExternallyConnected(inMatch.net));
      const inHigh = inConn ? (nodeVoltages[inMatch!.net] ?? 0) >= highThresh : true;
      outV = inHigh ? vVcc : vGnd;
      digitalOut = inHigh ? 1 : 0;
    }
  } else if (isPowered) {
    outV = vGnd;
  }

  const outputTargets: Array<{ net: string; voltage: number }> = [];
  if (outMatch && outMatch.net !== vccNet && outMatch.net !== gndNet) {
    outputTargets.push({ net: outMatch.net, voltage: outV });
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance: isPowered ? resolveIcSupplyConductance(comp, vSup, 3.0, icEnabled) : 0,
    icEnabled,
    outputTargets,
    digitalOut,
    icState: {
      family: 'ASIC',
      mode,
      enabled: icEnabled,
      outputEnabled: icEnabled,
    },
  };
}

/**
 * Compact table-driven digital IC (gate, MUX, comparator), ADC/DAC,
 * MEMORY_IC / INTERFACE_IC / RF_IC, and Phase 6 PMIC/DISPLAY_DRIVER/AMPLIFIER/ASIC evaluator
 * driven by live MNA node voltages.
 */
export function evaluateMixedOrDigitalIc(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): MixedOrDigitalIcEval {
  const vccMatch = findComponentPinNet(comp, netMap, ['vcc', 'vdd', 'vcca', 'vs', '14', '16', '20', '28']);
  const gndMatch = findComponentPinNet(comp, netMap, ['gnd', 'vss', 'vssa', '7', '8', '10']);
  const vccNet = vccMatch?.net;
  const gndNet = gndMatch?.net;

  const hasPowerPins = Boolean(vccMatch && gndMatch);
  const vVcc = hasPowerPins && vccNet ? (nodeVoltages[vccNet] || 0) : 5.0;
  const vGnd = hasPowerPins && gndNet ? (nodeVoltages[gndNet] || 0) : 0.0;
  const vSup = vVcc - vGnd;

  const minSupplyV = Math.max(1.2, Math.min(3.3, parseNumericParam(comp.parameters?.supplyVoltageMinV, 1.8)));
  const isPowered = hasPowerPins
    ? Boolean(
        vSup >= minSupplyV &&
          vccNet !== gndNet &&
          isNetExternallyConnected(vccNet) &&
          isNetExternallyConnected(gndNet)
      )
    : true;

  const t = comp.type || '';
  const pwr = { isPowered, vGnd, vVcc, vSup, vccNet, gndNet };
  if (t === 'MEMORY_IC') {
    return evaluateMemoryIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (t === 'INTERFACE_IC') {
    return evaluateInterfaceIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (t === 'RF_IC') {
    return evaluateRfIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (t === 'AUDIO_IC' || t.startsWith('AMPLIFIER_')) {
    return evaluateAmplifierIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (t === 'PMIC_IC') {
    return evaluatePmicIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (t === 'DISPLAY_DRIVER_IC') {
    return evaluateDisplayDriverIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }
  if (SPECIALIZED_ASIC_IC_TYPES.has(t)) {
    return evaluateSpecializedAsicOrAnalogIc(comp, netMap, nodeVoltages, isNetExternallyConnected, pwr);
  }

  const outputTargets: Array<{ net: string; voltage: number }> = [];
  const highThresh = vGnd + 0.5 * vSup;
  const supplyConductance = isPowered ? 1.0 / 5000.0 : 0;

  // 1. Taxonomy ADC_IC: quantize analog IN1 onto OUT + bit lines IO2..
  if (t === 'ADC_IC') {
    const inPin = findComponentPinNet(comp, netMap, ['in1', 'in', 'ain', 'vin']);
    const outPin = findComponentPinNet(comp, netMap, ['out', 'dout', 'q']);
    const bits = Math.max(4, Math.min(16, Number(comp.parameters?.resolutionBits ?? 8)));
    const maxCode = (1 << bits) - 1;
    const vInRaw = inPin ? (nodeVoltages[inPin.net] || 0) - vGnd : 0;
    const clampedV = Math.max(0, Math.min(vSup, vInRaw));
    const code = Math.round((clampedV / Math.max(0.1, vSup)) * maxCode);
    const outV = isPowered ? vGnd + (code / maxCode) * vSup : 0;
    if (outPin) outputTargets.push({ net: outPin.net, voltage: outV });
    for (const p of comp.pins || []) {
      const m = `${p.id} ${p.name || ''}`.match(/\b(?:IO|D)(\d+)\b/i);
      if (m) {
        const net = netMap.get(`${comp.id}:${p.id}`);
        if (net && isNetExternallyConnected(net)) {
          const bitIdx = Math.max(0, parseInt(m[1], 10) - 2);
          outputTargets.push({ net, voltage: isPowered && ((code >> bitIdx) & 1) === 1 ? vVcc : vGnd });
        }
      }
    }
    return {
      isPowered,
      vGnd,
      vVcc,
      vSup,
      vccNet,
      gndNet,
      supplyConductance,
      icEnabled: isPowered,
      outputTargets,
      digitalOut: isPowered && code >= maxCode / 2 ? 1 : 0,
      icState: { family: 'ADC', mode: isPowered ? 'SAMPLE' : 'UNPOWERED', enabled: isPowered },
    };
  }

  // 2. Taxonomy DAC_IC: reconstruct stepped analog OUT from wired binary inputs or digitalCode
  if (t === 'DAC_IC') {
    const outPin = findComponentPinNet(comp, netMap, ['out', 'vout', 'aout']);
    let code = 0;
    let maxCode = 1;
    if (comp.parameters?.digitalCode !== undefined) {
      const bits = Math.max(4, Math.min(16, Number(comp.parameters?.resolutionBits ?? 8)));
      maxCode = (1 << bits) - 1;
      code = Math.max(0, Math.min(maxCode, Number(comp.parameters.digitalCode) || 0));
    } else {
      const inPins = (comp.pins || []).filter((p) => {
        const tokens = pinTokens(p);
        return tokens.some((tok) => /^(in\d*|io\d+|d\d+)$/i.test(tok));
      });
      const wiredIns = inPins.filter((p) => isNetExternallyConnected(netMap.get(`${comp.id}:${p.id}`)));
      const bitsToUse = wiredIns.length > 0 ? wiredIns : inPins.slice(0, 1);
      maxCode = Math.max(1, (1 << Math.min(12, bitsToUse.length)) - 1);
      bitsToUse.forEach((p, idx) => {
        const net = netMap.get(`${comp.id}:${p.id}`);
        const v = net ? (nodeVoltages[net] || 0) : 0;
        if (v >= highThresh) code |= 1 << idx;
      });
    }
    const outV = isPowered ? vGnd + (code / maxCode) * vSup : 0;
    if (outPin) outputTargets.push({ net: outPin.net, voltage: outV });
    return {
      isPowered,
      vGnd,
      vVcc,
      vSup,
      vccNet,
      gndNet,
      supplyConductance,
      icEnabled: isPowered,
      outputTargets,
      digitalOut: isPowered && code > 0 ? 1 : 0,
      icState: { family: 'DAC', mode: isPowered ? 'CONVERT' : 'UNPOWERED', enabled: isPowered },
    };
  }

  // 3. Multi-gate DIP LOGIC_IC packages (1A/1B/1Y .. 4A/4B/4Y)
  const op = inferGateOp(comp);
  const evalGate = GATE_TRUTH_EVAL[op];
  let anyOutHigh = false;
  let handledChannel = false;

  for (const prefix of ['', '1', '2', '3', '4', '5', '6']) {
    const yMatch = findComponentPinNet(comp, netMap, [`${prefix}y`, ...(prefix === '' ? ['out', 'q'] : [])]);
    if (!yMatch || yMatch.net === vccNet || yMatch.net === gndNet) continue;
    const inAliases = [`${prefix}a`, `${prefix}b`, `${prefix}c`, `${prefix}d`, ...(prefix === '' ? ['s', 'sel', 'in+', 'in-'] : [])];
    const vs: number[] = [];
    const bools: boolean[] = [];
    for (const alias of inAliases) {
      const m = findComponentPinNet(comp, netMap, [alias]);
      if (m && m.net !== yMatch.net) {
        const v = nodeVoltages[m.net] ?? 0;
        vs.push(v);
        bools.push(v >= highThresh);
      }
    }
    if (bools.length === 0) continue;
    handledChannel = true;
    const resHigh = isPowered ? evalGate(bools, vs) : false;
    if (resHigh) anyOutHigh = true;
    outputTargets.push({ net: yMatch.net, voltage: isPowered ? (resHigh ? vVcc : vGnd) : 0 });
  }

  // 4. Generic taxonomy LOGIC_IC (`IN1`, `IO2..`, `OUT`)
  if (!handledChannel) {
    const outMatch = findComponentPinNet(comp, netMap, ['out', 'y', 'q']);
    if (outMatch) {
      const inNets: string[] = [];
      const in1 = findComponentPinNet(comp, netMap, ['in1', 'in', 'a']);
      if (in1) inNets.push(in1.net);
      for (const p of comp.pins || []) {
        const tokens = pinTokens(p);
        if (tokens.some((tok) => /^io\d+$|^in[2-9]\d*$|^b$|^s$|^sel$/i.test(tok))) {
          const net = netMap.get(`${comp.id}:${p.id}`);
          if (net && net !== outMatch.net && !inNets.includes(net) && isNetExternallyConnected(net)) {
            inNets.push(net);
          }
        }
      }
      const vs = inNets.map((n) => nodeVoltages[n] ?? 0);
      const bools = vs.map((v) => v >= highThresh);
      const resHigh = isPowered && bools.length > 0 ? evalGate(bools, vs) : false;
      anyOutHigh = resHigh;
      outputTargets.push({ net: outMatch.net, voltage: isPowered ? (resHigh ? vVcc : vGnd) : 0 });
    }
  }

  return {
    isPowered,
    vGnd,
    vVcc,
    vSup,
    vccNet,
    gndNet,
    supplyConductance,
    icEnabled: isPowered,
    outputTargets,
    digitalOut: isPowered ? (anyOutHigh ? 1 : 0) : 0,
    icState: { family: 'LOGIC', mode: isPowered ? op : 'UNPOWERED', enabled: isPowered },
  };
}

// ============================================================================
// Phase 5: Taxonomy Display Adapters (LCD, TFT, OLED non-SSD1306, E-Paper)
// ============================================================================

export const TAXONOMY_DISPLAY_TYPES = new Set([
  'LCD_DISPLAY',
  'TFT_DISPLAY',
  'OLED_DISPLAY',
  'EPAPER_DISPLAY',
  'MICROLED_DISPLAY',
  'SPECIALTY_DISPLAY',
]);

export function isTaxonomyDisplay(comp: CircuitComponent): boolean {
  if (TAXONOMY_DISPLAY_TYPES.has(comp.type)) return true;
  return comp.type === 'LED_DISPLAY' && resolveSolverFamily(comp) !== 'DISPLAY_7SEG';
}

export interface TaxonomyDisplayEval {
  isPowered: boolean;
  vccNet?: string;
  gndNet?: string;
  vSup: number;
  vGnd: number;
  backlightAnodeNet?: string;
  backlightCathodeNet?: string;
  blPinNet?: string;
  blDropV: number;
  busProtocol: 'SPI' | 'I2C' | 'PARALLEL' | 'BACKLIGHT_ONLY' | 'NONE';
  busConnected: boolean;
  chipSelected: boolean;
  inReset: boolean;
  framebufferPowered: boolean;
  backlightOn: boolean;
  active: boolean;
  framebufferPowerMw: number;
  backlightPowerMw: number;
  logicConductance: number;
  totalCurrentA: number;
  brightness: number;
}

/**
 * Unified behavioral adapter for taxonomy LCD_DISPLAY, TFT_DISPLAY, OLED_DISPLAY,
 * and EPAPER_DISPLAY variants across SPI, I2C, and parallel pinouts.
 */
export function evaluateTaxonomyDisplay(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): TaxonomyDisplayEval {
  const logicVcc = findComponentPinNet(comp, netMap, ['vcc', 'vdd', '5v', '3v3', 'vin', 'v+']);
  const logicGnd = findComponentPinNet(comp, netMap, ['gnd', 'vss', '0v', 'v-', 'com']);
  const blA = findComponentPinNet(comp, netMap, ['a', 'a1', 'led+', 'bla']);
  const blK = findComponentPinNet(comp, netMap, ['k', 'k1', 'led-', 'blk']);

  const hasLogicPwrPins = Boolean(logicVcc && logicGnd);
  const vccNet = hasLogicPwrPins ? logicVcc?.net : blA?.net;
  const gndNet = hasLogicPwrPins ? logicGnd?.net : blK?.net;

  const pwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );
  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vVcc = vccNet ? (nodeVoltages[vccNet] || 0) : 0;
  const vSup = pwrConn ? vVcc - vGnd : 0;
  const isPowered = pwrConn && vSup >= 1.8;

  // Detect SPI / I2C / Parallel bus connectivity
  const sckNet = findComponentPinNet(comp, netMap, ['sck', 'scl', 'sclk', 'clk'])?.net;
  const sdaNet = findComponentPinNet(comp, netMap, ['sda'])?.net;
  const mosiNet = findComponentPinNet(comp, netMap, ['mosi', 'sdi', 'din'])?.net;
  const csMatch = findComponentPinNet(comp, netMap, ['cs', '~cs', 'cs_n', 'ss']);
  const resMatch = findComponentPinNet(comp, netMap, ['res', 'rst', 'reset', '~res']);
  const rsNet = findComponentPinNet(comp, netMap, ['rs'])?.net;
  const eNet = findComponentPinNet(comp, netMap, ['e', 'en', 'wr'])?.net;

  let parallelDataConn = false;
  for (let i = 0; i <= 7; i++) {
    const dNet = findComponentPinNet(comp, netMap, [`d${i}`])?.net;
    if (dNet && isNetExternallyConnected(dNet)) {
      parallelDataConn = true;
      break;
    }
  }

  let busProtocol: TaxonomyDisplayEval['busProtocol'] = 'NONE';
  let busConnected = false;
  let chipSelected = true;

  if (!hasLogicPwrPins && blA && blK) {
    busProtocol = 'BACKLIGHT_ONLY';
    busConnected = isPowered;
  } else if (mosiNet || (sckNet && csMatch)) {
    busProtocol = 'SPI';
    busConnected = Boolean(sckNet && mosiNet && isNetExternallyConnected(sckNet) && isNetExternallyConnected(mosiNet));
    if (csMatch && isNetExternallyConnected(csMatch.net)) {
      chipSelected = (nodeVoltages[csMatch.net] ?? 0) < vGnd + 0.5 * vSup;
    }
  } else if (sdaNet) {
    busProtocol = 'I2C';
    busConnected = Boolean(sckNet && isNetExternallyConnected(sckNet) && isNetExternallyConnected(sdaNet));
  } else if (rsNet || eNet) {
    busProtocol = 'PARALLEL';
    const ctrlConn = (rsNet && isNetExternallyConnected(rsNet)) || (eNet && isNetExternallyConnected(eNet));
    busConnected = Boolean(ctrlConn && parallelDataConn);
  }

  const inReset = Boolean(
    isPowered &&
      resMatch &&
      isNetExternallyConnected(resMatch.net) &&
      (nodeVoltages[resMatch.net] ?? vVcc) < vGnd + 0.35 * vSup
  );

  // Backlight A/K or BL pin evaluation (check pinId so A/K tied to 5V/GND still resolve)
  const backlightAnodeNet = hasLogicPwrPins && blA && blA.pinId !== logicVcc?.pinId ? blA.net : undefined;
  const backlightCathodeNet = hasLogicPwrPins && blK && blK.pinId !== logicGnd?.pinId ? blK.net : undefined;
  const blPinNet = findComponentPinNet(comp, netMap, ['bl', 'led', 'blk'])?.net;

  let blDropV = 0;
  let backlightOn = false;
  let backlightCurrentA = 0;
  let backlightPowerMw = 0;

  if (isPowered) {
    if (backlightAnodeNet && backlightCathodeNet) {
      const akConn = isNetExternallyConnected(backlightAnodeNet) && isNetExternallyConnected(backlightCathodeNet);
      if (akConn) {
        blDropV = (nodeVoltages[backlightAnodeNet] || 0) - (nodeVoltages[backlightCathodeNet] || 0);
        if (blDropV >= 1.8) {
          backlightOn = true;
          backlightCurrentA = Math.min(0.08, (blDropV - 1.8) / 60.0);
          backlightPowerMw = Math.round(blDropV * backlightCurrentA * 1000 * 100) / 100;
        }
      }
    } else if (blPinNet) {
      if (isNetExternallyConnected(blPinNet) && (nodeVoltages[blPinNet] ?? 0) - vGnd >= 1.5) {
        backlightOn = true;
        backlightCurrentA = 0.015;
        backlightPowerMw = Math.round(vSup * 15 * 100) / 100;
      }
    } else if (busProtocol === 'BACKLIGHT_ONLY' || (comp.type === 'LCD_DISPLAY' && busProtocol === 'I2C' && busConnected)) {
      backlightOn = true;
      backlightCurrentA = 0.015;
      backlightPowerMw = Math.round(vSup * 15 * 100) / 100;
    }
  } else if (!hasLogicPwrPins && blA && blK && pwrConn && vSup >= 1.8) {
    backlightOn = true;
    blDropV = vSup;
    backlightCurrentA = Math.min(0.08, (vSup - 1.8) / 60.0);
    backlightPowerMw = Math.round(vSup * backlightCurrentA * 1000 * 100) / 100;
  }

  const framebufferPowered = isPowered && !inReset;
  const active = framebufferPowered && busConnected && chipSelected;

  let logicCurrentA = 0;
  let framebufferPowerMw = 0;
  if (isPowered) {
    const logicMa = active
      ? comp.type === 'OLED_DISPLAY'
        ? 18
        : comp.type === 'EPAPER_DISPLAY'
          ? 8
          : 10
      : !inReset
        ? 1.5
        : 0.2;
    logicCurrentA = logicMa / 1000;
    framebufferPowerMw = Math.round(vSup * logicMa * 100) / 100;
  }

  const totalCurrentA = isPowered ? logicCurrentA + backlightCurrentA : 0;
  const logicConductance = isPowered ? logicCurrentA / Math.max(1.0, vSup) : 0;
  const brightness = !isPowered || inReset
    ? 0
    : active
      ? comp.type === 'OLED_DISPLAY' || comp.type === 'EPAPER_DISPLAY' || comp.type === 'MICROLED_DISPLAY'
        ? 0.9
        : backlightOn
          ? 1.0
          : 0.45
      : backlightOn
        ? 0.35
        : 0;

  return {
    isPowered,
    vccNet,
    gndNet,
    vSup,
    vGnd,
    backlightAnodeNet,
    backlightCathodeNet,
    blPinNet,
    blDropV,
    busProtocol,
    busConnected,
    chipSelected,
    inReset,
    framebufferPowered,
    backlightOn,
    active,
    framebufferPowerMw,
    backlightPowerMw,
    logicConductance,
    totalCurrentA,
    brightness,
  };
}

// ============================================================================
// Phase 5: Shared Electromechanical Motor & Drive Helper
// ============================================================================

export type ElectromechanicalKind = 'synchronous' | 'induction' | 'brake' | 'drive_assembly' | 'dc';

export interface ElectromechanicalMotorConfig {
  kind: ElectromechanicalKind;
  isThreePhase: boolean;
  isSinglePhase: boolean;
  ratedVoltageV: number;
  ratedCurrentA: number;
  freqHz: number;
  poleCount: number;
  gearRatio: number;
  syncRpm: number;
  ratedRpm: number;
  slipFraction: number;
  windingResistance: number;
  rotorTauS: number;
  brakeRatedV: number;
  brakePickupV: number;
  brakeResistance: number;
}

export function isMechanicalMetadataEntry(comp: CircuitComponent): boolean {
  const t = (comp.type || '').toUpperCase();
  if (
    /^MOTOR_(COOLING|ENCLOSURE|PROTECTION|MOUNTING|FRAME|ROTOR|STATOR|SHAFT|TERMINAL|INSULATION|DUTY|OPERATING)/.test(
      t
    )
  ) {
    return true;
  }
  if (t === 'DISPLAY_ACCESSORY') {
    const paramId = String(comp.parameters?.id || '').toLowerCase();
    const paramPins = comp.parameters?.pins;
    if (
      paramPins === 0 ||
      paramId.includes('bezel') ||
      paramId.includes('diffuser') ||
      paramId.includes('polarizer') ||
      paramId.includes('protector')
    ) {
      return true;
    }
  }
  return /^(BRACKET|ENCLOSURE|DIN_RAIL_MOUNT|SCREW|STANDOFF)_/.test(t);
}

export function isTaxonomyMotorOrDrive(comp: CircuitComponent): boolean {
  if (isMechanicalMetadataEntry(comp)) return false;
  const family = resolveSolverFamily(comp);
  if (family === 'SERVO_3PHASE' || family === 'SERVO_PWM' || family === 'VFD_MOTOR_DRIVE' || family === 'SOFT_STARTER_DRIVE') {
    return false;
  }
  const t = comp.type || '';
  if (t === 'MOTOR_3PHASE' || t === 'ACTUATOR_STEPPER_NEMA17' || t.startsWith('STEPPER_')) {
    return false;
  }
  return (
    t === 'ACTUATOR_DC_MOTOR' ||
    t === 'ACTUATOR_DC_FAN' ||
    t === 'ACTUATOR_SOLENOID' ||
    t.startsWith('MOTOR_') ||
    t.startsWith('GEAR_MOTOR') ||
    t.startsWith('BRAKE_MOTOR') ||
    t.startsWith('DRIVE_') ||
    Boolean(comp.templateId && comp.templateId.startsWith('mot_'))
  );
}

/** Merge parameter overrides with datasheetRatings so instantiated taxonomy motors retain full ratings. */
function readMotorRating(comp: CircuitComponent, keys: string[], fallback: number): number {
  const p = comp.parameters || {};
  const ds = comp.datasheetRatings || {};
  for (const k of keys) {
    if (p[k] !== undefined && p[k] !== '') return parseNumericParam(p[k], fallback);
  }
  for (const k of keys) {
    if (ds[k] !== undefined && ds[k] !== '') return parseNumericParam(ds[k], fallback);
  }
  return fallback;
}

export function resolveElectromechanicalMotorConfig(
  comp: CircuitComponent,
  netMap: Map<string, string>
): ElectromechanicalMotorConfig {
  const t = comp.type || '';
  const hasThreePhasePins = Boolean(
    netMap.has(`${comp.id}:u`) && netMap.has(`${comp.id}:v`) && netMap.has(`${comp.id}:w`)
  );
  const hasSinglePhasePins = Boolean(
    !hasThreePhasePins && netMap.has(`${comp.id}:l`) && netMap.has(`${comp.id}:n`)
  );
  const hasBrakePins = Boolean(
    findComponentPinNet(comp, netMap, ['brk_p', 'brk+', 'brake+', 'brake_p']) &&
      findComponentPinNet(comp, netMap, ['brk_n', 'brk-', 'brake-', 'brake_n'])
  );

  let kind: ElectromechanicalKind = 'dc';
  if (t.startsWith('BRAKE_MOTOR') || t.includes('BRAKE_MOT') || hasBrakePins) {
    kind = 'brake';
  } else if (t.startsWith('DRIVE_')) {
    kind = 'drive_assembly';
  } else if (
    t === 'MOTOR_SYNCHRONOUS' ||
    t.includes('SYNCHRONOUS') ||
    t.includes('HYSTERESIS') ||
    t.includes('RELUCTANCE')
  ) {
    kind = 'synchronous';
  } else if (
    t.includes('INDUCTION') ||
    t.includes('SQUIRREL_CAGE') ||
    t.includes('SLIP_RING') ||
    t.includes('CAPACITOR_MOTOR') ||
    t.includes('SHADED_POLE') ||
    t.includes('EDDY_CURRENT') ||
    hasSinglePhasePins ||
    (hasThreePhasePins && t !== 'GEAR_MOTOR' && t !== 'MOTOR_LINEAR')
  ) {
    kind = 'induction';
  }

  const defaultRatedV =
    t === 'ACTUATOR_DC_FAN'
      ? 12
      : t === 'ACTUATOR_DC_MOTOR' || t === 'ACTUATOR_SOLENOID'
        ? 5
        : kind === 'drive_assembly'
          ? 400
          : hasThreePhasePins || hasSinglePhasePins || t === 'MOTOR_DC'
            ? 230
            : 24;

  const ratedVoltageV = Math.max(1, readMotorRating(comp, ['rated_voltage', 'voltageV', 'ratedVoltageV'], defaultRatedV));
  const ratedCurrentA = Math.max(0.2, readMotorRating(comp, ['rated_current', 'ratedCurrentA'], hasThreePhasePins || hasSinglePhasePins ? 1.5 : 1.0));
  const freqHz = Math.max(10, readMotorRating(comp, ['frequency', 'frequencyHz'], 50));
  const poleCount = Math.max(2, readMotorRating(comp, ['pole_count', 'poleCount', 'poles'], 4));
  const gearRatio = Math.max(1, readMotorRating(comp, ['gear_ratio', 'gearRatio'], 1));
  const syncRpm = (120 * freqHz) / poleCount;
  const ratedRpm = Math.max(
    1,
    readMotorRating(
      comp,
      ['rpm', 'rated_speed', 'speedRpm', 'ratedRpm'],
      t === 'ACTUATOR_DC_FAN' ? 5000 : syncRpm || 1500
    )
  );

  let slipFraction = 0;
  if (kind === 'induction') {
    const explicitSlip = comp.parameters?.slip ?? comp.parameters?.slipFraction;
    if (explicitSlip !== undefined) {
      slipFraction = Math.max(0, Math.min(0.2, parseNumericParam(explicitSlip, 0.03)));
    } else if (ratedRpm >= syncRpm * 0.99) {
      // Nameplate rated_speed in taxonomy is synchronous baseline (1500/3000 RPM) -> apply 3% induction slip
      slipFraction = 0.03;
    }
  }

  const defaultRw =
    t === 'ACTUATOR_DC_FAN'
      ? 120.0
      : t === 'ACTUATOR_DC_MOTOR'
        ? 25.0
        : t === 'MOTOR_DC'
          ? Math.max(6.0, ratedVoltageV / (ratedCurrentA * 3.0))
          : hasThreePhasePins || hasSinglePhasePins
            ? Math.max(2.0, ratedVoltageV / (ratedCurrentA * 2.5))
            : 8.0;
  const windingResistance = Math.max(0.5, readMotorRating(comp, ['coilResistance', 'windingResistance'], defaultRw));
  const rotorTauS = Math.max(0.015, readMotorRating(comp, ['rotorTauS'], kind === 'drive_assembly' ? 0.12 : 0.08));
  const brakeRatedV = Math.max(5, readMotorRating(comp, ['brakeVoltageV', 'brake_voltage'], 24));
  const brakePickupV = brakeRatedV * 0.5;
  const brakeResistance = Math.max(20, readMotorRating(comp, ['brakeResistance'], 240));

  return {
    kind,
    isThreePhase: hasThreePhasePins,
    isSinglePhase: hasSinglePhasePins,
    ratedVoltageV,
    ratedCurrentA,
    freqHz,
    poleCount,
    gearRatio,
    syncRpm,
    ratedRpm,
    slipFraction,
    windingResistance,
    rotorTauS,
    brakeRatedV,
    brakePickupV,
    brakeResistance,
  };
}

export interface MotorBrakeInterlockState {
  hasBrakePins: boolean;
  brkPNet?: string;
  brkNNet?: string;
  brakeCoilV: number;
  brakeReleased: boolean;
}

export function resolveMotorBrakeInterlock(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  cfg: ElectromechanicalMotorConfig
): MotorBrakeInterlockState {
  const brkPNet = findComponentPinNet(comp, netMap, ['brk_p', 'brk+', 'brake+', 'brake_p'])?.net;
  const brkNNet = findComponentPinNet(comp, netMap, ['brk_n', 'brk-', 'brake-', 'brake_n'])?.net;
  const hasBrakePins = Boolean(brkPNet && brkNNet);

  if (!hasBrakePins) {
    return {
      hasBrakePins: false,
      brakeCoilV: 0,
      brakeReleased: comp.parameters?.brakeEngaged === true ? false : true,
    };
  }

  const brakeConn = Boolean(isNetExternallyConnected(brkPNet) && isNetExternallyConnected(brkNNet));
  const brakeCoilV = brakeConn ? Math.abs((nodeVoltages[brkPNet!] || 0) - (nodeVoltages[brkNNet!] || 0)) : 0;
  const brakeReleased = comp.parameters?.brakeReleased === true || (brakeConn && brakeCoilV >= cfg.brakePickupV);

  return {
    hasBrakePins: true,
    brkPNet,
    brkNNet,
    brakeCoilV,
    brakeReleased,
  };
}

export interface ElectromechanicalMotorEval {
  vDiff: number;
  on: boolean;
  brakeReleased: boolean;
  rpm: number;
  current: number;
  motorDirection: 1 | -1 | 0;
  motorAngleDeg: number;
  omegaNext: number;
  bemfV: number;
}

/**
 * Shared electromechanical evaluator for synchronous, induction, brake, drive-assembly,
 * and DC taxonomy motors with rated-voltage scaling, slip/sync speed, brake interlock, and rotor inertia.
 */
export function evaluateElectromechanicalMotor(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  prevKin: { angleDeg: number; omegaRadS?: number; bemfV?: number } | undefined,
  dt: number,
  timeScale: number
): ElectromechanicalMotorEval {
  const cfg = resolveElectromechanicalMotorConfig(comp, netMap);
  const brake = resolveMotorBrakeInterlock(comp, netMap, nodeVoltages, isNetExternallyConnected, cfg);

  let vDiff = 0;
  if (cfg.isThreePhase) {
    const uNet = netMap.get(`${comp.id}:u`);
    const vNet = netMap.get(`${comp.id}:v`);
    const wNet = netMap.get(`${comp.id}:w`);
    const vuv = (nodeVoltages[uNet!] || 0) - (nodeVoltages[vNet!] || 0);
    const vvw = (nodeVoltages[vNet!] || 0) - (nodeVoltages[wNet!] || 0);
    const vwu = (nodeVoltages[wNet!] || 0) - (nodeVoltages[uNet!] || 0);
    vDiff = Math.max(Math.abs(vuv), Math.abs(vvw), Math.abs(vwu));
  } else if (cfg.isSinglePhase) {
    const lNet = netMap.get(`${comp.id}:l`);
    const nNet = netMap.get(`${comp.id}:n`);
    if (lNet && nNet && isNetExternallyConnected(lNet) && isNetExternallyConnected(nNet)) {
      vDiff = (nodeVoltages[lNet] || 0) - (nodeVoltages[nNet] || 0);
    }
  } else {
    const pinP = findComponentPinNet(comp, netMap, ['pos', 'p', 'a_pos', 'u', 'l', '1', '+'])?.net;
    const pinN = findComponentPinNet(comp, netMap, ['neg', 'n', 'a_neg', 'v', '2', '-'])?.net;
    if (pinP && pinN && isNetExternallyConnected(pinP) && isNetExternallyConnected(pinN)) {
      vDiff = (nodeVoltages[pinP] || 0) - (nodeVoltages[pinN] || 0);
    }
  }

  const startThresholdV = cfg.isThreePhase || cfg.isSinglePhase ? 5.0 : 1.2;
  const statorEnergized = Math.abs(vDiff) > startThresholdV;
  const canRotate = statorEnergized && brake.brakeReleased;

  const effRatedRpm = (cfg.ratedRpm / cfg.gearRatio) * (1 - cfg.slipFraction);
  const ratedOmega = (effRatedRpm * 2 * Math.PI) / 60;
  const ke = (0.85 * cfg.ratedVoltageV) / Math.max(0.1, ratedOmega);

  const baseKin = prevKin ?? {
    angleDeg: Number(comp.parameters?.motorAngleDeg ?? 0),
    omegaRadS: 0,
    bemfV: 0,
  };

  const omegaTarget = canRotate ? (vDiff / cfg.ratedVoltageV) * ratedOmega : 0;
  const effDt = Math.max(0.001, dt * timeScale);
  const alpha = 1 - Math.exp(-effDt / cfg.rotorTauS);
  const omegaPrev = baseKin.omegaRadS ?? 0;
  const omegaNext = !brake.brakeReleased
    ? 0
    : Math.abs(omegaTarget - omegaPrev) < 1e-4
      ? omegaTarget
      : omegaPrev + alpha * (omegaTarget - omegaPrev);
  const nextBemf = cfg.isThreePhase || cfg.isSinglePhase || !brake.brakeReleased ? 0 : ke * omegaNext;

  const rpm = Math.abs(omegaNext) > 0.05 ? Math.round((Math.abs(omegaNext) * 60) / (2 * Math.PI)) : 0;
  const statorCurrent = statorEnergized
    ? Math.max(
        0.001,
        Math.abs(Math.abs(vDiff) - Math.min(Math.abs(nextBemf), Math.abs(vDiff) * 0.88)) / cfg.windingResistance
      )
    : 0;
  const brakeCoilCurrent = brake.hasBrakePins && brake.brakeCoilV > 0.5 ? brake.brakeCoilV / cfg.brakeResistance : 0;
  const current = statorCurrent + brakeCoilCurrent;

  const motorDirection: 1 | -1 | 0 = Math.abs(omegaNext) > 0.05 ? (omegaNext >= 0 ? 1 : -1) : 0;
  const motorAngleDeg =
    Math.abs(omegaNext) > 0.05
      ? ((baseKin.angleDeg + ((omegaNext * 180) / Math.PI) * effDt) % 360 + 360) % 360
      : baseKin.angleDeg;

  return {
    vDiff,
    on: canRotate,
    brakeReleased: brake.brakeReleased,
    rpm,
    current,
    motorDirection,
    motorAngleDeg,
    omegaNext,
    bemfV: nextBemf,
  };
}

// ============================================================================
// Phase 6: Voltage Regulators, Solar/Battery Sources, Protection & RF/Optical
// ============================================================================

export function isVoltageRegulator(comp: CircuitComponent): boolean {
  const t = comp.type || '';
  return t.startsWith('REGULATOR_') || t === 'REGULATOR_IC' || t === 'DC_DC_IC';
}

export interface VoltageRegulatorEval {
  inNet?: string;
  inNegNet?: string;
  outNet?: string;
  outNegNet?: string;
  vIn: number;
  vGnd: number;
  regulatedV: number;
  inRegulation: boolean;
  enabled: boolean;
  mode: 'BUCK' | 'BOOST' | 'LINEAR' | 'DISABLED' | 'UVLO' | 'OVLO';
  targetV: number;
  efficiency: number;
  inputConductance: number;
}

export function evaluateVoltageRegulator(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  estLoadCurrentA = 0
): VoltageRegulatorEval {
  const t = comp.type || '';
  const sub = (comp.subType || '').toLowerCase();
  const p = comp.parameters || {};

  const inPinMatch = findComponentPinNet(comp, netMap, ['in_pos', 'vin+', 'in', 'vin', 'in1', '1']);
  const vccPinMatch = findComponentPinNet(comp, netMap, ['vcc', 'vdd']);
  const inNegMatch = findComponentPinNet(comp, netMap, ['in_neg', 'vin-', 'gnd', 'vss', 'adj', '2']);
  const outMatch = findComponentPinNet(comp, netMap, ['out_pos', 'vout+', 'out', 'vout', '4', '3']);
  const outNegMatch = findComponentPinNet(comp, netMap, ['out_neg', 'vout-', 'gnd', 'vss', '2']);
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'enable', 'shdn', '~shdn', 'ce']);

  // DC_DC_IC (1:IN1, 2:GND, 3:IO3, 4:OUT, 5:VCC) may use VCC as input power & IN1 as EN
  let effInMatch = inPinMatch;
  let effEnMatch = enMatch;
  if (t === 'DC_DC_IC' && vccPinMatch && isNetExternallyConnected(vccPinMatch.net)) {
    effInMatch = vccPinMatch;
    if (!effEnMatch && inPinMatch && inPinMatch.pinId !== vccPinMatch.pinId && isNetExternallyConnected(inPinMatch.net)) {
      effEnMatch = inPinMatch;
    }
  }

  const inNet = effInMatch?.net;
  const inNegNet = inNegMatch?.net;
  const outNet = outMatch?.net;
  const outNegNet = outNegMatch?.net ?? inNegNet;

  const inConn = Boolean(inNet && isNetExternallyConnected(inNet));
  const gndConn = Boolean(inNegNet && isNetExternallyConnected(inNegNet));
  const vGnd = inNegNet && gndConn ? (nodeVoltages[inNegNet] || 0) : 0;
  const vIn = inNet && inConn ? (nodeVoltages[inNet] || 0) - vGnd : 0;

  const isBoost = t.includes('BOOST') || sub.includes('boost');
  const isBuck = t.includes('BUCK') || sub.includes('buck') || t === 'DC_DC_IC';
  const defaultTargetV = t === 'REGULATOR_7812' ? 12.0 : t === 'REGULATOR_LM317' ? 1.25 : isBoost ? 12.0 : 5.0;
  const targetV = Math.max(0.5, parseNumericParam(p.vOut ?? p.vout ?? p.outputVoltageV, defaultTargetV));
  const efficiency = Math.max(0.3, Math.min(0.99, parseNumericParam(p.efficiencyPercent, isBuck || isBoost ? 90 : 65) / 100));
  const vMin = parseNumericParam(p.vInMin, isBoost ? 1.8 : isBuck ? Math.max(2.0, targetV + 0.5) : Math.max(2.0, targetV + 1.5));
  const vMax = parseNumericParam(p.vInMax, 40.0);

  let enabled = true;
  if (effEnMatch && isNetExternallyConnected(effEnMatch.net)) {
    const vEn = (nodeVoltages[effEnMatch.net] ?? 0) - vGnd;
    const isShdn = effEnMatch.pinId.toLowerCase().includes('shdn') && !isActiveLowPinMatch(comp, effEnMatch.pinId);
    enabled = isShdn ? vEn < 0.8 : vEn >= 1.2;
  }

  let regulatedV = 0;
  let inRegulation = false;
  let mode: VoltageRegulatorEval['mode'] = 'DISABLED';

  if (!inConn || !gndConn || !enabled || vIn < 0.5) {
    mode = 'DISABLED';
  } else if (vIn > vMax) {
    mode = 'OVLO';
  } else if (isBoost) {
    if (vIn >= vMin) {
      regulatedV = vGnd + Math.max(vIn, targetV);
      inRegulation = true;
      mode = 'BOOST';
    } else {
      mode = 'UVLO';
    }
  } else if (isBuck) {
    if (vIn >= vMin) {
      regulatedV = vGnd + targetV;
      inRegulation = true;
      mode = 'BUCK';
    } else {
      mode = 'UVLO';
    }
  } else {
    // Linear regulator (7805, LM317, REGULATOR_IC)
    if (vIn >= 2.0) {
      const adjRef = t === 'REGULATOR_LM317' ? vGnd + 1.25 : vGnd + targetV;
      regulatedV = Math.max(vGnd, Math.min(adjRef, vGnd + vIn - 1.5));
      inRegulation = vIn >= vMin || vIn > 3.0;
      mode = 'LINEAR';
    } else {
      mode = 'UVLO';
    }
  }

  const iQuiescent = inRegulation ? 0.005 : 0.0005;
  const pOut = Math.max(0, regulatedV - vGnd) * Math.max(0, estLoadCurrentA);
  const iIn = inConn && gndConn && vIn > 0.5
    ? iQuiescent + (isBuck || isBoost ? pOut / (Math.max(0.5, vIn) * efficiency) : Math.max(0, estLoadCurrentA))
    : 0;
  const inputConductance = vIn > 0.5 ? iIn / vIn : 0;

  return {
    inNet,
    inNegNet,
    outNet,
    outNegNet,
    vIn,
    vGnd,
    regulatedV,
    inRegulation,
    enabled,
    mode,
    targetV,
    efficiency,
    inputConductance,
  };
}

export interface DcPowerSourceParams {
  vVal: number;
  rInt: number;
  useThevenin: boolean;
}

/** Resolve open-circuit voltage & internal resistance for batteries and solar panels. */
export function resolveDcPowerSourceParams(comp: CircuitComponent): DcPowerSourceParams {
  const t = (comp.type || '').toUpperCase();
  const p = comp.parameters || {};
  const ds = comp.datasheetRatings || {};

  if (t === 'POWER_SOURCE_SOLAR' || t.startsWith('SOLAR_')) {
    const voc = Math.max(0.5, parseNumericParam(p.voc ?? p.voltage ?? ds.voc, 18.0));
    const isc = Math.max(0.01, parseNumericParam(p.isc ?? ds.isc, 0.5));
    const irradiance = Math.max(0, parseNumericParam(p.irradianceWm2, 1000));
    if (irradiance <= 1) {
      return { vVal: 0, rInt: 1e6, useThevenin: true };
    }
    const vVal = voc * Math.min(1.05, Math.pow(irradiance / 1000, 0.25));
    const iScEff = isc * (irradiance / 1000);
    const rInt = Math.max(0.05, vVal / Math.max(1e-4, iScEff));
    return { vVal, rInt, useThevenin: true };
  }

  let defaultV = 9.0;
  let defaultR = 0.1;
  if (t.includes('CR2032') || t.includes('COIN')) {
    defaultV = 3.0;
    defaultR = 15.0;
  } else if (t.includes('AA') || t.includes('AAA') || t.includes('ALKALINE') || t.includes('ZINC')) {
    defaultV = 1.5;
    defaultR = 0.3;
  } else if (t.includes('LEAD_ACID') || t.includes('12V')) {
    defaultV = 12.0;
    defaultR = 0.05;
  } else if (t.includes('LIPO') || t.includes('LI_ION') || t.includes('18650') || t.includes('21700')) {
    defaultV = 3.7;
    defaultR = 0.08;
  } else if (t.includes('5V')) {
    defaultV = 5.0;
  }

  const parsedVal =
    p.voltage !== undefined
      ? Number(p.voltage)
      : p.nominalVoltageV !== undefined
        ? Number(p.nominalVoltageV)
        : ds.nominalVoltageV !== undefined
          ? Number(ds.nominalVoltageV)
          : parseFloat(String(comp.value ?? ''));
  const vVal = Number.isFinite(parsedVal) ? parsedVal : defaultV;
  const rInt = Math.max(0.02, parseNumericParam(p.internalResistance ?? p.esrOhm, defaultR));
  const useThevenin = rInt > 0.15;

  return { vVal, rInt, useThevenin };
}

export function isTaxonomyProtectionDevice(comp: CircuitComponent): boolean {
  if (resolveSolverFamily(comp) === 'DIODE' || resolveSolverFamily(comp) === 'RELAY_DYNAMIC') return false;
  const t = comp.type || '';
  return (
    comp.category25Id === 'circuit_protection' ||
    comp.category25Id === 'protection_devices' ||
    t.startsWith('FUSE') ||
    t === 'THERMAL_FUSE' ||
    t.startsWith('PPTC') ||
    t.startsWith('TVS') ||
    t.startsWith('MOV') ||
    t.startsWith('MLV') ||
    t.startsWith('GDT') ||
    t.startsWith('ESD') ||
    t.startsWith('TCO') ||
    t.startsWith('INRUSH') ||
    t.startsWith('EFUSE') ||
    t.startsWith('CROWBAR') ||
    t.startsWith('SPD') ||
    t.startsWith('MCB') ||
    t.startsWith('MCCB') ||
    t.startsWith('ACB') ||
    t.startsWith('MPCB') ||
    t.startsWith('RCCB') ||
    t.startsWith('RCBO') ||
    t.startsWith('PROTECTION_') ||
    Boolean(comp.templateId && comp.templateId.startsWith('prot_'))
  );
}

export interface OpticalTransceiverEval {
  txA?: string;
  txK?: string;
  rxC?: string;
  rxE?: string;
  vccNet?: string;
  gndNet?: string;
  txDropV: number;
  txActive: boolean;
  rxReady: boolean;
  los: boolean;
  current: number;
  vDiff: number;
}

/**
 * Behavioral link/LOS evaluator for OPTICAL_TRANSCEIVER variants (4-pin LED+phototransistor,
 * 3-pin laser+PD, and 8-pin logic-output transceivers).
 */
export function evaluateOpticalTransceiver(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): OpticalTransceiverEval {
  const txA = findComponentPinNet(comp, netMap, ['led_a', 'lda', 'a', 'a1'])?.net;
  const txK = findComponentPinNet(comp, netMap, ['led_k', 'ldc_pda', 'k', 'k1'])?.net;
  const rxC = findComponentPinNet(comp, netMap, ['sens_c', 'vo', 'c', 'c1', 'pd_k'])?.net;
  const rxE = findComponentPinNet(comp, netMap, ['sens_e', 've', 'e', 'e1', 'gnd'])?.net;
  const vccNet = findComponentPinNet(comp, netMap, ['vcc', 'vdd'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss'])?.net;

  const txConn = Boolean(txA && txK && txA !== txK && isNetExternallyConnected(txA) && isNetExternallyConnected(txK));
  const txDropV = txConn && txA && txK ? (nodeVoltages[txA] || 0) - (nodeVoltages[txK] || 0) : 0;
  const txActive = txConn && txDropV >= 1.2;

  const pwrConn = Boolean(vccNet && gndNet && vccNet !== gndNet && isNetExternallyConnected(vccNet) && isNetExternallyConnected(gndNet));
  const vSup = pwrConn && vccNet && gndNet ? (nodeVoltages[vccNet] || 0) - (nodeVoltages[gndNet] || 0) : 0;
  const logicPowered = pwrConn && vSup >= 2.4;

  const rxConn = Boolean(rxC && rxE && rxC !== rxE && isNetExternallyConnected(rxC) && isNetExternallyConnected(rxE));
  const rxReady = (txActive && rxConn) || (txActive && logicPowered) || (logicPowered && !txA);
  const los = !txActive && !logicPowered;

  const iTx = txActive ? Math.max(0.001, (txDropV - 1.2) / 25.0) : 0;
  const iPwr = logicPowered ? vSup / 2000.0 : 0;

  return {
    txA,
    txK,
    rxC,
    rxE,
    vccNet,
    gndNet,
    txDropV,
    txActive,
    rxReady,
    los,
    current: iTx + iPwr,
    vDiff: txConn ? txDropV : vSup,
  };
}

export function evaluateWifiEsp01(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): { vccNet?: string; gndNet?: string; vSup: number; enabled: boolean; on: boolean; current: number } {
  const vccNet = findComponentPinNet(comp, netMap, ['vcc', '3v3', 'vdd'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss'])?.net;
  const chPdNet = findComponentPinNet(comp, netMap, ['ch_pd', 'en'])?.net;
  const rstNet = findComponentPinNet(comp, netMap, ['rst', 'reset'])?.net;

  const pwrConn = Boolean(vccNet && gndNet && vccNet !== gndNet && isNetExternallyConnected(vccNet) && isNetExternallyConnected(gndNet));
  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vSup = pwrConn && vccNet ? (nodeVoltages[vccNet] || 0) - vGnd : 0;
  const isPowered = pwrConn && vSup >= 2.5;

  const chPdHigh = chPdNet && isNetExternallyConnected(chPdNet)
    ? ((nodeVoltages[chPdNet] ?? 0) - vGnd) >= 0.5 * vSup
    : true;
  const rstHigh = rstNet && isNetExternallyConnected(rstNet)
    ? ((nodeVoltages[rstNet] ?? 0) - vGnd) >= 0.35 * vSup
    : true;

  const enabled = isPowered && chPdHigh && rstHigh;
  const current = !isPowered ? 0 : enabled ? vSup / 150.0 : vSup / 50000.0;
  return { vccNet, gndNet, vSup, enabled, on: enabled, current };
}

// ============================================================================
// Phase 7: Final 117 Non-MCU Electrical Entries
// ============================================================================

export interface OpticalSensorEval {
  vccNet?: string;
  gndNet?: string;
  ledANet?: string;
  ledKNet?: string;
  sensCNet?: string;
  sensENet?: string;
  voNet?: string;
  isPowered: boolean;
  ledForward: boolean;
  ledDropV: number;
  reflectance: number;
  isTriggered: boolean;
  sensConductance: number;
  voTargetV?: number;
  vDiff: number;
  current: number;
}

/**
 * Behavioral evaluator for all 6 OPTICAL_SENSOR pinouts (2-pin photodiode,
 * 4-pin opto-slot/reflective, 6/8-pin logic optical sensor, and I2C optical sensor).
 */
export function evaluateOpticalSensor(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): OpticalSensorEval {
  const p = comp.parameters || {};
  const lux = parseNumericParam(p.lux ?? p.ambientLux, 400);
  const reflectance =
    p.reflectance !== undefined
      ? Math.max(0, Math.min(1, Number(p.reflectance)))
      : Math.max(0, Math.min(1, lux / 1000));
  const thresholdNorm = Number(p.thresholdNormalized ?? 0.3);
  const isTriggered =
    p.triggered === true || p.objectDetected === true || reflectance >= thresholdNorm;

  const vccNet = findComponentPinNet(comp, netMap, ['vcc', 'vdd'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss'])?.net;
  const ledANet = findComponentPinNet(comp, netMap, ['led_a', 'a'])?.net;
  const ledKNet = findComponentPinNet(comp, netMap, ['led_k', 'k'])?.net;
  const sensCNet = findComponentPinNet(comp, netMap, ['sens_c', 'c'])?.net;
  const sensENet = findComponentPinNet(comp, netMap, ['sens_e', 'e'])?.net;
  const voNet = findComponentPinNet(comp, netMap, ['vo', 'out', 'sda'])?.net;

  const pwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );
  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vSup = pwrConn && vccNet ? (nodeVoltages[vccNet] || 0) - vGnd : 0;
  const logicPowered = pwrConn && vSup >= 1.8;

  const ledConn = Boolean(
    ledANet &&
      ledKNet &&
      ledANet !== ledKNet &&
      isNetExternallyConnected(ledANet) &&
      isNetExternallyConnected(ledKNet)
  );
  const ledDropV = ledConn && ledANet && ledKNet ? (nodeVoltages[ledANet] || 0) - (nodeVoltages[ledKNet] || 0) : 0;
  const isTwoPinPhotodiode = Boolean(!logicPowered && !sensCNet && ledConn);
  const ledForward = !isTwoPinPhotodiode && ledConn && ledDropV >= 1.2;

  const sensConn = Boolean(
    sensCNet &&
      sensENet &&
      sensCNet !== sensENet &&
      isNetExternallyConnected(sensCNet) &&
      isNetExternallyConnected(sensENet)
  );

  // Active when logic rail powered, or LED+sensor pair illuminated, or biased 2-pin photodiode
  const optActive =
    logicPowered ||
    (ledForward && (!sensConn || reflectance > 0.05)) ||
    (!ledANet && sensConn && reflectance > 0.05) ||
    (isTwoPinPhotodiode && reflectance > 0.05 && Math.abs(ledDropV) >= 0.1);

  const sensConductance =
    (ledForward || (!ledANet && sensConn) || logicPowered) && reflectance > 0.05
      ? 0.002 + 0.04 * reflectance
      : 1e-8;

  const voTargetV =
    voNet && voNet !== vccNet && voNet !== gndNet
      ? logicPowered
        ? vGnd + (isTriggered ? vSup : reflectance * vSup)
        : 0
      : undefined;

  const iLed = ledForward ? Math.max(0.001, (ledDropV - 1.2) / 30.0) : 0;
  const iLogic = logicPowered ? vSup / 3000.0 : 0;
  const iSens =
    sensConn && sensConductance > 1e-6 && sensCNet && sensENet
      ? Math.abs((nodeVoltages[sensCNet] || 0) - (nodeVoltages[sensENet] || 0)) * sensConductance
      : 0;
  const iPd = isTwoPinPhotodiode ? reflectance * 0.002 : 0;

  return {
    vccNet,
    gndNet,
    ledANet,
    ledKNet,
    sensCNet,
    sensENet,
    voNet,
    isPowered: optActive,
    ledForward,
    ledDropV,
    reflectance,
    isTriggered: optActive && isTriggered,
    sensConductance,
    voTargetV,
    vDiff: logicPowered ? vSup : ledConn ? ledDropV : sensConn && sensCNet && sensENet ? (nodeVoltages[sensCNet] || 0) - (nodeVoltages[sensENet] || 0) : 0,
    current: optActive ? iLed + iLogic + iSens + iPd : 0,
  };
}

export interface OpticalEncoderEval {
  vccNet?: string;
  gndNet?: string;
  aNet?: string;
  bNet?: string;
  zNet?: string;
  isPowered: boolean;
  vSup: number;
  vGnd: number;
  vVcc: number;
  a: 0 | 1;
  b: 0 | 1;
  z: 0 | 1;
  angleDeg: number;
  ppr: number;
}

export function evaluateOpticalEncoder(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean,
  prevAngleDeg?: number,
  dt = 0.001,
  timeScale = 1.0
): OpticalEncoderEval {
  const vccNet = findComponentPinNet(comp, netMap, ['vcc', 'vdd'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss'])?.net;
  const aNet = findComponentPinNet(comp, netMap, ['a'])?.net;
  const bNet = findComponentPinNet(comp, netMap, ['b'])?.net;
  const zNet = findComponentPinNet(comp, netMap, ['z'])?.net;

  const pwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );
  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vVcc = vccNet ? (nodeVoltages[vccNet] || 0) : 0;
  const vSup = pwrConn ? vVcc - vGnd : 0;
  const isPowered = pwrConn && vSup >= 3.0;

  const p = comp.parameters || {};
  const ppr = Math.max(1, parseNumericParam(p.ppr, 360));
  const rpmParam = parseNumericParam(p.rpm, 0);
  const rawAngle =
    rpmParam !== 0 && prevAngleDeg !== undefined
      ? prevAngleDeg + (rpmParam / 60) * 360 * Math.max(0.0001, dt * timeScale)
      : parseNumericParam(p.angleDeg, prevAngleDeg ?? 0);
  const angleDeg = Math.round((((rawAngle % 360) + 360) % 360) * 1000) / 1000;

  if (!isPowered) {
    return {
      vccNet,
      gndNet,
      aNet,
      bNet,
      zNet,
      isPowered: false,
      vSup: 0,
      vGnd,
      vVcc,
      a: 0,
      b: 0,
      z: 0,
      angleDeg,
      ppr,
    };
  }

  const cycle = (angleDeg / 360) * ppr;
  const frac = cycle - Math.floor(cycle);
  const a: 0 | 1 = frac < 0.5 ? 1 : 0;
  const b: 0 | 1 = frac >= 0.25 && frac < 0.75 ? 1 : 0;
  const z: 0 | 1 = angleDeg < 360 / ppr ? 1 : 0;

  return {
    vccNet,
    gndNet,
    aNet,
    bNet,
    zNet,
    isPowered: true,
    vSup,
    vGnd,
    vVcc,
    a,
    b,
    z,
    angleDeg,
    ppr,
  };
}

export interface TransistorArrayEval {
  branches: Array<{ a: string; b: string; g: number; iBtoA?: number }>;
  activeChannels: number;
  totalCurrent: number;
  vDiff: number;
}

/**
 * Multi-channel evaluator for all TRANSISTOR_ARRAY variants (7-ch ULN2003 Darlington sink,
 * 4-ch BJT array, dual MOSFET array, and 1/2-ch optotransistor arrays).
 */
export function evaluateTransistorArray(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): TransistorArrayEval {
  const branches: TransistorArrayEval['branches'] = [];
  let activeChannels = 0;
  let totalCurrent = 0;
  let maxVDiff = 0;
  const p = comp.parameters || {};

  // 1. ULN2003-style Darlington sink array: I1..I7 -> O1..O7 referencing GND/COM
  const hasDarlingtonPins = Boolean(findComponentPinNet(comp, netMap, ['i1']) && findComponentPinNet(comp, netMap, ['o1']));
  if (hasDarlingtonPins) {
    const gndNet = findComponentPinNet(comp, netMap, ['gnd', '8'])?.net;
    const comNet = findComponentPinNet(comp, netMap, ['com', '9'])?.net;
    if (gndNet && isNetExternallyConnected(gndNet)) {
      const vGnd = nodeVoltages[gndNet] || 0;
      for (let ch = 1; ch <= 7; ch++) {
        const inNet = findComponentPinNet(comp, netMap, [`i${ch}`, `${ch}`])?.net;
        const outNet = findComponentPinNet(comp, netMap, [`o${ch}`, `${17 - ch}`])?.net;
        if (!inNet || !outNet) continue;
        const inHigh = isNetExternallyConnected(inNet) && (nodeVoltages[inNet] || 0) >= vGnd + 1.4;
        if (inHigh && isNetExternallyConnected(outNet)) {
          activeChannels++;
          const gSink = 1.0;
          branches.push({ a: outNet, b: gndNet, g: gSink, iBtoA: gSink * 0.7 });
          const vOut = Math.max(0, (nodeVoltages[outNet] || 0) - vGnd);
          maxVDiff = Math.max(maxVDiff, vOut);
          totalCurrent += Math.max(0, (vOut - 0.7) * gSink);
        } else {
          branches.push({ a: outNet, b: gndNet, g: 1e-9 });
        }
        if (comNet && isNetExternallyConnected(comNet) && (nodeVoltages[outNet] || 0) > (nodeVoltages[comNet] || 0) + 0.7) {
          branches.push({ a: outNet, b: comNet, g: 0.5, iBtoA: 0.5 * 0.7 });
        }
      }
    }
    return { branches, activeChannels, totalCurrent, vDiff: maxVDiff };
  }

  // 2. Quad BJT array (B1/C1/E1 .. B4/C4/E4)
  let handled = false;
  for (let ch = 1; ch <= 4; ch++) {
    const bNet = findComponentPinNet(comp, netMap, [`b${ch}`])?.net;
    const cNet = findComponentPinNet(comp, netMap, [`c${ch}`])?.net;
    const eNet = findComponentPinNet(comp, netMap, [`e${ch}`])?.net;
    if (!bNet || !cNet || !eNet) continue;
    handled = true;
    const vB = nodeVoltages[bNet] || 0;
    const vC = nodeVoltages[cNet] || 0;
    const vE = nodeVoltages[eNet] || 0;
    const vbe = vB - vE;
    const vce = vC - vE;
    if (isNetExternallyConnected(bNet) && isNetExternallyConnected(eNet)) {
      branches.push({ a: bNet, b: eNet, g: vbe >= 0.65 ? 1.0 / 1000.0 : 1e-8 });
    }
    if (isNetExternallyConnected(cNet) && isNetExternallyConnected(eNet) && vbe >= 0.65 && vce > 0.1) {
      activeChannels++;
      const gCe = Math.min(2.0, Math.max(0.05, (vbe - 0.6) * 0.5));
      branches.push({ a: cNet, b: eNet, g: gCe, iBtoA: gCe * 0.2 });
      maxVDiff = Math.max(maxVDiff, vce);
      totalCurrent += Math.max(0, (vce - 0.2) * gCe);
    }
  }
  if (handled) return { branches, activeChannels, totalCurrent, vDiff: maxVDiff };

  // 3. Dual MOSFET array (G1/D1/S1, G2/D2/S2)
  const vth = parseNumericParam(p.vgsTh, 2.0);
  const rdsOn = Math.max(0.02, parseNumericParam(p.rdsOn, 0.2));
  for (let ch = 1; ch <= 2; ch++) {
    const gNet = findComponentPinNet(comp, netMap, [`g${ch}`])?.net;
    const dNet = findComponentPinNet(comp, netMap, [`d${ch}`])?.net;
    const sNet = findComponentPinNet(comp, netMap, [`s${ch}`])?.net;
    if (!gNet || !dNet || !sNet) continue;
    handled = true;
    const vgs = (nodeVoltages[gNet] || 0) - (nodeVoltages[sNet] || 0);
    const vds = Math.abs((nodeVoltages[dNet] || 0) - (nodeVoltages[sNet] || 0));
    if (isNetExternallyConnected(dNet) && isNetExternallyConnected(sNet) && vgs >= vth) {
      activeChannels++;
      const gDs = 1.0 / rdsOn;
      branches.push({ a: dNet, b: sNet, g: gDs });
      maxVDiff = Math.max(maxVDiff, vds);
      totalCurrent += vds * gDs;
    }
  }
  if (handled) return { branches, activeChannels, totalCurrent, vDiff: maxVDiff };

  // 4. Opto-transistor array (A/K/C/E or A1/K1/C1/E1, A2/K2/C2/E2)
  for (const suffix of ['', '1', '2']) {
    const aNet = findComponentPinNet(comp, netMap, [`a${suffix}`])?.net;
    const kNet = findComponentPinNet(comp, netMap, [`k${suffix}`])?.net;
    const cNet = findComponentPinNet(comp, netMap, [`c${suffix}`])?.net;
    const eNet = findComponentPinNet(comp, netMap, [`e${suffix}`])?.net;
    if (!aNet || !kNet || !cNet || !eNet) continue;
    const ledV = (nodeVoltages[aNet] || 0) - (nodeVoltages[kNet] || 0);
    const ledOn = isNetExternallyConnected(aNet) && isNetExternallyConnected(kNet) && ledV >= 1.2;
    if (ledOn) {
      branches.push({ a: aNet, b: kNet, g: 1.0 / 30.0, iBtoA: 1.2 / 30.0 });
      if (isNetExternallyConnected(cNet) && isNetExternallyConnected(eNet)) {
        activeChannels++;
        const vce = Math.abs((nodeVoltages[cNet] || 0) - (nodeVoltages[eNet] || 0));
        branches.push({ a: cNet, b: eNet, g: 1.0 / 50.0 });
        maxVDiff = Math.max(maxVDiff, vce);
        totalCurrent += vce / 50.0;
      }
    }
  }

  return { branches, activeChannels, totalCurrent, vDiff: maxVDiff };
}

/** Resolve paired feedthrough terminals (`1<->2`, `3<->4`, `5<->6`, `a1<->a2`, `L/R`) on multi-tier blocks. */
export function resolveTerminalBlockFeedthroughPairs(
  comp: CircuitComponent,
  netMap: Map<string, string>
): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  const seen = new Set<string>();
  const addPair = (nA?: string, nB?: string) => {
    if (!nA || !nB || nA === nB) return;
    const k = nA < nB ? `${nA}|${nB}` : `${nB}|${nA}`;
    if (seen.has(k)) return;
    seen.add(k);
    pairs.push([nA, nB]);
  };

  const candidates: Array<[string[], string[]]> = [
    [['1', '1/l1', 'l1'], ['2', '2/t1', 't1']],
    [['3', '3/l2', 'l2'], ['4', '4/t2', 't2']],
    [['5', '5/l3', 'l3'], ['6', '6/t3', 't3']],
    [['a1'], ['a2']],
    [['in1', 'l'], ['out1', 'r']],
  ];
  for (const [aAliases, bAliases] of candidates) {
    const mA = findComponentPinNet(comp, netMap, aAliases);
    const mB = findComponentPinNet(comp, netMap, bAliases);
    if (mA && mB && mA.pinId !== mB.pinId) {
      addPair(mA.net, mB.net);
    }
  }
  return pairs;
}

export function evaluateHoldingOrHapticActuator(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): {
  pNet?: string;
  nNet?: string;
  rCoil: number;
  vDiff: number;
  current: number;
  on: boolean;
  rpm?: number;
  actuatorState: { kind: 'ELECTROMAGNET' | 'HAPTIC'; holdingForceN?: number; vibrationAmplitude?: number };
} {
  const pNet = findComponentPinNet(comp, netMap, ['1', '+', 'p', 'pos'])?.net;
  const nNet = findComponentPinNet(comp, netMap, ['2', '-', 'n', 'neg'])?.net;
  const conn = Boolean(pNet && nNet && pNet !== nNet && isNetExternallyConnected(pNet) && isNetExternallyConnected(nNet));
  const vDiff = conn && pNet && nNet ? (nodeVoltages[pNet] || 0) - (nodeVoltages[nNet] || 0) : 0;
  const absV = Math.abs(vDiff);
  const p = comp.parameters || {};

  if (comp.type === 'ELECTROMAGNET_HOLDING') {
    const ratedV = Math.max(1, parseNumericParam(p.coilVoltageV, 24));
    const rCoil = Math.max(1, parseNumericParam(p.coilResistanceOhm, 24));
    const ratedForce = Math.max(1, parseNumericParam(p.holdingForceN, 50));
    const on = conn && absV >= Math.max(2.0, 0.5 * ratedV);
    const holdingForceN = on ? Math.round(ratedForce * Math.min(1.2, absV / ratedV) * 100) / 100 : 0;
    return {
      pNet,
      nNet,
      rCoil,
      vDiff,
      current: conn ? vDiff / rCoil : 0,
      on,
      actuatorState: { kind: 'ELECTROMAGNET', holdingForceN },
    };
  }

  // ACTUATOR_HAPTIC_VIBRATION
  const opV = Math.max(1, parseNumericParam(p.operatingVoltageV, 3.0));
  const ratedMa = Math.max(10, parseNumericParam(p.ratedCurrentMa, 80));
  const rCoil = Math.max(2, opV / (ratedMa / 1000));
  const ratedRpm = Math.max(500, parseNumericParam(p.vibrationSpeedRpm, 9000));
  const on = conn && absV >= Math.max(1.0, 0.4 * opV);
  const ratio = Math.min(1.5, absV / opV);
  return {
    pNet,
    nNet,
    rCoil,
    vDiff,
    current: conn ? vDiff / rCoil : 0,
    on,
    rpm: on ? Math.round(ratedRpm * ratio) : 0,
    actuatorState: { kind: 'HAPTIC', vibrationAmplitude: on ? Math.round(Math.min(1, ratio) * 1000) / 1000 : 0 },
  };
}

// ============================================================================
// Phase 8: Generic Programmable Cores (528 entries) & Peltier TEC1
// ============================================================================

export const TAXONOMY_PROGRAMMABLE_CORE_TYPES = new Set([
  'MCU_32BIT',
  'MCU_8BIT',
  'MCU_16BIT',
  'MPU_32BIT',
  'MPU_64BIT',
  'WIRELESS_MCU',
  'DSP',
  'FPGA',
  'SOC_FPGA',
  'CPLD',
  'GPU_NPU',
  'DSC',
]);

export function isTaxonomyProgrammableCore(comp: CircuitComponent): boolean {
  return TAXONOMY_PROGRAMMABLE_CORE_TYPES.has(comp.type || '');
}

export interface ProgrammableCoreEval {
  vccNet?: string;
  gndNet?: string;
  vSup: number;
  isPowered: boolean;
  inReset: boolean;
  enabled: boolean;
  clockReady: boolean;
  clockMhz: number;
  activeMa: number;
  supplyConductance: number;
  coreState: {
    family: string;
    executionModel: 'behavioral_power_reset_clock';
    isPowered: boolean;
    inReset: boolean;
    enabled: boolean;
    clockReady: boolean;
    clockMhz: number;
    activeMa: number;
  };
}

/**
 * Behavioral power, reset, enable, and clock-readiness evaluator for generic
 * taxonomy MCU/MPU/FPGA/CPLD/DSP/GPU/DSC specifications (no fake instruction execution).
 */
export function evaluateTaxonomyProgrammableCore(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): ProgrammableCoreEval {
  const t = comp.type || '';
  const p = comp.parameters || {};

  const vccNet = findComponentPinNet(comp, netMap, ['vcc', 'vdd', 'vdd_9', '3v3', '5v', 'vin'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss', 'gnd_8'])?.net;
  const pwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );
  const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
  const vSup = pwrConn && vccNet ? (nodeVoltages[vccNet] || 0) - vGnd : 0;

  const nominalV = Math.max(1.2, parseNumericParam(p.operatingVoltageV, 3.3));
  const minSupplyV = Math.max(1.0, Math.min(2.7, nominalV * 0.6));
  const isPowered = pwrConn && vSup >= minSupplyV;

  // Active-low RST/NRST/RESET gating when externally wired
  const rstMatch = findComponentPinNet(comp, netMap, ['nrst', '~rst', 'rst_n', 'reset', 'rst']);
  const rstConn = Boolean(rstMatch && isNetExternallyConnected(rstMatch.net));
  const inReset = isPowered && rstConn ? ((nodeVoltages[rstMatch!.net] ?? 0) - vGnd) < 0.35 * vSup : false;

  // Optional EN/CE pin gating
  const enMatch = findComponentPinNet(comp, netMap, ['en', 'enable', 'ce', 'chip_en']);
  const enConn = Boolean(enMatch && isNetExternallyConnected(enMatch.net));
  const enabled = isPowered && (!enConn || ((nodeVoltages[enMatch!.net] ?? 0) - vGnd) >= 0.5 * vSup);

  const specClockMhz = Math.max(0, parseNumericParam(p.clockMhz, 48));
  const clkMatch = findComponentPinNet(comp, netMap, ['clk', 'xtal1', 'xtal', 'clk_i0']);
  const clkConn = Boolean(clkMatch && isNetExternallyConnected(clkMatch.net));
  const clockReady =
    isPowered &&
    !inReset &&
    enabled &&
    specClockMhz > 0 &&
    (!clkConn || specClockMhz > 0);

  let baseMa = 12;
  let mhzSlope = 0.1;
  if (t === 'GPU_NPU' || t === 'MPU_64BIT' || t === 'SOC_FPGA') {
    baseMa = 60;
    mhzSlope = 0.15;
  } else if (t === 'MPU_32BIT' || t === 'FPGA' || t === 'DSP') {
    baseMa = 35;
    mhzSlope = 0.12;
  } else if (t === 'MCU_16BIT' || t === 'MCU_8BIT' || t === 'CPLD') {
    baseMa = 5;
    mhzSlope = 0.08;
  }

  const nominalActiveMa = Math.min(500, baseMa + specClockMhz * mhzSlope);
  const activeMa = !isPowered
    ? 0
    : inReset || !enabled
      ? Math.max(0.2, Math.round(nominalActiveMa * 0.08 * 1000) / 1000)
      : Math.round(nominalActiveMa * 1000) / 1000;

  const supplyConductance = isPowered ? (activeMa / 1000) / Math.max(1.0, vSup) : 0;
  const effClockMhz = isPowered && clockReady ? specClockMhz : 0;

  return {
    vccNet,
    gndNet,
    vSup,
    isPowered,
    inReset,
    enabled,
    clockReady,
    clockMhz: effClockMhz,
    activeMa,
    supplyConductance,
    coreState: {
      family: t,
      executionModel: 'behavioral_power_reset_clock',
      isPowered,
      inReset,
      enabled,
      clockReady,
      clockMhz: effClockMhz,
      activeMa,
    },
  };
}

export interface PeltierEval {
  pNet?: string;
  nNet?: string;
  rPeltier: number;
  vDiff: number;
  current: number;
  on: boolean;
  peltierState: {
    powerW: number;
    deltaTC: number;
    polarity: 'FORWARD' | 'REVERSE';
  };
}

/**
 * Bidirectional Seebeck/Peltier thermoelectric module model for THERMAL_PELTIER_TEC1:
 * computes signed current, input power, and polarity-aware ΔT (deltaTC).
 */
export function evaluatePeltierModule(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): PeltierEval {
  const p = comp.parameters || {};
  const vMax = Math.max(1, parseNumericParam(p.vMax, 15.4));
  const iMax = Math.max(0.2, parseNumericParam(p.iMax, 6.0));
  const deltaTMaxC = Math.max(1, parseNumericParam(p.deltaTMaxC, 68));
  const rPeltier = Math.max(0.2, vMax / iMax);

  const pNet = findComponentPinNet(comp, netMap, ['p', '+', '1', 'pos'])?.net;
  const nNet = findComponentPinNet(comp, netMap, ['n', '-', '2', 'neg'])?.net;
  const conn = Boolean(pNet && nNet && pNet !== nNet && isNetExternallyConnected(pNet) && isNetExternallyConnected(nNet));

  const vDiff = conn && pNet && nNet ? (nodeVoltages[pNet] || 0) - (nodeVoltages[nNet] || 0) : 0;
  const current = conn ? vDiff / rPeltier : 0;
  const powerW = Math.round(Math.abs(vDiff * current) * 1000) / 1000;
  const driveFrac = Math.max(-1, Math.min(1, current / iMax));
  const on = conn && Math.abs(vDiff) > 0.5;
  const deltaTC = on ? Math.round(driveFrac * deltaTMaxC * 100) / 100 : 0;

  return {
    pNet,
    nNet,
    rPeltier,
    vDiff,
    current,
    on,
    peltierState: {
      powerW,
      deltaTC,
      polarity: vDiff >= 0 ? 'FORWARD' : 'REVERSE',
    },
  };
}

// ============================================================================
// Phase 9: Multi-Pin Connectors, Touch Panels, Heatsink/Antenna/Crystal Metadata
// ============================================================================

export function isConnectorOrTerminalBlock(comp: CircuitComponent): boolean {
  const t = (comp.type || '').toUpperCase();
  return (
    comp.category25Id === 'connectors_wiring' ||
    t.startsWith('CONN_') ||
    t.startsWith('CONNECTOR_') ||
    t === 'DIN_RAIL_TERMINAL' ||
    t === 'TERMINAL_PE_N' ||
    t === 'TERMINAL_BLOCK_FEEDTHROUGH' ||
    t === 'TERMINAL_BLOCK_MULTITIER'
  );
}

/**
 * Resolve electrically valid pass-through pin pairs on connectors and terminal blocks
 * without dead-shorting adjacent independent bus pins on headers/USB/RJ45 receptacles.
 */
export function resolveConnectorContinuityPairs(
  comp: CircuitComponent,
  netMap: Map<string, string>
): Array<[string, string]> {
  const t = (comp.type || '').toUpperCase();
  const pins = comp.pins || [];
  const pairs: Array<[string, string]> = [];
  const seen = new Set<string>();

  const addPair = (nA?: string, nB?: string) => {
    if (!nA || !nB || nA === nB) return;
    const key = nA < nB ? `${nA}|${nB}` : `${nB}|${nA}`;
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push([nA, nB]);
  };

  // 1. Classic 2-pin feedthrough terminals & jumpers
  if (pins.length === 2) {
    addPair(netMap.get(`${comp.id}:${pins[0].id}`), netMap.get(`${comp.id}:${pins[1].id}`));
    return pairs;
  }

  // 2. Barrel jack insertion switch: normally-closed shunt between RING and SW
  if (t === 'CONNECTOR_BARREL_JACK' || t === 'CONN_DC_BARREL') {
    if (comp.parameters?.plugInserted !== true) {
      const ringNet = findComponentPinNet(comp, netMap, ['ring', '2'])?.net;
      const swNet = findComponentPinNet(comp, netMap, ['sw', 'switch', '3'])?.net;
      if (ringNet && swNet && t === 'CONNECTOR_BARREL_JACK') {
        addPair(ringNet, swNet);
      }
    }
    if (t === 'CONNECTOR_BARREL_JACK') return pairs;
  }

  // 3. Multi-tier / terminal block explicit named aliases (PE1<->PE2, N1<->N2, L1<->T1, INx<->OUTx, Ax<->Bx)
  const explicitCandidates: Array<[string[], string[]]> = [
    [['pe1'], ['pe2']],
    [['n1'], ['n2']],
    [['1/l1', 'l1'], ['2/t1', 't1']],
    [['3/l2', 'l2'], ['4/t2', 't2']],
    [['5/l3', 'l3'], ['6/t3', 't3']],
    [['in', 'in1', 'l'], ['out', 'out1', 'r']],
    [['in2'], ['out2']],
    [['in3'], ['out3']],
    [['in4'], ['out4']],
    [['1a', 'a1'], ['1b', 'b1']],
    [['2a', 'a2'], ['2b', 'b2']],
    [['3a', 'a3'], ['3b', 'b3']],
    [['4a', 'a4'], ['4b', 'b4']],
  ];
  for (const [aAliases, bAliases] of explicitCandidates) {
    const mA = findComponentPinNet(comp, netMap, aAliases);
    const mB = findComponentPinNet(comp, netMap, bAliases);
    if (mA && mB && mA.pinId !== mB.pinId) {
      addPair(mA.net, mB.net);
    }
  }

  // 4. Generic named pin stems matching *_IN/*_OUT or *_A/*_B (excluding differential D+/D-)
  const byStem = new Map<string, { inNet?: string; outNet?: string }>();
  for (const p of pins) {
    const raw = `${p.id} ${p.name || ''}`.trim();
    const inM = raw.match(/\b([a-z0-9]+?)(?:_?in|_a)\b/i);
    const outM = raw.match(/\b([a-z0-9]+?)(?:_?out|_b)\b/i);
    const net = netMap.get(`${comp.id}:${p.id}`);
    if (!net) continue;
    if (inM) {
      const stem = inM[1].toUpperCase();
      if (stem !== 'PIN' && stem !== 'D') {
        const entry = byStem.get(stem) ?? {};
        entry.inNet = net;
        byStem.set(stem, entry);
      }
    }
    if (outM) {
      const stem = outM[1].toUpperCase();
      if (stem !== 'PIN' && stem !== 'D') {
        const entry = byStem.get(stem) ?? {};
        entry.outNet = net;
        byStem.set(stem, entry);
      }
    }
  }
  for (const entry of byStem.values()) {
    if (entry.inNet && entry.outNet) addPair(entry.inNet, entry.outNet);
  }

  // 5. Feedthrough / odd-even paired blocks & explicit odd_even bridge mode
  const isOddEvenBridge =
    comp.parameters?.feedthrough === true ||
    comp.parameters?.bridgeMode === 'odd_even' ||
    t === 'TERMINAL_BLOCK_FEEDTHROUGH' ||
    t === 'TERMINAL_BLOCK_MULTITIER' ||
    t === 'CONN_SCREW_MULTILEVEL';
  if (isOddEvenBridge) {
    for (let i = 0; i + 1 < pins.length; i += 2) {
      const nA = netMap.get(`${comp.id}:${pins[i].id}`);
      const nB = netMap.get(`${comp.id}:${pins[i + 1].id}`);
      addPair(nA, nB);
    }
  }

  return pairs;
}

export interface ConnectorEval {
  contactResistanceOhm: number;
  conductance: number;
  bridgedPairs: Array<[string, string]>;
  activePins: number;
  maxCurrentA: number;
  totalCurrentA: number;
  maxInterPinV: number;
  currentRatingA: number;
  voltageRatingV: number;
  overcurrent: boolean;
  overvoltage: boolean;
  connectorState: {
    kind: 'PAIR_BRIDGE' | 'TERMINAL_BLOCK' | 'MULTI_PIN_INTERFACE' | 'BARREL_JACK';
    activePins: number;
    bridgedPairs: number;
    contactResistanceOhm: number;
    maxCurrentA: number;
    currentRatingA: number;
    overcurrent: boolean;
    voltageRatingV: number;
    overvoltage: boolean;
  };
}

export function evaluateConnectorComponent(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): ConnectorEval {
  const t = (comp.type || '').toUpperCase();
  const p = comp.parameters || {};
  const ds = comp.datasheetRatings || {};

  const rMOhm = p.contactResistanceMOhm ?? ds.contactResistanceMOhm;
  const contactResistanceOhm = rMOhm !== undefined
    ? Math.max(0.005, parseNumericParam(rMOhm, 50) / 1000)
    : Math.max(0.005, parseNumericParam(p.resistance ?? p.contactResistanceOhm, 0.05));
  const conductance = 1.0 / contactResistanceOhm;

  const currentRatingA = Math.max(0.01, parseNumericParam(p.currentRatingA ?? p.currentMaxA ?? p.maxCurrentA ?? ds.currentRatingA, 10));
  const voltageRatingV = Math.max(5, parseNumericParam(p.voltageRatingV ?? p.voltageMaxV ?? ds.voltageRatingV, 250));

  const rawPairs = resolveConnectorContinuityPairs(comp, netMap);
  const bridgedPairs: Array<[string, string]> = [];
  let maxCurrentA = 0;
  let totalCurrentA = 0;

  for (const [nA, nB] of rawPairs) {
    if (isNetExternallyConnected(nA) && isNetExternallyConnected(nB)) {
      bridgedPairs.push([nA, nB]);
      const dv = Math.abs((nodeVoltages[nA] || 0) - (nodeVoltages[nB] || 0));
      const iPair = dv * conductance;
      maxCurrentA = Math.max(maxCurrentA, iPair);
      totalCurrentA += iPair;
    }
  }

  const wiredNets: string[] = [];
  for (const pin of comp.pins || []) {
    const net = netMap.get(`${comp.id}:${pin.id}`);
    if (net && isNetExternallyConnected(net)) {
      wiredNets.push(net);
    }
  }
  const activePins = wiredNets.length;

  let maxInterPinV = 0;
  for (let i = 0; i < wiredNets.length; i++) {
    for (let j = i + 1; j < wiredNets.length; j++) {
      const dv = Math.abs((nodeVoltages[wiredNets[i]] || 0) - (nodeVoltages[wiredNets[j]] || 0));
      if (dv > maxInterPinV) maxInterPinV = dv;
    }
  }

  const overcurrent = maxCurrentA > currentRatingA;
  const overvoltage = maxInterPinV > voltageRatingV;
  const kind: ConnectorEval['connectorState']['kind'] =
    t === 'CONNECTOR_BARREL_JACK'
      ? 'BARREL_JACK'
      : t.includes('TERMINAL')
        ? 'TERMINAL_BLOCK'
        : bridgedPairs.length > 0
          ? 'PAIR_BRIDGE'
          : 'MULTI_PIN_INTERFACE';

  return {
    contactResistanceOhm,
    conductance,
    bridgedPairs,
    activePins,
    maxCurrentA: Math.round(maxCurrentA * 10000) / 10000,
    totalCurrentA: Math.round(totalCurrentA * 10000) / 10000,
    maxInterPinV: Math.round(maxInterPinV * 1000) / 1000,
    currentRatingA,
    voltageRatingV,
    overcurrent,
    overvoltage,
    connectorState: {
      kind,
      activePins,
      bridgedPairs: bridgedPairs.length,
      contactResistanceOhm: Math.round(contactResistanceOhm * 10000) / 10000,
      maxCurrentA: Math.round(maxCurrentA * 10000) / 10000,
      currentRatingA,
      overcurrent,
      voltageRatingV,
      overvoltage,
    },
  };
}

export interface TouchPanelEval {
  vccNet?: string;
  gndNet?: string;
  vSup: number;
  powered: boolean;
  busConnected: boolean;
  supplyConductance: number;
  touchState: {
    powered: boolean;
    x: number;
    y: number;
    pressed: boolean;
    protocol: 'RESISTIVE' | 'I2C_PCAP' | 'SPI_PCAP' | 'USB_TOUCH';
    busConnected: boolean;
  };
}

export function evaluateTouchPanel(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  nodeVoltages: Record<string, number>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): TouchPanelEval {
  const p = comp.parameters || {};
  const vccNet = findComponentPinNet(comp, netMap, ['vdd', 'vcc', '5v', '3v3'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', 'vss'])?.net;
  const pwrConn = Boolean(
    vccNet &&
      gndNet &&
      vccNet !== gndNet &&
      isNetExternallyConnected(vccNet) &&
      isNetExternallyConnected(gndNet)
  );
  const vSup = pwrConn && vccNet && gndNet ? (nodeVoltages[vccNet] || 0) - (nodeVoltages[gndNet] || 0) : 0;
  const powered = pwrConn && vSup >= 2.5;

  const sckNet = findComponentPinNet(comp, netMap, ['sck', 'scl', 'rs'])?.net;
  const sdaNet = findComponentPinNet(comp, netMap, ['sda', 'mosi', 'rw', 'e'])?.net;
  const busConnected = Boolean(
    (sckNet && isNetExternallyConnected(sckNet)) ||
      (sdaNet && isNetExternallyConnected(sdaNet))
  );

  const typeStr = String(p.type || comp.label || '').toUpperCase();
  const protocol: TouchPanelEval['touchState']['protocol'] = typeStr.includes('RESISTIVE')
    ? 'RESISTIVE'
    : typeStr.includes('USB')
      ? 'USB_TOUCH'
      : findComponentPinNet(comp, netMap, ['cs', 'mosi'])
        ? 'SPI_PCAP'
        : 'I2C_PCAP';

  const pressed = powered && Boolean(p.pressed ?? p.touched ?? false);
  const rawX = Math.max(0, parseNumericParam(p.touchX ?? p.x, 0));
  const rawY = Math.max(0, parseNumericParam(p.touchY ?? p.y, 0));

  return {
    vccNet,
    gndNet,
    vSup,
    powered,
    busConnected,
    supplyConductance: powered ? 1.0 / 330.0 : 1e-6,
    touchState: {
      powered,
      x: pressed ? Math.round(rawX * 100) / 100 : 0,
      y: pressed ? Math.round(rawY * 100) / 100 : 0,
      pressed,
      protocol,
      busConnected,
    },
  };
}

export function evaluateThermalHeatsink(comp: CircuitComponent): {
  passiveMetaState: {
    kind: 'HEATSINK';
    isMechanicalOnly: false;
    thermalResistanceCw: number;
    powerDissipatedW: number;
    tempRiseC: number;
    sinkTempC: number;
  };
} {
  const p = comp.parameters || {};
  const thermalResistanceCw = Math.max(0.1, parseNumericParam(p.thermalResistanceCw ?? p.rThetaSA, 21));
  const powerDissipatedW = Math.max(0, parseNumericParam(p.powerDissipatedW ?? p.powerW ?? p.heatLoadW, 0));
  const ambientTempC = parseNumericParam(p.ambientTempC ?? p.ambientC, 25);
  const tempRiseC = Math.round(powerDissipatedW * thermalResistanceCw * 100) / 100;
  const sinkTempC = Math.round((ambientTempC + tempRiseC) * 100) / 100;
  return {
    passiveMetaState: {
      kind: 'HEATSINK',
      isMechanicalOnly: false,
      thermalResistanceCw,
      powerDissipatedW,
      tempRiseC,
      sinkTempC,
    },
  };
}

export function evaluateRfAntenna(
  comp: CircuitComponent,
  netMap: Map<string, string>,
  isNetExternallyConnected: (net: string | undefined) => boolean
): {
  sigNet?: string;
  gndNet?: string;
  rfFeedConnected: boolean;
  passiveMetaState: {
    kind: 'ANTENNA';
    isMechanicalOnly: false;
    impedanceOhm: number;
    vswr: number;
    returnLossDb: number;
    gainDbi: number;
    rfFeedConnected: boolean;
  };
} {
  const p = comp.parameters || {};
  const sigNet = findComponentPinNet(comp, netMap, ['sig', 'rf in', 'rf_in', 'ant', '1'])?.net;
  const gndNet = findComponentPinNet(comp, netMap, ['gnd', '2'])?.net;
  const rfFeedConnected = Boolean(sigNet && isNetExternallyConnected(sigNet));
  const impedanceOhm = Math.max(1, parseNumericParam(p.impedanceOhm, 50));
  const gainDbi = parseNumericParam(p.gainDbi, 3);
  const vswr = Math.max(1.0, parseNumericParam(p.vswr, 1.5));
  const gamma = (vswr - 1) / (vswr + 1);
  const returnLossDb = vswr > 1.0001 ? Math.round(-20 * Math.log10(gamma) * 100) / 100 : 60;
  return {
    sigNet,
    gndNet,
    rfFeedConnected,
    passiveMetaState: {
      kind: 'ANTENNA',
      isMechanicalOnly: false,
      impedanceOhm,
      vswr,
      returnLossDb,
      gainDbi,
      rfFeedConnected,
    },
  };
}

export function evaluateCrystalResonator(
  comp: CircuitComponent
): {
  passiveMetaState: {
    kind: 'CRYSTAL';
    isMechanicalOnly: false;
    frequencyHz: number;
  };
} {
  const p = comp.parameters || {};
  const fallbackHz = comp.type === 'CRYSTAL_RTC' ? 32768 : 16000000;
  const frequencyHz = Math.max(1, parseNumericParam(p.frequencyHz, fallbackHz));
  return {
    passiveMetaState: {
      kind: 'CRYSTAL',
      isMechanicalOnly: false,
      frequencyHz,
    },
  };
}
