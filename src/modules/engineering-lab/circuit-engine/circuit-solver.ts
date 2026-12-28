import { CircuitComponent, CircuitWire, SimulationWaveformPoint, VirtualInstrumentState } from '../types';
import {
  evaluateConnectorComponent,
  evaluateCrystalResonator,
  evaluateElectromechanicalMotor,
  evaluateHoldingOrHapticActuator,
  evaluateMixedOrDigitalIc,
  evaluateOpticalEncoder,
  evaluateOpticalSensor,
  evaluateOpticalTransceiver,
  evaluatePeltierModule,
  evaluateRfAntenna,
  evaluateTaxonomyDisplay,
  evaluateTaxonomyProgrammableCore,
  evaluateTaxonomySensor,
  evaluateThermalHeatsink,
  evaluateTouchPanel,
  evaluateTransistorArray,
  evaluateVoltageRegulator,
  evaluateWifiEsp01,
  findComponentPinNet,
  isConnectorOrTerminalBlock,
  isMechanicalMetadataEntry,
  isMixedOrDigitalIcType,
  isTaxonomyBehavioralSensor,
  isTaxonomyDisplay,
  isTaxonomyMotorOrDrive,
  isTaxonomyProgrammableCore,
  isTaxonomyProtectionDevice,
  isVoltageRegulator,
  parseNumericParam,
  resolveConnectorContinuityPairs,
  resolveDcPowerSourceParams,
  resolveDiodeParams,
  resolveDynamicRelayTopology,
  resolveElectromechanicalMotorConfig,
  resolveKeypadActivePairs,
  resolveMotorBrakeInterlock,
  resolvePotentiometerWiperAlpha,
  resolveSevenSegmentTopology,
  resolveSolverFamily,
  resolveSwitchThrowPairs,
  resolveTransformerTurnsRatio,
  SevenSegName,
} from './taxonomy-solver-dispatch';

export interface SolverStepResult {
  nodeVoltages: Record<string, number>;
  componentStates: Record<string, {
    voltage: number;
    current: number;
    on?: boolean;
    brightness?: number;
    status?: 'NORMAL' | 'WARNING' | 'BURNED';
    faultState?: 'NORMAL' | 'WARNING' | 'BURNED';
    burned?: boolean;
    isBurnedOut?: boolean;
    thermalStress?: number;
    fault?: string;
    digitalOut?: number;
    pwrLed?: boolean;
    rpm?: number;
    servoAngle?: number;
    servoPulseUs?: number;
    toneHz?: number;
    lcdLines?: [string, string];
    lcdBacklight?: boolean;
    oledFrame?: number[];
    oledInverted?: boolean;
    oledRevision?: number;
    segments?: Record<string, number>;
    motorAngleDeg?: number;
    motorDirection?: 1 | -1 | 0;
    brakeReleased?: boolean;
    displayState?: {
      active: boolean;
      powered: boolean;
      busProtocol: 'SPI' | 'I2C' | 'PARALLEL' | 'BACKLIGHT_ONLY' | 'NONE';
      busConnected: boolean;
      chipSelected: boolean;
      framebufferPowered: boolean;
      backlightOn: boolean;
      framebufferPowerMw: number;
      backlightPowerMw: number;
      inReset?: boolean;
    };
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
    opticalState?: {
      txActive: boolean;
      rxReady: boolean;
      los: boolean;
      wavelengthNm?: number;
    };
    regulatorState?: {
      mode: 'BUCK' | 'BOOST' | 'LINEAR' | 'DISABLED' | 'UVLO' | 'OVLO';
      inRegulation: boolean;
      targetVoltageV: number;
      loadCurrentA: number;
      efficiencyPercent: number;
    };
    encoderState?: {
      a: 0 | 1;
      b: 0 | 1;
      z: 0 | 1;
      angleDeg: number;
      ppr: number;
    };
    actuatorState?: {
      kind: 'ELECTROMAGNET' | 'HAPTIC';
      holdingForceN?: number;
      vibrationAmplitude?: number;
    };
    coreState?: {
      family: string;
      executionModel: 'behavioral_power_reset_clock';
      isPowered: boolean;
      inReset: boolean;
      enabled: boolean;
      clockReady: boolean;
      clockMhz: number;
      activeMa: number;
    };
    peltierState?: {
      powerW: number;
      deltaTC: number;
      polarity: 'FORWARD' | 'REVERSE';
    };
    connectorState?: {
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
    touchState?: {
      powered: boolean;
      x: number;
      y: number;
      pressed: boolean;
      protocol: 'RESISTIVE' | 'I2C_PCAP' | 'SPI_PCAP' | 'USB_TOUCH';
      busConnected: boolean;
    };
    passiveMetaState?: {
      kind: 'HEATSINK' | 'ANTENNA' | 'CRYSTAL' | 'MECHANICAL_SPEC';
      isMechanicalOnly: boolean;
      thermalResistanceCw?: number;
      powerDissipatedW?: number;
      tempRiseC?: number;
      sinkTempC?: number;
      impedanceOhm?: number;
      vswr?: number;
      returnLossDb?: number;
      gainDbi?: number;
      rfFeedConnected?: boolean;
      frequencyHz?: number;
    };
    channels?: { r: number; g: number; b: number };
    onRed?: boolean;
    onGreen?: boolean;
    onBlue?: boolean;
    redBrightness?: number;
    greenBrightness?: number;
    blueBrightness?: number;
  }>;
  waveformData: Record<string, SimulationWaveformPoint[]>;
  wireCurrents?: Record<string, number>;
  faults?: Array<{
    compId: string;
    compLabel: string;
    type: 'OVERCURRENT' | 'OVERVOLTAGE' | 'OVERPOWER' | 'REVERSE_POLARITY' | 'SHORT_CIRCUIT' | 'MISSING_GND' | 'OPEN_CIRCUIT' | 'DISCONNECTED';
    message: string;
    timestamp: number;
  }>;
}

export function getLedForwardVoltage(comp: CircuitComponent): number {
  if (comp.parameters?.forwardVoltage) {
    const val = parseFloat(String(comp.parameters.forwardVoltage));
    if (!isNaN(val) && val > 0) return val;
  }
  if (comp.parameters?.forwardVoltageV) {
    const val = parseFloat(String(comp.parameters.forwardVoltageV));
    if (!isNaN(val) && val > 0) return val;
  }
  if (comp.datasheetRatings?.vf) {
    const val = Number(comp.datasheetRatings.vf);
    if (!isNaN(val) && val > 0) return val;
  }
  const wl = Number(comp.datasheetRatings?.wl || comp.parameters?.wl || 0);
  if (wl > 0) {
    if (wl < 400) return 3.4; // UV
    if (wl < 460) return 3.2; // Royal Blue
    if (wl < 500) return 3.0; // Cyan
    if (wl < 570) return 2.2; // Green
    if (wl < 595) return 2.1; // Yellow
    if (wl < 620) return 2.0; // Orange
    if (wl < 750) return 1.9; // Red
    return 1.4; // Near IR
  }
  const colorStr = String(comp.parameters?.color || comp.datasheetRatings?.color || comp.value || 'Red').toLowerCase();
  if (colorStr.includes('blue') || colorStr.includes('white')) return 3.1;
  if (colorStr.includes('cyan')) return 3.0;
  if (colorStr.includes('purple') || colorStr.includes('violet')) return 3.2;
  if (colorStr.includes('green')) return 2.3;
  if (colorStr.includes('amber') || colorStr.includes('yellow') || colorStr.includes('orange')) return 2.1;
  return 1.9; // Standard Red LED forward drop
}

function parseOhmsFromValueString(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  const s = String(val ?? '').trim();
  if (!s) return null;
  const m = s.match(/([0-9]+(?:\.[0-9]+)?)\s*(M|k|K|m|Ω|ohm|R)?/);
  if (!m) return null;
  const num = parseFloat(m[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const u = m[2] || '';
  if (u === 'M') return num * 1_000_000;
  if (u === 'k' || u === 'K') return num * 1_000;
  if (u === 'm') return num * 0.001;
  return num;
}

export function computeEffectiveResistorResistance(comp: CircuitComponent, vDiff: number = 0): number {
  const paramR = Number(comp.parameters?.resistance);
  const baseR = Number.isFinite(paramR) && paramR > 0 ? paramR : (parseOhmsFromValueString(comp.value) ?? 1000);
  let r = Math.max(baseR, 0.01);
  const templateId = comp.templateId || '';
  const subType = comp.subType || '';
  const familyType = comp.familyType || '';

  // NTC Thermistor: R(T) = R25 * exp(beta * (1/(T + 273.15) - 1/298.15))
  if (subType.includes('NTC') || templateId.includes('ntc') || familyType.includes('NTC')) {
    const tempC = Number(comp.parameters?.temperatureC ?? 25);
    const beta = Number(comp.parameters?.betaValueK ?? 3977);
    const r25 = Number(comp.parameters?.nominalResistance ?? comp.parameters?.resistance ?? 10000);
    const tK = tempC + 273.15;
    const t0K = 298.15;
    r = Math.max(0.1, r25 * Math.exp(beta * (1.0 / tK - 1.0 / t0K)));
  }
  // PTC Thermistor / PPTC Resettable Fuse
  else if (subType.includes('PTC') || templateId.includes('ptc') || familyType.includes('PTC')) {
    const tempC = Number(comp.parameters?.temperatureC ?? 25);
    const tripTemp = Number(comp.parameters?.tripTemperatureC ?? 85);
    const r0 = Number(comp.parameters?.nominalResistance ?? comp.parameters?.resistance ?? 0.38);
    r = tempC >= tripTemp ? r0 * 1000 : r0;
  }
  // Metal Oxide Varistor (MOV) Clamping
  else if (subType.includes('Varistor') || templateId.includes('varistor') || familyType.includes('Varistor')) {
    const vClamp = Number(comp.parameters?.clampingVoltageV ?? comp.parameters?.varistorVoltageV ?? 430);
    if (vDiff > vClamp) {
      // Clamping state: low impedance
      r = Math.max(0.01, 10.0 / (1.0 + (vDiff - vClamp) * 10.0));
    }
  }

  return r;
}

export function getPotentiometerPins(comp: CircuitComponent, netMap: Map<string, string>): {
  pinA?: string;
  pinWiper?: string;
  pinB?: string;
} {
  let pinA: string | undefined;
  let pinWiper: string | undefined;
  let pinB: string | undefined;

  for (const pin of comp.pins) {
    const idLower = (pin.id || '').toLowerCase();
    const nameLower = (pin.name || '').toLowerCase();
    const net = netMap.get(`${comp.id}:${pin.id}`);
    if (idLower === 'a' || idLower === '1' || nameLower === 'a' || nameLower === '1') {
      pinA = net;
    } else if (
      idLower === 'wiper' ||
      idLower === 'w' ||
      idLower === '2' ||
      nameLower === 'wiper' ||
      nameLower === 'w' ||
      nameLower === '2'
    ) {
      pinWiper = net;
    } else if (idLower === 'b' || idLower === '3' || nameLower === 'b' || nameLower === '3') {
      pinB = net;
    }
  }

  // Fallbacks by pin order if unmapped
  if (!pinA && comp.pins.length > 0) {
    pinA = netMap.get(`${comp.id}:${comp.pins[0].id}`);
  }
  if (!pinWiper && comp.pins.length > 1) {
    pinWiper = netMap.get(`${comp.id}:${comp.pins[1].id}`);
  }
  if (!pinB && comp.pins.length > 2) {
    pinB = netMap.get(`${comp.id}:${comp.pins[2].id}`);
  }

  return { pinA, pinWiper, pinB };
}

export class CircuitSolver {
  private netMap: Map<string, string> = new Map(); // pinKey -> netId
  private nets: Set<string> = new Set();
  private netExternalCompIds: Map<string, Set<string>> = new Map();
  private wiredPinKeys: Set<string> = new Set();
  private gndNetId: string = 'GND';
  private capacitorVoltages: Map<string, number> = new Map();
  private inductorCurrents: Map<string, number> = new Map();
  private bjtCurrents: Map<string, { ib: number; ic: number }> = new Map();
  private thyristorLatched: Map<string, boolean> = new Map();
  private thyristorCurrents: Map<string, number> = new Map();
  private timer555State: Map<string, { flipFlop: boolean; outV: number }> = new Map();
  private digitalIcStates: Map<string, { lastClk: boolean; lastClk2: boolean; shiftReg: number; latchReg: number; counter: number; q1: boolean; q2: boolean }> = new Map();
  private servoAngles: Map<string, number> = new Map();
  private motorKinematics: Map<string, { angleDeg: number; lastElecDeg?: number; omegaRadS?: number; bemfV?: number }> = new Map();
  private waveformHistory: Map<string, SimulationWaveformPoint[]> = new Map();
  private lastNetSig: string = '';
  private currentTime: number = 0;
  private maxHistoryPoints: number = 2500;
  private burnedComponents: Set<string> = new Set();
  private burnFaultReasons: Map<string, string> = new Map();
  private recordedFaults: Array<{
    compId: string;
    compLabel: string;
    type: 'OVERCURRENT' | 'OVERVOLTAGE' | 'OVERPOWER' | 'REVERSE_POLARITY' | 'SHORT_CIRCUIT' | 'MISSING_GND' | 'OPEN_CIRCUIT' | 'DISCONNECTED';
    message: string;
    timestamp: number;
  }> = [];

  public reset() {
    this.capacitorVoltages.clear();
    this.inductorCurrents.clear();
    this.bjtCurrents.clear();
    this.thyristorLatched.clear();
    this.thyristorCurrents.clear();
    this.timer555State.clear();
    this.digitalIcStates.clear();
    this.servoAngles.clear();
    this.motorKinematics.clear();
    this.waveformHistory.clear();
    this.burnedComponents.clear();
    this.burnFaultReasons.clear();
    this.recordedFaults = [];
    this.netExternalCompIds.clear();
    this.wiredPinKeys.clear();
    this.lastNetSig = '';
    this.currentTime = 0;
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public resetBurntComponent(compId: string) {
    this.burnedComponents.delete(compId);
    this.burnFaultReasons.delete(compId);
    this.recordedFaults = this.recordedFaults.filter((f) => f.compId !== compId);
  }

  public resetBurntComponents() {
    this.burnedComponents.clear();
    this.burnFaultReasons.clear();
    this.recordedFaults = [];
  }

  public resetFaults() {
    this.resetBurntComponents();
  }

  public getBurntComponentIds(): string[] {
    return Array.from(this.burnedComponents);
  }

  /**
   * Evaluates instantaneous voltage for any standard or custom periodic waveform
   */
  private evaluateWaveform(
    waveform: string,
    freqHz: number,
    ampV: number,
    offsetV: number,
    dutyCycle: number | undefined,
    phaseDeg: number | undefined,
    timeSec: number
  ): number {
    const safeFreq = Number.isFinite(freqHz) ? Math.max(0.1, freqHz) : 1000;
    const safeAmp = Number.isFinite(ampV) ? ampV : 5.0;
    const safeOffset = Number.isFinite(offsetV) ? offsetV : 0.0;
    const safeTime = Number.isFinite(timeSec) ? timeSec : 0.0;

    let duty = 0.5;
    if (dutyCycle !== undefined && Number.isFinite(dutyCycle)) {
      const rawDuty = dutyCycle > 1 ? dutyCycle / 100 : dutyCycle;
      duty = Math.min(0.99, Math.max(0.01, rawDuty));
    }

    const phaseOffset = (((phaseDeg || 0) % 360) + 360) % 360 / 360;
    const rawPhase = ((safeTime * safeFreq) + phaseOffset) % 1.0;
    const phase = (rawPhase + 1.0) % 1.0;

    const wave = (waveform || 'sine').toLowerCase();
    if (wave === 'square') {
      return safeOffset + (phase < duty ? safeAmp : -safeAmp);
    } else if (wave === 'triangle') {
      return safeOffset + safeAmp * (4 * Math.abs(phase - 0.5) - 1);
    } else if (wave === 'sawtooth') {
      return safeOffset + safeAmp * (2 * phase - 1);
    } else if (wave === 'pulse') {
      return safeOffset + (phase < duty ? safeAmp : 0);
    } else if (wave === 'noise') {
      return safeOffset + (Math.random() * 2 - 1) * safeAmp;
    } else {
      // default: 'sine'
      return safeOffset + safeAmp * Math.sin(2 * Math.PI * phase);
    }
  }

  /**
   * Build electrical nets (nodes) from components and connecting wires
   */
  private buildNets(components: CircuitComponent[], wires: CircuitWire[]) {
    let sig = `${components.length}|${wires.length}|`;
    for (let i = 0; i < components.length; i++) {
      const c = components[i];
      sig += `${c.id}:${c.type}:${c.pins?.length || 0}:${c.x3d ?? ''}:${c.y3d ?? ''}:${c.z3d ?? ''}:${c.rot3d ?? c.rotation ?? ''}:${c.footprint || ''};`;
    }
    for (let i = 0; i < wires.length; i++) {
      const w = wires[i];
      sig += `${w.id}:${w.fromCompId}:${w.fromPinId}-${w.toCompId}:${w.toPinId}:${w.tappedWireId || ''}:${w.netName || ''}:${w.fromHole3d || ''}:${w.toHole3d || ''};`;
    }
    if (sig === this.lastNetSig && this.nets.size > 0) {
      return;
    }
    this.lastNetSig = sig;
    this.netMap.clear();
    this.nets.clear();
    this.netExternalCompIds.clear();
    this.wiredPinKeys.clear();

    const parent: Map<string, string> = new Map();
    const find = (i: string): string => {
      if (!parent.has(i)) parent.set(i, i);
      if (parent.get(i) === i) return i;
      const root = find(parent.get(i)!);
      parent.set(root, root);
      return root;
    };
    const union = (i: string, j: string) => {
      const rootI = find(i);
      const rootJ = find(j);
      if (rootI !== rootJ) parent.set(rootI, rootJ);
    };

    // Initialize all pins
    const compMap = new Map<string, CircuitComponent>();
    for (const comp of components) {
      compMap.set(comp.id, comp);
      for (const pin of comp.pins) {
        const pinKey = `${comp.id}:${pin.id}`;
        parent.set(pinKey, pinKey);
      }
    }

    const resolvePinKey = (compId: string, pinId: string): string => {
      const comp = compMap.get(compId);
      if (!comp) return `${compId}:${pinId}`;
      const pIdLower = (pinId || '').toLowerCase();
      // Match pin by id, name, or canonical alias
      for (const p of comp.pins) {
        const pId = (p.id || '').toLowerCase();
        const pName = (p.name || '').toLowerCase();
        if (pId === pIdLower || pName === pIdLower) {
          return `${compId}:${p.id}`;
        }
        if (pIdLower === 'anode' && (pId === 'a' || pId === '1' || pName.includes('+') || pName.includes('anode'))) {
          return `${compId}:${p.id}`;
        }
        if (pIdLower === 'cathode' && (pId === 'k' || pId === '2' || pName.includes('-') || pName.includes('cathode'))) {
          return `${compId}:${p.id}`;
        }
        if ((pIdLower === '+' || pIdLower === 'pos') && (pId === 'p' || pId === 'pos' || pId === '+' || pId === '1' || pName.includes('+'))) {
          return `${compId}:${p.id}`;
        }
        if ((pIdLower === '-' || pIdLower === 'neg') && (pId === 'n' || pId === 'neg' || pId === '-' || pId === '2' || pName.includes('-'))) {
          return `${compId}:${p.id}`;
        }
      }
      return `${compId}:${pinId}`;
    };

    // Connect sets through wires, T-junction taps (tappedWireId), and shared schematic Net Labels (wire.netName)
    const wireById = new Map<string, CircuitWire>();
    wires.forEach((w) => wireById.set(w.id, w));
    const labeledNetAnchor = new Map<string, string>();
    const normalizeNetLabel = (name?: string): string => {
      const n = (name || '').trim().toUpperCase();
      if (!n) return '';
      if (n === 'GND' || n === 'VSS' || n === '0V' || n === 'AGND' || n === 'DGND') return 'GND';
      return n;
    };

    for (const wire of wires) {
      const hasFrom = Boolean(wire.fromCompId);
      const hasTo = Boolean(wire.toCompId);
      const pinA = hasFrom ? resolvePinKey(wire.fromCompId, wire.fromPinId) : `wire_${wire.id}:a`;
      const pinB = hasTo ? resolvePinKey(wire.toCompId, wire.toPinId) : `wire_${wire.id}:b`;
      if (hasFrom) this.wiredPinKeys.add(pinA);
      if (hasTo) this.wiredPinKeys.add(pinB);
      union(pinA, pinB);

      if (wire.tappedWireId) {
        const targetWire = wireById.get(wire.tappedWireId);
        if (targetWire) {
          const tKey = targetWire.fromCompId
            ? resolvePinKey(targetWire.fromCompId, targetWire.fromPinId)
            : targetWire.toCompId
            ? resolvePinKey(targetWire.toCompId, targetWire.toPinId)
            : `wire_${targetWire.id}:a`;
          union(pinA, tKey);
          union(pinB, tKey);
        }
      }

      const netLabel = normalizeNetLabel(wire.netName);
      if (netLabel) {
        const anchor = labeledNetAnchor.get(netLabel);
        if (anchor) {
          union(pinA, anchor);
          union(pinB, anchor);
        } else {
          labeledNetAnchor.set(netLabel, pinA);
        }
      }
    }

    // Synthesize internal solderless breadboard spring-clip tie-strips
    // Holes in Col/Row N (cols A..E) tie together; holes in Col/Row N (cols F..J) tie together;
    // Continuous power rails (+ and -) tie together with strict electrical topology.
    const breadboardTies = new Map<string, string>();
    for (const wire of wires) {
      for (const end of [{ compId: wire.fromCompId, pinId: wire.fromPinId }, { compId: wire.toCompId, pinId: wire.toPinId }]) {
        const cIdLower = (end.compId || '').toLowerCase();
        if (cIdLower === 'breadboard' || cIdLower === 'bb' || cIdLower.includes('breadboard')) {
          const pinKey = `${end.compId}:${end.pinId}`;
          let tieGroup = end.pinId;

          if (end.pinId.startsWith('bb_col_')) {
            // MB-102 830-hole format: bb_col_{col}_{row}
            const parts = end.pinId.split('_');
            const col = parts[2];
            const row = parts[3];
            const isTop = ['A', 'B', 'C', 'D', 'E'].includes(row);
            tieGroup = `bb_tie_col_${col}_${isTop ? 'top' : 'bottom'}`;
          } else if (end.pinId.startsWith('bb_row_')) {
            // 400-hole format: bb_row_{row}_{col}
            const parts = end.pinId.split('_');
            const row = parts[2];
            const col = parts[3];
            const isTop = ['A', 'B', 'C', 'D', 'E'].includes(col);
            tieGroup = `bb_tie_row_${row}_${isTop ? 'top' : 'bot'}`;
          } else if (end.pinId.startsWith('bb_rail_')) {
            // Power rail format: bb_rail_{section}_{polarity}_{index}
            const parts = end.pinId.split('_');
            const section = parts[2]; // top or bottom
            const polarity = parts[3]; // pos or neg
            tieGroup = `bb_tie_rail_${section}_${polarity}`;
          }

          if (breadboardTies.has(tieGroup)) {
            union(pinKey, breadboardTies.get(tieGroup)!);
          } else {
            breadboardTies.set(tieGroup, pinKey);
          }
        }
      }
    }

    // Synthesize physical breadboard seating ONLY when breadboard wiring is active (never ghost-bridge pure Schematic circuits via stale x3d/z3d)
    const hasBreadboardWires = wires.some((w) => {
      const fL = (w.fromCompId || '').toLowerCase();
      const tL = (w.toCompId || '').toLowerCase();
      return (
        fL === 'breadboard' ||
        fL === 'bb' ||
        fL.includes('breadboard') ||
        tL === 'breadboard' ||
        tL === 'bb' ||
        tL.includes('breadboard')
      );
    });
    for (const comp of components) {
      if (!hasBreadboardWires) break;
      if (
        comp.x3d !== undefined &&
        comp.y3d !== undefined &&
        comp.z3d !== undefined &&
        comp.y3d >= 3.5 &&
        Math.abs(comp.x3d) <= 85 &&
        Math.abs(comp.z3d) <= 30 &&
        !comp.type.startsWith('ARDUINO_') &&
        comp.type !== 'MCU_ARDUINO_UNO' &&
        comp.type !== 'BATTERY' &&
        comp.type !== 'BATTERY_9V'
      ) {
        const startX = -78.74;
        const pitchX = 2.54;
        const rot = comp.rot3d || 0;
        const isRotated = (rot % 180 !== 0);

        if (comp.pins.length === 2) {
          const pinAKey = `${comp.id}:${comp.pins[0].id}`;
          const pinBKey = `${comp.id}:${comp.pins[1].id}`;

          const isLedOrCap = comp.type === 'LED' || comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC' || comp.type === 'SENSOR_LDR';
          const halfSpan = isLedOrCap ? 2.54 : 5.08;

          let colA = Math.round((comp.x3d - (isRotated ? 0 : halfSpan) - startX) / pitchX) + 1;
          let colB = Math.round((comp.x3d + (isRotated ? 0 : halfSpan) - startX) / pitchX) + 1;
          colA = Math.max(1, Math.min(63, colA));
          colB = Math.max(1, Math.min(63, colB));
          if (colA === colB && !isRotated) {
            colB = Math.min(63, colA + 1);
          }

          const isTopA = isRotated ? true : comp.z3d <= 0;
          const isTopB = isRotated ? false : comp.z3d <= 0;

          const tieA = `bb_tie_col_${colA}_${isTopA ? 'top' : 'bottom'}`;
          const tieB = `bb_tie_col_${colB}_${isTopB ? 'top' : 'bottom'}`;

          if (breadboardTies.has(tieA)) {
            union(pinAKey, breadboardTies.get(tieA)!);
          } else {
            breadboardTies.set(tieA, pinAKey);
          }

          if (breadboardTies.has(tieB)) {
            union(pinBKey, breadboardTies.get(tieB)!);
          } else {
            breadboardTies.set(tieB, pinBKey);
          }
        } else if (
          (() => {
            const fpUp = `${comp.type || ''} ${comp.footprint || ''} ${comp.templateId || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase();
            return (
            comp.pins.length >= 4 &&
            comp.pins.length <= 40 &&
            comp.pins.length % 2 === 0 &&
            !comp.type.startsWith('ARDUINO_') &&
            !comp.type.startsWith('ESP') &&
            !comp.type.startsWith('RASPBERRY') &&
            !comp.type.startsWith('STM32') &&
            (comp.type === 'TIMER_555' ||
              comp.type === 'DIP_IC' ||
              comp.type === 'DIP_PACKAGE' ||
              comp.type.startsWith('IC_') ||
              comp.type.startsWith('LOGIC_') ||
              comp.type.includes('OPAMP') ||
              comp.type.includes('COMPARATOR') ||
              comp.type === 'DRIVER_IR2104' ||
              comp.type === 'MCU_ATMEGA328P' ||
              fpUp.includes('AT89') ||
              fpUp.includes('89S52') ||
              fpUp.includes('8051') ||
              fpUp.includes('DIP'))
          );
        })()
        ) {
          // Generalized DIP-4..DIP-40 straddler breadboard tie mapping (NE555, 74HCxx, L293D, ULN2003, 74HC595, CD4017, ATmega328P, AT89S52)
          const halfPins = comp.pins.length / 2;
          const boardIdx = Math.max(0, Math.round(-(comp.z3d || 0) / 60.0));
          const boardCenterZ = -boardIdx * 60.0;
          const boardPrefix = boardIdx === 2 ? 'bb3_' : boardIdx === 1 ? 'bb2_' : 'bb_';
          const rotRad = ((comp.rot3d ?? comp.rotation ?? 0) * Math.PI) / 180;
          const cos = Math.cos(rotRad);
          const sin = Math.sin(rotRad);
          const startLocalX = -((halfPins - 1) * pitchX) / 2;
          const fpUp = `${comp.type || ''} ${comp.footprint || ''} ${comp.templateId || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase();
          const rowZ =
            fpUp.includes('15.24') || fpUp.includes('600') || fpUp.includes('DIP-40') || fpUp.includes('AT89') || comp.pins.length >= 40
              ? 7.62
              : 3.81;
          for (let pIdx = 1; pIdx <= comp.pins.length; pIdx++) {
            const pinObj = comp.pins.find((p) => p.id === String(pIdx) || p.name === String(pIdx)) || comp.pins[pIdx - 1];
            if (!pinObj) continue;
            const pinKey = `${comp.id}:${pinObj.id}`;
            // Top Row (1..halfPins): Top-Right (+X) -> Top-Left (-X) at -rowZ; Bottom Row (halfPins+1..N): Bottom-Left (-X) -> Bottom-Right (+X) at +rowZ
            const isTop = pIdx <= halfPins;
            const localX = isTop
              ? -startLocalX - (pIdx - 1) * pitchX
              : startLocalX + (pIdx - halfPins - 1) * pitchX;
            const localZ = isTop ? -rowZ : rowZ;
            const wx = comp.x3d + (localX * cos + localZ * sin);
            const wzRel = (comp.z3d || 0) + (-localX * sin + localZ * cos) - boardCenterZ;
            const col = Math.max(1, Math.min(63, Math.round((wx - startX) / pitchX) + 1));
            const isTopHole = wzRel < 0;
            const tie = `${boardPrefix}tie_col_${col}_${isTopHole ? 'top' : 'bottom'}`;
            if (breadboardTies.has(tie)) {
              union(pinKey, breadboardTies.get(tie)!);
            } else {
              breadboardTies.set(tie, pinKey);
            }
          }
        } else if (comp.pins.length === 3 || comp.type === 'POTENTIOMETER') {
          const boardIdx = Math.max(0, Math.round(-(comp.z3d || 0) / 60.0));
          const boardCenterZ = -boardIdx * 60.0;
          const boardPrefix = boardIdx === 2 ? 'bb3_' : boardIdx === 1 ? 'bb2_' : 'bb_';
          const rotRad = ((comp.rot3d ?? comp.rotation ?? 0) * Math.PI) / 180;
          const cos = Math.cos(rotRad);
          const sin = Math.sin(rotRad);
          for (let pIdx = 0; pIdx < comp.pins.length; pIdx++) {
            const pinKey = `${comp.id}:${comp.pins[pIdx].id}`;
            const localX = (pIdx - 1) * pitchX;
            const localZ = comp.type === 'POTENTIOMETER' && pIdx === 1 ? pitchX : 0;
            const wx = comp.x3d + (localX * cos + localZ * sin);
            const wzRel = (comp.z3d || 0) + (-localX * sin + localZ * cos) - boardCenterZ;
            const col = Math.max(1, Math.min(63, Math.round((wx - startX) / pitchX) + 1));
            const tie = `${boardPrefix}tie_col_${col}_${wzRel <= 0 ? 'top' : 'bottom'}`;
            if (breadboardTies.has(tie)) {
              union(pinKey, breadboardTies.get(tie)!);
            } else {
              breadboardTies.set(tie, pinKey);
            }
          }
        }
      }
    }

    // Assign canonical net IDs and index connected components per net
    for (const comp of components) {
      for (const pin of comp.pins) {
        const pinKey = `${comp.id}:${pin.id}`;
        const root = find(pinKey);
        this.netMap.set(pinKey, root);
        this.nets.add(root);
        let set = this.netExternalCompIds.get(root);
        if (!set) {
          set = new Set<string>();
          this.netExternalCompIds.set(root, set);
        }
        set.add(comp.id);
      }
    }
    for (const wire of wires) {
      for (const end of [
        { compId: wire.fromCompId, pinId: wire.fromPinId },
        { compId: wire.toCompId, pinId: wire.toPinId },
      ]) {
        const key = resolvePinKey(end.compId, end.pinId);
        const root = find(key);
        this.nets.add(root);
        let set = this.netExternalCompIds.get(root);
        if (!set) {
          set = new Set<string>();
          this.netExternalCompIds.set(root, set);
        }
        set.add(end.compId);
      }
    }

    // Dedicated GND component anchors 0V net
    const gndComp = components.find((c) => c.type === 'GND' || c.type === 'GROUND' || c.type === 'EARTH_PE');
    if (gndComp && gndComp.pins.length > 0) {
      const gndPinKey = `${gndComp.id}:${gndComp.pins[0].id}`;
      this.gndNetId = this.netMap.get(gndPinKey) || 'GND';
    } else {
      // Check explicitly named GND wires (netName: 'GND' / 'VSS' / '0V')
      let foundGnd = false;
      const gndLabeledWire = wires.find((w) => {
        const n = (w.netName || '').trim().toUpperCase();
        return n === 'GND' || n === 'VSS' || n === '0V' || n === 'AGND' || n === 'DGND';
      });
      if (gndLabeledWire && gndLabeledWire.fromCompId) {
        const gNet = this.netMap.get(resolvePinKey(gndLabeledWire.fromCompId, gndLabeledWire.fromPinId));
        if (gNet) {
          this.gndNetId = gNet;
          foundGnd = true;
        }
      }
      // Look for MCU, power supply, or closed Function Generator COM GND / negative pin
      if (!foundGnd) {
        for (const c of components) {
          if (
            c.type.startsWith('ARDUINO_') ||
            c.type.startsWith('ESP32') ||
            c.type.startsWith('STM32') ||
            c.type.startsWith('RASPBERRY_PI')
          ) {
            const gPin =
              this.netMap.get(`${c.id}:GND`) ||
              this.netMap.get(`${c.id}:GND_1`) ||
              this.netMap.get(`${c.id}:GND_2`) ||
              this.netMap.get(`${c.id}:GND_3`);
            if (gPin) {
              this.gndNetId = gPin;
              foundGnd = true;
              break;
            }
          } else if (
            c.type === 'DC_VOLTAGE' ||
            c.type === 'FUNCTION_GENERATOR' ||
            c.type.includes('BATTERY') ||
            c.type.startsWith('POWER_SOURCE') ||
            c.type.startsWith('POWER_SUPPLY') ||
            c.type.startsWith('DCDC_') ||
            c.type.startsWith('BENCH_SUPPLY') ||
            c.type.startsWith('SUPERCAPACITOR_') ||
            c.type.startsWith('SUPERCAP_') ||
            c.type.startsWith('SOLAR_') ||
            c.type.startsWith('FUEL_CELL_') ||
            c.type.startsWith('HARVESTER_') ||
            c.type.startsWith('SIM_') ||
            c.type.startsWith('TEST_EQUIP_') ||
            c.category25Id === 'batteries_power_sources' ||
            (c.templateId && c.templateId.startsWith('batt_'))
          ) {
            const nPin =
              this.netMap.get(`${c.id}:-`) ||
              this.netMap.get(`${c.id}:n`) ||
              this.netMap.get(`${c.id}:2`) ||
              this.netMap.get(`${c.id}:neg`);
            const pPin =
              this.netMap.get(`${c.id}:+`) ||
              this.netMap.get(`${c.id}:p`) ||
              this.netMap.get(`${c.id}:1`) ||
              this.netMap.get(`${c.id}:pos`);
            if (nPin && this.isNetExternallyConnected(c.id, nPin) && (!pPin || this.isNetExternallyConnected(c.id, pPin))) {
              this.gndNetId = nPin;
              foundGnd = true;
              break;
            }
          }
        }
      }
      if (!foundGnd) {
        // Use synthetic isolated reference so open/unconnected circuits never alias a live floating pin as 0V GND
        this.gndNetId = '__OPEN_REF_GND__';
      }
    }
  }

  /**
   * Checks whether a resolved net connects externally beyond `compId`.
   */
  private isNetExternallyConnected(compId: string, netId: string | undefined): boolean {
    if (!netId) return false;
    const set = this.netExternalCompIds.get(netId);
    if (!set) return false;
    if (set.size > 1) return true;
    return !set.has(compId);
  }

  /**
   * Helper: Check whether a component pin is actually connected to an external circuit path
   * (via wires or breadboard tie-points) and not floating / open-circuit.
   */
  public isPinConnected(comp: CircuitComponent, pinId: string, wires: CircuitWire[]): boolean {
    const pTarget = (pinId || '').toLowerCase();
    const matchedPin = comp.pins.find((p) => (p.id || '').toLowerCase() === pTarget || (p.name || '').toLowerCase() === pTarget);
    const resolvedId = matchedPin?.id || pinId;

    const hasWire = wires.some((w) => {
      const fromMatch = w.fromCompId === comp.id && String(w.fromPinId).toLowerCase() === pTarget;
      const toMatch = w.toCompId === comp.id && String(w.toPinId).toLowerCase() === pTarget;
      return fromMatch || toMatch;
    });
    if (hasWire) return true;

    const pinKey = `${comp.id}:${resolvedId}`;
    if (this.wiredPinKeys.has(pinKey)) return true;
    const root = this.netMap.get(pinKey) || this.netMap.get(`${comp.id}:${pinId}`);
    if (!root) return false;

    return this.isNetExternallyConnected(comp.id, root);
  }

  private getRgbComPinId(comp: CircuitComponent): string | null {
    const p = comp.pins.find((pin) => {
      const id = pin.id.toLowerCase();
      const name = pin.name.toLowerCase();
      return (
        id === 'cc' ||
        id === 'com' ||
        id === 'c' ||
        id === '2' ||
        id === 'gnd' ||
        id === 'cathode' ||
        id === 'anode' ||
        id === '-' ||
        id === '+' ||
        name.includes('com') ||
        name.includes('cathode') ||
        name.includes('anode') ||
        name === 'gnd' ||
        name === '-' ||
        name === '+'
      );
    });
    return p ? p.id : (comp.pins[1]?.id || 'cc');
  }

  private getRgbChannelPinId(comp: CircuitComponent, channel: 'r' | 'g' | 'b'): string | null {
    const p = comp.pins.find((pin) => {
      const id = pin.id.toLowerCase();
      const name = pin.name.toLowerCase();
      if (channel === 'r') return id === 'r' || id === '1' || id === 'red' || name === 'r' || name.includes('red');
      if (channel === 'g') return id === 'g' || id === '3' || id === 'green' || name === 'g' || name.includes('green');
      if (channel === 'b') return id === 'b' || id === '4' || id === 'blue' || name === 'b' || name.includes('blue');
      return false;
    });
    if (p) return p.id;
    if (channel === 'r') return comp.pins[0]?.id || 'r';
    if (channel === 'g') return comp.pins[2]?.id || 'g';
    if (channel === 'b') return comp.pins[3]?.id || 'b';
    return null;
  }

  /**
   * Resolves MCU PWM drive parameters and total series resistance (per-channel or shared COM resistor) for RGB channels.
   */
  private resolveRgbPwmChannel(
    chNet: string,
    comNet: string | undefined,
    components: CircuitComponent[],
    mcuPwmNetMap: Map<string, { duty: number; logicV: number }>
  ): { duty: number; logicV: number; seriesOhms: number; comRefNet?: string } | null {
    if (mcuPwmNetMap.size === 0 || !chNet) return null;
    let pwm: { duty: number; logicV: number } | null = null;
    let chSeriesOhms = 0;
    const direct = mcuPwmNetMap.get(chNet);
    if (direct) {
      pwm = direct;
    } else {
      for (const other of components) {
        if (other.type !== 'RESISTOR' && !other.type.startsWith('RESISTOR_') && other.type !== 'FUSIBLE_RESISTOR') continue;
        const n1 = this.netMap.get(`${other.id}:${other.pins[0]?.id || '1'}`);
        const n2 = this.netMap.get(`${other.id}:${other.pins[1]?.id || '2'}`);
        if (!n1 || !n2 || n1 === n2) continue;
        const rVal = Math.max(0.1, computeEffectiveResistorResistance(other));
        if (n1 === chNet && mcuPwmNetMap.has(n2)) {
          pwm = mcuPwmNetMap.get(n2)!;
          chSeriesOhms = rVal;
          break;
        }
        if (n2 === chNet && mcuPwmNetMap.has(n1)) {
          pwm = mcuPwmNetMap.get(n1)!;
          chSeriesOhms = rVal;
          break;
        }
      }
    }
    if (!pwm) return null;

    let comSeriesOhms = 0;
    let comRefNet: string | undefined = undefined;
    if (comNet && chSeriesOhms === 0) {
      for (const other of components) {
        if (other.type !== 'RESISTOR' && !other.type.startsWith('RESISTOR_') && other.type !== 'FUSIBLE_RESISTOR') continue;
        const n1 = this.netMap.get(`${other.id}:${other.pins[0]?.id || '1'}`);
        const n2 = this.netMap.get(`${other.id}:${other.pins[1]?.id || '2'}`);
        if (!n1 || !n2 || n1 === n2) continue;
        if (n1 === comNet || n2 === comNet) {
          comSeriesOhms = Math.max(0.1, computeEffectiveResistorResistance(other));
          comRefNet = n1 === comNet ? n2 : n1;
          break;
        }
      }
    }

    return {
      duty: pwm.duty,
      logicV: pwm.logicV,
      seriesOhms: chSeriesOhms + comSeriesOhms,
      comRefNet,
    };
  }

  /**
   * Solve a single transient simulation timestep using Modified Nodal Analysis (MNA)
   * with exact KCL conductance matrix relaxation.
   */
  public step(
    components: CircuitComponent[],
    wires: CircuitWire[],
    dt: number = 0.0001,
    timeScale: number = 1.0,
    instruments?: VirtualInstrumentState,
    gpioStates?: Record<string | number, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number; servoAngle?: number; servoPulseUs?: number; toneHz?: number }>,
    options?: {
      skipWireCurrents?: boolean;
      skipWaveformObj?: boolean;
      mcuLcdState?: { lines: [string, string]; backlight: boolean };
      mcuOledState?: { frame: number[]; inverted: boolean; revision: number };
    }
  ): SolverStepResult {
    this.currentTime = Math.round((this.currentTime + dt * timeScale) * 1e9) / 1e9;
    this.buildNets(components, wires);

    const nodeVoltages: Record<string, number> = {};
    const fixedNodes = new Set<string>();

    for (const net of this.nets) {
      nodeVoltages[net] = 0;
    }
    nodeVoltages[this.gndNetId] = 0;
    fixedNodes.add(this.gndNetId);

    // 1. Process Independent Fixed DC & AC Voltage Sources & MCU Output Pins
    const dcSources: Array<{ comp: CircuitComponent; pNet: string; nNet: string; vVal: number }> = [];
    const mcuPwmNetMap = new Map<string, { duty: number; logicV: number }>();
    const netGpioStateMap = new Map<
      string,
      { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number; servoAngle?: number; servoPulseUs?: number; toneHz?: number }
    >();

    const findMcuPowerNets = (c: CircuitComponent) => {
      const p5: string[] = [];
      const p3: string[] = [];
      const gnd: string[] = [];
      for (const pin of c.pins) {
        const net = this.netMap.get(`${c.id}:${pin.id}`);
        if (!net) continue;
        const idU = (pin.id || '').toUpperCase();
        const nameU = (pin.name || '').toUpperCase();
        if (
          idU === '5V' || idU === '5V_1' || idU === 'VBUS' || idU === 'VSYS' ||
          idU === 'VCC' || idU === 'VDD' || idU === 'AVCC' ||
          nameU.startsWith('VCC') || nameU.startsWith('VDD') || nameU === 'AVCC'
        ) {
          if (!p5.includes(net)) p5.push(net);
        } else if (idU === '3V3' || idU === '3.3V' || idU === '3V3_OUT' || nameU.startsWith('3V3')) {
          if (!p3.includes(net)) p3.push(net);
        } else if (idU.startsWith('GND') || idU === 'VSS' || nameU.startsWith('GND') || nameU === 'VSS') {
          if (!gnd.includes(net)) gnd.push(net);
        }
      }
      return { p5, p3, gnd };
    };

    const resolveMcuGpioNet = (c: CircuitComponent, pinKey: string): string | undefined => {
      const direct =
        this.netMap.get(`${c.id}:${pinKey}`) ||
        this.netMap.get(`${c.id}:D${pinKey}`) ||
        this.netMap.get(`${c.id}:GPIO${pinKey}`) ||
        this.netMap.get(`${c.id}:A${pinKey}`) ||
        this.netMap.get(`${c.id}:GP${pinKey}`) ||
        this.netMap.get(`${c.id}:pin_${pinKey}`) ||
        this.netMap.get(`${c.id}:pin${pinKey}`);
      if (direct) return direct;
      const pkUpper = pinKey.toUpperCase().replace('_', '.');
      const matched = c.pins.find((p) => {
        const idU = (p.id || '').toUpperCase();
        const nameU = (p.name || '').toUpperCase();
        return idU === pkUpper || nameU === pkUpper || nameU.startsWith(`${pkUpper}/`) || nameU.startsWith(`${pkUpper} `) || nameU.includes(`(${pkUpper})`);
      });
      return matched ? this.netMap.get(`${c.id}:${matched.id}`) : undefined;
    };

    for (const comp of components) {
      if (
        comp.type === 'AC_MAINS_230V' ||
        comp.type.startsWith('AC_MAINS') ||
        comp.type.startsWith('AC_SOURCE') ||
        comp.type.startsWith('THREE_PHASE_SUPPLY') ||
        comp.type.startsWith('3PHASE_SUPPLY')
      ) {
        // 1-Phase (230V RMS 50Hz) and 3-Phase (L1/L2/L3 120-deg shifted) AC Mains Source
        const vRms = Number(comp.parameters?.vRms ?? comp.parameters?.voltage ?? 230.0);
        const freqHz = Number(comp.parameters?.frequencyHz ?? comp.parameters?.frequency ?? 50.0);
        const basePhaseDeg = Number(comp.parameters?.phaseDeg ?? 0);
        const vPeak = vRms * Math.SQRT2;
        const nNet = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:N`) || this.netMap.get(`${comp.id}:pe`) || this.netMap.get(`${comp.id}:PE`);
        const nConnected = this.isNetExternallyConnected(comp.id, nNet);
        const phasePins: Array<{ keys: string[]; offsetDeg: number }> = [
          { keys: ['l', 'L', 'l1', 'L1'], offsetDeg: 0 },
          { keys: ['l2', 'L2'], offsetDeg: -120 },
          { keys: ['l3', 'L3'], offsetDeg: 120 },
        ];
        const anyPhaseConnected = phasePins.some((ph) =>
          ph.keys.some((k) => this.isNetExternallyConnected(comp.id, this.netMap.get(`${comp.id}:${k}`)))
        );
        if (nConnected && anyPhaseConnected) {
          if (nNet && !fixedNodes.has(nNet)) {
            nodeVoltages[nNet] = 0.0;
            fixedNodes.add(nNet);
          }
          for (const ph of phasePins) {
            let phNet: string | undefined;
            for (const k of ph.keys) {
              phNet = this.netMap.get(`${comp.id}:${k}`);
              if (phNet) break;
            }
            if (phNet && this.isNetExternallyConnected(comp.id, phNet)) {
              const rad = ((basePhaseDeg + ph.offsetDeg) * Math.PI) / 180;
              const instV = vPeak * Math.sin(2 * Math.PI * freqHz * this.currentTime + rad);
              if (!fixedNodes.has(phNet)) {
                nodeVoltages[phNet] = (nNet ? (nodeVoltages[nNet] || 0) : 0) + instV;
                fixedNodes.add(phNet);
              }
            }
          }
        }
      } else if (
        comp.type === 'DC_VOLTAGE' ||
        comp.type === 'DC_SUPPLY_12V' ||
        comp.type === 'SIM_VOLTAGE_SOURCE' ||
        comp.type === 'TEST_EQUIP_SOURCE' ||
        comp.type.includes('BATTERY') ||
        comp.type.startsWith('DC_SUPPLY') ||
        comp.type.startsWith('POWER_SOURCE') ||
        (comp.type.startsWith('POWER_SUPPLY') && comp.type !== 'POWER_SUPPLY_24V') ||
        comp.type.startsWith('DCDC_') ||
        comp.type.startsWith('BENCH_SUPPLY') ||
        comp.type.startsWith('SUPERCAPACITOR_') ||
        comp.category25Id === 'batteries_power_sources' ||
        (comp.templateId && comp.templateId.startsWith('batt_'))
      ) {
        const pNet =
          this.netMap.get(`${comp.id}:+`) ||
          this.netMap.get(`${comp.id}:p`) ||
          this.netMap.get(`${comp.id}:1`) ||
          this.netMap.get(`${comp.id}:pos`) ||
          this.netMap.get(`${comp.id}:v_pos`);
        const nNet =
          this.netMap.get(`${comp.id}:-`) ||
          this.netMap.get(`${comp.id}:n`) ||
          this.netMap.get(`${comp.id}:2`) ||
          this.netMap.get(`${comp.id}:neg`) ||
          this.netMap.get(`${comp.id}:v_neg`);
        const { vVal, useThevenin } = resolveDcPowerSourceParams(comp);

        if (pNet && nNet && this.isNetExternallyConnected(comp.id, pNet) && this.isNetExternallyConnected(comp.id, nNet)) {
          if (pNet === nNet) {
            const shortFault = `FAULT: Direct short circuit detected across ${comp.label || 'Power Source'}! Terminals are connected together.`;
            if (!this.recordedFaults.some((f) => f.compId === comp.id && f.type === 'SHORT_CIRCUIT')) {
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Power Source',
                type: 'SHORT_CIRCUIT',
                message: shortFault,
                timestamp: Date.now(),
              });
            }
          } else if (!useThevenin) {
            dcSources.push({ comp, pNet, nNet, vVal });
          }
        }
      } else if (
        comp.type === 'VCC' ||
        comp.type === 'VDD' ||
        comp.type === 'POWER_PORT' ||
        comp.type.startsWith('VCC_') ||
        comp.type === 'POWER_RAIL'
      ) {
        const pNet = comp.pins.length > 0 ? this.netMap.get(`${comp.id}:${comp.pins[0].id}`) : undefined;
        const parsedRail =
          comp.parameters?.voltage !== undefined
            ? Number(comp.parameters.voltage)
            : parseFloat(String(comp.value ?? comp.label ?? ''));
        const railV = Number.isFinite(parsedRail) ? parsedRail : 5.0;
        if (
          pNet &&
          this.gndNetId !== '__OPEN_REF_GND__' &&
          pNet !== this.gndNetId &&
          this.isNetExternallyConnected(comp.id, pNet) &&
          !fixedNodes.has(pNet)
        ) {
          dcSources.push({ comp, pNet, nNet: this.gndNetId, vVal: railV });
        }
      } else if (comp.type === 'FUNCTION_GENERATOR') {
        const pNet = this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`);
        const nNet = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`);
        const amp = Number(comp.parameters?.amplitude ?? 5.0);
        const freq = Number(comp.parameters?.frequency ?? 1000);
        const offset = Number(comp.parameters?.offset ?? 0);
        const wave = String(comp.parameters?.waveform ?? 'sine');
        const duty = comp.parameters?.dutyCycle !== undefined ? Number(comp.parameters.dutyCycle) : undefined;
        const phaseDeg = comp.parameters?.phaseDeg !== undefined ? Number(comp.parameters.phaseDeg) : undefined;

        const instantV = this.evaluateWaveform(wave, freq, amp, offset, duty, phaseDeg, this.currentTime);

        if (pNet && nNet && pNet !== nNet && this.isNetExternallyConnected(comp.id, pNet) && this.isNetExternallyConnected(comp.id, nNet)) {
          if (nNet === this.gndNetId || fixedNodes.has(nNet)) {
            if (!fixedNodes.has(pNet)) {
              nodeVoltages[pNet] = (nodeVoltages[nNet] || 0) + instantV;
              fixedNodes.add(pNet);
            }
          } else if (pNet === this.gndNetId || fixedNodes.has(pNet)) {
            if (!fixedNodes.has(nNet)) {
              nodeVoltages[nNet] = (nodeVoltages[pNet] || 0) - instantV;
              fixedNodes.add(nNet);
            }
          } else {
            dcSources.push({ comp, pNet, nNet, vVal: instantV });
          }
        }
      } else if (
        !isTaxonomyProgrammableCore(comp) && (
        comp.type.startsWith('ARDUINO_') ||
        comp.type.startsWith('ESP32') ||
        comp.type.startsWith('STM32') ||
        comp.type.startsWith('RASPBERRY_PI_PICO') ||
        comp.type === 'MCU_ARDUINO_UNO' ||
        comp.type.includes('MCU')
        )
      ) {
        // Board Power Supply (supports USB 5.0V and DC Barrel Jack 9.0V/12.0V)
        const isDcPowered = comp.parameters?.dcJackPlugged === true;
        const isUsbPowered = !isDcPowered && comp.parameters?.usbPlugged !== false;
        const isPowered = isUsbPowered || isDcPowered;

        // Support all power rails across Arduino Uno/Nano/Mega, ESP32, Raspberry Pi Pico, AT89S52 (Pin 40 VCC / Pin 20 GND), ATmega328P
        const mcuPwr = findMcuPowerNets(comp);
        const pwr5VPins = mcuPwr.p5;
        const pwr3V3Pins = mcuPwr.p3;
        const vinPin = this.netMap.get(`${comp.id}:VIN`);
        const gndPins = mcuPwr.gnd;

        if (isPowered) {
          // Anchor 0V GND nodes
          for (const gNet of gndPins) {
            if (!fixedNodes.has(gNet)) {
              nodeVoltages[gNet] = 0.0;
              fixedNodes.add(gNet);
            }
          }

          // Anchor Regulated 5.0V / 3.3V nodes
          for (const p5 of pwr5VPins) {
            if (!fixedNodes.has(p5)) {
              nodeVoltages[p5] = 5.0;
              fixedNodes.add(p5);
            }
          }
          for (const p3 of pwr3V3Pins) {
            if (!fixedNodes.has(p3)) {
              nodeVoltages[p3] = 3.3;
              fixedNodes.add(p3);
            }
          }
          if (isDcPowered && vinPin && !fixedNodes.has(vinPin)) {
            nodeVoltages[vinPin] = Number(comp.parameters?.dcVoltage ?? 9.0);
            fixedNodes.add(vinPin);
          }

          // Bidirectional Microcontroller Firmware GPIO Pin Driving (supports Uno/Mega/ESP32/Pico + AT89S52 8051 P0..P3)
          if (gpioStates) {
            const logicV =
              comp.type.includes('ESP32') || comp.type.includes('PICO') || comp.type.includes('STM32') || comp.type.includes('ESP8266') || comp.type.includes('NODEMCU')
                ? 3.3
                : 5.0;
            for (const [pinKey, st] of Object.entries(gpioStates)) {
              if (st.mode === 'OUTPUT') {
                const targetNet = resolveMcuGpioNet(comp, pinKey);
                if (targetNet) {
                  netGpioStateMap.set(targetNet, st);
                  if (!fixedNodes.has(targetNet)) {
                    const outVolt =
                      st.analogVal > 0
                        ? (st.analogVal / 255) * logicV
                        : st.value === 1
                        ? logicV
                        : 0.0;
                    nodeVoltages[targetNet] = outVolt;
                    fixedNodes.add(targetNet);
                    if (st.analogVal > 0 && st.analogVal < 255 && st.servoAngle === undefined) {
                      mcuPwmNetMap.set(targetNet, { duty: st.analogVal / 255, logicV });
                    }
                  }
                }
              }
            }
          }
        } else {
          // Unpowered MCU: USB unplugged and no external power -> strictly clamp 5V, 3.3V, VIN, and all GPIOs to 0.0V (zero ghost voltage)
          for (const p5 of pwr5VPins) {
            if (!fixedNodes.has(p5)) {
              nodeVoltages[p5] = 0.0;
              fixedNodes.add(p5);
            }
          }
          for (const p3 of pwr3V3Pins) {
            if (!fixedNodes.has(p3)) {
              nodeVoltages[p3] = 0.0;
              fixedNodes.add(p3);
            }
          }
          if (vinPin && !fixedNodes.has(vinPin)) {
            nodeVoltages[vinPin] = 0.0;
            fixedNodes.add(vinPin);
          }
          for (const gNet of gndPins) {
            if (!fixedNodes.has(gNet)) {
              nodeVoltages[gNet] = 0.0;
              fixedNodes.add(gNet);
            }
          }
          if (gpioStates) {
            for (const pinKey of Object.keys(gpioStates)) {
              const targetNet = resolveMcuGpioNet(comp, pinKey);
              if (targetNet && !fixedNodes.has(targetNet)) {
                nodeVoltages[targetNet] = 0.0;
                fixedNodes.add(targetNet);
              }
            }
          }
        }
      }
    }

    // Anchor grounded DC sources and propagate across series batteries connected to already-fixed nodes
    let newlyFixed = true;
    let fixPasses = 0;
    while (newlyFixed && fixPasses < 10) {
      newlyFixed = false;
      fixPasses++;
      for (const src of dcSources) {
        const { pNet, nNet, vVal } = src;
        if (nNet === this.gndNetId || fixedNodes.has(nNet)) {
          if (!fixedNodes.has(pNet)) {
            nodeVoltages[pNet] = (nodeVoltages[nNet] || 0) + vVal;
            fixedNodes.add(pNet);
            newlyFixed = true;
          }
        } else if (pNet === this.gndNetId || fixedNodes.has(pNet)) {
          if (!fixedNodes.has(nNet)) {
            nodeVoltages[nNet] = (nodeVoltages[pNet] || 0) - vVal;
            fixedNodes.add(nNet);
            newlyFixed = true;
          }
        }
      }
    }

    // Initialize dynamic capacitor node voltages from previous time step (ONLY when both terminals connected)
    for (const comp of components) {
      if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
        const pin1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`) || this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:pos`);
        const pin2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`) || this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:neg`);
        const prevVc = this.capacitorVoltages.get(comp.id) ?? 0;
        if (
          pin1 &&
          pin2 &&
          pin1 !== pin2 &&
          this.isNetExternallyConnected(comp.id, pin1) &&
          this.isNetExternallyConnected(comp.id, pin2) &&
          !fixedNodes.has(pin1)
        ) {
          nodeVoltages[pin1] = (nodeVoltages[pin2] || 0) + prevVc;
        }
      }
    }

    // Pre-compute Bench AWG CH1 & CH2 voltages ONCE per step before the KCL relaxation loop
    let instantGenV = 0;
    let hasGen1 = false;
    let instantGenV2 = 0;
    let hasGen2 = false;

    const awgTheveninSources: Array<{ net: string; voltage: number; g: number }> = [];

    if (instruments?.functionGenerator?.enabled) {
      const fg = instruments.functionGenerator;
      instantGenV = this.evaluateWaveform(
        fg.waveform,
        fg.frequencyHz,
        fg.amplitudeV,
        fg.offsetV,
        fg.dutyCycle,
        fg.phaseDeg,
        this.currentTime
      );
      hasGen1 = true;

      const resolvedNet = fg.outputNet
        ? (this.netMap.get(fg.outputNet) || (this.nets.has(fg.outputNet) ? fg.outputNet : undefined))
        : undefined;

      if (resolvedNet && resolvedNet !== this.gndNetId) {
        if (fg.outputImpedance === '50') {
          awgTheveninSources.push({ net: resolvedNet, voltage: instantGenV, g: 1 / 50 });
        } else {
          // 'High-Z' or default ideal voltage drive
          if (!fixedNodes.has(resolvedNet)) {
            nodeVoltages[resolvedNet] = instantGenV;
            fixedNodes.add(resolvedNet);
          } else {
            // If already fixed by another power source, stamp with g = 0.02 instead of colliding
            awgTheveninSources.push({ net: resolvedNet, voltage: instantGenV, g: 0.02 });
          }
        }
      }
    }

    if (instruments?.functionGenerator?.channel2?.enabled) {
      const fg = instruments.functionGenerator;
      const fg2 = fg.channel2!;
      instantGenV2 = this.evaluateWaveform(
        fg2.waveform,
        fg2.frequencyHz,
        fg2.amplitudeV,
        fg2.offsetV,
        fg2.dutyCycle,
        undefined,
        this.currentTime
      );
      hasGen2 = true;

      const resolvedNet2 = fg2.outputNet
        ? (this.netMap.get(fg2.outputNet) || (this.nets.has(fg2.outputNet) ? fg2.outputNet : undefined))
        : undefined;

      if (resolvedNet2 && resolvedNet2 !== this.gndNetId) {
        const imp2 = (fg2 as { outputImpedance?: string })?.outputImpedance || fg.outputImpedance;
        if (imp2 === '50') {
          awgTheveninSources.push({ net: resolvedNet2, voltage: instantGenV2, g: 1 / 50 });
        } else {
          if (!fixedNodes.has(resolvedNet2)) {
            nodeVoltages[resolvedNet2] = instantGenV2;
            fixedNodes.add(resolvedNet2);
          } else {
            awgTheveninSources.push({ net: resolvedNet2, voltage: instantGenV2, g: 0.02 });
          }
        }
      }
    }

    // 2. Iterative Modified Nodal Analysis (MNA) with Exact Linear Matrix Solve + Nonlinear Refinement
    const iterations = 120;
    const unknownNetCountGuess = Math.max(0, this.nets.size - fixedNodes.size);
    const useExactMna = unknownNetCountGuess <= 64;
    for (let iter = 0; iter < iterations; iter++) {
      let stateChanged = false;
      const prevNodeSnapshot: Record<string, number> = {};
      for (const net of this.nets) {
        prevNodeSnapshot[net] = nodeVoltages[net] || 0;
      }
      const sumGV: Record<string, number> = {};
      const sumG: Record<string, number> = {};
      const branchStamps: Array<{ a: string; b: string; g: number; iBtoA: number }> = [];
      const stampBranch = (a: string | undefined, b: string | undefined, g: number, iBtoA: number = 0) => {
        if (!a || !b || a === b) return;
        branchStamps.push({ a, b, g, iBtoA });
      };

      for (const net of this.nets) {
        sumGV[net] = 0;
        sumG[net] = 0;
      }

      // Stamp active AWG Thevenin sources inside EVERY iteration
      for (const src of awgTheveninSources) {
        sumGV[src.net] += src.g * src.voltage;
        sumG[src.net] += src.g;
      }

      for (const comp of components) {
        if (
          comp.type === 'AC_MAINS_230V' ||
          comp.type.startsWith('AC_MAINS') ||
          comp.type.startsWith('AC_SOURCE') ||
          comp.type.startsWith('THREE_PHASE_SUPPLY') ||
          comp.type.startsWith('3PHASE_SUPPLY')
        ) {
          const vRms = Number(comp.parameters?.vRms ?? comp.parameters?.voltage ?? 230.0);
          const freqHz = Number(comp.parameters?.frequencyHz ?? comp.parameters?.frequency ?? 50.0);
          const basePhaseDeg = Number(comp.parameters?.phaseDeg ?? 0);
          const vPeak = vRms * Math.SQRT2;
          const nNet = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:N`) || this.netMap.get(`${comp.id}:pe`) || this.netMap.get(`${comp.id}:PE`);
          const gSrc = 50.0;
          for (const ph of [
            { keys: ['l', 'L', 'l1', 'L1'], offsetDeg: 0 },
            { keys: ['l2', 'L2'], offsetDeg: -120 },
            { keys: ['l3', 'L3'], offsetDeg: 120 },
          ]) {
            let phNet: string | undefined;
            for (const k of ph.keys) {
              phNet = this.netMap.get(`${comp.id}:${k}`);
              if (phNet) break;
            }
            if (phNet && nNet && phNet !== nNet && this.isNetExternallyConnected(comp.id, nNet) && this.isNetExternallyConnected(comp.id, phNet) && (!fixedNodes.has(phNet) || !fixedNodes.has(nNet))) {
              const rad = ((basePhaseDeg + ph.offsetDeg) * Math.PI) / 180;
              const instV = vPeak * Math.sin(2 * Math.PI * freqHz * this.currentTime + rad);
              stampBranch(phNet, nNet, gSrc, gSrc * instV);
            }
          }
        } else if (
          comp.type === 'DC_VOLTAGE' ||
          comp.type === 'DC_SUPPLY_12V' ||
          comp.type === 'SIM_VOLTAGE_SOURCE' ||
          comp.type === 'TEST_EQUIP_SOURCE' ||
          comp.type.includes('BATTERY') ||
          comp.type.startsWith('DC_SUPPLY') ||
          comp.type.startsWith('POWER_SOURCE') ||
          (comp.type.startsWith('POWER_SUPPLY') && comp.type !== 'POWER_SUPPLY_24V') ||
          comp.type.startsWith('DCDC_') ||
          comp.type.startsWith('BENCH_SUPPLY') ||
          comp.type.startsWith('SUPERCAPACITOR_') ||
          comp.category25Id === 'batteries_power_sources' ||
          (comp.templateId && comp.templateId.startsWith('batt_'))
        ) {
          const pNet =
            this.netMap.get(`${comp.id}:+`) ||
            this.netMap.get(`${comp.id}:p`) ||
            this.netMap.get(`${comp.id}:1`) ||
            this.netMap.get(`${comp.id}:pos`) ||
            this.netMap.get(`${comp.id}:v_pos`);
          const nNet =
            this.netMap.get(`${comp.id}:-`) ||
            this.netMap.get(`${comp.id}:n`) ||
            this.netMap.get(`${comp.id}:2`) ||
            this.netMap.get(`${comp.id}:neg`) ||
            this.netMap.get(`${comp.id}:v_neg`);
          if (pNet && nNet && pNet !== nNet && this.isNetExternallyConnected(comp.id, pNet) && this.isNetExternallyConnected(comp.id, nNet)) {
            const pFixed = fixedNodes.has(pNet);
            const nFixed = fixedNodes.has(nNet);
            const { vVal, rInt, useThevenin } = resolveDcPowerSourceParams(comp);
            if (!pFixed || !nFixed) {
              const gSrc = 1.0 / Math.max(0.02, useThevenin ? rInt : 0.1);
              stampBranch(pNet, nNet, gSrc, gSrc * vVal);
            }
          }
        } else if (
          comp.type === 'VCC' ||
          comp.type === 'VDD' ||
          comp.type === 'POWER_PORT' ||
          comp.type.startsWith('VCC_') ||
          comp.type === 'POWER_RAIL'
        ) {
          const pNet = comp.pins.length > 0 ? this.netMap.get(`${comp.id}:${comp.pins[0].id}`) : undefined;
          if (
            pNet &&
            this.gndNetId !== '__OPEN_REF_GND__' &&
            pNet !== this.gndNetId &&
            this.isNetExternallyConnected(comp.id, pNet) &&
            !fixedNodes.has(pNet)
          ) {
            const parsedRail =
              comp.parameters?.voltage !== undefined
                ? Number(comp.parameters.voltage)
                : parseFloat(String(comp.value ?? comp.label ?? ''));
            const railV = Number.isFinite(parsedRail) ? parsedRail : 5.0;
            const gSrc = 10.0;
            sumGV[pNet] += gSrc * railV;
            sumG[pNet] += gSrc;
          }
        } else if (comp.type === 'FUNCTION_GENERATOR') {
          const pNet = this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`);
          const nNet = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`);
          if (pNet && nNet && pNet !== nNet && this.isNetExternallyConnected(comp.id, pNet) && this.isNetExternallyConnected(comp.id, nNet)) {
            const pFixed = fixedNodes.has(pNet);
            const nFixed = fixedNodes.has(nNet);
            if (!pFixed || !nFixed) {
              const amp = Number(comp.parameters?.amplitude ?? 5.0);
              const freq = Number(comp.parameters?.frequency ?? 1000);
              const offset = Number(comp.parameters?.offset ?? 0);
              const wave = String(comp.parameters?.waveform ?? 'sine');
              const duty = comp.parameters?.dutyCycle !== undefined ? Number(comp.parameters.dutyCycle) : undefined;
              const phaseDeg = comp.parameters?.phaseDeg !== undefined ? Number(comp.parameters.phaseDeg) : undefined;
              const instantV = this.evaluateWaveform(wave, freq, amp, offset, duty, phaseDeg, this.currentTime);

              const gSrc = 10.0;
              stampBranch(pNet, nNet, gSrc, gSrc * instantV);
            }
          }
        } else if (comp.type === 'RESISTOR' || comp.type === 'SENSOR_LDR') {
          const pin1 =
            this.netMap.get(`${comp.id}:1`) ||
            this.netMap.get(`${comp.id}:a`) ||
            this.netMap.get(`${comp.id}:p`) ||
            (comp.pins?.[0]?.id ? this.netMap.get(`${comp.id}:${comp.pins[0].id}`) : undefined);
          const pin2 =
            this.netMap.get(`${comp.id}:2`) ||
            this.netMap.get(`${comp.id}:b`) ||
            this.netMap.get(`${comp.id}:k`) ||
            this.netMap.get(`${comp.id}:n`) ||
            (comp.pins?.[1]?.id ? this.netMap.get(`${comp.id}:${comp.pins[1].id}`) : undefined);
          if (
            pin1 &&
            pin2 &&
            pin1 !== pin2 &&
            this.isNetExternallyConnected(comp.id, pin1) &&
            this.isNetExternallyConnected(comp.id, pin2)
          ) {
            if (this.burnedComponents.has(comp.id)) {
              // Burned out open circuit: minimal leakage
              const g = 1e-12;
              sumG[pin1] += g;
              sumG[pin2] += g;
            } else if (comp.type === 'SENSOR_LDR') {
              const rLdr = Math.max(Number(comp.parameters?.resistance ?? comp.parameters?.lightResistance ?? 5000), 10);
              stampBranch(pin1, pin2, 1.0 / rLdr);
            } else {
              const v1 = nodeVoltages[pin1] || 0;
              const v2 = nodeVoltages[pin2] || 0;
              const vDiff = Math.abs(v1 - v2);
              const r = computeEffectiveResistorResistance(comp, vDiff);
              const g = 1.0 / r;
              stampBranch(pin1, pin2, g);
            }
          }
        } else if (isTaxonomyProtectionDevice(comp)) {
          const pin1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:a`) || this.netMap.get(`${comp.id}:in`);
          const pin2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:k`) || this.netMap.get(`${comp.id}:out`);
          if (pin1 && pin2 && pin1 !== pin2) {
            if (this.burnedComponents.has(comp.id)) {
              const g = 1e-12;
              sumG[pin1] += g;
              sumG[pin2] += g;
            } else {
              const v1 = nodeVoltages[pin1] || 0;
              const v2 = nodeVoltages[pin2] || 0;
              const vDiff = Math.abs(v1 - v2);

              let r = 0.05;
              const isThermalTripped =
                comp.type === 'THERMAL_FUSE' &&
                comp.parameters?.tempC !== undefined &&
                parseNumericParam(comp.parameters.tempC, 25) >= parseNumericParam(comp.parameters?.cutoffTempC, 133);
              const isOpen = comp.parameters?.tripped === true || comp.parameters?.blown === true || comp.parameters?.closed === false || isThermalTripped;
              if (
                comp.type.startsWith('TVS') ||
                comp.type.startsWith('MOV') ||
                comp.type.startsWith('GDT') ||
                comp.type.startsWith('ESD') ||
                comp.type.startsWith('SPD') ||
                comp.type.startsWith('CROWBAR')
              ) {
                const clampV = Number(comp.parameters?.clampingVoltageV ?? comp.parameters?.breakdownVoltageV ?? 30.0);
                r = vDiff > clampV ? 0.5 : 1e7;
              } else if (isOpen) {
                r = comp.type.startsWith('PPTC') ? 10000 : 1e9;
              } else if (comp.type.startsWith('PPTC')) {
                r = 0.1;
              } else if (comp.type.startsWith('INRUSH')) {
                r = Number(comp.parameters?.resistance25C ?? 10.0);
              }

              const g = 1.0 / Math.max(r, 0.001);
              stampBranch(pin1, pin2, g);
            }
          }
        } else if (comp.type === 'SWITCH_CHANGEOVER' || comp.type.startsWith('CHANGEOVER')) {
          const sourceSel = String(comp.parameters?.source ?? '1').toUpperCase();
          const closed = sourceSel !== '0' && sourceSel !== 'OFF' && comp.parameters?.closed !== false;
          const gSw = closed ? 100.0 : 1e-9;
          const pairs: Array<[string, string]> =
            sourceSel === '2'
              ? [
                  ['s2_l1', 'load_l1'],
                  ['s2_l2', 'load_l2'],
                  ['s2_l3', 'load_l3'],
                ]
              : [
                  ['s1_l1', 'load_l1'],
                  ['s1_l2', 'load_l2'],
                  ['s1_l3', 'load_l3'],
                  ['1', '2'],
                  ['3', '4'],
                  ['5', '6'],
                ];
          for (const [pA, pB] of pairs) {
            const pinA = this.netMap.get(`${comp.id}:${pA}`);
            const pinB = this.netMap.get(`${comp.id}:${pB}`);
            if (pinA && pinB && pinA !== pinB) {
              stampBranch(pinA, pinB, gSw);
            }
          }
        } else if (
          !['RELAY_DYNAMIC', 'VFD_MOTOR_DRIVE', 'SOFT_STARTER_DRIVE', 'POWER_SUPPLY_REG'].includes(resolveSolverFamily(comp) || '') && (
          comp.category25Id === 'switchgear_controlgear' ||
          comp.type.startsWith('CONTACTOR') ||
          comp.type.startsWith('STARTER') ||
          comp.type.startsWith('SOFTSTARTER') ||
          (comp.type.startsWith('VFD') && comp.type !== 'VFD_DRIVE') ||
          comp.type.startsWith('ISOLATOR') ||
          comp.type.startsWith('CHANGEOVER') ||
          comp.type.startsWith('ATS') ||
          comp.type.startsWith('STS') ||
          comp.type.startsWith('CAM_SWITCH') ||
          comp.type.startsWith('SAFETY_') ||
          comp.type.startsWith('SWITCHGEAR_') ||
          (comp.templateId && comp.templateId.startsWith('swg_'))
          )
        ) {
          const coilA1 = this.netMap.get(`${comp.id}:a1`);
          const coilA2 = this.netMap.get(`${comp.id}:a2`);
          const vA1 = coilA1 ? nodeVoltages[coilA1] || 0 : 0;
          const vA2 = coilA2 ? nodeVoltages[coilA2] || 0 : 0;
          const hasCoilPins = comp.pins?.some((p) => p.id.toLowerCase() === 'a1' || p.id.toLowerCase() === 'a2');
          const coilEnergized =
            Math.abs(vA1 - vA2) > 12.0 ||
            comp.parameters?.energized === true ||
            (hasCoilPins ? comp.parameters?.closed === true : comp.parameters?.closed !== false);

          const contactPairs = [
            ['1', '2'],
            ['3', '4'],
            ['5', '6'],
            ['13', '14'],
          ];

          const gContact = coilEnergized ? 100.0 : 1e-9;
          for (const [pA, pB] of contactPairs) {
            const pinA = this.netMap.get(`${comp.id}:${pA}`);
            const pinB = this.netMap.get(`${comp.id}:${pB}`);
            if (pinA && pinB && pinA !== pinB) {
              stampBranch(pinA, pinB, gContact);
            }
          }
          if (coilA1 && coilA2 && coilA1 !== coilA2) {
            const gCoil = 1.0 / 250.0;
            stampBranch(coilA1, coilA2, gCoil);
          }
        } else if (resolveSolverFamily(comp) === 'POTENTIOMETER') {
          // Robust 3-terminal Potentiometer resolution: Terminal A (0%), Wiper, and Terminal B (100%)
          const { pinA, pinWiper, pinB } = getPotentiometerPins(comp, this.netMap);
          const rTotal = Math.max(Number(comp.parameters?.resistance ?? 10000), 1.0);
          const alpha = resolvePotentiometerWiperAlpha(comp);
          // Standard convention: alpha = 0.0 is Terminal A (Pin 1), alpha = 1.0 is Terminal B (Pin 3)
          const r1 = Math.max(rTotal * alpha, 0.01);         // Resistance between Terminal A and Wiper
          const r2 = Math.max(rTotal * (1.0 - alpha), 0.01); // Resistance between Wiper and Terminal B

          if (pinA && pinWiper && pinA !== pinWiper) {
            const g1 = 1.0 / r1;
            stampBranch(pinA, pinWiper, g1);
          }
          if (pinB && pinWiper && pinB !== pinWiper) {
            const g2 = 1.0 / r2;
            stampBranch(pinB, pinWiper, g2);
          }
          if (pinA && pinB && pinA !== pinB && (!pinWiper || (pinWiper !== pinA && pinWiper !== pinB))) {
            const gTotal = 1.0 / (r1 + r2);
            stampBranch(pinA, pinB, gTotal);
          }
        } else if (comp.type === 'INDUCTOR') {
          const pin1 = this.netMap.get(`${comp.id}:1`);
          const pin2 = this.netMap.get(`${comp.id}:2`);
          if (
            pin1 &&
            pin2 &&
            pin1 !== pin2 &&
            this.isNetExternallyConnected(comp.id, pin1) &&
            this.isNetExternallyConnected(comp.id, pin2)
          ) {
            const lVal = Math.max(Number(comp.parameters?.inductance ?? 0.01), 0.000001); // 10mH default
            const gEq = dt / lVal;
            const prevIl = this.inductorCurrents.get(comp.id) ?? 0;

            stampBranch(pin1, pin2, gEq, -prevIl);
          }
        } else if (resolveSolverFamily(comp) === 'TRANSFORMER') {
          // Primary winding: pin1 and pin2
          const p1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:p1`) || this.netMap.get(`${comp.id}:pri1`);
          const p2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:p2`) || this.netMap.get(`${comp.id}:pri2`);
          const rp = Math.max(Number(comp.parameters?.primaryR ?? 2.5), 0.1);
          const gp = 1.0 / rp;
          if (p1 && p2 && p1 !== p2) {
            stampBranch(p1, p2, gp);
          }
          // Secondary winding: pin3 and pin4
          const s1 = this.netMap.get(`${comp.id}:3`) || this.netMap.get(`${comp.id}:s1`) || this.netMap.get(`${comp.id}:sec1`);
          const s2 = this.netMap.get(`${comp.id}:4`) || this.netMap.get(`${comp.id}:s2`) || this.netMap.get(`${comp.id}:sec2`);
          const rs = Math.max(Number(comp.parameters?.secondaryR ?? 0.5), 0.05);
          const gs = 1.0 / rs;
          const priV = (p1 && p2) ? (nodeVoltages[p1] || 0) - (nodeVoltages[p2] || 0) : 0;
          const ratio = resolveTransformerTurnsRatio(comp);
          const targetSecV = priV / ratio;
          if (s1 && s2 && s1 !== s2) {
            stampBranch(s1, s2, gs, gs * targetSecV);
          }
        } else if (comp.type === 'SWITCH_SPST') {
          const pin1 = this.netMap.get(`${comp.id}:1`);
          const pin2 = this.netMap.get(`${comp.id}:2`);
          const isClosed = comp.parameters?.closed !== false;
          if (pin1 && pin2 && pin1 !== pin2 && isClosed) {
            stampBranch(pin1, pin2, 100.0);
          }
        } else if (resolveSolverFamily(comp) === 'KEYPAD_4X4') {
          const pairs = resolveKeypadActivePairs(comp, this.netMap);
          for (const [rNet, cNet] of pairs) {
            if (rNet !== cNet) {
              stampBranch(rNet, cNet, 20.0);
            }
          }
        } else if (resolveSolverFamily(comp) === 'SWITCH_MULTI') {
          const { activePairs } = resolveSwitchThrowPairs(comp, this.netMap);
          for (const [pA, pB] of activePairs) {
            if (pA !== pB) {
              stampBranch(pA, pB, 100.0);
            }
          }
        } else if (
          comp.type === 'PUSHBUTTON_NO' ||
          comp.type === 'PUSHBUTTON_NC' ||
          comp.type === 'EMERGENCY_STOP' ||
          comp.type === 'SWITCH_DPST' ||
          comp.type === 'SWITCH_LIMIT' ||
          comp.type === 'SWITCH_ISOLATOR' ||
          comp.type === 'SWITCH_KEY' ||
          comp.type === 'SWITCH_MICRO' ||
          comp.type === 'SWITCH_FOOT'
        ) {
          let isClosed = false;
          if (comp.type === 'PUSHBUTTON_NO') {
            isClosed = comp.parameters?.closed === true;
          } else if (comp.type === 'PUSHBUTTON_NC' || comp.type === 'EMERGENCY_STOP') {
            isClosed = comp.parameters?.closed !== false && !comp.parameters?.latched;
          } else if (comp.type === 'SWITCH_ISOLATOR') {
            isClosed = comp.parameters?.closed !== false;
          } else {
            isClosed = comp.parameters?.closed === true;
          }

          if (isClosed) {
            const g = 100.0;
            const switchPairs = [
              ['1', '2'],
              ['3', '4'],
              ['5', '6'],
              ['13', '14'],
              ['com1', 'no1'],
              ['com2', 'no2'],
              ['com', 'no'],
            ];
            for (const [pA, pB] of switchPairs) {
              const pinA = this.netMap.get(`${comp.id}:${pA}`);
              const pinB = this.netMap.get(`${comp.id}:${pB}`);
              if (pinA && pinB && pinA !== pinB) {
                stampBranch(pinA, pinB, g);
              }
            }
          }
        } else if (resolveSolverFamily(comp) === 'RELAY_DYNAMIC') {
          const topo = resolveDynamicRelayTopology(comp, this.netMap);
          const isTripped = comp.parameters?.tripped === true;
          let vCoilEnergized = false;

          if (topo.coilA && topo.coilB && topo.coilA !== topo.coilB) {
            const v1 = nodeVoltages[topo.coilA] || 0;
            const v2 = nodeVoltages[topo.coilB] || 0;
            const vCoil = topo.isSsr ? Math.max(0, v1 - v2) : Math.abs(v1 - v2);
            stampBranch(topo.coilA, topo.coilB, 1.0 / topo.rCoil);
            if (vCoil >= topo.pickupV) {
              vCoilEnergized = true;
            }
          }

          const isEnergized = topo.isOverload
            ? isTripped || comp.parameters?.energized === true || vCoilEnergized
            : !isTripped && (
                comp.parameters?.energized === true ||
                vCoilEnergized ||
                ((!topo.coilA || (topo.isManualSwitchgear && !this.isNetExternallyConnected(comp.id, topo.coilA))) && comp.parameters?.closed !== false && (topo.isManualSwitchgear || comp.parameters?.closed === true))
              );

          const closedConductance = 100.0;
          for (const [pinA, pinB] of topo.noPairs) {
            if (pinA !== pinB && isEnergized) {
              stampBranch(pinA, pinB, closedConductance);
            }
          }
          for (const [pinA, pinB] of topo.ncPairs) {
            if (pinA !== pinB && !isEnergized) {
              stampBranch(pinA, pinB, closedConductance);
            }
          }
        } else if (
          comp.type.startsWith('PROTECTION_')
        ) {
          const isTripped = comp.parameters?.tripped === true;
          const isClosed = !isTripped && comp.parameters?.closed !== false;
          if (isClosed) {
            const g = 100.0;
            const breakerPairs = [
              ['1', '2'],
              ['3', '4'],
              ['5', '6'],
              ['n_in', 'n_out'],
              ['pe1', 'pe2'],
              ['n1', 'n2'],
            ];
            for (const [pA, pB] of breakerPairs) {
              const pinA = this.netMap.get(`${comp.id}:${pA}`);
              const pinB = this.netMap.get(`${comp.id}:${pB}`);
              if (pinA && pinB && pinA !== pinB) {
                stampBranch(pinA, pinB, g);
              }
            }
          }
        } else if (resolveSolverFamily(comp) === 'POWER_SUPPLY_REG') {
          const lPin = findComponentPinNet(comp, this.netMap, ['l', 'l1', 'ac1'])?.net;
          const nPin = findComponentPinNet(comp, this.netMap, ['n', 'l2', 'ac2'])?.net;
          const vPosPin = findComponentPinNet(comp, this.netMap, ['v_pos', 'v+', 'out+', 'vo+'])?.net;
          const vNegPin = findComponentPinNet(comp, this.netMap, ['v_neg', 'v-', 'out-', 'vo-'])?.net;
          const acWired = Boolean(lPin && nPin && lPin !== nPin);
          const vAcAbs = acWired ? Math.abs((nodeVoltages[lPin!] || 0) - (nodeVoltages[nPin!] || 0)) : 0;
          const outV = !acWired || vAcAbs > 10 || comp.parameters?.forceDcOn !== false ? Number(comp.parameters?.voltage ?? comp.parameters?.voltageRating ?? 24.0) : 0.0;
          const vNeg = vNegPin ? (nodeVoltages[vNegPin] || 0) : 0;
          if (vPosPin) {
            nodeVoltages[vPosPin] = vNeg + outV;
            fixedNodes.add(vPosPin);
          }
        } else if (resolveSolverFamily(comp) === 'VFD_MOTOR_DRIVE') {
          const l1 = findComponentPinNet(comp, this.netMap, ['l1', '1/l1', '1'])?.net;
          const l2 = findComponentPinNet(comp, this.netMap, ['l2', '3/l2', '3'])?.net;
          const l3 = findComponentPinNet(comp, this.netMap, ['l3', '5/l3', '5'])?.net;
          const fwd = this.netMap.get(`${comp.id}:fwd`);
          const rev = this.netMap.get(`${comp.id}:rev`);
          const u = findComponentPinNet(comp, this.netMap, ['u', '2/t1'])?.net;
          const v = findComponentPinNet(comp, this.netMap, ['v', '4/t2'])?.net;
          const w = findComponentPinNet(comp, this.netMap, ['w', '6/t3'])?.net;
          const hasAcLine = this.isNetExternallyConnected(comp.id, l1) || this.isNetExternallyConnected(comp.id, l2) || this.isNetExternallyConnected(comp.id, l3);
          const vL = Math.max(
            l1 ? Math.abs(nodeVoltages[l1] || 0) : 0,
            l2 ? Math.abs(nodeVoltages[l2] || 0) : 0,
            l3 ? Math.abs(nodeVoltages[l3] || 0) : 0
          );
          const hasAc = hasAcLine && vL > 15;
          const vFwd = fwd ? (nodeVoltages[fwd] || 0) : 0;
          const vRev = rev ? (nodeVoltages[rev] || 0) : 0;
          const isRunning = hasAc && (vFwd >= 2.0 || vRev >= 2.0 || comp.parameters?.running !== false);
          if (isRunning) {
            const freq = Math.max(1, Number(comp.parameters?.targetFreqHz ?? comp.parameters?.frequency ?? 50.0));
            const vPeak = Number(comp.parameters?.outputVoltageV ?? comp.parameters?.voltageRating ?? 400.0) * 0.816;
            const dir = vRev >= 2.0 && vFwd < 2.0 ? -1 : 1;
            const phases: Array<[string | undefined, number]> = [
              [u, 0],
              [v, dir * -120],
              [w, dir * 120],
            ];
            for (const [pNet, pDeg] of phases) {
              if (pNet && !fixedNodes.has(pNet)) {
                nodeVoltages[pNet] = vPeak * Math.sin(2 * Math.PI * freq * this.currentTime + (pDeg * Math.PI) / 180);
                fixedNodes.add(pNet);
              }
            }
          }
        } else if (resolveSolverFamily(comp) === 'SOFT_STARTER_DRIVE') {
          const pairs: Array<[string, string]> = [
            ['1_l1', '2_t1'],
            ['3_l2', '4_t2'],
            ['5_l3', '6_t3'],
            ['1', '2'],
            ['3', '4'],
            ['5', '6'],
          ];
          const rampPct = Math.min(1.0, Math.max(0.4, (Number(comp.parameters?.startVoltagePercent ?? 40) / 100) + this.currentTime * 0.2));
          const gSs = 2.0 * rampPct;
          for (const [a, b] of pairs) {
            const nA = this.netMap.get(`${comp.id}:${a}`);
            const nB = this.netMap.get(`${comp.id}:${b}`);
            if (nA && nB && nA !== nB) {
              stampBranch(nA, nB, gSs);
            }
          }
        } else if (comp.type === 'BJT_NPN' || comp.type === 'TRANSISTOR_NPN' || comp.type === 'TRANSISTOR') {
          const bPin = this.netMap.get(`${comp.id}:b`) || this.netMap.get(`${comp.id}:B`) || this.netMap.get(`${comp.id}:1`);
          const cPin = this.netMap.get(`${comp.id}:c`) || this.netMap.get(`${comp.id}:C`) || this.netMap.get(`${comp.id}:2`);
          const ePin = this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:E`) || this.netMap.get(`${comp.id}:3`);
          if (bPin && cPin && ePin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[bPin] += 1e-12;
              sumG[cPin] += 1e-12;
              sumG[ePin] += 1e-12;
              continue;
            }
            const vb = nodeVoltages[bPin] || 0;
            const vc = nodeVoltages[cPin] || 0;
            const ve = nodeVoltages[ePin] || 0;
            const vbe = vb - ve;
            const vce = vc - ve;
            const beta = Math.max(Number(comp.parameters?.beta ?? 100), 1);

            const isConducting = vbe > 0.65;
            const gbe = isConducting ? 0.04 : 1e-6;
            const ib = isConducting ? Math.max(0, (vbe - 0.65) * gbe) : 0;

            const icTarget = beta * ib;
            const gce = isConducting && vce >= 0 ? Math.min(10.0, Math.max(0.001, icTarget / Math.max(vce - 0.2, 0.1))) : 1e-6;
            const ic = isConducting && vce >= 0 ? gce * (vce - 0.2) : 0;

            this.bjtCurrents.set(comp.id, { ib, ic });

            // Base-Emitter Diode Formulation
            stampBranch(bPin, ePin, gbe, gbe * 0.65);

            // Collector-Emitter Controlled Channel Formulation
            stampBranch(cPin, ePin, gce, gce * 0.2);
          }
        } else if (comp.type === 'BJT_PNP' || comp.type === 'TRANSISTOR_PNP') {
          const bPin = this.netMap.get(`${comp.id}:b`) || this.netMap.get(`${comp.id}:B`) || this.netMap.get(`${comp.id}:1`);
          const cPin = this.netMap.get(`${comp.id}:c`) || this.netMap.get(`${comp.id}:C`) || this.netMap.get(`${comp.id}:2`);
          const ePin = this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:E`) || this.netMap.get(`${comp.id}:3`);
          if (bPin && cPin && ePin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[bPin] += 1e-12;
              sumG[cPin] += 1e-12;
              sumG[ePin] += 1e-12;
              continue;
            }
            const vb = nodeVoltages[bPin] || 0;
            const vc = nodeVoltages[cPin] || 0;
            const ve = nodeVoltages[ePin] || 0;
            const veb = ve - vb;
            const vec = ve - vc;
            const beta = Math.max(Number(comp.parameters?.beta ?? 100), 1);

            const isConducting = veb > 0.65;
            const gbe = isConducting ? 0.04 : 1e-6;
            const ib = isConducting ? Math.max(0, (veb - 0.65) * gbe) : 0;

            const icTarget = beta * ib;
            const gce = isConducting && vec >= 0 ? Math.min(10.0, Math.max(0.001, icTarget / Math.max(vec - 0.2, 0.1))) : 1e-6;
            const ic = isConducting && vec >= 0 ? gce * (vec - 0.2) : 0;

            this.bjtCurrents.set(comp.id, { ib, ic });

            // Emitter-Base Diode Formulation
            stampBranch(ePin, bPin, gbe, gbe * 0.65);

            // Emitter-Collector Controlled Channel Formulation
            stampBranch(ePin, cPin, gce, gce * 0.2);
          }
        } else if (comp.type === 'MOSFET_N') {
          const isTo247_4 = comp.pins?.length === 4 || (comp.footprint || '').toUpperCase().includes('TO-247-4');
          const gPin = isTo247_4
            ? (this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:4`))
            : (this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:1`));
          const dPin = isTo247_4
            ? (this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:1`))
            : (this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:2`));
          const sPin = isTo247_4
            ? (this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:2`))
            : (this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:3`));
          const ksPin = isTo247_4 ? (this.netMap.get(`${comp.id}:ks`) || this.netMap.get(`${comp.id}:KS`) || this.netMap.get(`${comp.id}:3`)) : undefined;
          if (gPin && dPin && sPin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[gPin] += 1e-12;
              sumG[dPin] += 1e-12;
              sumG[sPin] += 1e-12;
              continue;
            }
            const vg = nodeVoltages[gPin] || 0;
            const vd = nodeVoltages[dPin] || 0;
            const vs = nodeVoltages[sPin] || 0;
            const vks = ksPin ? (nodeVoltages[ksPin] ?? vs) : vs;
            const vgs = vg - vks;
            const vth = Number(comp.parameters?.vgsTh ?? 3.0);
            const rdsOn = Math.max(Number(comp.parameters?.rdsOn ?? 0.044), 0.001);

            const isConducting = vgs >= vth;
            const gds = isConducting ? Math.min(1.0 / rdsOn, Math.max(0.1, (vgs - vth) * 10.0)) : 1e-9;

            // Insulated gate leakage resistance for MNA numerical stability
            sumG[gPin] += 1e-9;
            if (ksPin && ksPin !== sPin) {
              sumG[ksPin] += 1e-9;
            }

            // Drain-Source conduction channel
            stampBranch(dPin, sPin, gds);
          }
        } else if (comp.type === 'MOSFET_P') {
          const isSoic8P = (comp.footprint || '').toUpperCase().includes('SOIC-8') && comp.pins?.length === 8;
          const gPin = isSoic8P
            ? (this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:4`))
            : (this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:1`));
          const dPin = isSoic8P
            ? (this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:5`) || this.netMap.get(`${comp.id}:d2`))
            : (this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:2`));
          const sPin = isSoic8P
            ? (this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:s2`))
            : (this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:3`));
          if (gPin && dPin && sPin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[gPin] += 1e-12;
              sumG[dPin] += 1e-12;
              sumG[sPin] += 1e-12;
              continue;
            }
            const vg = nodeVoltages[gPin] || 0;
            const vd = nodeVoltages[dPin] || 0;
            const vs = nodeVoltages[sPin] || 0;
            const vsg = vs - vg;
            const vth = Math.abs(Number(comp.parameters?.vgsTh ?? 3.0));
            const rdsOn = Math.max(Number(comp.parameters?.rdsOn ?? 0.05), 0.001);

            const isConducting = vsg >= vth;
            const gds = isConducting ? Math.min(1.0 / rdsOn, Math.max(0.1, (vsg - vth) * 10.0)) : 1e-9;

            sumG[gPin] += 1e-9;
            stampBranch(dPin, sPin, gds);
          }
        } else if (comp.type === 'JFET_N') {
          const gPin = this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:1`);
          const dPin = this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:2`);
          const sPin = this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:3`);
          if (gPin && dPin && sPin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[gPin] += 1e-12;
              sumG[dPin] += 1e-12;
              sumG[sPin] += 1e-12;
              continue;
            }
            const vg = nodeVoltages[gPin] || 0;
            const vd = nodeVoltages[dPin] || 0;
            const vs = nodeVoltages[sPin] || 0;
            const vgs = vg - vs;
            const vp = -Math.abs(Number(comp.parameters?.vgsOff ?? -4.0));
            const idss = Math.max(Number(comp.parameters?.idss ?? 0.01), 0.0001);

            const isConducting = vgs > vp;
            const factor = isConducting ? Math.max(0, 1 - vgs / vp) : 0;
            const gds = isConducting ? Math.min(2.0, Math.max(0.005, (2 * idss / Math.abs(vp)) * factor)) : 1e-9;

            sumG[gPin] += 1e-9;
            stampBranch(dPin, sPin, gds);
          }
        } else if (comp.type === 'JFET_P') {
          const gPin = this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:1`);
          const dPin = this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:D`) || this.netMap.get(`${comp.id}:2`);
          const sPin = this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:S`) || this.netMap.get(`${comp.id}:3`);
          if (gPin && dPin && sPin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[gPin] += 1e-12;
              sumG[dPin] += 1e-12;
              sumG[sPin] += 1e-12;
              continue;
            }
            const vg = nodeVoltages[gPin] || 0;
            const vd = nodeVoltages[dPin] || 0;
            const vs = nodeVoltages[sPin] || 0;
            const vp = Math.abs(Number(comp.parameters?.vgsOff ?? 4.0));
            const idss = Math.max(Number(comp.parameters?.idss ?? 0.01), 0.0001);

            const isConducting = (vg - vs) < vp;
            const factor = isConducting ? Math.max(0, 1 - (vg - vs) / vp) : 0;
            const gds = isConducting ? Math.min(2.0, Math.max(0.005, (2 * idss / Math.abs(vp)) * factor)) : 1e-9;

            sumG[gPin] += 1e-9;
            stampBranch(dPin, sPin, gds);
          }
        } else if (comp.type === 'IGBT' || comp.type === 'IGBT_N') {
          const gPin =
            this.netMap.get(`${comp.id}:g`) ||
            this.netMap.get(`${comp.id}:G`) ||
            this.netMap.get(`${comp.id}:1`) ||
            this.netMap.get(`${comp.id}:4`);
          const cPin =
            this.netMap.get(`${comp.id}:c`) ||
            this.netMap.get(`${comp.id}:C`) ||
            this.netMap.get(`${comp.id}:2`) ||
            this.netMap.get(`${comp.id}:1`);
          const ePin =
            this.netMap.get(`${comp.id}:e`) ||
            this.netMap.get(`${comp.id}:E`) ||
            this.netMap.get(`${comp.id}:ke`) ||
            this.netMap.get(`${comp.id}:ks`) ||
            this.netMap.get(`${comp.id}:3`);
          const kePin = this.netMap.get(`${comp.id}:ke`) || this.netMap.get(`${comp.id}:KE`) || this.netMap.get(`${comp.id}:e_sense`);
          const effectiveEPin = ePin || kePin;
          if (gPin && cPin && effectiveEPin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[gPin] += 1e-12;
              sumG[cPin] += 1e-12;
              sumG[effectiveEPin] += 1e-12;
              continue;
            }
            const vg = nodeVoltages[gPin] || 0;
            const vc = nodeVoltages[cPin] || 0;
            const ve = nodeVoltages[effectiveEPin] || 0;
            const vke = kePin ? (nodeVoltages[kePin] ?? ve) : ve;
            const vge = vg - vke;
            const vce = vc - ve;
            const vgeTh = Number(comp.parameters?.vgeTh ?? 4.5);
            const vceSat = Number(comp.parameters?.vceSat ?? 1.7);

            const isConducting = vge >= vgeTh && vce > vceSat;
            const gce = isConducting ? Math.min(20.0, Math.max(0.01, (vge - vgeTh) * 5.0)) : 1e-9;

            sumG[gPin] += 1e-9;
            stampBranch(cPin, effectiveEPin, gce, gce * vceSat);
            if (kePin && kePin !== effectiveEPin) {
              sumG[kePin] += 1e-9;
            }
          }
        } else if (comp.type === 'PHOTOTRANSISTOR') {
          const cPin = this.netMap.get(`${comp.id}:c`) || this.netMap.get(`${comp.id}:C`) || this.netMap.get(`${comp.id}:1`);
          const ePin = this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:E`) || this.netMap.get(`${comp.id}:2`);
          if (cPin && ePin) {
            if (this.burnedComponents.has(comp.id)) {
              sumG[cPin] += 1e-12;
              sumG[ePin] += 1e-12;
              continue;
            }
            const vc = nodeVoltages[cPin] || 0;
            const ve = nodeVoltages[ePin] || 0;
            const light = Number(comp.parameters?.lightIntensity ?? 1.0);
            const gce = Math.max(1e-7, light * 0.02);

            stampBranch(cPin, ePin, gce);
          }
        } else if (comp.type === 'UJT' || comp.type === 'PUT') {
          const b1Pin = this.netMap.get(`${comp.id}:b1`) || this.netMap.get(`${comp.id}:1`);
          const b2Pin = this.netMap.get(`${comp.id}:b2`) || this.netMap.get(`${comp.id}:2`);
          const ePin = this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:3`) || this.netMap.get(`${comp.id}:a`);
          if (b1Pin && b2Pin && ePin) {
            const gbb = 1.0 / 6000.0;
            stampBranch(b1Pin, b2Pin, gbb);

            const ve = nodeVoltages[ePin] || 0;
            const vb1 = nodeVoltages[b1Pin] || 0;
            const vb2 = nodeVoltages[b2Pin] || 0;
            const vbb = vb2 - vb1;
            const eta = Number(comp.parameters?.eta ?? 0.65);
            const vp = vb1 + eta * vbb + 0.6;
            const isFired = ve > vp;
            const ge = isFired ? 0.05 : 1e-7;

            stampBranch(ePin, b1Pin, ge);
          }
        } else if (resolveSolverFamily(comp) === 'THYRISTOR_SCR') {
          const aPin = this.netMap.get(`${comp.id}:a`) || this.netMap.get(`${comp.id}:A`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:pos`) || this.netMap.get(`${comp.id}:anode`);
          const kPin = this.netMap.get(`${comp.id}:k`) || this.netMap.get(`${comp.id}:K`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:neg`) || this.netMap.get(`${comp.id}:cathode`);
          const gPin = this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:3`) || this.netMap.get(`${comp.id}:gate`);
          if (aPin && kPin) {
            const va = nodeVoltages[aPin] || 0;
            const vk = nodeVoltages[kPin] || 0;
            const vak = va - vk;
            const vg = gPin ? (nodeVoltages[gPin] || 0) : 0;
            const vgk = gPin ? vg - vk : 0;
            const vgt = Number(comp.parameters?.vGt ?? 0.8);
            const ih = Number(comp.parameters?.iH ?? 0.015);
            const isGto = comp.type === 'GTO' || comp.type === 'IGCT' || comp.type === 'MCT';
            const gtoTurnOff = isGto && vgk < -1.0;

            const wasLatched = this.thyristorLatched.get(comp.id) ?? false;
            const gateTriggered = (vgk >= vgt && vak > 0.5) || (comp.type === 'LASCR' && Number(comp.parameters?.opticalPower ?? 0) > 0.01);
            let latched = wasLatched;

            if (gateTriggered) {
              latched = true;
            }
            if (gtoTurnOff || vak <= 0) {
              latched = false;
            } else if (wasLatched) {
              const current = (vak - 1.2) * 20.0;
              if (current < ih) {
                latched = false;
              }
            }
            this.thyristorLatched.set(comp.id, latched);

            const gak = latched && vak > 1.2 ? 20.0 : 1e-7;
            const iak = latched && vak > 1.2 ? (vak - 1.2) * gak : 0;
            this.thyristorCurrents.set(comp.id, iak);

            stampBranch(aPin, kPin, gak, gak * 1.2);
            if (gPin) {
              sumG[gPin] += 1e-4;
            }
          }
        } else if (resolveSolverFamily(comp) === 'THYRISTOR_TRIAC') {
          const t1Pin = this.netMap.get(`${comp.id}:mt1`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:out`) || this.netMap.get(`${comp.id}:t1`);
          const t2Pin = this.netMap.get(`${comp.id}:mt2`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:com`) || this.netMap.get(`${comp.id}:t2`);
          const gPin = this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:3`) || this.netMap.get(`${comp.id}:gate`);
          if (t1Pin && t2Pin) {
            const v1 = nodeVoltages[t1Pin] || 0;
            const v2 = nodeVoltages[t2Pin] || 0;
            const v12 = v1 - v2;
            const vg = gPin ? (nodeVoltages[gPin] || 0) : 0;
            const vgt = Number(comp.parameters?.vGt ?? 0.8);

            const wasLatched = this.thyristorLatched.get(comp.id) ?? false;
            const gateTriggered = gPin ? Math.abs(vg - v1) >= vgt || Math.abs(vg - v2) >= vgt : false;
            let latched = wasLatched;
            if (gateTriggered && Math.abs(v12) > 1.0) {
              latched = true;
            }
            if (latched && Math.abs(v12) < 0.5) {
              latched = false;
            }
            this.thyristorLatched.set(comp.id, latched);

            const g12 = latched && Math.abs(v12) > 1.2 ? 25.0 : 1e-7;
            const i12 = latched ? Math.sign(v12) * Math.max(0, Math.abs(v12) - 1.2) * g12 : 0;
            this.thyristorCurrents.set(comp.id, Math.abs(i12));

            stampBranch(t1Pin, t2Pin, g12);
            if (gPin) sumG[gPin] += 1e-4;
          }
        } else if (resolveSolverFamily(comp) === 'THYRISTOR_DIAC') {
          const p1Pin = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:a`);
          const p2Pin = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:k`);
          if (p1Pin && p2Pin) {
            const v1 = nodeVoltages[p1Pin] || 0;
            const v2 = nodeVoltages[p2Pin] || 0;
            const vDiff = v1 - v2;
            const vbo = Math.abs(Number(comp.parameters?.breakoverVoltageV ?? comp.parameters?.vDrm ?? (comp.type === 'SBS' ? 8.0 : comp.type === 'SIDAC' ? 120.0 : 32.0)));
            const wasLatched = this.thyristorLatched.get(comp.id) ?? false;
            let latched = wasLatched;
            if (Math.abs(vDiff) >= vbo) {
              latched = true;
            }
            if (latched && Math.abs(vDiff) < 1.0) {
              latched = false;
            }
            this.thyristorLatched.set(comp.id, latched);

            const g12 = latched ? 30.0 : 1e-8;
            this.thyristorCurrents.set(comp.id, Math.abs(vDiff) * g12);
            stampBranch(p1Pin, p2Pin, g12);
          }
        } else if (comp.type === 'SHOCKLEY_DIODE' || comp.type === 'SUS') {
          const aPin = this.netMap.get(`${comp.id}:a`) || this.netMap.get(`${comp.id}:1`);
          const kPin = this.netMap.get(`${comp.id}:k`) || this.netMap.get(`${comp.id}:2`);
          if (aPin && kPin && aPin !== kPin && this.isNetExternallyConnected(comp.id, aPin) && this.isNetExternallyConnected(comp.id, kPin)) {
            const va = nodeVoltages[aPin] || 0;
            const vk = nodeVoltages[kPin] || 0;
            const vak = va - vk;
            const vbo = Math.abs(Number(comp.parameters?.vDrm ?? (comp.type === 'SUS' ? 8.0 : 15.0)));
            const wasLatched = this.thyristorLatched.get(comp.id) ?? false;
            let latched = wasLatched;
            if (vak >= vbo) {
              latched = true;
            }
            if (latched && vak < 0.8) {
              latched = false;
            }
            this.thyristorLatched.set(comp.id, latched);

            const gak = latched && vak > 0.8 ? 30.0 : 1e-8;
            this.thyristorCurrents.set(comp.id, latched ? (vak - 0.8) * gak : 0);
            stampBranch(aPin, kPin, gak, gak * 0.8);
          }
        } else if (isVoltageRegulator(comp)) {
          const outMatch = findComponentPinNet(comp, this.netMap, ['out_pos', 'vout+', 'out', 'vout', '4', '3']);
          let estLoadA = 0;
          if (iter >= 1 && outMatch) {
            for (const other of components) {
              if (other.id === comp.id) continue;
              const p1 = this.netMap.get(`${other.id}:1`) || this.netMap.get(`${other.id}:a`) || this.netMap.get(`${other.id}:p`);
              const p2 = this.netMap.get(`${other.id}:2`) || this.netMap.get(`${other.id}:k`) || this.netMap.get(`${other.id}:n`);
              if (other.type === 'RESISTOR' && (p1 === outMatch.net || p2 === outMatch.net) && p1 && p2 && p1 !== p2) {
                const vOther = nodeVoltages[p1 === outMatch.net ? p2 : p1] || 0;
                const vHere = nodeVoltages[outMatch.net] || 0;
                estLoadA += Math.abs(vHere - vOther) / computeEffectiveResistorResistance(other, Math.abs(vHere - vOther));
              }
            }
          }
          const regEval = evaluateVoltageRegulator(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net),
            estLoadA
          );
          if (regEval.inNegNet && regEval.outNegNet && regEval.inNegNet !== regEval.outNegNet && this.isNetExternallyConnected(comp.id, regEval.outNegNet)) {
            stampBranch(regEval.inNegNet, regEval.outNegNet, 100.0);
          }
          if (regEval.inNet && regEval.inNegNet && regEval.inputConductance > 0) {
            stampBranch(regEval.inNet, regEval.inNegNet, regEval.inputConductance);
          }
          if (regEval.outNet && this.isNetExternallyConnected(comp.id, regEval.outNet)) {
            nodeVoltages[regEval.outNet] = regEval.regulatedV;
            fixedNodes.add(regEval.outNet);
          }
        } else if (comp.type.startsWith('COMPARATOR_')) {
          const inNegPin = this.netMap.get(`${comp.id}:in_neg`);
          const inPosPin = this.netMap.get(`${comp.id}:in_pos`);
          const outPin = this.netMap.get(`${comp.id}:out`);
          const veePin = this.netMap.get(`${comp.id}:vee`);
          const vPos = inPosPin ? (nodeVoltages[inPosPin] || 0.0) : 0.0;
          const vNeg = inNegPin ? (nodeVoltages[inNegPin] || 0.0) : 0.0;
          const vee = veePin ? (nodeVoltages[veePin] || 0.0) : 0.0;

          if (outPin) {
            if (vPos < vNeg) {
              // Open-collector pulled down to negative rail
              nodeVoltages[outPin] = vee;
              fixedNodes.add(outPin);
            }
          }
        } else if (comp.type === 'METER_AMMETER') {
          // Ammeter acts as an ultra-low resistance shunt (0.001Ω)
          const pinIn = this.netMap.get(`${comp.id}:in`);
          const pinOut = this.netMap.get(`${comp.id}:out`);
          if (pinIn && pinOut && pinIn !== pinOut) {
            const g = 1.0 / 0.001;
            stampBranch(pinIn, pinOut, g);
          }
        } else if (
          comp.type === 'METER_VOLTMETER' ||
          comp.type === 'METER_MULTIMETER' ||
          comp.type.startsWith('METER_') ||
          (comp.templateId && comp.templateId.startsWith('meas_'))
        ) {
          // Measuring instrument impedance: ammeter/shunt is 0.001Ω, voltmeters/scopes are 10MΩ
          const isAmmeter = comp.type.includes('AMMETER') || comp.type.includes('SHUNT') || comp.type.includes('CLAMP');
          const pinP = this.netMap.get(`${comp.id}:pos`) || this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:red`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:in`);
          const pinN = this.netMap.get(`${comp.id}:neg`) || this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:black`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:com`) || this.netMap.get(`${comp.id}:out`);
          if (pinP && pinN && pinP !== pinN) {
            const r = isAmmeter ? 0.001 : 10000000;
            const g = 1.0 / r;
            stampBranch(pinP, pinN, g);
          }
        } else if (resolveSolverFamily(comp) === 'SERVO_3PHASE') {
          const uNet = findComponentPinNet(comp, this.netMap, ['u'])?.net;
          const vNet = findComponentPinNet(comp, this.netMap, ['v'])?.net;
          const wNet = findComponentPinNet(comp, this.netMap, ['w'])?.net;
          const ratedV = Number(comp.parameters?.rated_voltage ?? 220);
          const ratedI = Math.max(0.5, Number(comp.parameters?.rated_current ?? 5));
          const rWinding = Math.max(0.5, Number(comp.parameters?.windingResistance ?? ratedV / (ratedI * 2.5)));
          const gWinding = 1.0 / rWinding;
          if (uNet && vNet && uNet !== vNet) stampBranch(uNet, vNet, gWinding);
          if (vNet && wNet && vNet !== wNet) stampBranch(vNet, wNet, gWinding);
          if (wNet && uNet && wNet !== uNet) stampBranch(wNet, uNet, gWinding);
        } else if (resolveSolverFamily(comp) === 'SERVO_PWM') {
          // Real SG90 Micro Servo electrical port model: VCC-GND supply load + 100kOhm CMOS PWM input
          const vccNet =
            this.netMap.get(`${comp.id}:vcc`) ||
            this.netMap.get(`${comp.id}:5v`) ||
            this.netMap.get(`${comp.id}:VCC`) ||
            this.netMap.get(`${comp.id}:+`);
          const gndNet =
            this.netMap.get(`${comp.id}:gnd`) ||
            this.netMap.get(`${comp.id}:GND`) ||
            this.netMap.get(`${comp.id}:-`);
          const pwmNet =
            this.netMap.get(`${comp.id}:pwm`) ||
            this.netMap.get(`${comp.id}:sig`) ||
            this.netMap.get(`${comp.id}:s`) ||
            this.netMap.get(`${comp.id}:PWM`);
          if (
            !this.burnedComponents.has(comp.id) &&
            vccNet &&
            gndNet &&
            vccNet !== gndNet &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet)
          ) {
            stampBranch(vccNet, gndNet, 1.0 / 350.0);
            if (pwmNet && pwmNet !== gndNet && this.isNetExternallyConnected(comp.id, pwmNet)) {
              stampBranch(pwmNet, gndNet, 1.0 / 100000.0);
            }
          }
        } else if (
          comp.type === 'SENSOR_LM35' ||
          comp.type === 'SENSOR_SOIL' ||
          comp.type === 'SENSOR_MQ2' ||
          comp.type === 'SENSOR_PIR' ||
          comp.type === 'SENSOR_IR_OBSTACLE' ||
          comp.type === 'SENSOR_HALL' ||
          comp.type === 'SENSOR_ACS712'
        ) {
          // Powered behavioral analog/digital sensors inject realistic Thevenin output voltages onto signal nets
          const vccNet =
            this.netMap.get(`${comp.id}:vcc`) ||
            this.netMap.get(`${comp.id}:vs`) ||
            this.netMap.get(`${comp.id}:vdd`) ||
            this.netMap.get(`${comp.id}:5v`);
          const gndNet =
            this.netMap.get(`${comp.id}:gnd`) ||
            this.netMap.get(`${comp.id}:GND`) ||
            this.netMap.get(`${comp.id}:vss`);
          const isPwrConn =
            vccNet &&
            gndNet &&
            vccNet !== gndNet &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
          const vVcc = vccNet ? (nodeVoltages[vccNet] || 0) : 0;
          const vSup = isPwrConn ? vVcc - vGnd : 0;

          if (comp.type === 'SENSOR_ACS712') {
            const ipP = this.netMap.get(`${comp.id}:ip_pos`);
            const ipN = this.netMap.get(`${comp.id}:ip_neg`);
            if (ipP && ipN && ipP !== ipN) {
              stampBranch(ipP, ipN, 1.0 / 0.002);
            }
          }

          if (vSup >= 2.2) {
            const gOut = 1.0 / 150.0;
            const injectThevenin = (outNet: string | undefined, targetV: number) => {
              if (!outNet || fixedNodes.has(outNet)) return;
              sumGV[outNet] += gOut * targetV;
              sumG[outNet] += gOut;
            };
            if (comp.type === 'SENSOR_LM35') {
              const tempC = Math.max(0, Math.min(150, Number(comp.parameters?.temperatureC ?? 25.0)));
              const scaleVPerC = Number(comp.parameters?.scaleMvPerC ?? 10.0) / 1000.0;
              injectThevenin(this.netMap.get(`${comp.id}:vout`), vGnd + Math.min(vSup - 0.1, tempC * scaleVPerC));
            } else if (comp.type === 'SENSOR_SOIL') {
              const pct = Math.max(0, Math.min(100, Number(comp.parameters?.moisturePercent ?? 45.0)));
              const dryV = Number(comp.parameters?.dryV ?? 3.0);
              const wetV = Number(comp.parameters?.wetV ?? 1.2);
              const vOut = dryV - (pct / 100) * (dryV - wetV);
              injectThevenin(this.netMap.get(`${comp.id}:aout`), vGnd + Math.min(vSup, Math.max(0.1, vOut)));
            } else if (comp.type === 'SENSOR_MQ2') {
              const ppm = Math.max(200, Math.min(5000, Number(comp.parameters?.gasPpm ?? 300)));
              const ratio = (ppm - 200) / 4800;
              injectThevenin(this.netMap.get(`${comp.id}:ao`), vGnd + Math.min(vSup, 0.4 + ratio * Math.min(vSup - 0.4, 4.1)));
              injectThevenin(this.netMap.get(`${comp.id}:do`), ppm > 1000 ? vGnd : vVcc);
            } else if (comp.type === 'SENSOR_PIR') {
              const motion = Boolean(comp.parameters?.motionDetected);
              injectThevenin(this.netMap.get(`${comp.id}:out`), motion ? vGnd + Math.min(vSup, 3.3) : vGnd);
            } else if (comp.type === 'SENSOR_IR_OBSTACLE') {
              const blocked = Boolean(comp.parameters?.obstacleDetected);
              injectThevenin(this.netMap.get(`${comp.id}:out`), blocked ? vGnd : vVcc);
            } else if (comp.type === 'SENSOR_HALL') {
              const detected =
                Boolean(comp.parameters?.southPoleDetected) ||
                Number(comp.parameters?.magneticFieldGauss ?? 0) >= Number(comp.parameters?.operatingPointGauss ?? 180);
              injectThevenin(this.netMap.get(`${comp.id}:out`), detected ? vGnd : vVcc);
            } else if (comp.type === 'SENSOR_ACS712') {
              const ipP = this.netMap.get(`${comp.id}:ip_pos`);
              const ipN = this.netMap.get(`${comp.id}:ip_neg`);
              const sensedI =
                ipP && ipN && this.isNetExternallyConnected(comp.id, ipP) && this.isNetExternallyConnected(comp.id, ipN)
                  ? ((nodeVoltages[ipP] || 0) - (nodeVoltages[ipN] || 0)) / 0.002
                  : Number(comp.parameters?.currentA ?? 0);
              const zeroV = Number(comp.parameters?.zeroCurrentV ?? 2.5);
              const sensVPerA = Number(comp.parameters?.sensitivityMvA ?? 100) / 1000.0;
              injectThevenin(this.netMap.get(`${comp.id}:out`), vGnd + Math.max(0.2, Math.min(vSup - 0.2, zeroV + sensedI * sensVPerA)));
            }
          }
        } else if (comp.type === 'SENSOR_DS18B20') {
          const vddNet = findComponentPinNet(comp, this.netMap, ['vdd', 'vcc'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd'])?.net;
          const dqNet = findComponentPinNet(comp, this.netMap, ['dq', 'data'])?.net;
          const isPwr =
            Boolean(vddNet && gndNet && vddNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vddNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vSup = isPwr ? (nodeVoltages[vddNet!] || 0) - (nodeVoltages[gndNet!] || 0) : 0;
          if (isPwr && vSup >= 2.5) {
            stampBranch(vddNet, gndNet, 1.0 / 4000.0);
            if (dqNet && this.isNetExternallyConnected(comp.id, dqNet)) {
              stampBranch(dqNet, gndNet, 1e-6);
            }
          }
        } else if (comp.type === 'SENSOR_DHT11' || comp.type === 'SENSOR_DHT22') {
          const vccNet = findComponentPinNet(comp, this.netMap, ['vcc', 'vdd'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd'])?.net;
          const dataNet = findComponentPinNet(comp, this.netMap, ['data', 'out'])?.net;
          const isPwr =
            Boolean(vccNet && gndNet && vccNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vSup = isPwr ? (nodeVoltages[vccNet!] || 0) - (nodeVoltages[gndNet!] || 0) : 0;
          if (isPwr && vSup >= 2.8) {
            stampBranch(vccNet, gndNet, 1.0 / 1000.0);
            if (dataNet && this.isNetExternallyConnected(comp.id, dataNet) && !fixedNodes.has(dataNet)) {
              const gPullup = 1.0 / 4700.0;
              sumGV[dataNet] += gPullup * (nodeVoltages[vccNet!] || 0);
              sumG[dataNet] += gPullup;
            }
          }
        } else if (comp.type === 'SENSOR_LOAD_CELL') {
          const vccNet = findComponentPinNet(comp, this.netMap, ['vcc', 'vdd', 'e+'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd', 'e-'])?.net;
          const dtNet = findComponentPinNet(comp, this.netMap, ['dt', 'dout', 'data', 's+'])?.net;
          const isPwr =
            Boolean(vccNet && gndNet && vccNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
          const vVcc = vccNet ? (nodeVoltages[vccNet] || 0) : 0;
          const vSup = isPwr ? vVcc - vGnd : 0;
          if (isPwr && vSup >= 2.4) {
            stampBranch(vccNet, gndNet, 1.0 / 1000.0);
            if (dtNet && this.isNetExternallyConnected(comp.id, dtNet) && !fixedNodes.has(dtNet)) {
              const weightKg = Number(comp.parameters?.weightKg ?? 0);
              const capacityKg = Math.max(0.1, Number(comp.parameters?.ratedCapacityKg ?? 5.0));
              const ratio = Math.max(-1, Math.min(1, weightKg / capacityKg));
              const dtTargetV = vGnd + Math.max(0.1, Math.min(vSup - 0.1, vSup * 0.5 + ratio * vSup * 0.45));
              const gOut = 1.0 / 150.0;
              sumGV[dtNet] += gOut * dtTargetV;
              sumG[dtNet] += gOut;
            }
          }
        } else if (isTaxonomyBehavioralSensor(comp)) {
          const sensorEval = evaluateTaxonomySensor(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (sensorEval.isPwrConn && sensorEval.vccNet && sensorEval.gndNet) {
            stampBranch(sensorEval.vccNet, sensorEval.gndNet, sensorEval.supplyConductance);
            const gOut = 1.0 / 150.0;
            for (const target of [...sensorEval.analogTargets, ...sensorEval.digitalTargets]) {
              if (!fixedNodes.has(target.net)) {
                sumGV[target.net] += gOut * target.targetV;
                sumG[target.net] += gOut;
              }
            }
          }
        } else if (
          comp.type === 'ACTUATOR_DC_MOTOR' ||
          comp.type === 'ACTUATOR_DC_FAN' ||
          comp.type === 'ACTUATOR_SOLENOID' ||
          comp.type === 'ACTUATOR_STEPPER_NEMA17' ||
          comp.type === 'MOTOR_3PHASE' ||
          comp.type.startsWith('MOTOR_') ||
          comp.type.startsWith('STEPPER_') ||
          comp.type.startsWith('GEAR_MOTOR') ||
          comp.type.startsWith('BRAKE_MOTOR') ||
          comp.type.startsWith('DRIVE_') ||
          (comp.templateId && comp.templateId.startsWith('mot_'))
        ) {
          // Motor & actuator winding impedances: 3-phase (u1-u2, v1-v2, w1-w2), bipolar stepper (Coil A + Coil B), or single DC coil
          const stampCoil = (nA: string | undefined, nB: string | undefined, rOhms: number) => {
            if (nA && nB && nA !== nB) {
              const g = 1.0 / Math.max(rOhms, 0.5);
              stampBranch(nA, nB, g);
            }
          };
          if (comp.type === 'MOTOR_3PHASE') {
            const r3 = Number(comp.parameters?.windingResistance ?? 8.0);
            stampCoil(this.netMap.get(`${comp.id}:u1`), this.netMap.get(`${comp.id}:u2`), r3);
            stampCoil(this.netMap.get(`${comp.id}:v1`), this.netMap.get(`${comp.id}:v2`), r3);
            stampCoil(this.netMap.get(`${comp.id}:w1`), this.netMap.get(`${comp.id}:w2`), r3);
          } else if (comp.type === 'ACTUATOR_STEPPER_NEMA17' || comp.type.startsWith('STEPPER_')) {
            const rStp = Number(comp.parameters?.coilResistance ?? 6.0);
            stampCoil(
              findComponentPinNet(comp, this.netMap, ['a1', 'a_pos', 'a+', '1'])?.net,
              findComponentPinNet(comp, this.netMap, ['a2', 'a_neg', 'a-', '2'])?.net,
              rStp
            );
            stampCoil(
              findComponentPinNet(comp, this.netMap, ['b1', 'b_pos', 'b+', '3'])?.net,
              findComponentPinNet(comp, this.netMap, ['b2', 'b_neg', 'b-', '4'])?.net,
              rStp
            );
          } else {
            const cfg = resolveElectromechanicalMotorConfig(comp, this.netMap);
            const brake = resolveMotorBrakeInterlock(
              comp,
              this.netMap,
              nodeVoltages,
              (net) => this.isNetExternallyConnected(comp.id, net),
              cfg
            );
            if (brake.hasBrakePins && brake.brkPNet && brake.brkNNet) {
              if (
                this.isNetExternallyConnected(comp.id, brake.brkPNet) &&
                this.isNetExternallyConnected(comp.id, brake.brkNNet)
              ) {
                stampCoil(brake.brkPNet, brake.brkNNet, cfg.brakeResistance);
              }
            }
            if (cfg.isThreePhase) {
              const uNet = this.netMap.get(`${comp.id}:u`);
              const vNet = this.netMap.get(`${comp.id}:v`);
              const wNet = this.netMap.get(`${comp.id}:w`);
              stampCoil(uNet, vNet, cfg.windingResistance);
              stampCoil(vNet, wNet, cfg.windingResistance);
              stampCoil(wNet, uNet, cfg.windingResistance);
            } else if (cfg.isSinglePhase) {
              const lNet = this.netMap.get(`${comp.id}:l`);
              const nNet = this.netMap.get(`${comp.id}:n`);
              stampCoil(lNet, nNet, cfg.windingResistance);
            } else {
              const pinP = findComponentPinNet(comp, this.netMap, ['pos', 'p', 'a_pos', 'u', 'l', '1', '+'])?.net;
              const pinN = findComponentPinNet(comp, this.netMap, ['neg', 'n', 'a_neg', 'v', '2', '-'])?.net;
              if (pinP && pinN && pinP !== pinN) {
                const prevKin = this.motorKinematics.get(comp.id);
                const vApplied = (nodeVoltages[pinP] || 0) - (nodeVoltages[pinN] || 0);
                const rawBemf = brake.brakeReleased ? (prevKin?.bemfV ?? 0) : 0;
                const vBemf =
                  Math.abs(vApplied) > 0.1
                    ? Math.sign(vApplied) * Math.min(Math.abs(rawBemf), Math.abs(vApplied) * 0.88)
                    : rawBemf * 0.5;
                const gW = 1.0 / cfg.windingResistance;
                stampBranch(pinP, pinN, gW, gW * vBemf);
              }
            }
          }
        } else if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
          const pin1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`) || this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:pos`);
          const pin2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`) || this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:neg`);
          const p1Conn = this.isNetExternallyConnected(comp.id, pin1);
          const p2Conn = this.isNetExternallyConnected(comp.id, pin2);
          if (pin1 && pin2 && pin1 !== pin2 && p1Conn && p2Conn) {
            if (this.burnedComponents.has(comp.id)) {
              // Burned out open circuit: minimal leakage
              const gCap = 1e-12;
              sumG[pin1] += gCap;
              sumG[pin2] += gCap;
              continue;
            }
            const cVal = Number(comp.parameters?.capacitance ?? 0.0000001); // 100nF default
            const esr = Number(comp.parameters?.esr ?? comp.parameters?.esrOhm ?? 0);
            const effDt = Math.max(dt, 0.00001);
            const gEq = esr > 0 ? 1 / (effDt / cVal + esr) : cVal / effDt;
            const prevVc = this.capacitorVoltages.get(comp.id) ?? 0;
            const iEq = gEq * prevVc;
            stampBranch(pin1, pin2, gEq, iEq);
          }
        } else if (
          comp.type === 'ACTUATOR_BUZZER_ACTIVE' ||
          comp.type === 'ACTUATOR_BUZZER_PIEZO' ||
          comp.type === 'ACTUATOR_SPEAKER_8OHM' ||
          comp.type === 'SPEAKER_DYNAMIC' ||
          comp.type === 'BUZZER_ACTIVE' ||
          comp.type === 'BUZZER'
        ) {
          const p1 = this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:+`) || this.netMap.get(`${comp.id}:1`);
          const p2 = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:-`) || this.netMap.get(`${comp.id}:2`);
          if (p1 && p2 && p1 !== p2 && this.isNetExternallyConnected(comp.id, p1) && this.isNetExternallyConnected(comp.id, p2)) {
            const rBz = comp.type === 'SPEAKER_DYNAMIC'
              ? Math.max(4, parseNumericParam(comp.parameters?.impedanceOhm, 8))
              : comp.type === 'ACTUATOR_SPEAKER_8OHM'
                ? 16.0
                : 80.0;
            stampBranch(p1, p2, 1.0 / rBz);
          }
        } else if (comp.type === 'ELECTROMAGNET_HOLDING' || comp.type === 'ACTUATOR_HAPTIC_VIBRATION') {
          const actEval = evaluateHoldingOrHapticActuator(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (actEval.pNet && actEval.nNet && actEval.pNet !== actEval.nNet && this.isNetExternallyConnected(comp.id, actEval.pNet) && this.isNetExternallyConnected(comp.id, actEval.nNet)) {
            stampBranch(actEval.pNet, actEval.nNet, 1.0 / actEval.rCoil);
          }
        } else if (comp.type === 'THERMAL_PELTIER_TEC1') {
          const pelEval = evaluatePeltierModule(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (pelEval.pNet && pelEval.nNet && pelEval.pNet !== pelEval.nNet && this.isNetExternallyConnected(comp.id, pelEval.pNet) && this.isNetExternallyConnected(comp.id, pelEval.nNet)) {
            stampBranch(pelEval.pNet, pelEval.nNet, 1.0 / pelEval.rPeltier);
          }
        } else if (comp.type === 'LED' || comp.type === 'IR_EMITTER' || comp.type === 'LASER_DIODE' || resolveSolverFamily(comp) === 'DIODE') {
          const aPin = this.netMap.get(`${comp.id}:a`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:anode`) || this.netMap.get(`${comp.id}:a1`);
          const kPin = this.netMap.get(`${comp.id}:k`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:cathode`) || this.netMap.get(`${comp.id}:k1`) || this.netMap.get(`${comp.id}:c`);
          const isLedFamily = comp.type === 'LED' || comp.type === 'IR_EMITTER' || comp.type === 'LASER_DIODE';
          const diodeParams = isLedFamily ? null : resolveDiodeParams(comp);
          const vf = isLedFamily ? getLedForwardVoltage(comp) : diodeParams!.vf;
          const vz = isLedFamily ? Number(comp.parameters?.zenerVoltage ?? comp.parameters?.zenerVoltageV ?? comp.parameters?.vz ?? 0) : diodeParams!.vz;
          const vbr = isLedFamily ? Number(comp.parameters?.clampingVoltage ?? comp.parameters?.vbr ?? 0) : diodeParams!.vbr;
          const isBi = isLedFamily ? Boolean(comp.parameters?.bidirectional) : diodeParams!.isBidirectional;
          const rd = isLedFamily ? 15 : diodeParams!.rForward;

          if (
            aPin &&
            kPin &&
            aPin !== kPin &&
            this.isNetExternallyConnected(comp.id, aPin) &&
            this.isNetExternallyConnected(comp.id, kPin)
          ) {
            if (this.burnedComponents.has(comp.id)) {
              // Burned out open circuit
              const gDiode = 1e-12;
              sumG[aPin] += gDiode;
              sumG[kPin] += gDiode;
            } else {
              const va = nodeVoltages[aPin] || 0;
              const vk = nodeVoltages[kPin] || 0;
              const vDiff = va - vk;

              const isForwardConducting = vDiff > vf;
              const isZenerBreakdown = vz > 0 && (-vDiff) > vz;
              const isTvsClamping = vbr > 0 && (isBi ? Math.abs(vDiff) > vbr : (-vDiff) > vbr);

              if (isForwardConducting) {
                const gDiode = 1.0 / rd;
                stampBranch(aPin, kPin, gDiode, gDiode * vf);
              } else if (isZenerBreakdown) {
                const rz = 10;
                const gZener = 1.0 / rz;
                stampBranch(aPin, kPin, gZener, -gZener * vz);
              } else if (isTvsClamping) {
                const rtvs = 5;
                const gTvs = 1.0 / rtvs;
                const clampSign = vDiff > 0 ? 1 : -1;
                stampBranch(aPin, kPin, gTvs, gTvs * clampSign * vbr);
              } else {
                stampBranch(aPin, kPin, 1e-6);
              }
            }
          }
        } else if (comp.type === 'ACTUATOR_RGB_LED' || comp.type === 'LED_RGB' || comp.type === 'RGB_LED') {
          const comPinId = this.getRgbComPinId(comp);
          const isComConnected = comPinId ? this.isPinConnected(comp, comPinId, wires) : false;
          if (!isComConnected) {
            // Unconnected / floating COM pin: Kirchhoff's Current Law prevents any conduction
            continue;
          }

          const rPinId = this.getRgbChannelPinId(comp, 'r');
          const gPinId = this.getRgbChannelPinId(comp, 'g');
          const bPinId = this.getRgbChannelPinId(comp, 'b');

          const rPin = rPinId && this.isPinConnected(comp, rPinId, wires) ? this.netMap.get(`${comp.id}:${rPinId}`) : undefined;
          const gPin = gPinId && this.isPinConnected(comp, gPinId, wires) ? this.netMap.get(`${comp.id}:${gPinId}`) : undefined;
          const bPin = bPinId && this.isPinConnected(comp, bPinId, wires) ? this.netMap.get(`${comp.id}:${bPinId}`) : undefined;
          const comPin = comPinId ? this.netMap.get(`${comp.id}:${comPinId}`) : undefined;
          const isCommonAnode = comp.parameters?.commonType === 'anode';

          const channels = [
            { pin: rPin, vf: Number(comp.parameters?.redVf) || 2.0 },
            { pin: gPin, vf: Number(comp.parameters?.greenVf) || 3.0 },
            { pin: bPin, vf: Number(comp.parameters?.blueVf) || 3.2 },
          ];

          if (comPin) {
            const vCom = nodeVoltages[comPin] || 0;
            for (const ch of channels) {
              if (ch.pin && ch.pin !== comPin) {
                const pwm = this.resolveRgbPwmChannel(ch.pin, comPin, components, mcuPwmNetMap);
                if (pwm) {
                  const vComRef = pwm.comRefNet ? (nodeVoltages[pwm.comRefNet] || 0) : vCom;
                  const iOn = isCommonAnode
                    ? (vComRef > ch.vf ? (vComRef - ch.vf) / (pwm.seriesOhms + 20) : 0)
                    : (pwm.logicV - vComRef > ch.vf ? (pwm.logicV - vComRef - ch.vf) / (pwm.seriesOhms + 20) : 0);
                  const iAvg = (isCommonAnode ? 1 - pwm.duty : pwm.duty) * iOn;
                  if (isCommonAnode) {
                    sumGV[comPin] -= iAvg;
                    sumGV[ch.pin] += iAvg;
                  } else {
                    sumGV[ch.pin] -= iAvg;
                    sumGV[comPin] += iAvg;
                  }
                  continue;
                }
                const vCh = nodeVoltages[ch.pin] || 0;
                const vDrop = isCommonAnode ? (vCom - vCh) : (vCh - vCom);
                const isConducting = vDrop > ch.vf;
                const gCh = isConducting ? 0.05 : 1e-6;
                const vOffset = isConducting ? ch.vf : 0;

                if (isCommonAnode) {
                  stampBranch(comPin, ch.pin, gCh, gCh * vOffset);
                } else {
                  stampBranch(ch.pin, comPin, gCh, gCh * vOffset);
                }
              }
            }
          }
        } else if (comp.type.startsWith('OPAMP_') || comp.type === 'OPAMP_IC' || comp.type === 'COMPARATOR_IC') {
          // Operational Amplifier (Single, Dual LM358, or Quad LM324)
          const openGain = Number(comp.parameters?.openLoopGain ?? 100000);

          if (comp.type.includes('LM324')) {
            // Quad Op-Amp (DIP-14): VCC=Pin 4, GND=Pin 11
            const vccPin = this.netMap.get(`${comp.id}:4`) || this.netMap.get(`${comp.id}:vcc`) || this.netMap.get(`${comp.id}:VCC`);
            const veePin = this.netMap.get(`${comp.id}:11`) || this.netMap.get(`${comp.id}:gnd`) || this.netMap.get(`${comp.id}:GND`);
            const vcc = vccPin ? (nodeVoltages[vccPin] || 0.0) : 0.0;
            const vee = veePin ? (nodeVoltages[veePin] || 0.0) : 0.0;
            const isPowered = vcc - vee >= 2.0;

            const channels = [
              { out: '1', inNeg: '2', inPos: '3' },
              { out: '7', inNeg: '6', inPos: '5' },
              { out: '8', inNeg: '9', inPos: '10' },
              { out: '14', inNeg: '13', inPos: '12' },
            ];

            for (const ch of channels) {
              const outNet = this.netMap.get(`${comp.id}:${ch.out}`);
              const inNegNet = this.netMap.get(`${comp.id}:${ch.inNeg}`);
              const inPosNet = this.netMap.get(`${comp.id}:${ch.inPos}`);
              if (!outNet) continue;

              if (isPowered) {
                const vPos = inPosNet ? (nodeVoltages[inPosNet] || 0.0) : 0.0;
                const vNeg = inNegNet ? (nodeVoltages[inNegNet] || 0.0) : 0.0;
                const vIdeal = (vPos - vNeg) * openGain;
                nodeVoltages[outNet] = Math.max(vee + 0.05, Math.min(vcc - 1.2, vIdeal));
              } else {
                nodeVoltages[outNet] = 0.0;
              }
              fixedNodes.add(outNet);
            }
          } else if (comp.type.includes('LM358')) {
            // Dual Op-Amp (DIP-8): VCC=Pin 8, GND=Pin 4
            const vccPin = this.netMap.get(`${comp.id}:8`) || this.netMap.get(`${comp.id}:vcc`) || this.netMap.get(`${comp.id}:VCC`);
            const veePin = this.netMap.get(`${comp.id}:4`) || this.netMap.get(`${comp.id}:gnd`) || this.netMap.get(`${comp.id}:GND`) || this.netMap.get(`${comp.id}:vee`);
            const vcc = vccPin ? (nodeVoltages[vccPin] || 0.0) : 0.0;
            const vee = veePin ? (nodeVoltages[veePin] || 0.0) : 0.0;
            const isPowered = vcc - vee >= 2.0;

            const channels = [
              { out: '1', inNeg: '2', inPos: '3' },
              { out: '7', inNeg: '6', inPos: '5' },
            ];

            for (const ch of channels) {
              const outNet = this.netMap.get(`${comp.id}:${ch.out}`) || (ch.out === '1' ? this.netMap.get(`${comp.id}:out`) : undefined);
              const inNegNet = this.netMap.get(`${comp.id}:${ch.inNeg}`) || (ch.inNeg === '2' ? this.netMap.get(`${comp.id}:in_neg`) : undefined);
              const inPosNet = this.netMap.get(`${comp.id}:${ch.inPos}`) || (ch.inPos === '3' ? this.netMap.get(`${comp.id}:in_pos`) : undefined);
              if (!outNet) continue;

              if (isPowered) {
                const vPos = inPosNet ? (nodeVoltages[inPosNet] || 0.0) : 0.0;
                const vNeg = inNegNet ? (nodeVoltages[inNegNet] || 0.0) : 0.0;
                const vIdeal = (vPos - vNeg) * openGain;
                nodeVoltages[outNet] = Math.max(vee + 0.05, Math.min(vcc - 1.2, vIdeal));
              } else {
                nodeVoltages[outNet] = 0.0;
              }
              fixedNodes.add(outNet);
            }
          } else {
            // Generic / Single Op-Amp (LM741 etc.)
            const inNegPin = this.netMap.get(`${comp.id}:in_neg`) || this.netMap.get(`${comp.id}:2`);
            const inPosPin = this.netMap.get(`${comp.id}:in_pos`) || this.netMap.get(`${comp.id}:3`);
            const outPin = this.netMap.get(`${comp.id}:out`) || this.netMap.get(`${comp.id}:6`);
            const vccPin = this.netMap.get(`${comp.id}:vcc`) || this.netMap.get(`${comp.id}:7`);
            const veePin = this.netMap.get(`${comp.id}:vee`) || this.netMap.get(`${comp.id}:4`);
            const hasExplicitPwr = comp.pins.some((p) => {
              const idU = (p.id || '').toLowerCase();
              return idU === 'vcc' || idU === 'vee' || idU === '7' || idU === '4';
            });

            const vcc = vccPin ? (hasExplicitPwr ? (nodeVoltages[vccPin] ?? 0.0) : (nodeVoltages[vccPin] || 12.0)) : (hasExplicitPwr ? 0.0 : 12.0);
            const vee = veePin ? (nodeVoltages[veePin] || 0.0) : 0.0;
            const vPos = inPosPin ? (nodeVoltages[inPosPin] || 0.0) : 0.0;
            const vNeg = inNegPin ? (nodeVoltages[inNegPin] || 0.0) : 0.0;

            const isPoweredOpAmp = !hasExplicitPwr || (vcc - vee >= 2.0);
            const vIdeal = (vPos - vNeg) * openGain;
            const vOutClamped = isPoweredOpAmp ? Math.max(vee + 0.05, Math.min(vcc - 1.2, vIdeal)) : 0.0;

            if (outPin) {
              nodeVoltages[outPin] = vOutClamped;
              fixedNodes.add(outPin);
            }
          }
        } else if (
          (() => {
            const upperHint = `${comp.type} ${comp.templateId || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase();
            return (
              comp.type === 'IC_74HC14' ||
              comp.type === '74HC14' ||
              comp.type === 'IC_74HC04' ||
              comp.type === '74HC04' ||
              comp.type === 'IC_74HC00' ||
              comp.type === '74HC00' ||
              comp.type === 'IC_74HC02' ||
              comp.type === '74HC02' ||
              comp.type === 'IC_74HC08' ||
              comp.type === '74HC08' ||
              comp.type === 'IC_74HC32' ||
              comp.type === '74HC32' ||
              comp.type === 'IC_74HC86' ||
              comp.type === '74HC86' ||
              (comp.type === 'LOGIC_IC' && /74HC(00|02|04|08|14|32|86)\b/.test(upperHint))
            );
          })()
        ) {
          const upperIcHint = `${comp.type} ${comp.templateId || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase();
          // Multi-Gate Real Digital IC Packages (DIP-14)
          const vccPin =
            this.netMap.get(`${comp.id}:14`) ||
            this.netMap.get(`${comp.id}:vcc`) ||
            this.netMap.get(`${comp.id}:VCC`);
          const gndPin =
            this.netMap.get(`${comp.id}:7`) ||
            this.netMap.get(`${comp.id}:gnd`) ||
            this.netMap.get(`${comp.id}:GND`);

          const vcc = vccPin ? (nodeVoltages[vccPin] ?? 0.0) : 0.0;
          const gnd = gndPin ? (nodeVoltages[gndPin] ?? 0.0) : 0.0;
          const vSupply = vcc - gnd;
          const isPowered =
            vSupply >= 2.0 &&
            this.isNetExternallyConnected(comp.id, vccPin) &&
            this.isNetExternallyConnected(comp.id, gndPin);

          if (upperIcHint.includes('74HC14') || upperIcHint.includes('74HC04')) {
            // Hex Inverter / Hex Schmitt-Trigger Inverter (6 independent gates)
            // Gate 1: 1A (pin 1) -> 1Y (pin 2)
            // Gate 2: 2A (pin 3) -> 2Y (pin 4)
            // Gate 3: 3A (pin 5) -> 3Y (pin 6)
            // Gate 4: 4A (pin 9) -> 4Y (pin 8)
            // Gate 5: 5A (pin 11) -> 5Y (pin 10)
            // Gate 6: 6A (pin 13) -> 6Y (pin 12)
            const gates = [
              { in: '1', out: '2' },
              { in: '3', out: '4' },
              { in: '5', out: '6' },
              { in: '9', out: '8' },
              { in: '11', out: '10' },
              { in: '13', out: '12' },
            ];

            const highThresh = upperIcHint.includes('74HC14') ? (gnd + 0.55 * vSupply) : (gnd + 0.5 * vSupply);

            for (const gate of gates) {
              const inNet = this.netMap.get(`${comp.id}:${gate.in}`);
              const outNet = this.netMap.get(`${comp.id}:${gate.out}`);
              const targetNode = outNet || `${comp.id}:${gate.out}`;

              if (isPowered) {
                const vIn = inNet ? (nodeVoltages[inNet] ?? 0.0) : 0.0;
                const isHighIn = vIn >= highThresh;
                // Inverter: In high -> Out low (gnd); In low -> Out high (vcc)
                nodeVoltages[targetNode] = isHighIn ? gnd : vcc;
              } else {
                nodeVoltages[targetNode] = 0.0;
              }
              if (outNet) {
                fixedNodes.add(outNet);
              }
            }
          } else {
            // Quad 2-Input Gates (74HC00 NAND, 74HC02 NOR, 74HC08 AND, 74HC32 OR, 74HC86 XOR)
            const isNor02 = upperIcHint.includes('74HC02');
            const quadGates = isNor02
              ? [
                  { inA: '2', inB: '3', out: '1' },
                  { inA: '5', inB: '6', out: '4' },
                  { inA: '8', inB: '9', out: '10' },
                  { inA: '11', inB: '12', out: '13' },
                ]
              : [
                  { inA: '1', inB: '2', out: '3' },
                  { inA: '4', inB: '5', out: '6' },
                  { inA: '9', inB: '10', out: '8' },
                  { inA: '12', inB: '13', out: '11' },
                ];

            const highThresh = gnd + 0.5 * vSupply;

            for (const qg of quadGates) {
              const inANet = this.netMap.get(`${comp.id}:${qg.inA}`);
              const inBNet = this.netMap.get(`${comp.id}:${qg.inB}`);
              const outNet = this.netMap.get(`${comp.id}:${qg.out}`);
              const targetNode = outNet || `${comp.id}:${qg.out}`;

              if (isPowered) {
                const vInA = inANet ? (nodeVoltages[inANet] ?? 0.0) : 0.0;
                const vInB = inBNet ? (nodeVoltages[inBNet] ?? 0.0) : 0.0;
                const isHighA = vInA >= highThresh;
                const isHighB = vInB >= highThresh;
                let outHigh = false;

                if (upperIcHint.includes('74HC00')) {
                  outHigh = !(isHighA && isHighB); // NAND
                } else if (upperIcHint.includes('74HC02')) {
                  outHigh = !(isHighA || isHighB); // NOR
                } else if (upperIcHint.includes('74HC08')) {
                  outHigh = isHighA && isHighB; // AND
                } else if (upperIcHint.includes('74HC32')) {
                  outHigh = isHighA || isHighB; // OR
                } else if (upperIcHint.includes('74HC86')) {
                  outHigh = isHighA !== isHighB; // XOR
                }

                nodeVoltages[targetNode] = outHigh ? vcc : gnd;
              } else {
                nodeVoltages[targetNode] = 0.0;
              }
              if (outNet) {
                fixedNodes.add(outNet);
              }
            }
          }
        } else if (comp.type === 'IC_L293D' || comp.type === 'DRIVER_L298N') {
          // Dual Full-Bridge Motor Driver (L293D DIP-16 & L298N Module)
          const isL293 = comp.type === 'IC_L293D';
          const vccLogicPin = this.netMap.get(`${comp.id}:${isL293 ? '16' : 'vcc'}`);
          const vccMotorPin = this.netMap.get(`${comp.id}:${isL293 ? '8' : 'vs'}`);
          const gndPin =
            this.netMap.get(`${comp.id}:${isL293 ? '4' : 'gnd'}`) ||
            this.netMap.get(`${comp.id}:5`) ||
            this.netMap.get(`${comp.id}:12`) ||
            this.netMap.get(`${comp.id}:13`);
          const vLogic = vccLogicPin ? (nodeVoltages[vccLogicPin] || 0) : 0.0;
          const vMotor = vccMotorPin ? (nodeVoltages[vccMotorPin] || 0) : 0.0;
          const vGnd = gndPin ? (nodeVoltages[gndPin] || 0) : 0;
          const driverPowered =
            vLogic - vGnd >= 2.0 &&
            this.isNetExternallyConnected(comp.id, vccLogicPin) &&
            this.isNetExternallyConnected(comp.id, gndPin);
          const enA = this.netMap.get(`${comp.id}:${isL293 ? '1' : 'ena'}`);
          const enB = this.netMap.get(`${comp.id}:${isL293 ? '9' : 'enb'}`) || this.netMap.get(`${comp.id}:ena`);
          const enAHigh = !enA || (nodeVoltages[enA] || 0) >= vGnd + 2.0;
          const enBHigh = !enB || (nodeVoltages[enB] || 0) >= vGnd + 2.0;
          const driveHalfBridge = (inPinId: string, outPinId: string, enabled: boolean) => {
            if (!enabled) return;
            const inNet = this.netMap.get(`${comp.id}:${inPinId}`);
            const outNet = this.netMap.get(`${comp.id}:${outPinId}`);
            if (!outNet || !driverPowered) return;
            const inHigh = inNet ? (nodeVoltages[inNet] || 0) >= vGnd + 2.0 : false;
            const effMotorV = this.isNetExternallyConnected(comp.id, vccMotorPin) ? vMotor : vLogic;
            const targetV = inHigh ? Math.max(vGnd, effMotorV - 1.2) : vGnd;
            const gOut = 1.0; // ~1 ohm H-bridge output impedance
            sumGV[outNet] += gOut * targetV;
            sumG[outNet] += gOut;
          };
          if (isL293) {
            driveHalfBridge('2', '3', enAHigh);
            driveHalfBridge('7', '6', enAHigh);
            driveHalfBridge('10', '11', enBHigh);
            driveHalfBridge('15', '14', enBHigh);
          } else {
            driveHalfBridge('in1', 'out1', enAHigh);
            driveHalfBridge('in2', 'out2', enAHigh);
            driveHalfBridge('in3', 'out3', enBHigh);
            driveHalfBridge('in4', 'out4', enBHigh);
          }
        } else if (comp.type === 'IC_ULN2003') {
          // 7-Ch Darlington Open-Collector Sink Array (DIP-16): 1..7 Inputs -> 16..10 Sink to Pin 8 (COM_E/GND)
          const gndPin = this.netMap.get(`${comp.id}:8`) || this.netMap.get(`${comp.id}:gnd`);
          const gndConnected = this.isNetExternallyConnected(comp.id, gndPin);
          const vGnd = gndPin ? (nodeVoltages[gndPin] || 0) : 0;
          if (gndConnected) {
            for (let ch = 1; ch <= 7; ch++) {
              const inNet = this.netMap.get(`${comp.id}:${ch}`);
              const outNet = this.netMap.get(`${comp.id}:${17 - ch}`);
              if (inNet && outNet && (nodeVoltages[inNet] || 0) >= vGnd + 1.8) {
                const gSink = 1.0;
                sumGV[outNet] += gSink * (vGnd + 0.7);
                sumG[outNet] += gSink;
              }
            }
          }
        } else if (comp.type === 'TRANSISTOR_ARRAY') {
          const arrEval = evaluateTransistorArray(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          for (const br of arrEval.branches) {
            stampBranch(br.a, br.b, br.g, br.iBtoA ?? 0);
          }
        } else if (comp.type === 'DRIVER_IR2104') {
          const vccPin = this.netMap.get(`${comp.id}:vcc`);
          const comPin = this.netMap.get(`${comp.id}:com`);
          const inPin = this.netMap.get(`${comp.id}:in`);
          const sdPin = this.netMap.get(`${comp.id}:sd`);
          const hoPin = this.netMap.get(`${comp.id}:ho`);
          const loPin = this.netMap.get(`${comp.id}:lo`);
          const vsPin = this.netMap.get(`${comp.id}:vs`);
          const vcc = vccPin ? (nodeVoltages[vccPin] || 0) : 0;
          const com = comPin ? (nodeVoltages[comPin] || 0) : 0;
          const vs = vsPin ? (nodeVoltages[vsPin] || 0) : 0;
          const sdHigh = !sdPin || (nodeVoltages[sdPin] || 0) >= com + 2.0;
          const inHigh = inPin ? (nodeVoltages[inPin] || 0) >= com + 2.0 : false;
          if (vcc - com >= 5.0 && sdHigh) {
            if (hoPin && !fixedNodes.has(hoPin)) {
              nodeVoltages[hoPin] = inHigh ? vs + (vcc - com) : vs;
              fixedNodes.add(hoPin);
            }
            if (loPin && !fixedNodes.has(loPin)) {
              nodeVoltages[loPin] = inHigh ? com : vcc;
              fixedNodes.add(loPin);
            }
          }
        } else if (comp.type === 'LOGIC_74HC595') {
          // 8-Bit Shift Register (DIP-16)
          const vccPin = this.netMap.get(`${comp.id}:16`);
          const gndPin = this.netMap.get(`${comp.id}:8`);
          const vcc = vccPin ? (nodeVoltages[vccPin] ?? 0) : 0;
          const gnd = gndPin ? (nodeVoltages[gndPin] ?? 0) : 0;
          const powered =
            vcc - gnd >= 2.0 &&
            this.isNetExternallyConnected(comp.id, vccPin) &&
            this.isNetExternallyConnected(comp.id, gndPin);
          const thresh = gnd + (vcc - gnd) * 0.5;
          let st = this.digitalIcStates.get(comp.id);
          if (!st) {
            st = { lastClk: false, lastClk2: false, shiftReg: 0, latchReg: 0, counter: 0, q1: false, q2: false };
            this.digitalIcStates.set(comp.id, st);
          }
          if (!powered) {
            st.shiftReg = 0;
            st.latchReg = 0;
            st.lastClk = false;
            st.lastClk2 = false;
          } else if (iter === 0) {
            const srClrPin = this.netMap.get(`${comp.id}:10`);
            const srClkPin = this.netMap.get(`${comp.id}:11`);
            const rClkPin = this.netMap.get(`${comp.id}:12`);
            const serPin = this.netMap.get(`${comp.id}:14`);
            const srClrHigh = !srClrPin || (nodeVoltages[srClrPin] ?? vcc) >= thresh;
            const srClkHigh = srClkPin ? (nodeVoltages[srClkPin] ?? 0) >= thresh : false;
            const rClkHigh = rClkPin ? (nodeVoltages[rClkPin] ?? 0) >= thresh : false;
            const serBit = serPin && (nodeVoltages[serPin] ?? 0) >= thresh ? 1 : 0;
            if (!srClrHigh) st.shiftReg = 0;
            else if (!st.lastClk && srClkHigh) st.shiftReg = ((st.shiftReg << 1) | serBit) & 0xff;
            if (!st.lastClk2 && rClkHigh) st.latchReg = st.shiftReg;
            st.lastClk = srClkHigh;
            st.lastClk2 = rClkHigh;
          }
          const oePin = this.netMap.get(`${comp.id}:13`);
          const oeActive = !oePin || (nodeVoltages[oePin] ?? 0) < thresh;
          const qPinMap: Array<[string, number]> = [
            ['15', 0], ['1', 1], ['2', 2], ['3', 3],
            ['4', 4], ['5', 5], ['6', 6], ['7', 7],
          ];
          if (oeActive) {
            for (const [pId, bit] of qPinMap) {
              const outNet = this.netMap.get(`${comp.id}:${pId}`);
              if (outNet && !fixedNodes.has(outNet)) {
                nodeVoltages[outNet] = powered && ((st.latchReg >> bit) & 1) ? vcc : gnd;
                fixedNodes.add(outNet);
              }
            }
          }
          const qhPrimeNet = this.netMap.get(`${comp.id}:9`);
          if (qhPrimeNet && !fixedNodes.has(qhPrimeNet)) {
            nodeVoltages[qhPrimeNet] = powered && ((st.shiftReg >> 7) & 1) ? vcc : gnd;
            fixedNodes.add(qhPrimeNet);
          }
        } else if (comp.type === 'LOGIC_CD4017') {
          // 10-Stage Johnson Decade Counter (DIP-16)
          const vddPin = this.netMap.get(`${comp.id}:16`);
          const gndPin = this.netMap.get(`${comp.id}:8`);
          const vcc = vddPin ? (nodeVoltages[vddPin] ?? 0) : 0;
          const gnd = gndPin ? (nodeVoltages[gndPin] ?? 0) : 0;
          const powered =
            vcc - gnd >= 2.0 &&
            this.isNetExternallyConnected(comp.id, vddPin) &&
            this.isNetExternallyConnected(comp.id, gndPin);
          const thresh = gnd + (vcc - gnd) * 0.5;
          let st = this.digitalIcStates.get(comp.id);
          if (!st) {
            st = { lastClk: false, lastClk2: false, shiftReg: 0, latchReg: 0, counter: 0, q1: false, q2: false };
            this.digitalIcStates.set(comp.id, st);
          }
          if (!powered) {
            st.counter = 0;
            st.lastClk = false;
          } else if (iter === 0) {
            const rstPin = this.netMap.get(`${comp.id}:15`);
            const enPin = this.netMap.get(`${comp.id}:13`);
            const clkPin = this.netMap.get(`${comp.id}:14`);
            const rstHigh = rstPin ? (nodeVoltages[rstPin] ?? 0) >= thresh : false;
            const enLow = !enPin || (nodeVoltages[enPin] ?? 0) < thresh;
            const clkHigh = clkPin ? (nodeVoltages[clkPin] ?? 0) >= thresh : false;
            if (rstHigh) st.counter = 0;
            else if (enLow && !st.lastClk && clkHigh) st.counter = (st.counter + 1) % 10;
            st.lastClk = clkHigh;
          }
          const qMap: Record<number, string> = { 0: '3', 1: '2', 2: '4', 3: '7', 4: '10', 5: '1', 6: '5', 7: '6', 8: '9', 9: '11' };
          for (let i = 0; i < 10; i++) {
            const outNet = this.netMap.get(`${comp.id}:${qMap[i]}`);
            if (outNet && !fixedNodes.has(outNet)) {
              nodeVoltages[outNet] = powered && st.counter === i ? vcc : gnd;
              fixedNodes.add(outNet);
            }
          }
          const coNet = this.netMap.get(`${comp.id}:12`);
          if (coNet && !fixedNodes.has(coNet)) {
            nodeVoltages[coNet] = powered && st.counter < 5 ? vcc : gnd;
            fixedNodes.add(coNet);
          }
        } else if (comp.type === 'LOGIC_74HC74') {
          // Dual D-Type Positive-Edge Flip-Flop (DIP-14)
          const vccPin = this.netMap.get(`${comp.id}:14`);
          const gndPin = this.netMap.get(`${comp.id}:7`);
          const vcc = vccPin ? (nodeVoltages[vccPin] ?? 0) : 0;
          const gnd = gndPin ? (nodeVoltages[gndPin] ?? 0) : 0;
          const powered =
            vcc - gnd >= 2.0 &&
            this.isNetExternallyConnected(comp.id, vccPin) &&
            this.isNetExternallyConnected(comp.id, gndPin);
          const thresh = gnd + (vcc - gnd) * 0.5;
          let st = this.digitalIcStates.get(comp.id);
          if (!st) {
            st = { lastClk: false, lastClk2: false, shiftReg: 0, latchReg: 0, counter: 0, q1: false, q2: false };
            this.digitalIcStates.set(comp.id, st);
          }
          if (!powered) {
            st.q1 = false;
            st.q2 = false;
            st.lastClk = false;
            st.lastClk2 = false;
          } else if (iter === 0) {
            const clr1 = this.netMap.get(`${comp.id}:1`);
            const pre1 = this.netMap.get(`${comp.id}:4`);
            const d1 = this.netMap.get(`${comp.id}:2`);
            const clk1 = this.netMap.get(`${comp.id}:3`);
            const clrLow1 = clr1 ? (nodeVoltages[clr1] ?? vcc) < thresh : false;
            const preLow1 = pre1 ? (nodeVoltages[pre1] ?? vcc) < thresh : false;
            const clk1High = clk1 ? (nodeVoltages[clk1] ?? 0) >= thresh : false;
            if (clrLow1 && !preLow1) st.q1 = false;
            else if (preLow1 && !clrLow1) st.q1 = true;
            else if (!st.lastClk && clk1High) st.q1 = d1 ? (nodeVoltages[d1] ?? 0) >= thresh : false;
            st.lastClk = clk1High;
          }
          const q1Net = this.netMap.get(`${comp.id}:5`);
          const q1BarNet = this.netMap.get(`${comp.id}:6`);
          if (q1Net && !fixedNodes.has(q1Net)) {
            nodeVoltages[q1Net] = powered && st.q1 ? vcc : gnd;
            fixedNodes.add(q1Net);
          }
          if (q1BarNet && !fixedNodes.has(q1BarNet)) {
            nodeVoltages[q1BarNet] = powered && !st.q1 ? vcc : gnd;
            fixedNodes.add(q1BarNet);
          }
        } else if (isMixedOrDigitalIcType(comp)) {
          const icEval = evaluateMixedOrDigitalIc(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (icEval.isPowered && icEval.vccNet && icEval.gndNet && icEval.vccNet !== icEval.gndNet) {
            stampBranch(icEval.vccNet, icEval.gndNet, Math.max(1.0 / 5000.0, icEval.supplyConductance));
          }
          if (icEval.isPowered && icEval.vccbNet && icEval.gndNet && icEval.vccbNet !== icEval.gndNet) {
            stampBranch(icEval.vccbNet, icEval.gndNet, 1.0 / 10000.0);
          }
          for (const target of icEval.outputTargets) {
            nodeVoltages[target.net] = target.voltage;
            fixedNodes.add(target.net);
          }
        } else if (comp.type === 'TIMER_555' || comp.type === 'TIMER_IC') {
          // NE555 Timer Simulation
          const vccPin = this.netMap.get(`${comp.id}:8`);
          const gndPin = this.netMap.get(`${comp.id}:1`);
          const trigPin = this.netMap.get(`${comp.id}:2`);
          const outPin = this.netMap.get(`${comp.id}:3`);
          const resetPin = this.netMap.get(`${comp.id}:4`) || this.netMap.get(`${comp.id}:reset`) || this.netMap.get(`${comp.id}:rst`);
          const threshPin = this.netMap.get(`${comp.id}:6`);
          const dischPin = this.netMap.get(`${comp.id}:7`);
          const ctrlPin = this.netMap.get(`${comp.id}:5`) || this.netMap.get(`${comp.id}:ctrl`) || this.netMap.get(`${comp.id}:cv`);

          const vcc = vccPin ? (nodeVoltages[vccPin] ?? 0.0) : 0.0;
          const gnd = gndPin ? (nodeVoltages[gndPin] ?? 0.0) : 0.0;
          const vSpan = vcc - gnd;
          if (this.burnedComponents.has(comp.id)) {
            // Burned out IC: non-functional
            continue;
          }

          if (vSpan > 16.0) {
            // Overvoltage destruction: Absolute Maximum Rating exceeded!
            this.burnedComponents.add(comp.id);
            const reason = `FAULT: ${comp.label || 'NE555'} burned out (Supply voltage ${vSpan.toFixed(1)}V exceeded 16V max rating).`;
            this.burnFaultReasons.set(comp.id, reason);
            this.recordedFaults.push({
              compId: comp.id,
              compLabel: comp.label || 'NE555',
              type: 'OVERVOLTAGE',
              message: reason,
              timestamp: Date.now(),
            });
            continue;
          }

          const vccConn = this.isNetExternallyConnected(comp.id, vccPin);
          const gndConn = this.isNetExternallyConnected(comp.id, gndPin);
          if (!vccConn || !gndConn) {
            // Disconnected NE555 supply/ground: immediately reset flip-flop state and force outputs low
            this.timer555State.set(comp.id, { flipFlop: false, outV: 0 });
            if (outPin && !fixedNodes.has(outPin)) {
              nodeVoltages[outPin] = 0.0;
              fixedNodes.add(outPin);
            }
            continue;
          }
          if (vSpan < 4.5) {
            // On iter=0, Norton/Thevenin batteries (e.g. bat1 with internalResistance) have not yet converged vccPin;
            // wait 1 iteration before evaluating UVLO so flipFlop hysteresis is preserved and outPin is never locked at 0V.
            if (iter === 0) continue;
            this.timer555State.set(comp.id, { flipFlop: false, outV: 0 });
            if (outPin && !fixedNodes.has(outPin)) {
              sumG[outPin] += 0.1;
            }
            continue;
          }

          // NE555 Quiescent supply current (~3mA @ 9V) between VCC (Pin 8) and GND (Pin 1)
          if (vccPin && gndPin && vccPin !== gndPin) {
            const gQ555 = 1.0 / 3000.0;
            stampBranch(vccPin, gndPin, gQ555);
          }

          // NE555 Internal 5k-5k-5k Divider (Pin 5 CTRL voltage)
          if (ctrlPin && !fixedNodes.has(ctrlPin)) {
            const g5k = 1.0 / 5000.0;
            const g10k = 1.0 / 10000.0;
            stampBranch(ctrlPin, vccPin, g5k);
            stampBranch(ctrlPin, gndPin, g10k);
          }

          const upperThresh = ctrlPin && nodeVoltages[ctrlPin] !== undefined
            ? nodeVoltages[ctrlPin]
            : gnd + (2 / 3) * vSpan;
          const lowerThresh = gnd + (upperThresh - gnd) * 0.5;

          const vTrig = trigPin ? (nodeVoltages[trigPin] ?? 0) : vcc;
          const vThresh = threshPin ? (nodeVoltages[threshPin] ?? 0) : 0;

          let state = this.timer555State.get(comp.id);
          if (!state) {
            state = { flipFlop: false, outV: 0 };
            this.timer555State.set(comp.id, state);
          }

          if (useExactMna ? iter >= 1 : iter > 5) {
            const oldFlipFlop = state.flipFlop;
            if (resetPin && (nodeVoltages[resetPin] ?? vcc) < gnd + 0.7) {
              state.flipFlop = false;
            } else if (vTrig <= lowerThresh) {
              state.flipFlop = true;
            } else if (vThresh >= upperThresh) {
              state.flipFlop = false;
            }
            if (state.flipFlop !== oldFlipFlop) {
              stateChanged = true;
            }
          }

          // Real bipolar NE555 output stage drops ~1.4V from Vcc when high (~7.6V at 9V Vcc)
          state.outV = state.flipFlop ? (vcc - 1.4) : (gnd + 0.1);

          if (outPin && !fixedNodes.has(outPin)) {
            sumGV[outPin] += 0.1 * state.outV;
            sumG[outPin] += 0.1;
          }
          if (dischPin && !state.flipFlop && !fixedNodes.has(dischPin)) {
            stampBranch(dischPin, gndPin, 0.1, 0.1 * 0.05);
          }
        } else if (isTaxonomyProgrammableCore(comp)) {
          const coreEval = evaluateTaxonomyProgrammableCore(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (coreEval.isPowered && coreEval.vccNet && coreEval.gndNet && coreEval.supplyConductance > 0) {
            stampBranch(coreEval.vccNet, coreEval.gndNet, coreEval.supplyConductance);
          }
        } else if (comp.category25Id === 'microcontrollers_processors' || comp.type.startsWith('MCU_') || comp.type.startsWith('MPU_') || comp.type === 'WIRELESS_MCU' || comp.type === 'DSC' || comp.type === 'DSP' || comp.type === 'GPU_NPU' || comp.type === 'CPLD' || comp.type === 'FPGA' || comp.type === 'SOC_FPGA') {
          // Safe additive quiescent & power rail bias for MCU/DSP/MPU/FPGA components (fallback after specific handlers)
          const vccPin = this.netMap.get(`${comp.id}:VCC`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:VDD`);
          const gndPin = this.netMap.get(`${comp.id}:GND`) || this.netMap.get(`${comp.id}:VSS`);
          if (vccPin && gndPin && vccPin !== gndPin) {
            stampBranch(vccPin, gndPin, 1.0 / 10000);
          }
        } else if (resolveSolverFamily(comp) === 'DISPLAY_7SEG') {
          const topo = resolveSevenSegmentTopology(comp, this.netMap);
          const connectedComs = topo.comNets.filter((n) => this.isNetExternallyConnected(comp.id, n));
          for (let ci = 1; ci < connectedComs.length; ci++) {
            stampBranch(connectedComs[0], connectedComs[ci], 100.0);
          }
          const comNet = connectedComs[0];
          if (comNet) {
            const vCom = nodeVoltages[comNet] || 0;
            const rSeg = 30.0;
            for (const segNet of Object.values(topo.segmentNets)) {
              if (!segNet || segNet === comNet || !this.isNetExternallyConnected(comp.id, segNet)) continue;
              const vSeg = nodeVoltages[segNet] || 0;
              const vDrop = topo.isCommonAnode ? vCom - vSeg : vSeg - vCom;
              if (vDrop > topo.vf) {
                const gSeg = 1.0 / rSeg;
                if (topo.isCommonAnode) {
                  stampBranch(comNet, segNet, gSeg, gSeg * topo.vf);
                } else {
                  stampBranch(segNet, comNet, gSeg, gSeg * topo.vf);
                }
              } else {
                stampBranch(comNet, segNet, 1e-6);
              }
            }
          }
        } else if (isTaxonomyDisplay(comp)) {
          const dispEval = evaluateTaxonomyDisplay(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (
            dispEval.vccNet &&
            dispEval.gndNet &&
            dispEval.vccNet !== dispEval.gndNet &&
            this.isNetExternallyConnected(comp.id, dispEval.vccNet) &&
            this.isNetExternallyConnected(comp.id, dispEval.gndNet)
          ) {
            stampBranch(dispEval.vccNet, dispEval.gndNet, Math.max(1.0 / 20000, dispEval.logicConductance));
          }
          if (
            dispEval.backlightAnodeNet &&
            dispEval.backlightCathodeNet &&
            this.isNetExternallyConnected(comp.id, dispEval.backlightAnodeNet) &&
            this.isNetExternallyConnected(comp.id, dispEval.backlightCathodeNet)
          ) {
            if (dispEval.blDropV >= 1.8) {
              const gBl = 1.0 / 60.0;
              stampBranch(dispEval.backlightAnodeNet, dispEval.backlightCathodeNet, gBl, gBl * 1.8);
            } else {
              stampBranch(dispEval.backlightAnodeNet, dispEval.backlightCathodeNet, 1e-6);
            }
          }
          if (
            dispEval.blPinNet &&
            dispEval.gndNet &&
            dispEval.blPinNet !== dispEval.gndNet &&
            this.isNetExternallyConnected(comp.id, dispEval.blPinNet)
          ) {
            stampBranch(dispEval.blPinNet, dispEval.gndNet, 1.0 / 100000.0);
          }
        } else if (isMechanicalMetadataEntry(comp)) {
          // Purely mechanical/optical/spec metadata entries: never inject active electrical conduction
        } else if (comp.type === 'TOUCH_PANEL') {
          const touchEval = evaluateTouchPanel(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (touchEval.vccNet && touchEval.gndNet && touchEval.vccNet !== touchEval.gndNet && this.isNetExternallyConnected(comp.id, touchEval.vccNet) && this.isNetExternallyConnected(comp.id, touchEval.gndNet)) {
            stampBranch(touchEval.vccNet, touchEval.gndNet, touchEval.supplyConductance);
          }
        } else if (comp.type === 'DISPLAY_ACCESSORY' && Number(comp.parameters?.rOhm) > 0) {
          const rTrim = Math.max(10, Number(comp.parameters!.rOhm));
          const pA = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:a`);
          const pK = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:k`);
          if (pA && pK && pA !== pK && this.isNetExternallyConnected(comp.id, pA) && this.isNetExternallyConnected(comp.id, pK)) {
            stampBranch(pA, pK, 1.0 / rTrim);
          }
        } else if (comp.type === 'ANTENNA_24GHZ' || comp.type.startsWith('ANTENNA_')) {
          const antEval = evaluateRfAntenna(comp, this.netMap, (net) => this.isNetExternallyConnected(comp.id, net));
          if (antEval.sigNet && antEval.gndNet && antEval.sigNet !== antEval.gndNet && this.isNetExternallyConnected(comp.id, antEval.sigNet) && this.isNetExternallyConnected(comp.id, antEval.gndNet)) {
            stampBranch(antEval.sigNet, antEval.gndNet, 1e-7);
          }
        } else if (comp.type === 'CRYSTAL' || comp.type === 'CRYSTAL_RTC') {
          const p1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:xtal1`) || this.netMap.get(`${comp.id}:x1`);
          const p2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:xtal2`) || this.netMap.get(`${comp.id}:x2`);
          if (p1 && p2 && p1 !== p2 && this.isNetExternallyConnected(comp.id, p1) && this.isNetExternallyConnected(comp.id, p2)) {
            stampBranch(p1, p2, 1e-8);
          }
        } else if (comp.type === 'OPTICAL_SENSOR') {
          const optSens = evaluateOpticalSensor(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (optSens.vccNet && optSens.gndNet && optSens.vccNet !== optSens.gndNet && this.isNetExternallyConnected(comp.id, optSens.vccNet) && this.isNetExternallyConnected(comp.id, optSens.gndNet)) {
            stampBranch(optSens.vccNet, optSens.gndNet, 1.0 / 3000.0);
          }
          if (optSens.ledANet && optSens.ledKNet && optSens.ledANet !== optSens.ledKNet && this.isNetExternallyConnected(comp.id, optSens.ledANet) && this.isNetExternallyConnected(comp.id, optSens.ledKNet)) {
            if (optSens.ledForward) {
              const gLed = 1.0 / 30.0;
              stampBranch(optSens.ledANet, optSens.ledKNet, gLed, gLed * 1.2);
            } else {
              stampBranch(optSens.ledANet, optSens.ledKNet, 1e-7);
            }
          }
          if (optSens.sensCNet && optSens.sensENet && optSens.sensCNet !== optSens.sensENet && this.isNetExternallyConnected(comp.id, optSens.sensCNet) && this.isNetExternallyConnected(comp.id, optSens.sensENet)) {
            stampBranch(optSens.sensCNet, optSens.sensENet, optSens.sensConductance);
          }
          if (optSens.voNet && optSens.voTargetV !== undefined && this.isNetExternallyConnected(comp.id, optSens.voNet)) {
            nodeVoltages[optSens.voNet] = optSens.voTargetV;
            fixedNodes.add(optSens.voNet);
          }
        } else if (comp.type === 'ENCODER_OPTICAL') {
          const prevKin = this.motorKinematics.get(comp.id);
          const enc = evaluateOpticalEncoder(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net),
            prevKin?.angleDeg,
            dt,
            timeScale
          );
          if (enc.vccNet && enc.gndNet && enc.vccNet !== enc.gndNet && this.isNetExternallyConnected(comp.id, enc.vccNet) && this.isNetExternallyConnected(comp.id, enc.gndNet)) {
            stampBranch(enc.vccNet, enc.gndNet, 1.0 / 2000.0);
          }
          for (const [net, bit] of [[enc.aNet, enc.a], [enc.bNet, enc.b], [enc.zNet, enc.z]] as Array<[string | undefined, 0 | 1]>) {
            if (net && this.isNetExternallyConnected(comp.id, net)) {
              nodeVoltages[net] = enc.isPowered ? (bit ? enc.vVcc : enc.vGnd) : 0;
              fixedNodes.add(net);
            }
          }
        } else if (comp.type === 'OPTICAL_TRANSCEIVER') {
          const optEval = evaluateOpticalTransceiver(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (optEval.txA && optEval.txK && optEval.txA !== optEval.txK && this.isNetExternallyConnected(comp.id, optEval.txA) && this.isNetExternallyConnected(comp.id, optEval.txK)) {
            if (optEval.txDropV >= 1.2) {
              const gTx = 1.0 / 25.0;
              stampBranch(optEval.txA, optEval.txK, gTx, gTx * 1.2);
            } else {
              stampBranch(optEval.txA, optEval.txK, 1e-7);
            }
          }
          if (optEval.vccNet && optEval.gndNet && optEval.vccNet !== optEval.gndNet && this.isNetExternallyConnected(comp.id, optEval.vccNet) && this.isNetExternallyConnected(comp.id, optEval.gndNet)) {
            stampBranch(optEval.vccNet, optEval.gndNet, 1.0 / 2000.0);
          }
          if (optEval.rxC && optEval.rxE && optEval.rxC !== optEval.rxE && this.isNetExternallyConnected(comp.id, optEval.rxC) && this.isNetExternallyConnected(comp.id, optEval.rxE)) {
            stampBranch(optEval.rxC, optEval.rxE, optEval.txActive ? 1.0 / 50.0 : 1e-8);
          }
        } else if (comp.type === 'MODULE_WIFI_ESP01' || comp.type === 'MODULE_ESP01') {
          const wifiEval = evaluateWifiEsp01(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          if (wifiEval.vccNet && wifiEval.gndNet && wifiEval.vccNet !== wifiEval.gndNet && this.isNetExternallyConnected(comp.id, wifiEval.vccNet) && this.isNetExternallyConnected(comp.id, wifiEval.gndNet)) {
            stampBranch(wifiEval.vccNet, wifiEval.gndNet, wifiEval.enabled ? 1.0 / 150.0 : 1.0 / 50000.0);
          }
        } else if (
          !isMechanicalMetadataEntry(comp) && (
          comp.category25Id === 'optoelectronics_displays' ||
          comp.type === 'OPTOCOUPLER' ||
          comp.type === 'SOLID_STATE_RELAY' ||
          comp.type === 'LED_DISPLAY' ||
          comp.type === 'LCD_DISPLAY' ||
          comp.type === 'TFT_DISPLAY' ||
          comp.type === 'OLED_DISPLAY' ||
          comp.type === 'LCD_1602' ||
          comp.type.startsWith('DISPLAY_') ||
          comp.type.includes('BLUETOOTH') ||
          comp.type === 'HC05' ||
          comp.type === 'HC06' ||
          comp.type.startsWith('MODULE_')
          )
        ) {
          // Safe additive quiescent & power rail bias for displays & RF modules (after LED / LED_RGB / DIODE)
          const matchNetByPin = (names: string[]) => {
            for (const key of names) {
              const kU = key.toUpperCase();
              const mp = comp.pins.find((p) => (p.id || '').toUpperCase() === kU || (p.name || '').toUpperCase() === kU);
              if (mp) {
                const net = this.netMap.get(`${comp.id}:${mp.id}`);
                if (net) return net;
              }
            }
            return undefined;
          };
          const vccPin = matchNetByPin(['VCC', 'VDD', '5V', '3V3', 'A']);
          const gndPin = matchNetByPin(['GND', 'VSS', 'K']);
          if (vccPin && gndPin && vccPin !== gndPin && this.isNetExternallyConnected(comp.id, vccPin) && this.isNetExternallyConnected(comp.id, gndPin)) {
            stampBranch(vccPin, gndPin, 1.0 / 20000);
          }
        } else if (!isTaxonomyBehavioralSensor(comp) && (comp.category25Id === 'sensors_transducers' || comp.type.startsWith('SENSOR_') || comp.type === 'SENSOR')) {
          // Safe additive quiescent bias & sensor signal evaluation for sensors and transducers
          const vccPin = this.netMap.get(`${comp.id}:VCC`) || this.netMap.get(`${comp.id}:VDD`) || this.netMap.get(`${comp.id}:E+`) || this.netMap.get(`${comp.id}:1`);
          const gndPin = this.netMap.get(`${comp.id}:GND`) || this.netMap.get(`${comp.id}:VSS`) || this.netMap.get(`${comp.id}:E-`) || this.netMap.get(`${comp.id}:3`) || this.netMap.get(`${comp.id}:2`);
          if (vccPin && gndPin && vccPin !== gndPin) {
            stampBranch(vccPin, gndPin, 1.0 / 25000);
          }
        } else if (!['RELAY_DYNAMIC', 'SWITCH_MULTI', 'KEYPAD_4X4'].includes(resolveSolverFamily(comp) || '') && (comp.category25Id === 'switches_relays_electromechanical' || comp.type.startsWith('SWITCH_') || comp.type.startsWith('RELAY_') || comp.type.startsWith('SSR_') || comp.type.startsWith('SOLENOID_') || comp.type.startsWith('BUZZER_'))) {
          // Safe additive evaluation for electromechanical switches, relays, SSRs, solenoids, buzzers (zero conduction when OPEN)
          const isClosed = comp.parameters?.closed !== false && !comp.parameters?.tripped;
          if (isClosed) {
            const gSw = 1.0 / 0.01;
            const p1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:COM`) || this.netMap.get(`${comp.id}:com`) || this.netMap.get(`${comp.id}:COIL1`) || this.netMap.get(`${comp.id}:coil1`);
            const p2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:NO`) || this.netMap.get(`${comp.id}:no`) || this.netMap.get(`${comp.id}:COIL2`) || this.netMap.get(`${comp.id}:coil2`);
            if (p1 && p2 && p1 !== p2) {
              stampBranch(p1, p2, gSw);
            }
          }
        } else if (isConnectorOrTerminalBlock(comp)) {
          const connEval = evaluateConnectorComponent(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          const gConn = comp.type === 'TERMINAL_BLOCK_FEEDTHROUGH' || comp.type === 'TERMINAL_BLOCK_MULTITIER'
            ? 1.0 / 0.015
            : connEval.conductance;
          for (const [pA, pB] of connEval.bridgedPairs) {
            stampBranch(pA, pB, gConn);
          }
        } else if (comp.type.startsWith('HEADER_') || comp.type.startsWith('TERMINAL_')) {
          if ((comp.pins?.length || 0) === 2) {
            const p1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:in`);
            const p2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:out`);
            if (p1 && p2 && p1 !== p2) {
              stampBranch(p1, p2, 1.0 / 0.015);
            }
          }
        }
      }

      // Check if any dynamically fixed IC/OpAmp/Regulator output node shifted voltage this iteration
      let fixedNodeChanged = false;
      for (const fNet of fixedNodes) {
        if (Math.abs((nodeVoltages[fNet] || 0) - (prevNodeSnapshot[fNet] || 0)) > 1e-6) {
          fixedNodeChanged = true;
          break;
        }
      }

      // KCL Nodal Solve: Exact Direct Gaussian Elimination (M <= 64) or Jacobi fallback (M > 64)
      let maxDelta = 0;
      const unknownNets: string[] = [];
      for (const net of this.nets) {
        if (!fixedNodes.has(net)) unknownNets.push(net);
      }

      if (useExactMna && unknownNets.length > 0 && unknownNets.length <= 64) {
        const m = unknownNets.length;
        const idxMap = new Map<string, number>();
        for (let i = 0; i < m; i++) idxMap.set(unknownNets[i], i);

        const stride = m + 1;
        const mat = new Float64Array(m * stride);
        for (let i = 0; i < m; i++) {
          const u = unknownNets[i];
          mat[i * stride + i] = sumG[u] || 0;
          mat[i * stride + m] = sumGV[u] || 0;
        }

        for (let bi = 0; bi < branchStamps.length; bi++) {
          const { a, b, g, iBtoA } = branchStamps[bi];
          const ia = idxMap.get(a);
          const ib = idxMap.get(b);
          if (ia !== undefined && ib !== undefined) {
            mat[ia * stride + ia] += g;
            mat[ib * stride + ib] += g;
            mat[ia * stride + ib] -= g;
            mat[ib * stride + ia] -= g;
            if (iBtoA !== 0) {
              mat[ia * stride + m] += iBtoA;
              mat[ib * stride + m] -= iBtoA;
            }
          } else if (ia !== undefined) {
            mat[ia * stride + ia] += g;
            mat[ia * stride + m] += g * (nodeVoltages[b] || 0) + iBtoA;
          } else if (ib !== undefined) {
            mat[ib * stride + ib] += g;
            mat[ib * stride + m] += g * (nodeVoltages[a] || 0) - iBtoA;
          }
        }

        // Gmin floating-island guard so disconnected rows solve cleanly to 0V without NaN
        for (let i = 0; i < m; i++) {
          if (Math.abs(mat[i * stride + i]) < 1e-12) {
            mat[i * stride + i] = 1.0;
            mat[i * stride + m] = 0.0;
          }
        }

        // Gaussian elimination with partial pivoting
        for (let col = 0; col < m; col++) {
          let pivotRow = col;
          let maxVal = Math.abs(mat[col * stride + col]);
          for (let row = col + 1; row < m; row++) {
            const v = Math.abs(mat[row * stride + col]);
            if (v > maxVal) {
              maxVal = v;
              pivotRow = row;
            }
          }
          if (pivotRow !== col) {
            for (let k = col; k <= m; k++) {
              const idx1 = col * stride + k;
              const idx2 = pivotRow * stride + k;
              const tmp = mat[idx1];
              mat[idx1] = mat[idx2];
              mat[idx2] = tmp;
            }
          }
          const pivot = mat[col * stride + col];
          if (Math.abs(pivot) < 1e-14) continue;
          for (let row = col + 1; row < m; row++) {
            const factor = mat[row * stride + col] / pivot;
            if (factor === 0) continue;
            for (let k = col + 1; k <= m; k++) {
              mat[row * stride + k] -= factor * mat[col * stride + k];
            }
            mat[row * stride + col] = 0;
          }
        }

        const sol = new Float64Array(m);
        for (let row = m - 1; row >= 0; row--) {
          let sum = mat[row * stride + m];
          for (let col = row + 1; col < m; col++) {
            sum -= mat[row * stride + col] * sol[col];
          }
          const diag = mat[row * stride + row];
          sol[row] = Math.abs(diag) > 1e-14 ? sum / diag : 0;
        }

        const dampFactor = iter >= 10 ? 0.5 : 1.0;
        for (let i = 0; i < m; i++) {
          const u = unknownNets[i];
          const oldV = nodeVoltages[u] || 0;
          const targetV = Number.isFinite(sol[i]) ? sol[i] : oldV;
          const newV = dampFactor === 1.0 ? targetV : oldV * (1.0 - dampFactor) + targetV * dampFactor;
          maxDelta = Math.max(maxDelta, Math.abs(newV - oldV));
          nodeVoltages[u] = newV;
        }
      } else {
        for (let bi = 0; bi < branchStamps.length; bi++) {
          const { a, b, g, iBtoA } = branchStamps[bi];
          const vA = nodeVoltages[a] || 0;
          const vB = nodeVoltages[b] || 0;
          sumGV[a] += g * vB + iBtoA;
          sumG[a] += g;
          sumGV[b] += g * vA - iBtoA;
          sumG[b] += g;
        }
        for (const net of unknownNets) {
          if (sumG[net] > 0) {
            const calculatedV = sumGV[net] / sumG[net];
            const oldV = nodeVoltages[net] || 0;
            const newV = oldV * 0.3 + calculatedV * 0.7;
            maxDelta = Math.max(maxDelta, Math.abs(newV - oldV));
            nodeVoltages[net] = newV;
          }
        }
      }

      if (iter >= (useExactMna ? 1 : 12) && maxDelta < 1e-6 && !stateChanged && !fixedNodeChanged) {
        break;
      }
    }

    // Purge floating/isolated nets unreachable from any active voltage source (prevents phantom residual voltage across open switches/broken wires)
    const activeVisited = new Set<string>(fixedNodes);
    const activeQueue: string[] = Array.from(fixedNodes);
    const adjNets = new Map<string, Set<string>>();
    const linkNets = (a?: string, b?: string) => {
      if (!a || !b || a === b) return;
      if (!adjNets.has(a)) adjNets.set(a, new Set());
      if (!adjNets.has(b)) adjNets.set(b, new Set());
      adjNets.get(a)!.add(b);
      adjNets.get(b)!.add(a);
    };
    for (const c of components) {
      if (this.burnedComponents.has(c.id)) continue;
      if (c.type === 'SWITCH_SPST' && c.parameters?.closed === false) continue;
      if (c.type === 'PUSHBUTTON_NO' && c.parameters?.closed !== true) continue;
      if ((c.type === 'PUSHBUTTON_NC' || c.type === 'EMERGENCY_STOP') && (c.parameters?.closed === false || c.parameters?.latched)) continue;
      if (c.type.startsWith('PROTECTION_') && (c.parameters?.tripped === true || c.parameters?.closed === false)) continue;
      if (c.type.startsWith('SWITCH_') && (c.parameters?.closed === false || c.parameters?.tripped)) continue;
      const linkFamily = resolveSolverFamily(c);
      if (c.pins.length === 2) {
        linkNets(this.netMap.get(`${c.id}:${c.pins[0].id}`), this.netMap.get(`${c.id}:${c.pins[1].id}`));
      } else if (linkFamily === 'POTENTIOMETER') {
        const { pinA, pinWiper, pinB } = getPotentiometerPins(c, this.netMap);
        linkNets(pinA, pinWiper);
        linkNets(pinWiper, pinB);
      } else if (c.type === 'TIMER_555' || c.type === 'TIMER_IC') {
        const vccP = this.netMap.get(`${c.id}:8`);
        const gndP = this.netMap.get(`${c.id}:1`);
        if (this.isNetExternallyConnected(c.id, vccP) && this.isNetExternallyConnected(c.id, gndP)) {
          linkNets(vccP, gndP);
          linkNets(vccP, this.netMap.get(`${c.id}:3`));
          linkNets(vccP, this.netMap.get(`${c.id}:5`));
          linkNets(gndP, this.netMap.get(`${c.id}:7`));
        }
      } else if (c.type === 'ACTUATOR_RGB_LED' || c.type === 'LED_RGB' || c.type === 'RGB_LED') {
        const comP = this.getRgbComPinId(c);
        const comNet = comP ? this.netMap.get(`${c.id}:${comP}`) : undefined;
        if (comP && this.isPinConnected(c, comP, wires)) {
          ['r', 'g', 'b'].forEach((ch) => {
            const pId = this.getRgbChannelPinId(c, ch as 'r' | 'g' | 'b');
            if (pId) linkNets(comNet, this.netMap.get(`${c.id}:${pId}`));
          });
        }
      } else if (c.type === 'BJT_NPN' || c.type === 'BJT_PNP' || c.type === 'TRANSISTOR_NPN' || c.type === 'TRANSISTOR_PNP' || c.type === 'TRANSISTOR') {
        const bP = this.netMap.get(`${c.id}:b`) || this.netMap.get(`${c.id}:B`) || this.netMap.get(`${c.id}:1`);
        const cP = this.netMap.get(`${c.id}:c`) || this.netMap.get(`${c.id}:C`) || this.netMap.get(`${c.id}:2`);
        const eP = this.netMap.get(`${c.id}:e`) || this.netMap.get(`${c.id}:E`) || this.netMap.get(`${c.id}:3`);
        linkNets(bP, eP);
        linkNets(cP, eP);
      } else if (c.type === 'MOSFET_N' || c.type === 'MOSFET_P' || c.type === 'JFET_N' || c.type === 'JFET_P' || c.type === 'IGBT' || c.type === 'IGBT_N') {
        const dP = this.netMap.get(`${c.id}:d`) || this.netMap.get(`${c.id}:D`) || this.netMap.get(`${c.id}:c`) || this.netMap.get(`${c.id}:C`) || this.netMap.get(`${c.id}:2`);
        const sP = this.netMap.get(`${c.id}:s`) || this.netMap.get(`${c.id}:S`) || this.netMap.get(`${c.id}:e`) || this.netMap.get(`${c.id}:E`) || this.netMap.get(`${c.id}:3`);
        linkNets(dP, sP);
      } else if (linkFamily === 'THYRISTOR_SCR' || linkFamily === 'THYRISTOR_TRIAC') {
        const p0 = this.netMap.get(`${c.id}:${c.pins[0].id}`);
        const p1 = this.netMap.get(`${c.id}:${c.pins[1].id}`);
        const p2 = c.pins[2] ? this.netMap.get(`${c.id}:${c.pins[2].id}`) : undefined;
        linkNets(p0, p1);
        linkNets(p1, p2);
      } else if (linkFamily === 'TRANSFORMER') {
        const p1 = this.netMap.get(`${c.id}:1`) || this.netMap.get(`${c.id}:p1`) || this.netMap.get(`${c.id}:pri1`);
        const p2 = this.netMap.get(`${c.id}:2`) || this.netMap.get(`${c.id}:p2`) || this.netMap.get(`${c.id}:pri2`);
        const s1 = this.netMap.get(`${c.id}:3`) || this.netMap.get(`${c.id}:s1`) || this.netMap.get(`${c.id}:sec1`);
        const s2 = this.netMap.get(`${c.id}:4`) || this.netMap.get(`${c.id}:s2`) || this.netMap.get(`${c.id}:sec2`);
        linkNets(p1, p2);
        linkNets(s1, s2);
        if (this.isNetExternallyConnected(c.id, p1) && this.isNetExternallyConnected(c.id, p2)) {
          linkNets(p1, s1);
        }
      } else if (linkFamily === 'RELAY_DYNAMIC') {
        const topo = resolveDynamicRelayTopology(c, this.netMap);
        linkNets(topo.coilA, topo.coilB);
        for (const [pA, pB] of [...topo.noPairs, ...topo.ncPairs]) {
          linkNets(pA, pB);
        }
      } else if (linkFamily === 'SWITCH_MULTI') {
        const { activePairs } = resolveSwitchThrowPairs(c, this.netMap);
        for (const [pA, pB] of activePairs) linkNets(pA, pB);
      } else if (linkFamily === 'KEYPAD_4X4') {
        for (const [rNet, cNet] of resolveKeypadActivePairs(c, this.netMap)) linkNets(rNet, cNet);
      } else if (linkFamily === 'DISPLAY_7SEG') {
        const topo = resolveSevenSegmentTopology(c, this.netMap);
        const connectedComs = topo.comNets.filter((n) => this.isNetExternallyConnected(c.id, n));
        if (connectedComs.length > 0) {
          for (let ci = 1; ci < connectedComs.length; ci++) linkNets(connectedComs[0], connectedComs[ci]);
          for (const segNet of Object.values(topo.segmentNets)) {
            if (segNet) linkNets(connectedComs[0], segNet);
          }
        }
      } else if (linkFamily === 'SERVO_3PHASE') {
        const uN = findComponentPinNet(c, this.netMap, ['u'])?.net;
        const vN = findComponentPinNet(c, this.netMap, ['v'])?.net;
        const wN = findComponentPinNet(c, this.netMap, ['w'])?.net;
        linkNets(uN, vN);
        linkNets(vN, wN);
      } else if (isVoltageRegulator(c)) {
        const inP = findComponentPinNet(c, this.netMap, ['in_pos', 'vin+', 'in', 'vin', 'vcc', 'in1', '1'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['in_neg', 'vin-', 'gnd', 'vss', 'adj', '2'])?.net;
        const outP = findComponentPinNet(c, this.netMap, ['out_pos', 'vout+', 'out', 'vout', '4', '3'])?.net;
        const outNP = findComponentPinNet(c, this.netMap, ['out_neg', 'vout-'])?.net;
        linkNets(inP, gndP);
        linkNets(gndP, outP);
        linkNets(gndP, outNP);
      } else if (isMechanicalMetadataEntry(c) || c.type === 'THERMAL_HEATSINK') {
        // Purely mechanical/thermal accessory: no electrical reachability bridge
      } else if (isConnectorOrTerminalBlock(c)) {
        for (const [pA, pB] of resolveConnectorContinuityPairs(c, this.netMap)) {
          linkNets(pA, pB);
        }
      } else if (c.type === 'ANTENNA_24GHZ' || c.type.startsWith('ANTENNA_')) {
        const antSig = findComponentPinNet(c, this.netMap, ['sig', 'rf in', 'rf_in', 'ant', '1'])?.net;
        const antGnd = findComponentPinNet(c, this.netMap, ['gnd', '2'])?.net;
        linkNets(antSig, antGnd);
      } else if (c.type === 'TOUCH_PANEL') {
        const vccP = findComponentPinNet(c, this.netMap, ['vdd', 'vcc', '5v', '3v3'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['gnd', 'vss'])?.net;
        if (vccP && gndP && this.isNetExternallyConnected(c.id, vccP) && this.isNetExternallyConnected(c.id, gndP)) {
          linkNets(vccP, gndP);
          for (const pin of c.pins || []) {
            const pNet = this.netMap.get(`${c.id}:${pin.id}`);
            if (pNet) linkNets(gndP, pNet);
          }
        }
      } else if (c.type === 'TRANSISTOR_ARRAY') {
        const gndN = findComponentPinNet(c, this.netMap, ['gnd', '8'])?.net;
        for (let ch = 1; ch <= 7; ch++) {
          const inN = findComponentPinNet(c, this.netMap, [`i${ch}`, `${ch}`])?.net;
          const outN = findComponentPinNet(c, this.netMap, [`o${ch}`, `${17 - ch}`])?.net;
          if (gndN) {
            linkNets(inN, gndN);
            linkNets(outN, gndN);
          }
        }
        for (let ch = 1; ch <= 4; ch++) {
          const bN = findComponentPinNet(c, this.netMap, [`b${ch}`])?.net;
          const cN = findComponentPinNet(c, this.netMap, [`c${ch}`])?.net;
          const eN = findComponentPinNet(c, this.netMap, [`e${ch}`])?.net;
          linkNets(bN, eN);
          linkNets(cN, eN);
          const gN = findComponentPinNet(c, this.netMap, [`g${ch}`])?.net;
          const dN = findComponentPinNet(c, this.netMap, [`d${ch}`])?.net;
          const sN = findComponentPinNet(c, this.netMap, [`s${ch}`])?.net;
          linkNets(gN, sN);
          linkNets(dN, sN);
        }
        for (const suffix of ['', '1', '2']) {
          linkNets(findComponentPinNet(c, this.netMap, [`a${suffix}`])?.net, findComponentPinNet(c, this.netMap, [`k${suffix}`])?.net);
          linkNets(findComponentPinNet(c, this.netMap, [`c${suffix}`])?.net, findComponentPinNet(c, this.netMap, [`e${suffix}`])?.net);
        }
      } else if (isTaxonomyProgrammableCore(c)) {
        const vccP = findComponentPinNet(c, this.netMap, ['vcc', 'vdd', 'vdd_9', '3v3', '5v', 'vin'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['gnd', 'vss', 'gnd_8'])?.net;
        if (vccP && gndP && this.isNetExternallyConnected(c.id, vccP) && this.isNetExternallyConnected(c.id, gndP)) {
          linkNets(vccP, gndP);
          for (const pin of c.pins || []) {
            const pNet = this.netMap.get(`${c.id}:${pin.id}`);
            if (pNet) linkNets(gndP, pNet);
          }
        }
      } else if (c.type === 'OPTICAL_SENSOR' || c.type === 'ENCODER_OPTICAL') {
        const vccP = findComponentPinNet(c, this.netMap, ['vcc', 'vdd'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['gnd', 'vss'])?.net;
        linkNets(vccP, gndP);
        for (const pin of c.pins || []) {
          const pNet = this.netMap.get(`${c.id}:${pin.id}`);
          if (gndP && pNet) linkNets(gndP, pNet);
        }
        linkNets(findComponentPinNet(c, this.netMap, ['led_a', 'a'])?.net, findComponentPinNet(c, this.netMap, ['led_k', 'k'])?.net);
        linkNets(findComponentPinNet(c, this.netMap, ['sens_c', 'c'])?.net, findComponentPinNet(c, this.netMap, ['sens_e', 'e'])?.net);
      } else if (c.type === 'OPTICAL_TRANSCEIVER') {
        const txA = findComponentPinNet(c, this.netMap, ['led_a', 'lda', 'a', 'a1'])?.net;
        const txK = findComponentPinNet(c, this.netMap, ['led_k', 'ldc_pda', 'k', 'k1'])?.net;
        const rxC = findComponentPinNet(c, this.netMap, ['sens_c', 'vo', 'c', 'c1', 'pd_k'])?.net;
        const rxE = findComponentPinNet(c, this.netMap, ['sens_e', 've', 'e', 'e1', 'gnd'])?.net;
        const vccP = findComponentPinNet(c, this.netMap, ['vcc', 'vdd'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['gnd', 'vss'])?.net;
        linkNets(txA, txK);
        linkNets(rxC, rxE);
        linkNets(vccP, gndP);
        linkNets(txK, rxE);
      } else if (
        c.type.startsWith('SENSOR_') ||
        c.type === 'HC_SR04' ||
        linkFamily === 'SERVO_PWM' ||
        c.type.startsWith('DISPLAY_') ||
        c.type === 'LCD_1602' ||
        c.type === 'MODULE_WIFI_ESP01' ||
        c.type === 'MODULE_ESP01' ||
        isTaxonomyDisplay(c)
      ) {
        const vccP =
          findComponentPinNet(c, this.netMap, ['vcc', 'vs', 'vdd', '5v', '3v3', 'vin', 'e+', 'v+'])?.net;
        const gndP =
          findComponentPinNet(c, this.netMap, ['gnd', 'vss', '0v', 'e-', 'v-'])?.net;
        if (vccP && gndP && this.isNetExternallyConnected(c.id, vccP) && this.isNetExternallyConnected(c.id, gndP)) {
          linkNets(vccP, gndP);
          for (const pin of c.pins || []) {
            const pNet = this.netMap.get(`${c.id}:${pin.id}`);
            if (pNet) linkNets(gndP, pNet);
          }
        } else if (isTaxonomyDisplay(c)) {
          const blA = findComponentPinNet(c, this.netMap, ['a', 'a1'])?.net;
          const blK = findComponentPinNet(c, this.netMap, ['k', 'k1'])?.net;
          if (blA && blK && this.isNetExternallyConnected(c.id, blA) && this.isNetExternallyConnected(c.id, blK)) {
            linkNets(blA, blK);
          }
        }
      } else if (isMixedOrDigitalIcType(c)) {
        const vccP = findComponentPinNet(c, this.netMap, ['vcc', 'vdd', 'vcca', 'vs', '14', '16', '20', '28'])?.net;
        const gndP = findComponentPinNet(c, this.netMap, ['gnd', 'vss', 'vssa', '7', '8', '10'])?.net;
        const vccbP = findComponentPinNet(c, this.netMap, ['vccb', 'hv', 'vcc2', 'vdd2'])?.net;
        if (vccP && gndP && this.isNetExternallyConnected(c.id, vccP) && this.isNetExternallyConnected(c.id, gndP)) {
          linkNets(vccP, gndP);
          if (vccbP && this.isNetExternallyConnected(c.id, vccbP)) linkNets(gndP, vccbP);
          for (const pin of c.pins || []) {
            const pNet = this.netMap.get(`${c.id}:${pin.id}`);
            if (pNet) linkNets(gndP, pNet);
          }
        } else if (!vccP && !gndP && c.pins?.length) {
          const baseNet = this.netMap.get(`${c.id}:${c.pins[0].id}`);
          for (let pi = 1; pi < c.pins.length; pi++) {
            linkNets(baseNet, this.netMap.get(`${c.id}:${c.pins[pi].id}`));
          }
        }
      } else if (
        isTaxonomyMotorOrDrive(c) ||
        c.type.startsWith('MOTOR_') ||
        c.type.startsWith('GEAR_MOTOR') ||
        c.type.startsWith('STEPPER_') ||
        c.type.startsWith('BRAKE_MOTOR')
      ) {
        const aP = findComponentPinNet(c, this.netMap, ['a_pos', 'a1', 'pos', 'p', 'u', 'u1', 'l', '1'])?.net;
        const aN = findComponentPinNet(c, this.netMap, ['a_neg', 'a2', 'neg', 'n', 'v', 'u2', '2'])?.net;
        const bP = findComponentPinNet(c, this.netMap, ['b_pos', 'b1', 'w', 'v1', '3'])?.net;
        const bN = findComponentPinNet(c, this.netMap, ['b_neg', 'b2', 'v2', '4'])?.net;
        const brkP = findComponentPinNet(c, this.netMap, ['brk_p', 'brk+', 'brake+'])?.net;
        const brkN = findComponentPinNet(c, this.netMap, ['brk_n', 'brk-', 'brake-'])?.net;
        linkNets(aP, aN);
        linkNets(bP, bN);
        linkNets(aP, bP);
        linkNets(brkP, brkN);
      }
    }
    while (activeQueue.length > 0) {
      const cur = activeQueue.shift()!;
      const nbrs = adjNets.get(cur);
      if (!nbrs) continue;
      for (const nx of nbrs) {
        if (!activeVisited.has(nx)) {
          activeVisited.add(nx);
          activeQueue.push(nx);
        }
      }
    }
    for (const net of this.nets) {
      if (!activeVisited.has(net) && net !== this.gndNetId) {
        nodeVoltages[net] = 0;
      }
    }

    // Snapshot dynamic state from previous time step before updating
    const prevCapacitorVoltages = new Map(this.capacitorVoltages);

    // Update dynamic capacitor state from solved node voltages for next time step
    for (const comp of components) {
      if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
        const pin1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`) || this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:pos`);
        const pin2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`) || this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:neg`);
        const p1Conn = this.isNetExternallyConnected(comp.id, pin1);
        const p2Conn = this.isNetExternallyConnected(comp.id, pin2);
        if (pin1 && pin2 && pin1 !== pin2 && p1Conn && p2Conn) {
          const v1 = nodeVoltages[pin1] || 0;
          const v2 = nodeVoltages[pin2] || 0;
          this.capacitorVoltages.set(comp.id, v1 - v2);
        } else if (!p1Conn && !p2Conn) {
          this.capacitorVoltages.delete(comp.id);
        }
      } else if (comp.type === 'INDUCTOR') {
        const pin1 = this.netMap.get(`${comp.id}:1`);
        const pin2 = this.netMap.get(`${comp.id}:2`);
        const p1Conn = this.isNetExternallyConnected(comp.id, pin1);
        const p2Conn = this.isNetExternallyConnected(comp.id, pin2);
        if (pin1 && pin2 && pin1 !== pin2 && p1Conn && p2Conn) {
          const lVal = Math.max(Number(comp.parameters?.inductance ?? 0.01), 0.000001);
          const gEq = dt / lVal;
          const prevIl = this.inductorCurrents.get(comp.id) ?? 0;
          const v1 = nodeVoltages[pin1] || 0;
          const v2 = nodeVoltages[pin2] || 0;
          const newIl = prevIl + (v1 - v2) * gEq;
          this.inductorCurrents.set(comp.id, newIl * 0.999);
        } else {
          this.inductorCurrents.set(comp.id, 0);
        }
      }
    }

    // 3. Compute Detailed Component Telemetry
    const componentStates: SolverStepResult['componentStates'] = {};

    for (const comp of components) {
      let status: 'NORMAL' | 'WARNING' | 'BURNED' = this.burnedComponents.has(comp.id) ? 'BURNED' : 'NORMAL';
      let faultState: 'NORMAL' | 'WARNING' | 'BURNED' = status;
      let burned = this.burnedComponents.has(comp.id);
      let isBurnedOut = burned;
      let thermalStress = burned ? 1.5 : 0;
      let fault = this.burnFaultReasons.get(comp.id);
      let brightness = 0;

      if (resolveSolverFamily(comp) === 'POTENTIOMETER') {
        const { pinA, pinWiper, pinB } = getPotentiometerPins(comp, this.netMap);
        const vA = pinA ? (nodeVoltages[pinA] || 0) : 0;
        const vWiper = pinWiper ? (nodeVoltages[pinWiper] || 0) : 0;
        const vB = pinB ? (nodeVoltages[pinB] || 0) : 0;

        const rTotal = Math.max(Number(comp.parameters?.resistance ?? 10000), 1.0);
        const alpha = resolvePotentiometerWiperAlpha(comp);
        const r1 = Math.max(rTotal * alpha, 0.01);
        const r2 = Math.max(rTotal * (1.0 - alpha), 0.01);

        const iA_W = (vA - vWiper) / r1;
        const iW_B = (vWiper - vB) / r2;
        const totalCurrent = Math.max(Math.abs(iA_W), Math.abs(iW_B));

        // Output wiper voltage relative to Terminal A (0% reference)
        const vDiff = pinWiper && pinA ? vWiper - vA : vB - vA;

        componentStates[comp.id] = {
          voltage: Math.round(vDiff * 1000) / 1000,
          current: Math.round(totalCurrent * 100000) / 100000,
          on: Math.abs(vA - vB) > 0.01 || Math.abs(vWiper - vB) > 0.01,
          status,
          faultState,
          burned,
          isBurnedOut,
          thermalStress,
          fault,
        };
        continue;
      }

      if (comp.type === 'THERMAL_HEATSINK') {
        const hsEval = evaluateThermalHeatsink(comp);
        componentStates[comp.id] = {
          voltage: 0,
          current: 0,
          on: false,
          pwrLed: false,
          passiveMetaState: hsEval.passiveMetaState,
          brightness: 0,
          status,
          faultState,
          burned,
          isBurnedOut,
          thermalStress,
          fault,
        };
        continue;
      }

      if (isMechanicalMetadataEntry(comp)) {
        componentStates[comp.id] = {
          voltage: 0,
          current: 0,
          on: false,
          pwrLed: false,
          passiveMetaState: { kind: 'MECHANICAL_SPEC', isMechanicalOnly: true },
          brightness: 0,
          status,
          faultState,
          burned,
          isBurnedOut,
          thermalStress,
          fault,
        };
        continue;
      }

      if (comp.pins.length >= 2) {
        const netA = this.netMap.get(`${comp.id}:${comp.pins[0].id}`);
        const netB = this.netMap.get(`${comp.id}:${comp.pins[1].id}`);
        const netAConn = this.isNetExternallyConnected(comp.id, netA);
        const netBConn = this.isNetExternallyConnected(comp.id, netB);
        const vA = netA && netAConn ? (nodeVoltages[netA] || 0) : 0;
        const vB = netB && netBConn ? (nodeVoltages[netB] || 0) : 0;
        let vDiff = netAConn && netBConn ? vA - vB : 0;

        let current = 0;
        let on = false;
        let digitalOut: number | undefined;
        let rpm: number | undefined;
        let servoAngle: number | undefined;
        let servoPulseUs: number | undefined;
        let toneHz: number | undefined;
        let lcdLines: [string, string] | undefined;
        let lcdBacklight: boolean | undefined;
        let oledFrame: number[] | undefined;
        let oledInverted: boolean | undefined;
        let oledRevision: number | undefined;
        let segments: Record<string, number> | undefined;
        let motorAngleDeg: number | undefined;
        let motorDirection: 1 | -1 | 0 | undefined;
        let brakeReleased: boolean | undefined;
        let displayState: SolverStepResult['componentStates'][string]['displayState'];
        let icState: SolverStepResult['componentStates'][string]['icState'];
        let opticalState: SolverStepResult['componentStates'][string]['opticalState'];
        let regulatorState: SolverStepResult['componentStates'][string]['regulatorState'];
        let encoderState: SolverStepResult['componentStates'][string]['encoderState'];
        let actuatorState: SolverStepResult['componentStates'][string]['actuatorState'];
        let coreState: SolverStepResult['componentStates'][string]['coreState'];
        let peltierState: SolverStepResult['componentStates'][string]['peltierState'];
        let connectorState: SolverStepResult['componentStates'][string]['connectorState'];
        let touchState: SolverStepResult['componentStates'][string]['touchState'];
        let passiveMetaState: SolverStepResult['componentStates'][string]['passiveMetaState'];

        if (comp.type === 'RESISTOR') {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else if (!netAConn || !netBConn) {
            current = 0;
            on = false;
            vDiff = 0;
          } else {
            const r = computeEffectiveResistorResistance(comp, Math.abs(vDiff));
            current = vDiff / r;
            const p = Math.abs(vDiff * current);
            const pMax = Number(comp.parameters?.powerRating ?? comp.parameters?.powerRatingW ?? comp.parameters?.ratedPower ?? 0.25);
            thermalStress = p / pMax;
            if (p > pMax) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Resistor'} burned out: ${p.toFixed(2)}W exceeded ${pMax}W rating.`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Resistor',
                type: 'OVERPOWER',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
            } else if (p > 0.8 * pMax) {
              status = 'WARNING';
              faultState = 'WARNING';
            }
          }
        } else if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else if (!netAConn || !netBConn) {
            current = 0;
            on = false;
            vDiff = 0;
          } else {
            const absVc = Math.abs(vDiff);
            const vRated = Number(comp.parameters?.voltageRating ?? comp.parameters?.voltageRatingV ?? comp.parameters?.ratedVoltage ?? comp.parameters?.ratedVoltageDc ?? 16.0);
            thermalStress = absVc / vRated;
            const isPolarized = comp.parameters?.polarized === true ||
              comp.subCategory === 'electrolytic' ||
              comp.subCategory === 'tantalum' ||
              comp.parameters?.isPolarized === true ||
              (comp.label || '').toLowerCase().includes('electrolytic') ||
              (comp.label || '').toLowerCase().includes('tantalum') ||
              (comp.value || '').toLowerCase().includes('electrolytic') ||
              (comp.value || '').toLowerCase().includes('tantalum');

            if (absVc > vRated) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Capacitor'} destroyed by dielectric breakdown (${absVc.toFixed(1)}V exceeded ${vRated}V rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Capacitor',
                type: 'OVERVOLTAGE',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
            } else if (isPolarized && vDiff < -0.5) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Electrolytic Capacitor'} destroyed by reverse polarity (${vDiff.toFixed(2)}V exceeded -0.5V reverse limit).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Electrolytic Capacitor',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
            } else {
              const cVal = comp.parameters?.capacitance ? Number(comp.parameters.capacitance) : 0.0000001;
              const prevVc = prevCapacitorVoltages.get(comp.id) ?? 0;
              const esr = Number(comp.parameters?.esr ?? comp.parameters?.esrOhm ?? 0);
              const effDt = Math.max(dt, 0.00001);
              current = esr > 0 ? (vDiff - prevVc) / (effDt / cVal + esr) : (cVal * (vDiff - prevVc)) / effDt;
              on = Math.abs(current) > 0.00001;
              if (absVc > 0.85 * vRated) {
                status = 'WARNING';
                faultState = 'WARNING';
              }
            }
          }
        } else if (comp.type === 'INDUCTOR') {
          if (!netAConn || !netBConn) {
            this.inductorCurrents.set(comp.id, 0);
            current = 0;
            on = false;
            vDiff = 0;
          } else {
            current = this.inductorCurrents.get(comp.id) ?? 0;
            on = Math.abs(current) > 0.0001;
          }
        } else if (resolveSolverFamily(comp) === 'TRANSFORMER') {
          const p1 = this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:p1`) || this.netMap.get(`${comp.id}:pri1`);
          const p2 = this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:p2`) || this.netMap.get(`${comp.id}:pri2`);
          const priConn = this.isNetExternallyConnected(comp.id, p1) && this.isNetExternallyConnected(comp.id, p2);
          vDiff = priConn && p1 && p2 ? Math.abs((nodeVoltages[p1] || 0) - (nodeVoltages[p2] || 0)) : 0;
          const rp = Math.max(Number(comp.parameters?.primaryR ?? 2.5), 0.1);
          current = priConn ? vDiff / rp : 0;
          on = priConn && vDiff > 0.5;
        } else if (isTaxonomyProtectionDevice(comp)) {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id) || 'Protection Open / Fuse Blown';
          } else {
            let r = 0.05;
            const isThermalTripped =
              comp.type === 'THERMAL_FUSE' &&
              comp.parameters?.tempC !== undefined &&
              parseNumericParam(comp.parameters.tempC, 25) >= parseNumericParam(comp.parameters?.cutoffTempC, 133);
            const isOpen = comp.parameters?.tripped === true || comp.parameters?.blown === true || comp.parameters?.closed === false || isThermalTripped;
            if (
              comp.type.startsWith('TVS') ||
              comp.type.startsWith('MOV') ||
              comp.type.startsWith('GDT') ||
              comp.type.startsWith('ESD') ||
              comp.type.startsWith('SPD') ||
              comp.type.startsWith('CROWBAR')
            ) {
              const clampV = Number(comp.parameters?.clampingVoltageV ?? comp.parameters?.breakdownVoltageV ?? 30.0);
              r = Math.abs(vDiff) > clampV ? 0.5 : 1e7;
            } else if (isOpen) {
              r = comp.type.startsWith('PPTC') ? 10000 : 1e9;
            } else if (comp.type.startsWith('PPTC')) {
              r = 0.1;
            } else if (comp.type.startsWith('INRUSH')) {
              r = Number(comp.parameters?.resistance25C ?? 10.0);
            }
            current = isOpen ? 0 : vDiff / Math.max(r, 0.001);
            on = !isOpen && Math.abs(current) > 1e-4;
            status = 'NORMAL';
            faultState = 'NORMAL';
          }
        } else if (comp.type === 'SWITCH_CHANGEOVER' || comp.type.startsWith('CHANGEOVER')) {
          const sourceSel = String(comp.parameters?.source ?? '1').toUpperCase();
          const closed = sourceSel !== '0' && sourceSel !== 'OFF' && comp.parameters?.closed !== false;
          const activePairs: Array<[string, string]> =
            sourceSel === '2'
              ? [
                  ['s2_l1', 'load_l1'],
                  ['s2_l2', 'load_l2'],
                  ['s2_l3', 'load_l3'],
                ]
              : [
                  ['s1_l1', 'load_l1'],
                  ['s1_l2', 'load_l2'],
                  ['s1_l3', 'load_l3'],
                  ['1', '2'],
                  ['3', '4'],
                  ['5', '6'],
                ];
          let maxDelta = 0;
          for (const [pA, pB] of activePairs) {
            const pinA = this.netMap.get(`${comp.id}:${pA}`);
            const pinB = this.netMap.get(`${comp.id}:${pB}`);
            if (pinA && pinB) {
              maxDelta = Math.max(maxDelta, Math.abs((nodeVoltages[pinA] || 0) - (nodeVoltages[pinB] || 0)));
            }
          }
          vDiff = maxDelta;
          on = closed;
          current = closed ? maxDelta / 0.01 : 0;
        } else if (
          !['RELAY_DYNAMIC', 'VFD_MOTOR_DRIVE', 'SOFT_STARTER_DRIVE', 'POWER_SUPPLY_REG'].includes(resolveSolverFamily(comp) || '') && (
          comp.category25Id === 'switchgear_controlgear' ||
          comp.type.startsWith('CONTACTOR') ||
          comp.type.startsWith('STARTER') ||
          comp.type.startsWith('SOFTSTARTER') ||
          (comp.type.startsWith('VFD') && comp.type !== 'VFD_DRIVE') ||
          comp.type.startsWith('ISOLATOR') ||
          comp.type.startsWith('CHANGEOVER') ||
          comp.type.startsWith('ATS') ||
          comp.type.startsWith('STS') ||
          comp.type.startsWith('CAM_SWITCH') ||
          comp.type.startsWith('SAFETY_') ||
          comp.type.startsWith('SWITCHGEAR_') ||
          (comp.templateId && comp.templateId.startsWith('swg_'))
          )
        ) {
          const coilA1 = this.netMap.get(`${comp.id}:a1`);
          const coilA2 = this.netMap.get(`${comp.id}:a2`);
          const vA1 = coilA1 ? nodeVoltages[coilA1] || 0 : 0;
          const vA2 = coilA2 ? nodeVoltages[coilA2] || 0 : 0;
          const hasCoilPins = comp.pins?.some((p) => p.id.toLowerCase() === 'a1' || p.id.toLowerCase() === 'a2');
          const isEnergized =
            Math.abs(vA1 - vA2) > 12.0 ||
            comp.parameters?.energized === true ||
            (hasCoilPins ? comp.parameters?.closed === true : comp.parameters?.closed !== false);
          on = isEnergized;
          current = isEnergized ? Math.abs(vDiff) / 0.01 : 0;
          status = 'NORMAL';
          faultState = 'NORMAL';
        } else if (
          !['RELAY_DYNAMIC', 'SWITCH_MULTI', 'KEYPAD_4X4'].includes(resolveSolverFamily(comp) || '') && (
          comp.type === 'SWITCH_SPST' ||
          comp.type.startsWith('SWITCH_') ||
          comp.type.startsWith('RELAY_') ||
          comp.type.startsWith('SSR_') ||
          comp.type.startsWith('SOLENOID_') ||
          comp.type.startsWith('BUZZER_')
          )
        ) {
          const isClosed = comp.parameters?.closed !== false && !comp.parameters?.tripped;
          const isWiredBoth = netAConn && netBConn;
          on = isClosed && isWiredBoth && Math.abs(vDiff) > 0.05;
          current = isClosed && isWiredBoth ? Math.abs(vDiff) / 0.01 : 0;
          status = 'NORMAL';
          faultState = 'NORMAL';
        } else if (
          comp.type === 'BJT_NPN' ||
          comp.type === 'BJT_PNP' ||
          comp.type === 'TRANSISTOR_NPN' ||
          comp.type === 'TRANSISTOR_PNP' ||
          comp.type === 'TRANSISTOR'
        ) {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const bjt = this.bjtCurrents.get(comp.id) ?? { ib: 0, ic: 0 };
            current = bjt.ic > 0 ? bjt.ic : bjt.ib;
            on = current > 0.0001;
            const cPin = this.netMap.get(`${comp.id}:c`) || this.netMap.get(`${comp.id}:2`);
            const ePin = this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:3`);
            const vc = cPin ? (nodeVoltages[cPin] || 0) : 0;
            const ve = ePin ? (nodeVoltages[ePin] || 0) : 0;
            const vce = Math.abs(vc - ve);
            const p = vce * current;
            const maxIc = Number(comp.parameters?.maxIc ?? 0.8);
            const maxPower = Number(comp.parameters?.maxPower ?? 0.625);
            thermalStress = Math.max(current / maxIc, p / maxPower);

            if (current > maxIc || p > maxPower) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'BJT'} destroyed (${p.toFixed(2)}W or ${(current * 1000).toFixed(0)}mA exceeded rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'BJT',
                type: current > maxIc ? 'OVERCURRENT' : 'OVERPOWER',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
            }
          }
        } else if (
          ['THYRISTOR_SCR', 'THYRISTOR_TRIAC', 'THYRISTOR_DIAC'].includes(resolveSolverFamily(comp) || '') ||
          comp.type === 'SHOCKLEY_DIODE' ||
          comp.type === 'SUS'
        ) {
          current = this.thyristorCurrents.get(comp.id) ?? 0;
          on = (this.thyristorLatched.get(comp.id) ?? false) || current > 0.0001;
        } else if (isVoltageRegulator(comp)) {
          const outMatch = findComponentPinNet(comp, this.netMap, ['out_pos', 'vout+', 'out', 'vout', '4', '3']);
          let estLoadA = 0;
          if (outMatch) {
            for (const other of components) {
              if (other.id === comp.id) continue;
              const p1 = this.netMap.get(`${other.id}:1`) || this.netMap.get(`${other.id}:a`) || this.netMap.get(`${other.id}:p`);
              const p2 = this.netMap.get(`${other.id}:2`) || this.netMap.get(`${other.id}:k`) || this.netMap.get(`${other.id}:n`);
              if (other.type === 'RESISTOR' && (p1 === outMatch.net || p2 === outMatch.net) && p1 && p2 && p1 !== p2) {
                const vOther = nodeVoltages[p1 === outMatch.net ? p2 : p1] || 0;
                const vHere = nodeVoltages[outMatch.net] || 0;
                estLoadA += Math.abs(vHere - vOther) / computeEffectiveResistorResistance(other, Math.abs(vHere - vOther));
              }
            }
          }
          const regEval = evaluateVoltageRegulator(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net),
            estLoadA
          );
          const vOutNeg = regEval.outNegNet ? (nodeVoltages[regEval.outNegNet] || 0) : regEval.vGnd;
          vDiff = Math.max(0, regEval.regulatedV - vOutNeg);
          current = regEval.vIn > 0.5 ? regEval.vIn * regEval.inputConductance : 0;
          on = regEval.inRegulation;
          regulatorState = {
            mode: regEval.mode,
            inRegulation: regEval.inRegulation,
            targetVoltageV: regEval.targetV,
            loadCurrentA: Math.round(estLoadA * 100000) / 100000,
            efficiencyPercent: Math.round(regEval.efficiency * 100),
          };
        } else if (
          comp.type === 'METER_VOLTMETER' ||
          comp.type === 'METER_MULTIMETER' ||
          comp.type.startsWith('METER_') ||
          (comp.templateId && comp.templateId.startsWith('meas_'))
        ) {
          const isAmmeter = comp.type.includes('AMMETER') || comp.type.includes('SHUNT') || comp.type.includes('CLAMP');
          const mP = this.netMap.get(`${comp.id}:pos`) || this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:red`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:in`) || netA;
          const mN = this.netMap.get(`${comp.id}:neg`) || this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:black`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:com`) || this.netMap.get(`${comp.id}:out`) || netB;
          const mConn = this.isNetExternallyConnected(comp.id, mP) && this.isNetExternallyConnected(comp.id, mN);
          vDiff = mConn && mP && mN ? (nodeVoltages[mP] || 0) - (nodeVoltages[mN] || 0) : 0;
          current = mConn ? (isAmmeter ? vDiff / 0.001 : vDiff / 10000000) : 0;
          on = mConn && (Math.abs(current) > 0.0001 || Math.abs(vDiff) > 0.05);
        } else if (resolveSolverFamily(comp) === 'SERVO_3PHASE') {
          const uNet = findComponentPinNet(comp, this.netMap, ['u'])?.net;
          const vNet = findComponentPinNet(comp, this.netMap, ['v'])?.net;
          const wNet = findComponentPinNet(comp, this.netMap, ['w'])?.net;
          const vU = uNet && this.isNetExternallyConnected(comp.id, uNet) ? (nodeVoltages[uNet] || 0) : 0;
          const vV = vNet && this.isNetExternallyConnected(comp.id, vNet) ? (nodeVoltages[vNet] || 0) : 0;
          const vW = wNet && this.isNetExternallyConnected(comp.id, wNet) ? (nodeVoltages[wNet] || 0) : 0;
          const vMag = Math.max(Math.abs(vU - vV), Math.abs(vV - vW), Math.abs(vW - vU));
          const ratedV = Number(comp.parameters?.rated_voltage ?? 220);
          const ratedI = Math.max(0.5, Number(comp.parameters?.rated_current ?? 5));
          const ratedRpm = Number(comp.parameters?.rated_speed ?? 3000);
          const rWinding = Math.max(0.5, Number(comp.parameters?.windingResistance ?? ratedV / (ratedI * 2.5)));
          vDiff = vMag;
          current = vMag / rWinding;
          on = vMag > 5.0;
          rpm = on ? Math.round((vMag / Math.max(20, ratedV)) * ratedRpm) : 0;
          const prevKin = this.motorKinematics.get(comp.id) ?? { angleDeg: Number(comp.parameters?.motorAngleDeg ?? 0) };
          motorDirection = on ? 1 : 0;
          motorAngleDeg = on
            ? ((prevKin.angleDeg + (rpm / 60) * 360 * dt * timeScale) % 360 + 360) % 360
            : prevKin.angleDeg;
          this.motorKinematics.set(comp.id, { angleDeg: motorAngleDeg });
          servoAngle = Math.round(motorAngleDeg);
        } else if (resolveSolverFamily(comp) === 'SERVO_PWM') {
          const vccNet =
            this.netMap.get(`${comp.id}:vcc`) ||
            this.netMap.get(`${comp.id}:5v`) ||
            this.netMap.get(`${comp.id}:VCC`) ||
            this.netMap.get(`${comp.id}:+`);
          const gndNet =
            this.netMap.get(`${comp.id}:gnd`) ||
            this.netMap.get(`${comp.id}:GND`) ||
            this.netMap.get(`${comp.id}:-`);
          const pwmNet =
            this.netMap.get(`${comp.id}:pwm`) ||
            this.netMap.get(`${comp.id}:sig`) ||
            this.netMap.get(`${comp.id}:s`) ||
            this.netMap.get(`${comp.id}:PWM`);

          const vccConn = this.isNetExternallyConnected(comp.id, vccNet);
          const gndConn = this.isNetExternallyConnected(comp.id, gndNet);
          const pwmConn = this.isNetExternallyConnected(comp.id, pwmNet);
          const vSupply =
            vccConn && gndConn && vccNet && gndNet
              ? (nodeVoltages[vccNet] || 0) - (nodeVoltages[gndNet] || 0)
              : 0;
          vDiff = vSupply;

          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else if (vSupply > 7.5) {
            this.burnedComponents.add(comp.id);
            burned = true;
            isBurnedOut = true;
            status = 'BURNED';
            faultState = 'BURNED';
            fault = `FAULT: ${comp.label || 'SG90 Servo'} burned out (Supply ${vSupply.toFixed(1)}V exceeded 6.0V max rating).`;
            this.burnFaultReasons.set(comp.id, fault);
            this.recordedFaults.push({
              compId: comp.id,
              compLabel: comp.label || 'SG90 Servo',
              type: 'OVERVOLTAGE',
              message: fault,
              timestamp: Date.now(),
            });
            current = 0;
            on = false;
          } else if (vSupply < -0.3) {
            this.burnedComponents.add(comp.id);
            burned = true;
            isBurnedOut = true;
            status = 'BURNED';
            faultState = 'BURNED';
            fault = `FAULT: ${comp.label || 'SG90 Servo'} damaged by reverse polarity (${vSupply.toFixed(1)}V).`;
            this.burnFaultReasons.set(comp.id, fault);
            this.recordedFaults.push({
              compId: comp.id,
              compLabel: comp.label || 'SG90 Servo',
              type: 'REVERSE_POLARITY',
              message: fault,
              timestamp: Date.now(),
            });
            current = 0;
            on = false;
          } else if (vccConn && gndConn && vSupply >= 3.0) {
            const prevAngle = this.servoAngles.get(comp.id) ?? Number(comp.parameters?.currentAngle ?? comp.parameters?.angleDeg ?? 90);
            let nextAngle = prevAngle;
            const pwmFwState = pwmNet ? netGpioStateMap.get(pwmNet) : undefined;
            const pwmDutyInfo = pwmNet ? mcuPwmNetMap.get(pwmNet) : undefined;

            if (pwmConn && pwmFwState && pwmFwState.servoAngle !== undefined) {
              nextAngle = Math.max(0, Math.min(180, pwmFwState.servoAngle));
              servoPulseUs = pwmFwState.servoPulseUs;
              on = true;
            } else if (pwmConn && pwmDutyInfo) {
              nextAngle = Math.max(0, Math.min(180, Math.round(pwmDutyInfo.duty * 180)));
              servoPulseUs = Math.round(544 + (nextAngle / 180) * (2400 - 544));
              on = true;
            } else if (pwmConn && pwmFwState && pwmFwState.mode === 'OUTPUT') {
              nextAngle = pwmFwState.value === 1 ? 180 : 0;
              servoPulseUs = pwmFwState.value === 1 ? 2400 : 544;
              on = true;
            } else if (pwmConn && pwmNet) {
              const vSig = Math.max(0, Math.min(5, (nodeVoltages[pwmNet] || 0) - (nodeVoltages[gndNet!] || 0)));
              if (vSig > 0.5) {
                nextAngle = Math.max(0, Math.min(180, Math.round((vSig / Math.max(3.3, vSupply)) * 180)));
                on = true;
              }
            }

            const moving = Math.abs(nextAngle - prevAngle) > 0.5;
            this.servoAngles.set(comp.id, nextAngle);
            servoAngle = nextAngle;
            current = vSupply / (moving ? 85.0 : 350.0);
          } else {
            on = false;
            current = 0;
            servoAngle = this.servoAngles.get(comp.id) ?? Number(comp.parameters?.currentAngle ?? comp.parameters?.angleDeg ?? 90);
          }
        } else if (comp.type === 'METER_AMMETER') {
          current = netAConn && netBConn ? vDiff / 0.001 : 0;
          on = netAConn && netBConn && Math.abs(current) > 0.0001;
        } else if (comp.type === 'LED') {
          const vf = getLedForwardVoltage(comp);
          const aPinId = comp.pins.find((p) => p.id === 'a' || p.id === 'anode' || p.id === '1' || p.name === 'A')?.id || 'a';
          const kPinId = comp.pins.find((p) => p.id === 'k' || p.id === 'cathode' || p.id === '2' || p.name === 'K')?.id || 'k';
          const isAConnected = this.isPinConnected(comp, aPinId, wires);
          const isKConnected = this.isPinConnected(comp, kPinId, wires);

          const aPin = this.netMap.get(`${comp.id}:${aPinId}`) || netA;
          const kPin = this.netMap.get(`${comp.id}:${kPinId}`) || netB;
          const vAnode = aPin && isAConnected ? (nodeVoltages[aPin] || 0) : 0;
          const vCathode = kPin && isKConnected ? (nodeVoltages[kPin] || 0) : 0;
          const forwardDrop = isAConnected && isKConnected ? vAnode - vCathode : 0;
          vDiff = forwardDrop;

          if (!isAConnected || !isKConnected) {
            current = 0;
            on = false;
            brightness = 0;
          } else if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            brightness = 0;
            status = 'BURNED';
            burned = true;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            // Check reverse breakdown: V_rev = vCathode - vAnode = -forwardDrop. Max reverse rating is 5.0V (threshold 5.5V)
            if (forwardDrop < -5.5) {
              this.burnedComponents.add(comp.id);
              burned = true;
              status = 'BURNED';
              fault = `FAULT: ${comp.label || 'LED'} destroyed by reverse breakdown (${(-forwardDrop).toFixed(1)}V exceeded 5V max reverse limit).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'LED',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
              brightness = 0;
            } else if (forwardDrop > vf) {
              const rd = 15; // 15 ohm diode forward dynamic resistance
              current = (forwardDrop - vf) / rd;

              // Max forward current rating is 30mA (0.030 A)
              if (current > 0.030) {
                this.burnedComponents.add(comp.id);
                burned = true;
                status = 'BURNED';
                const curMa = (current * 1000).toFixed(0);
                fault = `FAULT: ${comp.label || 'LED'} burned out (Current: ${curMa}mA exceeded 30mA max rating). Add a current-limiting resistor.`;
                this.burnFaultReasons.set(comp.id, fault);
                this.recordedFaults.push({
                  compId: comp.id,
                  compLabel: comp.label || 'LED',
                  type: 'OVERCURRENT',
                  message: fault,
                  timestamp: Date.now(),
                });
                current = 0;
                on = false;
                brightness = 0;
              } else {
                // Continuous proportional brightness:
                // clamp((If - I_min) / (I_nominal - I_min), 0, 1)
                // I_min = 0.5mA (0.0005A), I_nominal = 20mA (0.020A)
                const iMin = 0.0005;
                const iNom = 0.020;
                brightness = Math.max(0, Math.min(1, (current - iMin) / (iNom - iMin)));
                on = brightness > 0;
                if (current > 0.025) {
                  status = 'WARNING';
                } else {
                  status = 'NORMAL';
                }
              }
            } else {
              current = 0;
              on = false;
              brightness = 0;
            }
          }
        } else if (comp.type === 'ACTUATOR_RGB_LED' || comp.type === 'LED_RGB' || comp.type === 'RGB_LED') {
          const comPinId = this.getRgbComPinId(comp);
          const isComConnected = comPinId ? this.isPinConnected(comp, comPinId, wires) : false;

          const rPinId = this.getRgbChannelPinId(comp, 'r');
          const gPinId = this.getRgbChannelPinId(comp, 'g');
          const bPinId = this.getRgbChannelPinId(comp, 'b');

          const isRConnected = isComConnected && rPinId ? this.isPinConnected(comp, rPinId, wires) : false;
          const isGConnected = isComConnected && gPinId ? this.isPinConnected(comp, gPinId, wires) : false;
          const isBConnected = isComConnected && bPinId ? this.isPinConnected(comp, bPinId, wires) : false;

          const rPin = rPinId ? this.netMap.get(`${comp.id}:${rPinId}`) : undefined;
          const gPin = gPinId ? this.netMap.get(`${comp.id}:${gPinId}`) : undefined;
          const bPin = bPinId ? this.netMap.get(`${comp.id}:${bPinId}`) : undefined;
          const comPin = comPinId ? this.netMap.get(`${comp.id}:${comPinId}`) : undefined;
          const isCommonAnode = comp.parameters?.commonType === 'anode';

          const vCom = comPin && isComConnected ? (nodeVoltages[comPin] || 0) : 0;
          const vR = rPin && isRConnected ? (nodeVoltages[rPin] || 0) : 0;
          const vG = gPin && isGConnected ? (nodeVoltages[gPin] || 0) : 0;
          const vB = bPin && isBConnected ? (nodeVoltages[bPin] || 0) : 0;

          // Forward drop calculations:
          // For CC (Common Cathode): V_drop = V_channel - V_com
          // For CA (Common Anode): V_drop = V_com - V_channel
          const rDrop = isCommonAnode ? (vCom - vR) : (vR - vCom);
          const gDrop = isCommonAnode ? (vCom - vG) : (vG - vCom);
          const bDrop = isCommonAnode ? (vCom - vB) : (vB - vCom);

          const rVf = Number(comp.parameters?.redVf) || 2.0;
          const gVf = Number(comp.parameters?.greenVf) || 3.0;
          const bVf = Number(comp.parameters?.blueVf) || 3.2;

          let rCur = 0;
          let gCur = 0;
          let bCur = 0;
          let redBrightness = 0;
          let greenBrightness = 0;
          let blueBrightness = 0;

          if (this.burnedComponents.has(comp.id)) {
            status = 'BURNED';
            burned = true;
            fault = this.burnFaultReasons.get(comp.id);
          } else if (!isComConnected) {
            // STRICT OPEN-CIRCUIT CHECK: COM is floating/open -> strictly 0 current and 0 glow across all channels
            rCur = 0;
            gCur = 0;
            bCur = 0;
            redBrightness = 0;
            greenBrightness = 0;
            blueBrightness = 0;
            on = false;
            brightness = 0;
            current = 0;
          } else {
            const rd = 20;
            let hasPwmDrive = false;
            const resolvePwmChannelCur = (chNet: string | undefined, isConn: boolean, vf: number, dcDrop: number): number => {
              if (!isConn || !chNet) return 0;
              const pwm = this.resolveRgbPwmChannel(chNet, comPin, components, mcuPwmNetMap);
              if (pwm) {
                hasPwmDrive = true;
                const vComRef = pwm.comRefNet ? (nodeVoltages[pwm.comRefNet] || 0) : vCom;
                const iOn = isCommonAnode
                  ? (vComRef > vf ? (vComRef - vf) / (pwm.seriesOhms + rd) : 0)
                  : (pwm.logicV - vComRef > vf ? (pwm.logicV - vComRef - vf) / (pwm.seriesOhms + rd) : 0);
                return (isCommonAnode ? 1 - pwm.duty : pwm.duty) * iOn;
              }
              return dcDrop > vf ? (dcDrop - vf) / rd : 0;
            };
            // Strict forward-bias check: only conducts if forwardDrop > Vf (or active PWM pulse) and channel is connected.
            // Reverse bias (rDrop <= 0) strictly yields 0 current and 0 glow.
            rCur = resolvePwmChannelCur(rPin, isRConnected, rVf, rDrop);
            gCur = resolvePwmChannelCur(gPin, isGConnected, gVf, gDrop);
            bCur = resolvePwmChannelCur(bPin, isBConnected, bVf, bDrop);

            if (rCur > 0.035 || gCur > 0.035 || bCur > 0.035) {
              this.burnedComponents.add(comp.id);
              burned = true;
              status = 'BURNED';
              const maxCurMa = (Math.max(rCur, gCur, bCur) * 1000).toFixed(0);
              fault = `FAULT: ${comp.label || 'RGB LED'} burned out (Current: ${maxCurMa}mA exceeded 30mA max rating). Add a current-limiting resistor.`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'RGB LED',
                type: 'OVERCURRENT',
                message: fault,
                timestamp: Date.now(),
              });
              rCur = 0;
              gCur = 0;
              bCur = 0;
            } else {
              // Lower PWM fade visibility threshold (0.05mA) so smooth 1..255 analogWrite fades glow smoothly from step 1
              const iMin = hasPwmDrive ? 0.00005 : 0.0005;
              const iNom = 0.015;
              redBrightness = rCur > iMin ? Math.max(0, Math.min(1, (rCur - iMin) / (iNom - iMin))) : 0;
              greenBrightness = gCur > iMin ? Math.max(0, Math.min(1, (gCur - iMin) / (iNom - iMin))) : 0;
              blueBrightness = bCur > iMin ? Math.max(0, Math.min(1, (bCur - iMin) / (iNom - iMin))) : 0;
            }
          }

          const onRed = redBrightness > 0;
          const onGreen = greenBrightness > 0;
          const onBlue = blueBrightness > 0;
          on = onRed || onGreen || onBlue;
          current = rCur + gCur + bCur;
          brightness = Math.max(redBrightness, greenBrightness, blueBrightness);
          vDiff = isComConnected ? Math.max(rDrop, gDrop, bDrop, 0) : 0;

          componentStates[comp.id] = {
            voltage: Math.round(vDiff * 1000) / 1000,
            current: Math.round(current * 1000000) / 1000000,
            on,
            brightness,
            onRed,
            onGreen,
            onBlue,
            redBrightness,
            greenBrightness,
            blueBrightness,
            channels: {
              r: redBrightness,
              g: greenBrightness,
              b: blueBrightness,
            },
            status,
            faultState: status,
            burned,
            isBurnedOut: burned,
            thermalStress: burned ? 1.5 : (brightness > 0 ? 0.7 : 0),
            fault,
          };
          let waveHist = this.waveformHistory.get(comp.id);
          if (!waveHist) {
            waveHist = [];
            this.waveformHistory.set(comp.id, waveHist);
          }
          waveHist.push({ time: this.currentTime, value: vDiff });
          continue;
        } else if (resolveSolverFamily(comp) === 'DIODE') {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const aPin = this.netMap.get(`${comp.id}:a`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:anode`) || this.netMap.get(`${comp.id}:a1`) || netA;
            const kPin = this.netMap.get(`${comp.id}:k`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:cathode`) || this.netMap.get(`${comp.id}:k1`) || this.netMap.get(`${comp.id}:c`) || netB;
            const va = aPin ? (nodeVoltages[aPin] || 0) : 0;
            const vk = kPin ? (nodeVoltages[kPin] || 0) : 0;
            const forwardDrop = va - vk;
            vDiff = forwardDrop;
            const { vf, vz, vbr, maxI, maxVr, isBidirectional: isBi, crdLimitA, rForward } = resolveDiodeParams(comp);

            const isZener = vz > 0;
            const isTvs = vbr > 0;

            if (forwardDrop < -maxVr && !isZener && !isTvs) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Diode'} destroyed by peak inverse voltage (${(-forwardDrop).toFixed(1)}V exceeded ${maxVr}V rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Diode',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
            } else if (forwardDrop > vf) {
              current = (forwardDrop - vf) / rForward;
              if (crdLimitA > 0 && current > crdLimitA) {
                current = crdLimitA;
              }
              thermalStress = current / maxI;
              if (current > maxI) {
                this.burnedComponents.add(comp.id);
                burned = true;
                isBurnedOut = true;
                status = 'BURNED';
                faultState = 'BURNED';
                fault = `FAULT: ${comp.label || 'Diode'} burned out: ${current.toFixed(2)}A exceeded ${maxI}A rating.`;
                this.burnFaultReasons.set(comp.id, fault);
                this.recordedFaults.push({
                  compId: comp.id,
                  compLabel: comp.label || 'Diode',
                  type: 'OVERCURRENT',
                  message: fault,
                  timestamp: Date.now(),
                });
                current = 0;
                on = false;
              } else {
                on = current > 0.001;
                if (current > 0.8 * maxI) {
                  status = 'WARNING';
                  faultState = 'WARNING';
                }
              }
            } else if (isZener && -forwardDrop > vz) {
              current = (-forwardDrop - vz) / 10;
              const maxP = Number(comp.parameters?.maxPowerW ?? comp.parameters?.powerRatingW ?? 1.0);
              thermalStress = (current * vz) / maxP;
              on = true;
              status = 'NORMAL';
            } else if (isTvs && (isBi ? Math.abs(forwardDrop) > vbr : -forwardDrop > vbr)) {
              current = (Math.abs(forwardDrop) - vbr) / 5;
              on = true;
              status = 'NORMAL';
            } else {
              current = 0;
              on = false;
            }
          }
        } else if (comp.type === 'TIMER_555' || comp.type === 'TIMER_IC') {
          if (this.burnedComponents.has(comp.id)) {
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const vccPin = this.netMap.get(`${comp.id}:8`);
            const gndPin = this.netMap.get(`${comp.id}:1`);
            const outPin = this.netMap.get(`${comp.id}:3`);
            const vccConn = this.isNetExternallyConnected(comp.id, vccPin);
            const gndConn = this.isNetExternallyConnected(comp.id, gndPin);
            const vcc = vccPin && vccConn ? (nodeVoltages[vccPin] ?? 0.0) : 0.0;
            const gnd = gndPin && gndConn ? (nodeVoltages[gndPin] ?? 0.0) : 0.0;
            const vSpan = vccConn && gndConn ? vcc - gnd : 0;
            vDiff = outPin && vSpan >= 4.5 ? (nodeVoltages[outPin] || 0) : 0;
            if (!vccConn || !gndConn || vSpan < 4.5) {
              this.timer555State.set(comp.id, { flipFlop: false, outV: 0 });
              on = false;
              current = 0;
            } else {
              const state = this.timer555State.get(comp.id);
              on = Boolean(state?.flipFlop);
              const vOutActual = outPin ? (nodeVoltages[outPin] || 0) : 0;
              const iOutMag = outPin && state ? Math.abs(0.1 * (state.outV - vOutActual)) : 0;
              const dischPin = this.netMap.get(`${comp.id}:7`);
              const vDisch = dischPin ? (nodeVoltages[dischPin] || 0) : 0;
              const iDischMag = dischPin && state && !state.flipFlop ? Math.abs(0.1 * (vDisch - (gnd + 0.05))) : 0;
              const iQuiescent = vSpan / 3000.0;
              current = iQuiescent + iOutMag + iDischMag;
            }

            if (vSpan > 16.0) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'NE555'} burned out (Supply voltage ${vSpan.toFixed(1)}V exceeded 16V max rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'NE555',
                type: 'OVERVOLTAGE',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            } else if (vSpan < -0.3) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'NE555'} destroyed by reverse supply polarity (${vSpan.toFixed(1)}V).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'NE555',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            }
          }
        } else if (comp.type.startsWith('OPAMP_') || comp.type === 'OPAMP_IC' || comp.type === 'COMPARATOR_IC') {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const vccPin = this.netMap.get(`${comp.id}:vcc`) || this.netMap.get(`${comp.id}:7`) || this.netMap.get(`${comp.id}:8`);
            const veePin = this.netMap.get(`${comp.id}:vee`) || this.netMap.get(`${comp.id}:4`) || this.netMap.get(`${comp.id}:11`);
            const outPin = this.netMap.get(`${comp.id}:out`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:6`);
            const hasExplicitPwr = comp.pins.some((p) => ['vcc', 'vee', '7', '8', '4', '11'].includes((p.id || '').toLowerCase()));
            const vcc = vccPin ? (hasExplicitPwr ? (nodeVoltages[vccPin] ?? 0.0) : (nodeVoltages[vccPin] || 12.0)) : (hasExplicitPwr ? 0.0 : 12.0);
            const vee = veePin ? (nodeVoltages[veePin] || 0.0) : 0.0;
            const vSpan = vcc - vee;
            on = vSpan > 3.0;
            vDiff = outPin && on ? (nodeVoltages[outPin] || 0) : 0;

            if (vSpan > 36.0) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Op-Amp'} burned out (Supply ${vSpan.toFixed(1)}V exceeded 36V max rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Op-Amp',
                type: 'OVERVOLTAGE',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            } else if (vSpan < -0.3) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'Op-Amp'} destroyed by reverse supply polarity (${vSpan.toFixed(1)}V).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'Op-Amp',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            }
          }
        } else if (isTaxonomyProgrammableCore(comp)) {
          const coreEval = evaluateTaxonomyProgrammableCore(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = coreEval.isPowered ? coreEval.vSup : 0;
          current = coreEval.isPowered ? coreEval.activeMa / 1000 : 0;
          on = coreEval.isPowered && !coreEval.inReset && coreEval.enabled;
          digitalOut = coreEval.clockReady ? 1 : 0;
          coreState = coreEval.coreState;
        } else if (
          comp.type.startsWith('ARDUINO_') ||
          comp.type.startsWith('ESP32') ||
          comp.type.startsWith('STM32') ||
          comp.type.startsWith('RASPBERRY_PI') ||
          comp.type === 'MCU_ARDUINO_UNO' ||
          comp.type.includes('MCU')
        ) {
          const isDcPowered = comp.parameters?.dcJackPlugged === true;
          const isUsbPowered = !isDcPowered && comp.parameters?.usbPlugged !== false;
          const isPowered = isUsbPowered || isDcPowered;

          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const mcuPwrTel = findMcuPowerNets(comp);
            const pwr5VPin = mcuPwrTel.p5[0];
            const pwr3V3Pin = mcuPwrTel.p3[0];
            const gndPin = mcuPwrTel.gnd[0];
            const v5V = pwr5VPin ? (nodeVoltages[pwr5VPin] || 0) : 0;
            const v3V3 = pwr3V3Pin ? (nodeVoltages[pwr3V3Pin] || 0) : 0;
            const vGnd = gndPin ? (nodeVoltages[gndPin] || 0) : 0;
            const vSpan = Math.max(v5V - vGnd, v3V3 - vGnd);

            // Board powered either from USB, DC jack, or external source
            on = isPowered || vSpan > 2.8;
            vDiff = isPowered ? (vSpan > 0.5 ? vSpan : (comp.type.includes('PICO') || comp.type.includes('ESP32') || comp.type.includes('ESP8266') || comp.type.includes('NODEMCU') ? 3.3 : 5.0)) : vSpan;
            current = on ? 0.045 : 0;

            if (vSpan > 6.5) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'MCU'} burned out (Supply voltage ${vSpan.toFixed(1)}V exceeded max rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'MCU',
                type: 'OVERVOLTAGE',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            } else if (vSpan < -0.3) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              fault = `FAULT: ${comp.label || 'MCU'} destroyed by reverse polarity (${vSpan.toFixed(1)}V).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'MCU',
                type: 'REVERSE_POLARITY',
                message: fault,
                timestamp: Date.now(),
              });
              on = false;
            } else {
              status = 'NORMAL';
              faultState = 'NORMAL';
            }
          }
        } else if (
          comp.type === 'LOGIC_74HC595' ||
          comp.type === 'LOGIC_CD4017' ||
          comp.type === 'LOGIC_74HC74' ||
          comp.type === 'IC_L293D' ||
          comp.type === 'DRIVER_L298N' ||
          comp.type === 'IC_ULN2003' ||
          comp.type === 'DRIVER_IR2104'
        ) {
          const isL293 = comp.type === 'IC_L293D';
          const vccKey = isL293 ? '16' : comp.type === 'LOGIC_74HC74' ? '14' : (comp.type === 'DRIVER_L298N' || comp.type === 'DRIVER_IR2104') ? 'vcc' : '16';
          const gndKey = isL293 ? '4' : comp.type === 'LOGIC_74HC74' ? '7' : comp.type === 'DRIVER_L298N' ? 'gnd' : comp.type === 'DRIVER_IR2104' ? 'com' : '8';
          const vPin = this.netMap.get(`${comp.id}:${vccKey}`) || this.netMap.get(`${comp.id}:9`);
          const gPin = this.netMap.get(`${comp.id}:${gndKey}`);
          vDiff = (vPin ? (nodeVoltages[vPin] || 0) : 0) - (gPin ? (nodeVoltages[gPin] || 0) : 0);
          on = vDiff >= 2.0;
          current = on ? 0.015 : 0;
        } else if (isMixedOrDigitalIcType(comp)) {
          const icEval = evaluateMixedOrDigitalIc(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          const firstOut = icEval.outputTargets[0];
          vDiff = firstOut ? firstOut.voltage : (icEval.isPowered ? icEval.vSup : 0);
          current = icEval.isPowered ? icEval.vSup * icEval.supplyConductance : 0;
          digitalOut = icEval.digitalOut;
          icState = icEval.icState;
          on =
            comp.type === 'LOGIC_IC' || comp.type === 'ADC_IC' || comp.type === 'DAC_IC'
              ? icEval.isPowered
              : icEval.icState
                ? icEval.isPowered && icEval.icEnabled
                : icEval.isPowered &&
                  (icEval.outputTargets.some((t) => Math.abs(t.voltage - icEval.vGnd) > 0.5) || icEval.digitalOut === 1);
        } else if (comp.type === 'MOTOR_3PHASE') {
          const u1 = this.netMap.get(`${comp.id}:u1`);
          const v1 = this.netMap.get(`${comp.id}:v1`);
          const w1 = this.netMap.get(`${comp.id}:w1`);
          const u2 = this.netMap.get(`${comp.id}:u2`);
          const v2 = this.netMap.get(`${comp.id}:v2`);
          const w2 = this.netMap.get(`${comp.id}:w2`);
          const vu = (u1 ? (nodeVoltages[u1] || 0) : 0) - (u2 ? (nodeVoltages[u2] || 0) : 0);
          const vv = (v1 ? (nodeVoltages[v1] || 0) : 0) - (v2 ? (nodeVoltages[v2] || 0) : 0);
          const vw = (w1 ? (nodeVoltages[w1] || 0) : 0) - (w2 ? (nodeVoltages[w2] || 0) : 0);
          const vMag = Math.max(Math.abs(vu), Math.abs(vv), Math.abs(vw));
          const r3 = Number(comp.parameters?.windingResistance ?? 8.0);
          vDiff = vMag;
          current = vMag / r3;
          on = vMag > 5.0;
          rpm = on ? Math.round((vMag / Math.max(20, Number(comp.parameters?.ratedVoltageV ?? 400))) * Number(comp.parameters?.ratedRpm ?? 1440)) : 0;
          const prevKin = this.motorKinematics.get(comp.id) ?? { angleDeg: Number(comp.parameters?.motorAngleDeg ?? 0) };
          motorDirection = on ? 1 : 0;
          motorAngleDeg = on
            ? ((prevKin.angleDeg + (rpm / 60) * 360 * dt * timeScale) % 360 + 360) % 360
            : prevKin.angleDeg;
          this.motorKinematics.set(comp.id, { angleDeg: motorAngleDeg });
        } else if (comp.type === 'ACTUATOR_STEPPER_NEMA17' || comp.type.startsWith('STEPPER_')) {
          const a1 = findComponentPinNet(comp, this.netMap, ['a1', 'a_pos', 'a+', '1'])?.net;
          const a2 = findComponentPinNet(comp, this.netMap, ['a2', 'a_neg', 'a-', '2'])?.net;
          const b1 = findComponentPinNet(comp, this.netMap, ['b1', 'b_pos', 'b+', '3'])?.net;
          const b2 = findComponentPinNet(comp, this.netMap, ['b2', 'b_neg', 'b-', '4'])?.net;
          const va = (a1 ? (nodeVoltages[a1] || 0) : 0) - (a2 ? (nodeVoltages[a2] || 0) : 0);
          const vb = (b1 ? (nodeVoltages[b1] || 0) : 0) - (b2 ? (nodeVoltages[b2] || 0) : 0);
          const rStp = Number(comp.parameters?.coilResistance ?? 6.0);
          vDiff = Math.abs(va) >= Math.abs(vb) ? va : vb;
          current = (Math.abs(va) + Math.abs(vb)) / rStp;
          on = Math.abs(va) > 1.0 || Math.abs(vb) > 1.0;
          const prevKin = this.motorKinematics.get(comp.id) ?? { angleDeg: Number(comp.parameters?.motorAngleDeg ?? 0) };
          if (on) {
            const elecDeg = (Math.atan2(vb, va) * 180) / Math.PI;
            let deltaMech = 0;
            if (prevKin.lastElecDeg !== undefined) {
              let deltaElec = elecDeg - prevKin.lastElecDeg;
              if (deltaElec > 180) deltaElec -= 360;
              if (deltaElec < -180) deltaElec += 360;
              const stepAngleFallback = parseNumericParam(comp.parameters?.step_angle ?? comp.parameters?.stepAngleDeg, 1.8);
              const stepsPerRev = Math.max(
                4,
                parseNumericParam(
                  comp.parameters?.stepsPerRev ?? comp.parameters?.steps_per_rev,
                  stepAngleFallback > 0 ? Math.round(360 / stepAngleFallback) : 200
                )
              );
              const elecCyclesPerRev = stepsPerRev / 4; // 4 full steps per bipolar quadrature electrical cycle
              deltaMech = deltaElec / elecCyclesPerRev;
            }
            const nextDeg = ((prevKin.angleDeg + deltaMech) % 360 + 360) % 360;
            motorAngleDeg = Math.round(nextDeg * 100) / 100;
            motorDirection = Math.abs(deltaMech) > 0.001 ? (deltaMech > 0 ? 1 : -1) : 0;
            rpm = Math.abs(deltaMech) > 0.001
              ? Math.round((Math.abs(deltaMech) / Math.max(dt * timeScale, 1e-6)) / 6)
              : 0;
            this.motorKinematics.set(comp.id, { angleDeg: motorAngleDeg, lastElecDeg: elecDeg });
          } else {
            motorAngleDeg = prevKin.angleDeg;
            motorDirection = 0;
            rpm = 0;
            this.motorKinematics.set(comp.id, { angleDeg: prevKin.angleDeg, lastElecDeg: undefined });
          }
        } else if (isMechanicalMetadataEntry(comp)) {
          vDiff = 0;
          current = 0;
          on = false;
          passiveMetaState = { kind: 'MECHANICAL_SPEC', isMechanicalOnly: true };
        } else if (comp.type === 'THERMAL_HEATSINK') {
          const hsEval = evaluateThermalHeatsink(comp);
          vDiff = 0;
          current = 0;
          on = false;
          passiveMetaState = hsEval.passiveMetaState;
        } else if (comp.type === 'ANTENNA_24GHZ' || comp.type.startsWith('ANTENNA_')) {
          const antEval = evaluateRfAntenna(comp, this.netMap, (net) => this.isNetExternallyConnected(comp.id, net));
          vDiff = antEval.sigNet && antEval.gndNet ? (nodeVoltages[antEval.sigNet] || 0) - (nodeVoltages[antEval.gndNet] || 0) : 0;
          current = 0;
          on = antEval.rfFeedConnected;
          passiveMetaState = antEval.passiveMetaState;
        } else if (comp.type === 'CRYSTAL' || comp.type === 'CRYSTAL_RTC') {
          const xtalEval = evaluateCrystalResonator(comp);
          on = netAConn && netBConn;
          current = on ? vDiff * 1e-8 : 0;
          passiveMetaState = xtalEval.passiveMetaState;
        } else if (isTaxonomyMotorOrDrive(comp)) {
          const prevKin = this.motorKinematics.get(comp.id);
          const motEval = evaluateElectromechanicalMotor(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net),
            prevKin,
            dt,
            timeScale
          );
          vDiff = motEval.vDiff;
          on = motEval.on;
          rpm = motEval.rpm;
          current = motEval.current;
          motorDirection = motEval.motorDirection;
          motorAngleDeg = motEval.motorAngleDeg;
          brakeReleased = motEval.brakeReleased;
          this.motorKinematics.set(comp.id, {
            angleDeg: motEval.motorAngleDeg,
            omegaRadS: motEval.omegaNext,
            bemfV: motEval.bemfV,
          });
        } else if (
          comp.type === 'DC_SUPPLY_12V' ||
          comp.type === 'AC_MAINS_230V' ||
          comp.type.startsWith('AC_MAINS') ||
          resolveSolverFamily(comp) === 'POWER_SUPPLY_REG' ||
          resolveSolverFamily(comp) === 'VFD_MOTOR_DRIVE' ||
          resolveSolverFamily(comp) === 'SOFT_STARTER_DRIVE'
        ) {
          if (resolveSolverFamily(comp) === 'POWER_SUPPLY_REG') {
            const vp = findComponentPinNet(comp, this.netMap, ['v_pos', 'v+', 'out+', 'vo+'])?.net;
            const vn = findComponentPinNet(comp, this.netMap, ['v_neg', 'v-', 'out-', 'vo-'])?.net;
            vDiff = (vp ? (nodeVoltages[vp] || 0) : 0) - (vn ? (nodeVoltages[vn] || 0) : 0);
            on = Math.abs(vDiff) > 1.0;
          } else if (resolveSolverFamily(comp) === 'VFD_MOTOR_DRIVE') {
            const l1 = findComponentPinNet(comp, this.netMap, ['l1', '1/l1', '1'])?.net;
            const l2 = findComponentPinNet(comp, this.netMap, ['l2', '3/l2', '3'])?.net;
            const l3 = findComponentPinNet(comp, this.netMap, ['l3', '5/l3', '5'])?.net;
            const hasAc =
              (this.isNetExternallyConnected(comp.id, l1) && Math.abs(nodeVoltages[l1!] || 0) > 15) ||
              (this.isNetExternallyConnected(comp.id, l2) && Math.abs(nodeVoltages[l2!] || 0) > 15) ||
              (this.isNetExternallyConnected(comp.id, l3) && Math.abs(nodeVoltages[l3!] || 0) > 15);
            const u = findComponentPinNet(comp, this.netMap, ['u', '2/t1'])?.net;
            vDiff = u && hasAc ? (nodeVoltages[u] || 0) : 0;
            on = hasAc && Math.abs(vDiff) > 1.0;
          } else {
            on = netAConn || netBConn;
          }
        } else if (resolveSolverFamily(comp) === 'DISPLAY_7SEG') {
          const topo = resolveSevenSegmentTopology(comp, this.netMap);
          const comNet = topo.comNets.find((n) => this.isNetExternallyConnected(comp.id, n));
          const segMap: Record<SevenSegName, number> = { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0, g: 0, dp: 0 };
          let totalCur = 0;
          let maxDrop = 0;
          let anyLit = false;

          if (comNet) {
            const vCom = nodeVoltages[comNet] || 0;
            for (const segKey of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'] as SevenSegName[]) {
              const segNet = topo.segmentNets[segKey];
              if (!segNet || segNet === comNet || !this.isNetExternallyConnected(comp.id, segNet)) continue;
              const vSeg = nodeVoltages[segNet] || 0;
              const vDrop = topo.isCommonAnode ? vCom - vSeg : vSeg - vCom;
              maxDrop = Math.max(maxDrop, vDrop);
              if (vDrop >= topo.vf) {
                const bri = Math.max(0.25, Math.min(1, (vDrop - topo.vf) / 1.5));
                segMap[segKey] = Number(bri.toFixed(3));
                totalCur += (vDrop - topo.vf) / 30.0;
                anyLit = true;
              }
            }
          }

          segments = segMap;
          vDiff = maxDrop;
          current = totalCur;
          on = anyLit;
          brightness = Math.max(...Object.values(segMap));
        } else if (comp.type === 'SENSOR_DS18B20') {
          const vddNet = findComponentPinNet(comp, this.netMap, ['vdd', 'vcc'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd'])?.net;
          const dqNet = findComponentPinNet(comp, this.netMap, ['dq', 'data'])?.net;
          const isPwr =
            Boolean(vddNet && gndNet && vddNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vddNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vGnd = gndNet ? (nodeVoltages[gndNet] || 0) : 0;
          const vSup = isPwr ? (nodeVoltages[vddNet!] || 0) - vGnd : 0;
          const dqConn = Boolean(dqNet && this.isNetExternallyConnected(comp.id, dqNet));
          const hasPullup = dqConn && ((nodeVoltages[dqNet!] || 0) - vGnd >= 1.5);
          vDiff = isPwr ? vSup : 0;
          current = isPwr && vSup >= 2.5 ? vSup / 4000.0 : 0;
          on = isPwr && vSup >= 2.5 && hasPullup;
          digitalOut = on ? 1 : 0;
        } else if (comp.type === 'SENSOR_DHT11' || comp.type === 'SENSOR_DHT22') {
          const vccNet = findComponentPinNet(comp, this.netMap, ['vcc', 'vdd'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd'])?.net;
          const dataNet = findComponentPinNet(comp, this.netMap, ['data', 'out'])?.net;
          const isPwr =
            Boolean(vccNet && gndNet && vccNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vSup = isPwr ? (nodeVoltages[vccNet!] || 0) - (nodeVoltages[gndNet!] || 0) : 0;
          const dataConn = Boolean(dataNet && this.isNetExternallyConnected(comp.id, dataNet));
          vDiff = isPwr ? vSup : 0;
          on = isPwr && vSup >= 2.8 && dataConn;
          current = on ? vSup / 1000.0 : 0;
          digitalOut = on ? 1 : 0;
        } else if (comp.type === 'SENSOR_LOAD_CELL') {
          const vccNet = findComponentPinNet(comp, this.netMap, ['vcc', 'vdd', 'e+'])?.net;
          const gndNet = findComponentPinNet(comp, this.netMap, ['gnd', 'e-'])?.net;
          const dtNet = findComponentPinNet(comp, this.netMap, ['dt', 'dout', 'data', 's+'])?.net;
          const isPwr =
            Boolean(vccNet && gndNet && vccNet !== gndNet) &&
            this.isNetExternallyConnected(comp.id, vccNet) &&
            this.isNetExternallyConnected(comp.id, gndNet);
          const vSup = isPwr ? (nodeVoltages[vccNet!] || 0) - (nodeVoltages[gndNet!] || 0) : 0;
          const dtConn = Boolean(dtNet && this.isNetExternallyConnected(comp.id, dtNet));
          vDiff = isPwr ? vSup : 0;
          on = isPwr && vSup >= 2.4 && dtConn;
          current = isPwr && vSup >= 2.4 ? vSup / 1000.0 : 0;
          digitalOut = on && Number(comp.parameters?.weightKg ?? 0) > 0 ? 1 : 0;
        } else if (comp.type === 'TRANSISTOR_ARRAY') {
          const arrEval = evaluateTransistorArray(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = arrEval.vDiff;
          current = arrEval.totalCurrent;
          on = arrEval.activeChannels > 0;
          digitalOut = on ? 1 : 0;
        } else if (comp.type === 'OPTICAL_SENSOR') {
          const optSens = evaluateOpticalSensor(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = optSens.vDiff;
          current = optSens.current;
          on = optSens.isPowered;
          digitalOut = optSens.isTriggered ? 1 : 0;
        } else if (comp.type === 'ENCODER_OPTICAL') {
          const prevKin = this.motorKinematics.get(comp.id);
          const enc = evaluateOpticalEncoder(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net),
            prevKin?.angleDeg,
            dt,
            timeScale
          );
          vDiff = enc.vSup;
          current = enc.isPowered ? enc.vSup / 2000.0 : 0;
          on = enc.isPowered;
          digitalOut = enc.a;
          motorAngleDeg = enc.angleDeg;
          encoderState = { a: enc.a, b: enc.b, z: enc.z, angleDeg: enc.angleDeg, ppr: enc.ppr };
          this.motorKinematics.set(comp.id, { angleDeg: enc.angleDeg });
        } else if (comp.type === 'OPTICAL_TRANSCEIVER') {
          const optEval = evaluateOpticalTransceiver(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = optEval.vDiff;
          current = optEval.current;
          on = optEval.txActive || optEval.rxReady;
          digitalOut = optEval.los ? 0 : 1;
          opticalState = {
            txActive: optEval.txActive,
            rxReady: optEval.rxReady,
            los: optEval.los,
            ...(comp.parameters?.wl !== undefined ? { wavelengthNm: Number(comp.parameters.wl) } : {}),
          };
        } else if (comp.type === 'MODULE_WIFI_ESP01' || comp.type === 'MODULE_ESP01') {
          const wifiEval = evaluateWifiEsp01(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = wifiEval.vSup;
          current = wifiEval.current;
          on = wifiEval.on;
          digitalOut = wifiEval.on ? 1 : 0;
        } else if (isTaxonomyDisplay(comp)) {
          const dispEval = evaluateTaxonomyDisplay(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = dispEval.vSup;
          on = dispEval.isPowered && !dispEval.inReset;
          current = dispEval.totalCurrentA;
          brightness = dispEval.brightness;
          lcdBacklight = dispEval.backlightOn;
          displayState = {
            active: dispEval.active,
            powered: dispEval.isPowered,
            busProtocol: dispEval.busProtocol,
            busConnected: dispEval.busConnected,
            chipSelected: dispEval.chipSelected,
            framebufferPowered: dispEval.framebufferPowered,
            backlightOn: dispEval.backlightOn,
            framebufferPowerMw: dispEval.framebufferPowerMw,
            backlightPowerMw: dispEval.backlightPowerMw,
            ...(dispEval.inReset ? { inReset: true } : {}),
          };
          if (on && options?.mcuLcdState && comp.type === 'LCD_DISPLAY') {
            lcdLines = options.mcuLcdState.lines;
            lcdBacklight = options.mcuLcdState.backlight || dispEval.backlightOn;
          }
          if (on && options?.mcuOledState && comp.type === 'OLED_DISPLAY') {
            oledFrame = options.mcuOledState.frame;
            oledInverted = options.mcuOledState.inverted;
            oledRevision = options.mcuOledState.revision;
          }
        } else if (comp.type === 'TOUCH_PANEL') {
          const touchEval = evaluateTouchPanel(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = touchEval.vSup;
          on = touchEval.powered;
          current = on ? touchEval.vSup * touchEval.supplyConductance : 0;
          digitalOut = touchEval.touchState.pressed ? 1 : 0;
          touchState = touchEval.touchState;
        } else if (comp.type === 'DISPLAY_ACCESSORY' && Number(comp.parameters?.rOhm) > 0) {
          const rTrim = Math.max(10, Number(comp.parameters!.rOhm));
          current = netAConn && netBConn ? vDiff / rTrim : 0;
          on = netAConn && netBConn && Math.abs(vDiff) > 0.05;
        } else if (
          comp.type === 'LCD_1602' ||
          comp.type === 'DISPLAY_LCD1602' ||
          comp.type === 'DISPLAY_OLED_SSD1306' ||
          comp.type === 'LED_DISPLAY' ||
          comp.type === 'LCD_DISPLAY' ||
          comp.type === 'TFT_DISPLAY' ||
          comp.type === 'OLED_DISPLAY' ||
          comp.type.startsWith('DISPLAY_') ||
          comp.type.includes('BLUETOOTH') ||
          comp.type === 'HC05' ||
          comp.type === 'HC06' ||
          comp.type.startsWith('MODULE_') ||
          comp.type === 'HC_SR04' ||
          comp.type.startsWith('SENSOR_') ||
          comp.type === 'SENSOR'
        ) {
          if (isTaxonomyBehavioralSensor(comp)) {
            const sensorEval = evaluateTaxonomySensor(
              comp,
              this.netMap,
              nodeVoltages,
              (net) => this.isNetExternallyConnected(comp.id, net)
            );
            vDiff = sensorEval.vSup;
            on = sensorEval.isPwrConn && sensorEval.vSup >= 1.8;
            current = on ? sensorEval.vSup * sensorEval.supplyConductance : 0;
            digitalOut = sensorEval.digitalOut;
          } else {
            const findModNet = (names: string[]) => {
              for (const key of names) {
                const kU = key.toUpperCase();
                const mp = comp.pins.find(
                  (p) => (p.id || '').toUpperCase() === kU || (p.name || '').toUpperCase() === kU || (p.name || '').toUpperCase().startsWith(kU + ' ')
                );
                if (mp) {
                  const net = this.netMap.get(`${comp.id}:${mp.id}`);
                  if (net) return net;
                }
                const direct = this.netMap.get(`${comp.id}:${key}`);
                if (direct) return direct;
              }
              return undefined;
            };
            const pwrPin = findModNet(['VDD', 'VCC', '5V', '3V3', 'E+', 'V+', 'VIN', 'A']);
            const gndPin = findModNet(['VSS', 'GND', 'E-', 'V-', '0V', 'K', 'COM']);
            const modConn =
              Boolean(pwrPin && gndPin && pwrPin !== gndPin) &&
              this.isNetExternallyConnected(comp.id, pwrPin) &&
              this.isNetExternallyConnected(comp.id, gndPin);
            vDiff = modConn && pwrPin && gndPin ? (nodeVoltages[pwrPin] || 0) - (nodeVoltages[gndPin] || 0) : 0;
            current = modConn && Math.abs(vDiff) > 2.0 ? Math.abs(vDiff) / 250 : 0;
            on = modConn && Math.abs(vDiff) > 2.0;
          }
          if (
            on &&
            options?.mcuLcdState &&
            (comp.type === 'LCD_1602' || comp.type === 'DISPLAY_LCD1602')
          ) {
            lcdLines = options.mcuLcdState.lines;
            lcdBacklight = options.mcuLcdState.backlight;
          }
          if (
            on &&
            options?.mcuOledState &&
            (comp.type === 'DISPLAY_OLED_SSD1306' || comp.type === 'OLED_DISPLAY')
          ) {
            oledFrame = options.mcuOledState.frame;
            oledInverted = options.mcuOledState.inverted;
            oledRevision = options.mcuOledState.revision;
          }
        } else if (
          comp.type === 'ACTUATOR_BUZZER_ACTIVE' ||
          comp.type === 'ACTUATOR_BUZZER_PIEZO' ||
          comp.type === 'ACTUATOR_SPEAKER_8OHM' ||
          comp.type === 'SPEAKER_DYNAMIC' ||
          comp.type === 'BUZZER_ACTIVE' ||
          comp.type === 'BUZZER'
        ) {
          const p1 = this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:+`) || this.netMap.get(`${comp.id}:1`);
          const p2 = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:-`) || this.netMap.get(`${comp.id}:2`);
          const bzConn = this.isNetExternallyConnected(comp.id, p1) && this.isNetExternallyConnected(comp.id, p2);
          vDiff = bzConn && p1 && p2 ? (nodeVoltages[p1] || 0) - (nodeVoltages[p2] || 0) : 0;
          const rBz = comp.type === 'SPEAKER_DYNAMIC'
            ? Math.max(4, parseNumericParam(comp.parameters?.impedanceOhm, 8))
            : comp.type === 'ACTUATOR_SPEAKER_8OHM'
              ? 16
              : 80;
          const minV = comp.type === 'SPEAKER_DYNAMIC' ? 0.5 : 1.5;
          current = bzConn && Math.abs(vDiff) > minV ? vDiff / rBz : 0;
          const fw1 = p1 ? netGpioStateMap.get(p1) : undefined;
          const fw2 = p2 ? netGpioStateMap.get(p2) : undefined;
          toneHz = fw1?.toneHz ?? fw2?.toneHz ?? (comp.parameters?.toneHz ? Number(comp.parameters.toneHz) : undefined);
          on = bzConn && (Math.abs(vDiff) > (comp.type === 'SPEAKER_DYNAMIC' ? 0.5 : 2.0) || Boolean(toneHz && toneHz > 0));
        } else if (comp.type === 'ELECTROMAGNET_HOLDING' || comp.type === 'ACTUATOR_HAPTIC_VIBRATION') {
          const actEval = evaluateHoldingOrHapticActuator(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = actEval.vDiff;
          current = actEval.current;
          on = actEval.on;
          rpm = actEval.rpm;
          actuatorState = actEval.actuatorState;
        } else if (comp.type === 'THERMAL_PELTIER_TEC1') {
          const pelEval = evaluatePeltierModule(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = pelEval.vDiff;
          current = pelEval.current;
          on = pelEval.on;
          peltierState = pelEval.peltierState;
        } else if (isConnectorOrTerminalBlock(comp)) {
          const connEval = evaluateConnectorComponent(
            comp,
            this.netMap,
            nodeVoltages,
            (net) => this.isNetExternallyConnected(comp.id, net)
          );
          vDiff = connEval.maxInterPinV;
          current = connEval.totalCurrentA;
          on = connEval.bridgedPairs.length > 0 || connEval.activePins > 0;
          connectorState = connEval.connectorState;
          if (connEval.overcurrent || connEval.overvoltage) {
            status = 'WARNING';
            faultState = 'WARNING';
            thermalStress = Math.max(
              connEval.maxCurrentA / connEval.currentRatingA,
              connEval.maxInterPinV / connEval.voltageRatingV
            );
            fault = connEval.overcurrent
              ? `WARNING: ${comp.label || comp.type} contact current (${connEval.maxCurrentA.toFixed(2)}A) exceeded ${connEval.currentRatingA}A rating.`
              : `WARNING: ${comp.label || comp.type} voltage (${connEval.maxInterPinV.toFixed(1)}V) exceeded ${connEval.voltageRatingV}V rating.`;
          }
        } else if (resolveSolverFamily(comp) === 'RELAY_DYNAMIC') {
          const topo = resolveDynamicRelayTopology(comp, this.netMap);
          const coilConn = Boolean(topo.coilA && topo.coilB && this.isNetExternallyConnected(comp.id, topo.coilA) && this.isNetExternallyConnected(comp.id, topo.coilB));
          const vCoil = coilConn && topo.coilA && topo.coilB ? (topo.isSsr ? Math.max(0, (nodeVoltages[topo.coilA] || 0) - (nodeVoltages[topo.coilB] || 0)) : Math.abs((nodeVoltages[topo.coilA] || 0) - (nodeVoltages[topo.coilB] || 0))) : 0;
          vDiff = vCoil;
          const isTripped = comp.parameters?.tripped === true;
          const isCoilEnergized = topo.isOverload
            ? isTripped || comp.parameters?.energized === true || (coilConn && vCoil >= topo.pickupV)
            : !isTripped && (
                comp.parameters?.energized === true ||
                (coilConn && vCoil >= topo.pickupV) ||
                ((!topo.coilA || (topo.isManualSwitchgear && !coilConn)) && comp.parameters?.closed !== false && (topo.isManualSwitchgear || comp.parameters?.closed === true))
              );
          current = coilConn && vCoil > 0.1 ? vCoil / topo.rCoil : 0;
          on = isCoilEnergized;
        } else if (resolveSolverFamily(comp) === 'KEYPAD_4X4') {
          const pairs = resolveKeypadActivePairs(comp, this.netMap);
          let maxDelta = 0;
          for (const [rNet, cNet] of pairs) {
            maxDelta = Math.max(maxDelta, Math.abs((nodeVoltages[rNet] || 0) - (nodeVoltages[cNet] || 0)));
          }
          vDiff = maxDelta;
          on = pairs.length > 0;
          current = on ? maxDelta * 20.0 : 0;
        } else if (resolveSolverFamily(comp) === 'SWITCH_MULTI') {
          const { activePairs, activeThrow } = resolveSwitchThrowPairs(comp, this.netMap);
          let maxDelta = 0;
          for (const [pA, pB] of activePairs) {
            const pAConn = this.isNetExternallyConnected(comp.id, pA);
            const pBConn = this.isNetExternallyConnected(comp.id, pB);
            if (pAConn && pBConn) {
              maxDelta = Math.max(maxDelta, Math.abs((nodeVoltages[pA] || 0) - (nodeVoltages[pB] || 0)));
            }
          }
          vDiff = maxDelta;
          on = activeThrow !== 'OFF' && activePairs.length > 0;
          current = on ? maxDelta / 0.01 : 0;
        } else if (comp.type.startsWith('PUSHBUTTON_') || comp.type === 'EMERGENCY_STOP' || comp.type.startsWith('SWITCH_')) {
          const swClosed = comp.type === 'PUSHBUTTON_NO' ? comp.parameters?.closed === true : comp.parameters?.closed !== false;
          on = swClosed;
          current = swClosed && netAConn && netBConn ? vDiff / 0.01 : 0;
        } else if (isTaxonomyProtectionDevice(comp)) {
          const isTripped = comp.parameters?.tripped === true || comp.parameters?.blown === true;
          const isClamp =
            comp.type.startsWith('TVS') ||
            comp.type.startsWith('MOV') ||
            comp.type.startsWith('GDT') ||
            comp.type.startsWith('ESD') ||
            comp.type.startsWith('SPD') ||
            comp.type.startsWith('CROWBAR');
          if (isClamp) {
            const clampV = Number(comp.parameters?.clampingVoltageV ?? comp.parameters?.breakdownVoltageV ?? 30.0);
            const clamping = netAConn && netBConn && Math.abs(vDiff) > clampV;
            on = clamping;
            current = clamping ? (Math.abs(vDiff) - clampV) / 0.5 : 0;
          } else {
            const isThermalTripped =
              comp.type === 'THERMAL_FUSE' &&
              comp.parameters?.tempC !== undefined &&
              parseNumericParam(comp.parameters.tempC, 25) >= parseNumericParam(comp.parameters?.cutoffTempC, 133);
            const isClosed = !isTripped && !isThermalTripped && comp.parameters?.closed !== false;
            on = isClosed && (netAConn && netBConn);
            current = isClosed && netAConn && netBConn ? vDiff / (comp.type.startsWith('INRUSH') ? Number(comp.parameters?.resistance25C ?? 10.0) : 0.05) : 0;
          }
        } else if (comp.type === 'SENSOR_LDR') {
          const rLdr = Math.max(Number(comp.parameters?.resistance ?? comp.parameters?.lightResistance ?? 5000), 10);
          const ldrConn = netAConn && netBConn;
          current = ldrConn ? vDiff / rLdr : 0;
          on = ldrConn && Math.abs(current) > 0.0001;
        } else if (
          comp.type === 'MOSFET_N' ||
          comp.type === 'MOSFET_P' ||
          comp.type === 'JFET_N' ||
          comp.type === 'JFET_P' ||
          comp.type === 'IGBT' ||
          comp.type === 'IGBT_N' ||
          comp.type === 'PHOTOTRANSISTOR' ||
          comp.type === 'UJT' ||
          comp.type === 'PUT'
        ) {
          if (this.burnedComponents.has(comp.id)) {
            current = 0;
            on = false;
            status = 'BURNED';
            faultState = 'BURNED';
            burned = true;
            isBurnedOut = true;
            thermalStress = 1.5;
            fault = this.burnFaultReasons.get(comp.id);
          } else {
            const isPChannel = comp.type === 'MOSFET_P' || comp.type === 'JFET_P';
            const isIgbt = comp.type === 'IGBT' || comp.type === 'IGBT_N';
            const isPhoto = comp.type === 'PHOTOTRANSISTOR';
            const isUjt = comp.type === 'UJT' || comp.type === 'PUT';

            const gPin = this.netMap.get(`${comp.id}:g`) || this.netMap.get(`${comp.id}:G`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:b1`);
            const dPin = this.netMap.get(`${comp.id}:d`) || this.netMap.get(`${comp.id}:c`) || this.netMap.get(`${comp.id}:C`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:b2`);
            const sPin = this.netMap.get(`${comp.id}:s`) || this.netMap.get(`${comp.id}:e`) || this.netMap.get(`${comp.id}:E`) || this.netMap.get(`${comp.id}:ke`) || this.netMap.get(`${comp.id}:3`);
            const vg = gPin ? (nodeVoltages[gPin] || 0) : 0;
            const vd = dPin ? (nodeVoltages[dPin] || 0) : 0;
            const vs = sPin ? (nodeVoltages[sPin] || 0) : 0;
            const vDiffMain = Math.abs(vd - vs);
            vDiff = vDiffMain;

            const mainConn = this.isNetExternallyConnected(comp.id, dPin) && this.isNetExternallyConnected(comp.id, sPin);
            if (!mainConn) {
              vDiff = 0;
              on = false;
              current = 0;
            } else if (isPhoto) {
              const light = Number(comp.parameters?.lightIntensity ?? 1.0);
              on = light > 0.05 && vDiffMain > 0.05;
              current = on ? Math.max(0, vDiffMain * 0.02 * light) : 0;
            } else if (isUjt) {
              const eta = Number(comp.parameters?.eta ?? 0.65);
              const vp = vs + eta * Math.abs(vd - vs) + 0.6;
              on = vg > vp;
              current = on ? Math.max(0, (vg - vs) * 0.05) : vDiffMain / 6000.0;
            } else if (comp.type === 'JFET_N') {
              const vp = -Math.abs(Number(comp.parameters?.vgsOff ?? -4.0));
              const idss = Math.max(Number(comp.parameters?.idss ?? 0.01), 0.0001);
              const vgs = vg - vs;
              on = vgs > vp && vDiffMain > 0.01;
              current = on ? Math.abs(vDiffMain) * Math.min(2.0, (2 * idss / Math.abs(vp)) * (1 - vgs / vp)) : 0;
            } else if (comp.type === 'JFET_P') {
              const vp = Math.abs(Number(comp.parameters?.vgsOff ?? 4.0));
              const idss = Math.max(Number(comp.parameters?.idss ?? 0.01), 0.0001);
              on = (vg - vs) < vp && vDiffMain > 0.01;
              current = on ? Math.abs(vDiffMain) * Math.min(2.0, (2 * idss / Math.abs(vp)) * (1 - (vg - vs) / vp)) : 0;
            } else if (isIgbt) {
              const vge = vg - vs;
              const vgeTh = Number(comp.parameters?.vgeTh ?? 4.5);
              const vceSat = Number(comp.parameters?.vceSat ?? 1.7);
              on = vge >= vgeTh && vDiffMain > vceSat;
              current = on ? Math.max(0, (vDiffMain - vceSat) * Math.min(20.0, (vge - vgeTh) * 5.0)) : 0;
            } else if (isPChannel) {
              const vsg = vs - vg;
              const vth = Math.abs(Number(comp.parameters?.vgsTh ?? 3.0));
              const rdsOn = Math.max(Number(comp.parameters?.rdsOn ?? 0.05), 0.001);
              on = vsg >= vth;
              current = on ? vDiffMain / rdsOn : 0;
            } else {
              // MOSFET_N
              const vgs = vg - vs;
              const vth = Number(comp.parameters?.vgsTh ?? 3.0);
              const rdsOn = Math.max(Number(comp.parameters?.rdsOn ?? 0.044), 0.001);
              on = vgs >= vth;
              current = on ? vDiffMain / rdsOn : 0;
            }

            const p = vDiffMain * current;
            const maxI = Number(comp.parameters?.maxId ?? comp.parameters?.maxIc ?? 10.0);
            const maxV = Number(comp.parameters?.maxVds ?? comp.parameters?.maxVce ?? 60.0);
            const maxPower = Number(comp.parameters?.maxPower ?? 20.0);
            thermalStress = Math.max(current / maxI, p / maxPower, vDiffMain / maxV);

            if (current > maxI || vDiffMain > maxV || p > maxPower) {
              this.burnedComponents.add(comp.id);
              burned = true;
              isBurnedOut = true;
              status = 'BURNED';
              faultState = 'BURNED';
              const devName = comp.label || comp.type;
              fault = `FAULT: ${devName} burned out (${p.toFixed(2)}W or ${current.toFixed(1)}A exceeded rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: devName,
                type: current > maxI ? 'OVERCURRENT' : 'OVERPOWER',
                message: fault,
                timestamp: Date.now(),
              });
              current = 0;
              on = false;
            }
          }
        } else if (comp.type === 'FUNCTION_GENERATOR') {
          const pNet = this.netMap.get(`${comp.id}:p`) || this.netMap.get(`${comp.id}:1`) || this.netMap.get(`${comp.id}:+`);
          const nNet = this.netMap.get(`${comp.id}:n`) || this.netMap.get(`${comp.id}:2`) || this.netMap.get(`${comp.id}:-`);
          const conn = Boolean(pNet && nNet && pNet !== nNet && this.isNetExternallyConnected(comp.id, pNet) && this.isNetExternallyConnected(comp.id, nNet));
          if (conn && pNet && nNet) {
            const amp = Number(comp.parameters?.amplitude ?? 5.0);
            const freq = Number(comp.parameters?.frequency ?? 1000);
            const offset = Number(comp.parameters?.offset ?? 0);
            const wave = String(comp.parameters?.waveform ?? 'sine');
            const duty = comp.parameters?.dutyCycle !== undefined ? Number(comp.parameters.dutyCycle) : undefined;
            const phaseDeg = comp.parameters?.phaseDeg !== undefined ? Number(comp.parameters.phaseDeg) : undefined;
            const instantV = this.evaluateWaveform(wave, freq, amp, offset, duty, phaseDeg, this.currentTime);
            vDiff = (nodeVoltages[pNet] || 0) - (nodeVoltages[nNet] || 0);
            current = (instantV - vDiff) * 10.0;
            on = true;
          } else {
            vDiff = 0;
            current = 0;
            on = false;
          }
        } else if (
          comp.type.includes('BATTERY') ||
          comp.type === 'DC_VOLTAGE' ||
          comp.type.startsWith('POWER_SOURCE') ||
          comp.type.startsWith('POWER_SUPPLY') ||
          comp.type.startsWith('DCDC_') ||
          comp.type.startsWith('BENCH_SUPPLY') ||
          comp.type.startsWith('SUPERCAPACITOR_') ||
          comp.category25Id === 'batteries_power_sources' ||
          (comp.templateId && comp.templateId.startsWith('batt_'))
        ) {
          current = Math.abs(vDiff) / 1000;
        }

        componentStates[comp.id] = {
          voltage: Math.round(vDiff * 1000) / 1000,
          current: Math.round(current * 1000000) / 1000000,
          on,
          pwrLed: on,
          ...(digitalOut !== undefined ? { digitalOut } : {}),
          ...(rpm !== undefined ? { rpm } : {}),
          ...(servoAngle !== undefined ? { servoAngle } : {}),
          ...(servoPulseUs !== undefined ? { servoPulseUs } : {}),
          ...(toneHz !== undefined ? { toneHz } : {}),
          ...(lcdLines !== undefined ? { lcdLines } : {}),
          ...(lcdBacklight !== undefined ? { lcdBacklight } : {}),
          ...(oledFrame !== undefined ? { oledFrame } : {}),
          ...(oledInverted !== undefined ? { oledInverted } : {}),
          ...(oledRevision !== undefined ? { oledRevision } : {}),
          ...(segments !== undefined ? { segments } : {}),
          ...(motorAngleDeg !== undefined ? { motorAngleDeg } : {}),
          ...(motorDirection !== undefined ? { motorDirection } : {}),
          ...(brakeReleased !== undefined ? { brakeReleased } : {}),
          ...(displayState !== undefined ? { displayState } : {}),
          ...(icState !== undefined ? { icState } : {}),
          ...(opticalState !== undefined ? { opticalState } : {}),
          ...(regulatorState !== undefined ? { regulatorState } : {}),
          ...(encoderState !== undefined ? { encoderState } : {}),
          ...(actuatorState !== undefined ? { actuatorState } : {}),
          ...(coreState !== undefined ? { coreState } : {}),
          ...(peltierState !== undefined ? { peltierState } : {}),
          ...(connectorState !== undefined ? { connectorState } : {}),
          ...(touchState !== undefined ? { touchState } : {}),
          ...(passiveMetaState !== undefined ? { passiveMetaState } : {}),
          brightness,
          status,
          faultState,
          burned,
          isBurnedOut,
          thermalStress,
          fault,
        };

        let waveHist = this.waveformHistory.get(comp.id);
        if (!waveHist) {
          waveHist = [];
          this.waveformHistory.set(comp.id, waveHist);
        }
        waveHist.push({ time: this.currentTime, value: vDiff });
        if (waveHist.length > this.maxHistoryPoints) {
          waveHist.shift();
        }
      }
    }

    const isMcuComp = (c: CircuitComponent) =>
      !isTaxonomyProgrammableCore(c) && (
      c.type.startsWith('ARDUINO_') ||
      c.type.startsWith('ESP32') ||
      c.type.startsWith('STM32') ||
      c.type.startsWith('RASPBERRY_PI') ||
      c.type === 'MCU_ARDUINO_UNO' ||
      c.type.includes('MCU')
      );

    const getMcuGpioPinCurrent = (mcuComp: CircuitComponent, mcuPinId: string): number => {
      const targetNet = this.netMap.get(`${mcuComp.id}:${mcuPinId}`);
      if (!targetNet) return 0;

      // Resolve firmware drive state for this pin (matches resolveMcuGpioNet aliases D13 / 13 / P1.0)
      const numMatch = mcuPinId.replace(/^D/i, '');
      const fwState =
        gpioStates?.[mcuPinId] ||
        gpioStates?.[numMatch] ||
        gpioStates?.[Number(numMatch)];
      const isOutputPin = fwState ? fwState.mode === 'OUTPUT' : true;
      const drivenHigh = fwState ? (fwState.value === 1 || fwState.analogVal > 0) : (nodeVoltages[targetNet] || 0) > 1.5;

      // Direct short to Ground when output HIGH
      if (targetNet === this.gndNetId) {
        return isOutputPin && drivenHigh ? 0.25 : 0;
      }

      const mcuLogicV =
        mcuComp.type.includes('ESP32') || mcuComp.type.includes('PICO') || mcuComp.type.includes('STM32')
          ? 3.3
          : 5.0;

      // Direct short to an incompatible fixed DC rail without impedance
      if (isOutputPin && fwState) {
        const expectedV =
          fwState.analogVal > 0
            ? (fwState.analogVal / 255) * mcuLogicV
            : fwState.value === 1
            ? mcuLogicV
            : 0.0;
        const actualV = nodeVoltages[targetNet] || 0;
        if (Math.abs(actualV - expectedV) > 0.75) {
          return Math.abs(actualV - expectedV) / 5.0; // >150mA rail contention
        }
      }

      let totalPinCurrent = 0;
      for (const other of components) {
        if (other.id === mcuComp.id || isMcuComp(other)) continue;
        const connectedOnPin = other.pins?.some((p) => this.netMap.get(`${other.id}:${p.id}`) === targetNet);
        if (!connectedOnPin) continue;

        if (other.type === 'RESISTOR') {
          const p1 = this.netMap.get(`${other.id}:1`);
          const p2 = this.netMap.get(`${other.id}:2`);
          if (p1 && p2 && p1 !== p2) {
            const vOther = (p1 === targetNet ? nodeVoltages[p2] : nodeVoltages[p1]) || 0;
            const vHere = nodeVoltages[targetNet] || 0;
            const rEff = computeEffectiveResistorResistance(other, Math.abs(vHere - vOther));
            totalPinCurrent += Math.abs(vHere - vOther) / Math.max(rEff, 0.01);
          }
        } else if (other.type === 'LED') {
          const aId = other.pins.find((p) => p.id === 'a' || p.id === 'anode' || p.id === '1' || p.name === 'A')?.id || 'a';
          const kId = other.pins.find((p) => p.id === 'k' || p.id === 'cathode' || p.id === '2' || p.name === 'K')?.id || 'k';
          const aNet = this.netMap.get(`${other.id}:${aId}`);
          const kNet = this.netMap.get(`${other.id}:${kId}`);
          if (aNet && kNet && aNet !== kNet && this.isPinConnected(other, aId, wires) && this.isPinConnected(other, kId, wires)) {
            const vDrop = (nodeVoltages[aNet] || 0) - (nodeVoltages[kNet] || 0);
            const vf = getLedForwardVoltage(other);
            if (vDrop > vf) {
              totalPinCurrent += (vDrop - vf) / 15;
            }
          }
        } else if (other.type === 'ACTUATOR_RGB_LED' || other.type === 'LED_RGB' || other.type === 'RGB_LED') {
          const rgbComId = this.getRgbComPinId(other);
          const rId = this.getRgbChannelPinId(other, 'r');
          const gId = this.getRgbChannelPinId(other, 'g');
          const bId = this.getRgbChannelPinId(other, 'b');
          const comNet = rgbComId ? this.netMap.get(`${other.id}:${rgbComId}`) : undefined;
          const rNet = rId ? this.netMap.get(`${other.id}:${rId}`) : undefined;
          const gNet = gId ? this.netMap.get(`${other.id}:${gId}`) : undefined;
          const bNet = bId ? this.netMap.get(`${other.id}:${bId}`) : undefined;
          const rgbSt = componentStates[other.id];
          if (comNet === targetNet) {
            totalPinCurrent += Math.abs(rgbSt?.current ?? 0);
          } else {
            const vTarget = nodeVoltages[targetNet] || 0;
            const vC = comNet ? (nodeVoltages[comNet] || 0) : 0;
            const isCA = other.parameters?.commonType === 'anode';
            const drop = isCA ? (vC - vTarget) : (vTarget - vC);
            if (rNet === targetNet) {
              const vf = Number(other.parameters?.redVf) || 2.0;
              totalPinCurrent += rgbSt?.redBrightness ? rgbSt.redBrightness * 0.015 : (drop > vf ? (drop - vf) / 20 : 0);
            }
            if (gNet === targetNet) {
              const vf = Number(other.parameters?.greenVf) || 3.0;
              totalPinCurrent += rgbSt?.greenBrightness ? rgbSt.greenBrightness * 0.015 : (drop > vf ? (drop - vf) / 20 : 0);
            }
            if (bNet === targetNet) {
              const vf = Number(other.parameters?.blueVf) || 3.2;
              totalPinCurrent += rgbSt?.blueBrightness ? rgbSt.blueBrightness * 0.015 : (drop > vf ? (drop - vf) / 20 : 0);
            }
          }
        } else if (resolveSolverFamily(other) === 'POTENTIOMETER') {
          totalPinCurrent += Math.abs(componentStates[other.id]?.current ?? 0);
        } else if (
          resolveSolverFamily(other) === 'SERVO_PWM' ||
          resolveSolverFamily(other) === 'SERVO_3PHASE'
        ) {
          // Servo PWM/SIG pin is high-impedance CMOS control input (~50uA); only VCC draw hits GPIO if miswired to VCC
          const servoPwmNet =
            this.netMap.get(`${other.id}:pwm`) ||
            this.netMap.get(`${other.id}:sig`) ||
            this.netMap.get(`${other.id}:s`) ||
            this.netMap.get(`${other.id}:PWM`);
          totalPinCurrent += servoPwmNet === targetNet ? 0.00005 : Math.abs(componentStates[other.id]?.current ?? 0);
        } else if (
          other.type.startsWith('SENSOR_') ||
          other.type === 'HC_SR04' ||
          other.type.startsWith('DISPLAY_') ||
          other.type === 'LCD_1602' ||
          isTaxonomyDisplay(other)
        ) {
          // Digital/analog sensor/display pins draw high-impedance CMOS logic current unless powering supply rail
          const pwrPinMatch = other.pins?.some((p) => {
            const kU = (p.id || '').toUpperCase();
            return (
              ['VCC', 'VDD', '5V', 'VS', '3V3', 'VIN'].includes(kU) &&
              this.netMap.get(`${other.id}:${p.id}`) === targetNet
            );
          });
          totalPinCurrent += pwrPinMatch ? Math.abs(componentStates[other.id]?.current ?? 0.01) : 0.0001;
        } else {
          totalPinCurrent += Math.abs(componentStates[other.id]?.current ?? 0);
        }
      }
      return totalPinCurrent;
    };

    // 4. Calculate Wire Currents & Conventional Current Direction via Real KCL Nodal-Branch Graph Solver
    // (strictly 0A on open/disconnected branches; exact signed direction from -> to)
    const isSourceComp = (c: CircuitComponent) =>
      c.type.includes('BATTERY') ||
      c.type === 'DC_VOLTAGE' ||
      c.type === 'DC_SUPPLY_12V' ||
      c.type === 'SIM_VOLTAGE_SOURCE' ||
      c.type === 'TEST_EQUIP_SOURCE' ||
      c.type.startsWith('AC_MAINS') ||
      c.type.startsWith('AC_SOURCE') ||
      c.type.startsWith('POWER_SOURCE') ||
      c.type.startsWith('POWER_SUPPLY') ||
      c.type.startsWith('DCDC_') ||
      c.type.startsWith('BENCH_SUPPLY') ||
      c.type.startsWith('SUPERCAPACITOR_') ||
      c.category25Id === 'batteries_power_sources' ||
      Boolean(c.templateId && c.templateId.startsWith('batt_'));

    const isGndSymbolComp = (c: CircuitComponent) =>
      c.type === 'GND' || c.type === 'GROUND' || c.type === 'EARTH_PE';

    const isVccRailComp = (c: CircuitComponent) =>
      c.type === 'VCC' ||
      c.type === 'VDD' ||
      c.type === 'POWER_PORT' ||
      c.type.startsWith('VCC_') ||
      c.type === 'POWER_RAIL';

    const compById = new Map<string, CircuitComponent>();
    components.forEach((c) => compById.set(c.id, c));

    const resolveFlowPinKey = (compId: string, pinId: string): string => {
      const comp = compById.get(compId);
      if (!comp) return `${compId}:${pinId}`;
      const pIdLower = (pinId || '').toLowerCase();
      for (const p of comp.pins) {
        const pId = (p.id || '').toLowerCase();
        const pName = (p.name || '').toLowerCase();
        if (pId === pIdLower || pName === pIdLower) {
          return `${compId}:${p.id}`;
        }
        if (pIdLower === 'anode' && (pId === 'a' || pId === '1' || pName.includes('+') || pName.includes('anode'))) {
          return `${compId}:${p.id}`;
        }
        if (pIdLower === 'cathode' && (pId === 'k' || pId === '2' || pName.includes('-') || pName.includes('cathode'))) {
          return `${compId}:${p.id}`;
        }
        if ((pIdLower === '+' || pIdLower === 'pos') && (pId === 'p' || pId === 'pos' || pId === '+' || pId === '1' || pName.includes('+'))) {
          return `${compId}:${p.id}`;
        }
        if ((pIdLower === '-' || pIdLower === 'neg') && (pId === 'n' || pId === 'neg' || pId === '-' || pId === '2' || pName.includes('-'))) {
          return `${compId}:${p.id}`;
        }
      }
      return `${compId}:${pinId}`;
    };

    // pinCurrentIntoNet: positive = current leaves component pin INTO wire net; negative = current enters pin FROM net
    const pinCurrentIntoNet = new Map<string, number>();
    const addPinCurrent = (pinKey: string, deltaI: number) => {
      if (!Number.isFinite(deltaI) || Math.abs(deltaI) < 1e-12) return;
      pinCurrentIntoNet.set(pinKey, (pinCurrentIntoNet.get(pinKey) || 0) + deltaI);
    };
    const addTwoPinBranch = (compId: string, p1Id: string, p2Id: string, current1to2: number) => {
      if (!Number.isFinite(current1to2) || Math.abs(current1to2) < 1e-12) return;
      addPinCurrent(`${compId}:${p1Id}`, -current1to2);
      addPinCurrent(`${compId}:${p2Id}`, current1to2);
    };

    // Track active driver/source pins per net for KCL source balance
    const netActiveDrivers = new Map<string, Array<{ pinKey: string; kind: 'src' | 'mcu_out' | 'ic_out' | 'gnd' }>>();
    const registerNetDriver = (netId: string | undefined, pinKey: string, kind: 'src' | 'mcu_out' | 'ic_out' | 'gnd') => {
      if (!netId) return;
      let list = netActiveDrivers.get(netId);
      if (!list) {
        list = [];
        netActiveDrivers.set(netId, list);
      }
      if (!list.some((d) => d.pinKey === pinKey)) {
        list.push({ pinKey, kind });
      }
    };

    // 4a. Accumulate exact constitutive branch currents on all circuit components
    for (const comp of components) {
      const st = componentStates[comp.id];
      if (isGndSymbolComp(comp)) {
        if (comp.pins.length > 0) {
          const gKey = `${comp.id}:${comp.pins[0].id}`;
          registerNetDriver(this.netMap.get(gKey), gKey, 'gnd');
        }
        continue;
      }

      if (isSourceComp(comp)) {
        const pPin =
          comp.pins.find((p) => ['+', 'p', '1', 'pos', 'v_pos', 'l'].includes((p.id || '').toLowerCase())) ||
          comp.pins[0];
        const nPin =
          comp.pins.find((p) => ['-', 'n', '2', 'neg', 'v_neg', 'pe'].includes((p.id || '').toLowerCase())) ||
          comp.pins[1];
        if (pPin && nPin) {
          const pNet = this.netMap.get(`${comp.id}:${pPin.id}`);
          const nNet = this.netMap.get(`${comp.id}:${nPin.id}`);
          if (
            pNet &&
            nNet &&
            pNet !== nNet &&
            this.isNetExternallyConnected(comp.id, pNet) &&
            this.isNetExternallyConnected(comp.id, nNet)
          ) {
            registerNetDriver(pNet, `${comp.id}:${pPin.id}`, 'src');
            registerNetDriver(nNet, `${comp.id}:${nPin.id}`, 'src');
          }
        }
        continue;
      }

      if (isVccRailComp(comp)) {
        if (comp.pins.length > 0 && this.gndNetId !== '__OPEN_REF_GND__') {
          const pKey = `${comp.id}:${comp.pins[0].id}`;
          const pNet = this.netMap.get(pKey);
          if (pNet && pNet !== this.gndNetId && this.isNetExternallyConnected(comp.id, pNet)) {
            registerNetDriver(pNet, pKey, 'src');
          }
        }
        continue;
      }

      if (isMcuComp(comp)) {
        const isDcPowered = comp.parameters?.dcJackPlugged === true;
        const isUsbPowered = !isDcPowered && comp.parameters?.usbPlugged !== false;
        const isPowered = isUsbPowered || isDcPowered;
        const mcuPwr = findMcuPowerNets(comp);
        if (isPowered && !this.burnedComponents.has(comp.id)) {
          for (const p of comp.pins) {
            const pKey = `${comp.id}:${p.id}`;
            const pNet = this.netMap.get(pKey);
            if (!pNet) continue;
            const idU = (p.id || '').toUpperCase();
            if (mcuPwr.gnd.includes(pNet)) {
              registerNetDriver(pNet, pKey, 'src');
            } else if (mcuPwr.p5.includes(pNet) || mcuPwr.p3.includes(pNet) || idU === 'VIN') {
              registerNetDriver(pNet, pKey, 'src');
            } else if (gpioStates) {
              const numMatch = p.id.replace(/^D/i, '');
              const fw = gpioStates[p.id] || gpioStates[numMatch] || gpioStates[Number(numMatch)];
              if (fw && fw.mode === 'OUTPUT') {
                registerNetDriver(pNet, pKey, 'mcu_out');
              }
            }
          }
        }
        continue;
      }

      if (this.burnedComponents.has(comp.id)) continue;

      if (comp.type === 'RESISTOR') {
        const p1 = comp.pins.find((p) => p.id === '1') || comp.pins[0];
        const p2 = comp.pins.find((p) => p.id === '2') || comp.pins[1];
        if (p1 && p2) {
          const n1 = this.netMap.get(`${comp.id}:${p1.id}`);
          const n2 = this.netMap.get(`${comp.id}:${p2.id}`);
          if (n1 && n2 && n1 !== n2 && this.isNetExternallyConnected(comp.id, n1) && this.isNetExternallyConnected(comp.id, n2)) {
            const v1 = nodeVoltages[n1] || 0;
            const v2 = nodeVoltages[n2] || 0;
            const r = computeEffectiveResistorResistance(comp, Math.abs(v1 - v2));
            addTwoPinBranch(comp.id, p1.id, p2.id, (v1 - v2) / r);
          }
        }
      } else if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
        const p1 = comp.pins.find((p) => ['1', '+', 'p', 'pos'].includes((p.id || '').toLowerCase())) || comp.pins[0];
        const p2 = comp.pins.find((p) => ['2', '-', 'n', 'neg'].includes((p.id || '').toLowerCase())) || comp.pins[1];
        if (p1 && p2) {
          const n1 = this.netMap.get(`${comp.id}:${p1.id}`);
          const n2 = this.netMap.get(`${comp.id}:${p2.id}`);
          if (n1 && n2 && n1 !== n2 && this.isNetExternallyConnected(comp.id, n1) && this.isNetExternallyConnected(comp.id, n2)) {
            const v1 = nodeVoltages[n1] || 0;
            const v2 = nodeVoltages[n2] || 0;
            const cVal = comp.parameters?.capacitance ? Number(comp.parameters.capacitance) : 0.0000001;
            const prevVc = prevCapacitorVoltages.get(comp.id) ?? 0;
            const esr = Number(comp.parameters?.esr ?? comp.parameters?.esrOhm ?? 0);
            const effDt = Math.max(dt, 0.00001);
            const iCap = esr > 0 ? ((v1 - v2) - prevVc) / (effDt / cVal + esr) : (cVal * ((v1 - v2) - prevVc)) / effDt;
            addTwoPinBranch(comp.id, p1.id, p2.id, iCap);
          }
        }
      } else if (comp.type === 'INDUCTOR') {
        const p1 = comp.pins[0];
        const p2 = comp.pins[1];
        if (p1 && p2) {
          const n1 = this.netMap.get(`${comp.id}:${p1.id}`);
          const n2 = this.netMap.get(`${comp.id}:${p2.id}`);
          if (n1 && n2 && n1 !== n2 && this.isNetExternallyConnected(comp.id, n1) && this.isNetExternallyConnected(comp.id, n2)) {
            const iL = this.inductorCurrents.get(comp.id) ?? 0;
            addTwoPinBranch(comp.id, p1.id, p2.id, iL);
          }
        }
      } else if (comp.type === 'LED' || comp.type === 'IR_EMITTER' || comp.type === 'LASER_DIODE' || comp.type === 'DIODE') {
        const aId = comp.pins.find((p) => ['a', 'anode', '1'].includes((p.id || '').toLowerCase()) || (p.name || '') === 'A')?.id || comp.pins[0]?.id;
        const kId = comp.pins.find((p) => ['k', 'cathode', '2'].includes((p.id || '').toLowerCase()) || (p.name || '') === 'K')?.id || comp.pins[1]?.id;
        if (aId && kId) {
          const aNet = this.netMap.get(`${comp.id}:${aId}`);
          const kNet = this.netMap.get(`${comp.id}:${kId}`);
          if (aNet && kNet && aNet !== kNet && this.isPinConnected(comp, aId, wires) && this.isPinConnected(comp, kId, wires)) {
            const va = nodeVoltages[aNet] || 0;
            const vk = nodeVoltages[kNet] || 0;
            const vDrop = va - vk;
            const vf = comp.type === 'DIODE'
              ? Number(comp.parameters?.forwardVoltage ?? comp.parameters?.forwardVoltageV ?? 0.7)
              : getLedForwardVoltage(comp);
            const vz = Number(comp.parameters?.zenerVoltage ?? comp.parameters?.zenerVoltageV ?? comp.parameters?.vz ?? 0);
            const vbr = Number(comp.parameters?.clampingVoltage ?? comp.parameters?.vbr ?? 0);
            const isBi = Boolean(comp.parameters?.bidirectional);
            let iD = 0;
            if (vDrop > vf) {
              iD = (vDrop - vf) / 15;
            } else if (comp.type === 'DIODE' && vz > 0 && -vDrop > vz) {
              iD = -((-vDrop - vz) / 10);
            } else if (comp.type === 'DIODE' && vbr > 0 && (isBi ? Math.abs(vDrop) > vbr : -vDrop > vbr)) {
              iD = Math.sign(vDrop) * ((Math.abs(vDrop) - vbr) / 5);
            }
            addTwoPinBranch(comp.id, aId, kId, iD);
          }
        }
      } else if (comp.type === 'ACTUATOR_RGB_LED' || comp.type === 'LED_RGB' || comp.type === 'RGB_LED') {
        const comPinId = this.getRgbComPinId(comp);
        if (comPinId && this.isPinConnected(comp, comPinId, wires)) {
          const comNet = this.netMap.get(`${comp.id}:${comPinId}`);
          const isCA = comp.parameters?.commonType === 'anode';
          const vCom = comNet ? (nodeVoltages[comNet] || 0) : 0;
          const chSpecs: Array<{ ch: 'r' | 'g' | 'b'; vf: number }> = [
            { ch: 'r', vf: Number(comp.parameters?.redVf) || 2.0 },
            { ch: 'g', vf: Number(comp.parameters?.greenVf) || 3.0 },
            { ch: 'b', vf: Number(comp.parameters?.blueVf) || 3.2 },
          ];
          for (const spec of chSpecs) {
            const chId = this.getRgbChannelPinId(comp, spec.ch);
            if (!chId || !this.isPinConnected(comp, chId, wires)) continue;
            const chNet = this.netMap.get(`${comp.id}:${chId}`);
            if (!chNet || !comNet || chNet === comNet) continue;
            const vCh = nodeVoltages[chNet] || 0;
            const vDrop = isCA ? (vCom - vCh) : (vCh - vCom);
            let iCh = vDrop > spec.vf ? (vDrop - spec.vf) * 0.05 : 0;
            const pwm = this.resolveRgbPwmChannel(chNet, comNet, components, mcuPwmNetMap);
            if (pwm) {
              const vComRef = pwm.comRefNet ? (nodeVoltages[pwm.comRefNet] || 0) : vCom;
              const iOn = isCA
                ? (vComRef > spec.vf ? (vComRef - spec.vf) / (pwm.seriesOhms + 20) : 0)
                : (pwm.logicV - vComRef > spec.vf ? (pwm.logicV - vComRef - spec.vf) / (pwm.seriesOhms + 20) : 0);
              iCh = (isCA ? 1 - pwm.duty : pwm.duty) * iOn;
            }
            if (iCh > 0) {
              if (isCA) {
                addTwoPinBranch(comp.id, comPinId, chId, iCh);
              } else {
                addTwoPinBranch(comp.id, chId, comPinId, iCh);
              }
            }
          }
        }
      } else if (comp.type === 'POTENTIOMETER') {
        const pAObj = comp.pins.find((p) => ['a', '1'].includes((p.id || '').toLowerCase()) || ['a', '1'].includes((p.name || '').toLowerCase())) || comp.pins[0];
        const pWObj = comp.pins.find((p) => ['wiper', 'w', '2'].includes((p.id || '').toLowerCase()) || ['wiper', 'w', '2'].includes((p.name || '').toLowerCase())) || comp.pins[1];
        const pBObj = comp.pins.find((p) => ['b', '3'].includes((p.id || '').toLowerCase()) || ['b', '3'].includes((p.name || '').toLowerCase())) || comp.pins[2];
        const nA = pAObj ? this.netMap.get(`${comp.id}:${pAObj.id}`) : undefined;
        const nW = pWObj ? this.netMap.get(`${comp.id}:${pWObj.id}`) : undefined;
        const nB = pBObj ? this.netMap.get(`${comp.id}:${pBObj.id}`) : undefined;
        const rTotal = Math.max(Number(comp.parameters?.resistance ?? 10000), 1.0);
        const alpha = Math.max(0.001, Math.min(0.999, Number(comp.parameters?.wiperPosition ?? 0.5)));
        const r1 = Math.max(rTotal * alpha, 0.01);
        const r2 = Math.max(rTotal * (1.0 - alpha), 0.01);
        if (pAObj && pWObj && nA && nW && nA !== nW) {
          addTwoPinBranch(comp.id, pAObj.id, pWObj.id, ((nodeVoltages[nA] || 0) - (nodeVoltages[nW] || 0)) / r1);
        }
        if (pWObj && pBObj && nW && nB && nW !== nB) {
          addTwoPinBranch(comp.id, pWObj.id, pBObj.id, ((nodeVoltages[nW] || 0) - (nodeVoltages[nB] || 0)) / r2);
        }
        if (pAObj && pBObj && nA && nB && nA !== nB && (!nW || (nW !== nA && nW !== nB))) {
          addTwoPinBranch(comp.id, pAObj.id, pBObj.id, ((nodeVoltages[nA] || 0) - (nodeVoltages[nB] || 0)) / (r1 + r2));
        }
      } else if (comp.type === 'TIMER_555' || comp.type === 'TIMER_IC') {
        const vccNet = this.netMap.get(`${comp.id}:8`);
        const gndNet = this.netMap.get(`${comp.id}:1`);
        const outNet = this.netMap.get(`${comp.id}:3`);
        const dischNet = this.netMap.get(`${comp.id}:7`);
        const ctrlPinObj = comp.pins.find((p) => ['5', 'ctrl', 'cv'].includes((p.id || '').toLowerCase()));
        const ctrlNet = ctrlPinObj ? this.netMap.get(`${comp.id}:${ctrlPinObj.id}`) : undefined;
        const vccConn = this.isNetExternallyConnected(comp.id, vccNet);
        const gndConn = this.isNetExternallyConnected(comp.id, gndNet);
        const vcc = vccNet && vccConn ? (nodeVoltages[vccNet] ?? 0.0) : 0.0;
        const gnd = gndNet && gndConn ? (nodeVoltages[gndNet] ?? 0.0) : 0.0;
        const vSpan = vccConn && gndConn ? vcc - gnd : 0;
        const state555 = this.timer555State.get(comp.id);
        if (vccConn && gndConn && vSpan >= 4.5 && state555) {
          const iQuiescent = vSpan / 3000.0;
          const iOutIntoNet = outNet && this.isNetExternallyConnected(comp.id, outNet)
            ? 0.1 * (state555.outV - (nodeVoltages[outNet] || 0))
            : 0;
          const iDischIntoNet = dischNet && !state555.flipFlop && this.isNetExternallyConnected(comp.id, dischNet)
            ? 0.1 * ((gnd + 0.05) - (nodeVoltages[dischNet] || 0))
            : 0;
          let iCtrlIntoNet = 0;
          let iDivFromVcc = 0;
          let iDivToGnd = 0;
          if (ctrlNet && this.isNetExternallyConnected(comp.id, ctrlNet)) {
            const vCtrl = nodeVoltages[ctrlNet] || 0;
            iDivFromVcc = (vcc - vCtrl) / 5000.0;
            iDivToGnd = (vCtrl - gnd) / 10000.0;
            iCtrlIntoNet = iDivFromVcc - iDivToGnd;
          }
          const iVccDrawn = iQuiescent + Math.max(0, iOutIntoNet) + iDivFromVcc;
          const iGndReturned = -( -iVccDrawn + iOutIntoNet + iDischIntoNet + iCtrlIntoNet );
          addPinCurrent(`${comp.id}:8`, -iVccDrawn);
          addPinCurrent(`${comp.id}:1`, iGndReturned);
          if (outNet) addPinCurrent(`${comp.id}:3`, iOutIntoNet);
          if (dischNet) addPinCurrent(`${comp.id}:7`, iDischIntoNet);
          if (ctrlPinObj && ctrlNet) addPinCurrent(`${comp.id}:${ctrlPinObj.id}`, iCtrlIntoNet);
        }
      } else if (comp.type === 'BJT_NPN' || comp.type === 'BJT_PNP' || comp.type === 'TRANSISTOR_NPN' || comp.type === 'TRANSISTOR_PNP' || comp.type === 'TRANSISTOR') {
        const bId = comp.pins.find((p) => ['b', '1'].includes((p.id || '').toLowerCase()))?.id || 'b';
        const cId = comp.pins.find((p) => ['c', '2'].includes((p.id || '').toLowerCase()))?.id || 'c';
        const eId = comp.pins.find((p) => ['e', '3'].includes((p.id || '').toLowerCase()))?.id || 'e';
        const bjt = this.bjtCurrents.get(comp.id) ?? { ib: 0, ic: 0 };
        const isPnp = comp.type.includes('PNP');
        if (isPnp) {
          addPinCurrent(`${comp.id}:${eId}`, -(bjt.ib + bjt.ic));
          addPinCurrent(`${comp.id}:${bId}`, bjt.ib);
          addPinCurrent(`${comp.id}:${cId}`, bjt.ic);
        } else {
          addPinCurrent(`${comp.id}:${bId}`, -bjt.ib);
          addPinCurrent(`${comp.id}:${cId}`, -bjt.ic);
          addPinCurrent(`${comp.id}:${eId}`, bjt.ib + bjt.ic);
        }
      } else if (comp.type === 'MOSFET_N' || comp.type === 'MOSFET_P' || comp.type === 'JFET_N' || comp.type === 'JFET_P' || comp.type === 'IGBT' || comp.type === 'IGBT_N') {
        const dId = comp.pins.find((p) => ['d', 'c', '2'].includes((p.id || '').toLowerCase()))?.id || 'd';
        const sId = comp.pins.find((p) => ['s', 'e', '3'].includes((p.id || '').toLowerCase()))?.id || 's';
        const dNet = this.netMap.get(`${comp.id}:${dId}`);
        const sNet = this.netMap.get(`${comp.id}:${sId}`);
        const mag = Math.abs(st?.current ?? 0);
        if (dNet && sNet && mag > 1e-12) {
          const dir = (nodeVoltages[dNet] || 0) >= (nodeVoltages[sNet] || 0) ? 1 : -1;
          addTwoPinBranch(comp.id, dId, sId, dir * mag);
        }
      } else if (
        comp.type.startsWith('OPAMP_') ||
        comp.type === 'OPAMP_IC' ||
        comp.type === 'COMPARATOR_IC' ||
        comp.type.startsWith('COMPARATOR_') ||
        isMixedOrDigitalIcType(comp) ||
        isVoltageRegulator(comp) ||
        comp.type === 'IC_L293D' ||
        comp.type === 'DRIVER_L298N' ||
        comp.type === 'IC_ULN2003' ||
        comp.type === 'DRIVER_IR2104' ||
        resolveSolverFamily(comp) === 'VFD_MOTOR_DRIVE' ||
        resolveSolverFamily(comp) === 'POWER_SUPPLY_REG' ||
        resolveSolverFamily(comp) === 'TRANSFORMER'
      ) {
        if (resolveSolverFamily(comp) === 'TRANSFORMER') {
          const p1 = comp.pins.find((p) => ['1', 'p1', 'pri1'].includes((p.id || '').toLowerCase())) || comp.pins[0];
          const p2 = comp.pins.find((p) => ['2', 'p2', 'pri2'].includes((p.id || '').toLowerCase())) || comp.pins[1];
          const s1 = comp.pins.find((p) => ['3', 's1', 'sec1'].includes((p.id || '').toLowerCase())) || comp.pins[2];
          const s2 = comp.pins.find((p) => ['4', 's2', 'sec2'].includes((p.id || '').toLowerCase())) || comp.pins[3];
          if (p1 && p2) {
            const np1 = this.netMap.get(`${comp.id}:${p1.id}`);
            const np2 = this.netMap.get(`${comp.id}:${p2.id}`);
            if (np1 && np2 && np1 !== np2 && this.isNetExternallyConnected(comp.id, np1) && this.isNetExternallyConnected(comp.id, np2)) {
              const rp = Math.max(Number(comp.parameters?.primaryR ?? 2.5), 0.1);
              addTwoPinBranch(comp.id, p1.id, p2.id, ((nodeVoltages[np1] || 0) - (nodeVoltages[np2] || 0)) / rp);
            }
          }
          if (s1) registerNetDriver(this.netMap.get(`${comp.id}:${s1.id}`), `${comp.id}:${s1.id}`, 'ic_out');
          if (s2) registerNetDriver(this.netMap.get(`${comp.id}:${s2.id}`), `${comp.id}:${s2.id}`, 'ic_out');
        } else {
          for (const p of comp.pins) {
            const pKey = `${comp.id}:${p.id}`;
            const pNet = this.netMap.get(pKey);
            if (!pNet || !this.isNetExternallyConnected(comp.id, pNet)) continue;
            const idL = (p.id || '').toLowerCase();
            const nameL = (p.name || '').toLowerCase();
            if (
              p.pinType === 'output' ||
              idL.includes('out') ||
              idL === 'y' ||
              idL === 'q' ||
              ['ho', 'lo', 'u', 'v', 'w', 'v_pos', 'v_neg', '3', '6', '11', '14'].includes(idL) ||
              nameL.startsWith('q') ||
              nameL.startsWith('out')
            ) {
              registerNetDriver(pNet, pKey, 'ic_out');
            }
          }
        }
      } else if (comp.pins.length >= 2) {
        // Generic 2-pin or multi-pin conductive device (switches, relays, protection, fuses, buzzers, motors, meters, connectors, displays, sensors)
        const p1 = comp.pins[0];
        const p2 = comp.pins[1];
        const n1 = this.netMap.get(`${comp.id}:${p1.id}`);
        const n2 = this.netMap.get(`${comp.id}:${p2.id}`);
        const mag = Math.abs(st?.current ?? 0);
        if (n1 && n2 && n1 !== n2 && mag > 1e-12 && this.isNetExternallyConnected(comp.id, n1) && this.isNetExternallyConnected(comp.id, n2)) {
          const v1 = nodeVoltages[n1] || 0;
          const v2 = nodeVoltages[n2] || 0;
          addTwoPinBranch(comp.id, p1.id, p2.id, (v1 >= v2 ? 1 : -1) * mag);
        }
      }
    }

    // 4b. Balance KCL at every net by letting active drivers/sources supply/sink the net's passive load demand
    const netPinsMap = new Map<string, Set<string>>();
    this.netMap.forEach((netId, pinKey) => {
      let set = netPinsMap.get(netId);
      if (!set) {
        set = new Set<string>();
        netPinsMap.set(netId, set);
      }
      set.add(pinKey);
    });

    for (const netId of this.nets) {
      const pinsOnNet = netPinsMap.get(netId);
      if (!pinsOnNet) continue;
      let sumNet = 0;
      pinsOnNet.forEach((pk) => {
        sumNet += pinCurrentIntoNet.get(pk) || 0;
      });
      if (Math.abs(sumNet) <= 1e-12) continue;
      const drivers = netActiveDrivers.get(netId) || [];
      // Strict driver priority: primary power source > MCU/IC driven output > passive GND symbol
      const srcDrivers = drivers.filter((d) => d.kind === 'src');
      const outDrivers = drivers.filter((d) => d.kind === 'mcu_out' || d.kind === 'ic_out');
      const targetDrivers = srcDrivers.length > 0 ? srcDrivers : (outDrivers.length > 0 ? outDrivers : drivers);
      if (targetDrivers.length > 0) {
        const share = -sumNet / targetDrivers.length;
        for (const drv of targetDrivers) {
          addPinCurrent(drv.pinKey, share);
        }
      }
    }

    // 4c. Solve KCL Branch Flow (L * phi = I_ext) across every wire net graph (supports chains, stars, T-junctions, breadboard ties, and net labels)
    const wireCurrents: Record<string, number> = {};
    if (!options?.skipWireCurrents) {
    const tappedWireById = new Map<string, CircuitWire>();
    wires.forEach((w) => tappedWireById.set(w.id, w));

    interface GraphEdge {
      wireId?: string;
      u: string;
      v: string;
      sign?: number;
    }

    const adjGraph = new Map<string, Array<{ to: string; weight: number }>>();
    const addGraphEdge = (a: string, b: string, weight: number = 1) => {
      if (a === b) return;
      if (!adjGraph.has(a)) adjGraph.set(a, []);
      if (!adjGraph.has(b)) adjGraph.set(b, []);
      adjGraph.get(a)!.push({ to: b, weight });
      adjGraph.get(b)!.push({ to: a, weight });
    };

    const wireGraphEdges: GraphEdge[] = [];
    const tappedByMap = new Map<string, CircuitWire[]>();
    for (const w of wires) {
      if (w.tappedWireId && tappedWireById.has(w.tappedWireId)) {
        const list = tappedByMap.get(w.tappedWireId) || [];
        list.push(w);
        tappedByMap.set(w.tappedWireId, list);
      }
    }

    // Map breadboard holes to canonical tie-strip bus vertices so breadboard jumper wires carry exact KCL flow
    const getBreadboardTieBusNode = (compId: string, pinId: string): string | null => {
      const cIdLower = (compId || '').toLowerCase();
      if (cIdLower !== 'breadboard' && cIdLower !== 'bb' && !cIdLower.includes('breadboard')) return null;
      if (pinId.startsWith('bb_col_') || pinId.startsWith('bb2_col_') || pinId.startsWith('bb3_col_')) {
        const prefix = pinId.startsWith('bb3_') ? 'bb3_' : pinId.startsWith('bb2_') ? 'bb2_' : 'bb_';
        const rest = pinId.slice(prefix.length);
        const parts = rest.split('_');
        const col = parts[1];
        const row = parts[2];
        const isTop = ['A', 'B', 'C', 'D', 'E'].includes(row);
        return `bb_bus:${prefix}tie_col_${col}_${isTop ? 'top' : 'bottom'}`;
      }
      if (pinId.startsWith('bb_rail_') || pinId.startsWith('bb2_rail_') || pinId.startsWith('bb3_rail_')) {
        const prefix = pinId.startsWith('bb3_') ? 'bb3_' : pinId.startsWith('bb2_') ? 'bb2_' : 'bb_';
        const rest = pinId.slice(prefix.length);
        const parts = rest.split('_');
        return `bb_bus:${prefix}tie_rail_${parts[1]}_${parts[2]}`;
      }
      return `bb_bus:${compId}:${pinId}`;
    };

    const netLabelVirtualBus = new Map<string, string>();
    const normalizeFlowNetLabel = (name?: string): string => {
      const n = (name || '').trim().toUpperCase();
      if (!n) return '';
      if (n === 'GND' || n === 'VSS' || n === '0V' || n === 'AGND' || n === 'DGND') return 'GND';
      return n;
    };

    const stubNetLabelWires: CircuitWire[] = [];

    for (const wire of wires) {
      const hasFrom = Boolean(wire.fromCompId);
      const hasTo = Boolean(wire.toCompId);
      const pinA = hasFrom ? resolveFlowPinKey(wire.fromCompId, wire.fromPinId) : `wire_${wire.id}:a`;
      let pinB = hasTo ? resolveFlowPinKey(wire.toCompId, wire.toPinId) : `wire_${wire.id}:b`;

      if (!hasTo && wire.tappedWireId && tappedWireById.has(wire.tappedWireId)) {
        pinB = `tap_node:${wire.tappedWireId}`;
      }

      const nl = normalizeFlowNetLabel(wire.netName);
      if (pinA === pinB && nl) {
        stubNetLabelWires.push(wire);
        const bus = `label_bus:${nl}`;
        netLabelVirtualBus.set(nl, bus);
        addGraphEdge(pinA, bus, 100);
        continue;
      }

      const tapsOnMe = tappedByMap.get(wire.id);
      if (tapsOnMe && tapsOnMe.some((tw) => !tw.toCompId)) {
        const tapNode = `tap_node:${wire.id}`;
        wireGraphEdges.push({ wireId: wire.id, u: pinA, v: tapNode, sign: 1 });
        addGraphEdge(pinA, tapNode, 1);
        addGraphEdge(tapNode, pinB, 1);
      } else {
        wireGraphEdges.push({ wireId: wire.id, u: pinA, v: pinB, sign: 1 });
        addGraphEdge(pinA, pinB, 1);
      }

      if (nl) {
        const bus = `label_bus:${nl}`;
        netLabelVirtualBus.set(nl, bus);
        addGraphEdge(pinA, bus, 100);
      }

      const bbBusA = hasFrom ? getBreadboardTieBusNode(wire.fromCompId, wire.fromPinId) : null;
      const bbBusB = hasTo ? getBreadboardTieBusNode(wire.toCompId, wire.toPinId) : null;
      if (bbBusA) addGraphEdge(pinA, bbBusA, 100);
      if (bbBusB) addGraphEdge(pinB, bbBusB, 100);
    }

    // Solve Laplacian L * phi = I_ext per connected component of adjGraph
    const nodePhi = new Map<string, number>();
    const visitedNodes = new Set<string>();
    const allGraphNodes = Array.from(adjGraph.keys());

    for (const startNode of allGraphNodes) {
      if (visitedNodes.has(startNode)) continue;
      const compNodes: string[] = [];
      const queue: string[] = [startNode];
      visitedNodes.add(startNode);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        compNodes.push(cur);
        const nbrs = adjGraph.get(cur) || [];
        for (const nb of nbrs) {
          if (!visitedNodes.has(nb.to)) {
            visitedNodes.add(nb.to);
            queue.push(nb.to);
          }
        }
      }

      const n = compNodes.length;
      if (n <= 1) {
        nodePhi.set(compNodes[0], 0);
        continue;
      }

      const idxMap = new Map<string, number>();
      compNodes.forEach((nd, idx) => idxMap.set(nd, idx));
      const rhs = new Float64Array(n);
      let sumRhs = 0;
      for (let i = 0; i < n; i++) {
        const curI = pinCurrentIntoNet.get(compNodes[i]) || 0;
        rhs[i] = curI;
        sumRhs += curI;
      }

      // Check if component has any active current injection at all
      let maxAbsI = 0;
      for (let i = 0; i < n; i++) {
        if (Math.abs(rhs[i]) > maxAbsI) maxAbsI = Math.abs(rhs[i]);
      }
      if (maxAbsI <= 1e-9) {
        for (const nd of compNodes) nodePhi.set(nd, 0);
        continue;
      }

      // Balance tiny residual onto last node (ground/reference pin)
      if (Math.abs(sumRhs) > 1e-12) {
        rhs[n - 1] -= sumRhs;
      }

      if (n <= 64) {
        // Direct Gaussian elimination with partial pivoting on (n-1)x(n-1) grounded Laplacian (node n-1 fixed at phi=0)
        const m = n - 1;
        const mat: Float64Array[] = Array.from({ length: m }, () => new Float64Array(m + 1));
        for (let i = 0; i < m; i++) {
          const nbrs = adjGraph.get(compNodes[i]) || [];
          let diag = 0;
          for (const nb of nbrs) {
            diag += nb.weight;
            const j = idxMap.get(nb.to)!;
            if (j < m) {
              mat[i][j] -= nb.weight;
            }
          }
          mat[i][i] += diag;
          mat[i][m] = rhs[i];
        }

        for (let col = 0; col < m; col++) {
          let pivotRow = col;
          let maxVal = Math.abs(mat[col][col]);
          for (let row = col + 1; row < m; row++) {
            const v = Math.abs(mat[row][col]);
            if (v > maxVal) {
              maxVal = v;
              pivotRow = row;
            }
          }
          if (pivotRow !== col) {
            const tmp = mat[col];
            mat[col] = mat[pivotRow];
            mat[pivotRow] = tmp;
          }
          const pivot = mat[col][col];
          if (Math.abs(pivot) < 1e-12) continue;
          for (let row = col + 1; row < m; row++) {
            const factor = mat[row][col] / pivot;
            if (Math.abs(factor) < 1e-15) continue;
            for (let c2 = col; c2 <= m; c2++) {
              mat[row][c2] -= factor * mat[col][c2];
            }
          }
        }

        const phiArr = new Float64Array(n);
        for (let row = m - 1; row >= 0; row--) {
          let sum = mat[row][m];
          for (let col = row + 1; col < m; col++) {
            sum -= mat[row][col] * phiArr[col];
          }
          const diag = mat[row][row];
          phiArr[row] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
        }
        for (let i = 0; i < n; i++) {
          nodePhi.set(compNodes[i], phiArr[i]);
        }
      } else {
        // Fallback relaxation for very large nets (>64 nodes)
        const phiArr = new Float64Array(n);
        for (let it = 0; it < 200; it++) {
          for (let i = 0; i < n - 1; i++) {
            const nbrs = adjGraph.get(compNodes[i]) || [];
            let sumW = 0;
            let sumWP = rhs[i];
            for (const nb of nbrs) {
              sumW += nb.weight;
              sumWP += nb.weight * phiArr[idxMap.get(nb.to)!];
            }
            if (sumW > 0) phiArr[i] = sumWP / sumW;
          }
        }
        for (let i = 0; i < n; i++) {
          nodePhi.set(compNodes[i], phiArr[i]);
        }
      }
    }

    for (const wire of wires) {
      wireCurrents[wire.id] = 0;
    }
    for (const edge of wireGraphEdges) {
      if (!edge.wireId) continue;
      const phiU = nodePhi.get(edge.u) ?? 0;
      const phiV = nodePhi.get(edge.v) ?? 0;
      const flow = (phiU - phiV) * (edge.sign ?? 1);
      wireCurrents[edge.wireId] = Math.abs(flow) > 1e-8 ? flow : 0;
    }
    for (const sw of stubNetLabelWires) {
      const pKey = resolveFlowPinKey(sw.fromCompId, sw.fromPinId);
      const stubFlow = -(pinCurrentIntoNet.get(pKey) || 0);
      wireCurrents[sw.id] = Math.abs(stubFlow) > 1e-8 ? stubFlow : 0;
    }
    }

    // Validate MCU GPIO Pin Current Ratings (max 40mA per pin)
    for (const comp of components) {
      if (isMcuComp(comp) && !this.burnedComponents.has(comp.id)) {
        const checkedPins = new Set<string>();
        const mcuWires = wires.filter((w) => w.fromCompId === comp.id || w.toCompId === comp.id);
        for (const wire of mcuWires) {
          const mcuPinId = wire.fromCompId === comp.id ? wire.fromPinId : wire.toPinId;
          if (!mcuPinId || checkedPins.has(mcuPinId)) continue;
          checkedPins.add(mcuPinId);
          if (mcuPinId.startsWith('D') || /^\d+$/.test(mcuPinId)) {
            const pinCurrent = getMcuGpioPinCurrent(comp, mcuPinId);
            if (pinCurrent > 0.040) {
              this.burnedComponents.add(comp.id);
              const curMa = (pinCurrent * 1000).toFixed(0);
              const fault = `FAULT: ${comp.label || 'MCU'} GPIO pin ${mcuPinId} damaged (Current: ${curMa}mA exceeded 40mA max pin rating).`;
              this.burnFaultReasons.set(comp.id, fault);
              this.recordedFaults.push({
                compId: comp.id,
                compLabel: comp.label || 'MCU',
                type: 'OVERCURRENT',
                message: fault,
                timestamp: Date.now(),
              });
              if (componentStates[comp.id]) {
                componentStates[comp.id].status = 'BURNED';
                componentStates[comp.id].faultState = 'BURNED';
                componentStates[comp.id].burned = true;
                componentStates[comp.id].isBurnedOut = true;
                componentStates[comp.id].fault = fault;
              }
              break;
            }
          }
        }
      }
    }

    // 5. Record Bench AWG Waveform History for Scope CH1/CH2 tapping
    const trimBatchThreshold = this.maxHistoryPoints + 256;
    if (hasGen1) {
      let genHist = this.waveformHistory.get('gen:out');
      if (!genHist) {
        genHist = [];
        this.waveformHistory.set('gen:out', genHist);
      }
      genHist.push({ time: this.currentTime, value: instantGenV });
      if (genHist.length >= trimBatchThreshold) genHist.splice(0, genHist.length - this.maxHistoryPoints);
    }

    if (hasGen2) {
      let genHist2 = this.waveformHistory.get('gen:out2');
      if (!genHist2) {
        genHist2 = [];
        this.waveformHistory.set('gen:out2', genHist2);
      }
      genHist2.push({ time: this.currentTime, value: instantGenV2 });
      if (genHist2.length >= trimBatchThreshold) genHist2.splice(0, genHist2.length - this.maxHistoryPoints);
    }

    // 6. Record Waveform History for all Circuit Nets and Component Pins
    for (const net of this.nets) {
      const netKey = `net:${net}`;
      let netHist = this.waveformHistory.get(netKey);
      if (!netHist) {
        netHist = [];
        this.waveformHistory.set(netKey, netHist);
      }
      netHist.push({ time: this.currentTime, value: nodeVoltages[net] || 0 });
      if (netHist.length >= trimBatchThreshold) netHist.splice(0, netHist.length - this.maxHistoryPoints);
    }

    for (const comp of components) {
      for (const pin of comp.pins) {
        const net = this.netMap.get(`${comp.id}:${pin.id}`);
        const pinV = net ? (nodeVoltages[net] || 0) : 0;
        const pinKey = `${comp.id}:${pin.id}`;
        let pinHist = this.waveformHistory.get(pinKey);
        if (!pinHist) {
          pinHist = [];
          this.waveformHistory.set(pinKey, pinHist);
        }
        pinHist.push({ time: this.currentTime, value: pinV });
        if (pinHist.length >= trimBatchThreshold) pinHist.splice(0, pinHist.length - this.maxHistoryPoints);
      }
    }

    const waveformDataObj: Record<string, SimulationWaveformPoint[]> = {};
    if (!options?.skipWaveformObj) {
      this.waveformHistory.forEach((points, id) => {
        waveformDataObj[id] = points.length > this.maxHistoryPoints
          ? points.slice(points.length - this.maxHistoryPoints)
          : points;
      });
    }

    return {
      nodeVoltages,
      componentStates,
      waveformData: waveformDataObj,
      wireCurrents,
      faults: [...this.recordedFaults],
    };
  }

  public getNetForPin(compId: string, pinId: string): string | undefined {
    return this.netMap.get(`${compId}:${pinId}`);
  }

  public getPinVoltage(compId: string, pinId: string, nodeVoltages: Record<string, number>): number {
    const net = this.netMap.get(`${compId}:${pinId}`);
    return net ? (nodeVoltages[net] || 0) : 0;
  }
}
