'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { McuGpioMap, resolveMcuLedState } from './mcu-led-utils';

export interface NodeMcuEsp8266_3DProps {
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

export const NODEMCU_PINS: {
  name: string;
  localPos: [number, number, number];
  voltage: string;
  type: 'GPIO' | 'ADC' | 'PWM' | 'I2C' | 'SPI' | 'UART' | 'PWR' | 'GND' | 'RST';
  description: string;
}[] = [
  // Left Row (15 pins along Z = -11.43: from Micro-USB at -17.78 to ESP-12E Antenna at +17.78)
  { name: 'VIN', localPos: [-17.78, -2.5, -11.43], voltage: '5V', type: 'PWR', description: '5V Power In (from USB/External)' },
  { name: 'GND_2', localPos: [-15.24, -2.5, -11.43], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'RST', localPos: [-12.7, -2.5, -11.43], voltage: '3.3V', type: 'RST', description: 'Active-Low Reset' },
  { name: 'EN', localPos: [-10.16, -2.5, -11.43], voltage: '3.3V', type: 'RST', description: 'CH_PD / Chip Enable' },
  { name: '3V3_1', localPos: [-7.62, -2.5, -11.43], voltage: '3.3V', type: 'PWR', description: '3.3V Regulated Output' },
  { name: 'GND_1', localPos: [-5.08, -2.5, -11.43], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'CLK', localPos: [-2.54, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO6 / SD_CLK' },
  { name: 'SD0', localPos: [0, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO7 / SD_DATA0' },
  { name: 'CMD', localPos: [2.54, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO11 / SD_CMD' },
  { name: 'SD1', localPos: [5.08, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO8 / SD_DATA1' },
  { name: 'SD2', localPos: [7.62, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO9 / SD_DATA2' },
  { name: 'SD3', localPos: [10.16, -2.5, -11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO10 / SD_DATA3' },
  { name: 'RSV2', localPos: [12.7, -2.5, -11.43], voltage: 'NC', type: 'PWR', description: 'Reserved Pin' },
  { name: 'RSV1', localPos: [15.24, -2.5, -11.43], voltage: 'NC', type: 'PWR', description: 'Reserved Pin' },
  { name: 'A0', localPos: [17.78, -2.5, -11.43], voltage: '1.0V Max', type: 'ADC', description: 'TOUT / ADC0 (10-bit 0-1V input)' },

  // Right Row (15 pins along Z = 11.43: from Micro-USB at -17.78 to ESP-12E Antenna at +17.78)
  { name: '3V3_3', localPos: [-17.78, -2.5, 11.43], voltage: '3.3V', type: 'PWR', description: '3.3V Output' },
  { name: 'GND_4', localPos: [-15.24, -2.5, 11.43], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: 'TX', localPos: [-12.7, -2.5, 11.43], voltage: '3.3V', type: 'UART', description: 'GPIO1 / UART0 TXD' },
  { name: 'RX', localPos: [-10.16, -2.5, 11.43], voltage: '3.3V', type: 'UART', description: 'GPIO3 / UART0 RXD' },
  { name: 'D8', localPos: [-7.62, -2.5, 11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO15 / HCS' },
  { name: 'D7', localPos: [-5.08, -2.5, 11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO13 / HMOSI' },
  { name: 'D6', localPos: [-2.54, -2.5, 11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO12 / HMISO' },
  { name: 'D5', localPos: [0, -2.5, 11.43], voltage: '3.3V', type: 'SPI', description: 'GPIO14 / HSCLK' },
  { name: 'GND_3', localPos: [2.54, -2.5, 11.43], voltage: '0V', type: 'GND', description: 'Ground' },
  { name: '3V3_2', localPos: [5.08, -2.5, 11.43], voltage: '3.3V', type: 'PWR', description: '3.3V Output' },
  { name: 'D4', localPos: [7.62, -2.5, 11.43], voltage: '3.3V', type: 'PWM', description: 'GPIO2 / TXD1 / Blue LED' },
  { name: 'D3', localPos: [10.16, -2.5, 11.43], voltage: '3.3V', type: 'GPIO', description: 'GPIO0 / FLASH' },
  { name: 'D2', localPos: [12.7, -2.5, 11.43], voltage: '3.3V', type: 'I2C', description: 'GPIO4 / SDA' },
  { name: 'D1', localPos: [15.24, -2.5, 11.43], voltage: '3.3V', type: 'I2C', description: 'GPIO5 / SCL' },
  { name: 'D0', localPos: [17.78, -2.5, 11.43], voltage: '3.3V', type: 'GPIO', description: 'GPIO16 / WAKE' },
];

export function NodeMcuEsp8266_3D({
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
}: NodeMcuEsp8266_3DProps) {
  const [usbHovered, setUsbHovered] = useState(false);
  const suppressExternalCables = hideExternalCables || isPcbAssemblyMode || usbConnected === false;

  const materials = useMemo(() => {
    return {
      pcb: new THREE.MeshStandardMaterial({
        color: isSelected ? '#1E293B' : '#0B132B', // Dark navy/black NodeMCU PCB
        roughness: 0.35,
        metalness: 0.1,
      }),
      rfShield: new THREE.MeshStandardMaterial({
        color: '#D1D5DB', // Silver RF cover
        metalness: 0.88,
        roughness: 0.2,
      }),
      espDaughterBoard: new THREE.MeshStandardMaterial({
        color: '#1C3144', // Blue ESP-12E carrier
        roughness: 0.4,
      }),
      antennaGold: new THREE.MeshStandardMaterial({
        color: '#D97706', // Copper meander trace
        metalness: 0.85,
        roughness: 0.2,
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
      pinSilver: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.88,
        roughness: 0.2,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
      ledBlueActive: new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: new THREE.Color('#38BDF8'),
        emissiveIntensity: 2.2,
      }),
      ledRedActive: new THREE.MeshStandardMaterial({
        color: '#EF4444',
        emissive: new THREE.Color('#EF4444'),
        emissiveIntensity: 2.2,
      }),
      ledRedInactive: new THREE.MeshStandardMaterial({
        color: '#7F1D1D',
        roughness: 0.8,
      }),
      ledInactive: new THREE.MeshStandardMaterial({
        color: '#1E3A8A',
        roughness: 0.8,
      }),
      icEpoxy: new THREE.MeshStandardMaterial({
        color: '#18181B',
        roughness: 0.5,
      }),
      metalTab: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.9,
        roughness: 0.15,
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
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('NodeMCU', 512, 170);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('ESP8266MOD V3', 512, 215);

    // Pin header silkscreen labels (Top row = Left, Bottom row = Right) - USB to Antenna
    ctx.font = 'bold 20px monospace';
    const leftLabels = ['VIN', 'GND', 'RST', 'EN', '3V3', 'GND', 'CLK', 'SD0', 'CMD', 'SD1', 'SD2', 'SD3', 'RSV', 'RSV', 'A0'];
    const rightLabels = ['3V3', 'GND', 'TX', 'RX', 'D8', 'D7', 'D6', 'D5', 'GND', '3V3', 'D4', 'D3', 'D2', 'D1', 'D0'];

    const stepX = 940 / 14;
    leftLabels.forEach((lbl, i) => {
      ctx.fillText(lbl, 42 + i * stepX, 48);
    });
    rightLabels.forEach((lbl, i) => {
      ctx.fillText(lbl, 42 + i * stepX, 464);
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
    pinKeys: ['2', 'D4', 'GPIO2', 2],
    activeLow: true,
    txActive,
    rxActive,
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Selection Glow */}
      {isSelected && (
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[52, 1, 28]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
      )}

      {/* Main PCB Substrate (49mm x 25.4mm x 1.6mm) */}
      <mesh position={[0, 0.8, 0]} material={materials.pcb} castShadow receiveShadow>
        <boxGeometry args={[49, 1.6, 25.4]} />
      </mesh>

      {/* Corner M2.5 Mounting Holes */}
      {[
        { x: -22, z: -10 },
        { x: 22, z: -10 },
        { x: 22, z: 10 },
        { x: -22, z: 10 },
      ].map((hole, i) => (
        <group key={`mhole-${i}`} position={[hole.x, 1.61, hole.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 2.2, 16]} />
            <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 1.8, 16]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        </group>
      ))}

      {/* High-Resolution Silkscreen Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[48.4, 24.8]} />
          <meshBasicMaterial map={silkscreenTexture} transparent opacity={0.95} depthWrite={false} />
        </mesh>
      )}

      {/* Micro-USB Port at left edge */}
      <mesh
        position={[-23.5, 2.6, 0]}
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
      {/* Inner USB Receptacle Socket Detail */}
      <mesh position={[-26.8, 2.6, 0]}>
        <boxGeometry args={[0.2, 1.6, 5.8]} />
        <meshBasicMaterial color="#0B0F19" />
      </mesh>
      <mesh position={[-26.7, 2.3, 0]}>
        <boxGeometry args={[0.6, 0.4, 4.2]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* ESP-12E Daughter Module Board */}
      <mesh position={[8, 2.1, 0]} material={materials.espDaughterBoard} castShadow>
        <boxGeometry args={[24, 1.0, 16]} />
      </mesh>

      {/* ESP-12E Metal RF Shield Can with Stamped Markings */}
      <mesh position={[6, 3.5, 0]} material={materials.rfShield} castShadow>
        <boxGeometry args={[18, 1.8, 15]} />
      </mesh>

      {/* Meandering Inverted-F Wi-Fi Antenna Trace on Module PCB */}
      <group position={[17.5, 2.65, 0]}>
        <mesh material={materials.antennaGold}>
          <boxGeometry args={[3.2, 0.1, 14]} />
        </mesh>
        {/* Antenna trace comb lines */}
        {[-5, -2, 1, 4].map((z, idx) => (
          <mesh key={`ant-${idx}`} position={[-1.0, 0.05, z]} material={materials.antennaGold}>
            <boxGeometry args={[1.6, 0.1, 0.8]} />
          </mesh>
        ))}
      </group>

      {/* CP2102 USB-to-UART Bridge IC */}
      <mesh position={[-12, 2.2, 0]} material={materials.icEpoxy} castShadow>
        <boxGeometry args={[5, 1.0, 5]} />
      </mesh>

      {/* AMS1117-3.3 Voltage Regulator with Heatsink Tab */}
      <group position={[-12, 2.2, -6.5]}>
        <mesh material={materials.icEpoxy}>
          <boxGeometry args={[6.5, 1.6, 3.5]} />
        </mesh>
        <mesh position={[0, 0.6, 1.8]} material={materials.metalTab}>
          <boxGeometry args={[3.0, 0.4, 1.2]} />
        </mesh>
      </group>

      {/* Dual Tactile Buttons (RST and FLASH) */}
      {[
        { x: -18, z: -6.5, label: 'RST' },
        { x: -18, z: 6.5, label: 'FLASH' },
      ].map((btn, i) => (
        <group key={`btn-${i}`} position={[btn.x, 2.2, btn.z]}>
          <mesh material={materials.usbMetal}>
            <boxGeometry args={[3.5, 1.4, 3.5]} />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[1.0, 1.0, 0.8, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Red Power Indicator LED */}
      <mesh position={[-12, 2.0, 5.5]} material={ledState.pwrLedOn ? materials.ledRedActive : materials.ledRedInactive}>
        <boxGeometry args={[1.2, 0.5, 0.8]} />
      </mesh>
      {ledState.pwrLedOn && (
        <pointLight position={[-12, 2.8, 5.5]} color="#EF4444" intensity={1.4} distance={16} />
      )}

      {/* Onboard User Blue LED on ESP-12E Module (GPIO2 / D4, Active-Low) */}
      <mesh position={[12, 3.2, 5]} material={ledState.userLedOn ? materials.ledBlueActive : materials.ledInactive}>
        <boxGeometry args={[1.2, 0.6, 0.8]} />
      </mesh>
      {ledState.userLedOn && (
        <pointLight position={[12, 4.0, 5]} color="#38BDF8" intensity={1.5 * ledState.userLedBrightness} distance={20} />
      )}

      {/* 30 Male Header Pins extending down for Breadboard insertion */}
      {NODEMCU_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={pin.localPos}>
            {/* Square header base plastic collar */}
            <mesh position={[0, 3.0, 0]}>
              <boxGeometry args={[2.3, 2.2, 2.3]} />
              <meshStandardMaterial color="#0F172A" roughness={0.6} />
            </mesh>
            {/* Metallic square pin shank extending downward into breadboard */}
            <mesh position={[0, 0, 0]} material={isHovered ? materials.pinHover : materials.pinSilver}>
              <boxGeometry args={[0.64, 7.5, 0.64]} />
            </mesh>
            {/* Top gold solder pad on PCB surface */}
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
