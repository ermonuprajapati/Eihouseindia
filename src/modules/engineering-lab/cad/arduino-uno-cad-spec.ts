/**
 * Official Arduino Uno R3 (A000066) CAD Specification
 * Parsed directly from official Autodesk EAGLE CAD files:
 * - Board: UNO-TH_Rev3e.brd
 * - Schematic: UNO-TH_Rev3e.sch
 *
 * All coordinates in millimeters (mm).
 * Center origin convention for 3D coordinate space:
 * - Board width: 68.58 mm (approx 68.6 mm)
 * - Board depth / height: 53.34 mm (approx 53.4 mm)
 * - Center CAD offset: X_c = 34.29 mm, Y_c = 26.67 mm
 * - 3D coordinates: x_3d = x_cad - 34.29, z_3d = -(y_cad - 26.67) = 26.67 - y_cad
 */

export interface CadOutlineSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  curve?: number | null;
}

export interface CadHoleSpec {
  id: string;
  cadX: number;
  cadY: number;
  x3d: number;
  z3d: number;
  drillMm: number;
}

export interface CadComponentSpec {
  name: string;
  cadX: number;
  cadY: number;
  x3d: number;
  z3d: number;
  rot: string;
  pkg: string;
  val: string;
  description: string;
}

export const ARDUINO_UNO_CAD_DIMENSIONS = {
  widthMm: 68.58,
  depthMm: 53.34,
  thicknessMm: 1.6,
  centerCadX: 34.29,
  centerCadY: 26.67,
} as const;

/**
 * Official Layer 20 Board Outline Wires from UNO-TH_Rev3e.brd
 */
export const ARDUINO_UNO_CAD_OUTLINE: CadOutlineSegment[] = [
  { x1: 64.516, y1: 53.34, x2: 66.04, y2: 51.816, curve: null },
  { x1: 66.04, y1: 40.386, x2: 68.58, y2: 37.846, curve: null },
  { x1: 68.58, y1: 37.846, x2: 68.58, y2: 5.08, curve: null },
  { x1: 68.58, y1: 5.08, x2: 66.04, y2: 2.54, curve: null },
  { x1: 66.04, y1: 2.54, x2: 66.04, y2: 1.0, curve: null },
  { x1: 66.04, y1: 1.0, x2: 65.04, y2: 0.0, curve: -90 },
  { x1: 65.04, y1: 0.0, x2: 1.0, y2: 0.0, curve: null },
  { x1: 1.0, y1: 0.0, x2: 0.0, y2: 1.0, curve: -90 },
  { x1: 0.0, y1: 1.0, x2: 0.0, y2: 52.34, curve: null },
  { x1: 0.0, y1: 52.34, x2: 1.0, y2: 53.34, curve: -90 },
  { x1: 1.0, y1: 53.34, x2: 64.516, y2: 53.34, curve: null },
  { x1: 66.04, y1: 51.816, x2: 66.04, y2: 40.386, curve: null },
];

/**
 * Official 4 M3 Plated Factory Mounting Holes from UNO-TH_Rev3e.brd
 */
export const ARDUINO_UNO_CAD_HOLES: CadHoleSpec[] = [
  { id: 'HOLE_1', cadX: 66.04, cadY: 35.56, x3d: 31.75, z3d: -8.89, drillMm: 3.2 },
  { id: 'HOLE_2', cadX: 66.04, cadY: 7.62, x3d: 31.75, z3d: 19.05, drillMm: 3.2 },
  { id: 'HOLE_3', cadX: 15.24, cadY: 50.8, x3d: -19.05, z3d: -24.13, drillMm: 3.2 },
  { id: 'HOLE_4', cadX: 13.97, cadY: 2.54, x3d: -20.32, z3d: 24.13, drillMm: 3.2 },
];

/**
 * Key Component Placements extracted 1:1 from UNO-TH_Rev3e.brd
 */
export const ARDUINO_UNO_CAD_COMPONENTS: Record<string, CadComponentSpec> = {
  X2: {
    name: 'X2',
    cadX: 3.81,
    cadY: 38.10,
    x3d: -30.48,
    z3d: -11.43,
    rot: 'R0',
    pkg: 'PN61729',
    val: 'USB-B_TH',
    description: 'USB Type-B Female Through-Hole Connector',
  },
  X1: {
    name: 'X1',
    cadX: 5.334,
    cadY: 8.382,
    x3d: -28.96,
    z3d: 18.29,
    rot: 'R0',
    pkg: 'POWERSUPPLY_DC-21MM',
    val: 'DC-21MM',
    description: '2.1mm Center-Positive DC Power Barrel Jack',
  },
  RESET: {
    name: 'RESET',
    cadX: 6.35,
    cadY: 49.403,
    x3d: -27.94,
    z3d: -22.73,
    rot: 'R0',
    pkg: 'TS42',
    val: 'TS42031-160R-TR-7260',
    description: 'Tactile Momentary Reset Pushbutton',
  },
  ZU4: {
    name: 'ZU4',
    cadX: 46.355,
    cadY: 16.383,
    x3d: 12.06,
    z3d: 10.29,
    rot: 'R0',
    pkg: 'DIL28-3',
    val: 'ATMEGA328P-PU',
    description: 'Microchip ATmega328P 8-Bit MCU in 28-Pin DIP Socket',
  },
  U3: {
    name: 'U3',
    cadX: 19.939,
    cadY: 34.671,
    x3d: -14.35,
    z3d: -8.00,
    rot: 'R0',
    pkg: 'MLF32',
    val: 'ATMEGA16U2-MU(R)',
    description: 'ATmega16U2 USB-to-Serial Converter (QFN-32)',
  },
  ICSP: {
    name: 'ICSP',
    cadX: 64.897,
    cadY: 27.94,
    x3d: 30.61,
    z3d: -1.27,
    rot: 'R0',
    pkg: '2X03',
    val: '3x2 M',
    description: '2x3 Male ICSP Header for ATmega328P',
  },
  ICSP1: {
    name: 'ICSP1',
    cadX: 18.288,
    cadY: 46.228,
    x3d: -16.00,
    z3d: -19.56,
    rot: 'R0',
    pkg: '2X03',
    val: '3x2 M',
    description: '2x3 Male ICSP1 Header for ATmega16U2',
  },
  Y1: {
    name: 'Y1',
    cadX: 18.923,
    cadY: 26.162,
    x3d: -15.37,
    z3d: 0.51,
    rot: 'R0',
    pkg: 'QS',
    val: '16MHz',
    description: '16.000 MHz Crystal Oscillator for ATmega16U2',
  },
  Y2: {
    name: 'Y2',
    cadX: 41.275,
    cadY: 24.892,
    x3d: 6.98,
    z3d: 1.78,
    rot: 'R0',
    pkg: 'RESONATOR',
    val: '16MHZ',
    description: '16.000 MHz CSTCE Ceramic Resonator for ATmega328P',
  },
  U1: {
    name: 'U1',
    cadX: 7.747,
    cadY: 17.399,
    x3d: -26.54,
    z3d: 9.27,
    rot: 'R0',
    pkg: 'SOT223',
    val: 'NCP1117ST50T3G',
    description: '5V Low-Dropout Linear Voltage Regulator (SOT-223)',
  },
  U2: {
    name: 'U2',
    cadX: 21.971,
    cadY: 15.24,
    x3d: -12.32,
    z3d: 11.43,
    rot: 'R0',
    pkg: 'SOT23-DBV',
    val: 'LP2985-33DBVR',
    description: '3.3V Ultra-Low-Dropout Linear Regulator (SOT-23-5)',
  },
  U5: {
    name: 'U5',
    cadX: 19.05,
    cadY: 20.32,
    x3d: -15.24,
    z3d: 6.35,
    rot: 'R0',
    pkg: 'MSOP08',
    val: 'LMV358IDGKR',
    description: 'Dual Rail-to-Rail Operational Amplifier Comparator',
  },
  PC1: {
    name: 'PC1',
    cadX: 25.527,
    cadY: 9.144,
    x3d: -8.76,
    z3d: 17.53,
    rot: 'R0',
    pkg: 'PANASONIC_D',
    val: '47u',
    description: '47µF 25V Aluminum Electrolytic Filter Capacitor',
  },
  PC2: {
    name: 'PC2',
    cadX: 18.415,
    cadY: 9.144,
    x3d: -15.88,
    z3d: 17.53,
    rot: 'R0',
    pkg: 'PANASONIC_D',
    val: '47u',
    description: '47µF 25V Aluminum Electrolytic Filter Capacitor',
  },
  F1: {
    name: 'F1',
    cadX: 4.064,
    cadY: 26.543,
    x3d: -30.23,
    z3d: 0.13,
    rot: 'R0',
    pkg: 'L1812',
    val: 'MF-MSMF050-2 500mA',
    description: '500mA Resettable PTC Polyfuse for USB Bus Protection',
  },
  D1: {
    name: 'D1',
    cadX: 21.59,
    cadY: 2.794,
    x3d: -12.70,
    z3d: 23.88,
    rot: 'R0',
    pkg: 'SMB',
    val: 'M7',
    description: '1A Reverse Polarity Protection Diode (SMB)',
  },
  ON: {
    name: 'ON',
    cadX: 58.42,
    cadY: 36.576,
    x3d: 24.13,
    z3d: -9.91,
    rot: 'R0',
    pkg: 'CHIP-LED0805',
    val: 'GREEN',
    description: 'Power ON Status Indicator LED (SMD 0805 Green)',
  },
  L: {
    name: 'L',
    cadX: 27.94,
    cadY: 42.164,
    x3d: -6.35,
    z3d: -15.49,
    rot: 'R0',
    pkg: 'CHIP-LED0805',
    val: 'YELLOW',
    description: 'SCK / Pin 13 Activity Indicator LED (SMD 0805 Amber)',
  },
  TX: {
    name: 'TX',
    cadX: 27.94,
    cadY: 36.576,
    x3d: -6.35,
    z3d: -9.91,
    rot: 'R0',
    pkg: 'CHIP-LED0805',
    val: 'YELLOW',
    description: 'USB Serial Transmit LED (SMD 0805 Amber)',
  },
  RX: {
    name: 'RX',
    cadX: 27.94,
    cadY: 34.29,
    x3d: -6.35,
    z3d: -7.62,
    rot: 'R0',
    pkg: 'CHIP-LED0805',
    val: 'YELLOW',
    description: 'USB Serial Receive LED (SMD 0805 Amber)',
  },
};

/**
 * Coordinate transform helpers
 */
export function cadTo3DCoords(cadX: number, cadY: number): [number, number] {
  return [
    Math.round((cadX - ARDUINO_UNO_CAD_DIMENSIONS.centerCadX) * 100) / 100,
    Math.round((ARDUINO_UNO_CAD_DIMENSIONS.centerCadY - cadY) * 100) / 100,
  ];
}

export function cadToCanvasCoords(
  cadX: number,
  cadY: number,
  width: number = 2048,
  height: number = 1536
): [number, number] {
  const x = (cadX / ARDUINO_UNO_CAD_DIMENSIONS.widthMm) * width;
  // CAD Y=0 is bottom, Canvas Y=0 is top
  const y = ((ARDUINO_UNO_CAD_DIMENSIONS.depthMm - cadY) / ARDUINO_UNO_CAD_DIMENSIONS.depthMm) * height;
  return [x, y];
}
