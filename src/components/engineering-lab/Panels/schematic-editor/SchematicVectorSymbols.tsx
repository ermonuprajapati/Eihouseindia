'use client';

import React from 'react';
import { CircuitComponent } from '@/modules/engineering-lab/types';

interface SchematicVectorSymbolProps {
  component: CircuitComponent;
  isSelected?: boolean;
  theme?: 'dark' | 'light';
  isGhost?: boolean;
  isWiringMode?: boolean;
  isSimulating?: boolean;
  simState?: {
    on?: boolean;
    onRed?: boolean;
    onGreen?: boolean;
    onBlue?: boolean;
    redBrightness?: number;
    greenBrightness?: number;
    blueBrightness?: number;
    rLevel?: number;
    gLevel?: number;
    bLevel?: number;
    status?: string;
    burned?: boolean;
    oledFrame?: number[];
    oledInverted?: boolean;
    oledRevision?: number;
  };
  onPinClick?: (e: React.MouseEvent, compId: string, pinId: string, worldX: number, worldY: number) => void;
  onPinHover?: (pinId: string | null) => void;
  hoveredPinId?: string | null;
  onDoubleClick?: (e: React.MouseEvent, comp: CircuitComponent) => void;
}

export function resolveVectorSymbolType(rawType: string, rawSvg?: string): string {
  const t = (rawType || '').toUpperCase().trim();
  const s = (rawSvg || '').toLowerCase().trim();
  if (t === 'ACTUATOR_RGB_LED' || t === 'LED_RGB' || t === 'RGB_LED') return 'LED_RGB';
  if (t === 'LED' || s === 'led') return 'LED';
  if (s === 'resistor' || t.startsWith('RESISTOR') || t === 'FUSIBLE_RESISTOR') return 'RESISTOR';
  if (s === 'potentiometer' || t.includes('POTENTIOMETER')) return 'POTENTIOMETER';
  if (s === 'capacitor' || t.startsWith('CAPACITOR_') || t.startsWith('SUPERCAPACITOR_')) {
    return t.includes('ELECTROLYTIC') || t.includes('TANTALUM') || t.includes('SUPERCAP') ? 'CAPACITOR_ELECTROLYTIC' : 'CAPACITOR';
  }
  if (s === 'inductor' || t.includes('INDUCTOR') || t.includes('CHOKE') || t.includes('FERRITE_BEAD') || t.startsWith('SOLENOID') || t.startsWith('ELECTROMAGNET')) return 'INDUCTOR';
  if (s === 'transformer' || (t.includes('TRANSFORMER') && !t.includes('RELAY_DIFF'))) return 'TRANSFORMER';
  if (s === 'zener' || t.includes('ZENER')) return 'ZENER_DIODE';
  if (s === 'schottky' || t.includes('SCHOTTKY')) return 'SCHOTTKY_DIODE';
  if (s === 'bridge_rectifier' || t.includes('BRIDGE_RECT')) return 'BRIDGE_RECTIFIER';
  if (s === 'scr' || s === 'gto' || s === 'igct' || s === 'lascr' || s === 'scs' || s === 'eto' || s === 'sith' || t === 'SCR' || t === 'GTO' || t === 'IGCT' || t === 'LASCR' || t === 'SCS' || t === 'MCT' || t === 'ETO' || t === 'SITH') return 'SCR';
  if (s === 'triac' || s === 'diac' || s === 'sidac' || s === 'quadrac' || s === 'shockley_diode' || s === 'sbs' || s === 'ac_switch' || s === 'thyristor_module' || t === 'TRIAC' || t === 'DIAC' || t === 'SIDAC' || t === 'QUADRAC' || t === 'SHOCKLEY_DIODE' || t === 'SBS' || t === 'AC_SWITCH' || t === 'THYRISTOR_MODULE') return 'TRIAC';
  if (s === 'igbt' || s === 'jfet_n' || s === 'ujt' || s === 'put' || t === 'IGBT' || t === 'JFET_N' || t === 'UJT' || t === 'PUT') return 'MOSFET_N';
  if (s === 'jfet_p' || t === 'JFET_P') return 'MOSFET_P';
  if (s === 'transistor_array' || s === 'phototransistor' || t === 'PHOTOTRANSISTOR' || t === 'TRANSISTOR') return 'BJT_NPN';
  if (s === 'diode_standard' || t.startsWith('DIODE_')) return 'DIODE';
  if (s === 'ir_emitter' || s === 'laser_diode' || t === 'IR_EMITTER' || t === 'LASER_DIODE') return 'LED';
  if (s === 'fuse' || t.startsWith('FUSE') || t.startsWith('PPTC') || t.startsWith('MOV') || t.startsWith('MLV') || t.startsWith('TVS') || t.startsWith('GDT') || t.startsWith('ESD') || t.startsWith('MCB') || t.startsWith('MCCB') || t.startsWith('RCCB') || t.startsWith('RCBO') || t.startsWith('ACB') || t.startsWith('MPCB') || t.startsWith('SPD') || t.startsWith('INRUSH') || t === 'TCO' || t.startsWith('THERMAL_') || t.startsWith('EFUSE') || t.startsWith('PROTECTION_')) return 'FUSE';
  if (s === 'motor' || t.startsWith('MOTOR_') || t.startsWith('STEPPER_') || t.startsWith('GEAR_MOTOR') || t.startsWith('BRAKE_MOTOR') || t.startsWith('DRIVE_') || t.startsWith('GENERATOR') || t.includes('LINEAR_ACTUATOR') || t.includes('HAPTIC')) return 'MOTOR';
  if (s === 'meter' || t.startsWith('METER_') || t.includes('OSCILLOSCOPE') || t.includes('SIGNAL_GEN')) return 'METER';
  if (s === 'solid_state_relay' || t.startsWith('SSR_') || t === 'SOLID_STATE_RELAY' || t.startsWith('RELAY_') || s === 'contactor' || t.startsWith('CONTACTOR') || t.startsWith('STARTER') || t.startsWith('OVERLOAD_') || t.startsWith('SAFETY_')) return 'RELAY';
  if (s === 'optocoupler' || t === 'OPTOCOUPLER' || s === 'optical_transceiver' || t === 'OPTICAL_TRANSCEIVER') return 'RELAY';
  if (t === 'DISPLAY_OLED_SSD1306' || t === 'OLED_DISPLAY' || s === 'display_oled' || s === 'oled_display' || t.includes('OLED')) return 'DISPLAY_OLED_SSD1306';
  if (t.endsWith('_DISPLAY') || t === 'TOUCH_PANEL' || t === 'DISPLAY_ACCESSORY' || s.includes('display') || s === 'touch_panel') return 'POWER_UNIT';
  if (t.startsWith('VFD') || t.startsWith('SOFTSTARTER') || t.startsWith('PSU_') || t.startsWith('DCDC_') || t.startsWith('POWER_SUPPLY')) return 'POWER_UNIT';
  if (t.startsWith('BUZZER') || t.startsWith('SPEAKER')) return 'BUZZER';
  if (t.includes('CRYSTAL')) return 'CRYSTAL';
  if (t.includes('SOLAR') || t.includes('FUEL_CELL') || t.includes('HARVESTER')) return 'SOLAR_PANEL';
  if (t.startsWith('CONN_') || t.startsWith('HEADER_') || t.startsWith('TERMINAL_') || t.includes('POWER_DISTRIBUTION')) return 'CONNECTOR';
  if (s === 'sensor' || t.startsWith('SENSOR_') || t === 'OPTICAL_SENSOR' || t === 'LDR') return 'SENSOR';
  if (t.startsWith('SWITCH_') || t.startsWith('PUSHBUTTON') || t.startsWith('ESTOP') || t.includes('EMERGENCY_STOP') || t.startsWith('ISOLATOR') || t.startsWith('CHANGEOVER') || t.startsWith('ATS_') || t.startsWith('STS_') || t.startsWith('CAM_SWITCH') || t.startsWith('KEY_SELECTOR') || t.startsWith('CONTROL_STATION') || t.startsWith('PENDANT_STATION')) return 'SWITCH_SPST';
  if (s === 'battery' || t.startsWith('BATTERY_') || t.startsWith('POWER_SOURCE')) return 'BATTERY';
  return t;
}

/**
 * Pure SVG IEEE / IEC Vector Schematic Symbols
 * Renders authentic vector primitives directly inside SVG <g> elements.
 * 100% vector-safe, zero <div> wrappers inside SVG, compatible with standalone SVG exports & JSDOM.
 */
export function SchematicVectorSymbol({
  component,
  isSelected = false,
  theme = 'dark',
  isGhost = false,
  isWiringMode = true,
  isSimulating = false,
  simState,
  onPinClick,
  onPinHover,
  hoveredPinId,
  onDoubleClick,
}: SchematicVectorSymbolProps) {
  const { type, value } = component;
  const rot = component.rotation ?? 0;
  const flipX = Boolean(component.mirrored);
  const flipY = false;
  const designator = component.designator || component.label?.split(' ')[0] || component.type?.slice(0, 3) || 'U';

  const strokeColor = isSelected ? '#10B981' : theme === 'dark' ? '#94A3B8' : '#7C1D1D';
  const fillColor = theme === 'dark' ? '#0F172A' : '#ECE8DC';
  const pinColor = isSelected ? '#34D399' : theme === 'dark' ? '#38BDF8' : '#9A3412';
  const strokeWidth = isSelected ? 2.2 : 1.8;

  const posX = component.x ?? 0;
  const posY = component.y ?? 0;

  const isMcu = [
    'MCU_ARDUINO_UNO',
    'MCU_ARDUINO_NANO',
    'MCU_ARDUINO_MEGA',
    'MCU_ESP32_WROOM',
    'MCU_ESP8266_NODEMCU',
    'MCU_RASPBERRY_PI_PICO',
    'MCU_STM32_BLUEPILL',
    'MCU_ATTINY85',
  ].includes(type);

  const isGround =
    type === 'GROUND' ||
    type === 'GND' ||
    type === 'POWER_GND' ||
    type.includes('GROUND') ||
    component.label?.toUpperCase().includes('GND') ||
    designator.toUpperCase().startsWith('GND');

  const resolvedVectorType = resolveVectorSymbolType(
    type,
    (component as { symbolSvg?: string }).symbolSvg || (component.parameters?.symbolSvg as string | undefined)
  );
  const isOledSymbol = resolvedVectorType === 'DISPLAY_OLED_SSD1306';

  const isIC =
    !isMcu &&
    !isOledSymbol &&
    (type.includes('555') ||
      type.includes('IC_') ||
      type.includes('OPAMP') ||
      type.includes('COMPARATOR') ||
      type.includes('LOGIC') ||
      type.startsWith('MCU_') ||
      type.startsWith('MPU_') ||
      type === 'WIRELESS_MCU' ||
      type === 'DSC' ||
      type === 'DSP' ||
      type === 'GPU_NPU' ||
      type === 'CPLD' ||
      type === 'FPGA' ||
      type === 'SOC_FPGA' ||
      type.startsWith('DRIVER_') ||
      (component.pins && component.pins.length >= 4));

  // Derive pin boundary coordinates to prevent IC boxes burying pins & ensure 0.0px lead-to-pin stubs
  const pinXs = component.pins && component.pins.length > 0 ? component.pins.map((p) => p.x) : [0];
  const pinYs = component.pins && component.pins.length > 0 ? component.pins.map((p) => p.y) : [0];
  const pinMinX = Math.min(...pinXs);
  const pinMaxX = Math.max(...pinXs);
  const pinMinY = Math.min(...pinYs);
  const pinMaxY = Math.max(...pinYs);
  const pinSpanX = pinMaxX - pinMinX;
  const pinSpanY = pinMaxY - pinMinY;
  const hasPins = Boolean(component.pins && component.pins.length >= 2);

  const isQuarterTurn = Math.round(((rot % 180) + 180) % 180) === 90;
  const baseW = component.width
    ? Math.max(isMcu ? 140 : isIC ? 126 : isOledSymbol ? 96 : 60, component.width)
    : isMcu ? 140 : isIC ? 126 : isOledSymbol ? 96 : 60;
  const baseH = component.height
    ? Math.max(isMcu ? 180 : isIC ? 90 : isOledSymbol ? 68 : 40, component.height)
    : isMcu ? 180 : isIC ? 90 : isOledSymbol ? 68 : 40;

  const compW = hasPins ? Math.max(baseW, pinSpanX + (isOledSymbol ? 44 : 24)) : baseW;
  const compH = hasPins ? Math.max(baseH, pinSpanY + (isOledSymbol ? 34 : 24)) : baseH;
  const halfW = compW / 2;
  const halfH = compH / 2;

  // Render symbol-specific vector graphics inside pure SVG
  const renderSymbolGraphic = () => {
    if (isGround) {
      const p = component.pins?.[0] || { x: 0, y: -15 };
      return (
        <g className="sch-symbol-ground">
          <line x1={p.x} y1={p.y} x2={0} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          <line x1="-16" y1="0" x2="16" y2="0" stroke={strokeColor} strokeWidth={2.4} strokeLinecap="round" />
          <line x1="-10" y1="5" x2="10" y2="5" stroke={strokeColor} strokeWidth={2.0} strokeLinecap="round" />
          <line x1="-4" y1="10" x2="4" y2="10" stroke={strokeColor} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      );
    }

    // Symbol-specific vector graphics use module-level resolveVectorSymbolType

    switch (resolvedVectorType) {
      case 'RESISTOR': {
        const p1 = component.pins?.[0] || { x: -30, y: 0 };
        const p2 = component.pins?.[1] || { x: 30, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-resistor">
            {/* Left lead to -18 */}
            <line x1={leftX} y1={0} x2={-18} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Standard IEEE Resistor Zigzag */}
            <path
              d="M -18,0 L -14,-7 L -8,7 L -2,-7 L 4,7 L 10,-7 L 14,7 L 18,0"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Right lead from 18 to rightX */}
            <line x1={18} y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          </g>
        );
      }

      case 'POTENTIOMETER': {
        const p1 = component.pins?.[0] || { x: -30, y: 0 };
        const p2 = component.pins?.[1] || { x: 30, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-potentiometer">
            <line x1={leftX} y1={0} x2={-18} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <path
              d="M -18,0 L -14,-7 L -8,7 L -2,-7 L 4,7 L 10,-7 L 14,7 L 18,0"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <line x1={18} y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Wiper Arrow */}
            <path
              d="M 0,20 L 0,8 M -4,12 L 0,8 L 4,12"
              stroke="#F59E0B"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        );
      }

      case 'CAPACITOR':
      case 'CAPACITOR_ELECTROLYTIC': {
        const isElectrolytic = type === 'CAPACITOR_ELECTROLYTIC' || Boolean(component.parameters?.polarized);
        const p1 = component.pins?.[0] || { x: -25, y: 0 };
        const p2 = component.pins?.[1] || { x: 25, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-capacitor">
            {/* Leads */}
            <line x1={leftX} y1={0} x2={-6} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1={6} y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Left Plate */}
            <line x1="-6" y1="-14" x2="-6" y2="14" stroke={strokeColor} strokeWidth={2.4} strokeLinecap="round" />
            {/* Right Plate (Curved for electrolytic, straight for ceramic) */}
            {isElectrolytic ? (
              <path d="M 6,-14 Q 10,0 6,14" stroke={strokeColor} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            ) : (
              <line x1="6" y1="-14" x2="6" y2="14" stroke={strokeColor} strokeWidth={2.4} strokeLinecap="round" />
            )}
            {/* Positive polarity marker */}
            {isElectrolytic && (
              <text x="-12" y="-8" fill="#EF4444" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                +
              </text>
            )}
          </g>
        );
      }

      case 'INDUCTOR': {
        const p1 = component.pins?.[0] || { x: -25, y: 0 };
        const p2 = component.pins?.[1] || { x: 25, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-inductor">
            <line x1={leftX} y1={0} x2={-18} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <path
              d="M -18,0 A 4.5,4.5 0 0,1 -9,0 A 4.5,4.5 0 0,1 0,0 A 4.5,4.5 0 0,1 9,0 A 4.5,4.5 0 0,1 18,0"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
            />
            <line x1={18} y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          </g>
        );
      }

      case 'BATTERY':
      case 'DC_VOLTAGE': {
        const p1 = component.pins?.[0] || { x: 0, y: -25 };
        const p2 = component.pins?.[1] || { x: 0, y: 25 };
        const topY = Math.min(p1.y, p2.y);
        const botY = Math.max(p1.y, p2.y);
        return (
          <g className="sch-symbol-battery">
            {/* Leads connecting body to exact pin coordinates */}
            <line x1={0} y1={topY} x2={0} y2={-12} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1={0} y1={12} x2={0} y2={botY} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Positive Long Plate */}
            <line x1="-16" y1="-12" x2="16" y2="-12" stroke={strokeColor} strokeWidth={2.5} strokeLinecap="round" />
            {/* Negative Short Plate */}
            <line x1="-9" y1="-4" x2="9" y2="-4" stroke={strokeColor} strokeWidth={3.5} strokeLinecap="round" />
            {/* Secondary Cell */}
            <line x1="-16" y1="4" x2="16" y2="4" stroke={strokeColor} strokeWidth={2.5} strokeLinecap="round" />
            <line x1="-9" y1="12" x2="9" y2="12" stroke={strokeColor} strokeWidth={3.5} strokeLinecap="round" />
            <text x="14" y="-14" fill="#EF4444" fontSize="9" fontWeight="bold" fontFamily="monospace">
              +
            </text>
          </g>
        );
      }

      case 'GROUND':
      case 'GND': {
        const p = component.pins?.[0] || { x: 0, y: -15 };
        return (
          <g className="sch-symbol-ground">
            <line x1={p.x} y1={p.y} x2={0} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1="-14" y1="0" x2="14" y2="0" stroke={strokeColor} strokeWidth={2.2} strokeLinecap="round" />
            <line x1="-9" y1="5" x2="9" y2="5" stroke={strokeColor} strokeWidth={2.0} strokeLinecap="round" />
            <line x1="-4" y1="10" x2="4" y2="10" stroke={strokeColor} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        );
      }

      case 'DIODE':
      case 'DIODE_1N4007':
      case 'ZENER_DIODE':
      case 'SCHOTTKY_DIODE': {
        const p1 = component.pins?.[0] || { x: -25, y: 0 };
        const p2 = component.pins?.[1] || { x: 25, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-diode">
            <line x1={leftX} y1={0} x2={-8} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <polygon points="-8,-8 8,0 -8,8" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="8" y1="-8" x2="8" y2="8" stroke={strokeColor} strokeWidth={2.4} strokeLinecap="round" />
            <line x1="8" y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          </g>
        );
      }

      case 'LED': {
        const p1 = component.pins?.[0] || { x: -25, y: 0 };
        const p2 = component.pins?.[1] || { x: 25, y: 0 };
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        return (
          <g className="sch-symbol-led">
            <line x1={leftX} y1={0} x2={-8} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <polygon points="-8,-8 8,0 -8,8" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
            <line x1="8" y1="-8" x2="8" y2="8" stroke={strokeColor} strokeWidth={2.4} strokeLinecap="round" />
            <line x1="8" y1={0} x2={rightX} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Emission Arrows */}
            <path d="M 0,-10 L 6,-16 M 2,-16 L 6,-16 L 6,-12" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            <path d="M 6,-6 L 12,-12 M 8,-12 L 12,-12 L 12,-8" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </g>
        );
      }

      case 'LED_RGB':
      case 'ACTUATOR_RGB_LED': {
        const pins = component.pins || [];
        const rLevel = isSimulating ? Math.max(0, Math.min(1, simState?.redBrightness ?? simState?.rLevel ?? (simState?.onRed ? 1 : 0))) : 0;
        const gLevel = isSimulating ? Math.max(0, Math.min(1, simState?.greenBrightness ?? simState?.gLevel ?? (simState?.onGreen ? 1 : 0))) : 0;
        const bLevel = isSimulating ? Math.max(0, Math.min(1, simState?.blueBrightness ?? simState?.bLevel ?? (simState?.onBlue ? 1 : 0))) : 0;
        const maxLvl = Math.max(rLevel, gLevel, bLevel);
        const isLit = !simState?.burned && maxLvl > 0.02;
        const mixColor = isLit
          ? `rgb(${Math.round(rLevel * 255)}, ${Math.round(gLevel * 255)}, ${Math.round(bLevel * 255)})`
          : fillColor;
        const isCA = component.parameters?.commonType === 'anode';
        return (
          <g className="sch-symbol-rgb-led">
            <rect x="-18" y="-22" width="36" height="44" rx="4" fill={fillColor} stroke={isLit ? mixColor : strokeColor} strokeWidth={strokeWidth} />
            <circle cx="0" cy="-2" r="10" fill={mixColor} fillOpacity={isLit ? 0.85 : 0.25} stroke={isLit ? mixColor : '#94A3B8'} strokeWidth="1.6" />
            <text x="0" y="16" textAnchor="middle" fill={theme === 'dark' ? '#CBD5E1' : '#334155'} fontSize="7" fontFamily="monospace" fontWeight="bold">
              {isCA ? 'RGB-CA' : 'RGB-CC'}
            </text>
            {pins.map((p) => (
              <g key={`rgb_pin_${p.id}`}>
                <line x1={p.x < 0 ? -18 : p.x > 0 ? 18 : 0} y1={p.y} x2={p.x} y2={p.y} stroke={strokeColor} strokeWidth="1.5" />
                <text x={p.x < 0 ? -14 : p.x > 0 ? 14 : 0} y={p.y + 3} textAnchor={p.x < 0 ? 'start' : p.x > 0 ? 'end' : 'middle'} fill={theme === 'dark' ? '#94A3B8' : '#475569'} fontSize="7.5" fontFamily="monospace">
                  {p.name}
                </text>
              </g>
            ))}
          </g>
        );
      }

      case 'BJT_NPN':
      case 'TRANSISTOR_NPN': {
        const basePin = component.pins?.find((p) => p.id === 'B' || p.x < 0) || { x: -25, y: 0 };
        const colPin = component.pins?.find((p) => p.id === 'C' || (p.x > 0 && p.y < 0)) || { x: 10, y: -25 };
        const emPin = component.pins?.find((p) => p.id === 'E' || (p.x > 0 && p.y > 0)) || { x: 10, y: 25 };
        return (
          <g className="sch-symbol-npn">
            <circle cx="0" cy="0" r="18" stroke={strokeColor} strokeWidth="1.4" fill={fillColor} />
            <line x1={basePin.x} y1={basePin.y} x2={-10} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1="-10" y1="-12" x2="-10" y2="12" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Collector */}
            <line x1="-10" y1="-6" x2={colPin.x} y2="-16" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1={colPin.x} y1="-16" x2={colPin.x} y2={colPin.y} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Emitter with Arrow pointing OUT */}
            <line x1="-10" y1="6" x2={emPin.x} y2="16" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <polygon points={`${emPin.x},16 ${emPin.x - 5},11 ${emPin.x - 2},9`} fill={strokeColor} stroke={strokeColor} />
            <line x1={emPin.x} y1="16" x2={emPin.x} y2={emPin.y} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          </g>
        );
      }

      case 'BJT_PNP':
      case 'TRANSISTOR_PNP': {
        const basePin = component.pins?.find((p) => p.id === 'B' || p.x < 0) || { x: -25, y: 0 };
        const colPin = component.pins?.find((p) => p.id === 'C' || (p.x > 0 && p.y < 0)) || { x: 10, y: -25 };
        const emPin = component.pins?.find((p) => p.id === 'E' || (p.x > 0 && p.y > 0)) || { x: 10, y: 25 };
        return (
          <g className="sch-symbol-pnp">
            <circle cx="0" cy="0" r="18" stroke={strokeColor} strokeWidth="1.4" fill={fillColor} />
            <line x1={basePin.x} y1={basePin.y} x2={-10} y2={0} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1="-10" y1="-12" x2="-10" y2="12" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Collector */}
            <line x1="-10" y1="6" x2={colPin.x} y2="16" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <line x1={colPin.x} y1="16" x2={colPin.x} y2={colPin.y} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            {/* Emitter with Arrow pointing IN */}
            <line x1="-10" y1="-6" x2={emPin.x} y2="-16" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
            <polygon points="-8,-5 -3,-10 -2,-7" fill={strokeColor} stroke={strokeColor} />
            <line x1={emPin.x} y1="-16" x2={emPin.x} y2={emPin.y} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
          </g>
        );
      }

      case 'TRANSFORMER':
        return (
          <g className="sch-symbol-transformer">
            <path d="M -25,-15 L -10,-15 C -6,-15 -6,-5 -10,-5 C -6,-5 -6,5 -10,5 C -6,5 -6,15 -10,15 L -25,15" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="-2" y1="-18" x2="-2" y2="18" stroke={strokeColor} strokeWidth="1.6" />
            <line x1="2" y1="-18" x2="2" y2="18" stroke={strokeColor} strokeWidth="1.6" />
            <path d="M 25,-15 L 10,-15 C 6,-15 6,-5 10,-5 C 6,-5 6,5 10,5 C 6,5 6,15 10,15 L 25,15" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'FUSE':
        return (
          <g className="sch-symbol-fuse">
            <line x1="-25" y1="0" x2="25" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <rect x="-14" y="-6" width="28" height="12" rx="2" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'SWITCH_SPST':
        return (
          <g className="sch-symbol-switch">
            <line x1="-25" y1="0" x2="-10" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="-10" cy="0" r="2.5" fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
            <line x1="-8" y1="-2" x2="10" y2="-10" stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="10" cy="0" r="2.5" fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
            <line x1="10" y1="0" x2="25" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'SCR':
      case 'TRIAC':
        return (
          <g className="sch-symbol-thyristor">
            <line x1="-25" y1="0" x2="-8" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <polygon points="-8,-8 8,0 -8,8" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="8" y1="-8" x2="8" y2="8" stroke={strokeColor} strokeWidth="2.2" />
            <line x1="8" y1="0" x2="25" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <path d="M 8,-5 L 16,-14 L 22,-14" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
          </g>
        );

      case 'BRIDGE_RECTIFIER':
        return (
          <g className="sch-symbol-bridge">
            <polygon points="0,-20 20,0 0,20 -20,0" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'MOTOR':
      case 'METER':
        return (
          <g className="sch-symbol-circle-unit">
            <circle cx="0" cy="0" r="18" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <text x="0" y="4" textAnchor="middle" fill={strokeColor} fontSize="11" fontWeight="bold" fontFamily="monospace">
              {type.includes('METER') ? 'MTR' : 'M'}
            </text>
          </g>
        );

      case 'MOSFET_N':
      case 'MOSFET_P':
        return (
          <g className="sch-symbol-mosfet">
            <circle cx="0" cy="0" r="18" fill={fillColor} stroke={strokeColor} strokeWidth="1.4" />
            <line x1="-25" y1="0" x2="-8" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="-8" y1="-10" x2="-8" y2="10" stroke={strokeColor} strokeWidth="2.2" />
            <line x1="-3" y1="-10" x2="-3" y2="10" stroke={strokeColor} strokeWidth="2" />
            <path d="M -3,-7 L 10,-7 L 10,-25 M -3,7 L 10,7 L 10,25" fill="none" stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'CRYSTAL':
        return (
          <g className="sch-symbol-crystal">
            <line x1="-25" y1="0" x2="-8" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="-8" y1="-10" x2="-8" y2="10" stroke={strokeColor} strokeWidth="2.2" />
            <rect x="-4" y="-12" width="8" height="24" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="8" y1="-10" x2="8" y2="10" stroke={strokeColor} strokeWidth="2.2" />
            <line x1="8" y1="0" x2="25" y2="0" stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'BUZZER':
        return (
          <g className="sch-symbol-buzzer">
            <path d="M -22,-8 L -8,-8 L 6,-16 L 6,16 L -8,8 L -22,8 Z" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <path d="M 11,-7 A 10,10 0 0,1 11,7 M 16,-11 A 15,15 0 0,1 16,11" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );

      case 'RELAY':
        return (
          <g className="sch-symbol-relay">
            <rect x="-24" y="-18" width="48" height="36" rx="3" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} strokeDasharray="3 2" />
            <path d="M -18,-6 C -15,-12 -11,-12 -8,-6 C -5,-12 -1,-12 2,-6" fill="none" stroke="#F59E0B" strokeWidth="1.8" />
            <line x1="-18" y1="8" x2="-2" y2="8" stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="-2" y1="8" x2="12" y2="2" stroke="#10B981" strokeWidth="2" />
            <line x1="12" y1="8" x2="18" y2="8" stroke={strokeColor} strokeWidth={strokeWidth} />
          </g>
        );

      case 'SOLAR_PANEL':
        return (
          <g className="sch-symbol-solar">
            <rect x="-22" y="-14" width="44" height="28" rx="2" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <line x1="-22" y1="0" x2="22" y2="0" stroke={strokeColor} strokeWidth="1.2" />
            <line x1="-7" y1="-14" x2="-7" y2="14" stroke={strokeColor} strokeWidth="1.2" />
            <line x1="7" y1="-14" x2="7" y2="14" stroke={strokeColor} strokeWidth="1.2" />
          </g>
        );

      case 'CONNECTOR':
        return (
          <g className="sch-symbol-connector">
            <rect x="-18" y="-18" width="36" height="36" rx="3" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="-6" cy="-7" r="2.5" fill={pinColor} />
            <circle cx="6" cy="-7" r="2.5" fill={pinColor} />
            <circle cx="-6" cy="7" r="2.5" fill={pinColor} />
            <circle cx="6" cy="7" r="2.5" fill={pinColor} />
          </g>
        );

      case 'SENSOR': {
        const hasSensorPins = Boolean(component.pins && component.pins.length >= 2);
        const topPinsOnly = hasSensorPins && pinMinY < 0 && pinMaxY <= 0;
        const bodyTop = topPinsOnly ? Math.max(-halfH + 6, pinMinY + 7) : -18;
        const bodyBottom = Math.max(18, halfH - 2);
        const bodyH = bodyBottom - bodyTop;
        const bHalfW = Math.max(26, compW / 2 - 2);
        const isMpu = type.includes('MPU6050') || (component.label || '').toUpperCase().includes('MPU') || (value || '').toUpperCase().includes('IMU');
        const centerLabel = isMpu ? 'MPU6050' : (type.includes('POWER') || type.includes('PSU') || type.includes('VFD') ? 'PWR' : 'SNS');
        return (
          <g className="sch-symbol-module">
            <rect
              x={-bHalfW}
              y={bodyTop}
              width={bHalfW * 2}
              height={bodyH}
              rx="4"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            {component.pins?.map((pin) => (
              <g key={`sns_pin_${pin.id}`}>
                <line
                  x1={pin.x}
                  y1={pin.y < 0 ? bodyTop : pin.y > bodyBottom ? bodyBottom : pin.y}
                  x2={pin.x}
                  y2={pin.y}
                  stroke={theme === 'dark' ? '#64748B' : '#94A3B8'}
                  strokeWidth="1.5"
                />
                {pin.name && (() => {
                  const lblY = pin.y < 0 ? bodyTop + 8.5 : bodyBottom - 5;
                  return (
                    <g transform={`translate(${pin.x}, ${lblY}) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) rotate(${-rot})`}>
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={theme === 'dark' ? '#E2E8F0' : '#334155'}
                        fontSize={isQuarterTurn ? '5' : '5.5'}
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {pin.name}
                      </text>
                    </g>
                  );
                })()}
              </g>
            ))}
            <g transform={`translate(0, ${topPinsOnly ? (bodyTop + bodyBottom) / 2 + 4 : 0}) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) rotate(${-rot})`}>
              <circle cx="0" cy="-6" r="4.5" fill="none" stroke={pinColor} strokeWidth="1.4" />
              <text x="0" y="7" textAnchor="middle" fill={strokeColor} fontSize="7" fontFamily="monospace" fontWeight="bold">
                {centerLabel}
              </text>
            </g>
          </g>
        );
      }

      case 'POWER_UNIT':
        return (
          <g className="sch-symbol-module">
            <rect x="-24" y="-16" width="48" height="32" rx="4" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />
            <circle cx="0" cy="-2" r="6" fill="none" stroke={pinColor} strokeWidth="1.6" />
            <text x="0" y="12" textAnchor="middle" fill={strokeColor} fontSize="7.5" fontFamily="monospace" fontWeight="bold">
              PWR
            </text>
          </g>
        );

      case 'OLED_DISPLAY':
      case 'DISPLAY_OLED_SSD1306': {
        const frameW = Math.max(88, compW - 4);
        const topPinsOnly = hasPins && pinMinY < 0 && pinMaxY <= 0;
        const bodyTop = topPinsOnly ? Math.max(-halfH + 4, pinMinY + 6) : -Math.max(26, halfH - 4);
        const bodyBottom = Math.max(26, halfH - 2);
        const bodyH = bodyBottom - bodyTop;
        const fHalfW = frameW / 2;
        const screenTop = bodyTop + 20;
        const screenH = Math.max(20, bodyH - 24);
        const screenCenterY = screenTop + screenH / 2;
        const oledFrame = simState?.oledFrame;
        const oledInv = Boolean(simState?.oledInverted);
        const hasLiveOled = Boolean(isSimulating && simState?.on && oledFrame && oledFrame.length >= 1024);
        let topZonePath = '';
        let mainZonePath = '';
        if (hasLiveOled && oledFrame) {
          for (let py = 0; py < 64; py++) {
            const page = Math.floor(py / 8);
            const bit = 1 << (py & 7);
            let runStart = -1;
            let rowStr = '';
            for (let px = 0; px <= 128; px++) {
              const rawOn = px < 128 ? (oledFrame[page * 128 + px] & bit) !== 0 : false;
              const pixOn = px < 128 ? (oledInv ? !rawOn : rawOn) : false;
              if (pixOn && runStart === -1) {
                runStart = px;
              } else if (!pixOn && runStart !== -1) {
                rowStr += `M${runStart} ${py}h${px - runStart}v1h-${px - runStart}z`;
                runStart = -1;
              }
            }
            if (rowStr) {
              if (py < 16 && !oledInv) topZonePath += rowStr;
              else mainZonePath += rowStr;
            }
          }
        }
        return (
          <g className="sch-symbol-oled">
            <rect
              x={-fHalfW}
              y={bodyTop}
              width={frameW}
              height={bodyH}
              rx="4"
              fill={theme === 'dark' ? '#0B1220' : '#ECE8DC'}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
            />
            <rect
              x={-fHalfW + 5}
              y={screenTop}
              width={frameW - 10}
              height={screenH}
              rx="2"
              fill="#000000"
              stroke="#22D3EE"
              strokeWidth="1.3"
            />
            {hasLiveOled ? (
              <svg
                x={-fHalfW + 6}
                y={screenTop + 1}
                width={Math.max(10, frameW - 12)}
                height={Math.max(10, screenH - 2)}
                viewBox="0 0 128 64"
                preserveAspectRatio="none"
              >
                {topZonePath && <path d={topZonePath} fill="#FFFFFF" />}
                {mainZonePath && <path d={mainZonePath} fill="#22D3EE" />}
              </svg>
            ) : (
              <g transform={`translate(0, ${screenCenterY}) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) rotate(${-rot})`}>
                {isQuarterTurn ? (
                  <>
                    <text
                      x="0"
                      y="-3.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#22D3EE"
                      fontSize="6.2"
                      fontWeight="bold"
                      fontFamily="monospace"
                      className="select-none"
                    >
                      OLED
                    </text>
                    <text
                      x="0"
                      y="4.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#E2E8F0"
                      fontSize="5.8"
                      fontWeight="bold"
                      fontFamily="monospace"
                      className="select-none"
                    >
                      {isSimulating && simState?.on ? 'ON' : '0.96"'}
                    </text>
                  </>
                ) : (
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#22D3EE"
                    fontSize="7.5"
                    fontWeight="bold"
                    fontFamily="monospace"
                    className="select-none"
                  >
                    {isSimulating && simState?.on ? 'I2C 0x3C ON' : 'OLED 0.96"'}
                  </text>
                )}
              </g>
            )}
            {component.pins?.map((pin) => {
              const labelY = pin.y < 0 ? bodyTop + 10.5 : bodyBottom - 8.5;
              const anchorX = pin.x;
              return (
                <g key={`oled_pin_${pin.id}`}>
                  <line
                    x1={pin.x}
                    y1={pin.y < 0 ? bodyTop : bodyBottom}
                    x2={pin.x}
                    y2={pin.y}
                    stroke={theme === 'dark' ? '#64748B' : '#94A3B8'}
                    strokeWidth="1.5"
                  />
                  {pin.name && (
                    <g transform={`translate(${anchorX}, ${labelY}) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) rotate(${-rot})`}>
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={theme === 'dark' ? '#F1F5F9' : '#1E293B'}
                        fontSize={isQuarterTurn ? '6.2' : '6.0'}
                        fontFamily="monospace"
                        fontWeight="bold"
                        className="select-none"
                      >
                        {pin.name}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      }

      case 'TIMER_555':
      case 'OPAMP_LM358':
      case 'OPAMP_LM324':
      case 'OPAMP_LM741':
      case 'COMPARATOR_LM393':
      case 'IC_74HC14':
      case 'IC_74HC04':
      case 'IC_74HC00':
      case 'IC_74HC08':
      case 'IC_74HC32':
      case 'IC_74HC86':
      case 'LOGIC_74HC595':
      case 'LOGIC_CD4017':
      case 'IC_ULN2003':
      case 'IC_L293D':
      default: {
        // Multi-Pin Integrated Circuit or MCU Module
        // Derive package body span from pin coordinates so IC box NEVER grows wider than pinMaxX - pinMinX and buries pins!
        const leadLen = 14;
        const icHalfW = hasPins && pinSpanX > 0
          ? Math.max(22, Math.min(compW / 2, pinSpanX / 2 - leadLen))
          : Math.max(22, compW / 2 - 20);
        const icW = icHalfW * 2;
        const icHalfH = hasPins && pinSpanY > 0
          ? Math.max(28, Math.max(compH / 2, pinSpanY / 2 + 10))
          : compH / 2;
        const icH = icHalfH * 2;

        return (
          <g className="sch-symbol-ic">
            {/* Main IC Package Body */}
            <rect
              x={-icHalfW}
              y={-icHalfH}
              width={icW}
              height={icH}
              rx="4"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              className="drop-shadow-sm"
            />
            {/* Package Alignment U-Notch */}
            <path
              d={`M -7,${-icHalfH} A 7,7 0 0,0 7,${-icHalfH}`}
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.8"
            />
            {/* Center Label for IC or MCU (kept upright & away from top/bottom pin rows) */}
            <g transform={`rotate(${-rot})`}>
              <text
                x="0"
                y={component.pins?.some((p) => Math.abs(p.y) > 0 && Math.abs(p.x) > 0) ? 4 : -4}
                textAnchor="middle"
                fill={theme === 'dark' ? '#E2E8F0' : '#1E293B'}
                fontSize={isMcu ? '11' : '9.5'}
                fontWeight="bold"
                fontFamily="monospace"
                className="select-none"
              >
                {isMcu ? component.label?.split(' ')[0] || type.replace('MCU_', '') : value || type.replace('IC_', '')}
              </text>
            </g>

            {/* Pin Stubs & Pin Name Labels extending from IC Body */}
            {component.pins?.map((pin) => {
              const isLeft = pin.x < 0;
              const isRight = pin.x > 0;
              const isTop = pin.y < 0 && Math.abs(pin.y) > icHalfH - 5;
              const isBottom = pin.y > 0 && pin.y > icHalfH - 5;

              // Lead stub connecting package boundary directly to terminal (0.0px gap)
              let stubX1 = 0;
              let stubY1 = pin.y;
              if (isLeft) stubX1 = -icHalfW;
              else if (isRight) stubX1 = icHalfW;
              else if (isTop) {
                stubX1 = pin.x;
                stubY1 = -icHalfH;
              } else if (isBottom) {
                stubX1 = pin.x;
                stubY1 = icHalfH;
              }

              return (
                <g key={`stub_${pin.id}`}>
                  {/* Pin Lead Line */}
                  <line
                    x1={stubX1}
                    y1={stubY1}
                    x2={pin.x}
                    y2={pin.y}
                    stroke={theme === 'dark' ? '#64748B' : '#94A3B8'}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  {/* Pin Name Text Inside Body */}
                  {pin.name && (
                    <text
                      x={isLeft ? -icHalfW + 5 : isRight ? icHalfW - 5 : pin.x}
                      y={pin.y + 3}
                      textAnchor={isLeft ? 'start' : isRight ? 'end' : 'middle'}
                      fill={theme === 'dark' ? '#94A3B8' : '#475569'}
                      fontSize="8"
                      fontFamily="monospace"
                      fontWeight="500"
                    >
                      {pin.name}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      }
    }
  };

  return (
    <g
      data-testid={`sch-comp-${component.id}`}
      data-comp-id={component.id}
      data-comp-type={type}
      transform={`translate(${posX}, ${posY}) rotate(${rot}) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`}
      className={`sch-component ${isGhost ? 'pointer-events-none' : 'cursor-move'} select-none ${isSelected ? 'sch-selected' : ''}`}
      onDoubleClick={(e) => !isGhost && onDoubleClick && onDoubleClick(e, component)}
    >
      {/* Transparent Click Hit-Box covering entire component footprint */}
      <rect
        data-testid={`sch-comp-hit-${component.id}`}
        x={-halfW - 6}
        y={-halfH - 6}
        width={compW + 12}
        height={compH + 12}
        fill="transparent"
        pointerEvents={isGhost ? 'none' : 'all'}
      />

      {/* Selection Glow / Reticle */}
      {isSelected && !isGhost && (
        <rect
          x={-halfW - 8}
          y={-halfH - 8}
          width={compW + 16}
          height={compH + 16}
          rx="6"
          fill="rgba(16, 185, 129, 0.08)"
          stroke="#10B981"
          strokeWidth="1.5"
          strokeDasharray="4 2"
          className="pointer-events-none"
        />
      )}

      {/* Real Vector Schematic Symbol Graphic */}
      {renderSymbolGraphic()}

      {/* Reference Designator (U1, R1, C1, LED1, BT1) - Keep upright, unmirrored & clear of pins/wires at ALL rotations */}
      {(() => {
        const uprightHalfH = isQuarterTurn ? halfW : halfH;
        const hasTopOnlyPins = hasPins && pinMinY < 0 && pinMaxY <= 0;
        const rad = (rot * Math.PI) / 180;
        const rotatedPinDirY = -Math.cos(rad);
        const topPinsExitUp = hasTopOnlyPins && rotatedPinDirY < -0.5;
        const topPinsExitDown = hasTopOnlyPins && rotatedPinDirY > 0.5;
        let designatorOffsetY = -uprightHalfH - 8;
        let valueOffsetY = uprightHalfH + 16;
        if (isOledSymbol) {
          designatorOffsetY = -uprightHalfH - (topPinsExitUp ? 20 : 12);
          valueOffsetY = uprightHalfH + (topPinsExitDown ? 24 : 16);
        } else if (resolvedVectorType === 'SENSOR' && hasTopOnlyPins) {
          if (topPinsExitUp) {
            designatorOffsetY = uprightHalfH + 14;
            valueOffsetY = uprightHalfH + 27;
          } else if (topPinsExitDown) {
            designatorOffsetY = -uprightHalfH - 21;
            valueOffsetY = -uprightHalfH - 8;
          } else {
            designatorOffsetY = -uprightHalfH - 12;
            valueOffsetY = uprightHalfH + 16;
          }
        } else if (isOledSymbol) {
          designatorOffsetY = -uprightHalfH - 12;
        }
        return (
          <g transform={`scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1}) rotate(${-rot})`}>
            <text
              data-testid={`sch-designator-${component.id}`}
              x="0"
              y={designatorOffsetY}
              textAnchor="middle"
              fill={theme === 'dark' ? '#34D399' : '#0F5132'}
              fontSize="11"
              fontWeight="bold"
              fontFamily="monospace"
              className="pointer-events-none drop-shadow-sm select-none"
            >
              {designator}
            </text>

            {/* Component Nominal Value (10kΩ, 100nF, NE555) - Placed cleanly below symbol (suppressed for GND/0V) */}
            {!isGround && value && value !== '0V' && (
              <text
                data-testid={`sch-value-${component.id}`}
                x="0"
                y={valueOffsetY}
                textAnchor="middle"
                fill={theme === 'dark' ? '#CBD5E1' : '#1E242B'}
                fontSize="10"
                fontWeight="600"
                fontFamily="monospace"
                className="pointer-events-none drop-shadow-sm select-none"
              >
                {value}
              </text>
            )}
          </g>
        );
      })()}

      {/* Interactive Pin Connection Terminals */}
      {!isGhost &&
        component.pins?.map((pin) => {
          const isHovered = hoveredPinId === `${component.id}:${pin.id}`;
          // Compute rotated & flipped world coordinates
          let px = pin.x;
          const py = pin.y;
          if (flipX) px = -px;
          const rad = (rot * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const wx = Math.round(posX + px * cos - py * sin);
          const wy = Math.round(posY + px * sin + py * cos);

          return (
            <g
              key={pin.id}
              data-testid={`sch-pin-${component.id}-${pin.id}`}
              data-pin-id={pin.id}
              data-comp-id={component.id}
              data-local-x={pin.x}
              data-local-y={pin.y}
              transform={`translate(${pin.x}, ${pin.y})`}
              className={isWiringMode ? "cursor-pointer group/pin" : "group/pin"}
              onMouseDown={(e) => {
                if (isWiringMode && onPinClick) {
                  e.stopPropagation();
                  onPinClick(e, component.id, pin.id, wx, wy);
                }
              }}
              onClick={(e) => {
                if (isWiringMode) {
                  e.stopPropagation();
                }
              }}
              onMouseEnter={() => onPinHover && onPinHover(`${component.id}:${pin.id}`)}
              onMouseLeave={() => onPinHover && onPinHover(null)}
            >
              {/* Transparent Hit Target for Pin (Radius 11 active in wiring mode, none in select mode) */}
              <circle
                r={isWiringMode ? 11 : 0}
                fill="transparent"
                pointerEvents={isWiringMode ? "all" : "none"}
              />
              {/* Visual Snap Target Ring */}
              <circle
                r={isHovered ? 6 : 4}
                fill={isHovered ? '#10B981' : theme === 'dark' ? '#0F172A' : '#ECE8DC'}
                stroke={isHovered ? '#D97706' : pinColor}
                strokeWidth={isHovered ? 2.5 : 1.6}
                pointerEvents={isWiringMode ? "all" : "none"}
                className="transition-all"
              />
              {/* Hover Tooltip Flag */}
              {isHovered && (
                <g transform="translate(0, -14)" className="pointer-events-none">
                  <rect
                    x="-20"
                    y="-10"
                    width="40"
                    height="14"
                    rx="3"
                    fill="#0B1528"
                    stroke="#38BDF8"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill="#38BDF8"
                    fontSize="8"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {pin.name || pin.id}
                  </text>
                </g>
              )}
            </g>
          );
        })}
    </g>
  );
}
