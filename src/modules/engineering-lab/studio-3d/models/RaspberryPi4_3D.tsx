'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { McuGpioMap, resolveMcuLedState } from './mcu-led-utils';

export interface RaspberryPi4_3DProps {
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

export const RPI4_PINS: {
  name: string;
  pinNumber: number;
  localPos: [number, number, number];
  voltage: string;
  type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST';
  description: string;
}[] = [
  // Pin 1 (3V3) to Pin 39 (GND) - Inner Row (Z = -22.5)
  { name: '3V3_1', pinNumber: 1, localPos: [-32.0, 5.0, -22.5], voltage: '3.3V', type: 'PWR', description: '3.3V Power Rail (Pin 1)' },
  { name: 'GPIO2', pinNumber: 3, localPos: [-29.46, 5.0, -22.5], voltage: '3.3V', type: 'I2C', description: 'GPIO2 / I2C1_SDA' },
  { name: 'GPIO3', pinNumber: 5, localPos: [-26.92, 5.0, -22.5], voltage: '3.3V', type: 'I2C', description: 'GPIO3 / I2C1_SCL' },
  { name: 'GPIO4', pinNumber: 7, localPos: [-24.38, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO4 / GPCLK0' },
  { name: 'GND_1', pinNumber: 9, localPos: [-21.84, 5.0, -22.5], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO17', pinNumber: 11, localPos: [-19.3, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO17' },
  { name: 'GPIO27', pinNumber: 13, localPos: [-16.76, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO27' },
  { name: 'GPIO22', pinNumber: 15, localPos: [-14.22, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO22' },
  { name: '3V3_2', pinNumber: 17, localPos: [-11.68, 5.0, -22.5], voltage: '3.3V', type: 'PWR', description: '3.3V Power Rail' },
  { name: 'GPIO10', pinNumber: 19, localPos: [-9.14, 5.0, -22.5], voltage: '3.3V', type: 'SPI', description: 'GPIO10 / SPI0_MOSI' },
  { name: 'GPIO9', pinNumber: 21, localPos: [-6.6, 5.0, -22.5], voltage: '3.3V', type: 'SPI', description: 'GPIO9 / SPI0_MISO' },
  { name: 'GPIO11', pinNumber: 23, localPos: [-4.06, 5.0, -22.5], voltage: '3.3V', type: 'SPI', description: 'GPIO11 / SPI0_SCLK' },
  { name: 'GND_2', pinNumber: 25, localPos: [-1.52, 5.0, -22.5], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'ID_SD', pinNumber: 27, localPos: [1.02, 5.0, -22.5], voltage: '3.3V', type: 'I2C', description: 'ID_SD / HAT EEPROM I2C' },
  { name: 'GPIO5', pinNumber: 29, localPos: [3.56, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO5' },
  { name: 'GPIO6', pinNumber: 31, localPos: [6.1, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO6' },
  { name: 'GPIO13', pinNumber: 33, localPos: [8.64, 5.0, -22.5], voltage: '3.3V', type: 'PWM', description: 'GPIO13 / PWM1' },
  { name: 'GPIO19', pinNumber: 35, localPos: [11.18, 5.0, -22.5], voltage: '3.3V', type: 'PWM', description: 'GPIO19 / PCM_FS / PWM1' },
  { name: 'GPIO26', pinNumber: 37, localPos: [13.72, 5.0, -22.5], voltage: '3.3V', type: 'GPIO', description: 'GPIO26' },
  { name: 'GND_3', pinNumber: 39, localPos: [16.26, 5.0, -22.5], voltage: '0V', type: 'GND', description: 'Ground' },

  // Pin 2 (5V) to Pin 40 (GPIO21) - Outer Row (Z = -25.04)
  { name: '5V_1', pinNumber: 2, localPos: [-32.0, 5.0, -25.04], voltage: '5V', type: 'PWR', description: '5V Power Rail (Pin 2)' },
  { name: '5V_2', pinNumber: 4, localPos: [-29.46, 5.0, -25.04], voltage: '5V', type: 'PWR', description: '5V Power Rail (Pin 4)' },
  { name: 'GND_4', pinNumber: 6, localPos: [-26.92, 5.0, -25.04], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO14', pinNumber: 8, localPos: [-24.38, 5.0, -25.04], voltage: '3.3V', type: 'UART', description: 'GPIO14 / UART0_TXD' },
  { name: 'GPIO15', pinNumber: 10, localPos: [-21.84, 5.0, -25.04], voltage: '3.3V', type: 'UART', description: 'GPIO15 / UART0_RXD' },
  { name: 'GPIO18', pinNumber: 12, localPos: [-19.3, 5.0, -25.04], voltage: '3.3V', type: 'PWM', description: 'GPIO18 / PWM0 / PCM_CLK' },
  { name: 'GND_5', pinNumber: 14, localPos: [-16.76, 5.0, -25.04], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO23', pinNumber: 16, localPos: [-14.22, 5.0, -25.04], voltage: '3.3V', type: 'GPIO', description: 'GPIO23' },
  { name: 'GPIO24', pinNumber: 18, localPos: [-11.68, 5.0, -25.04], voltage: '3.3V', type: 'GPIO', description: 'GPIO24' },
  { name: 'GND_6', pinNumber: 20, localPos: [-9.14, 5.0, -25.04], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO25', pinNumber: 22, localPos: [-6.6, 5.0, -25.04], voltage: '3.3V', type: 'GPIO', description: 'GPIO25' },
  { name: 'GPIO8', pinNumber: 24, localPos: [-4.06, 5.0, -25.04], voltage: '3.3V', type: 'SPI', description: 'GPIO8 / SPI0_CE0' },
  { name: 'GPIO7', pinNumber: 26, localPos: [-1.52, 5.0, -25.04], voltage: '3.3V', type: 'SPI', description: 'GPIO7 / SPI0_CE1' },
  { name: 'ID_SC', pinNumber: 28, localPos: [1.02, 5.0, -25.04], voltage: '3.3V', type: 'I2C', description: 'ID_SC / HAT EEPROM I2C' },
  { name: 'GND_7', pinNumber: 30, localPos: [3.56, 5.0, -25.04], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO12', pinNumber: 32, localPos: [6.1, 5.0, -25.04], voltage: '3.3V', type: 'PWM', description: 'GPIO12 / PWM0' },
  { name: 'GND_8', pinNumber: 34, localPos: [8.64, 5.0, -25.04], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'GPIO16', pinNumber: 36, localPos: [11.18, 5.0, -25.04], voltage: '3.3V', type: 'GPIO', description: 'GPIO16' },
  { name: 'GPIO20', pinNumber: 38, localPos: [13.72, 5.0, -25.04], voltage: '3.3V', type: 'SPI', description: 'GPIO20 / PCM_DIN / SPI1_MOSI' },
  { name: 'GPIO21', pinNumber: 40, localPos: [16.26, 5.0, -25.04], voltage: '3.3V', type: 'SPI', description: 'GPIO21 / PCM_DOUT / SPI1_SCLK' },
];

export function RaspberryPi4_3D({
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
}: RaspberryPi4_3DProps) {
  const [usbHovered, setUsbHovered] = useState(false);
  const suppressExternalCables = hideExternalCables || isPcbAssemblyMode || usbConnected === false;

  const materials = useMemo(() => {
    return {
      pcb: new THREE.MeshStandardMaterial({
        color: isSelected ? '#15803D' : '#14532D', // Authentic Raspberry Pi Forest Green
        roughness: 0.35,
        metalness: 0.1,
      }),
      socHeatspreader: new THREE.MeshStandardMaterial({
        color: '#E2E8F0', // Shiny silver metal heatspreader for BCM2711
        metalness: 0.95,
        roughness: 0.15,
      }),
      usb3Blue: new THREE.MeshStandardMaterial({
        color: '#0284C7', // USB 3.0 Blue port interior
        roughness: 0.4,
      }),
      usb2Black: new THREE.MeshStandardMaterial({
        color: '#18181B', // USB 2.0 Black port interior
        roughness: 0.5,
      }),
      metalPort: new THREE.MeshStandardMaterial({
        color: '#CBD5E1', // Nickel port shielding
        metalness: 0.9,
        roughness: 0.2,
      }),
      goldPin: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.9,
        roughness: 0.15,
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
      headerBlack: new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.7,
      }),
    };
  }, [isSelected, usbHovered]);

  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 1024, 768);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Board branding
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('Raspberry Pi 4', 450, 360);
    ctx.font = 'bold 24px monospace';
    ctx.fillText('Model B Rev 1.4', 450, 410);

    // Port labels
    ctx.font = 'bold 18px monospace';
    ctx.fillText('USB-C PWR', 140, 710);
    ctx.fillText('HDMI 0', 320, 710);
    ctx.fillText('HDMI 1', 480, 710);
    ctx.fillText('AUDIO', 640, 710);
    ctx.fillText('ETHERNET', 910, 200);
    ctx.fillText('USB 3.0', 910, 440);
    ctx.fillText('USB 2.0', 910, 640);
    ctx.fillText('GPIO [1..40]', 380, 50);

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
    pinKeys: ['GPIO16', '16', 'ACT'],
    txActive,
    rxActive,
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Selection Glow */}
      {isSelected && (
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[88, 1, 59]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
      )}

      {/* Main PCB Substrate (85.0mm x 56.0mm x 1.6mm) */}
      <mesh position={[0, 0.8, 0]} material={materials.pcb} castShadow receiveShadow>
        <boxGeometry args={[85.0, 1.6, 56.0]} />
      </mesh>

      {/* 4 Corner M2.5 Mounting Holes with Annular Ground Rings */}
      {[
        { x: -39.0, z: -24.5 },
        { x: 19.0, z: -24.5 },
        { x: 19.0, z: 24.5 },
        { x: -39.0, z: 24.5 },
      ].map((hole, i) => (
        <group key={`mhole-${i}`} position={[hole.x, 1.61, hole.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.35, 2.5, 20]} />
            <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <cylinderGeometry args={[1.35, 1.35, 1.8, 16]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        </group>
      ))}

      {/* Silkscreen Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[84.4, 55.4]} />
          <meshBasicMaterial map={silkscreenTexture} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      )}

      {/* Broadcom BCM2711 Quad-Core SoC with Silver Heatspreader */}
      <group position={[-10.0, 2.6, 2.0]}>
        <mesh material={materials.socHeatspreader} castShadow>
          <boxGeometry args={[15.0, 2.0, 15.0]} />
        </mesh>
        {/* Laser etched center square */}
        <mesh position={[0, 1.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12.0, 12.0]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.4} />
        </mesh>
      </group>

      {/* LPDDR4 SDRAM Package */}
      <mesh position={[8.0, 2.2, 2.0]} material={materials.headerBlack} castShadow>
        <boxGeometry args={[10.0, 1.2, 10.0]} />
      </mesh>

      {/* USB-C Power In Port on Bottom Edge (Z = 28) */}
      <mesh position={[-30.0, 3.0, 26.5]} material={materials.metalPort} castShadow>
        <boxGeometry args={[9.0, 3.5, 7.5]} />
      </mesh>
      {/* Dual Micro-HDMI Ports */}
      <mesh position={[-14.0, 2.8, 26.5]} material={materials.metalPort} castShadow>
        <boxGeometry args={[7.0, 3.2, 7.0]} />
      </mesh>
      <mesh position={[0.0, 2.8, 26.5]} material={materials.metalPort} castShadow>
        <boxGeometry args={[7.0, 3.2, 7.0]} />
      </mesh>
      {/* 3.5mm 4-Pole AV Audio Jack */}
      <mesh position={[14.0, 3.5, 25.5]} material={materials.headerBlack} castShadow>
        <boxGeometry args={[7.0, 5.0, 11.5]} />
      </mesh>

      {/* Gigabit Ethernet Jack on Right Edge (X = 42.5, Z = -15) */}
      <group position={[38.0, 8.5, -16.0]}>
        <mesh material={materials.metalPort} castShadow>
          <boxGeometry args={[16.0, 14.0, 16.0]} />
        </mesh>
        {/* Recessed RJ45 port entry */}
        <mesh position={[8.1, -1.0, 0]}>
          <boxGeometry args={[0.2, 11.0, 11.0]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>
      </group>

      {/* Dual Stacked USB 3.0 Ports (Blue) on Right Edge (X = 42.5, Z = 3) */}
      <group position={[38.0, 8.5, 2.0]}>
        <mesh material={materials.metalPort} castShadow>
          <boxGeometry args={[17.0, 15.0, 14.5]} />
        </mesh>
        {/* 2 Blue USB 3.0 Port Inserts */}
        {[-3.5, 3.5].map((y, idx) => (
          <mesh key={`u3-${idx}`} position={[8.6, y, 0]} material={materials.usb3Blue}>
            <boxGeometry args={[0.2, 3.0, 12.0]} />
          </mesh>
        ))}
      </group>

      {/* Dual Stacked USB 2.0 Ports (Black) on Right Edge (X = 42.5, Z = 20) */}
      <group position={[38.0, 8.5, 19.5]}>
        <mesh material={materials.metalPort} castShadow>
          <boxGeometry args={[17.0, 15.0, 14.5]} />
        </mesh>
        {/* 2 Black USB 2.0 Port Inserts */}
        {[-3.5, 3.5].map((y, idx) => (
          <mesh key={`u2-${idx}`} position={[8.6, y, 0]} material={materials.usb2Black}>
            <boxGeometry args={[0.2, 3.0, 12.0]} />
          </mesh>
        ))}
      </group>

      {/* 40-Pin Dual-Row GPIO Header Block (Top Edge) */}
      <mesh position={[-7.87, 5.0, -23.77]} material={materials.headerBlack} castShadow>
        <boxGeometry args={[51.0, 8.5, 5.0]} />
      </mesh>

      {/* Power and Activity Status LEDs */}
      {/* 1. Red Power LED */}
      <mesh position={[-38.0, 2.0, 20.0]} material={ledState.pwrLedOn ? materials.ledRedActive : materials.ledInactive}>
        <boxGeometry args={[1.2, 0.6, 0.8]} />
      </mesh>
      {ledState.pwrLedOn && (
        <pointLight position={[-38.0, 3.0, 20.0]} color="#EF4444" intensity={1.5} distance={15} />
      )}
      {/* 2. Green Activity LED */}
      <mesh position={[-36.0, 2.0, 20.0]} material={ledState.userLedOn ? materials.ledGreenActive : materials.ledInactive}>
        <boxGeometry args={[1.2, 0.6, 0.8]} />
      </mesh>
      {ledState.userLedOn && (
        <pointLight position={[-36.0, 3.0, 20.0]} color="#22C55E" intensity={1.2 * ledState.userLedBrightness} distance={15} />
      )}

      {/* 40 Gold GPIO Header Pins */}
      {RPI4_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={pin.localPos}>
            {/* Square gold pin tip extending above header block */}
            <mesh position={[0, 4.5, 0]} material={isHovered ? materials.pinHover : materials.goldPin}>
              <boxGeometry args={[0.64, 4.5, 0.64]} />
            </mesh>

            {/* Click & Hover Target */}
            <mesh
              position={[0, 4.0, 0]}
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
