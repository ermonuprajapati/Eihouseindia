'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import { McuGpioMap, resolveMcuLedState } from './mcu-led-utils';

export interface ArduinoNano3DProps {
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

// 30 DIP pins for Arduino Nano V3
export const NANO_PINS: { name: string; localPos: [number, number, number] }[] = [
  // Left Row (Pins 1..15: D1/TX, D0/RX, RST, GND, D2, D3, D4, D5, D6, D7, D8, D9, D10, D11, D12)
  ...[
    'D1', 'D0', 'RESET', 'GND_1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12'
  ].map((name, i) => ({
    name,
    localPos: [-17.78 + i * 2.54, -2.5, -7.62] as [number, number, number],
  })),
  // Right Row (Pins 16..30: D13, 3V3, AREF, A0, A1, A2, A3, A4, A5, A6, A7, 5V, RST, GND, VIN)
  ...[
    'D13', '3V3', 'AREF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RESET_2', 'GND_2', 'VIN'
  ].map((name, i) => ({
    name,
    localPos: [17.78 - i * 2.54, -2.5, 7.62] as [number, number, number],
  })),
];

export function ArduinoNano3D({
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
}: ArduinoNano3DProps) {
  const [usbHovered, setUsbHovered] = useState(false);
  const suppressExternalCables = hideExternalCables || isPcbAssemblyMode || usbConnected === false;

  const materials = useMemo(() => {
    return {
      pcb: new THREE.MeshStandardMaterial({
        color: isSelected ? '#00A896' : '#007AA6', // Classic Nano blue
        roughness: 0.3,
        metalness: 0.1,
      }),
      usbMetal: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.9,
        roughness: 0.2,
      }),
      usbCablePvc: new THREE.MeshStandardMaterial({
        color: usbHovered ? '#38BDF8' : '#0284C7',
        roughness: 0.4,
      }),
      icPlastic: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.5,
      }),
      pinSilver: new THREE.MeshStandardMaterial({
        color: '#d4dce6',
        metalness: 0.88,
        roughness: 0.22,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
      ledOnActive: new THREE.MeshStandardMaterial({
        color: '#22C55E',
        emissive: new THREE.Color('#22C55E'),
        emissiveIntensity: 2.5,
      }),
      ledOnInactive: new THREE.MeshStandardMaterial({
        color: '#14532D',
        roughness: 0.8,
      }),
      ledLActive: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: new THREE.Color('#F59E0B'),
        emissiveIntensity: 2.0,
      }),
      ledLInactive: new THREE.MeshStandardMaterial({
        color: '#78350F',
        roughness: 0.8,
      }),
    };
  }, [isSelected, usbHovered]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 864;
    canvas.height = 356;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 864, 356);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Center branding
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('NANO V3', 520, 160);
    ctx.font = '16px monospace';
    ctx.fillText('ATmega328P', 520, 195);
    ctx.font = 'bold 13px monospace';
    ctx.fillText('PWR', 330, 160);

    const toCanvasX = (lx: number) => Math.round(((lx + 21.59) / 43.18) * 864);

    ctx.font = 'bold 15px monospace';
    NANO_PINS.forEach((pin) => {
      const cx = toCanvasX(pin.localPos[0]);
      let display = pin.name;
      if (pin.name === 'D1') display = 'TX1';
      else if (pin.name === 'D0') display = 'RX0';
      else if (pin.name.startsWith('RESET')) display = 'RST';
      else if (pin.name.startsWith('GND')) display = 'GND';

      if (pin.localPos[2] < 0) {
        // Top/Left row
        ctx.fillText(display, cx, 52);
      } else {
        // Bottom/Right row
        ctx.fillText(display, cx, 304);
      }
    });

    // Silkscreen outline rectangles around header pins
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 24, 784, 56);
    ctx.strokeRect(40, 276, 784, 56);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  useEffect(() => {
    return () => {
      silkscreenTexture?.dispose();
    };
  }, [silkscreenTexture]);

  const activePowered = !suppressExternalCables && isPowered && isUsbPlugged;

  return (
    <group position={position} rotation={rotation}>
      {/* PCB Substrate (43.2mm x 17.8mm x 1.6mm) */}
      <mesh position={[0, 0.8, 0]} material={materials.pcb} castShadow receiveShadow>
        <boxGeometry args={[43.2, 1.6, 17.8]} />
      </mesh>

      {/* Silkscreen Pin Labels Texture Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[43.0, 17.6]} />
          <meshBasicMaterial
            map={silkscreenTexture}
            transparent
            opacity={0.95}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      )}

      {/* Mini-USB Port with inner port detail */}
      <group position={[-20, 2.5, 0]}>
        <mesh
          material={materials.usbMetal}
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
          <boxGeometry args={[7.5, 4.0, 7.8]} />
        </mesh>
        {/* Recessed black socket cavity on entry */}
        <mesh position={[-3.8, 0, 0]}>
          <boxGeometry args={[0.2, 2.6, 6.2]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>
      </group>

      {/* EI House Interactive USB Cable Plug */}
      {!suppressExternalCables && (
        isUsbPlugged ? (
          <group
            position={[-20, 2.5, 0]}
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
            <mesh position={[-6, 0, 0]} material={materials.usbMetal}>
              <boxGeometry args={[5, 3.8, 7.2]} />
            </mesh>
            <mesh position={[-14, 0, 0]} material={materials.usbCablePvc}>
              <boxGeometry args={[11, 6.0, 9.0]} />
            </mesh>
            <mesh position={[-25, -1, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbCablePvc}>
              <cylinderGeometry args={[2.0, 2.0, 14, 16]} />
            </mesh>
          </group>
        ) : (
          <mesh
            position={[-32, 1.5, 0]}
            material={materials.usbCablePvc}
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
            <boxGeometry args={[8, 5.0, 8.0]} />
          </mesh>
        )
      )}

      {/* ATmega328P QFP-32 square IC with corner dot and silver gull-wing leads */}
      <group position={[3, 2.2, 0]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[7.5, 1.4, 7.5]} />
        </mesh>
        {/* Pin 1 indentation dot */}
        <mesh position={[-2.8, 0.72, -2.8]}>
          <cylinderGeometry args={[0.3, 0.3, 0.1, 12]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        {/* Fine silver lead fringes on all 4 sides */}
        {[-3.0, 3.0].map((x, i) => (
          <mesh key={`nano-lead-x-${i}`} position={[x, -0.3, 0]} material={materials.pinSilver}>
            <boxGeometry args={[1.5, 0.25, 7.0]} />
          </mesh>
        ))}
        {[-3.0, 3.0].map((z, i) => (
          <mesh key={`nano-lead-z-${i}`} position={[0, -0.3, z]} material={materials.pinSilver}>
            <boxGeometry args={[7.0, 0.25, 1.5]} />
          </mesh>
        ))}
      </group>

      {/* AMS1117-5.0 Voltage Regulator with metal heatsink tab */}
      <group position={[-11, 2.0, 0]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[6.0, 1.4, 3.2]} />
        </mesh>
        <mesh position={[0, 0.5, 1.6]} material={materials.usbMetal}>
          <boxGeometry args={[2.8, 0.3, 1.0]} />
        </mesh>
      </group>

      {/* 16MHz Resonator / Crystal */}
      <mesh position={[-5, 1.8, 0]} material={materials.usbMetal}>
        <boxGeometry args={[3.5, 1.0, 2.2]} />
      </mesh>

      {/* Tactile Reset button with silver bracket and red actuator in middle */}
      <group position={[14, 2.2, 0]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[3.8, 1.4, 3.8]} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 0.8, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.4} />
        </mesh>
      </group>

      {/* Status LEDs: POW (Green), L (Amber D13), TX (Yellow), RX (Yellow) */}
      {(() => {
        const activePowered = !suppressExternalCables && isPowered && isUsbPlugged;
        const ledState = resolveMcuLedState({
          isPowered: activePowered,
          isSimulating,
          gpioStates,
          pinKeys: ['13', 'D13', 13],
          txActive,
          rxActive,
        });
        return (
          <>
            {/* 1. POW Green */}
            <mesh position={[-5, 1.7, 4.5]} material={ledState.pwrLedOn ? materials.ledOnActive : materials.ledOnInactive}>
              <boxGeometry args={[1.2, 0.4, 0.8]} />
            </mesh>
            {ledState.pwrLedOn && (
              <pointLight position={[-5, 2.5, 4.5]} color="#22C55E" intensity={1.8} distance={25} />
            )}
            {/* 2. L Amber (Pin 13) — driven strictly by D13 firmware state */}
            <mesh position={[-5, 1.7, -4.5]} material={ledState.userLedOn ? materials.ledLActive : materials.ledLInactive}>
              <boxGeometry args={[1.2, 0.4, 0.8]} />
            </mesh>
            {ledState.userLedOn && (
              <pointLight position={[-5, 2.5, -4.5]} color="#F59E0B" intensity={1.2 * ledState.userLedBrightness} distance={20} />
            )}
            {/* 3. TX/RX Yellow LEDs */}
            <mesh position={[-3, 1.7, 4.5]} material={ledState.txLedOn ? materials.ledLActive : materials.ledLInactive}>
              <boxGeometry args={[1.0, 0.4, 0.6]} />
            </mesh>
            {ledState.txLedOn && (
              <pointLight position={[-3, 2.4, 4.5]} color="#F59E0B" intensity={1.0} distance={16} />
            )}
            <mesh position={[-1, 1.7, 4.5]} material={ledState.rxLedOn ? materials.ledLActive : materials.ledLInactive}>
              <boxGeometry args={[1.0, 0.4, 0.6]} />
            </mesh>
            {ledState.rxLedOn && (
              <pointLight position={[-1, 2.4, 4.5]} color="#F59E0B" intensity={1.0} distance={16} />
            )}
          </>
        );
      })()}

      {/* 30 DIP Header Pins with Recessed Sockets & Cyan Hover */}
      {NANO_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={pin.localPos}>
            {/* Black Plastic Header Housing */}
            <mesh position={[0, 1.2, 0]}>
              <boxGeometry args={[2.4, 2.2, 2.4]} />
              <meshStandardMaterial color="#0B0F19" roughness={0.6} metalness={0.1} />
            </mesh>
            {/* Recessed Square Socket Opening */}
            <mesh position={[0, 2.25, 0]}>
              <boxGeometry args={[1.2, 0.4, 1.2]} />
              <meshBasicMaterial color="#09090B" />
            </mesh>
            {/* Glowing Cyan Hover Rim Indicator */}
            {isHovered && (
              <mesh position={[0, 2.35, 0]}>
                <boxGeometry args={[2.3, 0.15, 2.3]} />
                <meshBasicMaterial color="#00F0FF" />
              </mesh>
            )}
            {/* Downward Silver Pin Leg into Breadboard Hole (extended 5.5mm length) */}
            <mesh position={[0, -2.5, 0]} material={materials.pinSilver}>
              <boxGeometry args={[0.64, 5.5, 0.64]} />
            </mesh>
            {/* Interactive Click & Hover Target with Generous Hitbox & Hover Ring */}
            {isHovered && (
              <mesh position={[0, 2.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.6, 1.4, 24]} />
                <meshBasicMaterial color="#00F0FF" side={THREE.DoubleSide} />
              </mesh>
            )}
            <mesh
              position={[0, 0.5, 0]}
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
              <sphereGeometry args={[1.8, 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
