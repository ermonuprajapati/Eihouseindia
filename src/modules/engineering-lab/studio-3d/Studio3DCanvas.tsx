'use client';

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Canvas, ThreeEvent, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Html, Environment, Lightformer } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  Trash2,
  Plus,
  X,
  Compass,
  Search,
  Cpu,
  RotateCcw,
  RotateCw,
  Unplug,
  MoveLeft,
  MoveRight,
  MoveUp,
  MoveDown,
  MousePointer,
  Cable,
  Tag,
  ChevronUp,
  ChevronDown,
  ArrowDownToLine,
  FlipHorizontal,
  Focus,
  Maximize2,
  Minimize2,
  Hand,
} from 'lucide-react';
import { toast } from 'sonner';
import { Component3D, Wire3D, CircuitComponent, CircuitWire } from '@/modules/engineering-lab/types';

declare module '@/modules/engineering-lab/types' {
  interface Component3D {
    rotX?: number;
    rotZ?: number;
  }
}
import { COMPONENT_CATALOG, findCatalogTemplate } from '../circuit-engine/component-catalog';
import {
  MASTER_25_CATEGORIES,
  getCategory25ForComponent,
  getSimulationBadgeInfo,
} from '../circuit-engine/component-categories-25';
import { Breadboard3D } from './Breadboard3D';
import {
  BreadboardHole3D,
  HOLE_BY_ID,
  HOLES_BY_TIE_GROUP,
  findNearestHole830,
  findNearestFreeHole830,
  findNearestUnoccupiedHole,
  START_X,
  PITCH_X,
  BREADBOARD_TOP_Y,
  getComponentElevationSpec,
  getComponentFootprint,
  computeComponentGroundElevation,
  stepAngle45,
  nudgeComponent3D,
  rotateComponent45,
  resetComponentOrientation,
  snapComponentToSurface,
  flipComponent3D,
  resolveComp3DMeta,
  getComponentPinOffsets,
  isBreadboardMountableComponent,
  getBreadboardPinAssignment,
  resolveBreadboardPinTable,
  doesFootprintOverlapBreadboard,
  areAllPinsInBreadboardHoles,
} from './breadboard-topology';
import { getDynamicTaxonomyPins3D, isGenuine9VBatteryModel } from './resolve-3d-model';
import { ArduinoMega3D, MEGA_PINS } from './models/ArduinoMega3D';
import { ArduinoUno3D, ARDUINO_PINS } from './models/ArduinoUno3D';
import { ArduinoNano3D, NANO_PINS } from './models/ArduinoNano3D';
import { Esp32DevKit3D, ESP32_PINS } from './models/Esp32DevKit3D';
import { NodeMcuEsp8266_3D, NODEMCU_PINS } from './models/NodeMcuEsp8266_3D';
import { Stm32BluePill_3D, STM32_BLUEPILL_PINS } from './models/Stm32BluePill_3D';
import { RaspberryPi4_3D, RPI4_PINS } from './models/RaspberryPi4_3D';
import { RaspberryPiPico3D, PICO_PINS } from './models/RaspberryPiPico3D';
import { Led3D } from './models/Led3D';
import { Resistor3D } from './models/Resistor3D';
import { Battery9V3D } from './models/Battery9V3D';
import { Pushbutton3D } from './models/Pushbutton3D';
import { ServoSG903D } from './models/ServoSG903D';
import { Lcd1602_3D } from './models/Lcd1602_3D';
import { RgbLed3D } from './models/RgbLed3D';
import { Buzzer3D } from './models/Buzzer3D';
import { Diode3D } from './models/Diode3D';
import { Ldr3D } from './models/Ldr3D';
import { SlideSwitch3D } from './models/SlideSwitch3D';
import { BurnSmokeFX } from './models/BurnSmokeFX';
import { TransistorTO92_3D } from './models/TransistorTO92_3D';
import { TransistorTO220_3D } from './models/TransistorTO220_3D';
import { Inductor3D } from './models/Inductor3D';
import { HcSr04_3D } from './models/HcSr04_3D';
import { CapacitorCeramic3D } from './models/CapacitorCeramic3D';
import { CapacitorElectrolytic3D } from './models/CapacitorElectrolytic3D';
import { Wire3DTube, buildWire3DCurvePoints } from './Wire3DTube';
import { SharedComponent3D, resolve3DModelType, isSmdComponent } from './SharedComponent3D';
import { getHoleTieGroup, getComponentPinHole } from './breadboard-wire-resolver';
import {
  OLED_DISPLAY_SPEC,
  resolveBoardPinLocalPos,
  resolveOledPinDescriptors3D,
  resolveOledPinLocalPos,
} from './component-pin-descriptors';

export { resolveBoardPinLocalPos };


// =========================================================================
// Hardware-Grade HC-05 Serial Bluetooth SPP Module 3D Model
// =========================================================================
export function BluetoothHC05_3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isSelected = false,
  isPowered = true,
  onPinClick,
  hoveredPin,
  onHoverPin,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  isSelected?: boolean;
  isPowered?: boolean;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
}) {
  const materials = useMemo(() => {
    return {
      pcbCarrier: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#0284C7', // Deep blue breakout PCB
        roughness: 0.35,
        transparent: false,
        opacity: 1,
        depthWrite: true,
      }),
      daughterBoard: new THREE.MeshStandardMaterial({
        color: '#0369A1',
        roughness: 0.4,
      }),
      rfShield: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.95,
        roughness: 0.15,
      }),
      ledBlue: new THREE.MeshStandardMaterial({
        color: isPowered ? '#38BDF8' : '#64748B',
        emissive: isPowered ? new THREE.Color('#38BDF8') : new THREE.Color('#000000'),
        emissiveIntensity: isPowered ? 1.5 : 0,
      }),
      headerBlack: new THREE.MeshStandardMaterial({
        color: '#18181B',
        roughness: 0.8,
      }),
      pinGold: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.9,
        roughness: 0.15,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
    };
  }, [isSelected, isPowered]);

  // Silkscreen texture with "HC-05", pin labels "STATE RXD TXD GND VCC EN"
  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 1024);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 32px monospace';
    ctx.fillText('HC-05 BLUETOOTH', 256, 540);
    ctx.font = '24px monospace';
    ctx.fillText('V2.0+EDR SPP', 256, 580);

    // 6 Pin Labels at bottom edge
    const pinLabels = ['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN'];
    ctx.font = 'bold 26px monospace';
    pinLabels.forEach((label, i) => {
      const px = ((-6.35 + i * 2.54 + 8.0) / 16.0) * 512;
      ctx.save();
      ctx.translate(px, 940);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useEffect(() => {
    return () => {
      silkscreenTexture?.dispose();
    };
  }, [silkscreenTexture]);

  const pins = [
    { name: 'STATE', aliases: ['state', '1'], x: -6.35, label: 'STATE' },
    { name: 'RXD', aliases: ['rxd', 'rx', '2'], x: -3.81, label: 'RXD' },
    { name: 'TXD', aliases: ['txd', 'tx', '3'], x: -1.27, label: 'TXD' },
    { name: 'GND', aliases: ['gnd', 'ground', '4', '-'], x: 1.27, label: 'GND' },
    { name: 'VCC', aliases: ['vcc', 'power', '5v', '5', '+'], x: 3.81, label: 'VCC' },
    { name: 'EN', aliases: ['en', 'key', '6'], x: 6.35, label: 'EN' },
  ];

  return (
    <group position={position} rotation={rotation}>
      {/* 1. Carrier Breakout Blue PCB (16mm x 36mm x 1.6mm) lying flat on XZ plane */}
      <mesh position={[0, 0.8, 0]} material={materials.pcbCarrier} castShadow receiveShadow>
        <boxGeometry args={[16.0, 1.6, 36.0]} />
      </mesh>

      {/* 2. Top Silkscreen Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[15.6, 35.6]} />
          <meshBasicMaterial map={silkscreenTexture} transparent />
        </mesh>
      )}

      {/* 3. Surface-Mounted Bluetooth Daughterboard */}
      <mesh position={[0, 2.0, -4.5]} material={materials.daughterBoard}>
        <boxGeometry args={[13.5, 0.8, 25.0]} />
      </mesh>

      {/* 4. Golden Meander Trace Antenna at top edge */}
      <group position={[0, 2.42, -13.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[11.0, 5.0]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* 5. Metal RF Shielding Can with stamped markings */}
      <mesh position={[0, 2.7, -3.5]} material={materials.rfShield} castShadow>
        <boxGeometry args={[12.5, 1.4, 13.0]} />
      </mesh>

      {/* 6. Onboard Status LED (0805 SMD) */}
      <mesh position={[-4.5, 2.5, 5.5]} material={materials.ledBlue}>
        <boxGeometry args={[1.2, 0.6, 2.0]} />
      </mesh>
      {isPowered && (
        <pointLight position={[-4.5, 3.5, 5.5]} color="#38BDF8" intensity={0.5} distance={15} />
      )}

      {/* 7. Key Pushbutton Switch */}
      <mesh position={[4.5, 2.5, 5.5]} material={materials.headerBlack}>
        <boxGeometry args={[2.5, 1.0, 2.5]} />
      </mesh>

      {/* 8. 6-Pin Header at Bottom Edge (z = 16.0) */}
      <group position={[0, 2.05, 16.0]}>
        <mesh material={materials.headerBlack}>
          <boxGeometry args={[15.5, 2.5, 2.5]} />
        </mesh>

        {pins.map((p) => {
          const isHovered =
            hoveredPin === p.name ||
            (hoveredPin && (hoveredPin.toUpperCase() === p.name || p.aliases.includes(hoveredPin.toLowerCase())));
          return (
            <group key={p.name} position={[p.x, 0, 0]}>
              <mesh position={[0, -3.0, 0]} material={materials.pinGold}>
                <boxGeometry args={[0.64, 7.0, 0.64]} />
              </mesh>
              {/* Terminal Target with Generous Hitbox & Hover Ring */}
              <mesh
                position={[0, 0.5, 0]}
                material={isHovered ? materials.pinHover : materials.pinGold}
              >
                <sphereGeometry args={[isHovered ? 0.9 : 0.6, 12, 12]} />
              </mesh>
              {isHovered && (
                <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.5, 1.3, 24]} />
                  <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
                </mesh>
              )}
              <mesh
                position={[0, 0.5, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  const worldPos = new THREE.Vector3();
                  e.object.getWorldPosition(worldPos);
                  onPinClick?.(p.name, worldPos);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverPin?.(p.name);
                }}
                onPointerOut={() => onHoverPin?.(null)}
              >
                <sphereGeometry args={[1.8, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

interface Library3DItem {
  type: string;
  label: string;
  category: 'boards' | 'passive' | 'semiconductors' | 'sensors';
  subCategory?: string;
  is3DReady?: boolean;
  value: string;
  desc: string;
  defaultPos: [number, number, number];
  params: Record<string, number | string | boolean>;
}

export const LIBRARY_3D_COMPONENTS: Library3DItem[] = [
  // Microcontrollers & Power
  {
    type: 'ARDUINO_MEGA',
    label: 'Arduino Mega 2560 R3',
    category: 'boards',
    subCategory: 'mcu',
    is3DReady: true,
    value: 'ATmega2560',
    desc: 'High-performance MCU with 54 Digital I/O, 16 Analog Inputs, 4 UARTs, and 16MHz clock',
    defaultPos: [0, 0, 75] as [number, number, number],
    params: { mcu: 'ATmega2560', clock: '16MHz', logicVoltage: 5 },
  },
  {
    type: 'ARDUINO_UNO',
    label: 'Arduino Uno R3',
    category: 'boards',
    subCategory: 'mcu',
    is3DReady: true,
    value: 'ATmega328P',
    desc: 'Classic dev board with ATmega328P, 16MHz, USB, and digital/analog headers',
    defaultPos: [0, 0, 65] as [number, number, number],
    params: { mcu: 'ATmega328P', clock: '16MHz', logicVoltage: 5 },
  },
  {
    type: 'ARDUINO_NANO',
    label: 'Arduino Nano V3',
    category: 'boards',
    subCategory: 'mcu',
    is3DReady: true,
    value: 'ATmega328P',
    desc: 'Breadboard-friendly compact MCU with 30-pin DIP footprint',
    defaultPos: [0, 8.5, 0] as [number, number, number],
    params: { mcu: 'ATmega328P', clock: '16MHz', logicVoltage: 5 },
  },
  {
    type: 'ESP32_DEVKIT',
    label: 'ESP32 DevKit V1',
    category: 'boards',
    subCategory: 'mcu',
    is3DReady: true,
    value: 'ESP32-WROOM-32',
    desc: 'Dual-core 240MHz Wi-Fi & Bluetooth microcontroller with 30-pin header',
    defaultPos: [0, 0, -65] as [number, number, number],
    params: { mcu: 'ESP32', clock: '240MHz', logicVoltage: 3.3 },
  },
  {
    type: 'RASPBERRY_PI_PICO',
    label: 'Raspberry Pi Pico (RP2040)',
    category: 'boards',
    subCategory: 'mcu',
    is3DReady: true,
    value: 'RP2040',
    desc: 'Dual ARM Cortex-M0+ 133MHz microcontroller with 40-pin breadboard-friendly layout',
    defaultPos: [0, 8.5, -50] as [number, number, number],
    params: { mcu: 'RP2040', clock: '133MHz', logicVoltage: 3.3 },
  },
  {
    type: 'BATTERY_9V',
    label: '9V Alkaline Battery',
    category: 'boards',
    subCategory: 'power',
    is3DReady: true,
    value: '9V',
    desc: 'Standard 9V block battery with top positive & negative snap terminals',
    defaultPos: [-95, 0, 0] as [number, number, number],
    params: { voltage: 9, capacityMah: 550 },
  },

  // Passive
  {
    type: 'RESISTOR',
    label: 'Resistor 1/4W (Axial)',
    category: 'passive',
    subCategory: 'resistive',
    is3DReady: true,
    value: '1kΩ',
    desc: 'Axial ceramic body with 4-band EIA color coding and bent wire leads',
    defaultPos: [10, 8.5, -3.34] as [number, number, number],
    params: { resistance: 1000, powerRating: 0.25 },
  },
  {
    type: 'POTENTIOMETER',
    label: 'Rotary Potentiometer 10k',
    category: 'passive',
    subCategory: 'resistive',
    is3DReady: true,
    value: '10kΩ',
    desc: '3-pin breadboard-mountable trimmer with rotating control dial',
    defaultPos: [-30, 8.5, -3.34] as [number, number, number],
    params: { totalResistance: 10000, wiperPosition: 0.5 },
  },
  {
    type: 'CAPACITOR',
    label: 'Ceramic Disc Capacitor',
    category: 'passive',
    subCategory: 'capacitive',
    is3DReady: true,
    value: '100nF',
    desc: '100nF (0.1µF) decoupling ceramic disc capacitor (Code 104)',
    defaultPos: [25, 8.5, -3.34] as [number, number, number],
    params: { capacitance: 1e-7, maxVoltage: 50 },
  },
  {
    type: 'CAPACITOR_ELECTROLYTIC',
    label: 'Electrolytic Capacitor 10µF',
    category: 'passive',
    subCategory: 'capacitive',
    is3DReady: true,
    value: '10µF',
    desc: 'Radial aluminum electrolytic can with white negative polarity stripe',
    defaultPos: [35, 8.5, -3.34] as [number, number, number],
    params: { capacitance: 1e-5, maxVoltage: 25 },
  },
  {
    type: 'PUSHBUTTON',
    label: 'Tactile Pushbutton 6mm',
    category: 'passive',
    subCategory: 'switches',
    is3DReady: true,
    value: 'NO',
    desc: '4-pin SPST momentary tactile switch straddling breadboard center',
    defaultPos: [-15, 8.5, 0] as [number, number, number],
    params: { switchState: false },
  },

  // Semiconductors & ICs
  {
    type: 'LED',
    label: '5mm LED (Diffused Red)',
    category: 'semiconductors',
    subCategory: 'diodes',
    is3DReady: true,
    value: 'Red',
    desc: '5mm diffused domed lens with live brightness and color emission',
    defaultPos: [0, 8.5, -3.34] as [number, number, number],
    params: { color: '#EF4444', forwardVoltage: 2.0, forwardCurrent: 0.02 },
  },
  {
    type: 'LED_RGB',
    label: 'RGB LED (Common Cathode)',
    category: 'semiconductors',
    subCategory: 'diodes',
    is3DReady: true,
    value: 'RGB',
    desc: '4-lead RGB through-hole LED with independent Red, Green, Blue control',
    defaultPos: [50, 8.5, -3.34] as [number, number, number],
    params: { color: 'RGB', type: 'common_cathode' },
  },
  {
    type: 'TIMER_555',
    label: 'NE555 Timer IC (DIP-8)',
    category: 'semiconductors',
    subCategory: 'ics',
    is3DReady: true,
    value: 'NE555',
    desc: 'Classic 8-pin precision bipolar timer IC for astable & monostable pulses',
    defaultPos: [-45, 8.5, 0] as [number, number, number],
    params: { ic: 'NE555', supplyMin: 4.5, supplyMax: 16 },
  },

  // Sensors & Actuators
  {
    type: 'MODULE_BLUETOOTH_HC05',
    label: 'HC-05 Bluetooth Module',
    category: 'sensors',
    subCategory: 'communication',
    is3DReady: true,
    value: 'Bluetooth 2.0+EDR',
    desc: 'Serial SPP Bluetooth transceiver breakout module with 6-pin header and PCB antenna',
    defaultPos: [95, 0, 45] as [number, number, number],
    params: { baudRate: 9600 },
  },
  {
    type: 'HC_SR04',
    label: 'HC-SR04 Ultrasonic Sonar',
    category: 'sensors',
    subCategory: 'sensors',
    is3DReady: true,
    value: '2-400cm',
    desc: 'Distance sensor with Transmitter & Receiver transducers and 4-pin header',
    defaultPos: [95, 0, 0] as [number, number, number],
    params: { minRangeCm: 2, maxRangeCm: 400 },
  },
  {
    type: 'SERVO_SG90',
    label: 'SG90 Micro Servo 9g',
    category: 'sensors',
    subCategory: 'actuators',
    is3DReady: true,
    value: '180°',
    desc: 'Miniature 9-gram servo motor with geared rotating horn and 3-pin cable',
    defaultPos: [95, 0, -45] as [number, number, number],
    params: { minAngle: 0, maxAngle: 180, currentAngle: 90 },
  },
  {
    type: 'LCD_1602',
    label: 'LCD 16x2 Character Display',
    category: 'sensors',
    subCategory: 'displays',
    is3DReady: true,
    value: '16x2 HD44780',
    desc: '16-character by 2-line alphanumeric LCD module with LED backlight',
    defaultPos: [0, 0, -100] as [number, number, number],
    params: { rows: 2, cols: 16, controller: 'HD44780' },
  },
  {
    type: 'BUZZER_ACTIVE',
    label: 'Active Piezo Buzzer 5V',
    category: 'sensors',
    subCategory: 'actuators',
    is3DReady: true,
    value: '5V Piezo',
    desc: 'Continuous tone piezo sound transducer with top acoustic aperture',
    defaultPos: [-60, 8.5, -3.34] as [number, number, number],
    params: { frequencyHz: 2300, ratedVoltage: 5 },
  },
  {
    type: 'DIODE',
    label: '1N4007 Rectifier Diode',
    category: 'semiconductors',
    subCategory: 'diodes',
    is3DReady: true,
    value: '1000V 1A',
    desc: 'Standard silicon rectifier diode in DO-41 package with cathode band',
    defaultPos: [15, 8.5, 8.42] as [number, number, number],
    params: { forwardV: 0.7, maxCurrent: 1.0 },
  },
  {
    type: 'SENSOR_LDR',
    label: 'Photoresistor (LDR GL5528)',
    category: 'sensors',
    subCategory: 'sensors',
    is3DReady: true,
    value: '10k-1MΩ',
    desc: 'Light-dependent resistor with serpentine cadmium-sulfide photoconductive track',
    defaultPos: [-20, 8.5, 8.42] as [number, number, number],
    params: { darkResistance: 1000000, lightResistance: 10000 },
  },
  {
    type: 'SLIDE_SWITCH',
    label: 'Mini Slide Switch (SPDT)',
    category: 'passive',
    subCategory: 'switches',
    is3DReady: true,
    value: 'SPDT',
    desc: '3-pin breadboard-friendly slide switch for DC power and signal routing',
    defaultPos: [-5, 8.5, 8.42] as [number, number, number],
    params: { closed: false },
  },
  {
    type: 'INDUCTOR',
    label: 'Fixed Inductor 10mH (Axial)',
    category: 'passive',
    subCategory: 'inductive',
    is3DReady: true,
    value: '10mH',
    desc: 'Axial molded RF choke with color code rings and tinned wire leads',
    defaultPos: [45, 8.5, 8.42] as [number, number, number],
    params: { inductance: 0.01 },
  },
  {
    type: 'BJT_NPN',
    label: 'NPN Transistor (2N2222A / TO-92)',
    category: 'semiconductors',
    subCategory: 'transistors',
    is3DReady: true,
    value: '2N2222A',
    desc: 'Bipolar NPN transistor in TO-92 plastic package with E-B-C pinout',
    defaultPos: [20, 8.5, 0] as [number, number, number],
    params: { beta: 100 },
  },
  {
    type: 'BJT_PNP',
    label: 'PNP Transistor (2N2907A / TO-92)',
    category: 'semiconductors',
    subCategory: 'transistors',
    is3DReady: true,
    value: '2N2907A',
    desc: 'Bipolar PNP transistor in TO-92 plastic package with E-B-C pinout',
    defaultPos: [30, 8.5, 0] as [number, number, number],
    params: { beta: 100 },
  },
  {
    type: 'MOSFET_N',
    label: 'N-Channel Power MOSFET (IRF540N / TO-220)',
    category: 'semiconductors',
    subCategory: 'transistors',
    is3DReady: true,
    value: 'IRF540N',
    desc: '100V 33A N-channel power MOSFET with TO-220 metal tab heatsink',
    defaultPos: [-45, 8.5, -8.42] as [number, number, number],
    params: { vgsTh: 3.0, rdsOn: 0.044 },
  },
  {
    type: 'MOSFET_P',
    label: 'P-Channel Power MOSFET (IRF9540N / TO-220)',
    category: 'semiconductors',
    subCategory: 'transistors',
    is3DReady: true,
    value: 'IRF9540N',
    desc: '-100V 23A P-channel power MOSFET with TO-220 metal tab heatsink',
    defaultPos: [-35, 8.5, -8.42] as [number, number, number],
    params: { vgsTh: -3.0, rdsOn: 0.117 },
  },
  {
    type: 'OPAMP_LM358',
    label: 'LM358 Dual Op-Amp (DIP-8)',
    category: 'semiconductors',
    subCategory: 'ics',
    is3DReady: true,
    value: 'LM358',
    desc: 'Dual low-power operational amplifier in standard 8-pin DIP package',
    defaultPos: [-25, 8.5, 0] as [number, number, number],
    params: { ic: 'LM358' },
  },
  {
    type: 'OPAMP_LM741',
    label: 'LM741 Single Op-Amp (DIP-8)',
    category: 'semiconductors',
    subCategory: 'ics',
    is3DReady: true,
    value: 'LM741',
    desc: 'Classic general purpose operational amplifier in 8-pin DIP package',
    defaultPos: [-10, 8.5, 0] as [number, number, number],
    params: { ic: 'LM741' },
  },
  {
    type: 'REGULATOR_7805',
    label: 'LM7805 5V Voltage Regulator (TO-220)',
    category: 'semiconductors',
    subCategory: 'power',
    is3DReady: true,
    value: 'LM7805',
    desc: '3-terminal 1.5A positive voltage regulator in TO-220 package',
    defaultPos: [5, 8.5, -8.42] as [number, number, number],
    params: { vOut: 5.0 },
  },
];

interface DragFrameControllerProps {
  draggingCompId: string | null;
  components3d: Component3D[];
  occupiedHoleIds: Set<string>;
  hasBreadboard: boolean;
  breadboardCount?: number;
  onUpdateComponent3D: (comp: Component3D) => void;
}

export interface PinLabelItem {
  id: string;
  label: string;
  localPos: [number, number, number];
  voltage?: string;
  type?: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST' | 'CLK';
  description?: string;
}

const UNO_PIN_METADATA: Record<string, { label: string; voltage: string; type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST'; description: string }> = {
  D0: { label: 'D0 (RX)', voltage: '5V', type: 'UART', description: 'UART0 Serial RX' },
  D1: { label: 'D1 (TX)', voltage: '5V', type: 'UART', description: 'UART0 Serial TX' },
  RX: { label: 'RX0 (D0)', voltage: '5V', type: 'UART', description: 'UART0 Serial RX' },
  TX: { label: 'TX1 (D1)', voltage: '5V', type: 'UART', description: 'UART0 Serial TX' },
  D2: { label: '2 (D2)', voltage: '5V', type: 'GPIO', description: 'External Interrupt 0' },
  D3: { label: '~3 (D3)', voltage: '5V', type: 'PWM', description: 'Timer2 8-bit PWM' },
  D4: { label: '4 (D4)', voltage: '5V', type: 'GPIO', description: 'Digital GPIO (PD4)' },
  D5: { label: '~5 (D5)', voltage: '5V', type: 'PWM', description: 'Timer0 8-bit PWM' },
  D6: { label: '~6 (D6)', voltage: '5V', type: 'PWM', description: 'Timer0 8-bit PWM' },
  D7: { label: '7 (D7)', voltage: '5V', type: 'GPIO', description: 'Digital GPIO (PD7)' },
  D8: { label: '8 (D8)', voltage: '5V', type: 'GPIO', description: 'Digital GPIO (PB0)' },
  D9: { label: '~9 (D9)', voltage: '5V', type: 'PWM', description: 'Timer1 16-bit PWM' },
  D10: { label: '~10 (D10)', voltage: '5V', type: 'PWM', description: 'Timer1 PWM / SPI SS' },
  D11: { label: '~11 (D11)', voltage: '5V', type: 'SPI', description: 'SPI MOSI / Timer2 PWM' },
  D12: { label: '12 (D12)', voltage: '5V', type: 'SPI', description: 'SPI MISO' },
  D13: { label: '13 (D13)', voltage: '5V', type: 'SPI', description: 'SPI SCK / Onboard LED' },
  GND_TOP: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_3: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  AREF: { label: 'AREF', voltage: '0-5V', type: 'ADC', description: 'Analog Voltage Reference' },
  SDA: { label: 'SDA', voltage: '5V', type: 'I2C', description: 'I2C Data Bus' },
  SCL: { label: 'SCL', voltage: '5V', type: 'I2C', description: 'I2C Clock Bus' },
  IOREF: { label: 'IOREF', voltage: '5V', type: 'PWR', description: 'I/O Reference Voltage' },
  RESET: { label: 'RESET', voltage: '5V', type: 'RST', description: 'Active-Low Reset' },
  '3V3': { label: '3.3V', voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Out' },
  '5V': { label: '5V', voltage: '5V', type: 'PWR', description: '5V Main Power Rail' },
  GND: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_1: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_2: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  VIN: { label: 'VIN', voltage: '7-12V', type: 'PWR', description: 'External Power Input' },
  A0: { label: 'A0', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 0' },
  A1: { label: 'A1', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 1' },
  A2: { label: 'A2', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 2' },
  A3: { label: 'A3', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 3' },
  A4: { label: 'A4 (SDA)', voltage: '0-5V', type: 'I2C', description: 'Analog In 4 / I2C SDA' },
  A5: { label: 'A5 (SCL)', voltage: '0-5V', type: 'I2C', description: 'Analog In 5 / I2C SCL' },
};

const NANO_PIN_METADATA: Record<string, { label: string; voltage: string; type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST'; description: string }> = {
  D0: { label: 'D0 (RX)', voltage: '5V', type: 'UART', description: 'UART0 Serial RX' },
  D1: { label: 'D1 (TX)', voltage: '5V', type: 'UART', description: 'UART0 Serial TX' },
  RESET: { label: 'RESET', voltage: '5V', type: 'RST', description: 'Active-Low Reset' },
  RESET_2: { label: 'RESET', voltage: '5V', type: 'RST', description: 'Active-Low Reset' },
  GND_1: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_2: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  D2: { label: 'D2 (INT0)', voltage: '5V', type: 'GPIO', description: 'External Interrupt 0' },
  D3: { label: 'D3 (~PWM)', voltage: '5V', type: 'PWM', description: 'Timer2 8-bit PWM' },
  D4: { label: 'D4', voltage: '5V', type: 'GPIO', description: 'Digital GPIO' },
  D5: { label: 'D5 (~PWM)', voltage: '5V', type: 'PWM', description: 'Timer0 8-bit PWM' },
  D6: { label: 'D6 (~PWM)', voltage: '5V', type: 'PWM', description: 'Timer0 8-bit PWM' },
  D7: { label: 'D7', voltage: '5V', type: 'GPIO', description: 'Digital GPIO' },
  D8: { label: 'D8', voltage: '5V', type: 'GPIO', description: 'Digital GPIO' },
  D9: { label: 'D9 (~PWM)', voltage: '5V', type: 'PWM', description: 'Timer1 16-bit PWM' },
  D10: { label: 'D10 (~PWM)', voltage: '5V', type: 'PWM', description: 'Timer1 PWM / SPI SS' },
  D11: { label: 'D11 (~PWM)', voltage: '5V', type: 'SPI', description: 'SPI MOSI / Timer2 PWM' },
  D12: { label: 'D12 (MISO)', voltage: '5V', type: 'SPI', description: 'SPI MISO' },
  D13: { label: 'D13 (SCK)', voltage: '5V', type: 'SPI', description: 'SPI SCK / Onboard LED' },
  '3V3': { label: '3.3V', voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Out' },
  AREF: { label: 'AREF', voltage: '0-5V', type: 'ADC', description: 'Analog Reference' },
  A0: { label: 'A0', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 0' },
  A1: { label: 'A1', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 1' },
  A2: { label: 'A2', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 2' },
  A3: { label: 'A3', voltage: '0-5V', type: 'ADC', description: '10-bit Analog Input 3' },
  A4: { label: 'A4 (SDA)', voltage: '0-5V', type: 'I2C', description: 'Analog In 4 / I2C SDA' },
  A5: { label: 'A5 (SCL)', voltage: '0-5V', type: 'I2C', description: 'Analog In 5 / I2C SCL' },
  A6: { label: 'A6', voltage: '0-5V', type: 'ADC', description: '10-bit Analog In (Dedicated)' },
  A7: { label: 'A7', voltage: '0-5V', type: 'ADC', description: '10-bit Analog In (Dedicated)' },
  '5V': { label: '5V', voltage: '5V', type: 'PWR', description: '5V Main Power Rail' },
  VIN: { label: 'VIN', voltage: '7-12V', type: 'PWR', description: 'External DC Input' },
};

const ESP32_PIN_METADATA: Record<string, { label: string; voltage: string; type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST'; description: string }> = {
  EN: { label: 'EN', voltage: '3.3V', type: 'RST', description: 'Chip Enable / Active-High Reset' },
  VP: { label: 'VP (GPIO36)', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH0 / Sensor VP (Input only)' },
  VN: { label: 'VN (GPIO39)', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH3 / Sensor VN (Input only)' },
  D34: { label: 'GPIO34', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH6 (Input only)' },
  D35: { label: 'GPIO35', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH7 (Input only)' },
  D32: { label: 'GPIO32', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH4 / Touch9 / PWM' },
  D33: { label: 'GPIO33', voltage: '3.3V', type: 'ADC', description: 'ADC1_CH5 / Touch8 / PWM' },
  D25: { label: 'GPIO25', voltage: '3.3V', type: 'ADC', description: 'DAC1 / ADC2_CH8 / PWM' },
  D26: { label: 'GPIO26', voltage: '3.3V', type: 'ADC', description: 'DAC2 / ADC2_CH9 / PWM' },
  D27: { label: 'GPIO27', voltage: '3.3V', type: 'GPIO', description: 'Touch7 / ADC2_CH7 / PWM' },
  D14: { label: 'GPIO14', voltage: '3.3V', type: 'SPI', description: 'HSPI_CLK / Touch6 / PWM' },
  D12: { label: 'GPIO12', voltage: '3.3V', type: 'SPI', description: 'HSPI_MISO / Touch5 / Boot' },
  D13: { label: 'GPIO13', voltage: '3.3V', type: 'SPI', description: 'HSPI_MOSI / Touch4 / PWM' },
  GND_1: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_2: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  VIN: { label: 'VIN', voltage: '5V', type: 'PWR', description: '5V Power In (from USB/External)' },
  '3V3': { label: '3.3V', voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Output' },
  D15: { label: 'GPIO15', voltage: '3.3V', type: 'SPI', description: 'HSPI_CS / Touch3 / PWM' },
  D2: { label: 'GPIO2', voltage: '3.3V', type: 'GPIO', description: 'Onboard Blue LED / Touch2 / Boot' },
  D4: { label: 'GPIO4', voltage: '3.3V', type: 'GPIO', description: 'Touch0 / ADC2_CH0 / PWM' },
  RX2: { label: 'RX2 (GPIO16)', voltage: '3.3V', type: 'UART', description: 'UART2 Serial RX' },
  TX2: { label: 'TX2 (GPIO17)', voltage: '3.3V', type: 'UART', description: 'UART2 Serial TX' },
  D5: { label: 'GPIO5', voltage: '3.3V', type: 'SPI', description: 'VSPI_CS / PWM' },
  D18: { label: 'GPIO18', voltage: '3.3V', type: 'SPI', description: 'VSPI_SCK / PWM' },
  D19: { label: 'GPIO19', voltage: '3.3V', type: 'SPI', description: 'VSPI_MISO / PWM' },
  D21: { label: 'GPIO21 (SDA)', voltage: '3.3V', type: 'I2C', description: 'I2C Wire SDA' },
  RX0: { label: 'RX0 (GPIO3)', voltage: '3.3V', type: 'UART', description: 'UART0 Serial RX' },
  TX0: { label: 'TX0 (GPIO1)', voltage: '3.3V', type: 'UART', description: 'UART0 Serial TX' },
  D22: { label: 'GPIO22 (SCL)', voltage: '3.3V', type: 'I2C', description: 'I2C Wire SCL' },
  D23: { label: 'GPIO23', voltage: '3.3V', type: 'SPI', description: 'VSPI_MOSI / PWM' },
};

const PICO_PIN_METADATA: Record<string, { label: string; voltage: string; type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST'; description: string }> = {
  GP0: { label: 'GP0 (UART0 TX)', voltage: '3.3V', type: 'UART', description: 'UART0 TX / I2C0 SDA / SPI0 RX' },
  GP1: { label: 'GP1 (UART0 RX)', voltage: '3.3V', type: 'UART', description: 'UART0 RX / I2C0 SCL / SPI0 CS' },
  GND_1: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_2: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_3: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_4: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_5: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_6: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_7: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GND_8: { label: 'GND', voltage: '0V', type: 'GND', description: 'Ground' },
  GP2: { label: 'GP2', voltage: '3.3V', type: 'I2C', description: 'I2C1 SDA / SPI0 SCK' },
  GP3: { label: 'GP3', voltage: '3.3V', type: 'I2C', description: 'I2C1 SCL / SPI0 TX' },
  GP4: { label: 'GP4', voltage: '3.3V', type: 'UART', description: 'UART1 TX / I2C0 SDA' },
  GP5: { label: 'GP5', voltage: '3.3V', type: 'UART', description: 'UART1 RX / I2C0 SCL' },
  GP6: { label: 'GP6', voltage: '3.3V', type: 'I2C', description: 'I2C1 SDA / PWM3A' },
  GP7: { label: 'GP7', voltage: '3.3V', type: 'I2C', description: 'I2C1 SCL / PWM3B' },
  GP8: { label: 'GP8', voltage: '3.3V', type: 'UART', description: 'UART1 TX / SPI1 RX' },
  GP9: { label: 'GP9', voltage: '3.3V', type: 'UART', description: 'UART1 RX / SPI1 CS' },
  GP10: { label: 'GP10', voltage: '3.3V', type: 'SPI', description: 'SPI1 SCK / I2C1 SDA' },
  GP11: { label: 'GP11', voltage: '3.3V', type: 'SPI', description: 'SPI1 TX / I2C1 SCL' },
  GP12: { label: 'GP12', voltage: '3.3V', type: 'UART', description: 'UART0 TX / PWM6A' },
  GP13: { label: 'GP13', voltage: '3.3V', type: 'UART', description: 'UART0 RX / PWM6B' },
  GP14: { label: 'GP14', voltage: '3.3V', type: 'I2C', description: 'I2C1 SDA / SPI1 SCK' },
  GP15: { label: 'GP15', voltage: '3.3V', type: 'I2C', description: 'I2C1 SCL / SPI1 TX' },
  GP16: { label: 'GP16', voltage: '3.3V', type: 'SPI', description: 'SPI0 RX / UART0 TX' },
  GP17: { label: 'GP17', voltage: '3.3V', type: 'SPI', description: 'SPI0 CS / UART0 RX' },
  GP18: { label: 'GP18', voltage: '3.3V', type: 'SPI', description: 'SPI0 SCK / I2C1 SDA' },
  GP19: { label: 'GP19', voltage: '3.3V', type: 'SPI', description: 'SPI0 TX / I2C1 SCL' },
  GP20: { label: 'GP20', voltage: '3.3V', type: 'I2C', description: 'I2C0 SDA / PWM2A' },
  GP21: { label: 'GP21', voltage: '3.3V', type: 'I2C', description: 'I2C0 SCL / PWM2B' },
  GP22: { label: 'GP22', voltage: '3.3V', type: 'GPIO', description: 'Digital GPIO / PWM3A' },
  RUN: { label: 'RUN', voltage: '3.3V', type: 'RST', description: 'RP2040 Run / Reset Control' },
  GP26: { label: 'GP26 (ADC0)', voltage: '3.3V', type: 'ADC', description: '12-bit ADC Channel 0' },
  GP27: { label: 'GP27 (ADC1)', voltage: '3.3V', type: 'ADC', description: '12-bit ADC Channel 1' },
  GP28: { label: 'GP28 (ADC2)', voltage: '3.3V', type: 'ADC', description: '12-bit ADC Channel 2' },
  ADC_VREF: { label: 'ADC_VREF', voltage: '3.3V', type: 'ADC', description: 'ADC Reference Voltage' },
  '3V3_OUT': { label: '3V3_OUT', voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Output (300mA)' },
  '3V3_EN': { label: '3V3_EN', voltage: '3.3V', type: 'PWR', description: 'Onboard SMPS Regulator Enable' },
  VSYS: { label: 'VSYS', voltage: '1.8-5.5V', type: 'PWR', description: 'Main System Supply Rail' },
  VBUS: { label: 'VBUS', voltage: '5V', type: 'PWR', description: 'Micro-USB 5V Power In' },
};

export function getComponentPinLabels(comp: Component3D | CircuitComponent): PinLabelItem[] {
  const rawOriginalType = String((comp as unknown as { parameters?: Record<string, unknown> }).parameters?.originalType || '');
  const effType = rawOriginalType || comp.type || '';
  const t = effType.toUpperCase();

  // Multi-pin discrete / taxonomy / catalog components override via shared 3D geometry resolver
  const directPins = (comp as unknown as { pins?: { id: string; name?: string; label?: string }[] }).pins;
  const compTemplateId = (comp as unknown as { templateId?: string }).templateId;
  const taxItem = findCatalogTemplate(effType, compTemplateId);
  const effectiveCustomPins = (directPins && directPins.length > 0) ? directPins : (taxItem?.pins && taxItem.pins.length > 0 ? taxItem.pins : null);
  const isSignatureBoard =
    t.includes('ARDUINO') ||
    t.includes('ESP') ||
    t.includes('NODEMCU') ||
    t.includes('PICO') ||
    t.includes('STM32') ||
    t.includes('RASPBERRY') ||
    t === 'SERVO_SG90' ||
    t === 'ACTUATOR_SERVO_SG90' ||
    t === 'LCD_1602' ||
    t === 'DISPLAY_LCD1602' ||
    t === 'BATTERY_9V' ||
    (t === 'BATTERY' && !compTemplateId) ||
    t.includes('OLED') ||
    (!compTemplateId && (t === 'RELAY_MODULE' || t === 'MOTOR_DRIVER_L298N' || t === 'POTENTIOMETER'));

  if (effectiveCustomPins && !isSignatureBoard) {
    const dynPins = getDynamicTaxonomyPins3D(effType, {
      ...(resolveComp3DMeta(effType, comp) || {}),
      pins: effectiveCustomPins,
    });
    if (dynPins && dynPins.length > 0) {
      return dynPins.map((p) => ({
        id: p.id,
        label: p.label,
        localPos: [p.x, p.y, p.z] as [number, number, number],
      }));
    }
  }
  if (t === 'TRANSFORMER') {
    return [
      { id: 'p1', label: 'PRI 1', localPos: [-5.08, 1.5, -2.54] },
      { id: 'p2', label: 'PRI 2', localPos: [-5.08, 1.5, 2.54] },
      { id: 's1', label: 'SEC 1', localPos: [5.08, 1.5, -2.54] },
      { id: 's2', label: 'SEC 2', localPos: [5.08, 1.5, 2.54] },
    ];
  }
  if (t === 'ARDUINO_UNO') {
    return ARDUINO_PINS.map((p) => {
      const meta = UNO_PIN_METADATA[p.name];
      return {
        id: p.name,
        label: meta?.label || p.name,
        localPos: p.localPos,
        voltage: meta?.voltage || '5V',
        type: meta?.type || 'GPIO',
        description: meta?.description,
      };
    });
  }
  if (t === 'ARDUINO_MEGA') {
    return MEGA_PINS.map((p) => {
      const meta = UNO_PIN_METADATA[p.name];
      const isAnalog = p.name.startsWith('A');
      const isPwm = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'].includes(p.name);
      return {
        id: p.name,
        label: meta?.label || p.name,
        localPos: p.localPos,
        voltage: meta?.voltage || (p.name.includes('3V3') ? '3.3V' : p.name.includes('GND') ? '0V' : '5V'),
        type: meta?.type || (isAnalog ? 'ADC' : isPwm ? 'PWM' : p.group === 'comm' ? 'UART' : p.name.includes('GND') ? 'GND' : p.name.includes('V') ? 'PWR' : 'GPIO'),
        description: meta?.description || (p.altNames ? `${p.name} (${p.altNames.join('/')})` : p.name),
      };
    });
  }
  if (t === 'ARDUINO_NANO') {
    return NANO_PINS.map((p) => {
      const meta = NANO_PIN_METADATA[p.name];
      return {
        id: p.name,
        label: meta?.label || p.name,
        localPos: p.localPos,
        voltage: meta?.voltage || '5V',
        type: meta?.type || 'GPIO',
        description: meta?.description,
      };
    });
  }
  if (t === 'ESP8266_NODEMCU' || t.includes('NODEMCU')) {
    return NODEMCU_PINS.map((p) => ({
      id: p.name,
      label: p.name,
      localPos: p.localPos,
      voltage: p.voltage,
      type: p.type,
      description: p.description,
    }));
  }
  if (t === 'STM32_BLUEPILL' || t.includes('BLUEPILL') || t === 'STM32F103') {
    return STM32_BLUEPILL_PINS.map((p) => ({
      id: p.name,
      label: p.name,
      localPos: p.localPos,
      voltage: p.voltage,
      type: p.type,
      description: p.description,
    }));
  }
  if (t === 'RASPBERRY_PI_4' || t.includes('RPI4')) {
    return RPI4_PINS.map((p) => ({
      id: p.name,
      label: p.name,
      localPos: p.localPos,
      voltage: p.voltage,
      type: p.type,
      description: p.description,
    }));
  }
  if (t === 'ESP32_DEVKIT' || t === 'ESP32_S3' || t === 'ESP32_C3') {
    return ESP32_PINS.map((p) => {
      const meta = ESP32_PIN_METADATA[p.name];
      return {
        id: p.name,
        label: meta?.label || p.name,
        localPos: p.localPos,
        voltage: meta?.voltage || '3.3V',
        type: meta?.type || 'GPIO',
        description: meta?.description,
      };
    });
  }
  if (t === 'RASPBERRY_PI_PICO' || t === 'RASPBERRY_PI_PICO2') {
    return PICO_PINS.map((p) => {
      const meta = PICO_PIN_METADATA[p.name];
      return {
        id: p.name,
        label: meta?.label || p.name,
        localPos: p.localPos,
        voltage: meta?.voltage || '3.3V',
        type: meta?.type || 'GPIO',
        description: meta?.description,
      };
    });
  }
  if (t === 'TIMER_555' || t === 'DIP_IC' || (t.includes('OPAMP') && !t.includes('324')) || t.includes('COMPARATOR')) {
    const pinNames = t.includes('358')
      ? ['OUT1', 'IN1-', 'IN1+', 'GND', 'IN2+', 'IN2-', 'OUT2', 'VCC']
      : ['GND', 'TRIG', 'OUT', 'RESET', 'CTRL', 'THRES', 'DISCH', 'VCC'];
    return [1, 2, 3, 4, 5, 6, 7, 8].map((num, i) => {
      const lx = (i < 4) ? -3.81 + i * 2.54 : 3.81 - (i - 4) * 2.54;
      const lz = (i < 4) ? -3.34 : 3.34;
      return { id: String(num), label: `${num}:${pinNames[i]}`, localPos: [lx, 0, lz] as [number, number, number] };
    });
  }
  if (t === 'IC_74HC14' || t.includes('74HC') || t.includes('DIP14') || t.includes('DIP_14') || t.includes('LM324')) {
    let pinNames = ['1A', '1Y', '2A', '2Y', '3A', '3Y', 'GND', '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VCC'];
    if (t.includes('74HC00') || t.includes('74HC08') || t.includes('74HC32') || t.includes('74HC86')) {
      pinNames = ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'];
    } else if (t.includes('74HC02')) {
      pinNames = ['1Y', '1A', '1B', '2Y', '2A', '2B', 'GND', '3A', '3B', '3Y', '4A', '4B', '4Y', 'VCC'];
    } else if (t.includes('LM324')) {
      pinNames = ['1OUT', '1IN-', '1IN+', 'VCC', '2IN+', '2IN-', '2OUT', '3OUT', '3IN-', '3IN+', 'GND', '4IN+', '4IN-', '4OUT'];
    }
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((num, i) => {
      const lx = (i < 7) ? -7.62 + i * 2.54 : 7.62 - (i - 7) * 2.54;
      const lz = (i < 7) ? -3.81 : 3.81;
      return { id: String(num), label: `${num}:${pinNames[i]}`, localPos: [lx, 0, lz] as [number, number, number] };
    });
  }
  if (t.includes('595') || t.includes('4017') || t.includes('2003') || t.includes('293') || t.includes('DIP16') || t.includes('DIP_16')) {
    let pinNames = [
      '1', '2', '3', '4', '5', '6', '7', '8',
      '9', '10', '11', '12', '13', '14', '15', '16'
    ];
    if (t.includes('595')) {
      pinNames = ['QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH', 'GND', "QH'", '~SRCLR', 'SRCLK', 'RCLK', '~OE', 'SER', 'QA', 'VCC'];
    } else if (t.includes('4017')) {
      pinNames = ['Q5', 'Q1', 'Q0', 'Q2', 'Q6', 'Q7', 'Q3', 'GND', 'Q8', 'Q4', 'Q9', 'CO', '~EN', 'CLK', 'RST', 'VDD'];
    } else if (t.includes('2003')) {
      pinNames = ['1B', '2B', '3B', '4B', '5B', '6B', '7B', 'COM_E', 'COM_K', '7C', '6C', '5C', '4C', '3C', '2C', '1C'];
    } else if (t.includes('293')) {
      pinNames = ['1,2EN', '1A', '1Y', 'GND', 'GND', '2Y', '2A', 'VCC2', '3,4EN', '3A', '3Y', 'GND', 'GND', '4Y', '4A', 'VCC1'];
    }
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((num, i) => {
      const lx = (i < 8) ? -8.89 + i * 2.54 : 8.89 - (i - 8) * 2.54;
      const lz = (i < 8) ? -3.34 : 3.34;
      return { id: String(num), label: `${num}:${pinNames[i]}`, localPos: [lx, 0, lz] as [number, number, number] };
    });
  }
  if (t === 'HC_SR04' || t === 'SENSOR_ULTRASONIC') {
    return [
      { id: 'VCC', label: 'VCC', localPos: [-3.81, 1.25, 0] },
      { id: 'TRIG', label: 'TRIG', localPos: [-1.27, 1.25, 0] },
      { id: 'ECHO', label: 'ECHO', localPos: [1.27, 1.25, 0] },
      { id: 'GND', label: 'GND', localPos: [3.81, 1.25, 0] },
    ];
  }
  if (t === 'MODULE_BLUETOOTH_HC05' || t.includes('BLUETOOTH') || t.includes('HC05')) {
    return [
      { id: 'STATE', label: 'STATE', localPos: [-6.35, 2.05, 16.0] },
      { id: 'RXD', label: 'RXD', localPos: [-3.81, 2.05, 16.0] },
      { id: 'TXD', label: 'TXD', localPos: [-1.27, 2.05, 16.0] },
      { id: 'GND', label: 'GND', localPos: [1.27, 2.05, 16.0] },
      { id: 'VCC', label: 'VCC', localPos: [3.81, 2.05, 16.0] },
      { id: 'EN', label: 'EN', localPos: [6.35, 2.05, 16.0] },
    ];
  }
  if (t === 'LED_RGB' || t === 'ACTUATOR_RGB_LED') {
    return [
      { id: 'r', label: 'R', localPos: [-3.81, 0, 0] },
      { id: 'cc', label: 'GND', localPos: [-1.27, 0, 0] },
      { id: 'g', label: 'G', localPos: [1.27, 0, 0] },
      { id: 'b', label: 'B', localPos: [3.81, 0, 0] },
    ];
  }
  if (t === 'LED') {
    return [
      { id: 'anode', label: 'A (+)', localPos: [-2.54, 0, 0] },
      { id: 'cathode', label: 'K (-)', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'DIODE' || t === 'DIODE_1N4007') {
    return [
      { id: '1', label: 'A (+)', localPos: [-5.08, 0, 0] },
      { id: '2', label: 'K (-)', localPos: [5.08, 0, 0] },
    ];
  }
  if (t === 'RESISTOR' || t === 'INDUCTOR') {
    return [
      { id: '1', label: '1', localPos: [-5.08, 0, 0] },
      { id: '2', label: '2', localPos: [5.08, 0, 0] },
    ];
  }
  if (t === 'CAPACITOR_ELECTROLYTIC') {
    return [
      { id: '+', label: '+', localPos: [-2.54, 0, 0] },
      { id: '-', label: '-', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'CAPACITOR') {
    return [
      { id: '1', label: '1', localPos: [-2.54, 0, 0] },
      { id: '2', label: '2', localPos: [2.54, 0, 0] },
    ];
  }
  if (isGenuine9VBatteryModel({ type: effType, templateId: compTemplateId, value: comp.value, label: comp.label, model3d: (comp as unknown as { parameters?: Record<string, unknown> }).parameters?.model3d })) {
    return [
      { id: 'p', label: '+ (9V)', localPos: [-6.5, 48, 0] },
      { id: 'n', label: '- (GND)', localPos: [6.5, 48, 0] },
    ];
  }
  if (t.includes('TRANSISTOR') || t.includes('BJT')) {
    return [
      { id: 'e', label: 'E', localPos: [-2.54, 0, 0] },
      { id: 'b', label: 'B', localPos: [0, 0, 0] },
      { id: 'c', label: 'C', localPos: [2.54, 0, 0] },
    ];
  }
  if (t.includes('IGBT')) {
    const rawPins = (comp as { pins?: { id: string; name?: string }[] }).pins;
    if (rawPins && rawPins.length === 4) {
      return rawPins.map((p, idx) => ({
        id: p.id,
        label: p.name || p.id,
        localPos: [-3.81 + idx * 2.54, 0, 0] as [number, number, number],
      }));
    }
    return [
      { id: 'g', label: 'G', localPos: [-2.54, 0, 0] },
      { id: 'c', label: 'C', localPos: [0, 0, 0] },
      { id: 'e', label: 'E', localPos: [2.54, 0, 0] },
    ];
  }
  if (t.includes('MOSFET') || t.includes('REGULATOR') || t.includes('7805') || t.includes('LM317')) {
    const isReg = t.includes('REGULATOR') || t.includes('7805') || t.includes('LM317');
    return [
      { id: '1', label: isReg ? 'IN' : 'G', localPos: [-2.54, 0, 0.6] },
      { id: '2', label: isReg ? 'GND' : 'D', localPos: [0, 0, 0.6] },
      { id: '3', label: isReg ? 'OUT' : 'S', localPos: [2.54, 0, 0.6] },
    ];
  }
  if (t === 'POTENTIOMETER') {
    return [
      { id: '1', label: '1', localPos: [-2.54, 0, 0] },
      { id: '2', label: 'W', localPos: [0, 0, 2.54] },
      { id: '3', label: '3', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'BUZZER_ACTIVE' || t === 'ACTUATOR_BUZZER_ACTIVE' || t === 'BUZZER') {
    return [
      { id: '+', label: '+', localPos: [-2.54, 0, 0] },
      { id: '-', label: '-', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'PUSHBUTTON') {
    return [
      { id: '1A', label: '1A', localPos: [-2.54, 0, -2.54] },
      { id: '1B', label: '1B', localPos: [2.54, 0, -2.54] },
      { id: '2A', label: '2A', localPos: [-2.54, 0, 2.54] },
      { id: '2B', label: '2B', localPos: [2.54, 0, 2.54] },
    ];
  }
  if (t === 'SLIDE_SWITCH') {
    return [
      { id: '1', label: '1', localPos: [-2.54, 0, 0] },
      { id: '2', label: 'COM', localPos: [0, 0, 0] },
      { id: '3', label: '2', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'SENSOR_LDR') {
    return [
      { id: '1', label: '1', localPos: [-2.54, 0, 0] },
      { id: '2', label: '2', localPos: [2.54, 0, 0] },
    ];
  }
  if (t === 'SERVO_SG90' || t === 'ACTUATOR_SERVO_SG90' || t === 'SERVO') {
    return [
      { id: 'GND', label: 'GND', localPos: [-16.0, 5, -2.54] },
      { id: 'VCC', label: '5V', localPos: [-16.0, 5, 0] },
      { id: 'PWM', label: 'PWM', localPos: [-16.0, 5, 2.54] },
    ];
  }
  if (t === 'LCD_1602' || t === 'DISPLAY_LCD1602') {
    const LCD_PIN_NAMES = [
      'VSS', 'VDD', 'V0', 'RS', 'RW', 'E',
      'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7',
      'A', 'K'
    ];
    return LCD_PIN_NAMES.map((name, i) => ({
      id: name,
      label: name,
      localPos: [-16.0 + (-19.05 + i * 2.54), 7.8, -14.0] as [number, number, number],
    }));
  }
  if (t.includes('OLED') || t === 'DISPLAY_OLED_SSD1306' || t === 'MODULE_OLED_I2C') {
    const resolvedMeta = resolveComp3DMeta(effType, comp);
    return resolveOledPinDescriptors3D({
      type: effType,
      footprint: (comp as { footprint?: string }).footprint || resolvedMeta?.footprint,
      templateId: compTemplateId || resolvedMeta?.templateId,
      pins: effectiveCustomPins ?? resolvedMeta?.pins,
      parameters: (comp as { parameters?: Record<string, unknown> }).parameters ?? resolvedMeta?.parameters,
    }).map((p) => ({
      id: p.label || p.id.toUpperCase(),
      label: p.label || p.id.toUpperCase(),
      localPos: [p.x, p.y, p.z] as [number, number, number],
    }));
  }
  if (t.includes('RELAY')) {
    return [
      { id: 'VCC', label: 'VCC', localPos: [-5.08, 3.5, 10] },
      { id: 'GND', label: 'GND', localPos: [-2.54, 3.5, 10] },
      { id: 'IN', label: 'IN', localPos: [0, 3.5, 10] },
      { id: 'NO', label: 'NO', localPos: [-5.08, 5.0, -10] },
      { id: 'COM', label: 'COM', localPos: [0, 5.0, -10] },
      { id: 'NC', label: 'NC', localPos: [5.08, 5.0, -10] },
    ];
  }
  if (t === 'MOTOR_DRIVER_L298N') {
    return [
      { id: '12V', label: '12V', localPos: [-14, 5, 14] },
      { id: 'GND', label: 'GND', localPos: [-10, 5, 14] },
      { id: '5V', label: '5V', localPos: [-6, 5, 14] },
      { id: 'ENA', label: 'ENA', localPos: [0, 4, 14] },
      { id: 'IN1', label: 'IN1', localPos: [2.54, 4, 14] },
      { id: 'IN2', label: 'IN2', localPos: [5.08, 4, 14] },
      { id: 'IN3', label: 'IN3', localPos: [7.62, 4, 14] },
      { id: 'IN4', label: 'IN4', localPos: [10.16, 4, 14] },
      { id: 'ENB', label: 'ENB', localPos: [12.7, 4, 14] },
    ];
  }
  if (t === 'MODULE_NRF24L01') {
    return [
      { id: 'GND', label: 'GND', localPos: [-3.81, 3, 10] },
      { id: 'VCC', label: 'VCC', localPos: [-1.27, 3, 10] },
      { id: 'CE', label: 'CE', localPos: [1.27, 3, 10] },
      { id: 'CSN', label: 'CSN', localPos: [3.81, 3, 10] },
      { id: 'SCK', label: 'SCK', localPos: [-3.81, 3, 12.54] },
      { id: 'MOSI', label: 'MOSI', localPos: [-1.27, 3, 12.54] },
      { id: 'MISO', label: 'MISO', localPos: [1.27, 3, 12.54] },
      { id: 'IRQ', label: 'IRQ', localPos: [3.81, 3, 12.54] },
    ];
  }
  if (t === 'MODULE_ESP01') {
    return [
      { id: 'TXD', label: 'TXD', localPos: [-3.81, 3, 8] },
      { id: 'CH_PD', label: 'CH_PD', localPos: [-1.27, 3, 8] },
      { id: 'RST', label: 'RST', localPos: [1.27, 3, 8] },
      { id: 'VCC', label: 'VCC', localPos: [3.81, 3, 8] },
      { id: 'GND', label: 'GND', localPos: [-3.81, 3, 10.54] },
      { id: 'GPIO2', label: 'GPIO2', localPos: [-1.27, 3, 10.54] },
      { id: 'GPIO0', label: 'GPIO0', localPos: [1.27, 3, 10.54] },
      { id: 'RXD', label: 'RXD', localPos: [3.81, 3, 10.54] },
    ];
  }
  if (t.includes('STM32')) {
    const stmPins = ['B12', 'B13', 'B14', 'B15', 'A8', 'A9', 'A10', 'A11', 'A12', 'A15', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', '5V', 'GND', '3V3'];
    return stmPins.map((p, i) => ({
      id: p,
      label: p,
      localPos: [-15 + i * 1.5, 4.0, 10] as [number, number, number],
    }));
  }

  // Universal Taxonomy Pin Labels (Matches SharedComponent3D 1:1)
  if (compTemplateId) {
    const dynPins = getDynamicTaxonomyPins3D(comp.type, resolveComp3DMeta(comp.type, comp));
    if (dynPins && dynPins.length > 0) {
      return dynPins.map((p) => ({
        id: p.id,
        label: p.label,
        localPos: [p.x, p.y, p.z] as [number, number, number],
      }));
    }
  }

  // Universal Fallback: Check COMPONENT_CATALOG for any board / sensor / module pins!
  const catItem =
    findCatalogTemplate(effType, compTemplateId) ||
    COMPONENT_CATALOG.find((c) => {
      const ct = (c.type || '').toUpperCase();
      if (ct === t) return true;
      const normCt = ct.replace(/^(MCU_|MODULE_|SENSOR_|DISPLAY_|ACTUATOR_)/, '');
      const normT = t.replace(/^(MCU_|MODULE_|SENSOR_|DISPLAY_|ACTUATOR_)/, '');
      if (normCt === normT) return true;
      if (normT.includes(normCt) || normCt.includes(normT)) return true;
      return false;
    });
  if (catItem?.pins && catItem.pins.length > 0) {
    const dynPins = getDynamicTaxonomyPins3D(effType, {
      ...(resolveComp3DMeta(effType, comp) || {}),
      pins: catItem.pins,
      footprint: (comp as { footprint?: string }).footprint || catItem.footprint,
      packageType: catItem.packageType,
      mountingType: catItem.mountingType,
    });
    if (dynPins && dynPins.length > 0) {
      return dynPins.map((p) => ({
        id: p.id,
        label: p.label,
        localPos: [p.x, p.y, p.z] as [number, number, number],
      }));
    }
  }

  // Fallback: If component itself carries a pins array (JEDEC dual-row DIP if resolved DIP_PACKAGE, else 1-row 2.54mm)
  if ((comp as unknown as { pins?: { id: string; name?: string; label?: string }[] }).pins?.length) {
    const compPins = (comp as unknown as { pins: { id: string; name?: string; label?: string }[] }).pins;
    const pinCount = compPins.length;
    const resolvedModel = resolve3DModelType(effType, comp.footprint, {
      ...(comp.parameters || {}),
      ...(comp.templateId ? { templateId: comp.templateId } : {}),
    });
    if (resolvedModel === 'DIP_PACKAGE' && pinCount >= 4 && pinCount % 2 === 0) {
      const halfPins = pinCount / 2;
      const startX = -((halfPins - 1) * 2.54) / 2;
      const fpU = (comp.footprint || '').toUpperCase();
      const rowZ =
        fpU.includes('15.24') || fpU.includes('600') || fpU.includes('DIP-40') || (pinCount >= 28 && t.includes('MCU'))
          ? 7.62
          : 3.81;
      return compPins.map((p, i) => {
        const isTop = i < halfPins;
        const lx = isTop ? -startX - i * 2.54 : startX + (i - halfPins) * 2.54;
        const lz = isTop ? -rowZ : rowZ;
        return {
          id: p.id,
          label: p.name || p.label || p.id,
          localPos: [lx, 0, lz] as [number, number, number],
        };
      });
    }
    const startX = -((pinCount - 1) * 2.54) / 2;
    return compPins.map((p, i) => ({
      id: p.id,
      label: p.name || p.label || p.id,
      localPos: [startX + i * 2.54, 4.0, 0] as [number, number, number],
    }));
  }

  return [];
}

export function ComponentPinLabelsOverlay({
  comp,
  hoveredPinName,
  showAll,
}: {
  comp: Component3D;
  isSelected?: boolean;
  hoveredPinName: string | null;
  showAll: boolean;
}) {
  const pinLabels = useMemo(() => getComponentPinLabels(comp), [comp]);

  // Render tooltip badge on hovered pin or all badges when user toggles [L]
  if (!showAll && !hoveredPinName) return null;

  const pinsToRender = showAll
    ? pinLabels
    : pinLabels.filter(
        (p) =>
          p.id === hoveredPinName ||
          p.id.toLowerCase() === hoveredPinName?.toLowerCase() ||
          p.label.toLowerCase() === hoveredPinName?.toLowerCase() ||
          (p as unknown as { name?: string }).name?.toLowerCase() === hoveredPinName?.toLowerCase() ||
          (hoveredPinName && (
            (p.id === 'p' && hoveredPinName === '+') ||
            (p.id === 'n' && hoveredPinName === '-') ||
            (p.id.startsWith('GND') && hoveredPinName.startsWith('GND')) ||
            (p.id.startsWith('RESET') && hoveredPinName.startsWith('RESET')) ||
            (p.id.startsWith('5V') && hoveredPinName.startsWith('5V')) ||
            (p.id.startsWith('3V3') && (hoveredPinName.startsWith('3V3') || hoveredPinName.startsWith('3.3V')))
          ))
      );

  if (pinsToRender.length === 0) return null;

  const rotEuler = new THREE.Euler(
    THREE.MathUtils.degToRad(comp.rotX || 0),
    THREE.MathUtils.degToRad(comp.rotY || 0),
    THREE.MathUtils.degToRad(comp.rotZ || 0)
  );

  return (
    <group position={[comp.x3d, comp.y3d, comp.z3d]} rotation={rotEuler}>
      {pinsToRender.map((p, idx) => {
        const isHovered =
          hoveredPinName === p.id ||
          hoveredPinName?.toLowerCase() === p.id.toLowerCase() ||
          hoveredPinName?.toLowerCase() === p.label.toLowerCase();

        // Calculate clear side offset so the popup sits to the side and NEVER blocks the pin contact
        let sideOffsetX = 0;
        let sideOffsetZ = 0;
        if (isHovered) {
          if (p.localPos[2] < -5) {
            sideOffsetZ = -7.5;
          } else if (p.localPos[2] > 5) {
            sideOffsetZ = 7.5;
          } else {
            sideOffsetX = p.localPos[0] >= 0 ? 6.5 : -6.5;
          }
        }

        const elevationY = isHovered ? 4.5 : 3.0 + (idx % 2) * 1.8;
        const posX = p.localPos[0] + sideOffsetX;
        const posZ = p.localPos[2] + sideOffsetZ;
        const labelText = p.label || (p as unknown as { name?: string }).name || p.id;
        const voltage = p.voltage || (p.id.includes('3V') || p.id.includes('3.3') ? '3.3V' : p.id.includes('5V') ? '5V' : p.id.includes('GND') ? '0V' : undefined);
        const pinType = p.type || (p.id.includes('GND') ? 'GND' : p.id.includes('V') ? 'PWR' : undefined);

        return (
          <Html
            key={p.id}
            position={[posX, p.localPos[1] + elevationY, posZ]}
            center
            distanceFactor={44}
            style={{ pointerEvents: 'none', userSelect: 'none', zIndex: isHovered ? 99999 : 9999 }}
          >
            {isHovered ? (
              /* Larger Side-Offset Pill Badge Near the Pin - Never Blocks Pin */
              <div className="flex items-center gap-2 bg-slate-900/98 text-amber-300 font-mono font-bold text-sm sm:text-[15px] px-3.5 py-1.5 rounded-lg shadow-2xl border-2 border-amber-400/90 whitespace-nowrap backdrop-blur-md transition-all duration-75">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0 ring-2 ring-amber-400/40" />
                <span className="text-cyan-300 font-black text-sm sm:text-base">Pin {p.id}</span>
                {labelText !== p.id && (
                  <span className="text-amber-300 font-bold">· {labelText}</span>
                )}
                {voltage && (
                  <span className="text-xs text-emerald-300 font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                    {voltage}
                  </span>
                )}
              </div>
            ) : (
              /* Compact readable badge when user presses [L] showAll */
              <div
                className="px-1.5 py-0.2 rounded font-mono font-bold text-[9px] tracking-wide whitespace-nowrap shadow-lg border transition-all bg-slate-900/95 text-cyan-300 border-cyan-500/70 shadow-black/80"
              >
                {labelText}
              </div>
            )}
          </Html>
        );
      })}
    </group>
  );
}

function DragFrameController({
  draggingCompId,
  components3d,
  occupiedHoleIds,
  hasBreadboard,
  breadboardCount = 1,
  touchPointerNdcRef,
  latestDraggedCompRef,
  onUpdateComponent3D,
}: DragFrameControllerProps & {
  touchPointerNdcRef?: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
  latestDraggedCompRef?: React.MutableRefObject<Component3D | null>;
}) {
  const { camera, raycaster, pointer } = useThree();
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  const touchVec = useMemo(() => new THREE.Vector2(), []);
  const lastTargetRef = useRef<{ x: number; y: number; z: number; rotY?: number } | null>(null);
  const dragGrabOffsetRef = useRef<{ dx: number; dz: number } | null>(null);

  useFrame(() => {
    if (!draggingCompId) {
      lastTargetRef.current = null;
      dragGrabOffsetRef.current = null;
      return;
    }
    const comp = components3d.find((c) => c.id === draggingCompId);
    if (!comp) return;

    const dragSpec = getComponentElevationSpec(comp.type, comp);
    plane.constant = -(hasBreadboard && dragSpec.isThroughHole ? BREADBOARD_TOP_Y : 0);

    if (touchPointerNdcRef?.current?.active) {
      touchVec.set(touchPointerNdcRef.current.x, touchPointerNdcRef.current.y);
      raycaster.setFromCamera(touchVec, camera);
    } else {
      raycaster.setFromCamera(pointer, camera);
    }
    if (raycaster.ray.intersectPlane(plane, hitPoint)) {
      if (!dragGrabOffsetRef.current) {
        const rawDx = comp.x3d - hitPoint.x;
        const rawDz = comp.z3d - hitPoint.z;
        dragGrabOffsetRef.current = {
          dx: Math.abs(rawDx) <= 35 ? rawDx : 0,
          dz: Math.abs(rawDz) <= 35 ? rawDz : 0,
        };
      }
      let targetX = hitPoint.x + dragGrabOffsetRef.current.dx;
      let targetZ = hitPoint.z + dragGrabOffsetRef.current.dz;
      let targetY = comp.y3d;
      let targetRotY = comp.rotY ?? 0;

      const resolvedDragModel = resolve3DModelType(
        comp.type,
        comp.footprint,
        {
          ...(comp.parameters || {}),
          ...(comp.templateId ? { templateId: comp.templateId } : {}),
        }
      );

      const isDipPackage = resolvedDragModel === 'DIP_PACKAGE' || [
        'TIMER_555',
        'DIP_IC',
        'ATMEGA328P',
        'ARDUINO_NANO',
        'ESP32_DEVKIT',
        'RASPBERRY_PI_PICO',
        'OPAMP_LM358',
        'OPAMP_LM741',
        'COMPARATOR_LM393',
      ].includes(comp.type) || comp.type.includes('DIP') || comp.type.includes('555') || comp.type.includes('328') || comp.type.includes('OPAMP');

      const dragElevSpec = getComponentElevationSpec(comp.type, comp);
      const isThroughHole = dragElevSpec ? dragElevSpec.isThroughHole : (isDipPackage || [
        'RESISTOR',
        'CAPACITOR_CERAMIC',
        'CAPACITOR_ELECTROLYTIC',
        'INDUCTOR',
        'DIODE',
        'LED',
        'TRANSISTOR_TO92',
        'TRANSISTOR_TO220',
        'PUSHBUTTON',
        'SLIDE_SWITCH',
        'POTENTIOMETER',
        'BUZZER_ACTIVE',
        'CRYSTAL_RESONATOR',
      ].includes(resolvedDragModel));

      const upperHintDrag = `${comp.type} ${comp.footprint || ''} ${comp.templateId || ''} ${comp.value || ''}`.toUpperCase();
      const dipPinCountMatch = upperHintDrag.match(/DIP[-_]?(\d+)/);
      const inferredDipPins = dipPinCountMatch
        ? Number(dipPinCountMatch[1])
        : /595|4017|2003|293|74HC138|74HC161|74HC163|74HC174|74HC175|74HC193/.test(upperHintDrag)
        ? 16
        : /74HC(00|02|04|08|10|14|20|32|86)|LM324/.test(upperHintDrag)
        ? 14
        : /ATMEGA328|328P/.test(upperHintDrag)
        ? 28
        : /74HC(244|245|373|573)|AT89C2051/.test(upperHintDrag)
        ? 20
        : isDipPackage
        ? 8
        : 0;
      const isOddDipSide = isDipPackage && (Math.round(inferredDipPins / 2) % 2 === 1);

      const compDragOffsets = getComponentPinOffsets(comp.type, comp);
      const isTaxHalfDrag =
        compDragOffsets.length >= 2 &&
        compDragOffsets.some((o) => Math.abs((Math.abs(o.x) % PITCH_X) - PITCH_X / 2) < 0.25);

      const isEvenPinPart = isTaxHalfDrag || (!isOddDipSide && ([
        'TIMER_555',
        'DIP_IC',
        'DIP_PACKAGE',
        'LED_RGB',
        'ACTUATOR_RGB_LED',
        'HC_SR04',
        'SENSOR_ULTRASONIC',
        'OPAMP_LM358',
      ].includes(resolvedDragModel) || [
        'TIMER_555',
        'DIP_IC',
        'LED_RGB',
        'ACTUATOR_RGB_LED',
        'HC_SR04',
        'SENSOR_ULTRASONIC',
        'OPAMP_LM358',
        'OPAMP_LM741',
        'COMPARATOR_LM393',
        'MODULE_LORA',
        'LORA',
        'OLED',
      ].includes(comp.type) || comp.type.includes('DIP') || comp.type.includes('LORA') || comp.type.includes('OLED')));

      // Check which breadboard is closest
      let bestBoard = 0;
      let minBoardDist = Infinity;
      for (let b = 0; b < breadboardCount; b++) {
        const bZ = -b * 60.0;
        const dist = Math.abs(targetZ - bZ);
        if (dist < minBoardDist) {
          minBoardDist = dist;
          bestBoard = b;
        }
      }
      const boardCenterZ = -bestBoard * 60.0;
      const elevType = resolvedDragModel || comp.type;
      const isMountableDrag = isBreadboardMountableComponent({
        ...comp,
        type: elevType,
        parameters: { ...(comp.parameters || {}), originalType: comp.type },
      });
      const isOverBoard =
        hasBreadboard &&
        ((Math.abs(targetX) <= 85 && minBoardDist <= 30) ||
          (isMountableDrag &&
            (isDipPackage || isThroughHole) &&
            ((Math.abs(targetX) <= 86.5 && minBoardDist <= 32) ||
              doesFootprintOverlapBreadboard(elevType, targetX, targetZ, breadboardCount))));

      if (isOverBoard && (isDipPackage || isThroughHole)) {
        // Unified canonical 2.54mm breadboard snap: seats AT89S52 (±7.62mm row D/H or C/G), LoRa, OLED, DIPs, and all THT pins in exact holes
        const snappedDrag = snapComponentToSurface(
          {
            ...comp,
            x3d: targetX,
            y3d: 8.5,
            z3d: isDipPackage && minBoardDist <= 22 ? (Math.abs(targetZ - boardCenterZ) <= 6 ? targetZ : boardCenterZ) : targetZ,
          },
          true,
          breadboardCount,
          isMountableDrag
        );
        targetX = snappedDrag.x3d;
        targetY = snappedDrag.y3d;
        targetZ = snappedDrag.z3d;
        targetRotY = snappedDrag.rotY ?? targetRotY;
      } else {
        targetX = Math.round(targetX / 2.54) * 2.54;
        targetZ = Math.round(targetZ / 2.54) * 2.54;
        targetY = computeComponentGroundElevation(
          elevType,
          targetX,
          targetZ,
          hasBreadboard,
          (targetRotY * Math.PI) / 180,
          breadboardCount,
          comp
        );
      }

      targetX = Math.round(targetX * 100) / 100;
      targetY = Math.round(targetY * 100) / 100;
      targetZ = Math.round(targetZ * 100) / 100;

      // Smooth Sliding 2D AABB Footprint Collision & Stacking Guard
      const myFp = getComponentFootprint(elevType);
      const getEffectiveBodyBounds = (cx: number, cz: number, t: string, rDeg: number) => {
        const fp = getComponentFootprint(t);
        const tU = (t || '').toUpperCase();
        if (tU === 'DISPLAY_OLED_SSD1306' || tU.includes('OLED')) {
          const rad = (rDeg * Math.PI) / 180;
          const offZ = -9.0;
          const ox = offZ * Math.sin(rad);
          const oz = offZ * Math.cos(rad);
          return {
            minX: cx + ox - 13.0,
            maxX: cx + ox + 13.0,
            minZ: cz + oz - 12.0,
            maxZ: cz + oz + 12.0,
          };
        }
        return {
          minX: cx - fp.halfW,
          maxX: cx + fp.halfW,
          minZ: cz - fp.halfD,
          maxZ: cz + fp.halfD,
        };
      };

      const checkCollisionAt = (tx: number, tz: number, ty: number = targetY, rDeg: number = targetRotY) => {
        const me = getEffectiveBodyBounds(tx, tz, elevType, rDeg);

        return components3d.some((other) => {
          if (other.id === comp.id) return false;
          if (Math.abs(other.y3d - ty) >= 4) return false;
          const ob = getEffectiveBodyBounds(other.x3d, other.z3d, other.type, other.rotY || 0);

          return me.minX + 0.2 < ob.maxX && me.maxX - 0.2 > ob.minX && me.minZ + 0.2 < ob.maxZ && me.maxZ - 0.2 > ob.minZ;
        });
      };

      if (checkCollisionAt(targetX, targetZ)) {
        const prevZ = lastTargetRef.current ? lastTargetRef.current.z : comp.z3d;
        const prevX = lastTargetRef.current ? lastTargetRef.current.x : comp.x3d;
        const slideX = isOverBoard && (isDipPackage || isThroughHole)
          ? snapComponentToSurface({ ...comp, rotY: targetRotY, x3d: targetX, y3d: targetY, z3d: prevZ }, true, breadboardCount, isMountableDrag)
          : { ...comp, rotY: targetRotY, x3d: targetX, y3d: targetY, z3d: prevZ };
        if (!checkCollisionAt(slideX.x3d, slideX.z3d, slideX.y3d, slideX.rotY ?? targetRotY)) {
          targetX = slideX.x3d;
          targetY = slideX.y3d;
          targetZ = slideX.z3d;
          targetRotY = slideX.rotY ?? targetRotY;
        } else {
          const slideZ = isOverBoard && (isDipPackage || isThroughHole)
            ? snapComponentToSurface({ ...comp, rotY: targetRotY, x3d: prevX, y3d: targetY, z3d: targetZ }, true, breadboardCount, isMountableDrag)
            : { ...comp, rotY: targetRotY, x3d: prevX, y3d: targetY, z3d: targetZ };
          if (!checkCollisionAt(slideZ.x3d, slideZ.z3d, slideZ.y3d, slideZ.rotY ?? targetRotY)) {
            targetX = slideZ.x3d;
            targetY = slideZ.y3d;
            targetZ = slideZ.z3d;
            targetRotY = slideZ.rotY ?? targetRotY;
          } else if (isOverBoard && (isDipPackage || isThroughHole)) {
            const prevIsOnBoard =
              Math.abs(prevX) <= 82.5 &&
              Array.from({ length: breadboardCount }).some((_, b) => Math.abs(prevZ - (-b * 60.0)) <= 27.5);
            if (prevIsOnBoard && !checkCollisionAt(prevX, prevZ, comp.y3d, targetRotY)) {
              targetX = prevX;
              targetZ = prevZ;
              targetY = lastTargetRef.current ? lastTargetRef.current.y : comp.y3d;
            } else {
              // Search nearest collision-free snapped breadboard hole slot
              let foundSlot = false;
              const ringDeltas = [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, -8];
              const rowOrder = [8.89, 6.35, -8.89, -6.35, 11.43, -11.43, 3.81, -3.81, 13.97, -13.97];
              for (const dzRow of isDipPackage ? [boardCenterZ] : rowOrder.map((rz) => boardCenterZ + rz)) {
                for (const dxCol of ringDeltas) {
                  const cand = snapComponentToSurface(
                    { ...comp, rotY: targetRotY, x3d: targetX + dxCol * PITCH_X, y3d: 8.5, z3d: dzRow },
                    true,
                    breadboardCount,
                    isMountableDrag
                  );
                  if (!checkCollisionAt(cand.x3d, cand.z3d, cand.y3d, cand.rotY ?? targetRotY)) {
                    targetX = cand.x3d;
                    targetY = cand.y3d;
                    targetZ = cand.z3d;
                    targetRotY = cand.rotY ?? targetRotY;
                    foundSlot = true;
                    break;
                  }
                }
                if (foundSlot) break;
              }
            }
          } else {
            // Clean stacking prevention: lift cleanly onto top surface so off-board components do not clip inside each other
            const me = getEffectiveBodyBounds(targetX, targetZ, elevType, targetRotY);
            const collidingOthers = components3d.filter((other) => {
              if (other.id === comp.id) return false;
              const ob = getEffectiveBodyBounds(other.x3d, other.z3d, other.type, other.rotY || 0);
              return me.minX + 0.2 < ob.maxX && me.maxX - 0.2 > ob.minX && me.minZ + 0.2 < ob.maxZ && me.maxZ - 0.2 > ob.minZ;
            });
            if (collidingOthers.length > 0) {
              const maxTopY = Math.max(...collidingOthers.map((o) => {
                const spec = getComponentElevationSpec(o.type, o);
                return o.y3d + (spec.packageHeight || 8.0);
              }));
              targetY = Math.max(targetY, maxTopY + 0.5);
            }
          }
        }
      }

      if (
        !lastTargetRef.current ||
        lastTargetRef.current.x !== targetX ||
        lastTargetRef.current.y !== targetY ||
        lastTargetRef.current.z !== targetZ ||
        lastTargetRef.current.rotY !== targetRotY
      ) {
        lastTargetRef.current = { x: targetX, y: targetY, z: targetZ, rotY: targetRotY };
        const cleanParamsDrag = comp.parameters?.manualElevation
          ? (() => {
              const rest = { ...comp.parameters };
              delete rest.manualElevation;
              return rest;
            })()
          : comp.parameters;
        const nextComp: Component3D = {
          ...comp,
          ...(cleanParamsDrag ? { parameters: cleanParamsDrag } : {}),
          rotY: targetRotY,
          x3d: targetX,
          y3d: targetY,
          z3d: targetZ,
        };
        if (latestDraggedCompRef) {
          latestDraggedCompRef.current = nextComp;
        }
        onUpdateComponent3D(nextComp);
      }
    }
  });

  return null;
}

function WebGlResourceDisposer() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const disposeMaterial = (m: THREE.Material) => {
      const std = m as unknown as Record<string, { dispose?: () => void } | undefined>;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'].forEach((k) => {
        try { std[k]?.dispose?.(); } catch {}
      });
      try { m.dispose(); } catch {}
    };

    return () => {
      scene.traverse((obj) => {
        const mesh = obj as unknown as {
          geometry?: { dispose: () => void };
          material?: THREE.Material | THREE.Material[];
        };
        if (mesh.geometry) {
          try {
            mesh.geometry.dispose();
          } catch {}
        }
        if (mesh.material) {
          try {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => disposeMaterial(m));
            } else {
              disposeMaterial(mesh.material);
            }
          } catch {}
        }
      });
      try {
        gl.dispose();
      } catch {}
    };
  }, [gl, scene]);
  return null;
}

export interface Studio3DCanvasProps {
  hasBreadboard?: boolean;
  breadboardCount?: number;
  onToggleBreadboard?: () => void;
  onToggleMcuUsb?: (compId: string) => void;
  components3d: Component3D[];
  wires3d: Wire3D[];
  selectedCompId: string | null;
  selectedWireId: string | null;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onAddComponent3D: (comp: Component3D) => void;
  onUpdateComponent3D: (comp: Component3D) => void;
  onDeleteComponent3D: (id: string) => void;
  onAddWire3D: (wire: Wire3D) => void;
  onDeleteWire3D: (id: string) => void;
  onUpdateWire3D: (wire: Wire3D) => void;
  isSimulating?: boolean;
  simulationStates?: Record<
    string,
    {
      voltage: number;
      current: number;
      on?: boolean;
      brightness?: number;
      status?: 'NORMAL' | 'WARNING' | 'BURNED';
      burned?: boolean;
      fault?: string;
      onRed?: boolean;
      onGreen?: boolean;
      onBlue?: boolean;
      servoAngle?: number;
      servoPulseUs?: number;
      toneHz?: number;
      lcdLines?: [string, string];
      lcdBacklight?: boolean;
      oledFrame?: number[];
      oledInverted?: boolean;
      oledRevision?: number;
      motorAngleDeg?: number;
      motorDirection?: 1 | -1 | 0;
    }
  >;
  wireCurrents?: Record<string, number>;
  gpioStates?: Record<number | string, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number }>;
  txActive?: boolean;
  rxActive?: boolean;
  circuitWires?: CircuitWire[];
  circuitComponents?: CircuitComponent[];
  onMirrorComponent?: (id: string) => void;
  onDragStart3D?: () => void;
}

export function Studio3DCanvas({
  hasBreadboard = true,
  breadboardCount = 1,
  onToggleMcuUsb,
  components3d,
  wires3d,
  selectedCompId,
  selectedWireId,
  onSelectComponent,
  onSelectWire,
  onAddComponent3D,
  onUpdateComponent3D,
  onDeleteComponent3D,
  onAddWire3D,
  onDeleteWire3D,
  onUpdateWire3D,
  onMirrorComponent,
  onDragStart3D,
  isSimulating = false,
  simulationStates = {},
  wireCurrents = {},
  gpioStates,
  txActive = false,
  rxActive = false,
  circuitWires = [],
}: Studio3DCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [libSearch, setLibSearch] = useState('');
  const [libTier, setLibTier] = useState<'all' | 'generic' | 'real' | 'industrial'>('all');
  const [libCategory25, setLibCategory25] = useState<string>('all');
  const [libFamilyType, setLibFamilyType] = useState<string>('all');
  const [libSubCategory, setLibSubCategory] = useState<string>('all');
  const [libSubSubType, setLibSubSubType] = useState<string>('all');
  const [libDisplayLimit, setLibDisplayLimit] = useState<number>(120);
  const [toolMode3D, setToolMode3D] = useState<'inspect' | 'wire'>('inspect');
  const [isPanMode, setIsPanMode] = useState<boolean>(false);
  const [editingWireEndpoint, setEditingWireEndpoint] = useState<{ wireId: string; end: 'from' | 'to' } | null>(null);
  const [activeWireStart, setActiveWireStart] = useState<{
    compId: string;
    pinId: string;
    pos: THREE.Vector3;
  } | null>(null);
  const [activeWireColor, setActiveWireColor] = useState('#EF4444');
  const [hoveredHole, setHoveredHole] = useState<BreadboardHole3D | null>(null);
  const [hoveredPinInfo, setHoveredPinInfo] = useState<{ compId: string; pinName: string } | null>(null);
  const [showPinLabels, setShowPinLabels] = useState(false);
  const [draggingCompId, setDraggingCompId] = useState<string | null>(null);
  const onDragStart3DRef = useRef(onDragStart3D);
  onDragStart3DRef.current = onDragStart3D;
  const draggingCompRef = useRef<{ id: string; startPos: [number, number, number] } | null>(null);
  const latestDraggedCompRef = useRef<Component3D | null>(null);
  const pointerDownPosRef = useRef<{ clientX: number; clientY: number; compId: string } | null>(null);
  const [contextMenu3D, setContextMenu3D] = useState<{
    type: 'component' | 'wire' | 'canvas';
    x: number;
    y: number;
    compId?: string;
    wireId?: string;
  } | null>(null);
  const lastRightClickTsRef = useRef<number>(0);
  const rightPointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTimer3DRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchPointerNdcRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  // Window pointer listeners enforce 6px drag threshold and re-enable OrbitControls after drag / touch
  useEffect(() => {
    const clearLongPress = () => {
      if (longPressTimer3DRef.current) {
        clearTimeout(longPressTimer3DRef.current);
        longPressTimer3DRef.current = null;
      }
    };
    const updateTouchNdc = (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        touchPointerNdcRef.current = {
          x: ((clientX - rect.left) / rect.width) * 2 - 1,
          y: -((clientY - rect.top) / rect.height) * 2 + 1,
          active: true,
        };
      }
    };
    const handleGlobalPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && (pointerDownPosRef.current || draggingCompRef.current)) {
        updateTouchNdc(e.clientX, e.clientY);
      }
      if (pointerDownPosRef.current && !draggingCompRef.current) {
        const dx = e.clientX - pointerDownPosRef.current.clientX;
        const dy = e.clientY - pointerDownPosRef.current.clientY;
        if (Math.hypot(dx, dy) >= 6) {
          clearLongPress();
          const compId = pointerDownPosRef.current.compId;
          const comp = components3d.find((c) => c.id === compId);
          if (comp) {
            if (controlsRef.current) controlsRef.current.enabled = false;
            onDragStart3DRef.current?.();
            draggingCompRef.current = { id: compId, startPos: [comp.x3d, comp.y3d, comp.z3d] };
            setDraggingCompId(compId);
          }
        }
      }
    };

    const handleGlobalPointerUp = () => {
      clearLongPress();
      pointerDownPosRef.current = null;
      touchPointerNdcRef.current.active = false;
      if (draggingCompRef.current) {
        const draggedId = draggingCompRef.current.id;
        draggingCompRef.current = null;
        setDraggingCompId(null);
        const latest = latestDraggedCompRef.current;
        latestDraggedCompRef.current = null;
        const droppedComp = latest && latest.id === draggedId
          ? latest
          : components3d.find((c) => c.id === draggedId);
        if (droppedComp) {
          const isMountableDrop = isBreadboardMountableComponent(droppedComp);
          const elevDrop = getComponentElevationSpec(droppedComp.type, droppedComp);
          const forceSeatDrop =
            hasBreadboard &&
            isMountableDrop &&
            elevDrop.isThroughHole &&
            doesFootprintOverlapBreadboard(droppedComp.type, droppedComp.x3d, droppedComp.z3d, breadboardCount);
          const snappedDrop = snapComponentToSurface(droppedComp, hasBreadboard, breadboardCount, forceSeatDrop);
          if (
            snappedDrop.x3d !== droppedComp.x3d ||
            snappedDrop.y3d !== droppedComp.y3d ||
            snappedDrop.z3d !== droppedComp.z3d ||
            (snappedDrop.rotY ?? 0) !== (droppedComp.rotY ?? 0) ||
            (latest && latest.id === draggedId)
          ) {
            onUpdateComponent3D(snappedDrop);
          }
        }
      }
      if (controlsRef.current) controlsRef.current.enabled = true;
    };

    window.addEventListener('pointermove', handleGlobalPointerMove);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      clearLongPress();
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [components3d, hasBreadboard, breadboardCount, onUpdateComponent3D]);

  const toggleUsb = useCallback((compId: string) => {
    if (onToggleMcuUsb) {
      onToggleMcuUsb(compId);
      return;
    }
    const comp = components3d.find((c) => c.id === compId);
    if (!comp) return;
    const isPlugged = comp.parameters?.usbPlugged !== false;
    const nextState = !isPlugged;
    const updated: Component3D = {
      ...comp,
      parameters: { ...comp.parameters, usbPlugged: nextState, dcJackPlugged: false },
    };
    onUpdateComponent3D(updated);
    toast.success(
      nextState
        ? `🔌 Connected USB Power to ${comp.label} (5.0V Active)`
        : `⚡ Unplugged USB Cable from ${comp.label}`
    );
  }, [components3d, onToggleMcuUsb, onUpdateComponent3D]);

  const categoryFiltered3DLibrary = useMemo(() => {
    const q = libSearch.toLowerCase().trim();
    return COMPONENT_CATALOG.filter((item) => {
      const cat25 = getCategory25ForComponent(item);
      const matchCat = libCategory25 === 'all' || cat25.id === libCategory25;
      const matchTier = libTier === 'all' || (item.libraryTier || 'generic') === libTier;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.defaultValue.toLowerCase().includes(q) ||
        (item.familyType && item.familyType.toLowerCase().includes(q)) ||
        (item.subType && item.subType.toLowerCase().includes(q)) ||
        (item.subSubType && item.subSubType.toLowerCase().includes(q)) ||
        (item.series && item.series.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.manufacturerPartNumber && item.manufacturerPartNumber.toLowerCase().includes(q)) ||
        (item.partNumber && item.partNumber.toLowerCase().includes(q)) ||
        (item.manufacturer && item.manufacturer.toLowerCase().includes(q)) ||
        (item.physicalSpec?.packageCode && item.physicalSpec.packageCode.toLowerCase().includes(q)) ||
        cat25.name.toLowerCase().includes(q);
      return matchCat && matchTier && matchSearch;
    });
  }, [libCategory25, libTier, libSearch]);

  const available3DFamilyTypes = useMemo(() => {
    const families = new Set<string>();
    categoryFiltered3DLibrary.forEach((item) => {
      if (item.familyType) families.add(item.familyType);
    });
    return Array.from(families).sort();
  }, [categoryFiltered3DLibrary]);

  const familyFiltered3DLibrary = useMemo(() => {
    if (libFamilyType === 'all') return categoryFiltered3DLibrary;
    return categoryFiltered3DLibrary.filter((item) => item.familyType === libFamilyType);
  }, [categoryFiltered3DLibrary, libFamilyType]);

  const available3DSubCategories = useMemo(() => {
    const subs = new Set<string>();
    familyFiltered3DLibrary.forEach((item) => {
      const sub = item.subType || item.subCategory;
      if (sub) subs.add(sub);
    });
    return Array.from(subs).sort();
  }, [familyFiltered3DLibrary]);

  const subFiltered3DLibrary = useMemo(() => {
    if (libSubCategory === 'all') return familyFiltered3DLibrary;
    return familyFiltered3DLibrary.filter((item) => (item.subType || item.subCategory) === libSubCategory);
  }, [familyFiltered3DLibrary, libSubCategory]);

  const available3DSubSubTypes = useMemo(() => {
    const subSubs = new Set<string>();
    subFiltered3DLibrary.forEach((item) => {
      if (item.subSubType) subSubs.add(item.subSubType);
    });
    return Array.from(subSubs).sort();
  }, [subFiltered3DLibrary]);

  const filteredLibrary = useMemo(() => {
    if (libSubSubType === 'all') return subFiltered3DLibrary;
    return subFiltered3DLibrary.filter((item) => item.subSubType === libSubSubType);
  }, [subFiltered3DLibrary, libSubSubType]);

  useEffect(() => {
    setLibDisplayLimit(120);
  }, [libSearch, libTier, libCategory25, libFamilyType, libSubCategory, libSubSubType]);

  const visibleLibrary = useMemo(
    () => filteredLibrary.slice(0, libDisplayLimit),
    [filteredLibrary, libDisplayLimit]
  );

  const applyYawRotation = useCallback((comp: Component3D, stepDeg: number): Component3D => {
    const curY = comp.rotY || 0;
    const isSeatedCandidate =
      hasBreadboard &&
      isBreadboardMountableComponent(comp) &&
      doesFootprintOverlapBreadboard(comp.type, comp.x3d, comp.z3d, breadboardCount);
    if (isSeatedCandidate) {
      const offsets = getComponentPinOffsets(comp.type, comp);
      const isInlineMultiPin = offsets.length >= 3 && offsets.every((o) => Math.abs(o.z) < 0.3);
      if (isInlineMultiPin) {
        const nextY = stepAngle45(curY, 180);
        return snapComponentToSurface({ ...comp, rotY: nextY }, true, breadboardCount, true);
      }
      const candY = stepAngle45(curY, stepDeg);
      const candRad = (candY * Math.PI) / 180;
      if (areAllPinsInBreadboardHoles(comp.type, comp.x3d, comp.z3d, candRad, breadboardCount, comp)) {
        return snapComponentToSurface({ ...comp, rotY: candY }, true, breadboardCount, true);
      }
      const orthoStep = Math.abs(stepDeg) === 45 ? stepDeg * 2 : stepDeg;
      const orthoY = stepAngle45(curY, orthoStep);
      const orthoRad = (orthoY * Math.PI) / 180;
      if (areAllPinsInBreadboardHoles(comp.type, comp.x3d, comp.z3d, orthoRad, breadboardCount, comp)) {
        return snapComponentToSurface({ ...comp, rotY: orthoY }, true, breadboardCount, true);
      }
    }
    const nextY = stepAngle45(curY, stepDeg);
    const nextYRad = (nextY * Math.PI) / 180;
    const seatedY = computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, hasBreadboard, nextYRad, breadboardCount, comp);
    return { ...comp, rotY: nextY, y3d: seatedY };
  }, [hasBreadboard, breadboardCount]);

  // Keyboard shortcut listener (R to rotate 45°, Arrows/Page to nudge, Delete to remove, Esc to cancel wire)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'r' || e.key === 'R') {
        if (selectedCompId) {
          const comp = components3d.find((c) => c.id === selectedCompId);
          if (comp) {
            e.preventDefault();
            onDragStart3D?.();
            const step = e.shiftKey ? -45 : 45;
            const rotated = applyYawRotation(comp, step);
            onUpdateComponent3D(rotated);
            toast.info(`Rotated ${comp.label} Yaw to ${rotated.rotY ?? 0}°`);
          }
        }
      } else if (e.key === 'f' || e.key === 'F') {
        if (selectedCompId) {
          const comp = components3d.find((c) => c.id === selectedCompId);
          if (comp) {
            e.preventDefault();
            if (onMirrorComponent) {
              onMirrorComponent(selectedCompId);
            } else {
              onDragStart3D?.();
              const flipped = flipComponent3D(comp);
              onUpdateComponent3D(flipped);
              toast.info(`Flipped ${comp.label} 180° (Yaw: ${flipped.rotY}°) [F]`);
            }
          }
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (selectedCompId) {
          const comp = components3d.find((c) => c.id === selectedCompId);
          if (comp) {
            e.preventDefault();
            onDragStart3D?.();
            const step = e.shiftKey ? 5.08 : 2.54;
            let dx = 0;
            let dz = 0;
            if (e.key === 'ArrowLeft') dx = -step;
            if (e.key === 'ArrowRight') dx = step;
            if (e.key === 'ArrowUp') dz = -step;
            if (e.key === 'ArrowDown') dz = step;
            const nextX = Math.round((comp.x3d + dx) * 100) / 100;
            const nextZ = Math.round((comp.z3d + dz) * 100) / 100;
            const rotYRad = ((comp.rotY || 0) * Math.PI) / 180;
            const nextY = computeComponentGroundElevation(comp.type, nextX, nextZ, hasBreadboard, rotYRad, breadboardCount, comp);
            onUpdateComponent3D({
              ...comp,
              x3d: nextX,
              y3d: nextY,
              z3d: nextZ,
            });
          }
        }
      } else if (e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'q' || e.key === 'Q' || e.key === 'e' || e.key === 'E') {
        if (selectedCompId) {
          const comp = components3d.find((c) => c.id === selectedCompId);
          if (comp) {
            e.preventDefault();
            onDragStart3D?.();
            const isUp = e.key === 'PageUp' || e.key === 'e' || e.key === 'E';
            const dy = isUp ? 2.54 : -2.54;
            const rotYRad = ((comp.rotY || 0) * Math.PI) / 180;
            const minGroundY = computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, hasBreadboard, rotYRad, breadboardCount, comp);
            const nextY = Math.max(minGroundY, Math.round((comp.y3d + dy) * 100) / 100);
            onUpdateComponent3D({
              ...comp,
              y3d: nextY,
            });
          }
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWireId) {
          e.preventDefault();
          onDeleteWire3D(selectedWireId);
          onSelectWire(null);
        } else if (selectedCompId) {
          e.preventDefault();
          onDeleteComponent3D(selectedCompId);
          onSelectComponent(null);
        }
      } else if (e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setToolMode3D('wire');
        toast.info('Wire Tool Active [W]');
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setToolMode3D('inspect');
        setActiveWireStart(null);
        setEditingWireEndpoint(null);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setShowPinLabels((v) => !v);
        toast.info(!showPinLabels ? 'Pin Labels Shown [L]' : 'Pin Labels Hidden [L]');
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setIsPanMode((v) => !v);
      } else if (e.key === 'Escape') {
        setIsPanMode(false);
        setActiveWireStart(null);
        setEditingWireEndpoint(null);
        setContextMenu3D(null);
        setToolMode3D('inspect');
        onSelectWire(null);
        onSelectComponent(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCompId, selectedWireId, components3d, hasBreadboard, breadboardCount, applyYawRotation, onUpdateComponent3D, onDeleteWire3D, onDeleteComponent3D, onSelectWire, onSelectComponent, showPinLabels, onMirrorComponent, onDragStart3D]);

  // Dismiss 3D context menu cleanly when clicking anywhere else on console/viewport or pressing Escape
  useEffect(() => {
    if (!contextMenu3D) return;
    const handleOutside = (e: Event) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-testid="3d-context-menu"]')) return;
      setContextMenu3D(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu3D(null);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [contextMenu3D]);

  // CAD Viewport Camera Presets & Navigation
  const setCameraView = (view: 'iso' | 'top' | 'front' | 'side') => {
    if (!controlsRef.current) return;
    const ctrl = controlsRef.current;
    if (view === 'iso') {
      ctrl.object.position.set(0, 140, 160);
      ctrl.target.set(0, 0, 0);
    } else if (view === 'top') {
      ctrl.object.position.set(0, 200, 0.1);
      ctrl.target.set(0, 0, 0);
    } else if (view === 'front') {
      ctrl.object.position.set(0, 20, 180);
      ctrl.target.set(0, 0, 0);
    } else if (view === 'side') {
      ctrl.object.position.set(200, 20, 0);
      ctrl.target.set(0, 0, 0);
    }
    ctrl.update();
  };

  const focusSelectedOrBreadboard = useCallback(() => {
    if (!controlsRef.current) return;
    const ctrl = controlsRef.current;
    if (selectedCompId) {
      const comp = components3d.find((c) => c.id === selectedCompId);
      if (comp) {
        ctrl.target.set(comp.x3d, comp.y3d, comp.z3d);
        ctrl.object.position.set(comp.x3d, comp.y3d + 55, comp.z3d + 65);
        ctrl.update();
        toast.info(`Framed view on ${comp.label}`);
        return;
      }
    }
    // Default: Center on breadboard
    ctrl.target.set(0, 8.5, 0);
    ctrl.object.position.set(0, 130, 150);
    ctrl.update();
    toast.info('Centered view on breadboard');
  }, [selectedCompId, components3d]);

  const zoomCamera = useCallback((direction: 'in' | 'out') => {
    if (!controlsRef.current) return;
    const ctrl = controlsRef.current;
    const dir = new THREE.Vector3().subVectors(ctrl.object.position, ctrl.target);
    const factor = direction === 'in' ? 0.8 : 1.25;
    ctrl.object.position.copy(ctrl.target).add(dir.multiplyScalar(factor));
    ctrl.update();
  }, []);

  const resetCamera = useCallback(() => {
    if (!controlsRef.current) return;
    const ctrl = controlsRef.current;
    ctrl.target.set(0, 0, 0);
    ctrl.object.position.set(0, 140, 160);
    ctrl.update();
    toast.info('Reset camera to home isometric view');
  }, []);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => {
          setIsFullscreen((prev) => !prev);
        });
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          setIsFullscreen(false);
        });
      } else {
        setIsFullscreen(false);
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Helper to compute world position for any pin
  const getPinWorld3D = useCallback((compId: string, pinId: string): THREE.Vector3 => {
    if (compId === 'breadboard') {
      const normPinId = pinId.replace('rail_bot_', 'rail_bottom_');
      let baseId = normPinId;
      let boardZ = 0;
      if (normPinId.startsWith('bb2_')) {
        baseId = 'bb_' + normPinId.slice(4);
        boardZ = -60.0;
      } else if (normPinId.startsWith('bb3_')) {
        baseId = 'bb_' + normPinId.slice(4);
        boardZ = -120.0;
      }
      const hole = HOLE_BY_ID.get(baseId);
      if (hole) return new THREE.Vector3(hole.x, hole.y + 0.5, hole.z + boardZ);
      return new THREE.Vector3(0, 0, 0);
    }

    const comp = components3d.find((c) => c.id === compId);
    if (!comp) return new THREE.Vector3(0, 0, 0);

    let lx = 0;
    let ly = 0;
    let lz = 0;

    const effCompType = String(comp.parameters?.originalType || comp.type || '');
    const effCompTypeU = effCompType.toUpperCase();
    const isSigLegacyWorld =
      effCompTypeU.includes('ARDUINO') ||
      effCompTypeU.includes('ESP') ||
      effCompTypeU.includes('NODEMCU') ||
      effCompTypeU.includes('STM32') ||
      effCompTypeU.includes('PICO') ||
      effCompTypeU.includes('RASPBERRY') ||
      effCompTypeU === 'SERVO_SG90' ||
      effCompTypeU === 'ACTUATOR_SERVO_SG90' ||
      effCompTypeU === 'LCD_1602' ||
      effCompTypeU === 'DISPLAY_LCD1602' ||
      effCompTypeU === 'HC_SR04' ||
      effCompTypeU === 'SENSOR_ULTRASONIC' ||
      effCompTypeU.includes('BLUETOOTH') ||
      effCompTypeU.includes('HC05') ||
      effCompTypeU === 'PUSHBUTTON' ||
      effCompTypeU === 'BATTERY_9V' ||
      effCompTypeU === 'BATTERY' ||
      effCompTypeU.includes('OLED') ||
      (!comp.templateId && (effCompTypeU === 'RELAY_MODULE' || effCompTypeU === 'MOTOR_DRIVER_L298N' || effCompTypeU === 'POTENTIOMETER'));

    const isSmdCompWorld = isSmdComponent(effCompType, comp.footprint, comp.parameters);
    if ((comp.templateId && !isSigLegacyWorld) || isSmdCompWorld || (!isSigLegacyWorld && resolveComp3DMeta(effCompType, comp)?.pins?.length)) {
      const dynPins = getDynamicTaxonomyPins3D(effCompType, resolveComp3DMeta(effCompType, comp));
      const pLow = (pinId || '').trim().toLowerCase();
      const normDynAlias = (tok: string) => {
        if (tok === 'vcc' || tok === 'vdd' || tok === '5v' || tok === '+5v' || tok === '3v3' || tok === '3.3v' || tok === 'vin') return 'vcc';
        if (tok === 'gnd' || tok === 'ground' || tok === 'vss' || tok === '0v') return 'gnd';
        if (tok === 'scl' || tok === 'sck' || tok === 'scl0') return 'scl';
        if (tok === 'sda' || tok === 'sda0') return 'sda';
        return tok;
      };
      const pDynAlias = normDynAlias(pLow);
      const matched = dynPins?.find(
        (p) =>
          p.id.toLowerCase() === pLow ||
          p.label.toLowerCase() === pLow ||
          normDynAlias(p.id.toLowerCase()) === pDynAlias ||
          normDynAlias(p.label.toLowerCase()) === pDynAlias
      ) || dynPins?.find((p) => {
        const pid = p.id.toLowerCase();
        if (pLow === '+' || pLow === 'p' || pLow === 'pos' || pLow === '1') {
          return pid === '+' || pid === 'p' || pid === 'pos' || pid === 'v+' || pid === 'anode' || pid === 'a';
        }
        if (pLow === '-' || pLow === 'n' || pLow === 'neg' || pLow === '2') {
          return pid === '-' || pid === 'n' || pid === 'neg' || pid === 'v-' || pid === 'cathode' || pid === 'k';
        }
        return false;
      }) || dynPins?.[Math.max(0, (parseInt(pinId, 10) || 1) - 1)];
      if (matched) {
        const euler = new THREE.Euler(
          THREE.MathUtils.degToRad(comp.rotX || 0),
          THREE.MathUtils.degToRad(comp.rotY || 0),
          THREE.MathUtils.degToRad(comp.rotZ || 0),
          'XYZ'
        );
        const rotYRad = THREE.MathUtils.degToRad(comp.rotY || 0);
        const safeGroundY = computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, hasBreadboard, rotYRad, breadboardCount, comp);
        const effectiveY = comp.parameters?.manualElevation
          ? Math.max(comp.y3d ?? safeGroundY, safeGroundY)
          : safeGroundY;
        const localVec = new THREE.Vector3(matched.x, matched.y, matched.z).applyEuler(euler);
        return new THREE.Vector3(comp.x3d + localVec.x, effectiveY + localVec.y, comp.z3d + localVec.z);
      }
    }

    const boardPinLocal = resolveBoardPinLocalPos(comp.type, pinId);
    if (boardPinLocal) {
      lx = boardPinLocal[0];
      ly = boardPinLocal[1];
      lz = boardPinLocal[2];
    } else if (comp.type === 'LED') {
      const p = (pinId || '').toLowerCase();
      if (p === 'anode' || p === 'a' || p === '1' || p === '+') lx = -2.54;
      else lx = 2.54;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'LED_RGB' || comp.type === 'ACTUATOR_RGB_LED') {
      const p = (pinId || '').trim().toLowerCase();
      if (p === 'r' || p === '1' || p === 'red') lx = -3.81;
      else if (p === 'c' || p === 'cc' || p === 'com' || p === 'gnd' || p === 'cathode' || p === '2') lx = -1.27;
      else if (p === 'g' || p === '3' || p === 'green') lx = 1.27;
      else lx = 3.81; // 'b', '4', 'blue'
      ly = 0;
      lz = 0;
    } else if (comp.type === 'BUZZER_ACTIVE' || comp.type === 'ACTUATOR_BUZZER_ACTIVE' || comp.type === 'BUZZER') {
      const p = (pinId || '').toLowerCase();
      if (p === '+' || p === '1' || p === 'pos' || p === 'p') lx = -2.54;
      else lx = 2.54;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'DIODE' || comp.type === 'DIODE_1N4007') {
      const p = (pinId || '').toLowerCase();
      if (p === '1' || p === 'anode' || p === 'a') lx = -5.08;
      else lx = 5.08;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'SENSOR_LDR') {
      if (pinId === '1') lx = -2.54;
      else lx = 2.54;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'SLIDE_SWITCH') {
      if (pinId === '1') lx = -2.54;
      else if (pinId === '2') lx = 0;
      else lx = 2.54;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'RESISTOR') {
      if (pinId === '1') lx = -5.08;
      else lx = 5.08;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'INDUCTOR') {
      if (pinId === '1' || pinId === 'p1') lx = -5.08;
      else lx = 5.08;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'TRANSFORMER') {
      const p = (pinId || '').toLowerCase();
      if (p === 'p1' || p === 'pri1' || p === 'pri 1' || p === '1') { lx = -5.08; lz = -2.54; }
      else if (p === 'p2' || p === 'pri2' || p === 'pri 2' || p === '2') { lx = -5.08; lz = 2.54; }
      else if (p === 's1' || p === 'sec1' || p === 'sec 1' || p === '3') { lx = 5.08; lz = -2.54; }
      else { lx = 5.08; lz = 2.54; }
      ly = 1.0;
    } else if (comp.type === 'CRYSTAL_RESONATOR' || comp.type.includes('CRYSTAL')) {
      const p = (pinId || '').toLowerCase();
      lx = (p === '1' || p === 'xtal1') ? -2.54 : 2.54;
      ly = 0;
      lz = 0;
    } else if (comp.type === 'ELECTRIC_MOTOR' || (comp.type.startsWith('MOTOR_') && !comp.type.includes('DRIVER')) || comp.type.startsWith('STEPPER_') || comp.type.startsWith('GEAR_MOTOR') || comp.type.startsWith('BRAKE_MOTOR') || comp.type.startsWith('DRIVE_')) {
      const p = (pinId || '').toLowerCase();
      lx = (p === '1' || p === '+' || p === 'u') ? -2.54 : (p === '2' || p === 'v') && comp.type.includes('3') ? 0 : 2.54;
      ly = 17.5;
      lz = 0;
    } else if (comp.type === 'MEASURING_INSTRUMENT' || comp.type.startsWith('METER_') || comp.type.includes('MULTIMETER') || comp.type.includes('VOLTMETER') || comp.type.includes('AMMETER') || comp.type.includes('OSCILLOSCOPE')) {
      const p = (pinId || '').toLowerCase();
      lx = (p === '1' || p === '+' || p === 'v') ? -4.0 : 4.0;
      ly = 2.5;
      lz = 6.8;
    } else if (comp.type === 'SOLAR_POWER_SOURCE' || comp.type.includes('SOLAR') || comp.type.includes('FUEL_CELL') || comp.type.includes('HARVESTER')) {
      const p = (pinId || '').toLowerCase();
      lx = (p === '+' || p === '1' || p === 'pos') ? -2.54 : 2.54;
      ly = 1.5;
      lz = 9.0;
    } else if (comp.type.startsWith('CONTACTOR') || comp.type.startsWith('STARTER') || comp.type.startsWith('SOFTSTARTER') || comp.type.startsWith('SOFT_STARTER') || comp.type.startsWith('VFD') || comp.type.startsWith('ISOLATOR') || comp.type.includes('CHANGEOVER') || comp.type.startsWith('SWITCHGEAR_')) {
      const p = (pinId || '').toLowerCase();
      if (p === '1' || p === 'l1') { lx = -5.08; lz = -2.54; }
      else if (p === '2' || p === 't1') { lx = 5.08; lz = -2.54; }
      else if (p === 'a1') { lx = -5.08; lz = 2.54; }
      else if (p === 'a2') { lx = 5.08; lz = 2.54; }
      else { lx = 0; lz = 0; }
      ly = 27.5;
    } else if (comp.type.startsWith('FUSE') || comp.type.startsWith('PPTC') || comp.type.startsWith('MOV') || comp.type.startsWith('GDT') || comp.type.startsWith('MCB') || comp.type.startsWith('MCCB') || comp.type.startsWith('RCCB') || comp.type.startsWith('RCBO') || comp.type.startsWith('SPD') || comp.type.startsWith('PROTECTION_')) {
      const p = (pinId || '').toLowerCase();
      lx = (p === '1' || p === 'in' || p === 'line') ? -5.08 : 5.08;
      ly = 2.0;
      lz = 0;
    } else if (comp.type.startsWith('SENSOR_') && !comp.type.includes('LDR') && !comp.type.includes('ULTRASONIC')) {
      const sDyn = getDynamicTaxonomyPins3D(effCompType, resolveComp3DMeta(effCompType, comp));
      const pLow = (pinId || '').trim().toLowerCase();
      const sAlias = (s: string) => {
        if (s === '3.3v' || s === '3v3' || s === 'vdd' || s === '5v' || s === '+5v') return 'vcc';
        if (s === 'ground' || s === '-') return 'gnd';
        if (s === 'sck' || s === 'scl0') return 'scl';
        if (s === 'sda0') return 'sda';
        return s;
      };
      const pAl = sAlias(pLow);
      const sMatch = sDyn?.find(
        (d) =>
          d.id.toLowerCase() === pLow ||
          d.label.toLowerCase() === pLow ||
          sAlias(d.id.toLowerCase()) === pAl ||
          sAlias(d.label.toLowerCase()) === pAl
      ) || sDyn?.[Math.max(0, (parseInt(pinId, 10) || 1) - 1)];
      if (sMatch) {
        lx = sMatch.x;
        ly = sMatch.y;
        lz = sMatch.z;
      } else {
        if (pLow === '1' || pLow === 'vcc' || pLow === '5v') lx = -2.54;
        else if (pLow === '2' || pLow === 'gnd') lx = 0;
        else lx = 2.54;
        ly = 0;
        lz = 0;
      }
    } else if (comp.type.startsWith('RELAY_') || comp.type === 'RELAY_MODULE') {
      const p = (pinId || '').toLowerCase();
      if (p === 'coil1' || p === '1') { lx = -5.08; lz = -2.54; }
      else if (p === 'coil2' || p === '2') { lx = -5.08; lz = 2.54; }
      else if (p === 'com' || p === '3') { lx = 0; lz = 0; }
      else if (p === 'no' || p === '4') { lx = 5.08; lz = -2.54; }
      else { lx = 5.08; lz = 2.54; }
      ly = 0.8;
    } else if (comp.type === 'BJT_NPN' || comp.type === 'BJT_PNP' || comp.type === 'TRANSISTOR_NPN' || comp.type === 'TRANSISTOR_PNP') {
      const p = (pinId || '').toLowerCase();
      if (p === 'e' || p === 'emitter' || p === '1') lx = -2.54;
      else if (p === 'b' || p === 'base' || p === '2') lx = 0;
      else lx = 2.54; // 'c', 'collector', '3'
      ly = 0;
      lz = 0;
    } else if (comp.type.includes('IGBT') || effCompTypeU.includes('IGBT')) {
      const p = (pinId || '').toLowerCase();
      const compPins = (comp as { pins?: { id: string }[] }).pins;
      if (compPins && compPins.length === 4) {
        const idx = compPins.findIndex((cp) => cp.id.toLowerCase() === p);
        const slot = idx >= 0 ? idx : !isNaN(parseInt(pinId, 10)) ? Math.max(0, Math.min(3, parseInt(pinId, 10) - 1)) : 0;
        lx = -3.81 + slot * 2.54;
      } else {
        if (p === 'g' || p === 'gate' || p === '1') lx = -2.54;
        else if (p === 'c' || p === 'collector' || p === '2') lx = 0;
        else lx = 2.54; // 'e', 'emitter', '3'
      }
      ly = 0;
      lz = 0;
    } else if (comp.type === 'MOSFET_N' || comp.type === 'MOSFET_P' || comp.type === 'REGULATOR_7805' || comp.type === 'REGULATOR_LM317') {
      const p = (pinId || '').toLowerCase();
      if (p === 'g' || p === 'gate' || p === 'in' || p === '1') lx = -2.54;
      else if (p === 'd' || p === 'drain' || p === 'gnd' || p === 'ground' || p === '2') lx = 0;
      else lx = 2.54; // 's', 'source', 'out', '3'
      ly = 0;
      lz = 0.6;
    } else if (comp.type === 'POTENTIOMETER') {
      if (pinId === '1') { lx = -2.54; lz = 0; }
      else if (pinId === '2' || pinId === 'wiper') { lx = 0; lz = 2.54; }
      else { lx = 2.54; lz = 0; }
      ly = 0;
    } else if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
      if (pinId === '1' || pinId === '+') lx = -2.54;
      else lx = 2.54;
      ly = 0;
      lz = 0;
    } else if (
      comp.type === 'TIMER_555' ||
      comp.type === 'DIP_IC' ||
      comp.type === 'OPAMP_LM358' ||
      comp.type === 'OPAMP_LM741' ||
      comp.type.includes('74HC') ||
      comp.type.includes('595') ||
      comp.type.includes('4017') ||
      comp.type.includes('2003') ||
      comp.type.includes('293') ||
      comp.type.includes('LM324') ||
      resolve3DModelType(comp.type, comp.footprint, {
        ...(comp.parameters || {}),
        ...(comp.templateId ? { templateId: comp.templateId } : {}),
      }) === 'DIP_PACKAGE'
    ) {
      const upperDipHint = `${effCompTypeU} ${comp.footprint || ''} ${comp.templateId || ''} ${comp.value || ''}`.toUpperCase();
      const dipMatch = upperDipHint.match(/DIP[-_]?(\d+)/);
      const pinCountDip = dipMatch
        ? Number(dipMatch[1])
        : /AT89[SC]5[12]|8051/.test(upperDipHint)
        ? 40
        : /595|4017|2003|293|74HC138|74HC161|74HC163|74HC174|74HC175|74HC193/.test(upperDipHint)
        ? 16
        : /74HC(00|02|04|08|10|14|20|32|86)|LM324/.test(upperDipHint)
        ? 14
        : /74HC(244|245|373|573)|AT89C2051/.test(upperDipHint)
        ? 20
        : /ATMEGA328|328P/.test(upperDipHint)
        ? 28
        : 8;
      const halfPins = Math.max(2, Math.floor(pinCountDip / 2));
      const startX = -((halfPins - 1) * 2.54) / 2;
      const isWideDipWorld =
        upperDipHint.includes('15.24') ||
        upperDipHint.includes('600') ||
        upperDipHint.includes('DIP-40') ||
        pinCountDip >= 40 ||
        (upperDipHint.includes('DIP-28') && !upperDipHint.includes('7.62') && effCompTypeU.includes('MCU'));
      const rowZWorld = isWideDipWorld ? 7.62 : 3.81;

      const rawDipPins = (comp as { pins?: { id: string; name?: string }[] }).pins;
      const resolvedDipPins = rawDipPins && rawDipPins.length >= 4
        ? rawDipPins
        : resolveComp3DMeta(effCompType, comp)?.pins;
      let pNum = parseInt(pinId, 10);
      if (isNaN(pNum) && resolvedDipPins && resolvedDipPins.length >= 4) {
        const pLower = (pinId || '').trim().toLowerCase();
        const foundIdx = resolvedDipPins.findIndex(
          (rp) => (rp.id || '').toLowerCase() === pLower || (rp.name || '').toLowerCase() === pLower || (rp.name || '').toLowerCase().startsWith(`${pLower}/`)
        );
        if (foundIdx >= 0) {
          const parsedFound = parseInt(resolvedDipPins[foundIdx].id, 10);
          pNum = !isNaN(parsedFound) ? parsedFound : foundIdx + 1;
        }
      }
      if (isNaN(pNum)) {
        const isOpamp8 = halfPins === 4 && (effCompTypeU.includes('358') || effCompTypeU.includes('741'));
        const nameMap: Record<string, number> = {
          gnd: halfPins === 4 ? (isOpamp8 ? 4 : 1) : halfPins,
          vss: halfPins === 4 ? (isOpamp8 ? 4 : 1) : halfPins,
          out1: 1, ofst1: 1,
          trig: 2, trigger: 2, in1_minus: 2, in_minus: 2,
          out: 3, output: 3, in1_plus: 3, in_plus: 3,
          reset: 4, rst: 4, 'v-': 4,
          ctrl: 5, control: 5, cv: 5, in2_plus: 5, ofst2: 5,
          thres: 6, thresh: 6, threshold: 6, in2_minus: 6,
          disch: 7, discharge: 7, dis: 7, out2: 7, 'v+': 7,
          vcc: pinCountDip, vdd: pinCountDip, '+v': pinCountDip, nc: 8,
        };
        pNum = nameMap[pinId.toLowerCase()] || 1;
      }
      if (pNum >= 1 && pNum <= halfPins) {
        lx = -startX - (pNum - 1) * 2.54;
        lz = -rowZWorld; // Top Row: Top-Right -> Top-Left
      } else {
        lx = startX + (pNum - halfPins - 1) * 2.54;
        lz = rowZWorld;  // Bottom Row: Bottom-Left -> Bottom-Right
      }
      ly = 0;
    } else if (
      isGenuine9VBatteryModel({
        type: effCompTypeU,
        templateId: comp.templateId,
        value: comp.value,
        label: comp.label,
        model3d: comp.parameters?.model3d,
      })
    ) {
      const p = (pinId || '').toLowerCase();
      if (p === '+' || p === 'p' || p === 'pos' || p === '1') lx = -6.5;
      else lx = 6.5;
      ly = 48;
    } else if (comp.type === 'PUSHBUTTON') {
      if (pinId === '1A' || pinId === '1') { lx = -2.54; lz = -2.54; }
      else if (pinId === '1B' || pinId === '2') { lx = 2.54; lz = -2.54; }
      else if (pinId === '2A' || pinId === '3') { lx = -2.54; lz = 2.54; }
      else { lx = 2.54; lz = 2.54; }
      ly = 0;
    } else if (
      comp.type === 'MODULE_BLUETOOTH_HC05' ||
      comp.type === 'BLUETOOTH' ||
      comp.type === 'HC05' ||
      comp.type === 'HC06' ||
      comp.type === 'RF_BLUETOOTH' ||
      comp.type.includes('BLUETOOTH') ||
      comp.parameters?.model3d === 'module_bluetooth_hc05'
    ) {
      const p = (pinId || '').toUpperCase();
      if (p === 'STATE' || p === '1') lx = -6.35;
      else if (p === 'RXD' || p === 'RX' || p === '2') lx = -3.81;
      else if (p === 'TXD' || p === 'TX' || p === '3') lx = -1.27;
      else if (p === 'GND' || p === '4') lx = 1.27;
      else if (p === 'VCC' || p === '5V' || p === '5') lx = 3.81;
      else if (p === 'EN' || p === 'KEY' || p === '6') lx = 6.35;
      ly = 2.5;
      lz = 16.0;
    } else if (comp.type === 'HC_SR04' || comp.type === 'SENSOR_ULTRASONIC') {
      const p = (pinId || '').trim().toUpperCase();
      if (p === 'VCC' || p === '1' || p === '5V') lx = -3.81;
      else if (p === 'TRIG' || p === '2' || p === 'TRIGGER') lx = -1.27;
      else if (p === 'ECHO' || p === '3') lx = 1.27;
      else lx = 3.81; // 'GND', '4', 'GROUND', '-'
      ly = 1.25;
      lz = 0;
    } else if (comp.type === 'SERVO_SG90' || comp.type === 'ACTUATOR_SERVO_SG90' || comp.type === 'SERVO') {
      const p = (pinId || '').toUpperCase();
      lx = -16.0;
      ly = 5;
      lz = (p === 'GND' || p === '1') ? -2.54 : (p === 'VCC' || p === '5V' || p === '2') ? 0 : 2.54;
    } else if (
      effCompTypeU.includes('OLED') ||
      effCompTypeU === 'DISPLAY_OLED_SSD1306' ||
      effCompTypeU === 'MODULE_OLED_I2C'
    ) {
      const [ox, oy, oz] = resolveOledPinLocalPos(pinId, comp);
      lx = ox;
      ly = oy;
      lz = oz;
    } else if (comp.type === 'MOTOR_DRIVER_L298N') {
      const l298Pins = getComponentPinLabels(comp);
      const pUp = (pinId || '').trim().toUpperCase();
      const hit = l298Pins.find((lp) => lp.id.toUpperCase() === pUp || lp.label.toUpperCase() === pUp);
      if (hit) {
        lx = hit.localPos[0];
        ly = hit.localPos[1];
        lz = hit.localPos[2];
      }
    } else if (comp.type === 'MODULE_NRF24L01' || comp.type === 'MODULE_ESP01' || comp.type.includes('STM32')) {
      const modPins = getComponentPinLabels(comp);
      const pUp = (pinId || '').trim().toUpperCase();
      const hit = modPins.find((mp) => mp.id.toUpperCase() === pUp || mp.label.toUpperCase() === pUp);
      if (hit) {
        lx = hit.localPos[0];
        ly = hit.localPos[1];
        lz = hit.localPos[2];
      }
    } else if (effCompTypeU === 'LCD_1602' || effCompTypeU === 'DISPLAY_LCD1602') {
      const LCD_PIN_NAMES = [
        'VSS', 'VDD', 'V0', 'RS', 'RW', 'E',
        'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7',
        'A', 'K'
      ];
      const pClean = (pinId || '').trim();
      const pUpper = pClean.toUpperCase();
      let pIdx = LCD_PIN_NAMES.indexOf(pUpper) + 1;
      if (pIdx === 0) {
        const num = parseInt(pClean.replace(/\D/g, ''), 10);
        if (num >= 1 && num <= 16) {
          pIdx = num;
        } else {
          const aliasMap: Record<string, number> = {
            'GND': 1, 'GROUND': 1, 'VCC': 2, '5V': 2, 'CONTRAST': 3,
            'EN': 6, 'ENABLE': 6, 'LED+': 15, 'LEDA': 15, 'LED-': 16, 'LEDK': 16
          };
          pIdx = aliasMap[pUpper] || 1;
        }
      }
      lx = -16.0 + (-19.05 + (pIdx - 1) * 2.54);
      ly = 7.8;
      lz = -14.0;
    }

    // Fallback pin resolution for any custom or catalog component
    if (lx === 0 && ly === 0 && lz === 0) {
      const pNum = parseInt(pinId, 10);
      if (!isNaN(pNum)) {
        lx = -2.54 + (pNum - 1) * 2.54;
        ly = 0;
        lz = 0;
      }
    }

    const euler = new THREE.Euler(
      THREE.MathUtils.degToRad(comp.rotX || 0),
      THREE.MathUtils.degToRad(comp.rotY || 0),
      THREE.MathUtils.degToRad(comp.rotZ || 0),
      'XYZ'
    );
    const rotYRad = THREE.MathUtils.degToRad(comp.rotY || 0);
    const safeGroundY = computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, hasBreadboard, rotYRad, breadboardCount, comp);
    const effectiveY = comp.parameters?.manualElevation
      ? Math.max(comp.y3d ?? safeGroundY, safeGroundY)
      : safeGroundY;
    const localVec = new THREE.Vector3(lx, ly, lz);
    localVec.applyEuler(euler);

    return new THREE.Vector3(comp.x3d + localVec.x, effectiveY + localVec.y, comp.z3d + localVec.z);
  }, [components3d, hasBreadboard, breadboardCount]);

  // Strictly maintain Map<holeId, occupiedBy> for all 830 breadboard holes (1 hole = 1 pin, zero stacking)
  const occupiedHoleMap = useMemo(() => {
    const map = new Map<string, string>();
    wires3d.forEach((w) => {
      if (w.fromPin.compId === 'breadboard') map.set(w.fromPin.pinId, `wire:${w.id}:from`);
      if (w.toPin.compId === 'breadboard') map.set(w.toPin.pinId, `wire:${w.id}:to`);
    });
    components3d.forEach((c) => {
      if (c.id !== draggingCompId && Math.abs(c.x3d) <= 85 && Math.abs(c.z3d) <= 30 * Math.max(1, breadboardCount) + 10 && c.y3d >= 4.0) {
        const canonicalTable = resolveBreadboardPinTable(c, breadboardCount);
        if (canonicalTable.size > 0) {
          canonicalTable.forEach((assigned) => {
            map.set(assigned.holeId, `${c.id}:${assigned.pinId}`);
          });
          return;
        }
        const findBbHole = (wx: number, wz: number) => findNearestHole830(wx, wz, 4.0, breadboardCount);
        if (c.templateId) {
          const elev = getComponentElevationSpec(c.type, c);
          if (elev.isThroughHole) {
            const dynPins = getDynamicTaxonomyPins3D(c.type, resolveComp3DMeta(c.type, c));
            dynPins?.forEach((p) => {
              const pw = getPinWorld3D(c.id, p.id);
              const h = findBbHole(pw.x, pw.z);
              if (h) map.set(h.id, `${c.id}:${p.id}`);
            });
          }
          return;
        }
        if (c.type === 'TIMER_555' || c.type === 'DIP_IC') {
          for (let p = 1; p <= 8; p++) {
            const pw = getPinWorld3D(c.id, String(p));
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          }
        } else if (c.type === 'RESISTOR') {
          ['1', '2'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (c.type === 'LED') {
          ['anode', 'cathode'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (c.type === 'CAPACITOR' || c.type === 'CAPACITOR_ELECTROLYTIC') {
          ['1', '2', '+', '-'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (c.type === 'LED_RGB' || c.type === 'ACTUATOR_RGB_LED') {
          ['r', 'cc', 'g', 'b'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (c.type === 'BUZZER_ACTIVE' || c.type === 'ACTUATOR_BUZZER_ACTIVE' || c.type === 'BUZZER') {
          ['+', '-'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (c.type === 'HC_SR04' || c.type === 'SENSOR_ULTRASONIC') {
          ['VCC', 'TRIG', 'ECHO', 'GND'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else if (
          c.type === 'MODULE_BLUETOOTH_HC05' ||
          c.type === 'BLUETOOTH' ||
          c.type === 'HC05' ||
          c.type.includes('BLUETOOTH')
        ) {
          ['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN'].forEach((p) => {
            const pw = getPinWorld3D(c.id, p);
            const h = findBbHole(pw.x, pw.z);
            if (h) map.set(h.id, `${c.id}:${p}`);
          });
        } else {
          const effType = String((c.parameters as Record<string, unknown> | undefined)?.originalType || c.type);
          const dynPins = getDynamicTaxonomyPins3D(effType, resolveComp3DMeta(effType, c));
          if (dynPins && dynPins.length >= 2) {
            dynPins.forEach((p) => {
              const pw = getPinWorld3D(c.id, p.id);
              const h = findBbHole(pw.x, pw.z);
              if (h) map.set(h.id, `${c.id}:${p.id}`);
            });
          } else {
            const nearest = findBbHole(c.x3d, c.z3d);
            if (nearest) map.set(nearest.id, c.id);
          }
        }
      }
    });
    return map;
  }, [wires3d, components3d, draggingCompId, getPinWorld3D, breadboardCount]);

  const occupiedHoleIds = useMemo(() => new Set(occupiedHoleMap.keys()), [occupiedHoleMap]);

  // Strict 3D Electrical Connectivity Gate for Displays (never leak 2D schematic state into unwired 3D parts)
  const displayConnectivity3D = useMemo(() => {
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      if (!parent.has(x)) parent.set(x, x);
      const p = parent.get(x)!;
      if (p !== x) {
        const r = find(p);
        parent.set(x, r);
        return r;
      }
      return x;
    };
    const union = (a: string, b: string) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    };
    const normPin = (pinId: string) => {
      const u = (pinId || '').trim().toUpperCase();
      if (u === 'GND_1' || u === 'GND_2' || u === 'GND_3' || u === 'GND1' || u === 'GND2' || u === 'GND3' || u === 'GROUND' || u === 'VSS' || u === '-' || u === 'K') return 'GND';
      if (u === '5V' || u === '+5V' || u === '3V3' || u === '3.3V' || u === 'VDD' || u === 'VIN' || u === '+' || u === 'A') return 'VCC';
      if (u === 'A4' || u === 'A4 (SDA)' || u === 'SDA0' || u === 'D18' || u === '18' || u === 'D21' || u === 'GPIO21') return 'SDA';
      if (u === 'A5' || u === 'A5 (SCL)' || u === 'SCL0' || u === 'SCK' || u === 'D19' || u === '19' || u === 'D22' || u === 'GPIO22') return 'SCL';
      return u;
    };
    const epKey = (end: { compId: string; pinId: string }): string => {
      if (end.compId === 'breadboard' || end.compId.startsWith('breadboard')) {
        const tg = getHoleTieGroup(end.pinId);
        return tg ? `bb:${tg}` : `bb:${end.pinId}`;
      }
      return `c:${end.compId}:${normPin(end.pinId)}`;
    };

    for (const w of wires3d) {
      if (!w?.fromPin?.compId || !w?.toPin?.compId) continue;
      union(epKey(w.fromPin), epKey(w.toPin));
    }

    const vccSupplyNets = new Set<string>();
    const gndSupplyNets = new Set<string>();
    const mcuSdaNets = new Set<string>();
    const mcuSclNets = new Set<string>();
    const isVccPinName = (raw: string) => {
      const u = raw.trim().toUpperCase();
      return ['VCC', '5V', '+5V', '3V3', '3.3V', 'VDD', 'VIN', 'IOREF', '+'].includes(u);
    };
    const isGndPinName = (raw: string) => {
      const u = raw.trim().toUpperCase();
      return ['GND', 'GND_1', 'GND_2', 'GND_3', 'GROUND', 'VSS', '-'].includes(u);
    };
    const isSdaPinName = (raw: string) => {
      const u = raw.trim().toUpperCase();
      return ['SDA', 'SDA0', 'A4', 'A4 (SDA)', 'D21', 'GPIO21', 'GP0', 'GP4', 'GP20', 'PB7', 'PB9', 'D2'].includes(u);
    };
    const isSclPinName = (raw: string) => {
      const u = raw.trim().toUpperCase();
      return ['SCL', 'SCL0', 'A5', 'A5 (SCL)', 'D22', 'GPIO22', 'GP1', 'GP5', 'GP21', 'PB6', 'PB8', 'D1'].includes(u);
    };

    for (const c of components3d) {
      const t = String((c.parameters as Record<string, unknown> | undefined)?.originalType || c.type || '').toUpperCase();
      const rotYRad = THREE.MathUtils.degToRad(c.rotY || 0);
      const safeGroundY = computeComponentGroundElevation(c.type, c.x3d, c.z3d, hasBreadboard, rotYRad, breadboardCount, c);
      const effectiveY = c.parameters?.manualElevation
        ? Math.max(c.y3d ?? safeGroundY, safeGroundY)
        : safeGroundY;
      const isSeatedBb =
        hasBreadboard &&
        effectiveY >= 4.0 &&
        Math.abs(c.x3d) <= 85 &&
        Math.abs(c.z3d) <= 30 * Math.max(1, breadboardCount) + 10;
      const pinItems = getComponentPinLabels(c);
      for (const pi of pinItems) {
        union(`c:${c.id}:${normPin(pi.id)}`, `c:${c.id}:${normPin(pi.label)}`);
      }
      if (isSeatedBb) {
        for (const pi of pinItems) {
          const pw = getPinWorld3D(c.id, pi.id);
          const h = findNearestHole830(pw.x, pw.z, 4.0, breadboardCount);
          if (h) {
            union(`c:${c.id}:${normPin(pi.id)}`, `bb:${h.tieGroup}`);
            union(`c:${c.id}:${normPin(pi.label)}`, `bb:${h.tieGroup}`);
          }
        }
      }
      const isMcu =
        t.includes('ARDUINO') || t.includes('ESP32') || t.includes('NODEMCU') ||
        t.includes('ESP8266') || t.includes('PICO') || t.includes('STM32') || t.includes('RASPBERRY');
      const isPoweredBoard = isMcu ? c.parameters?.usbPlugged !== false || c.parameters?.dcJackPlugged === true : false;
      const isBatteryOrSupply = t.includes('BATTERY') || t.includes('DC_VOLTAGE') || t.includes('SUPPLY');
      if (isPoweredBoard) {
        const candidateKeys = new Set<string>();
        for (const pi of pinItems) {
          candidateKeys.add(pi.id);
          candidateKeys.add(pi.label);
        }
        // Include dedicated Uno/MCU I2C & power alias keys in case wires target 'SDA'/'SCL'/'5V'/'GND' directly
        ['VCC', '5V', '3V3', '3.3V', 'GND', 'SDA', 'SCL', 'A4', 'A5'].forEach((k) => candidateKeys.add(k));
        for (const rawKey of candidateKeys) {
          const pk = `c:${c.id}:${normPin(rawKey)}`;
          if (!parent.has(pk)) continue;
          const root = find(pk);
          if (isVccPinName(rawKey)) vccSupplyNets.add(root);
          if (isGndPinName(rawKey)) gndSupplyNets.add(root);
          if (isSdaPinName(rawKey)) mcuSdaNets.add(root);
          if (isSclPinName(rawKey)) mcuSclNets.add(root);
        }
      } else if (isBatteryOrSupply) {
        for (const pi of pinItems) {
          const pk = `c:${c.id}:${normPin(pi.id)}`;
          if (!parent.has(pk)) continue;
          const root = find(pk);
          if (isVccPinName(pi.id) || isVccPinName(pi.label)) vccSupplyNets.add(root);
          if (isGndPinName(pi.id) || isGndPinName(pi.label)) gndSupplyNets.add(root);
        }
      }
    }

    const result = new Map<string, { powered: boolean; i2cConnected: boolean; isOled: boolean }>();
    for (const c of components3d) {
      const t = String((c.parameters as Record<string, unknown> | undefined)?.originalType || c.type || '').toUpperCase();
      const isOled = t.includes('OLED');
      if (!isOled && !t.includes('LCD') && !t.includes('DISPLAY')) continue;
      if (wires3d.length === 0) {
        result.set(c.id, { powered: false, i2cConnected: false, isOled });
        continue;
      }
      const vccKey = `c:${c.id}:VCC`;
      const gndKey = `c:${c.id}:GND`;
      const sdaKey = `c:${c.id}:SDA`;
      const sclKey = `c:${c.id}:SCL`;
      const vccRoot = parent.has(vccKey) ? find(vccKey) : null;
      const gndRoot = parent.has(gndKey) ? find(gndKey) : null;
      const sdaRoot = parent.has(sdaKey) ? find(sdaKey) : null;
      const sclRoot = parent.has(sclKey) ? find(sclKey) : null;
      const powered = Boolean(
        vccRoot &&
        gndRoot &&
        vccRoot !== gndRoot &&
        vccSupplyNets.has(vccRoot) &&
        gndSupplyNets.has(gndRoot)
      );
      const i2cConnected = Boolean(
        powered &&
        sdaRoot &&
        sclRoot &&
        sdaRoot !== sclRoot &&
        sdaRoot !== vccRoot &&
        sdaRoot !== gndRoot &&
        sclRoot !== vccRoot &&
        sclRoot !== gndRoot &&
        mcuSdaNets.has(sdaRoot) &&
        mcuSclNets.has(sclRoot)
      );
      result.set(c.id, { powered, i2cConnected, isOled });
    }
    return result;
  }, [wires3d, components3d, hasBreadboard, breadboardCount, getPinWorld3D]);

  const gateDisplaySimState = useCallback(
    <T extends { oledFrame?: number[]; oledRevision?: number }>(comp: Component3D, rawSimState?: T): T | undefined => {
      const conn = displayConnectivity3D.get(comp.id);
      if (!conn) return rawSimState;
      if (!conn.powered) return undefined;
      if (conn.isOled && !conn.i2cConnected) return undefined;
      if (!conn.i2cConnected && rawSimState) {
        return { ...rawSimState, oledFrame: undefined, oledRevision: 0 };
      }
      return rawSimState;
    },
    [displayConnectivity3D]
  );

  // Terminal Pin Click Handler (Respects tool mode & wire endpoint editing)
  const handlePinClick = (compId: string, pinId: string, worldPos: THREE.Vector3) => {
    if (isPanMode) return;
    // HARD IRONCLAD GATE: Wire routing ONLY runs when Wire tool mode is explicitly active (or editing wire endpoint)!
    if (toolMode3D !== 'wire' && !editingWireEndpoint) {
      return;
    }

    // If currently editing an existing wire endpoint:
    if (editingWireEndpoint) {
      const targetWire = wires3d.find((w) => w.id === editingWireEndpoint.wireId);
      if (targetWire) {
        const updated: Wire3D = {
          ...targetWire,
          [editingWireEndpoint.end === 'from' ? 'fromPin' : 'toPin']: { compId, pinId },
        };
        onUpdateWire3D(updated);
        toast.success(`Connected wire endpoint to ${compId === 'breadboard' ? pinId : `${compId}:${pinId}`}`);
        setEditingWireEndpoint(null);
        return;
      }
      setEditingWireEndpoint(null);
      return;
    }

    // Start wire routing if no wire is currently being drawn:
    if (!activeWireStart) {
      setActiveWireStart({ compId, pinId, pos: worldPos });
      toast.info(`Started wire from ${compId === 'breadboard' ? pinId : `${compId}:${pinId}`}. Click target pin or hole.`);
      return;
    }

    // If activeWireStart is present:
    // Prevent connecting to self pin: cancel routing if clicked again
    if (activeWireStart.compId === compId && activeWireStart.pinId === pinId) {
      setActiveWireStart(null);
      toast.info('Cancelled wire routing');
      return;
    }

    // Use user-selected wire color
    const wireColor = activeWireColor;

    // Prevent wire stacking in the same breadboard/rail hole:
    let finalToPin = pinId;
    if (compId === 'breadboard' && occupiedHoleIds.has(pinId)) {
      finalToPin = findNearestUnoccupiedHole(pinId, occupiedHoleIds);
    }
    let finalFromPin = activeWireStart.pinId;
    if (activeWireStart.compId === 'breadboard' && occupiedHoleIds.has(activeWireStart.pinId)) {
      finalFromPin = findNearestUnoccupiedHole(activeWireStart.pinId, occupiedHoleIds);
    }

    // Complete wire connection
    const newWire: Wire3D = {
      id: `wire3d_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      fromPin: { compId: activeWireStart.compId, pinId: finalFromPin },
      toPin: { compId, pinId: finalToPin },
      color: wireColor,
    };

    onAddWire3D(newWire);
    setActiveWireStart(null);
    toast.success(`Connected jumper wire from ${activeWireStart.pinId} to ${pinId}`);
  };

  const selectedWire = wires3d.find((w) => w.id === selectedWireId);
  const selectedComp = components3d.find((c) => c.id === selectedCompId);

  // Silkscreen "104" stamp for ceramic disc capacitors
  const ceramic104Texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 256, 140);
    ctx.fillStyle = '#78350F';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('104', 128, 55);
    ctx.font = 'bold 24px monospace';
    ctx.fillText('50V Z5U', 128, 105);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // High-Resolution Rhino Green (#008055) A3 Self-Healing Cutting Mat Texture matching 81iPGi0jqDL.jpg
  const rhinoGreenCuttingMatTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const W = 2048;
    const H = 1300;

    // 1. Solid Base: Rhino Green Hex #008055
    ctx.fillStyle = '#008055';
    ctx.fillRect(0, 0, W, H);

    // Margins for outer ruler borders (matching A3 proportions)
    const mx = 80;
    const my = 70;
    const innerW = W - mx * 2;
    const innerH = H - my * 2;

    const cols = 32;
    const rows = 20;
    const stepX = innerW / cols;
    const stepY = innerH / rows;

    // 2. Sub-grid dashed lines (every 0.5 unit)
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.setLineDash([4, 4]);
    for (let c = 0.5; c < cols; c += 1) {
      const x = mx + c * stepX;
      ctx.beginPath();
      ctx.moveTo(x, my);
      ctx.lineTo(x, my + innerH);
      ctx.stroke();
    }
    for (let r = 0.5; r < rows; r += 1) {
      const y = my + r * stepY;
      ctx.beginPath();
      ctx.moveTo(mx, y);
      ctx.lineTo(mx + innerW, y);
      ctx.stroke();
    }

    // 3. Major solid grid lines (every 1 unit)
    ctx.setLineDash([]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    for (let c = 0; c <= cols; c++) {
      const x = mx + c * stepX;
      ctx.beginPath();
      ctx.moveTo(x, my);
      ctx.lineTo(x, my + innerH);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      const y = my + r * stepY;
      ctx.beginPath();
      ctx.moveTo(mx, y);
      ctx.lineTo(mx + innerW, y);
      ctx.stroke();
    }

    // 4. Diagonal angle guidelines (matching 81iPGi0jqDL.jpg)
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';

    // 45° diagonal line from bottom-left corner
    ctx.beginPath();
    ctx.moveTo(mx, my + innerH);
    ctx.lineTo(mx + innerH, my);
    ctx.stroke();

    // 60° diagonal line
    const rad60 = (60 * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(mx, my + innerH);
    ctx.lineTo(mx + innerH / Math.tan(rad60), my);
    ctx.stroke();

    // 75° diagonal line
    const rad75 = (75 * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(mx, my + innerH);
    ctx.lineTo(mx + innerH / Math.tan(rad75), my);
    ctx.stroke();

    // 45° reverse diagonal from bottom-right corner
    ctx.beginPath();
    ctx.moveTo(mx + innerW, my + innerH);
    ctx.lineTo(mx + innerW - innerH, my);
    ctx.stroke();

    // Angle degree labels along diagonals
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('45°', mx + 380, my + innerH - 380);
    ctx.fillText('60°', mx + 240, my + innerH - 420);
    ctx.fillText('75°', mx + 130, my + innerH - 480);
    ctx.fillText('45°', mx + innerW - 260, my + innerH - 260);

    // 5. Protractor Arc at Bottom-Left Corner with angle ticks
    const arcRadius = stepX * 4;
    ctx.beginPath();
    ctx.arc(mx, my + innerH, arcRadius, -Math.PI / 2, 0);
    ctx.stroke();
    for (let deg = 10; deg <= 80; deg += 10) {
      const a = (-deg * Math.PI) / 180;
      const x1 = mx + (arcRadius - 10) * Math.cos(a);
      const y1 = my + innerH + (arcRadius - 10) * Math.sin(a);
      const x2 = mx + (arcRadius + 10) * Math.cos(a);
      const y2 = my + innerH + (arcRadius + 10) * Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const lx = mx + (arcRadius + 24) * Math.cos(a);
      const ly = my + innerH + (arcRadius + 24) * Math.sin(a);
      ctx.font = '13px monospace';
      ctx.fillText(`${deg}°`, lx, ly);
    }

    // 6. Concentric circular arcs at Bottom-Right Corner (1", 2" guides)
    ctx.beginPath();
    ctx.arc(mx + innerW, my + innerH, stepX * 2, Math.PI, (3 * Math.PI) / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx + innerW, my + innerH, stepX * 4, Math.PI, (3 * Math.PI) / 2);
    ctx.stroke();

    // 7. Paper size guidelines (A4, A5, A6)
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)';
    ctx.strokeRect(mx + stepX * 8, my + stepY * 5, stepX * 10, stepY * 7);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('A5', mx + stepX * 8 + 25, my + stepY * 5 + 20);

    ctx.strokeRect(mx + stepX * 4, my + stepY * 2, stepX * 15, stepY * 11);
    ctx.fillText('A4', mx + stepX * 4 + 25, my + stepY * 2 + 20);

    // 8. Outer Border & Precision Ruler Ticks with numbers
    ctx.lineWidth = 3.0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeRect(mx, my, innerW, innerH);

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#FFFFFF';
    // Top & Bottom ruler markings
    for (let c = 0; c <= cols; c++) {
      const x = mx + c * stepX;
      // Bottom ticks
      ctx.beginPath();
      ctx.moveTo(x, my + innerH);
      ctx.lineTo(x, my + innerH + (c % 2 === 0 ? 14 : 7));
      ctx.stroke();
      if (c > 0 && c < cols && c % 2 === 0) {
        ctx.fillText(`${c / 2}`, x, my + innerH + 32);
      }
      // Top ticks
      ctx.beginPath();
      ctx.moveTo(x, my);
      ctx.lineTo(x, my - (c % 2 === 0 ? 14 : 7));
      ctx.stroke();
      if (c > 0 && c < cols && c % 2 === 0) {
        ctx.fillText(`${c / 2}`, x, my - 26);
      }
    }

    // Left & Right ruler markings
    for (let r = 0; r <= rows; r++) {
      const y = my + r * stepY;
      // Left ticks
      ctx.beginPath();
      ctx.moveTo(mx, y);
      ctx.lineTo(mx - (r % 2 === 0 ? 14 : 7), y);
      ctx.stroke();
      if (r > 0 && r < rows && r % 2 === 0) {
        ctx.fillText(`${(rows - r) / 2}`, mx - 30, y);
      }
      // Right ticks
      ctx.beginPath();
      ctx.moveTo(mx + innerW, y);
      ctx.lineTo(mx + innerW + (r % 2 === 0 ? 14 : 7), y);
      ctx.stroke();
      if (r > 0 && r < rows && r % 2 === 0) {
        ctx.fillText(`${(rows - r) / 2}`, mx + innerW + 30, y);
      }
    }

    // 9. Self-Healing Mat Specification Badge in Top-Left (matching 81iPGi0jqDL.jpg)
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Elan A3 Size : 12 x 17.5 inch', mx + 30, my + 38);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Arts & Crafts Self-Healing Cutting Mat · Rhino Green (#008055)', mx + 30, my + 62);

    // 10. Bottom-Right Certification Stamp
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('PREMIUM TAIWAN QUALITY · SELF-HEALING', mx + innerW - 20, my + innerH - 18);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // Dispose dynamically allocated canvas textures cleanly on unmount (zero WebGL leaks)
  useEffect(() => {
    return () => {
      ceramic104Texture?.dispose();
      rhinoGreenCuttingMatTexture?.dispose();
    };
  }, [ceramic104Texture, rhinoGreenCuttingMatTexture]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-[#050B14] select-none overflow-hidden touch-none ${
        isPanMode ? 'cursor-grab active:cursor-grabbing' : ''
      } ${
        isFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : ''
      }`}
      onPointerDown={(e) => {
        if (e.button === 2) {
          rightPointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        } else {
          rightPointerDownPosRef.current = null;
        }
      }}
      onContextMenu={(e) => {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('button, input, textarea, select, [data-testid="3d-context-menu"]')) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        const start = rightPointerDownPosRef.current;
        rightPointerDownPosRef.current = null;
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
          return;
        }
        if (activeWireStart) {
          setActiveWireStart(null);
          return;
        }
        if (Date.now() - lastRightClickTsRef.current > 450) {
          setContextMenu3D({ type: 'canvas', x: e.clientX, y: e.clientY });
        }
      }}
    >
      {/* 3D WebGL Canvas */}
      <Canvas
        id="virtual-3d-webgl-canvas"
        dpr={[1, 1.5]}
        shadows={{ type: THREE.PCFShadowMap }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
          preserveDrawingBuffer: true,
          logarithmicDepthBuffer: true,
        }}
        camera={{ position: [0, 130, 150], fov: 45, near: 0.5, far: 500 }}
        className={`w-full h-full touch-none ${
          hoveredPinInfo || hoveredHole
            ? toolMode3D === 'wire' || activeWireStart
              ? 'cursor-crosshair'
              : 'cursor-pointer'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const start = rightPointerDownPosRef.current;
          rightPointerDownPosRef.current = null;
          if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
            return;
          }
          if (activeWireStart) {
            setActiveWireStart(null);
            return;
          }
          if (Date.now() - lastRightClickTsRef.current > 450) {
            setContextMenu3D({ type: 'canvas', x: e.clientX, y: e.clientY });
          }
        }}
        onPointerMissed={() => {
          setContextMenu3D(null);
          onSelectComponent(null);
          onSelectWire(null);
          setActiveWireStart(null);
          setEditingWireEndpoint(null);
        }}
      >
        <color attach="background" args={['#070E1A']} />
        <WebGlResourceDisposer />

        {/* Photorealistic PBR Studio Environment (Offline Procedural Softboxes) */}
        <Environment frames={1} resolution={256}>
          {/* Main overhead studio key softbox */}
          <Lightformer form="rect" intensity={3.5} color="#ffffff" position={[0, 60, 10]} scale={[70, 45]} target={[0, 0, 0]} />
          {/* Cool specular rim light */}
          <Lightformer form="rect" intensity={2.2} color="#bae6fd" position={[60, 45, 40]} scale={[50, 30]} target={[0, 0, 0]} />
          {/* Warm specular fill softbox */}
          <Lightformer form="rect" intensity={1.8} color="#fef08a" position={[-60, 40, -35]} scale={[50, 30]} target={[0, 0, 0]} />
          {/* High-contrast metallic ring glint */}
          <Lightformer form="ring" intensity={2.5} color="#ffffff" position={[0, 35, -55]} scale={30} target={[0, 0, 0]} />
        </Environment>

        {/* Ambient & Studio Directional Lights */}
        <ambientLight intensity={1.1} />
        <directionalLight
          position={[60, 150, 80]}
          intensity={2.2}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <directionalLight position={[-80, 80, -60]} intensity={0.85} color="#94A3B8" />
        <directionalLight position={[0, -50, 0]} intensity={0.2} color="#334155" />

        {/* Rhino Green Self-Healing Cutting Mat (#008055 matching 81iPGi0jqDL.jpg) */}
        <group position={[0, -0.05, 0]}>
          <mesh
            receiveShadow
            position={[0, -0.02, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent(null);
              onSelectWire(null);
              setActiveWireStart(null);
              setEditingWireEndpoint(null);
            }}
          >
            <boxGeometry args={[440, 0.04, 280]} />
            <meshStandardMaterial
              color="#008055"
              map={rhinoGreenCuttingMatTexture || undefined}
              roughness={0.72}
              metalness={0.04}
            />
          </mesh>
          <mesh receiveShadow position={[0, -0.04, 0]}>
            <boxGeometry args={[444, 0.04, 284]} />
            <meshStandardMaterial color="#005035" roughness={0.88} />
          </mesh>
          {/* Brass Grounding Snap Stud in Corner */}
          <mesh position={[205, 0.01, -125]}>
            <cylinderGeometry args={[4, 4, 0.02, 24]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[205, 0.03, -125]}>
            <cylinderGeometry args={[2, 2, 0.02, 16]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Workbench Grid Plane (Coordinated with Rhino Green #008055 Cutting Mat) */}
        <Grid
          infiniteGrid
          position={[0, -0.04, 0]}
          cellSize={10}
          sectionSize={50}
          fadeDistance={400}
          cellColor="#006644"
          sectionColor="#008055"
        />

        {/* Orbit Camera Controls with Smooth Damped Camera Freedom & Stable Panning */}
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.55}
          panSpeed={0.75}
          zoomSpeed={0.85}
          enablePan={true}
          screenSpacePanning={true}
          enableZoom={true}
          enableRotate={!isPanMode}
          touches={{
            ONE: isPanMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_PAN,
          }}
          mouseButtons={
            isPanMode
              ? {
                  LEFT: THREE.MOUSE.PAN,
                  MIDDLE: THREE.MOUSE.DOLLY,
                  RIGHT: THREE.MOUSE.ROTATE,
                }
              : {
                  LEFT: THREE.MOUSE.ROTATE,
                  MIDDLE: THREE.MOUSE.DOLLY,
                  RIGHT: THREE.MOUSE.PAN,
                }
          }
          maxPolarAngle={Math.PI / 2 - 0.04}
          minDistance={15}
          maxDistance={350}
        />

        {/* Stable Frame Drag Controller */}
        <DragFrameController
          draggingCompId={draggingCompId}
          components3d={components3d}
          occupiedHoleIds={occupiedHoleIds}
          hasBreadboard={hasBreadboard}
          breadboardCount={breadboardCount}
          touchPointerNdcRef={touchPointerNdcRef}
          latestDraggedCompRef={latestDraggedCompRef}
          onUpdateComponent3D={onUpdateComponent3D}
        />

        {/* 830-Point Solderless Breadboards */}
        {hasBreadboard &&
          Array.from({ length: breadboardCount }).map((_, b) => (
            <Breadboard3D
              key={b}
              position={[0, 0, -b * 60.0]}
              hoveredHole={hoveredHole}
              onHoverHole={setHoveredHole}
              onHoleClick={(hole, wPos) => {
                const holeId = b === 0 ? hole.id : `bb${b + 1}_` + hole.id.replace(/^bb_/, '');
                handlePinClick('breadboard', holeId, wPos);
              }}
            />
          ))}

        {/* 3D Components */}
        {components3d.map((comp) => {
          const isSelected = selectedCompId === comp.id;
          const isDraggingThis = draggingCompId === comp.id;
          // Pick-and-Place dynamic elevation clearance: lifts 3.5mm while dragging, seats flush on release with strict anti-sink safety floor
          const rotYRad = THREE.MathUtils.degToRad(comp.rotY || 0);
          const safeGroundY = computeComponentGroundElevation(comp.type, comp.x3d, comp.z3d, hasBreadboard, rotYRad, breadboardCount, comp);
          const effectiveY =
            comp.templateId || !comp.parameters?.manualElevation
              ? safeGroundY
              : Math.max(comp.y3d ?? safeGroundY, safeGroundY);
          const pos: [number, number, number] = [comp.x3d, isDraggingThis ? effectiveY + 3.5 : effectiveY, comp.z3d];
          const rot: [number, number, number] = [
            THREE.MathUtils.degToRad(comp.rotX || 0),
            rotYRad,
            THREE.MathUtils.degToRad(comp.rotZ || 0),
          ];
          const myFp = getComponentFootprint(comp.type);
          const simState = simulationStates[comp.id];

          const handleCompPointerDown = (e: ThreeEvent<PointerEvent>) => {
            if (e.button === 2) {
              e.stopPropagation();
              e.nativeEvent.preventDefault();
              lastRightClickTsRef.current = Date.now();
              onSelectComponent(comp.id);
              onSelectWire(null);
              setContextMenu3D({
                type: 'component',
                x: e.nativeEvent.clientX,
                y: e.nativeEvent.clientY,
                compId: comp.id,
              });
              return;
            }
            if (e.button !== 0 || isPanMode) return;
            e.stopPropagation();
            setContextMenu3D(null);
            onSelectComponent(comp.id);
            onSelectWire(null);
            const cx = e.nativeEvent.clientX;
            const cy = e.nativeEvent.clientY;
            pointerDownPosRef.current = {
              clientX: cx,
              clientY: cy,
              compId: comp.id,
            };
            if (e.nativeEvent.pointerType === 'touch') {
              const el = containerRef.current;
              if (el) {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  touchPointerNdcRef.current = {
                    x: ((cx - rect.left) / rect.width) * 2 - 1,
                    y: -((cy - rect.top) / rect.height) * 2 + 1,
                    active: true,
                  };
                }
              }
              if (toolMode3D !== 'wire' && controlsRef.current) {
                controlsRef.current.enabled = false;
              }
              if (longPressTimer3DRef.current) clearTimeout(longPressTimer3DRef.current);
              longPressTimer3DRef.current = setTimeout(() => {
                pointerDownPosRef.current = null;
                setDraggingCompId(null);
                if (controlsRef.current) controlsRef.current.enabled = true;
                setContextMenu3D({
                  type: 'component',
                  x: cx,
                  y: cy,
                  compId: comp.id,
                });
              }, 480);
            }
          };

          // Categories 01-17 Taxonomy Components -> SharedComponent3D (100% Package, SMD/THT, Pin & Marking Parity)
          if (comp.templateId) {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <SharedComponent3D
                  componentId={comp.id}
                  type={String(comp.parameters?.originalType || comp.type)}
                  footprint={comp.footprint}
                  position={pos}
                  rotation={rot}
                  value={comp.value}
                  label={comp.label}
                  isSelected={isSelected}
                  isSimulating={isSimulating}
                  simState={gateDisplaySimState(comp, simState)}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  renderContext="studio"
                  parameters={{
                    ...(comp.parameters || {}),
                    templateId: comp.templateId,
                    ...(comp.footprint ? { footprint: comp.footprint } : {}),
                  }}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'ARDUINO_MEGA') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <ArduinoMega3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  isDcJackPlugged={comp.parameters?.dcJackPlugged === true}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || comp.parameters?.dcJackPlugged === true || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'ARDUINO_UNO') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <ArduinoUno3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  isDcJackPlugged={comp.parameters?.dcJackPlugged === true}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || comp.parameters?.dcJackPlugged === true || Boolean(isSimulating && simState?.on))}
                  isExternallyPowered={Boolean(isSimulating && simState?.on)}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          const effRenderType = String(comp.parameters?.originalType || comp.type || '');
          const effRenderTypeU = effRenderType.toUpperCase();
          const isSmdRender = isSmdComponent(effRenderType, comp.footprint, comp.parameters);

          if (comp.type === 'LED' && !isSmdRender && !effRenderTypeU.includes('LASER') && !effRenderTypeU.includes('IR_')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            const isPowered = Boolean(isSimulating && (simState?.on || (simState?.current && Math.abs(simState.current) > 0.001)));
            const brightness = isSimulating && isPowered ? (simState?.brightness ?? 1.0) : 0;
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Led3D
                  position={pos}
                  rotation={rot}
                  color={String(comp.parameters?.color || comp.value || '#EF4444')}
                  isPowered={isPowered}
                  brightness={brightness}
                  isBurned={isBurned}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (
            comp.type === 'RESISTOR' &&
            !isSmdRender &&
            !effRenderTypeU.includes('CEMENT') &&
            !(comp.footprint || '').toUpperCase().includes('HS') &&
            !(comp.footprint || '').toUpperCase().includes('DISC') &&
            !(comp.footprint || '').toUpperCase().includes('RV_')
          ) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Resistor3D
                  position={pos}
                  rotation={rot}
                  value={comp.value || '1kΩ'}
                  isBurned={isBurned}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          const isGenuineLegacy9V =
            !comp.templateId &&
            isGenuine9VBatteryModel({
              type: effRenderTypeU,
              templateId: comp.templateId,
              value: comp.value,
              label: comp.label,
              model3d: comp.parameters?.model3d,
            });
          if (isGenuineLegacy9V) {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Battery9V3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'PUSHBUTTON') {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Pushbutton3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'POTENTIOMETER') {
            return (
              <group
                key={comp.id}
                position={pos}
                rotation={rot}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {/* Blue housing */}
                <mesh position={[0, 4.5, 0]}>
                  <boxGeometry args={[9.5, 9.5, 9.5]} />
                  <meshStandardMaterial color={isSelected ? '#38BDF8' : '#1E40AF'} roughness={0.4} />
                </mesh>
                {/* Brass shaft */}
                <mesh position={[0, 11.0, 0]}>
                  <cylinderGeometry args={[2.5, 2.5, 5.0, 16]} />
                  <meshStandardMaterial color="#EAB308" metalness={0.9} roughness={0.2} />
                </mesh>
                {/* Blue knob cap */}
                <mesh position={[0, 14.0, 0]}>
                  <cylinderGeometry args={[5.0, 5.0, 3.5, 24]} />
                  <meshStandardMaterial color="#2563EB" roughness={0.4} />
                </mesh>
                {/* Pins 1, wiper (2), 3 */}
                {[-2.54, 0, 2.54].map((px, i) => {
                  const pinId = i === 0 ? '1' : i === 1 ? '2' : '3';
                  const isHovered = hoveredPinInfo?.compId === comp.id && hoveredPinInfo?.pinName === pinId;
                  const zPos = i === 1 ? 2.54 : 0;
                  return (
                    <group key={i} position={[px, 0, zPos]}>
                      {/* Metallic Pin Lead extending down into breadboard */}
                      <mesh position={[0, -1.0, 0]}>
                        <cylinderGeometry args={[0.35, 0.35, 6.0, 8]} />
                        <meshStandardMaterial color="#CBD5E1" metalness={0.9} />
                      </mesh>
                      {/* Terminal Sphere with Generous Hitbox & Hover Ring */}
                      <mesh>
                        <sphereGeometry args={[isHovered ? 0.9 : 0.6, 12, 12]} />
                        <meshBasicMaterial color={isHovered ? '#38BDF8' : '#CBD5E1'} />
                      </mesh>
                      {isHovered && (
                        <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                          <ringGeometry args={[0.5, 1.3, 24]} />
                          <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
                        </mesh>
                      )}
                      <mesh
                        renderOrder={100}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const pPos = getPinWorld3D(comp.id, pinId);
                          handlePinClick(comp.id, pinId, pPos);
                        }}
                        onPointerOver={(e) => {
                          e.stopPropagation();
                          setHoveredPinInfo({ compId: comp.id, pinName: pinId });
                        }}
                        onPointerOut={() => setHoveredPinInfo(null)}
                      >
                        <sphereGeometry args={[1.8, 12, 12]} />
                        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                      </mesh>
                    </group>
                  );
                })}
              </group>
            );
          }

          if (comp.type === 'CAPACITOR_ELECTROLYTIC' && !isSmdRender && !effRenderTypeU.startsWith('SUPERCAPACITOR')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <CapacitorElectrolytic3D
                  position={pos}
                  rotation={rot}
                  value={comp.value || '10µF'}
                  isBurned={isBurned}
                  isSelected={isSelected}
                  renderContext="studio"
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) =>
                    handlePinClick(comp.id, pinName, getPinWorld3D(comp.id, pinName) || wPos)
                  }
                />
              </group>
            );
          }

          if (comp.type === 'CAPACITOR' && !isSmdRender && !effRenderTypeU.includes('FILM') && !effRenderTypeU.includes('MOTOR')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <CapacitorCeramic3D
                  position={pos}
                  rotation={rot}
                  value={comp.value || '100nF'}
                  footprint={comp.footprint || ''}
                  isBurned={isBurned}
                  isSelected={isSelected}
                  renderContext="studio"
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) =>
                    handlePinClick(comp.id, pinName, getPinWorld3D(comp.id, pinName) || wPos)
                  }
                />
              </group>
            );
          }

          // (All DIP_IC / TIMER_555 / 74HC / OPAMP / MCU DIP & SMD variants route cleanly to SharedComponent3D below)

          if (
            comp.type === 'INDUCTOR' &&
            resolve3DModelType(comp.type, comp.footprint, {
              ...(comp.parameters || {}),
              ...(comp.templateId ? { templateId: comp.templateId } : {}),
            }) === 'INDUCTOR'
          ) {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Inductor3D
                  position={pos}
                  rotation={rot}
                  value={comp.value || '10mH'}
                  type={comp.type}
                  footprint={comp.footprint}
                  templateId={comp.templateId}
                  parameters={comp.parameters}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'BJT_NPN' || comp.type === 'BJT_PNP' || comp.type === 'TRANSISTOR_NPN' || comp.type === 'TRANSISTOR_PNP') {
            const isNpn = comp.type.includes('NPN');
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <TransistorTO92_3D
                  position={pos}
                  rotation={rot}
                  partName={String(comp.parameters?.transistor || comp.value || (isNpn ? '2N2222' : '2N2907'))}
                  isNpn={isNpn}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'MOSFET_N' || comp.type === 'MOSFET_P' || comp.type === 'REGULATOR_7805' || comp.type === 'REGULATOR_LM317' || comp.type.includes('IGBT') || effRenderTypeU.includes('IGBT')) {
            const isRegulator = comp.type.startsWith('REGULATOR');
            const isIgbtLegacy = comp.type.includes('IGBT') || effRenderTypeU.includes('IGBT');
            const rawCompPins = (comp as { pins?: { id: string; name?: string }[] }).pins;
            const pinLabels: string[] = isRegulator
              ? ['IN', 'GND', 'OUT']
              : isIgbtLegacy
              ? rawCompPins && rawCompPins.length === 4
                ? rawCompPins.map((p) => (p.name || p.id).split(' ')[0].toUpperCase().slice(0, 3))
                : ['G', 'C', 'E']
              : ['G', 'D', 'S'];
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <TransistorTO220_3D
                  position={pos}
                  rotation={rot}
                  partName={String(comp.parameters?.part || comp.value || (isRegulator ? 'LM7805' : isIgbtLegacy ? 'FGA25N120ANTD' : comp.type.includes('N') ? 'IRF540N' : 'IRF9540N'))}
                  pinLabels={pinLabels}
                  deviceCategory={isRegulator ? 'regulator' : isIgbtLegacy ? 'igbt' : 'mosfet'}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'HC_SR04' || comp.type === 'SENSOR_ULTRASONIC') {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <HcSr04_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'ARDUINO_NANO') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <ArduinoNano3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'ESP32_DEVKIT') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <Esp32DevKit3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'RASPBERRY_PI_PICO' || comp.type === 'RASPBERRY_PI_PICO2') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <RaspberryPiPico3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'ESP8266_NODEMCU' || comp.type.includes('NODEMCU')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <NodeMcuEsp8266_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'STM32F103' || comp.type === 'STM32_BLUEPILL' || comp.type.includes('BLUEPILL')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <Stm32BluePill_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'RASPBERRY_PI_4' || comp.type.includes('RPI4')) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 6, 0]} heightOffset={2} />}
                <RaspberryPi4_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isUsbPlugged={comp.parameters?.usbPlugged !== false}
                  onToggleUsb={() => toggleUsb(comp.id)}
                  isPowered={!isBurned && (comp.parameters?.usbPlugged !== false || Boolean(isSimulating && simState?.on))}
                  isSimulating={isSimulating}
                  gpioStates={gpioStates}
                  txActive={txActive}
                  rxActive={rxActive}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'SERVO_SG90' || comp.type === 'ACTUATOR_SERVO_SG90' || comp.type === 'SERVO') {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <ServoSG903D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  angle={
                    isSimulating && (simState as { servoAngle?: number } | undefined)?.servoAngle !== undefined
                      ? Number((simState as { servoAngle?: number }).servoAngle)
                      : Number(comp.parameters?.currentAngle ?? comp.parameters?.angleDeg ?? 90)
                  }
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (
            (effRenderTypeU === 'LCD_1602' || effRenderTypeU === 'DISPLAY_LCD1602') &&
            !String(comp.footprint || '').toUpperCase().includes('OLED') &&
            String(comp.parameters?.model3d || '').toLowerCase() !== 'display_oled' &&
            (comp.pins?.length ?? 0) !== 4
          ) {
            const gatedLcdSim = gateDisplaySimState(comp, simState);
            const isBurned = Boolean(gatedLcdSim?.status === 'BURNED' || gatedLcdSim?.burned);
            const isLcdPowered = Boolean(
              isSimulating &&
                !isBurned &&
                (gatedLcdSim?.on ||
                  (gatedLcdSim?.current !== undefined && Math.abs(gatedLcdSim.current) > 0.0005) ||
                  (gatedLcdSim?.voltage !== undefined && Math.abs(gatedLcdSim.voltage) > 2.0))
            );
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <Lcd1602_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isPowered={isLcdPowered}
                  displayText={
                    isSimulating &&
                    isLcdPowered &&
                    (gatedLcdSim as { lcdLines?: [string, string] } | undefined)?.lcdLines &&
                    ((gatedLcdSim as { lcdLines?: [string, string] }).lcdLines![0] ||
                      (gatedLcdSim as { lcdLines?: [string, string] }).lcdLines![1])
                      ? `${(gatedLcdSim as { lcdLines: [string, string] }).lcdLines[0]}\n${(gatedLcdSim as { lcdLines: [string, string] }).lcdLines[1]}`
                      : isLcdPowered
                      ? String(comp.parameters?.text || 'EI HOUSE LAB 16x2\nSYSTEM READY OK')
                      : ''
                  }
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          // Bluetooth Breakout Module 3D
          if (
            comp.type === 'MODULE_BLUETOOTH_HC05' ||
            comp.type === 'BLUETOOTH' ||
            comp.type === 'HC05' ||
            comp.type === 'HC06' ||
            comp.type === 'RF_BLUETOOTH' ||
            comp.type.includes('BLUETOOTH') ||
            comp.parameters?.model3d === 'module_bluetooth_hc05'
          ) {
            const isPowered = isSimulating
              ? Boolean(simState?.on || (simState?.voltage && Math.abs(simState.voltage) > 2.0) || (simState?.current && Math.abs(simState.current) > 0.0005))
              : false;
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <BluetoothHC05_3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isPowered={isPowered}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'LED_RGB' || comp.type === 'ACTUATOR_RGB_LED' || comp.type === 'RGB_LED' || comp.parameters?.model3d === 'led_rgb_5mm') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            
            // 1. Compute independent 3-channel levels (rLevel, gLevel, bLevel in 0..1)
            let rLevel = 0;
            let gLevel = 0;
            let bLevel = 0;

            // Direct simulation telemetry from MNA / SPICE engine
            if (simState && typeof simState === 'object') {
              const sAny = simState as Record<string, unknown>;
              if (sAny.onRed) rLevel = Math.max(rLevel, typeof sAny.redBrightness === 'number' ? sAny.redBrightness : 1.0);
              if (sAny.onGreen) gLevel = Math.max(gLevel, typeof sAny.greenBrightness === 'number' ? sAny.greenBrightness : 1.0);
              if (sAny.onBlue) bLevel = Math.max(bLevel, typeof sAny.blueBrightness === 'number' ? sAny.blueBrightness : 1.0);
              if (typeof sAny.rLevel === 'number') rLevel = Math.max(rLevel, sAny.rLevel);
              if (typeof sAny.gLevel === 'number') gLevel = Math.max(gLevel, sAny.gLevel);
              if (typeof sAny.bLevel === 'number') bLevel = Math.max(bLevel, sAny.bLevel);
              if (typeof sAny.redBrightness === 'number' && sAny.redBrightness > 0) rLevel = Math.max(rLevel, sAny.redBrightness);
              if (typeof sAny.greenBrightness === 'number' && sAny.greenBrightness > 0) gLevel = Math.max(gLevel, sAny.greenBrightness);
              if (typeof sAny.blueBrightness === 'number' && sAny.blueBrightness > 0) bLevel = Math.max(bLevel, sAny.blueBrightness);
              if (sAny.channels && typeof sAny.channels === 'object') {
                const ch = sAny.channels as Record<string, number>;
                if (typeof ch.r === 'number') rLevel = Math.max(rLevel, ch.r);
                if (typeof ch.g === 'number') gLevel = Math.max(gLevel, ch.g);
                if (typeof ch.b === 'number') bLevel = Math.max(bLevel, ch.b);
              }
            }

            const isComPin = (p: string) => {
              const pl = (p || '').trim().toLowerCase();
              return pl === 'cc' || pl === 'com' || pl === 'cathode' || pl === 'anode' || pl === 'gnd' || pl === '-' || pl === '2' || pl === 'c';
            };

            const hasComCircuitWire = Boolean(
              circuitWires?.some(
                (cw) =>
                  (cw.fromCompId === comp.id && isComPin(cw.fromPinId)) ||
                  (cw.toCompId === comp.id && isComPin(cw.toPinId))
              )
            );

            const hasCom3dWire = Boolean(
              wires3d.some(
                (w) =>
                  (w.fromPin.compId === comp.id && isComPin(w.fromPin.pinId)) ||
                  (w.toPin.compId === comp.id && isComPin(w.toPin.pinId))
              )
            );

            // Breadboard/return tie check: true if COM has a wire OR if solver solved a closed loop (on with active channel or current >= 0.5mA)
            const isComConnected =
              hasComCircuitWire ||
              hasCom3dWire ||
              Boolean(
                simState?.on &&
                  (simState?.onRed ||
                    simState?.onGreen ||
                    simState?.onBlue ||
                    ((simState as Record<string, unknown>).current as number) >= 0.0005)
              );

            // Circuit Schematic Wires conduction tracing (ONLY if COM has a closed return path)
            if (isSimulating && isComConnected) {
              circuitWires?.forEach((cw) => {
                let pin = '';
                if (cw.fromCompId === comp.id) {
                  pin = cw.fromPinId || '';
                } else if (cw.toCompId === comp.id) {
                  pin = cw.toPinId || '';
                }
                if (!pin) return;

                const pLower = pin.toLowerCase();
                const currentA = wireCurrents?.[cw.id] ?? cw.current ?? 0;
                // Forward conduction current must be >= 0.5mA
                if (Math.abs(currentA) >= 0.0005) {
                  const channelLevel = Math.min(1.0, Math.max(0, (Math.abs(currentA) - 0.0005) / 0.0145));
                  if (pLower === 'r' || pLower === '1' || pLower === 'red') rLevel = Math.max(rLevel, channelLevel);
                  else if (pLower === 'g' || pLower === '3' || pLower === 'green') gLevel = Math.max(gLevel, channelLevel);
                  else if (pLower === 'b' || pLower === '4' || pLower === 'blue') bLevel = Math.max(bLevel, channelLevel);
                }
              });

              // 3D Wire connection conduction tracing (ONLY if COM has a return connection)
              wires3d.forEach((w) => {
                let pin = '';
                if (w.fromPin.compId === comp.id) {
                  pin = w.fromPin.pinId;
                } else if (w.toPin.compId === comp.id) {
                  pin = w.toPin.pinId;
                }
                if (!pin) return;

                const pLower = pin.toLowerCase();
                const currentA = wireCurrents?.[w.id] ?? w.current ?? 0;
                if (Math.abs(currentA) >= 0.0005) {
                  const chLvl = Math.min(1.0, Math.max(0, (Math.abs(currentA) - 0.0005) / 0.0145));
                  if (pLower === 'r' || pLower === '1' || pLower === 'red') rLevel = Math.max(rLevel, chLvl);
                  else if (pLower === 'g' || pLower === '3' || pLower === 'green') gLevel = Math.max(gLevel, chLvl);
                  else if (pLower === 'b' || pLower === '4' || pLower === 'blue') bLevel = Math.max(bLevel, chLvl);
                }
              });
            }

            // Inspector explicit parameters override (ONLY if COM is connected)
            if (isSimulating && isComConnected) {
              if (comp.parameters?.r !== undefined) rLevel = Number(comp.parameters.r);
              if (comp.parameters?.g !== undefined) gLevel = Number(comp.parameters.g);
              if (comp.parameters?.b !== undefined) bLevel = Number(comp.parameters.b);
            }

            // STRICT OPEN-CIRCUIT ENFORCEMENT: If COM is NOT connected, clamp all channels strictly to 0
            if (isSimulating && !isComConnected) {
              rLevel = 0;
              gLevel = 0;
              bLevel = 0;
            }

            // Fallback for static hex color ONLY when NOT simulating
            if (!isSimulating && rLevel === 0 && gLevel === 0 && bLevel === 0 && comp.parameters?.color) {
              const c = new THREE.Color(String(comp.parameters.color));
              rLevel = c.r;
              gLevel = c.g;
              bLevel = c.b;
            }

            const isPowered = !isBurned && isSimulating && isComConnected && (rLevel > 0.01 || gLevel > 0.01 || bLevel > 0.01);

            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 4, 0]} heightOffset={1} />}
                <RgbLed3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isPowered={isPowered}
                  rLevel={rLevel}
                  gLevel={gLevel}
                  bLevel={bLevel}
                  color={String(comp.parameters?.color || '#EC4899')}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'BUZZER_ACTIVE' || comp.type === 'ACTUATOR_BUZZER_ACTIVE' || comp.type === 'BUZZER' || comp.parameters?.model3d === 'buzzer_active_piezo') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            let isSounding = isSimulating && !isBurned && Boolean(
              simState?.on ||
              (simState?.current && Math.abs(simState.current) > 0.0005) ||
              (simState?.voltage && Math.abs(simState.voltage) > 1.8)
            );

            // Conduction tracing from active closed circuit wires and 3D wires (strictly zero when open)
            if (!isSounding && isSimulating && !isBurned) {
              circuitWires?.forEach((cw) => {
                if (cw.fromCompId === comp.id || cw.toCompId === comp.id) {
                  const cur = wireCurrents?.[cw.id] ?? cw.current ?? 0;
                  if (Math.abs(cur) > 0.0005) isSounding = true;
                }
              });
              wires3d.forEach((w) => {
                if (w.fromPin.compId === comp.id || w.toPin.compId === comp.id) {
                  const cur = wireCurrents?.[w.id] ?? w.current ?? 0;
                  if (Math.abs(cur) > 0.0005) isSounding = true;
                }
              });
            }

            const frequency = Number(
              (simState as { toneHz?: number } | undefined)?.toneHz ||
                comp.parameters?.frequencyHz ||
                comp.parameters?.frequency ||
                2300
            );
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 4, 0]} heightOffset={1} />}
                <Buzzer3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isSounding={isSounding}
                  frequency={frequency}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (
            (comp.type === 'DIODE' || comp.type === 'DIODE_1N4007') &&
            !isSmdRender &&
            effRenderTypeU !== 'BRIDGE_RECTIFIER'
          ) {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 4, 0]} heightOffset={1} />}
                <Diode3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'SENSOR_LDR') {
            const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                {isBurned && <BurnSmokeFX position={[0, 4, 0]} heightOffset={1} />}
                <Ldr3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          if (comp.type === 'SLIDE_SWITCH' && !isSmdRender && !(comp.footprint || '').toUpperCase().includes('DIP')) {
            return (
              <group
                key={comp.id}
                onPointerDown={handleCompPointerDown}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectComponent(comp.id);
                  onSelectWire(null);
                }}
              >
                <SlideSwitch3D
                  position={pos}
                  rotation={rot}
                  isSelected={isSelected}
                  isOn={comp.parameters?.closed === true}
                  onToggle={() => {
                    const nextClosed = !comp.parameters?.closed;
                    onUpdateComponent3D({
                      ...comp,
                      parameters: { ...comp.parameters, closed: nextClosed },
                    });
                    toast.info(`Switched ${comp.label} ${nextClosed ? 'ON (Closed)' : 'OFF (Open)'}`);
                  }}
                  hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                  onHoverPin={(pinName) =>
                    setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                  }
                  onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
                />
              </group>
            );
          }

          // 100% Physical Representation Package-Aware Hardware Fallback Renderer
          const catalogItem = findCatalogTemplate(effRenderType, comp.templateId);

          return (
            <group
              key={comp.id}
              onPointerDown={handleCompPointerDown}
              onClick={(e) => {
                e.stopPropagation();
                onSelectComponent(comp.id);
                onSelectWire(null);
              }}
            >
              <SharedComponent3D
                componentId={comp.id}
                type={effRenderType}
                footprint={comp.footprint || catalogItem?.footprint}
                position={pos}
                rotation={rot}
                value={comp.value}
                label={comp.label}
                isSelected={isSelected}
                isSimulating={isSimulating}
                simState={gateDisplaySimState(comp, simState)}
                gpioStates={gpioStates}
                txActive={txActive}
                rxActive={rxActive}
                renderContext="studio"
                parameters={{
                  ...(comp.parameters || {}),
                  ...(comp.templateId ? { templateId: comp.templateId } : {}),
                  ...(comp.footprint ? { footprint: comp.footprint } : {}),
                }}
                hoveredPin={hoveredPinInfo?.compId === comp.id ? hoveredPinInfo.pinName : null}
                onHoverPin={(pinName) =>
                  setHoveredPinInfo(pinName ? { compId: comp.id, pinName } : null)
                }
                onPinClick={(pinName, wPos) => handlePinClick(comp.id, pinName, wPos)}
              />
            </group>
          );
        })}

        {/* 3D Jumper Wires with Collision-Free Arch Lane Separation */}
        {(() => {
          const routedWireSpecs: Array<{
            w: (typeof wires3d)[number];
            p1: THREE.Vector3;
            p2: THREE.Vector3;
            archLiftMm: number;
            lateralOffsetMm: number;
            obstacleApexY?: number;
            pts: THREE.Vector3[];
          }> = [];

          // Exact 3D segment-to-segment squared minimum distance
          const seg3DDistSq = (a1: THREE.Vector3, a2: THREE.Vector3, b1: THREE.Vector3, b2: THREE.Vector3): number => {
            const uX = a2.x - a1.x;
            const uY = a2.y - a1.y;
            const uZ = a2.z - a1.z;
            const vX = b2.x - b1.x;
            const vY = b2.y - b1.y;
            const vZ = b2.z - b1.z;
            const wX = a1.x - b1.x;
            const wY = a1.y - b1.y;
            const wZ = a1.z - b1.z;
            const a = uX * uX + uY * uY + uZ * uZ;
            const b = uX * vX + uY * vY + uZ * vZ;
            const c = vX * vX + vY * vY + vZ * vZ;
            const d = uX * wX + uY * wY + uZ * wZ;
            const e = vX * wX + vY * wY + vZ * wZ;
            const D = a * c - b * b;
            let sc = 0;
            let tc = 0;
            if (D < 1e-6) {
              sc = 0;
              tc = b > c ? d / (b || 1e-6) : e / (c || 1e-6);
            } else {
              sc = (b * e - c * d) / D;
              tc = (a * e - b * d) / D;
            }
            sc = Math.max(0, Math.min(1, sc));
            tc = Math.max(0, Math.min(1, tc));
            // Clamp check refinement when constrained
            if (sc === 0 || sc === 1) {
              tc = Math.max(0, Math.min(1, (e + sc * b) / (c || 1e-6)));
            }
            if (tc === 0 || tc === 1) {
              sc = Math.max(0, Math.min(1, (-d + tc * b) / (a || 1e-6)));
            }
            const dx = wX + sc * uX - tc * vX;
            const dy = wY + sc * uY - tc * vY;
            const dz = wZ + sc * uZ - tc * vZ;
            return dx * dx + dy * dy + dz * dz;
          };

          // Minimum 3D centerline squared distance between two wire curves along their interior span (ignores <=2.3mm terminal socket cone)
          const minCurveInteriorDistSq = (ptsA: THREE.Vector3[], ptsB: THREE.Vector3[]): number => {
            let minSq = Infinity;
            const endA0 = ptsA[0];
            const endA1 = ptsA[ptsA.length - 1];
            const endB0 = ptsB[0];
            const endB1 = ptsB[ptsB.length - 1];
            for (let i = 0; i < ptsA.length - 1; i++) {
              const a1 = ptsA[i];
              const a2 = ptsA[i + 1];
              const amx = (a1.x + a2.x) * 0.5;
              const amy = (a1.y + a2.y) * 0.5;
              const amz = (a1.z + a2.z) * 0.5;
              const nearEndA =
                (amx - endA0.x) ** 2 + (amy - endA0.y) ** 2 + (amz - endA0.z) ** 2 < 5.3 ||
                (amx - endA1.x) ** 2 + (amy - endA1.y) ** 2 + (amz - endA1.z) ** 2 < 5.3;
              if (nearEndA) continue;
              for (let j = 0; j < ptsB.length - 1; j++) {
                const b1 = ptsB[j];
                const b2 = ptsB[j + 1];
                const bmx = (b1.x + b2.x) * 0.5;
                const bmy = (b1.y + b2.y) * 0.5;
                const bmz = (b1.z + b2.z) * 0.5;
                const nearEndB =
                  (bmx - endB0.x) ** 2 + (bmy - endB0.y) ** 2 + (bmz - endB0.z) ** 2 < 5.3 ||
                  (bmx - endB1.x) ** 2 + (bmy - endB1.y) ** 2 + (bmz - endB1.z) ** 2 < 5.3;
                if (nearEndB) continue;
                const dSq = seg3DDistSq(a1, a2, b1, b2);
                if (dSq < minSq) minSq = dSq;
              }
            }
            return minSq;
          };

          const isValidWireEndpoint3D = (end: { compId: string; pinId: string }): boolean => {
            if (!end?.compId || !end?.pinId) return false;
            if (end.compId === 'breadboard' || end.compId.startsWith('breadboard')) {
              const norm = end.pinId.replace('rail_bot_', 'rail_bottom_');
              if (norm.startsWith('bb3_') && breadboardCount < 3) return false;
              if (norm.startsWith('bb2_') && breadboardCount < 2) return false;
              const base = norm.startsWith('bb2_') || norm.startsWith('bb3_') ? `bb_${norm.slice(4)}` : norm;
              return HOLE_BY_ID.has(base);
            }
            return components3d.some((c) => c.id === end.compId);
          };

          const claimedVisualHoles = new Set<string>();
          const resolveBreadboardAnchorForPin = (
            end: { compId: string; pinId: string },
            rawPos: THREE.Vector3
          ): THREE.Vector3 => {
            if (!end.compId || end.compId === 'breadboard' || end.compId.startsWith('breadboard')) {
              return rawPos;
            }
            const comp = components3d.find((c) => c.id === end.compId);
            if (!comp || !hasBreadboard || Math.abs(comp.x3d) > 85 || Math.abs(comp.z3d) > 30 * Math.max(1, breadboardCount)) {
              return rawPos;
            }
            const effAnchorType = String((comp.parameters as Record<string, unknown> | undefined)?.originalType || comp.type);
            if (!isBreadboardMountableComponent({ ...comp, type: effAnchorType })) {
              return rawPos;
            }
            const resolvedAssign = getBreadboardPinAssignment(comp, end.pinId, breadboardCount);
            const basePinHole = resolvedAssign
              ? HOLE_BY_ID.get(resolvedAssign.holeId.replace(/^bb[23]_/, 'bb_')) || null
              : null;
            if (!resolvedAssign || !basePinHole) return rawPos;
            const hole = { ...basePinHole, id: resolvedAssign.holeId };
            const fp = getComponentFootprint(effAnchorType);
            const insideBody = Math.abs(rawPos.z - comp.z3d) <= fp.halfD + 2.0 && Math.abs(rawPos.x - comp.x3d) <= fp.halfW + 2.0;
            const isSeatedBreadboardPin = comp.y3d >= 4.0 && Math.abs(rawPos.y - BREADBOARD_TOP_Y) <= 5.5;
            if (!insideBody && !isSeatedBreadboardPin && !resolvedAssign) return rawPos;
            const tgHoles = HOLES_BY_TIE_GROUP.get(hole.tieGroup) || [];
            const isFrontHeaderNegZ =
              effAnchorType.toUpperCase().includes('OLED') ||
              effAnchorType.toUpperCase().includes('SSD1306') ||
              effAnchorType.toUpperCase().includes('MPU6050') ||
              effAnchorType.toUpperCase().includes('GY521') ||
              effAnchorType.toUpperCase().includes('TFT');
            const isTopMirroredFront = isFrontHeaderNegZ && Math.cos(((comp.rotY || 0) * Math.PI) / 180) < -0.5;
            const ordered =
              hole.section === 'terminal_bottom'
                ? (isTopMirroredFront ? tgHoles : [...tgHoles].reverse())
                : isFrontHeaderNegZ && !isTopMirroredFront
                ? [...tgHoles].reverse()
                : tgHoles;
            for (const cand of ordered) {
              const candFullId = hole.id.startsWith('bb3_') ? `bb3_${cand.id.slice(3)}` : hole.id.startsWith('bb2_') ? `bb2_${cand.id.slice(3)}` : cand.id;
              const occ = occupiedHoleMap.get(candFullId);
              if (!occ && !claimedVisualHoles.has(candFullId)) {
                const candHole = HOLE_BY_ID.get(cand.id);
                if (candHole) {
                  claimedVisualHoles.add(candFullId);
                  const offZ = hole.id.startsWith('bb3_') ? -120.0 : hole.id.startsWith('bb2_') ? -60.0 : 0.0;
                  return new THREE.Vector3(candHole.x, BREADBOARD_TOP_Y, candHole.z + offZ);
                }
              }
            }
            // Fallback: never let a breadboard-seated wire endpoint float on top of an IC/module body
            for (const cand of ordered) {
              const candFullId = hole.id.startsWith('bb3_') ? `bb3_${cand.id.slice(3)}` : hole.id.startsWith('bb2_') ? `bb2_${cand.id.slice(3)}` : cand.id;
              const occ = occupiedHoleMap.get(candFullId);
              if (!occ?.startsWith('wire:')) {
                const candHole = HOLE_BY_ID.get(cand.id);
                if (candHole) {
                  claimedVisualHoles.add(candFullId);
                  const offZ = hole.id.startsWith('bb3_') ? -120.0 : hole.id.startsWith('bb2_') ? -60.0 : 0.0;
                  return new THREE.Vector3(candHole.x, BREADBOARD_TOP_Y, candHole.z + offZ);
                }
              }
            }
            return new THREE.Vector3(hole.x, BREADBOARD_TOP_Y, hole.z);
          };

          for (const w of wires3d) {
            if (!isValidWireEndpoint3D(w.fromPin) || !isValidWireEndpoint3D(w.toPin)) continue;
            const p1Raw = getPinWorld3D(w.fromPin.compId, w.fromPin.pinId);
            const p2Raw = getPinWorld3D(w.toPin.compId, w.toPin.pinId);
            const p1 = resolveBreadboardAnchorForPin(w.fromPin, p1Raw);
            const p2 = resolveBreadboardAnchorForPin(w.toPin, p2Raw);
            const wireLineA = new THREE.Vector2(p1.x, p1.z);
            const wireLineB = new THREE.Vector2(p2.x, p2.z);
            const wireLineLenSq = wireLineA.distanceToSquared(wireLineB);

            const wireY1 = p1.y + 6.0;
            const wireY2 = p2.y + 6.0;
            const dist3D = p1.distanceTo(p2);
            const baseMidY = (wireY1 + wireY2) * 0.5 + Math.max(1.4, Math.min(4.8, dist3D * 0.06));

            // Precompute oriented 3D bounding boxes along wire for exact sample-point clearance checks
            const compBoxes = components3d.map((c) => {
              const isEndpointComp = c.id === w.fromPin.compId || c.id === w.toPin.compId;
              const origT = String((c.parameters as Record<string, unknown> | undefined)?.originalType || c.type).toUpperCase();
              const isLoraBody = origT.includes('LORA') || c.type.toUpperCase().includes('LORA') || String(c.value || '').toUpperCase().includes('LORA');
              const fp = getComponentFootprint(isLoraBody ? 'MODULE_LORA_SX1278' : origT || c.type);
              const dynPins = getDynamicTaxonomyPins3D(origT || c.type, resolveComp3DMeta(origT || c.type, c));
              const pinMaxX = dynPins && dynPins.length > 0 ? Math.max(...dynPins.map((p) => Math.abs(p.x))) + 1.8 : 0;
              const pinMaxZ = dynPins && dynPins.length > 0 ? Math.max(...dynPins.map((p) => Math.abs(p.z))) + 1.4 : 0;
              const elevSpec = getComponentElevationSpec(c.type, c);
              const pkgHeight = elevSpec.packageHeight || 8.0;
              const isTallTower = pkgHeight >= 25.0; // e.g. 9V battery block (48mm), HC-SR04 / vertical towers
              const baseHalfW = Math.max(fp.halfW, pinMaxX, isLoraBody ? 12.5 : 0);
              const baseHalfD = Math.max(fp.halfD, pinMaxZ);
              const marginPad = isTallTower ? 1.1 : isEndpointComp ? -0.8 : 1.2;
              return {
                cx: c.x3d,
                cz: c.z3d,
                rotRad: ((c.rotY || 0) * Math.PI) / 180,
                halfW: Math.max(2.0, baseHalfW + marginPad),
                halfD: Math.max(2.0, baseHalfD + marginPad),
                compTop: c.y3d + pkgHeight,
                isEndpointComp,
                isTallTower,
                fromComp: c.id === w.fromPin.compId,
                toComp: c.id === w.toPin.compId,
              };
            });

            const pointHitsBody3D = (pt: THREE.Vector3, frac: number, box: (typeof compBoxes)[number]): boolean => {
              if (pt.y >= box.compTop + (box.isTallTower ? 0.5 : 2.0)) return false;
              const cos = Math.cos(box.rotRad);
              const sin = Math.sin(box.rotRad);
              const dx = pt.x - box.cx;
              const dz = pt.z - box.cz;
              const lx = dx * cos - dz * sin;
              const lz = dx * sin + dz * cos;
              if (Math.abs(lx) >= box.halfW || Math.abs(lz) >= box.halfD) return false;
              if (box.isEndpointComp) {
                if (box.isTallTower) {
                  // Only exempt the top terminal exit cone (<= 2.2mm around the snap pin itself at the top cap)
                  const nearStart = box.fromComp && Math.hypot(pt.x - p1.x, pt.z - p1.z) < 2.2 && pt.y >= box.compTop - 1.5;
                  const nearEnd = box.toComp && Math.hypot(pt.x - p2.x, pt.z - p2.z) < 2.2 && pt.y >= box.compTop - 1.5;
                  if (nearStart || nearEnd) return false;
                  return true;
                }
                const localNorm = Math.max(Math.abs(lx) / box.halfW, Math.abs(lz) / box.halfD);
                if (frac <= 0.14 || frac >= 0.86 || localNorm >= 0.74) return false;
              }
              return true;
            };

            const isCurveClearOfBodies = (pts: THREE.Vector3[]): boolean => {
              for (let idx = 1; idx < pts.length - 1; idx++) {
                const frac = idx / (pts.length - 1);
                for (const box of compBoxes) {
                  if (pointHitsBody3D(pts[idx], frac, box)) return false;
                }
              }
              return true;
            };

            const isCurveClearOfWires = (pts: THREE.Vector3[]): boolean => {
              for (const prev of routedWireSpecs) {
                if (minCurveInteriorDistSq(pts, prev.pts) < 4.41) return false; // 2.1mm >= 0.9mm tube + 1.2mm air gap (keeps 2.54mm neighbors untouched)
              }
              return true;
            };

            // 1. Conditional OBB body clearance: only lift if natural low-profile curve would enter a component body
            let bodyClearApexY: number | undefined = undefined;
            let selfBodyMidSign = 0;
            let hasTallBodyHit = false;
            if (wireLineLenSq > 6.0) {
              const basePts = buildWire3DCurvePoints(p1, p2, undefined, 0, 0, 12);
              let maxHitObsTop = 0;
              let obsFrac = 0.5;
              for (let idx = 1; idx < basePts.length - 1; idx++) {
                const frac = idx / (basePts.length - 1);
                for (const box of compBoxes) {
                  if (pointHitsBody3D(basePts[idx], frac, box)) {
                    if (box.isTallTower) hasTallBodyHit = true;
                    if (box.compTop > maxHitObsTop) {
                      maxHitObsTop = box.compTop;
                      obsFrac = frac;
                      const sideCross = (p2.x - p1.x) * (box.cz - p1.z) - (p2.z - p1.z) * (box.cx - p1.x);
                      selfBodyMidSign = sideCross >= 0 ? -1 : 1;
                    }
                  }
                }
              }
              if (maxHitObsTop > 0) {
                const targetObsY = maxHitObsTop + 2.3;
                const endBaseObs = wireY1 + (wireY2 - wireY1) * obsFrac;
                const archWeight = Math.max(0.45, Math.pow(Math.sin(Math.PI * Math.max(0.1, Math.min(0.9, obsFrac))), 0.75));
                const neededPeak = Math.min(maxHitObsTop + 7.5, Math.max(targetObsY, (wireY1 + wireY2) * 0.5 + (targetObsY - endBaseObs) / archWeight));
                if (neededPeak > baseMidY + 0.25) {
                  bodyClearApexY = neededPeak;
                }
              }
            }

            // 2. Try unobstructed low profile -> lateral-first separation (wide side-step around 9V battery) -> minimal conditional vertical hop
            let chosenArchLift = 0;
            let chosenLateral = 0;
            let chosenObsApexY = hasTallBodyHit ? undefined : bodyClearApexY;
            let chosenPts = buildWire3DCurvePoints(p1, p2, chosenObsApexY, 0, 0, 12);

            if (!isCurveClearOfWires(chosenPts) || !isCurveClearOfBodies(chosenPts)) {
              let solved = false;
              const latCandidates = hasTallBodyHit
                ? [
                    selfBodyMidSign * 5.5,
                    selfBodyMidSign * 8.5,
                    selfBodyMidSign * 11.5,
                    selfBodyMidSign * 14.5,
                    -selfBodyMidSign * 8.5,
                    -selfBodyMidSign * 12.5,
                  ]
                : selfBodyMidSign !== 0
                ? [selfBodyMidSign * 2.2, selfBodyMidSign * 3.4, -selfBodyMidSign * 2.4, 0]
                : [0, 1.8, -1.8, 2.8, -2.8, 3.8, -3.8];

              // First pass: keep clean height and route cleanly around side of tall batteries or parallel wires when clear
              for (const lat of latCandidates) {
                if (lat === 0) continue;
                const candPts = buildWire3DCurvePoints(p1, p2, chosenObsApexY, 0, lat, 12);
                if (isCurveClearOfBodies(candPts) && isCurveClearOfWires(candPts)) {
                  chosenLateral = lat;
                  chosenPts = candPts;
                  solved = true;
                  break;
                }
              }

              // Second pass: lift conditionally over top edge + lateral combo ONLY if pure side clearance cannot avoid body/wire collision
              if (!solved) {
                const liftSteps = hasTallBodyHit ? [0, 4.0, 9.0, 14.0, 18.0] : [2.2, 4.2, 6.2, 8.2, 10.5];
                const smallLats = hasTallBodyHit
                  ? [selfBodyMidSign * 9.0, selfBodyMidSign * 13.0, -selfBodyMidSign * 9.0, 0]
                  : selfBodyMidSign !== 0
                  ? [selfBodyMidSign * 2.0, 0]
                  : [0, 1.5, -1.5];
                for (const lift of liftSteps) {
                  for (const lat of smallLats) {
                    const candApex = bodyClearApexY !== undefined
                      ? Math.max(bodyClearApexY, baseMidY + lift)
                      : lift > 0
                      ? baseMidY + lift
                      : undefined;
                    const candLift = bodyClearApexY !== undefined ? 0 : lift;
                    const candPts = buildWire3DCurvePoints(p1, p2, candApex, candLift, lat, 12);
                    if (isCurveClearOfBodies(candPts) && isCurveClearOfWires(candPts)) {
                      chosenObsApexY = candApex;
                      chosenArchLift = candLift;
                      chosenLateral = lat;
                      chosenPts = candPts;
                      solved = true;
                      break;
                    }
                  }
                  if (solved) break;
                }
              }
            }

            routedWireSpecs.push({
              w,
              p1,
              p2,
              archLiftMm: chosenArchLift,
              lateralOffsetMm: chosenLateral,
              obstacleApexY: chosenObsApexY,
              pts: chosenPts,
            });
          }

          return routedWireSpecs.map(({ w, p1, p2, archLiftMm, lateralOffsetMm, obstacleApexY }) => {
            const isSelected = selectedWireId === w.id;
            const isConnectedToHoveredPin = Boolean(
              hoveredPinInfo &&
                ((w.fromPin.compId === hoveredPinInfo.compId && w.fromPin.pinId === hoveredPinInfo.pinName) ||
                  (w.toPin.compId === hoveredPinInfo.compId && w.toPin.pinId === hoveredPinInfo.pinName))
            );
            return (
              <Wire3DTube
                key={w.id}
                id={w.id}
                start={p1}
                end={p2}
                color={w.color}
                isSelected={isSelected}
                isHighlighted={isConnectedToHoveredPin}
                isSimulating={isSimulating}
                current={wireCurrents?.[w.id] ?? w.current}
                obstacleApexY={obstacleApexY}
                archLiftMm={archLiftMm}
                lateralOffsetMm={lateralOffsetMm}
                onClick={(id) => {
                  setContextMenu3D(null);
                  onSelectWire(id);
                  onSelectComponent(null);
                }}
                onContextMenu={(nativeEvt, id) => {
                  lastRightClickTsRef.current = Date.now();
                  onSelectWire(id);
                  onSelectComponent(null);
                  setContextMenu3D({
                    type: 'wire',
                    x: nativeEvt.clientX,
                    y: nativeEvt.clientY,
                    wireId: id,
                  });
                }}
              />
            );
          });
        })()}
        {/* Floating Pin Markings & Silkscreen Overlay with Staggered Non-Overlapping Offsets */}
        {components3d.map((comp) => (
          <ComponentPinLabelsOverlay
            key={`labels_${comp.id}`}
            comp={comp}
            isSelected={selectedCompId === comp.id}
            hoveredPinName={
              hoveredPinInfo?.compId === comp.id
                ? hoveredPinInfo.pinName
                : activeWireStart?.compId === comp.id
                  ? activeWireStart.pinId
                  : null
            }
            showAll={showPinLabels}
          />
        ))}
      </Canvas>

      {/* Top Floating View Controls, Tool Mode & Wire Colors */}
      <div className="absolute top-3 left-4 flex items-center gap-1.5 bg-slate-900/95 border border-slate-700/80 rounded-xl p-1 shadow-2xl backdrop-blur z-20 font-mono text-xs max-w-[calc(100vw-150px)] overflow-x-auto">
        {/* Tool Mode: Inspect (V) vs Wire Tool (W) */}
        <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800">
          <button
            onClick={() => {
              setToolMode3D('inspect');
              setActiveWireStart(null);
              setEditingWireEndpoint(null);
            }}
            className={`px-2 py-1 rounded flex items-center gap-1 font-semibold text-xs transition-colors cursor-pointer ${
              toolMode3D === 'inspect'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Inspect / Select Mode [V] — Click to select parts, move components or view connections without drawing wires"
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Select (V)</span>
          </button>

          <button
            onClick={() => {
              setToolMode3D('wire');
              setEditingWireEndpoint(null);
              toast.info('Wire Tool Active (W) — Click first pin/hole, then click second pin/hole');
            }}
            className={`px-2 py-1 rounded flex items-center gap-1 font-semibold text-xs transition-colors cursor-pointer ${
              toolMode3D === 'wire'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Jumper Wire Tool [W] — Click two terminals or breadboard holes to route wires"
          >
            <Cable className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wire (W)</span>
          </button>
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        {/* Viewport Camera CAD Presets & Navigation */}
        <div className="flex items-center gap-0.5 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800">
          <button
            onClick={() => setCameraView('top')}
            className="h-7 px-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded text-xs font-mono flex items-center justify-center cursor-pointer transition-colors"
            title="Top-Down Plan View [CAD Top]"
          >
            Top
          </button>
          <button
            onClick={() => setCameraView('front')}
            className="h-7 px-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded text-xs font-mono flex items-center justify-center cursor-pointer hidden sm:flex transition-colors"
            title="Front Elevation View [CAD Front]"
          >
            Front
          </button>
          <button
            onClick={() => setCameraView('iso')}
            className="h-7 px-2 hover:bg-slate-800 text-slate-300 hover:text-white rounded text-xs font-mono flex items-center gap-1 justify-center cursor-pointer transition-colors"
            title="Isometric 3D CAD View"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span>Iso (3D)</span>
          </button>

          <div className="h-3.5 w-px bg-slate-800 mx-0.5" />

          {/* Focus Selected */}
          <button
            onClick={focusSelectedOrBreadboard}
            className="h-7 px-2 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 rounded text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors"
            title={selectedCompId ? "Focus View on Selected Component" : "Focus / Center Breadboard View"}
          >
            <Focus className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">Focus Selected</span>
          </button>

          {/* Reset View */}
          <button
            onClick={resetCamera}
            className="h-7 px-2 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 rounded text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors"
            title="Reset Camera to Home Isometric View"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Reset View</span>
          </button>

          {/* Pan Tool Toggle Button */}
          <button
            type="button"
            onClick={() => setIsPanMode((prev) => !prev)}
            className={`w-7 h-7 flex items-center justify-center rounded cursor-pointer transition-colors ${
              isPanMode
                ? 'bg-amber-600 text-white font-bold shadow'
                : 'hover:bg-slate-800 text-slate-300 hover:text-cyan-300'
            }`}
            title={isPanMode ? "Pan Tool Active (H) — Left-drag to pan 3D viewport" : "Pan Tool (H) — Left-drag to pan 3D viewport"}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>

          <div className="h-3.5 w-px bg-slate-800 mx-0.5" />

          {/* Zoom Out (-) */}
          <button
            onClick={() => zoomCamera('out')}
            className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-cyan-300 rounded cursor-pointer transition-colors"
            title="Zoom Out (- key / Scroll)"
          >
            <span className="font-bold text-xs">−</span>
          </button>

          {/* Zoom In (+) */}
          <button
            onClick={() => zoomCamera('in')}
            className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-cyan-300 rounded cursor-pointer transition-colors"
            title="Zoom In (+ key / Scroll)"
          >
            <span className="font-bold text-xs">+</span>
          </button>

          <div className="h-3.5 w-px bg-slate-800 mx-0.5" />

          {/* Full Console Screen Viewport */}
          <button
            onClick={toggleFullscreen}
            className={`w-7 h-7 flex items-center justify-center rounded cursor-pointer transition-colors ${
              isFullscreen ? 'bg-cyan-600 text-white' : 'hover:bg-slate-800 text-slate-300 hover:text-white'
            }`}
            title={isFullscreen ? "Exit Full Console Screen (Esc)" : "Full Console Screen Viewport"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        {/* Toggle Pin Labels */}
        <button
          onClick={() => setShowPinLabels((v) => !v)}
          className={`px-2 py-1 rounded text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors ${
            showPinLabels
              ? 'bg-cyan-600 text-white font-bold shadow-sm'
              : 'hover:bg-slate-800 text-slate-300 hover:text-white'
          }`}
          title="Toggle Floating Pin Markings & Silkscreen Labels [L]"
        >
          <Tag className="w-3.5 h-3.5 text-cyan-400" />
          <span>Labels</span>
        </button>

        <div className="h-4 w-px bg-slate-700 mx-0.5" />

        {/* Wire Color Chooser */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400 uppercase font-mono hidden sm:inline">Wire:</span>
          {[
            { hex: '#EF4444', label: 'Red' },
            { hex: '#1E293B', label: 'Black' },
            { hex: '#3B82F6', label: 'Blue' },
            { hex: '#10B981', label: 'Green' },
            { hex: '#F97316', label: 'Orange' },
            { hex: '#F8FAFC', label: 'White' },
          ].map((c) => {
            const isDotActive = selectedWire ? (selectedWire.color === c.hex || (c.hex === '#F97316' && selectedWire.color === '#F59E0B')) : (activeWireColor === c.hex || (c.hex === '#F97316' && activeWireColor === '#F59E0B'));
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  setActiveWireColor(c.hex);
                  if (selectedWireId && onUpdateWire3D) {
                    const selWire = wires3d.find((w) => w.id === selectedWireId);
                    if (selWire) {
                      onUpdateWire3D({ ...selWire, color: c.hex });
                    }
                  }
                }}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border transition-all cursor-pointer ${
                  isDotActive
                    ? 'ring-2 ring-cyan-400 scale-110 border-white'
                    : 'border-slate-600 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
                title={`Wire Color: ${c.label}`}
              />
            );
          })}
        </div>
      </div>

      {/* Top Right Add Component Drawer Trigger */}
      <div className="absolute top-3 right-4 flex items-center gap-2 z-20">
        <button
          onClick={() => setIsAddDrawerOpen((o) => !o)}
          className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-lg shadow-lg cursor-pointer transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>3D Library</span>
        </button>
      </div>

      {/* Expanded Pro 3D Component Library Grid Drawer */}
      {isAddDrawerOpen && (
        <div className="absolute top-14 right-4 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-slate-900/98 border border-slate-700/80 rounded-xl p-3.5 shadow-2xl z-30 font-mono text-xs space-y-3 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-200 font-bold uppercase text-[11px]">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <Cpu className="w-4 h-4" />
              3D Component Palette
            </span>
            <button onClick={() => setIsAddDrawerOpen(false)} className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Real-time Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={libSearch}
              onChange={(e) => setLibSearch(e.target.value)}
              placeholder="Search 3D components..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {/* 3-Tier Database Filter Pills */}
          <div className="grid grid-cols-4 gap-1 bg-slate-950/70 p-0.5 rounded border border-slate-800">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'generic', label: 'Generic' },
                { id: 'real', label: 'Real Parts' },
                { id: 'industrial', label: 'Industrial' },
              ] as const
            ).map((tier) => {
              const active = libTier === tier.id;
              return (
                <button
                  key={tier.id}
                  onClick={() => {
                    setLibTier(tier.id);
                    setLibFamilyType('all');
                    setLibSubCategory('all');
                    setLibSubSubType('all');
                  }}
                  className={`py-0.5 px-1 rounded text-[10px] font-mono font-medium transition-all text-center truncate ${
                    active
                      ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/60 font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                  title={`Filter by ${tier.label} library tier`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>

          {/* Level 1 Category & Level 2 Family Type */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="relative">
              <select
                value={libCategory25}
                onChange={(e) => {
                  setLibCategory25(e.target.value);
                  setLibFamilyType('all');
                  setLibSubCategory('all');
                  setLibSubSubType('all');
                }}
                className="w-full appearance-none bg-slate-950 border border-slate-700 hover:border-slate-600 rounded-md px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer pr-6 truncate"
                title="Filter by 25 Master Engineering Categories"
              >
                <option value="all">⚡ All Categories (25)</option>
                {MASTER_25_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={libFamilyType}
                onChange={(e) => {
                  setLibFamilyType(e.target.value);
                  setLibSubCategory('all');
                  setLibSubSubType('all');
                }}
                disabled={available3DFamilyTypes.length === 0}
                className="w-full appearance-none bg-slate-950 border border-slate-700 hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-md px-2 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer pr-6 truncate"
                title="Filter by Family Type (Level 2)"
              >
                <option value="all">📦 All Family Types</option>
                {available3DFamilyTypes.map((fam) => (
                  <option key={fam} value={fam}>
                    {fam}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Subcategory Filter Pills when options exist */}
          {available3DSubCategories.length > 1 && (
            <div className="flex flex-wrap gap-1 text-[9px] pt-0.5 border-t border-slate-800/60 max-h-16 overflow-y-auto">
              <button
                onClick={() => {
                  setLibSubCategory('all');
                  setLibSubSubType('all');
                }}
                className={`px-1.5 py-0.5 rounded transition-colors ${
                  libSubCategory === 'all'
                    ? 'bg-slate-700 text-white font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                All
              </button>
              {available3DSubCategories.map((sub) => (
                <button
                  key={sub}
                  onClick={() => {
                    setLibSubCategory(sub);
                    setLibSubSubType('all');
                  }}
                  className={`px-1.5 py-0.5 rounded transition-colors capitalize ${
                    libSubCategory === sub
                      ? 'bg-cyan-700 text-white font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {sub.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          )}

          {/* Level 4 Sub-Subtype Dropdown */}
          {available3DSubSubTypes.length > 1 && (
            <div className="relative">
              <select
                value={libSubSubType}
                onChange={(e) => setLibSubSubType(e.target.value)}
                className="w-full appearance-none bg-slate-950 border border-slate-700 hover:border-slate-600 rounded-md px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer pr-6 truncate"
                title="Filter by Sub-Subtype / Variant (Level 4)"
              >
                <option value="all">🔬 All Sub-Subtypes ({available3DSubSubTypes.length})</option>
                {available3DSubSubTypes.map((subSub) => (
                  <option key={subSub} value={subSub}>
                    {subSub}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          )}

          {/* 2-Column Compact Component-Type Grid with Click-to-Place */}
          <div className="max-h-72 overflow-y-auto grid grid-cols-2 gap-2 pr-1">
            {visibleLibrary.map((item) => {
              const simInfo = getSimulationBadgeInfo(item.simulationStatus);
              const pkgCode = item.physicalSpec?.packageCode || item.packageType || 'THT';
              const shortName = item.name
                .replace(/\(ATmega2560\)/gi, '')
                .replace(/\(ATmega328P\)/gi, '')
                .replace(/R3|V3/gi, '')
                .replace(/\s+/g, ' ')
                .trim();

              return (
                <button
                  key={item.templateId || (item.type + item.name)}
                  onClick={() => {
                    const countOfType = components3d.filter((c) => c.type === item.type).length;
                    const offsetX = countOfType > 0 ? (countOfType % 2 === 1 ? countOfType * 35 : -countOfType * 35) : 0;
                    const offsetZ = countOfType > 0 ? countOfType * 15 : 0;

                    const ut = (item.type || '').toUpperCase();
                    const isWorkbenchEquip =
                      ut.includes('MEGA') ||
                      ut === 'ARDUINO_UNO' ||
                      ut.includes('BATTERY') ||
                      ut.startsWith('POWER_SOURCE') ||
                      ut === 'TRANSFORMER' ||
                      ut.includes('TRANSFORMER') ||
                      ut.startsWith('MOTOR_') ||
                      ut.startsWith('DC_MOTOR') ||
                      ut.startsWith('AC_MOTOR') ||
                      ut.startsWith('BLDC_') ||
                      ut.startsWith('SERVO_') ||
                      ut.startsWith('STEPPER_') ||
                      ut.startsWith('GEAR_MOTOR') ||
                      ut.startsWith('BRAKE_MOTOR') ||
                      ut.startsWith('DRIVE_') ||
                      ut.startsWith('GENERATOR') ||
                      ut.includes('LINEAR_ACTUATOR') ||
                      ut.startsWith('METER_') ||
                      ut.includes('OSCILLOSCOPE') ||
                      ut.includes('SIGNAL_GEN') ||
                      ut.startsWith('CONTACTOR') ||
                      ut.startsWith('STARTER') ||
                      ut.startsWith('SOFTSTARTER') ||
                      ut.startsWith('VFD') ||
                      ut.startsWith('SWITCHGEAR_') ||
                      ut.startsWith('OVERLOAD_') ||
                      ut.startsWith('SAFETY_') ||
                      ut.startsWith('PSU_') ||
                      ut.startsWith('DCDC_') ||
                      ut.startsWith('POWER_SUPPLY') ||
                      ut.includes('MCB') ||
                      ut.includes('MCCB') ||
                      ut.includes('RCCB') ||
                      ut.includes('RCBO') ||
                      ut.includes('ACB') ||
                      ut.includes('SPD') ||
                      ut.includes('BREAKER') ||
                      ut.includes('SOLAR') ||
                      ut.includes('HARVESTER') ||
                      ut.includes('FUEL_CELL') ||
                      ut === 'MOTOR_DRIVER_L298N' ||
                      ut === 'RELAY_MODULE' ||
                      ut === 'LCD_1602' ||
                      ut === 'DISPLAY_LCD1602' ||
                      item.packageType === 'Chassis' ||
                      item.mountingType === 'SMD';

                    const itemElev = getComponentElevationSpec(item.type, item as unknown as Component3D);
                    let defPos: [number, number, number] = isWorkbenchEquip || !itemElev.isThroughHole ? [-75, 0, 55] : [0, 8.5, 0];
                    let defRotY = 0;
                    const isOffBoardItem =
                      isWorkbenchEquip ||
                      item.type.includes('MEGA') ||
                      item.type === 'ARDUINO_UNO' ||
                      item.type.includes('BATTERY') ||
                      !itemElev.isThroughHole ||
                      !hasBreadboard;

                    if (item.type.includes('MEGA') || item.type === 'ARDUINO_UNO') {
                      defPos = [0 + offsetX, 0, 65 + offsetZ];
                    } else if (item.type.includes('BATTERY')) {
                      defPos = [-95 + offsetX, 0, 0 + offsetZ];
                    } else if (isOffBoardItem) {
                      defPos = [-75 + offsetX, 0, 55 + offsetZ];
                    } else {
                      const itemPins = getDynamicTaxonomyPins3D(item.type, resolveComp3DMeta(item.type, item as unknown as Component3D)) || [];
                      const isDipOrMcuRavine =
                        itemPins.some((p) => Math.abs(Math.abs(p.z) - 3.81) < 0.2 || Math.abs(Math.abs(p.z) - 6.35) < 0.2 || Math.abs(Math.abs(p.z) - 7.62) < 0.2 || Math.abs(Math.abs(p.z) - 11.43) < 0.2) ||
                        item.type.includes('LORA') ||
                        item.type.includes('TIMER_555') ||
                        item.type.includes('74HC') ||
                        item.type.includes('DIP') ||
                        item.type.endsWith('_IC') ||
                        item.type.includes('PICO') ||
                        item.type.includes('NANO') ||
                        item.type.includes('ESP32') ||
                        item.type.includes('NODEMCU') ||
                        item.type.includes('BLUEPILL') ||
                        item.type.includes('STM32');
                      const isFrontHeaderNegZ =
                        ut.includes('OLED') ||
                        ut.includes('SSD1306') ||
                        ut.includes('MPU6050') ||
                        ut.includes('GY521') ||
                        ut.includes('TFT');
                      const candidateCols = [8, 14, 20, 26, 32, 38, 44, 50, 56, ...Array.from({ length: 55 }, (_, i) => i + 4)];
                      const candidateRows = isDipOrMcuRavine
                        ? [0]
                        : isFrontHeaderNegZ
                        ? [8.89, 6.35, -8.89, -6.35]
                        : [-6.35, 8.89, -8.89, 6.35];
                      let bestSnapped: Component3D | null = null;
                      for (let b = 0; b < breadboardCount && !bestSnapped; b++) {
                        const bZ = -b * 60.0;
                        for (const rz of candidateRows) {
                          for (const col of candidateCols) {
                            const candX = START_X + (col - 1) * PITCH_X;
                            const probeComp: Component3D = {
                              id: 'probe',
                              type: item.type,
                              templateId: item.templateId,
                              footprint: item.footprint,
                              pins: item.pins,
                              label: shortName,
                              value: item.defaultValue || '',
                              x3d: candX,
                              y3d: 8.5,
                              z3d: bZ + rz,
                              rotY: 0,
                              parameters: {
                                ...(item.defaultParams || {}),
                                originalType: item.type,
                                mountingType: item.mountingType || 'THT',
                                packageType: item.packageType || 'THT',
                              },
                            };
                            const snapped = snapComponentToSurface(probeComp, hasBreadboard, breadboardCount, true);
                            const rotRad = ((snapped.rotY || 0) * Math.PI) / 180;
                            if (!areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, rotRad, breadboardCount, snapped)) {
                              continue;
                            }
                            const pinOffs = getComponentPinOffsets(snapped.type, snapped);
                            const cos = Math.cos(rotRad);
                            const sin = Math.sin(rotRad);
                            const hasCollision = pinOffs.some((po) => {
                              const wx = snapped.x3d + (po.x * cos + po.z * sin);
                              const wz = snapped.z3d + (-po.x * sin + po.z * cos);
                              const hole = findNearestHole830(wx, wz, 2.0, breadboardCount);
                              return Boolean(hole && occupiedHoleIds.has(hole.id));
                            });
                            if (!hasCollision) {
                              bestSnapped = snapped;
                              break;
                            }
                          }
                          if (bestSnapped) break;
                        }
                      }
                      const fallbackSnapped =
                        bestSnapped ||
                        snapComponentToSurface(
                          {
                            id: 'probe',
                            type: item.type,
                            templateId: item.templateId,
                            footprint: item.footprint,
                            pins: item.pins,
                            label: shortName,
                            value: item.defaultValue || '',
                            x3d: -20.32,
                            y3d: 8.5,
                            z3d: isDipOrMcuRavine ? 0 : isFrontHeaderNegZ ? 8.89 : -6.35,
                            rotY: 0,
                            parameters: {
                              ...(item.defaultParams || {}),
                              originalType: item.type,
                              mountingType: item.mountingType || 'THT',
                              packageType: item.packageType || 'THT',
                            },
                          },
                          hasBreadboard,
                          breadboardCount,
                          true
                        );
                      defPos = [fallbackSnapped.x3d, fallbackSnapped.y3d, fallbackSnapped.z3d];
                      defRotY = fallbackSnapped.rotY || 0;
                    }

                    const newComp: Component3D = {
                      id: `comp3d_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                      type: item.type,
                      templateId: item.templateId,
                      footprint: item.footprint,
                      pins: item.pins,
                      label: countOfType > 0 ? `${shortName.split(' ')[0]} #${countOfType + 1}` : (shortName.split(' ')[0] || item.type),
                      value: item.defaultValue || '',
                      parameters: {
                        ...(item.defaultParams ? { ...item.defaultParams } : {}),
                        originalType: item.type,
                        ...(item.mountingType ? { mountingType: item.mountingType } : {}),
                        ...(item.packageType ? { packageType: item.packageType } : {}),
                        ...(item.cad3dDescriptor?.bodyShape ? { bodyShape: item.cad3dDescriptor.bodyShape } : {}),
                      },
                      x3d: defPos[0],
                      y3d: defPos[1],
                      z3d: defPos[2],
                      rotY: defRotY,
                    };
                    onAddComponent3D(newComp);
                    setIsAddDrawerOpen(false);
                    onSelectComponent(newComp.id);
                  }}
                  className="text-left p-2 rounded-lg bg-slate-800/80 hover:bg-slate-750 border border-slate-700/60 hover:border-cyan-500/50 transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-950 text-cyan-400 font-mono truncate max-w-[55px]" title={item.defaultValue}>
                        {item.defaultValue}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {(() => {
                          const rawM = (item.mountingType || item.physicalSpec?.mountingType || item.packageType || 'THT').toUpperCase();
                          const isSmdB = rawM === 'SMD' || item.packageType === 'SMD';
                          const mLbl = isSmdB ? 'SMD' : rawM.includes('DIN') || rawM === 'CHASSIS' ? 'CHASSIS' : item.packageType === 'Module' ? 'MOD' : 'THT';
                          const mCls = isSmdB
                            ? 'bg-amber-950/90 text-amber-300 border-amber-700/60'
                            : mLbl === 'CHASSIS'
                            ? 'bg-purple-950/90 text-purple-300 border-purple-700/60'
                            : 'bg-cyan-950/80 text-cyan-300 border-cyan-800/60';
                          return (
                            <span className={`text-[7.5px] font-mono px-1 py-0.2 rounded border font-bold uppercase ${mCls}`} title={`Mounting: ${mLbl}`}>
                              {mLbl}
                            </span>
                          );
                        })()}
                        <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-semibold uppercase ${simInfo.badgeClass}`}>
                          {simInfo.label}
                        </span>
                        <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-slate-950 text-slate-300 border border-slate-800 uppercase max-w-[60px] truncate" title={`${item.mountingType || item.packageType || 'THT'} · ${item.footprint || pkgCode}`}>
                          {pkgCode}
                        </span>
                        {item.pins?.length ? (
                          <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-slate-900 text-emerald-400 border border-slate-700">
                            {item.pins.length}P
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-200 group-hover:text-cyan-300 text-[11px] leading-tight line-clamp-1" title={item.subSubType || item.name}>
                      {shortName}
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-1 line-clamp-1" title={item.description || item.partNumber}>
                    {item.partNumber || item.subSubType || item.description || item.category}
                  </div>
                </button>
              );
            })}
            {filteredLibrary.length > visibleLibrary.length && (
              <button
                type="button"
                onClick={() => setLibDisplayLimit((prev) => prev + 120)}
                className="col-span-2 py-1.5 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-mono text-cyan-400 transition-colors cursor-pointer"
              >
                Load More 3D Parts ({visibleLibrary.length} / {filteredLibrary.length})
              </button>
            )}
            {filteredLibrary.length === 0 && (
              <div className="col-span-2 text-center py-6 text-slate-500 text-xs">
                No matching 3D components found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Wire HUD when wire is selected: Single Disconnect Button + Color Swatches */}
      {selectedWire && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-amber-500/80 rounded-xl px-4 py-2.5 shadow-2xl z-30 font-mono text-xs flex items-center gap-3 text-slate-200 backdrop-blur animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold uppercase text-[10px]">3D Jumper:</span>
            <span className="text-[11px] text-slate-300">
              {selectedWire.fromPin.compId} [{selectedWire.fromPin.pinId}] ➔ {selectedWire.toPin.compId} [{selectedWire.toPin.pinId}]
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          {/* Color picker swatches */}
          <div className="flex items-center gap-1.5" title="Change wire color">
            {['#EF4444', '#3B82F6', '#10B981', '#EAB308', '#1E293B', '#F8FAFC'].map((hex) => (
              <button
                key={hex}
                onClick={() => onUpdateWire3D({ ...selectedWire, color: hex })}
                className="w-4 h-4 rounded-full border border-slate-600 hover:scale-125 transition-transform cursor-pointer"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <div className="h-4 w-px bg-slate-700" />

          {/* Move / Reroute Endpoints to another hole or pin */}
          <button
            onClick={() => {
              setEditingWireEndpoint({ wireId: selectedWire.id, end: 'from' });
              toast.info(`Click any breadboard hole to move Start pin [${selectedWire.fromPin.pinId}]`);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
              editingWireEndpoint?.wireId === selectedWire.id && editingWireEndpoint.end === 'from'
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
            }`}
            title="Move Start Pin to another breadboard hole or pin"
          >
            Move Start
          </button>

          <button
            onClick={() => {
              setEditingWireEndpoint({ wireId: selectedWire.id, end: 'to' });
              toast.info(`Click any breadboard hole to move End pin [${selectedWire.toPin.pinId}]`);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
              editingWireEndpoint?.wireId === selectedWire.id && editingWireEndpoint.end === 'to'
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
            }`}
            title="Move End Pin to another breadboard hole or pin"
          >
            Move End
          </button>

          <div className="h-4 w-px bg-slate-700" />

          {/* Single Disconnect Wire Button */}
          <button
            type="button"
            data-testid="3d-wire-hud-delete-btn"
            onMouseDown={(e) => {
              e.stopPropagation();
              pointerDownPosRef.current = null;
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              pointerDownPosRef.current = null;
            }}
            onClick={(e) => {
              e.stopPropagation();
              pointerDownPosRef.current = null;
              draggingCompRef.current = null;
              setDraggingCompId(null);
              onDeleteWire3D(selectedWire.id);
              onSelectWire(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-rose-950/60 border border-rose-600/80 text-rose-300 hover:bg-rose-900 rounded text-[11px] font-bold cursor-pointer transition-colors"
            title="Cleanly disconnect this jumper wire from breadboard / terminals"
          >
            <Unplug className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        </div>
      )}

      {/* Floating CAD Component Manipulation Toolbar (Slim, Collapsible, 28px-32px buttons) */}
      {selectedComp && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-cyan-500/70 rounded-xl px-3 py-1.5 shadow-2xl z-30 font-mono text-xs flex flex-col gap-1.5 text-slate-200 backdrop-blur animate-in fade-in slide-in-from-bottom-2 duration-150 max-w-[96vw] select-none pointer-events-auto"
        >
          {/* Collapsed Mini-Dock State */}
          {isPanelCollapsed ? (
            <div className="flex items-center gap-2 h-7">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-cyan-400 font-bold uppercase text-[9px]">Part:</span>
                <span className="text-white font-semibold text-xs">{selectedComp.label}</span>
                <span className="text-[9px] px-1 py-0.5 rounded bg-slate-800 text-cyan-300">
                  {selectedComp.value || selectedComp.type}
                </span>
              </div>

              <div className="h-4 w-px bg-slate-800" />

              {/* Quick Snap */}
              <button
                type="button"
                onClick={() => {
                  onUpdateComponent3D(snapComponentToSurface(selectedComp, hasBreadboard, breadboardCount));
                  toast.success(`Dropped ${selectedComp.label} to surface`);
                }}
                className="w-7 h-7 flex items-center justify-center rounded bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/60 text-cyan-300 hover:text-white transition-colors cursor-pointer"
                title="Snap / Drop to Surface"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-cyan-400" />
              </button>

              {/* Quick Flip 180° */}
              <button
                type="button"
                onClick={() => {
                  const updated = flipComponent3D(selectedComp);
                  onUpdateComponent3D(updated);
                  if (onMirrorComponent) onMirrorComponent(selectedComp.id);
                  toast.info(`Flipped ${selectedComp.label} 180° [F]`);
                }}
                className="w-7 h-7 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
                title="Flip / Invert Orientation 180° [F]"
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
              </button>

              {/* Quick Yaw +45° */}
              <button
                type="button"
                onClick={() => {
                  onDragStart3D?.();
                  const updated = applyYawRotation(selectedComp, 45);
                  onUpdateComponent3D(updated);
                  toast.info(`Rotated ${selectedComp.label} Yaw to ${updated.rotY ?? 0}° [R]`);
                }}
                className="w-7 h-7 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 transition-colors cursor-pointer text-[10px] font-bold"
                title="Rotate +45° Yaw [R]"
              >
                +45°
              </button>

              {/* Quick Delete */}
              <button
                type="button"
                data-testid="3d-hud-quick-delete-btn"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  pointerDownPosRef.current = null;
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  pointerDownPosRef.current = null;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  pointerDownPosRef.current = null;
                  draggingCompRef.current = null;
                  setDraggingCompId(null);
                  onDeleteComponent3D(selectedComp.id);
                  onSelectComponent(null);
                }}
                className="w-7 h-7 flex items-center justify-center text-rose-400 hover:text-rose-200 rounded bg-rose-950/40 hover:bg-rose-950/80 border border-rose-800/60 cursor-pointer transition-colors"
                title="Delete component [Del]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="h-4 w-px bg-slate-800" />

              {/* Expand Toggle */}
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(false)}
                className="w-7 h-7 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Expand full 3D manipulation toolbar"
              >
                <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
              </button>
            </div>
          ) : (
            <>
              {/* Row 1: Header & Primary Actions */}
              <div className="flex items-center gap-2 justify-between">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-cyan-400 font-bold uppercase text-[9px]">Part:</span>
                  <span className="text-white font-semibold text-xs">{selectedComp.label}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                    {selectedComp.value || selectedComp.type}
                  </span>
                </div>

                <div className="flex items-center gap-1 ml-auto">
                  {/* Snap / Drop to Surface */}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateComponent3D(snapComponentToSurface(selectedComp, hasBreadboard, breadboardCount));
                      toast.success(`Dropped ${selectedComp.label} to surface`);
                    }}
                    className="h-7 px-2 flex items-center gap-1 rounded bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/60 text-cyan-300 hover:text-white transition-colors cursor-pointer text-[11px]"
                    title="Snap lowest pins/base flush to breadboard or workbench surface"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Snap</span>
                  </button>

                  {/* Single Genuine Flip / Invert Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const updated = flipComponent3D(selectedComp);
                      onUpdateComponent3D(updated);
                      if (onMirrorComponent) onMirrorComponent(selectedComp.id);
                      toast.info(`Flipped ${selectedComp.label} 180° [F]`);
                    }}
                    className="h-7 px-2 flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-200 transition-colors cursor-pointer text-[11px]"
                    title="Invert / Mirror component pinout orientation 180° [F]"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5 text-amber-400" />
                    <span>Flip [F]</span>
                  </button>

                  {/* Reset Orientation */}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateComponent3D(resetComponentOrientation(selectedComp));
                      toast.info(`Reset orientation for ${selectedComp.label}`);
                    }}
                    className="h-7 px-2 flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer text-[11px]"
                    title="Reset Yaw, Pitch, Roll angles back to 0°"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>

                  {/* Delete Component Button */}
                  <button
                    type="button"
                    data-testid="3d-hud-delete-btn"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      pointerDownPosRef.current = null;
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      pointerDownPosRef.current = null;
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      pointerDownPosRef.current = null;
                      draggingCompRef.current = null;
                      setDraggingCompId(null);
                      onDeleteComponent3D(selectedComp.id);
                      onSelectComponent(null);
                    }}
                    className="h-7 px-2 flex items-center gap-1 text-rose-400 hover:text-rose-200 rounded bg-rose-950/40 hover:bg-rose-950/80 border border-rose-800/60 font-semibold cursor-pointer transition-colors text-[11px]"
                    title="Delete this component and attached wires [Delete]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Del</span>
                  </button>

                  {/* Collapse to mini-dock */}
                  <button
                    type="button"
                    onClick={() => setIsPanelCollapsed(true)}
                    className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer ml-0.5"
                    title="Collapse toolbar into mini-dock"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Row 2: 3D Directional Nudge & 45° Step Rotations (All 28px-32px Compact Buttons) */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800 text-[11px]">
                {/* Position Nudge: X, Z, Y */}
                <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-800">
                  <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider px-1">Move:</span>

                  {/* X Axis */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold px-0.5">X:</span>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'x', -2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Move Left -2.54mm [-X / Left Arrow]"
                    >
                      <MoveLeft className="w-3 h-3 text-cyan-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'x', 2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Move Right +2.54mm [+X / Right Arrow]"
                    >
                      <MoveRight className="w-3 h-3 text-cyan-400" />
                    </button>
                  </div>

                  {/* Z Axis */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold px-0.5">Z:</span>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'z', -2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Move Forward -2.54mm [-Z / Up Arrow]"
                    >
                      <MoveUp className="w-3 h-3 text-cyan-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'z', 2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Move Back +2.54mm [+Z / Down Arrow]"
                    >
                      <MoveDown className="w-3 h-3 text-cyan-400" />
                    </button>
                  </div>

                  {/* Y Axis: Up / Down (clamped) */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-emerald-400 font-bold px-0.5">Y:</span>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'y', 2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Elevate Up +2.54mm [+Y / E / PgUp]"
                    >
                      <ChevronUp className="w-3.5 h-3.5 text-emerald-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateComponent3D(nudgeComponent3D(selectedComp, 'y', -2.54))}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer transition-colors"
                      title="Lower Down -2.54mm [-Y / Q / PgDn] (Clamped above workbench surface)"
                    >
                      <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
                    </button>
                  </div>
                </div>

                <div className="h-4 w-px bg-slate-800" />

                {/* 45° Step Rotations: Yaw (Y), Pitch (X), Roll (Z) */}
                <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-800">
                  <span className="text-[9px] text-cyan-400 font-bold uppercase tracking-wider px-1">45° Steps:</span>

                  {/* Yaw (Y-axis horizontal spin) */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-cyan-300 font-bold px-0.5">Yaw:</span>
                    <button
                      type="button"
                      onClick={() => {
                        onDragStart3D?.();
                        const updated = applyYawRotation(selectedComp, -45);
                        onUpdateComponent3D(updated);
                        toast.info(`Rotated Yaw to ${updated.rotY ?? 0}° [Shift+R]`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-cyan-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Rotate -45° Yaw counter-clockwise around Y [Shift+R]"
                    >
                      -45°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDragStart3D?.();
                        const updated = applyYawRotation(selectedComp, 45);
                        onUpdateComponent3D(updated);
                        toast.info(`Rotated Yaw to ${updated.rotY ?? 0}° [R]`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-cyan-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Rotate +45° Yaw clockwise around Y [R] (Two clicks = 90°)"
                    >
                      +45°
                    </button>
                  </div>

                  {/* Pitch (X-axis tilt forward/back) */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-amber-300 font-bold px-0.5">Pitch:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = rotateComponent45(selectedComp, 'pitch', -1);
                        onUpdateComponent3D(updated);
                        toast.info(`Tilted Pitch to ${updated.rotX}°`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-amber-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Tilt -45° Pitch forward around X"
                    >
                      -45°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = rotateComponent45(selectedComp, 'pitch', 1);
                        onUpdateComponent3D(updated);
                        toast.info(`Tilted Pitch to ${updated.rotX}°`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-amber-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Tilt +45° Pitch backward around X"
                    >
                      +45°
                    </button>
                  </div>

                  {/* Roll (Z-axis tilt left/right) */}
                  <div className="flex items-center gap-0.5 bg-slate-900 px-0.5 py-0.5 rounded border border-slate-800">
                    <span className="text-[9px] text-purple-300 font-bold px-0.5">Roll:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = rotateComponent45(selectedComp, 'roll', -1);
                        onUpdateComponent3D(updated);
                        toast.info(`Rolled to ${updated.rotZ}°`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-purple-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Roll -45° left around Z"
                    >
                      -45°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = rotateComponent45(selectedComp, 'roll', 1);
                        onUpdateComponent3D(updated);
                        toast.info(`Rolled to ${updated.rotZ}°`);
                      }}
                      className="w-7 h-7 flex items-center justify-center hover:bg-slate-800 text-purple-300 font-medium text-[10px] rounded cursor-pointer transition-colors"
                      title="Roll +45° right around Z"
                    >
                      +45°
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Wire in progress helper tooltip */}
      {activeWireStart && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-amber-500/90 text-slate-950 font-mono font-bold text-xs px-3.5 py-1.5 rounded-full shadow-lg z-30 flex items-center gap-2 animate-bounce">
          <span>Routing Wire from {activeWireStart.compId} [{activeWireStart.pinId}] ➔ Click destination pin/hole (Esc to cancel)</span>
        </div>
      )}

      {/* Editing Wire Endpoint tooltip */}
      {editingWireEndpoint && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-cyan-500 text-slate-950 font-mono font-bold text-xs px-3.5 py-1.5 rounded-full shadow-lg z-30 flex items-center gap-2 animate-pulse">
          <span>Move {editingWireEndpoint.end === 'from' ? 'Start' : 'Far'} Endpoint ➔ Click any breadboard hole to connect (Esc to cancel)</span>
        </div>
      )}

      {/* MCU / Component Pin Interactive Inspection HUD Badge */}
      {hoveredPinInfo && (() => {
        const comp = components3d.find((c) => c.id === hoveredPinInfo.compId);
        const simState = simulationStates[hoveredPinInfo.compId];
        const pin = hoveredPinInfo.pinName;
        const pLower = pin.toLowerCase();

        // 1. Resolve Pin Role / Functional Name (Catalog/Taxonomy Datasheet First, Cathode Never Mislabeled as Anode):
        const effLookupType = String(comp?.parameters?.originalType || comp?.type || '');
        const catalogMeta = comp ? findCatalogTemplate(effLookupType, comp.templateId) : undefined;
        const catalogPinMatch = catalogMeta?.pins?.find(
          (cp) => cp.id.toLowerCase() === pLower || (cp.name || '').toLowerCase() === pLower
        );
        let pinLabel = catalogPinMatch?.name
          ? `Pin ${pin} · ${catalogPinMatch.name} (${catalogPinMatch.pinType || 'signal'})`
          : `Pin: ${pin}`;
        if (comp?.type === 'TIMER_555' || comp?.type === 'DIP_IC') {
          const pinNames555: Record<string, string> = {
            '1': 'Pin 1 · GND (Ground 0V)',
            '2': 'Pin 2 · TRIG (Trigger Comparator Input)',
            '3': 'Pin 3 · OUT (Square Wave Output)',
            '4': 'Pin 4 · RESET (Active-Low Hardware Reset)',
            '5': 'Pin 5 · CTRL (Control Voltage 2/3 VCC)',
            '6': 'Pin 6 · THRESH (Threshold Comparator Input)',
            '7': 'Pin 7 · DISCH (Discharge Open-Collector)',
            '8': 'Pin 8 · VCC (Supply Voltage 4.5V - 16V)',
          };
          pinLabel = pinNames555[pin] || `Pin ${pin}`;
        } else if (comp?.type.startsWith('ARDUINO') || comp?.type === 'ESP32_DEVKIT') {
          const pinRoles: Record<string, string> = {
            'RX': 'Pin RX0 (D0) · UART Serial Receive',
            'TX': 'Pin TX1 (D1) · UART Serial Transmit',
            'D2': 'Pin 2 (D2) · External INT0',
            'D3': 'Pin ~3 (D3) · External INT1 / PWM',
            'D4': 'Pin 4 (D4) · Digital I/O (PD4)',
            'D5': 'Pin ~5 (D5) · Hardware Timer PWM',
            'D6': 'Pin ~6 (D6) · Hardware Timer PWM',
            'D7': 'Pin 7 (D7) · Digital I/O (PD7)',
            'D8': 'Pin 8 (D8) · Digital I/O (PB0)',
            'D9': 'Pin ~9 (D9) · Hardware Timer PWM',
            'D10': 'Pin ~10 (D10) · SS (Slave Select) / PWM',
            'D11': 'Pin ~11 (D11) · MOSI / Hardware PWM',
            'D12': 'Pin 12 (D12) · MISO (Master In Slave Out)',
            'D13': 'Pin 13 (D13) · SCK / Builtin Amber LED',
            'IOREF': 'IOREF · 5.0V I/O Voltage Reference',
            'RESET': 'RESET · Active-Low Microcontroller Reset',
            '3V3': '3.3V · Low-Dropout Linear Regulator',
            '5V': '5.0V · Regulated Logic Supply Rail',
            'GND': 'GND · Power & Logic System Ground',
            'GND_1': 'GND · Power Ground Reference',
            'GND_2': 'GND · Digital Ground Reference',
            'VIN': 'VIN · Unregulated DC Input (7-12V)',
            'A0': 'Pin A0 · 10-bit ADC Analog In 0',
            'A1': 'Pin A1 · 10-bit ADC Analog In 1',
            'A2': 'Pin A2 · 10-bit ADC Analog In 2',
            'A3': 'Pin A3 · 10-bit ADC Analog In 3',
            'A4': 'Pin A4 · Analog In 4 / I2C SDA',
            'A5': 'Pin A5 · Analog In 5 / I2C SCL',
          };
          pinLabel = pinRoles[pin] || `Pin ${pin}`;
        } else if (comp?.type === 'MODULE_BLUETOOTH_HC05' || comp?.type === 'BLUETOOTH' || comp?.type.includes('BLUETOOTH')) {
          const btRoles: Record<string, string> = {
            'STATE': 'STATE · Connection Status Output (High when paired)',
            'RXD': 'RXD · Serial UART Data Input (3.3V logic)',
            'TXD': 'TXD · Serial UART Data Output (3.3V logic)',
            'GND': 'GND · Power Ground Reference (0V)',
            'VCC': 'VCC · Power Supply Input (+3.6V to 6.0V DC)',
            'EN': 'EN / KEY · AT Command Mode Switch (High for AT commands)',
          };
          pinLabel = btRoles[pin.toUpperCase()] || `Pin ${pin}`;
        } else if (comp?.type === 'HC_SR04' || comp?.type === 'SENSOR_ULTRASONIC') {
          const sonarRoles: Record<string, string> = {
            'VCC': 'VCC · Ultrasonic Sensor Supply (+5V DC)',
            'TRIG': 'TRIG · 10µs TTL Ultrasonic Trigger Input',
            'ECHO': 'ECHO · Distance Proportional Pulse Width Output',
            'GND': 'GND · Power Ground Reference (0V)',
          };
          pinLabel = sonarRoles[pin.toUpperCase()] || `Pin ${pin}`;
        } else if (comp?.type === 'LED' || comp?.type === 'IR_EMITTER' || comp?.type === 'LASER_DIODE') {
          const isCathode = pLower === 'k' || pLower.includes('cathode') || pLower === '2' || pLower === '-';
          pinLabel = isCathode
            ? 'Cathode (-) · Negative Ground Lead (Flat Rim Side)'
            : 'Anode (+) · Positive Forward Bias Lead';
        } else if (comp?.type === 'RESISTOR') {
          pinLabel = pin === '1' ? 'Lead 1 · Axial Terminal (-5.08mm)' : 'Lead 2 · Axial Terminal (+5.08mm)';
        } else if (comp?.type === 'CAPACITOR_ELECTROLYTIC') {
          const isNeg = pLower === '-' || pLower === '2' || pLower === 'k' || pLower.includes('cathode') || pLower.includes('neg');
          pinLabel = isNeg
            ? 'Negative (-) · Cathode Ground Terminal (Stripe Side)'
            : 'Positive (+) · Long Anode Terminal';
        } else if (comp?.type === 'CAPACITOR') {
          pinLabel = pin === '1' ? 'Lead 1 · Ceramic Disc Terminal' : 'Lead 2 · Ceramic Disc Terminal';
        } else if (comp?.type?.includes('DIODE') || comp?.templateId?.startsWith('diode_')) {
          const isCathode = pLower === 'k' || pLower.includes('cathode') || pLower === '2' || pLower === '-';
          pinLabel = isCathode
            ? 'Cathode (-) · N-Type Silver Stripe Terminal'
            : 'Anode (+) · P-Type Terminal';
        } else if (comp?.type === 'BUZZER_ACTIVE') {
          pinLabel = pin === '+' || pin === '1'
            ? 'Positive (+) · DC VCC Terminal'
            : 'Negative (-) · GND Ground Terminal';
        } else if (comp?.type === 'BATTERY_9V' || comp?.type === 'BATTERY') {
          pinLabel = pin === '+' || pLower.includes('pos') || pin === '1'
            ? '+9V · High-Potential Positive Rail Terminal'
            : '0V · System Ground (GND) Negative Terminal';
        } else if (comp?.type === 'SENSOR_LDR') {
          pinLabel = pin === '1' ? 'Lead 1 · Photocell Terminal' : 'Lead 2 · Photocell Terminal';
        } else if (comp?.type === 'PUSHBUTTON') {
          pinLabel = `Terminal ${pin} · SPST Momentary Contact`;
        } else if (
          comp?.type?.startsWith('FUSE') ||
          comp?.type?.startsWith('PPTC') ||
          comp?.type?.startsWith('TVS') ||
          comp?.type?.startsWith('MOV') ||
          comp?.type?.startsWith('GDT') ||
          comp?.type?.startsWith('ESD') ||
          comp?.type?.startsWith('TCO') ||
          comp?.type?.startsWith('INRUSH') ||
          comp?.type?.startsWith('EFUSE') ||
          comp?.type?.startsWith('CROWBAR') ||
          comp?.type?.startsWith('SPD') ||
          comp?.templateId?.startsWith('prot_')
        ) {
          pinLabel = pin === '1' ? 'Lead 1 · Protection Terminal' : 'Lead 2 · Protection Terminal';
        } else if (
          comp?.type?.startsWith('CONTACTOR') ||
          comp?.type?.startsWith('STARTER') ||
          comp?.type?.startsWith('SOFTSTARTER') ||
          comp?.type?.startsWith('VFD') ||
          comp?.type?.startsWith('ISOLATOR') ||
          comp?.type?.startsWith('CHANGEOVER') ||
          comp?.type?.startsWith('ATS') ||
          comp?.type?.startsWith('CAM_SWITCH') ||
          comp?.type?.startsWith('SAFETY_') ||
          comp?.templateId?.startsWith('swg_')
        ) {
          pinLabel = pin.toLowerCase().includes('a1')
            ? 'Coil Terminal A1 (+)'
            : pin.toLowerCase().includes('a2')
            ? 'Coil Terminal A2 (-)'
            : `Terminal ${pin} · Power / Auxiliary Contact`;
        } else if (
          comp?.type?.startsWith('METER_') ||
          comp?.templateId?.startsWith('meas_')
        ) {
          pinLabel = pin === 'pos'
            ? 'Terminal (+) / Input / High'
            : pin === 'neg'
            ? 'Terminal (-) / COM / Ground'
            : pin === 'aux'
            ? 'Terminal (Aux / Current / CT)'
            : pin === 'gnd'
            ? 'Ground / Protective Earth'
            : `Terminal ${pin} · Instrument Port`;
        } else if (
          comp?.type?.startsWith('MOTOR_') ||
          comp?.type?.startsWith('STEPPER_') ||
          comp?.type?.startsWith('SERVO_') ||
          comp?.type?.startsWith('GEAR_MOTOR') ||
          comp?.type?.startsWith('BRAKE_MOTOR') ||
          comp?.type?.startsWith('DRIVE_') ||
          comp?.templateId?.startsWith('mot_')
        ) {
          pinLabel = pin === 'u'
            ? 'Phase U / Line 1 (Stator Terminal)'
            : pin === 'v'
            ? 'Phase V / Line 2 (Stator Terminal)'
            : pin === 'w'
            ? 'Phase W / Line 3 (Stator Terminal)'
            : pin === 'pe'
            ? 'Protective Earth / Motor Chassis Ground'
            : pin === 'pos'
            ? 'Armature Terminal (+) / DC+'
            : pin === 'neg'
            ? 'Armature Terminal (-) / DC-'
            : pin === 'a_pos'
            ? 'Phase A+ / Stepper Coil A1'
            : pin === 'a_neg'
            ? 'Phase A- / Stepper Coil A2'
            : pin === 'b_pos'
            ? 'Phase B+ / Stepper Coil B1'
            : pin === 'b_neg'
            ? 'Phase B- / Stepper Coil B2'
            : pin === 'fb_p'
            ? 'Feedback (+) / Encoder Optical Channel'
            : pin === 'fb_n'
            ? 'Feedback (-) / Encoder Reference'
            : pin === 'brk_p'
            ? 'Brake Coil (+) / Holding Solenoid'
            : pin === 'brk_n'
            ? 'Brake Coil (-) / Holding Solenoid'
            : `Terminal ${pin} · Motor Drive Port`;
        }

        // 2. Resolve Breadboard Hole Placement:
        const pinPos = getPinWorld3D(hoveredPinInfo.compId, hoveredPinInfo.pinName);
        const nearestHole = findNearestHole830(pinPos.x, pinPos.z);
        const seatedHoleName = nearestHole && Math.abs(pinPos.x) <= 85 && Math.abs(pinPos.z) <= 26
          ? nearestHole.name
          : null;

        // 3. Resolve Live Electrical State (Voltage & Current):
        let liveState = isSimulating ? 'HIGH-Z / Floating' : 'Standby / Simulation Paused';
        let stateColor = 'text-slate-400';
        let bgPulse = 'bg-slate-400';

        if (pLower.includes('gnd') || pLower === '-' || pLower === 'cathode' || (pin === '1' && comp?.type === 'TIMER_555')) {
          liveState = 'LOW 0.00V (Ground Reference)';
          stateColor = 'text-cyan-400';
          bgPulse = 'bg-cyan-400';
        } else if (pLower.includes('vcc') || pLower.includes('5v') || (pin === '8' && comp?.type === 'TIMER_555') || (pLower === '+' && comp?.type?.includes('BAT'))) {
          const v = simState?.voltage && simState.voltage > 0 ? simState.voltage : 9.0;
          liveState = `HIGH ${v.toFixed(2)}V (Active Power Rail)`;
          stateColor = 'text-emerald-400';
          bgPulse = 'bg-emerald-400';
        } else if (pLower === '3v3') {
          liveState = 'HIGH 3.30V (Regulated 3V3 Rail)';
          stateColor = 'text-emerald-400';
          bgPulse = 'bg-emerald-400';
        } else if (simState && isSimulating) {
          const v = simState.voltage ?? 0;
          const i = Math.abs(simState.current ?? 0) * 1000;
          if (comp?.type === 'CAPACITOR' || comp?.type === 'CAPACITOR_ELECTROLYTIC') {
            liveState = `CHARGED ${v.toFixed(2)}V · Exponential Ramp`;
            stateColor = v >= 3.0 ? 'text-emerald-400' : 'text-amber-400';
            bgPulse = v >= 3.0 ? 'bg-emerald-400' : 'bg-amber-400';
          } else if (v > 2.0) {
            liveState = `HIGH ${v.toFixed(2)}V | ${i.toFixed(1)} mA`;
            stateColor = 'text-emerald-400';
            bgPulse = 'bg-emerald-400';
          } else if (v > 0.05) {
            liveState = `ACTIVE ${v.toFixed(2)}V | ${i.toFixed(1)} mA`;
            stateColor = 'text-amber-400';
            bgPulse = 'bg-amber-400';
          } else {
            liveState = `LOW ${v.toFixed(2)}V | 0.0 mA`;
            stateColor = 'text-slate-300';
            bgPulse = 'bg-slate-300';
          }
        }

        // Find connected wires to this exact pin
        const connectedWires = wires3d.filter(
          (w) =>
            (w.fromPin.compId === hoveredPinInfo.compId && w.fromPin.pinId === hoveredPinInfo.pinName) ||
            (w.toPin.compId === hoveredPinInfo.compId && w.toPin.pinId === hoveredPinInfo.pinName)
        );

        return (
          <div className="absolute top-16 right-4 sm:right-6 bg-slate-900/98 border border-cyan-400/90 rounded-2xl px-5 py-4 text-xs font-mono text-white pointer-events-none z-30 shadow-2xl flex flex-col gap-2.5 backdrop-blur-md animate-in fade-in slide-in-from-right-3 duration-150 w-80 sm:w-96">
            {/* Header: Component Name + Tier / Type Pill */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 truncate">
                <span className={`w-3 h-3 rounded-full ${bgPulse} animate-pulse shrink-0 ring-2 ring-white/10`} />
                <span className="text-white font-bold text-sm truncate">
                  {comp?.label || hoveredPinInfo.compId}
                </span>
              </div>
              <span className="text-[11px] text-cyan-300 uppercase font-semibold px-2.5 py-0.5 rounded bg-slate-800 border border-slate-700 shrink-0">
                {comp?.value || comp?.type}
              </span>
            </div>

            {/* Prominent Pin Number & Pin Name Display */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 uppercase font-bold">Pin:</span>
                <span className="text-cyan-200 font-extrabold text-base sm:text-lg bg-cyan-950/90 border border-cyan-500/70 px-3 py-0.5 rounded-lg shadow-sm">
                  {pin}
                </span>
              </div>
              {seatedHoleName && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-950/90 border border-emerald-800/70 px-2.5 py-1 rounded-lg">
                  <span>📍 Hole:</span>
                  <span className="text-emerald-300 font-mono font-bold">{seatedHoleName}</span>
                </div>
              )}
            </div>

            {/* Pin Functional Role */}
            <div className="flex items-start gap-2 text-xs leading-relaxed bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
              <span className="text-slate-400 text-[10px] uppercase font-bold shrink-0 pt-0.5">Func:</span>
              <span className="text-amber-300 font-semibold break-words">{pinLabel}</span>
            </div>

            {/* Live Electrical MNA Solver State */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-xs">
              <span className={`font-semibold ${stateColor}`}>
                ⚡ {liveState}
              </span>
              {connectedWires.length > 0 && (
                <span className="text-[11px] text-cyan-300 font-mono flex items-center gap-1 shrink-0 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60">
                  <span>🔗</span> {connectedWires.length} net wire{connectedWires.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Breadboard Hole Hover Overlay */}
      {hoveredHole && !hoveredPinInfo && (
        <div className="absolute top-16 right-4 bg-slate-900/98 border border-cyan-400/90 rounded-xl px-3.5 py-2 text-xs font-mono text-cyan-300 pointer-events-none z-20 shadow-xl backdrop-blur-md animate-in fade-in duration-100 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse ring-2 ring-cyan-400/30" />
          <span className="font-bold text-white text-xs">Tie-Point: {hoveredHole.name}</span>
          <span className="text-[10px] text-slate-300 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
            {hoveredHole.tieGroup}
          </span>
        </div>
      )}

      {/* 3D CAD Right-Click & Mobile Long-Press Compact Context Menu (3D Studio Actions Only) */}
      {contextMenu3D && (() => {
        const menuW = 180;
        const menuH = contextMenu3D.type === 'component' ? 190 : contextMenu3D.type === 'wire' ? 165 : 215;
        const left = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerWidth - menuW - 8, contextMenu3D.x)) : contextMenu3D.x;
        const top = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerHeight - menuH - 8, contextMenu3D.y)) : contextMenu3D.y;
        const targetComp = contextMenu3D.compId ? components3d.find((c) => c.id === contextMenu3D.compId) : undefined;
        const targetWire = contextMenu3D.wireId ? wires3d.find((w) => w.id === contextMenu3D.wireId) : undefined;

        return (
          <div
            data-testid="3d-context-menu"
            className="fixed bg-[#0B1528]/98 border border-cyan-500/70 rounded-lg shadow-2xl p-1 z-50 font-mono text-[11px] text-slate-200 space-y-0.5 w-44 backdrop-blur-md"
            style={{ left: `${left}px`, top: `${top}px` }}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {contextMenu3D.type === 'component' && targetComp && (
              <>
                <div className="px-2 py-0.5 text-[10px] text-cyan-300 uppercase border-b border-slate-800 font-bold truncate flex items-center justify-between gap-1">
                  <span className="truncate">{targetComp.label || targetComp.type}</span>
                  <span className="text-[9px] text-slate-400 shrink-0">{targetComp.rotY || 0}°</span>
                </div>
                <button
                  onClick={() => {
                    onDragStart3D?.();
                    onUpdateComponent3D(snapComponentToSurface(targetComp, hasBreadboard, breadboardCount));
                    toast.success(`Dropped ${targetComp.label} to surface`);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownToLine className="w-3 h-3 text-cyan-400" />
                  <span>Snap</span>
                </button>
                <button
                  onClick={() => {
                    if (onMirrorComponent) {
                      onMirrorComponent(targetComp.id);
                    } else {
                      onDragStart3D?.();
                      onUpdateComponent3D(flipComponent3D(targetComp));
                    }
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <FlipHorizontal className="w-3 h-3 text-amber-400" />
                  <span>Flip [F]</span>
                </button>
                <button
                  onClick={() => {
                    onDragStart3D?.();
                    const updated = applyYawRotation(targetComp, 45);
                    onUpdateComponent3D(updated);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3 text-cyan-400" />
                  <span>+45° Yaw [R]</span>
                </button>
                <button
                  onClick={() => {
                    onDragStart3D?.();
                    const reset = resetComponentOrientation(targetComp);
                    const seatedY = computeComponentGroundElevation(reset.type, reset.x3d, reset.z3d, hasBreadboard, 0, breadboardCount, reset);
                    onUpdateComponent3D({ ...reset, y3d: seatedY });
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-slate-300" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={() => {
                    onDeleteComponent3D(targetComp.id);
                    onSelectComponent(null);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-rose-950 text-rose-400 hover:text-rose-300 rounded flex items-center gap-1.5 border-t border-slate-800 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete [Del]</span>
                </button>
              </>
            )}

            {contextMenu3D.type === 'wire' && targetWire && (
              <>
                <div className="px-2 py-0.5 text-[10px] text-amber-400 uppercase border-b border-slate-800 font-bold truncate">
                  {targetWire.fromPin.pinId} ➔ {targetWire.toPin.pinId}
                </div>
                <div className="px-2 py-1 flex items-center justify-between gap-1">
                  {['#EF4444', '#3B82F6', '#10B981', '#EAB308', '#1E293B', '#F8FAFC'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() => {
                        onUpdateWire3D({ ...targetWire, color: hex });
                        setContextMenu3D(null);
                      }}
                      className="w-3.5 h-3.5 rounded-full border border-slate-600 hover:scale-125 transition-transform cursor-pointer"
                      style={{ backgroundColor: hex }}
                      title={`Wire Color ${hex}`}
                    />
                  ))}
                </div>
                <button
                  onClick={() => {
                    setEditingWireEndpoint({ wireId: targetWire.id, end: 'from' });
                    toast.info(`Click any breadboard hole to move Start pin [${targetWire.fromPin.pinId}]`);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 text-amber-300 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Cable className="w-3 h-3" />
                  <span>Move Start</span>
                </button>
                <button
                  onClick={() => {
                    setEditingWireEndpoint({ wireId: targetWire.id, end: 'to' });
                    toast.info(`Click any breadboard hole to move End pin [${targetWire.toPin.pinId}]`);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 text-amber-300 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Cable className="w-3 h-3" />
                  <span>Move End</span>
                </button>
                <button
                  onClick={() => {
                    onDeleteWire3D(targetWire.id);
                    onSelectWire(null);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-rose-950 text-rose-400 hover:text-rose-300 rounded flex items-center gap-1.5 border-t border-slate-800 cursor-pointer"
                >
                  <Unplug className="w-3 h-3" />
                  <span>Disconnect</span>
                </button>
              </>
            )}

            {contextMenu3D.type === 'canvas' && (
              <>
                <div className="px-2 py-0.5 text-[10px] text-slate-400 uppercase border-b border-slate-800 font-bold">
                  3D Studio Tools
                </div>
                <button
                  onClick={() => {
                    setToolMode3D('inspect');
                    setActiveWireStart(null);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <MousePointer className="w-3 h-3 text-cyan-400" />
                  <span>Inspect (V)</span>
                </button>
                <button
                  onClick={() => {
                    setToolMode3D('wire');
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Cable className="w-3 h-3 text-amber-400" />
                  <span>Wire (W)</span>
                </button>
                <button
                  onClick={() => {
                    setIsPanMode((v) => !v);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Hand className="w-3 h-3 text-amber-300" />
                  <span>{isPanMode ? 'Orbit Mode (H)' : 'Pan Tool (H)'}</span>
                </button>
                <button
                  onClick={() => {
                    setShowPinLabels((v) => !v);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Tag className="w-3 h-3 text-cyan-400" />
                  <span>Labels [L]</span>
                </button>
                <button
                  onClick={() => {
                    setCameraView('iso');
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3 h-3 text-cyan-400" />
                  <span>Iso (3D)</span>
                </button>
                <button
                  onClick={() => {
                    resetCamera();
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-slate-300" />
                  <span>Reset View</span>
                </button>
                <button
                  onClick={() => {
                    setIsAddDrawerOpen(true);
                    setContextMenu3D(null);
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-slate-800 text-emerald-400 rounded flex items-center gap-1.5 border-t border-slate-800 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>+ Add 3D Part</span>
                </button>
              </>
            )}
          </div>
        );
      })()}
    </div>
  );
}
