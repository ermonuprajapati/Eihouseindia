'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { McuGpioMap, resolveMcuLedState } from './mcu-led-utils';

export interface Stm32BluePill_3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  isSelected?: boolean;
  isUsbPlugged?: boolean;
  onToggleUsb?: () => void;
  isPowered?: boolean;
  isSimulating?: boolean;
  gpioStates?: McuGpioMap;
  txActive?: boolean;
  rxActive?: boolean;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  hideExternalCables?: boolean;
  isPcbAssemblyMode?: boolean;
  usbConnected?: boolean;
}

export const STM32_BLUEPILL_PINS: {
  name: string;
  localPos: [number, number, number];
  voltage: string;
  type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST';
  description: string;
}[] = [
  // Top Row (20 pins along Z = -7.62)
  { name: 'B12', localPos: [-24.13, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB12 / SPI2_NSS / I2C2_SMBA' },
  { name: 'B13', localPos: [-21.59, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB13 / SPI2_SCK' },
  { name: 'B14', localPos: [-19.05, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB14 / SPI2_MISO' },
  { name: 'B15', localPos: [-16.51, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB15 / SPI2_MOSI' },
  { name: 'A8', localPos: [-13.97, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'PWM', description: 'PA8 / TIM1_CH1 / MCO' },
  { name: 'A9', localPos: [-11.43, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'UART', description: 'PA9 / USART1_TX / TIM1_CH2' },
  { name: 'A10', localPos: [-8.89, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'UART', description: 'PA10 / USART1_RX / TIM1_CH3' },
  { name: 'A11', localPos: [-6.35, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'PWM', description: 'PA11 / USB_DM / TIM1_CH4' },
  { name: 'A12', localPos: [-3.81, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'GPIO', description: 'PA12 / USB_DP / TIM1_ETR' },
  { name: 'A15', localPos: [-1.27, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PA15 / JTDI / SPI1_NSS' },
  { name: 'B3', localPos: [1.27, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB3 / JTDO / SPI1_SCK' },
  { name: 'B4', localPos: [3.81, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'SPI', description: 'PB4 / JNTRST / SPI1_MISO' },
  { name: 'B5', localPos: [6.35, -2.5, -7.62], voltage: '3.3V', type: 'SPI', description: 'PB5 / I2C1_SMBA / SPI1_MOSI' },
  { name: 'B6', localPos: [8.89, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB6 / I2C1_SCL / TIM4_CH1' },
  { name: 'B7', localPos: [11.43, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB7 / I2C1_SDA / TIM4_CH2' },
  { name: 'B8', localPos: [13.97, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB8 / TIM4_CH3 / I2C1_SCL' },
  { name: 'B9', localPos: [16.51, -2.5, -7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB9 / TIM4_CH4 / I2C1_SDA' },
  { name: '5V', localPos: [19.05, -2.5, -7.62], voltage: '5V', type: 'PWR', description: '5V External / USB Input' },
  { name: 'GND_1', localPos: [21.59, -2.5, -7.62], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: '3V3_1', localPos: [24.13, -2.5, -7.62], voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Output' },

  // Bottom Row (20 pins along Z = 7.62: from Micro-USB at -24.13 to SWD Header at +24.13)
  { name: 'VBAT', localPos: [-24.13, -2.5, 7.62], voltage: '1.8-3.6V', type: 'PWR', description: 'RTC Backup Battery Rail' },
  { name: 'C13', localPos: [-21.59, -2.5, 7.62], voltage: '3.3V', type: 'GPIO', description: 'PC13 / TAMPER / Onboard Green LED' },
  { name: 'C14', localPos: [-19.05, -2.5, 7.62], voltage: '3.3V', type: 'GPIO', description: 'PC14 / OSC32_IN' },
  { name: 'C15', localPos: [-16.51, -2.5, 7.62], voltage: '3.3V', type: 'GPIO', description: 'PC15 / OSC32_OUT' },
  { name: 'A0', localPos: [-13.97, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA0 / ADC12_IN0 / WKUP' },
  { name: 'A1', localPos: [-11.43, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA1 / ADC12_IN1 / TIM2_CH2' },
  { name: 'A2', localPos: [-8.89, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA2 / ADC12_IN2 / USART2_TX' },
  { name: 'A3', localPos: [-6.35, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA3 / ADC12_IN3 / USART2_RX' },
  { name: 'A4', localPos: [-3.81, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA4 / ADC12_IN4 / SPI1_NSS' },
  { name: 'A5', localPos: [-1.27, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA5 / ADC12_IN5 / SPI1_SCK' },
  { name: 'A6', localPos: [1.27, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA6 / ADC12_IN6 / SPI1_MISO' },
  { name: 'A7', localPos: [3.81, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PA7 / ADC12_IN7 / SPI1_MOSI' },
  { name: 'B0', localPos: [6.35, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PB0 / ADC12_IN8 / TIM3_CH3' },
  { name: 'B1', localPos: [8.89, -2.5, 7.62], voltage: '3.3V', type: 'ADC', description: 'PB1 / ADC12_IN9 / TIM3_CH4' },
  { name: 'B10', localPos: [11.43, -2.5, 7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB10 / I2C2_SCL / USART3_TX' },
  { name: 'B11', localPos: [13.97, -2.5, 7.62], voltage: '3.3V (5V tol)', type: 'I2C', description: 'PB11 / I2C2_SDA / USART3_RX' },
  { name: 'RESET', localPos: [16.51, -2.5, 7.62], voltage: '3.3V', type: 'RST', description: 'NRST / Master Reset' },
  { name: '3V3_2', localPos: [19.05, -2.5, 7.62], voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Output' },
  { name: 'GND_2', localPos: [21.59, -2.5, 7.62], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GND_3', localPos: [24.13, -2.5, 7.62], voltage: '0V', type: 'GND', description: 'Ground' },
];

export function Stm32BluePill_3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isSelected = false,
  isUsbPlugged = true,
  onToggleUsb,
  isPowered = true,
  isSimulating = false,
  gpioStates,
  txActive = false,
  rxActive = false,
  onPinClick,
  hoveredPin,
  onHoverPin,
  hideExternalCables = false,
  isPcbAssemblyMode = false,
  usbConnected,
}: Stm32BluePill_3DProps) {
  const [usbHovered, setUsbHovered] = useState(false);
  const suppressExternalCables = hideExternalCables || isPcbAssemblyMode || usbConnected === false;

  const materials = useMemo(() => {
    return {
      pcb: new THREE.MeshStandardMaterial({
        color: isSelected ? '#0284C7' : '#0369A1', // Deep Blue Pill blue
        roughness: 0.35,
        metalness: 0.1,
      }),
      usbMetal: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.9,
        roughness: 0.2,
      }),
      usbCablePvc: new THREE.MeshStandardMaterial({
        color: usbHovered ? '#38BDF8' : '#1E293B',
        roughness: 0.4,
      }),
      icPlastic: new THREE.MeshStandardMaterial({
        color: '#18181B',
        roughness: 0.5,
      }),
      crystalCan: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.1,
      }),
      jumperYellow: new THREE.MeshStandardMaterial({
        color: '#EAB308',
        roughness: 0.4,
      }),
      pinSilver: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.88,
        roughness: 0.2,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
      ledRedActive: new THREE.MeshStandardMaterial({
        color: '#EF4444',
        emissive: new THREE.Color('#EF4444'),
        emissiveIntensity: 2.2,
      }),
      ledGreenActive: new THREE.MeshStandardMaterial({
        color: '#22C55E',
        emissive: new THREE.Color('#22C55E'),
        emissiveIntensity: 2.2,
      }),
      ledInactive: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.8,
      }),
    };
  }, [isSelected, usbHovered]);

  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 1024, 512);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Board branding
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('STM32F103C8T6', 512, 180);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ARM Cortex-M3 (Blue Pill)', 512, 220);

    // Pin header silkscreen labels (20 top, 20 bottom) - USB at Left, SWD at Right
    ctx.font = 'bold 16px monospace';
    const topLabels = ['B12', 'B13', 'B14', 'B15', 'A8', 'A9', 'A10', 'A11', 'A12', 'A15', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', '5V', 'GND', '3V3'];
    const btmLabels = ['VBAT', 'C13', 'C14', 'C15', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'B0', 'B1', 'B10', 'B11', 'RST', '3V3', 'GND', 'GND'];

    const stepX = 960 / 19;
    topLabels.forEach((lbl, i) => {
      ctx.fillText(lbl, 32 + i * stepX, 40);
    });
    btmLabels.forEach((lbl, i) => {
      ctx.fillText(lbl, 32 + i * stepX, 472);
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      silkscreenTexture?.dispose();
    };
  }, [materials, silkscreenTexture]);

  const activePowered = !suppressExternalCables && isPowered && isUsbPlugged;
  const ledState = resolveMcuLedState({
    isPowered: activePowered,
    isSimulating,
    gpioStates,
    pinKeys: ['PC13', 'C13'],
    activeLow: true,
    txActive,
    rxActive,
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Selection Glow */}
      {isSelected && (
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[56, 1, 25]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
      )}

      {/* Main PCB Substrate (53.34mm x 22.86mm x 1.6mm) */}
      <mesh position={[0, 0.8, 0]} material={materials.pcb} castShadow receiveShadow>
        <boxGeometry args={[53.34, 1.6, 22.86]} />
      </mesh>

      {/* High-Resolution Silkscreen Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[52.8, 22.4]} />
          <meshBasicMaterial map={silkscreenTexture} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      )}

      {/* Micro-USB Port on Left Edge with Inner Receptacle Detail */}
      <mesh
        position={[-26.0, 2.6, 0]}
        material={materials.usbMetal}
        castShadow
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onToggleUsb?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setUsbHovered(true);
        }}
        onPointerOut={() => setUsbHovered(false)}
      >
        <boxGeometry args={[6.5, 3.2, 7.8]} />
      </mesh>
      <mesh position={[-29.3, 2.6, 0]}>
        <boxGeometry args={[0.2, 1.6, 5.8]} />
        <meshBasicMaterial color="#0B0F19" />
      </mesh>

      {/* STM32F103C8T6 LQFP-48 IC in Center (7mm x 7mm body) */}
      <group position={[0, 2.2, 0]}>
        <mesh material={materials.icPlastic} castShadow>
          <boxGeometry args={[8.0, 1.6, 8.0]} />
        </mesh>
        {/* Pin 1 indentation dot */}
        <mesh position={[-3.0, 0.85, -3.0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.1, 12]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        {/* Fine silver gull-wing lead fringes */}
        {[-3.2, 3.2].map((x, i) => (
          <mesh key={`lead-x-${i}`} position={[x, -0.4, 0]} material={materials.pinSilver}>
            <boxGeometry args={[1.6, 0.3, 7.4]} />
          </mesh>
        ))}
        {[-3.2, 3.2].map((z, i) => (
          <mesh key={`lead-z-${i}`} position={[0, -0.4, z]} material={materials.pinSilver}>
            <boxGeometry args={[7.4, 0.3, 1.6]} />
          </mesh>
        ))}
      </group>

      {/* 8.000 MHz Crystal Oscillator Can */}
      <mesh position={[-10.0, 2.8, -1.5]} rotation={[0, 0, Math.PI / 2]} material={materials.crystalCan}>
        <cylinderGeometry args={[1.8, 1.8, 9.0, 16]} />
      </mesh>

      {/* 32.768 kHz RTC Watch Crystal Cylinder */}
      <mesh position={[-9.0, 2.0, 4.0]} rotation={[0, 0, Math.PI / 2]} material={materials.crystalCan}>
        <cylinderGeometry args={[0.8, 0.8, 6.0, 12]} />
      </mesh>

      {/* Dual Yellow Boot Jumpers (BOOT0 and BOOT1) */}
      <group position={[10, 2.6, -1.8]}>
        {[-1.5, 1.5].map((z, idx) => (
          <group key={`jumper-${idx}`} position={[0, 0, z]}>
            {/* Header pins */}
            {[-1.8, 0, 1.8].map((x, pIdx) => (
              <mesh key={`jp-${pIdx}`} position={[x, 0.5, 0]} material={materials.pinSilver}>
                <cylinderGeometry args={[0.3, 0.3, 2.4, 8]} />
              </mesh>
            ))}
            {/* Yellow plastic shunt jumper cap */}
            <mesh position={[-0.9, 1.2, 0]} material={materials.jumperYellow}>
              <boxGeometry args={[2.8, 2.6, 2.0]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Red Tactile Reset Pushbutton */}
      <group position={[-18.5, 2.2, 0]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[4.0, 1.4, 4.0]} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 0.8, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.4} />
        </mesh>
      </group>

      {/* Status LEDs */}
      {/* 1. Red Power LED */}
      <mesh position={[-14, 2.0, -3.5]} material={ledState.pwrLedOn ? materials.ledRedActive : materials.ledInactive}>
        <boxGeometry args={[1.2, 0.6, 0.8]} />
      </mesh>
      {ledState.pwrLedOn && (
        <pointLight position={[-14, 3.0, -3.5]} color="#EF4444" intensity={1.5} distance={15} />
      )}

      {/* 2. Green User LED (PC13, Active-Low) — driven strictly by PC13 firmware state */}
      <mesh position={[-14, 2.0, 3.5]} material={ledState.userLedOn ? materials.ledGreenActive : materials.ledInactive}>
        <boxGeometry args={[1.2, 0.6, 0.8]} />
      </mesh>
      {ledState.userLedOn && (
        <pointLight position={[-14, 3.0, 3.5]} color="#22C55E" intensity={1.2 * ledState.userLedBrightness} distance={15} />
      )}

      {/* SWD 4-pin Debug Header on Right Edge */}
      <group position={[24.0, 2.4, 0]}>
        {[-3.81, -1.27, 1.27, 3.81].map((z, idx) => (
          <mesh key={`swd-${idx}`} position={[0, 0, z]} material={materials.pinSilver}>
            <cylinderGeometry args={[0.32, 0.32, 3.5, 8]} />
          </mesh>
        ))}
      </group>

      {/* 40 Male DIP Header Pins */}
      {STM32_BLUEPILL_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={pin.localPos}>
            <mesh position={[0, 3.0, 0]}>
              <boxGeometry args={[2.3, 2.2, 2.3]} />
              <meshStandardMaterial color="#0F172A" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0]} material={isHovered ? materials.pinHover : materials.pinSilver}>
              <boxGeometry args={[0.64, 7.5, 0.64]} />
            </mesh>
            <mesh position={[0, 3.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.35, 1.1, 16]} />
              <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.2} side={THREE.DoubleSide} />
            </mesh>

            {/* Click & Hover Target */}
            <mesh
              position={[0, 2.5, 0]}
              renderOrder={100}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                const worldPos = new THREE.Vector3();
                e.object.getWorldPosition(worldPos);
                onPinClick?.(pin.name, worldPos);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverPin?.(pin.name);
              }}
              onPointerOut={() => onHoverPin?.(null)}
            >
              <boxGeometry args={[2.4, 6.0, 2.4]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
