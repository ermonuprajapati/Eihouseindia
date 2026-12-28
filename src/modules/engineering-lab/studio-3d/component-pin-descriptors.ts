import type { CircuitComponent, Component3D } from '../types';
import { findCatalogTemplate } from '../circuit-engine/component-catalog';
import { getTaxonomyEntryById } from '../circuit-engine/taxonomy';
import {
  Component3DMeta,
  getDynamicTaxonomyPins3D,
  isSmdComponent,
  resolve3DModelType,
} from './resolve-3d-model';
import { MEGA_PINS } from './models/ArduinoMega3D';
import { ARDUINO_PINS } from './models/ArduinoUno3D';
import { NANO_PINS } from './models/ArduinoNano3D';
import { ESP32_PINS } from './models/Esp32DevKit3D';
import { NODEMCU_PINS } from './models/NodeMcuEsp8266_3D';
import { STM32_BLUEPILL_PINS } from './models/Stm32BluePill_3D';
import { RPI4_PINS } from './models/RaspberryPi4_3D';
import { PICO_PINS } from './models/RaspberryPiPico3D';

export interface CanonicalPinDescriptor3D {
  id: string;
  label?: string;
  aliases: string[];
  x: number;
  y: number;
  z: number;
}

export interface ComponentPinDescriptor3D {
  id: string;
  label: string;
  aliases: string[];
  x: number;
  y: number;
  z: number;
  localMinY: number;
  localMinBodyY: number;
  pinLength: number;
}

export interface DisplayModuleSpec3D {
  dims: { W: number; H: number; D: number };
  leadTopY: number;
  leadBottomY: number;
  bendZ: number;
  localMinBodyY: number;
  pinLength: number;
  pins: CanonicalPinDescriptor3D[];
}

/**
 * Single Source of Truth for 0.96" I2C SSD1306 OLED (DISPLAY_OLED_SSD1306)
 * 3D geometry, breadboard hole alignment, elevation, and wire anchor coordinates (in mm).
 * All 4 header pins sit on 2.54mm X pitch at y=0, z=0 with tips extending to y=-5.6mm.
 */
export const OLED_DISPLAY_SPEC: DisplayModuleSpec3D = {
  dims: { W: 26.0, H: 4.0, D: 24.0 },
  leadTopY: 2.4,
  leadBottomY: -5.6,
  bendZ: -3.0,
  localMinBodyY: 0.0,
  pinLength: 5.6,
  pins: [
    { id: 'gnd', label: 'GND', aliases: ['gnd', '1', '-', 'ground'], x: -3.81, y: 0, z: 0 },
    { id: 'vcc', label: 'VCC', aliases: ['vcc', '2', '5v', '3v3', 'vdd'], x: -1.27, y: 0, z: 0 },
    { id: 'scl', label: 'SCL', aliases: ['scl', '3', 'sck'], x: 1.27, y: 0, z: 0 },
    { id: 'sda', label: 'SDA', aliases: ['sda', '4'], x: 3.81, y: 0, z: 0 },
  ],
};

export function isMultiPinSpiOled(compOrMeta?: {
  type?: string;
  footprint?: string;
  templateId?: string;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  parameters?: Record<string, unknown>;
}): boolean {
  const pinsArr = compOrMeta?.pins;
  const paramPins = Number(compOrMeta?.parameters?.pins || 0);
  const fpU = String(compOrMeta?.footprint || compOrMeta?.parameters?.pkg || '').toUpperCase();
  const tidU = String(compOrMeta?.templateId || compOrMeta?.parameters?.templateId || compOrMeta?.parameters?.id || '').toUpperCase();
  return (
    (Array.isArray(pinsArr) && pinsArr.length > 4) ||
    paramPins > 4 ||
    fpU.includes('TFT_SPI') ||
    ((fpU.includes('SPI') || tidU.includes('_SPI')) && (!Array.isArray(pinsArr) || pinsArr.length !== 4))
  );
}

/**
 * Unified 3D pin descriptor resolver for all OLED variants:
 * - 4-pin I2C OLED (DISPLAY_OLED_SSD1306 & extended OLED_DISPLAY with GND/VDD/SCK/SDA or 1..4)
 * - Multi-pin SPI OLED (e.g. 8-pin TFT_SPI_8Pin) on 2.54mm X pitch without truncating to 4 pins
 */
export function resolveOledPinDescriptors3D(compOrMeta?: {
  type?: string;
  footprint?: string;
  templateId?: string;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  parameters?: Record<string, unknown>;
}): CanonicalPinDescriptor3D[] {
  const pinsArr = compOrMeta?.pins;
  if (isMultiPinSpiOled(compOrMeta)) {
    const spiPins =
      Array.isArray(pinsArr) && pinsArr.length > 4
        ? pinsArr
        : [
            { id: '1', name: 'GND' },
            { id: '2', name: 'VCC' },
            { id: '3', name: 'SCK' },
            { id: '4', name: 'MOSI' },
            { id: '5', name: 'RES' },
            { id: '6', name: 'DC' },
            { id: '7', name: 'CS' },
            { id: '8', name: 'BL' },
          ];
    const startX = -((spiPins.length - 1) * 2.54) / 2;
    return spiPins.map((p, idx) => {
      const lbl = p.name || p.label || p.id;
      return {
        id: p.id,
        label: lbl,
        aliases: Array.from(new Set([p.id.toLowerCase(), lbl.toLowerCase(), String(idx + 1)].filter(Boolean))),
        x: Math.round((startX + idx * 2.54) * 100) / 100,
        y: 0,
        z: 0,
      };
    });
  }

  const normalizeOledRole = (raw: string): string => {
    const u = raw.trim().toLowerCase();
    if (u === 'vdd' || u === '5v' || u === '3v3' || u === '3.3v' || u === '+5v' || u === 'vcc' || u === '2') return 'vcc';
    if (u === 'gnd' || u === 'ground' || u === 'vss' || u === '-' || u === '1') return 'gnd';
    if (u === 'sck' || u === 'scl0' || u === 'scl' || u === '3') return 'scl';
    if (u === 'sda0' || u === 'sda' || u === '4') return 'sda';
    return u;
  };

  if (Array.isArray(pinsArr) && pinsArr.length === 4) {
    return pinsArr.map((p, idx) => {
      const role = normalizeOledRole(p.name || p.label || p.id);
      const base = OLED_DISPLAY_SPEC.pins.find((sp) => sp.id === role) ?? OLED_DISPLAY_SPEC.pins[idx];
      const lbl = p.name || p.label || base.label || base.id.toUpperCase();
      const aliases = Array.from(
        new Set([
          p.id.toLowerCase(),
          lbl.toLowerCase(),
          String(idx + 1),
          base.id,
          ...base.aliases.filter((a) => !/^[1-4]$/.test(a)),
        ].filter(Boolean))
      );
      return {
        id: p.id,
        label: lbl,
        aliases,
        x: OLED_DISPLAY_SPEC.pins[idx].x,
        y: OLED_DISPLAY_SPEC.pins[idx].y,
        z: OLED_DISPLAY_SPEC.pins[idx].z,
      };
    });
  }

  return OLED_DISPLAY_SPEC.pins.map((p) => ({ ...p, aliases: [...p.aliases] }));
}

export function resolveOledPinLocalPos(
  pinId: string,
  compOrMeta?: Parameters<typeof resolveOledPinDescriptors3D>[0]
): [number, number, number] {
  const descriptors = resolveOledPinDescriptors3D(compOrMeta);
  const token = (pinId || '').trim().toLowerCase();
  const norm =
    token === 'vdd' || token === '5v' || token === '3v3' || token === '3.3v'
      ? 'vcc'
      : token === 'sck' || token === 'scl0'
      ? 'scl'
      : token === 'sda0'
      ? 'sda'
      : token === 'ground' || token === 'vss'
      ? 'gnd'
      : token;
  const hit = descriptors.find(
    (p) => p.id.toLowerCase() === token || p.aliases.includes(token) || p.id.toLowerCase() === norm || p.aliases.includes(norm)
  );
  const pin = hit ?? descriptors[0];
  return [pin.x, pin.y, pin.z];
}

/**
 * Single Source of Truth for off-board MCU / development board female & male header pin local [x, y, z] positions (mm).
 */
export function resolveBoardPinLocalPos(compType: string, pinId: string): [number, number, number] | null {
  const t = (compType || '').toUpperCase();
  const rawUp = (pinId || '').trim().toUpperCase();
  const noTilde = rawUp.replace(/^~/, '').trim();
  const noParens = noTilde.replace(/\s*\([^)]*\)/g, '').trim();
  const pSlashHead = noParens.split('/')[0].trim();

  if (t === 'ARDUINO_MEGA') {
    const megaAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS' || tok === '0V') return 'GND_TOP';
      if (tok === '3.3V') return '3V3';
      if (tok === 'VCC' || tok === '+5V') return '5V';
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, megaAlias(noParens), megaAlias(pSlashHead)];
    for (const c of cands) {
      const mp = MEGA_PINS.find(
        (p) => p.name.toUpperCase() === c || p.altNames?.some((a) => a.toUpperCase() === c)
      );
      if (mp) return [mp.localPos[0], mp.localPos[1] + 4.2, mp.localPos[2]];
    }
    const fb = MEGA_PINS[0]?.localPos ?? [-36.8, 5, -23];
    return [fb[0], fb[1] + 4.2, fb[2]];
  }

  if (t === 'ARDUINO_UNO' || t === 'MCU_ARDUINO_UNO') {
    const aliasPosMap: Record<string, [number, number, number]> = {
      SCL: [-24.16, 5, -23],
      'A5/SCL': [16.0, 5, 23],
      'SCL (A5)': [16.0, 5, 23],
      'A5 (SCL)': [16.0, 5, 23],
      A5_SCL: [16.0, 5, 23],
      SDA: [-21.62, 5, -23],
      'A4/SDA': [13.46, 5, 23],
      'SDA (A4)': [13.46, 5, 23],
      'A4 (SDA)': [13.46, 5, 23],
      A4_SDA: [13.46, 5, 23],
      GND: [-8.92, 5, 23],
      GND1: [-8.92, 5, 23],
      GND2: [-6.38, 5, 23],
      GND3: [-16.54, 5, -23],
      GND_TOP: [-16.54, 5, -23],
      GROUND: [-8.92, 5, 23],
      VSS: [-8.92, 5, 23],
      '0V': [-8.92, 5, 23],
      VCC: [-11.46, 5, 23],
      VDD: [-11.46, 5, 23],
      '+5V': [-11.46, 5, 23],
      '5V_1': [-11.46, 5, 23],
      '5V_OUT': [-11.46, 5, 23],
      '3.3V': [-14.0, 5, 23],
      '3V3': [-14.0, 5, 23],
      TX1: [18.54, 5, -23],
      'TX->1': [18.54, 5, -23],
      'TX (D1)': [18.54, 5, -23],
      D1: [18.54, 5, -23],
      RX0: [21.08, 5, -23],
      'RX<-0': [21.08, 5, -23],
      'RX (D0)': [21.08, 5, -23],
      D0: [21.08, 5, -23],
      RST: [-16.54, 5, 23],
      RESET: [-16.54, 5, 23],
    };
    const mapDigitToken = (tok: string): string => {
      if (/^\d+$/.test(tok)) {
        const n = Number(tok);
        if (n === 0) return 'RX';
        if (n === 1) return 'TX';
        if (n >= 14 && n <= 19) return `A${n - 14}`;
        return `D${n}`;
      }
      const dm = tok.match(/^D(\d+)$/);
      if (dm) {
        const n = Number(dm[1]);
        if (n === 0) return 'RX';
        if (n === 1) return 'TX';
        if (n >= 14 && n <= 19) return `A${n - 14}`;
      }
      return tok;
    };
    const candidates = [rawUp, noTilde, noParens, pSlashHead, mapDigitToken(noParens), mapDigitToken(pSlashHead)];
    for (const c of candidates) {
      if (aliasPosMap[c]) {
        const p = aliasPosMap[c];
        return [p[0], p[1] + 4.2, p[2]];
      }
      const ap = ARDUINO_PINS.find((p) => p.name.toUpperCase() === c);
      if (ap) return [ap.localPos[0], ap.localPos[1] + 4.2, ap.localPos[2]];
    }
    return [-11.46, 9.2, 23];
  }

  if (t === 'ARDUINO_NANO') {
    const nanoAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS' || tok === '0V') return 'GND_1';
      if (tok === '3.3V') return '3V3';
      if (tok === 'VCC' || tok === '+5V') return '5V';
      if (tok === 'RST') return 'RESET';
      if (tok === 'SDA') return 'A4';
      if (tok === 'SCL') return 'A5';
      if (/^\d+$/.test(tok)) return Number(tok) >= 14 ? `A${Number(tok) - 14}` : `D${tok}`;
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, nanoAlias(noParens), nanoAlias(pSlashHead)];
    for (const c of cands) {
      const np = NANO_PINS.find((p) => p.name.toUpperCase() === c);
      if (np) return [np.localPos[0], np.localPos[1] + 4.3, np.localPos[2]];
    }
    const fb = NANO_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  if (t === 'ESP32_DEVKIT' || t === 'ESP32_S3' || t === 'ESP32_C3') {
    const espAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS' || tok === '0V') return 'GND_1';
      if (tok === '3.3V' || tok === 'VCC' || tok === 'VDD') return '3V3';
      if (tok === '5V' || tok === '+5V') return 'VIN';
      if (tok === 'SDA') return 'D21';
      if (tok === 'SCL') return 'D22';
      if (tok.startsWith('GPIO')) return `D${tok.slice(4)}`;
      if (/^\d+$/.test(tok)) return `D${tok}`;
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, espAlias(noParens), espAlias(pSlashHead)];
    for (const c of cands) {
      const ep = ESP32_PINS.find((p) => p.name.toUpperCase() === c);
      if (ep) return [ep.localPos[0], ep.localPos[1] + 4.3, ep.localPos[2]];
    }
    const fb = ESP32_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  if (t === 'ESP8266_NODEMCU' || t.includes('NODEMCU')) {
    const nodeAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS') return 'GND_1';
      if (tok === '3V3' || tok === '3.3V' || tok === 'VCC') return '3V3_1';
      if (tok === '5V' || tok === '+5V') return 'VIN';
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, nodeAlias(noParens), nodeAlias(pSlashHead)];
    for (const c of cands) {
      const np = NODEMCU_PINS.find((p) => p.name.toUpperCase() === c);
      if (np) return [np.localPos[0], np.localPos[1] + 4.3, np.localPos[2]];
    }
    const fb = NODEMCU_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  if (t === 'STM32_BLUEPILL' || t === 'STM32F103' || t.includes('BLUEPILL')) {
    const stmAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS') return 'GND_1';
      if (tok === '3V3' || tok === '3.3V' || tok === 'VCC') return '3V3_1';
      if (tok === 'SDA') return 'B7';
      if (tok === 'SCL') return 'B6';
      if (/^P([ABC]\d+)$/.test(tok)) return tok.slice(1);
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, stmAlias(noParens), stmAlias(pSlashHead)];
    for (const c of cands) {
      const sp = STM32_BLUEPILL_PINS.find((p) => p.name.toUpperCase() === c);
      if (sp) return [sp.localPos[0], sp.localPos[1] + 4.3, sp.localPos[2]];
    }
    const fb = STM32_BLUEPILL_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  if (t === 'RASPBERRY_PI_4' || t.includes('RPI4')) {
    const rpiAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND') return 'GND_1';
      if (tok === '3V3' || tok === '3.3V') return '3V3_1';
      if (tok === '5V' || tok === '+5V' || tok === 'VCC') return '5V_1';
      if (tok === 'SDA') return 'GPIO2';
      if (tok === 'SCL') return 'GPIO3';
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, rpiAlias(noParens), rpiAlias(pSlashHead)];
    for (const c of cands) {
      const rp = RPI4_PINS.find((p) => p.name.toUpperCase() === c || String(p.pinNumber) === c);
      if (rp) return [rp.localPos[0], rp.localPos[1] + 4.3, rp.localPos[2]];
    }
    const fb = RPI4_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  if (t === 'RASPBERRY_PI_PICO' || t === 'RASPBERRY_PI_PICO2') {
    const picoAlias = (tok: string): string => {
      if (tok === 'GND' || tok === 'GROUND' || tok === 'VSS') return 'GND_1';
      if (tok === '3.3V' || tok === 'VCC') return '3V3';
      if (tok === '5V' || tok === '+5V') return 'VBUS';
      if (tok === 'SDA') return 'GP4';
      if (tok === 'SCL') return 'GP5';
      return tok;
    };
    const cands = [rawUp, noTilde, noParens, pSlashHead, picoAlias(noParens), picoAlias(pSlashHead)];
    for (const c of cands) {
      const pp = PICO_PINS.find((p) => p.name.toUpperCase() === c || p.altNames?.some((a) => a.toUpperCase() === c));
      if (pp) return [pp.localPos[0], pp.localPos[1] + 4.3, pp.localPos[2]];
    }
    const fb = PICO_PINS[0].localPos;
    return [fb[0], fb[1] + 4.3, fb[2]];
  }

  return null;
}

function resolveDescriptorMeta(
  type: string,
  comp?: Component3D | CircuitComponent | Component3DMeta
): Component3DMeta | undefined {
  if (!comp) {
    const entry = findCatalogTemplate(type);
    if (!entry) return undefined;
    return {
      templateId: entry.templateId,
      footprint: entry.footprint,
      packageType: entry.packageType,
      mountingType: entry.physicalSpec?.mountingType,
      value: entry.defaultValue,
      pins: entry.pins,
    };
  }
  const c = comp as Partial<Component3D & CircuitComponent & Component3DMeta>;
  const tid = c.templateId;
  const effType = String((c.parameters as Record<string, unknown> | undefined)?.originalType || c.type || type);
  const entry = tid
    ? (getTaxonomyEntryById(tid) || findCatalogTemplate(effType, tid))
    : findCatalogTemplate(effType);
  return {
    templateId: tid || entry?.templateId,
    footprint: c.footprint || (c.parameters?.footprint as string | undefined) || entry?.footprint,
    packageType: c.packageType || (c.parameters?.packageType as string | undefined) || entry?.packageType,
    mountingType: c.mountingType || c.physicalSpec?.mountingType || entry?.physicalSpec?.mountingType,
    value: c.value || entry?.defaultValue,
    pins: (c.pins && c.pins.length > 0 ? c.pins : entry?.pins),
    parameters: c.parameters as Record<string, string | number | boolean> | undefined,
  };
}

function inferDescriptorElevation(typeUpper: string, effUpper: string, isSmd: boolean): { localMinY: number; localMinBodyY: number; pinLength: number } {
  if (isSmd) return { localMinY: 0, localMinBodyY: 0, pinLength: 0 };
  if (effUpper.includes('OLED') || typeUpper === 'DISPLAY_OLED_SSD1306' || typeUpper === 'MODULE_OLED_I2C') {
    return {
      localMinY: OLED_DISPLAY_SPEC.leadBottomY,
      localMinBodyY: OLED_DISPLAY_SPEC.localMinBodyY,
      pinLength: OLED_DISPLAY_SPEC.pinLength,
    };
  }
  if (effUpper.includes('MPU6050') || effUpper.includes('GY521') || effUpper.includes('LORA') || effUpper.includes('SX127') || effUpper.includes('NRF24')) {
    return { localMinY: -5.6, localMinBodyY: 0.0, pinLength: 5.6 };
  }
  if (effUpper.includes('HC05') || effUpper.includes('BLUETOOTH')) {
    return { localMinY: -4.5, localMinBodyY: 1.25, pinLength: 6.0 };
  }
  if (effUpper.includes('SR04') || effUpper.includes('ULTRASONIC') || effUpper.includes('DHT')) {
    return { localMinY: -5.7, localMinBodyY: 0.0, pinLength: 6.0 };
  }
  if (typeUpper === 'ARDUINO_UNO' || typeUpper === 'MCU_ARDUINO_UNO' || typeUpper === 'ARDUINO_MEGA' || typeUpper.includes('RASPBERRY_PI_4')) {
    return { localMinY: 0.0, localMinBodyY: 0.0, pinLength: 0.0 };
  }
  if (typeUpper === 'ARDUINO_NANO' || typeUpper.includes('ESP32') || typeUpper.includes('NODEMCU') || typeUpper.includes('STM32') || typeUpper.includes('PICO')) {
    return { localMinY: -6.0, localMinBodyY: 0.0, pinLength: 6.0 };
  }
  if (typeUpper.includes('DIP') || typeUpper.includes('555') || typeUpper.includes('74HC') || typeUpper.includes('OPAMP') || typeUpper.includes('LM') || typeUpper.includes('ATMEGA') || typeUpper.includes('AT89')) {
    return { localMinY: -5.6, localMinBodyY: 0.0, pinLength: 5.6 };
  }
  return { localMinY: -6.0, localMinBodyY: 0.0, pinLength: 6.0 };
}

/**
 * Single Source of Truth: returns exact pin descriptors { id, label, aliases, x, y, z, localMinY, localMinBodyY, pinLength } (mm)
 * for DISPLAY_OLED_SSD1306, all breadboard-mountable parts, and all MCU header boards.
 */
export function getComponentPinDescriptors3D(
  comp: Component3D | CircuitComponent
): ComponentPinDescriptor3D[] {
  const rawOrigType = String((comp.parameters as Record<string, unknown> | undefined)?.originalType || comp.type || '');
  const effType =
    !((comp.parameters as Record<string, unknown> | undefined)?.originalType) &&
    `${comp.type} ${comp.footprint || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase().includes('LORA')
      ? 'MODULE_LORA_SX1278'
      : rawOrigType;
  const effUpper = effType.toUpperCase();
  const typeUpper = (comp.type || '').toUpperCase();
  const meta = resolveDescriptorMeta(effType, comp);
  const isSmd = isSmdComponent(effType, meta?.footprint, meta?.parameters);
  const elev = inferDescriptorElevation(typeUpper, effUpper, isSmd);

  const makeRow = (
    id: string,
    x: number,
    z: number,
    aliases: string[] = [id.toLowerCase()],
    y = 0,
    label = id.toUpperCase()
  ): ComponentPinDescriptor3D => ({
    id,
    label,
    aliases,
    x,
    y,
    z,
    localMinY: elev.localMinY,
    localMinBodyY: elev.localMinBodyY,
    pinLength: elev.pinLength,
  });

  // 1. OLED Displays (Unified 4-pin I2C DISPLAY_OLED_SSD1306 / OLED_DISPLAY + 8-pin SPI OLED)
  if (effUpper.includes('OLED') || typeUpper === 'DISPLAY_OLED_SSD1306' || typeUpper === 'MODULE_OLED_I2C') {
    return resolveOledPinDescriptors3D({
      type: effType,
      footprint: meta?.footprint,
      templateId: meta?.templateId,
      pins: meta?.pins,
      parameters: meta?.parameters,
    }).map((p) => makeRow(p.id, p.x, p.z, p.aliases, p.y, p.label));
  }

  // 2. MCU / Dev Boards (off-board female headers & breadboard-straddling dev headers)
  if (typeUpper === 'ARDUINO_UNO' || typeUpper === 'MCU_ARDUINO_UNO') {
    return ARDUINO_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase()], p.localPos[1] + 4.2, p.name)
    );
  }
  if (typeUpper === 'ARDUINO_MEGA') {
    return MEGA_PINS.map((p) =>
      makeRow(
        p.name,
        p.localPos[0],
        p.localPos[2],
        [p.name.toLowerCase(), ...(p.altNames || []).map((a) => a.toLowerCase())],
        p.localPos[1] + 4.2,
        p.name
      )
    );
  }
  if (typeUpper === 'ARDUINO_NANO') {
    return NANO_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase()], p.localPos[1] + 4.3, p.name)
    );
  }
  if (typeUpper === 'ESP32_DEVKIT' || typeUpper === 'ESP32_S3' || typeUpper === 'ESP32_C3') {
    return ESP32_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase()], p.localPos[1] + 4.3, p.name)
    );
  }
  if (typeUpper === 'ESP8266_NODEMCU' || typeUpper.includes('NODEMCU')) {
    return NODEMCU_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase()], p.localPos[1] + 4.3, p.name)
    );
  }
  if (typeUpper === 'STM32_BLUEPILL' || typeUpper === 'STM32F103' || typeUpper.includes('BLUEPILL')) {
    return STM32_BLUEPILL_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase()], p.localPos[1] + 4.3, p.name)
    );
  }
  if (typeUpper === 'RASPBERRY_PI_4' || typeUpper.includes('RPI4')) {
    return RPI4_PINS.map((p) =>
      makeRow(p.name, p.localPos[0], p.localPos[2], [p.name.toLowerCase(), String(p.pinNumber)], p.localPos[1] + 4.3, p.name)
    );
  }
  if (typeUpper === 'RASPBERRY_PI_PICO' || typeUpper === 'RASPBERRY_PI_PICO2') {
    return PICO_PINS.map((p) =>
      makeRow(
        p.name,
        p.localPos[0],
        p.localPos[2],
        [p.name.toLowerCase(), ...(p.altNames || []).map((a) => a.toLowerCase())],
        p.localPos[1] + 4.3,
        p.name
      )
    );
  }

  // 3. Breadboard-mountable discrete & signature parts
  if (typeUpper === 'LED') {
    return [
      makeRow('anode', -2.54, 0, ['anode', 'a', '1', '+'], 0, 'A'),
      makeRow('cathode', 2.54, 0, ['cathode', 'k', '2', '-'], 0, 'K'),
    ];
  }
  if (typeUpper === 'DIODE' || typeUpper === 'DIODE_1N4007') {
    return [
      makeRow('1', -5.08, 0, ['1', 'anode', 'a'], 0, 'A'),
      makeRow('2', 5.08, 0, ['2', 'cathode', 'k'], 0, 'K'),
    ];
  }
  if (typeUpper === 'RESISTOR' || typeUpper === 'INDUCTOR') {
    return [
      makeRow('1', -5.08, 0, ['1', 'a'], 0, '1'),
      makeRow('2', 5.08, 0, ['2', 'b'], 0, '2'),
    ];
  }
  if (typeUpper === 'CAPACITOR' || typeUpper === 'CAPACITOR_ELECTROLYTIC') {
    return [
      makeRow('1', -2.54, 0, ['1', '+', 'pos', 'anode'], 0, '+'),
      makeRow('2', 2.54, 0, ['2', '-', 'neg', 'cathode'], 0, '-'),
    ];
  }
  if (typeUpper === 'LED_RGB' || typeUpper === 'ACTUATOR_RGB_LED' || comp.parameters?.model3d === 'led_rgb_5mm') {
    return [
      makeRow('r', -3.81, 0, ['r', '1', 'red'], 0, 'R'),
      makeRow('cc', -1.27, 0, ['cc', 'c', 'com', 'gnd', 'cathode', '-', '2'], 0, 'COM'),
      makeRow('g', 1.27, 0, ['g', '3', 'green'], 0, 'G'),
      makeRow('b', 3.81, 0, ['b', '4', 'blue'], 0, 'B'),
    ];
  }
  if (typeUpper === 'HC_SR04' || typeUpper === 'SENSOR_ULTRASONIC') {
    return [
      makeRow('vcc', -3.81, 0, ['vcc', '1', '5v'], 1.25, 'VCC'),
      makeRow('trig', -1.27, 0, ['trig', '2', 'trigger'], 1.25, 'TRIG'),
      makeRow('echo', 1.27, 0, ['echo', '3'], 1.25, 'ECHO'),
      makeRow('gnd', 3.81, 0, ['gnd', '4', 'ground', '-'], 1.25, 'GND'),
    ];
  }
  if (effUpper.includes('MPU6050') || effUpper.includes('GY521')) {
    if (meta?.pins && meta.pins.length === 4) {
      return [
        makeRow('vcc', -3.81, 0, ['vcc', '1', '5v', '3v3'], 0, 'VCC'),
        makeRow('gnd', -1.27, 0, ['gnd', '2', '-'], 0, 'GND'),
        makeRow('scl', 1.27, 0, ['scl', '3', 'sck'], 0, 'SCL'),
        makeRow('sda', 3.81, 0, ['sda', '4'], 0, 'SDA'),
      ];
    }
    return [
      makeRow('vcc', -8.89, 0, ['vcc', '1'], 0, 'VCC'),
      makeRow('gnd', -6.35, 0, ['gnd', '2'], 0, 'GND'),
      makeRow('scl', -3.81, 0, ['scl', '3'], 0, 'SCL'),
      makeRow('sda', -1.27, 0, ['sda', '4'], 0, 'SDA'),
      makeRow('xda', 1.27, 0, ['xda', '5'], 0, 'XDA'),
      makeRow('xcl', 3.81, 0, ['xcl', '6'], 0, 'XCL'),
      makeRow('ad0', 6.35, 0, ['ad0', '7'], 0, 'AD0'),
      makeRow('int', 8.89, 0, ['int', '8'], 0, 'INT'),
    ];
  }

  // 4. Dynamic catalog/taxonomy parts (including DIP ICs, LoRa, sensors, pushbuttons, transistors)
  if (meta) {
    const dyn = getDynamicTaxonomyPins3D(effType, meta);
    if (dyn && dyn.length > 0) {
      return dyn.map((dp, idx) =>
        makeRow(dp.id, dp.x, dp.z, [dp.id.toLowerCase(), (dp.label || '').toLowerCase(), String(idx + 1)].filter(Boolean), dp.y, dp.label || dp.id)
      );
    }
  }

  return [makeRow('1', -2.54, 0), makeRow('2', 2.54, 0)];
}
