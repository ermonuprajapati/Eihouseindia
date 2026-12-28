'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';
import {
  ARDUINO_UNO_CAD_HOLES,
  ARDUINO_UNO_CAD_COMPONENTS,
  ARDUINO_UNO_CAD_DIMENSIONS,
} from '@/modules/engineering-lab/cad/arduino-uno-cad-spec';
import { McuGpioMap, resolveMcuLedState } from './mcu-led-utils';

export interface ArduinoUno3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  isSelected?: boolean;
  isUsbPlugged?: boolean;
  isDcJackPlugged?: boolean;
  onToggleUsb?: () => void;
  isPowered?: boolean;
  isExternallyPowered?: boolean;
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

export const ARDUINO_PINS: { name: string; localPos: [number, number, number]; group: 'power' | 'digital' | 'analog' }[] = [
  // Top Digital Header (Left 10-Pin & Right 8-Pin Headers matching Arduino.png & R3.PDF)
  { name: 'AREF', localPos: [-19.08, 5, -23], group: 'digital' },
  { name: 'GND_3', localPos: [-16.54, 5, -23], group: 'digital' },
  { name: 'D13', localPos: [-14.0, 5, -23], group: 'digital' },
  { name: 'D12', localPos: [-11.46, 5, -23], group: 'digital' },
  { name: 'D11', localPos: [-8.92, 5, -23], group: 'digital' },
  { name: 'D10', localPos: [-6.38, 5, -23], group: 'digital' },
  { name: 'D9', localPos: [-3.84, 5, -23], group: 'digital' },
  { name: 'D8', localPos: [-1.3, 5, -23], group: 'digital' },
  { name: 'D7', localPos: [3.3, 5, -23], group: 'digital' },
  { name: 'D6', localPos: [5.84, 5, -23], group: 'digital' },
  { name: 'D5', localPos: [8.38, 5, -23], group: 'digital' },
  { name: 'D4', localPos: [10.92, 5, -23], group: 'digital' },
  { name: 'D3', localPos: [13.46, 5, -23], group: 'digital' },
  { name: 'D2', localPos: [16.0, 5, -23], group: 'digital' },
  { name: 'TX', localPos: [18.54, 5, -23], group: 'digital' },
  { name: 'RX', localPos: [21.08, 5, -23], group: 'digital' },

  // Power Header (Bottom Left)
  { name: 'IOREF', localPos: [-19.08, 5, 23], group: 'power' },
  { name: 'RESET', localPos: [-16.54, 5, 23], group: 'power' },
  { name: '3V3', localPos: [-14.0, 5, 23], group: 'power' },
  { name: '5V', localPos: [-11.46, 5, 23], group: 'power' },
  { name: 'GND_1', localPos: [-8.92, 5, 23], group: 'power' },
  { name: 'GND_2', localPos: [-6.38, 5, 23], group: 'power' },
  { name: 'VIN', localPos: [-3.84, 5, 23], group: 'power' },

  // Analog Header (Bottom Right)
  { name: 'A0', localPos: [3.3, 5, 23], group: 'analog' },
  { name: 'A1', localPos: [5.84, 5, 23], group: 'analog' },
  { name: 'A2', localPos: [8.38, 5, 23], group: 'analog' },
  { name: 'A3', localPos: [10.92, 5, 23], group: 'analog' },
  { name: 'A4', localPos: [13.46, 5, 23], group: 'analog' },
  { name: 'A5', localPos: [16.0, 5, 23], group: 'analog' },
];

export function ArduinoUno3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  isSelected = false,
  isUsbPlugged = true,
  isDcJackPlugged = false,
  onToggleUsb,
  isPowered = true,
  isExternallyPowered = false,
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
}: ArduinoUno3DProps) {
  const [usbHovered, setUsbHovered] = useState(false);
  const suppressExternalCables = hideExternalCables || isPcbAssemblyMode || usbConnected === false;

  // Flexible continuous CatmullRomCurve3 USB Cable Tube
  const usbCableTubeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 0, 0),
      new THREE.Vector3(-22, -0.5, -0.5),
      new THREE.Vector3(-36, -2.0, -2.0),
      new THREE.Vector3(-52, -4.0, -6.0),
      new THREE.Vector3(-75, -5.2, -15.0),
      new THREE.Vector3(-105, -5.2, -30.0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 2.2, 12, false);
  }, []);

  // High-Resolution 2048x1536 Top PCB Solder Mask Artwork with Copper Traces, Solder Pads & Official Branding matching robotics-lab.si (2.png)
  const pcbTopTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1536;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Direct pixel coordinate mapping from 3D mm ([-34.3, 34.3], [-26.7, 26.7]) to Canvas (2048 x 1536)
    const cx = (x: number) => ((x + 34.3) / 68.6) * 2048;
    const cy = (z: number) => ((z + 26.7) / 53.4) * 1536;

    // 1. Solid Solder Mask matching live website (#00979D authentic Arduino turquoise)
    ctx.fillStyle = '#00979D';
    ctx.fillRect(0, 0, 2048, 1536);

    // 2. Beautiful 45-Degree Octilinear Copper Traces (matching robotics-lab.si 2.png)
    ctx.strokeStyle = '#008389';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // ATmega328P signal traces branching at 45 degrees to Top Digital Header (ZU4 at x=12.06, z=10.29)
    for (let i = 0; i < 14; i++) {
      const pinX = -4.45 + i * 2.54;
      const targetPinX = i < 6 ? -14.0 + i * 2.54 : (i < 8 ? -3.84 + (i - 6) * 2.54 : 3.3 + (i - 8) * 2.54);
      ctx.beginPath();
      ctx.moveTo(cx(pinX), cy(6.48));
      ctx.lineTo(cx(pinX), cy(0.0));
      ctx.lineTo(cx(targetPinX), cy(-8.0));
      ctx.lineTo(cx(targetPinX), cy(-20.5));
      ctx.stroke();
    }

    // ATmega328P signal traces branching at 45 degrees to Bottom Power & Analog Headers
    for (let i = 0; i < 14; i++) {
      const pinX = -4.45 + i * 2.54;
      const targetX = i < 7 ? -19.08 + i * 2.54 : 3.3 + (i - 7) * 2.54;
      ctx.beginPath();
      ctx.moveTo(cx(pinX), cy(14.10));
      ctx.lineTo(cx(pinX), cy(16.5));
      ctx.lineTo(cx(targetX), cy(18.5));
      ctx.lineTo(cx(targetX), cy(20.5));
      ctx.stroke();
    }

    // Heavy power bus and ground flood copper tracks
    ctx.lineWidth = 6.0;
    ctx.strokeStyle = '#006C74';
    ctx.beginPath();
    ctx.moveTo(cx(-26.5), cy(9.3));
    ctx.lineTo(cx(-17.0), cy(9.3));
    ctx.lineTo(cx(-17.0), cy(17.5));
    ctx.lineTo(cx(-8.8), cy(17.5));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx(-16.0), cy(-19.5));
    ctx.lineTo(cx(-20.0), cy(-15.0));
    ctx.stroke();

    // 3. Component Solder Pads (Clean silver finish under IC and SMD components matching CAD ZU4)
    ctx.fillStyle = '#C0C7D0';
    for (let i = 0; i < 14; i++) {
      const px = -4.45 + i * 2.54;
      ctx.fillRect(cx(px) - 4, cy(6.48) - 6, 8, 12);
      ctx.fillRect(cx(px) - 4, cy(14.10) - 6, 8, 12);
    }

    // 4. Clean White Annular Rings for the 4 Official CAD M3 Mounting Holes
    ARDUINO_UNO_CAD_HOLES.forEach((h) => {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.arc(cx(h.x3d), cy(h.z3d), 46, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#060A10';
      ctx.beginPath();
      ctx.arc(cx(h.x3d), cy(h.z3d), 42, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Official Arduino Silkscreen Branding Matching robotics-lab.si (2.png)
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // A. Official Arduino Infinity Logo with (-) in left loop and (+) in right loop
    // Rendered above the "ARDUINO" text at cx(10.5), cy(-13.8)
    const logoCenterX = cx(10.5);
    const logoCenterY = cy(-13.8);
    const loopOffset = 38;
    const loopRadius = 24;
    const ringThickness = 7.0;

    ctx.save();
    ctx.lineWidth = ringThickness;
    ctx.strokeStyle = '#FFFFFF';

    // Left Circle of Infinity
    ctx.beginPath();
    ctx.arc(logoCenterX - loopOffset, logoCenterY, loopRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Right Circle of Infinity
    ctx.beginPath();
    ctx.arc(logoCenterX + loopOffset, logoCenterY, loopRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Connecting Bridge Ribbons
    ctx.lineWidth = ringThickness;
    ctx.beginPath();
    ctx.moveTo(logoCenterX - loopOffset + loopRadius * 0.7, logoCenterY - loopRadius * 0.7);
    ctx.lineTo(logoCenterX + loopOffset - loopRadius * 0.7, logoCenterY + loopRadius * 0.7);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(logoCenterX - loopOffset + loopRadius * 0.7, logoCenterY + loopRadius * 0.7);
    ctx.lineTo(logoCenterX + loopOffset - loopRadius * 0.7, logoCenterY - loopRadius * 0.7);
    ctx.stroke();

    // Minus (-) glyph inside Left Loop
    ctx.lineWidth = 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(logoCenterX - loopOffset - 11, logoCenterY);
    ctx.lineTo(logoCenterX - loopOffset + 11, logoCenterY);
    ctx.stroke();

    // Plus (+) glyph inside Right Loop
    ctx.beginPath();
    ctx.moveTo(logoCenterX + loopOffset - 11, logoCenterY);
    ctx.lineTo(logoCenterX + loopOffset + 11, logoCenterY);
    ctx.moveTo(logoCenterX + loopOffset, logoCenterY - 11);
    ctx.lineTo(logoCenterX + loopOffset, logoCenterY + 11);
    ctx.stroke();
    ctx.restore();

    // B. "ARDUINO" Wordmark
    ctx.font = 'bold 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('ARDUINO', cx(10.5), cy(-8.0));

    // C. Iconic Giant Bold "UNO" Badge + "R3" (matching official Arduino Uno R3 Rev3e CAD silkscreen)
    ctx.font = '900 92px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('UNO', cx(7.5), cy(-2.0));
    ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('R3', cx(24.5), cy(-2.0));

    // D. "MADE IN ITALY" & "ARDUINO.CC"
    ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('MADE IN ITALY', cx(10.5), cy(3.2));
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('WWW.ARDUINO.CC', cx(10.5), cy(6.0));

    // D. Section Headers matching 2.png
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('DIGITAL (PWM~)', cx(-3.5), cy(-24.5));
    ctx.fillText('POWER', cx(-11.5), cy(24.8));
    ctx.fillText('ANALOG IN', cx(9.65), cy(24.8));

    // Helper to draw vertical pin labels aligned with header pins (matching Arduino.png & 2.png)
    const drawVerticalText = (text: string, x: number, y: number, align: CanvasTextAlign = 'center') => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };

    // E. Top Digital Header Labels (Vertical Numbers 1:1 with ARDUINO_PINS & Official CAD)
    ctx.font = 'bold 23px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    const topPinLabels = [
      { text: 'SCL', x: -24.16 },
      { text: 'SDA', x: -21.62 },
      { text: 'AREF', x: -19.08 },
      { text: 'GND', x: -16.54 },
      { text: '13', x: -14.0 },
      { text: '12', x: -11.46 },
      { text: '~11', x: -8.92 },
      { text: '~10', x: -6.38 },
      { text: '~9', x: -3.84 },
      { text: '8', x: -1.3 },
      { text: '7', x: 3.3 },
      { text: '~6', x: 5.84 },
      { text: '~5', x: 8.38 },
      { text: '4', x: 10.92 },
      { text: '~3', x: 13.46 },
      { text: '2', x: 16.0 },
      { text: 'TX→1', x: 18.54 },
      { text: 'RX←0', x: 21.08 },
    ];
    topPinLabels.forEach((p) => {
      drawVerticalText(p.text, cx(p.x), cy(-19.5), 'center');
    });

    // F. Bottom Power & Analog Header Labels (Vertical Numbers 1:1 with ARDUINO_PINS)
    ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    const pwrPinLabels = [
      { text: 'IOREF', x: -19.08 },
      { text: 'RESET', x: -16.54 },
      { text: '3.3V', x: -14.0 },
      { text: '5V', x: -11.46 },
      { text: 'GND', x: -8.92 },
      { text: 'GND', x: -6.38 },
      { text: 'Vin', x: -3.84 },
    ];
    pwrPinLabels.forEach((p) => {
      drawVerticalText(p.text, cx(p.x), cy(19.2), 'center');
    });

    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    const analogPinLabels = [
      { text: 'A0', x: 3.3 },
      { text: 'A1', x: 5.84 },
      { text: 'A2', x: 8.38 },
      { text: 'A3', x: 10.92 },
      { text: 'A4', x: 13.46 },
      { text: 'A5', x: 16.0 },
    ];
    analogPinLabels.forEach((p) => {
      drawVerticalText(p.text, cx(p.x), cy(19.2), 'center');
    });

    // G. Status Indicators & Switch Silkscreen matching official CAD
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ON', cx(24.13), cy(-12.8));
    ctx.fillText('L', cx(-6.35), cy(-18.0));
    ctx.fillText('TX', cx(-6.35), cy(-12.0));
    ctx.fillText('RX', cx(-6.35), cy(-5.2));
    drawVerticalText('RESET', cx(-25.0), cy(-22.7));
    drawVerticalText('ICSP', cx(30.6), cy(-5.0));

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // Common PBR materials for hardware realism matching robotics-lab.si & authentic hardware
  const materials = useMemo(() => {
    return {
      pcbSubstrate: new THREE.MeshStandardMaterial({
        color: '#00979D', // FR-4 core edges matching live website Arduino turquoise
        roughness: 0.30,
        metalness: 0.10,
      }),
      pcbTop: new THREE.MeshStandardMaterial({
        ...(pcbTopTexture ? { map: pcbTopTexture } : {}),
        roughness: 0.28,
        metalness: 0.08,
      }),
      usbMetal: new THREE.MeshStandardMaterial({
        color: '#DCE3EB',
        metalness: 0.95,
        roughness: 0.15,
      }),
      usbPlugMetal: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.12,
      }),
      usbCablePvc: new THREE.MeshStandardMaterial({
        color: '#0284C7',
        roughness: 0.42,
      }),
      barrelPlastic: new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.55,
      }),
      icPlastic: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.40,
      }),
      headerPlastic: new THREE.MeshStandardMaterial({
        color: '#0B0F19',
        roughness: 0.50,
      }),
      goldPin: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.92,
        roughness: 0.12,
      }),
      solderSilver: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.90,
        roughness: 0.20,
      }),
      fuseGold: new THREE.MeshStandardMaterial({
        color: '#D97706',
        metalness: 0.85,
        roughness: 0.25,
      }),
      diodeBlack: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.40,
      }),
      smdCapacitor: new THREE.MeshStandardMaterial({
        color: '#B45309',
        roughness: 0.48,
      }),
      smdResistor: new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.35,
      }),
      ledCapSilver: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.90,
        roughness: 0.20,
      }),
      ledOnActive: new THREE.MeshBasicMaterial({
        color: '#00FF66', // Pure bright glowing phosphor green matching 2.png
      }),
      ledOnInactive: new THREE.MeshStandardMaterial({
        color: '#15803D',
        roughness: 0.45,
      }),
      ledLActive: new THREE.MeshBasicMaterial({
        color: '#FBBF24', // Amber active
      }),
      ledLInactive: new THREE.MeshStandardMaterial({
        color: '#92400E',
        roughness: 0.45,
      }),
      ledTxRxActive: new THREE.MeshBasicMaterial({
        color: '#FBBF24',
      }),
      ledTxRxInactive: new THREE.MeshStandardMaterial({
        color: '#A16207',
        roughness: 0.45,
      }),
    };
  }, [pcbTopTexture]);

  useEffect(() => {
    materials.usbCablePvc.color.set(usbHovered ? '#38BDF8' : '#0284C7');
    materials.pcbSubstrate.color.set(isSelected ? '#00A896' : '#00979D');
    if (materials.pcbTop && pcbTopTexture) {
      materials.pcbTop.map = pcbTopTexture;
      materials.pcbTop.needsUpdate = true;
    }
  }, [materials, usbHovered, isSelected, pcbTopTexture]);

  // Sculpted DIP-28 upper molded cap with genuine semicircular Pin-1 indentation on left (-X) edge
  const atmegaTopCapGeo = useMemo(() => {
    const hw = 17.5;
    const hd = 4.1;
    const notchR = 1.55;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hd);
    shape.lineTo(hw, -hd);
    shape.lineTo(hw, hd);
    shape.lineTo(-hw, hd);
    shape.lineTo(-hw, notchR);
    shape.absarc(-hw, 0, notchR, Math.PI / 2, -Math.PI / 2, true);
    shape.lineTo(-hw, -hd);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: false,
      curveSegments: 24,
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Dedicated laser marking texture for ATmega328P DIP-28 top face (matching robotics-lab.si 2.png)
  const atmegaTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#CBD5E1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 36px monospace';
    ctx.fillText('AIMEL 35473D', 256, 42);
    ctx.font = 'bold 32px monospace';
    ctx.fillText('ATMEGA328P-PU', 256, 86);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Stamped top face texture for PC1/PC2 47µF 25V aluminum electrolytic capacitors
  const capTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 128, 128);
    // Silver disc
    ctx.fillStyle = '#D1D5DB';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();

    // Black crescent polarity mark
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(64, 64, 60, Math.PI * 0.8, Math.PI * 1.8, false);
    ctx.fill();

    // Stamped ratings
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('47', 75, 45);
    ctx.fillText('25V', 75, 75);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Stamped top face texture for 16.000 MHz crystal oscillator
  const crystalTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('16.000', 128, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Clean WebGL resource disposal on unmount
  useEffect(() => {
    return () => {
      usbCableTubeGeo.dispose();
      atmegaTopCapGeo.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      pcbTopTexture?.dispose();
      atmegaTexture?.dispose();
      capTexture?.dispose();
      crystalTexture?.dispose();
    };
  }, [usbCableTubeGeo, atmegaTopCapGeo, materials, pcbTopTexture, atmegaTexture, capTexture, crystalTexture]);

  // Board is powered whenever USB, DC jack, or valid external 5V/VIN supply is connected
  const isBoardPowered = isPowered !== false && (isUsbPlugged !== false || isDcJackPlugged === true || isExternallyPowered);
  const ledState = resolveMcuLedState({
    isPowered: isBoardPowered,
    isSimulating,
    gpioStates,
    pinKeys: ['13', 'D13', 13],
    txActive,
    rxActive,
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Selection Glow Indicator */}
      {isSelected && (
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[72, 1, 56]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
      )}

      {/* 100% Solid Single-Mesh PCB Substrate - Zero Z-fighting, Material Index 2 is Top Face */}
      <mesh
        position={[0, 0.8, 0]}
        material={[
          materials.pcbSubstrate, // +X right edge
          materials.pcbSubstrate, // -X left edge
          materials.pcbTop,       // +Y TOP FACE WITH HIGH-RES SILKSCREEN & TRACES (SINGLE MESH!)
          materials.pcbSubstrate, // -Y bottom face
          materials.pcbSubstrate, // +Z front edge
          materials.pcbSubstrate, // -Z back edge
        ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[68.6, 1.6, 53.4]} />
      </mesh>

      {/* 4 Authentic M3 Mounting Holes with Clean Through-Hole Drill Geometry (1:1 with Official CAD) */}
      {ARDUINO_UNO_CAD_HOLES.map((hole) => (
        <group key={hole.id} position={[hole.x3d, 0.8, hole.z3d]}>
          <mesh>
            <cylinderGeometry args={[1.6, 1.6, 1.66, 20]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        </group>
      ))}

      {/* USB Type-B Port on Board (Authentic Nickel Shell matching Official CAD X2 at [-30.48, -11.43]) */}
      <group position={[-30.48, 6.8, -11.43]}>
        <mesh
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
          <boxGeometry args={[15.0, 10.4, 11.5]} />
        </mesh>

        {/* Two Stamped Rectangular Latch Windows on Top Face (matching 2.png) */}
        {[-2.5, 2.5].map((wz, wi) => (
          <mesh key={`usb-win-${wi}`} position={[-1.5, 5.22, wz]}>
            <boxGeometry args={[2.8, 0.1, 1.8]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        ))}

        {/* Recessed black socket cavity on left entry */}
        <mesh position={[-7.55, 0, 0]}>
          <boxGeometry args={[0.2, 8.6, 9.6]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>

        {/* White PBT internal insulator tongue */}
        <mesh position={[-6.0, -1.5, 0]}>
          <boxGeometry args={[2.8, 1.4, 6.8]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>

        {/* 4 Gold contact spring leaf pins */}
        {[-2.25, -0.75, 0.75, 2.25].map((z, idx) => (
          <mesh key={`usb-pin-${idx}`} position={[-5.2, -0.7, z]} material={materials.goldPin}>
            <boxGeometry args={[1.6, 0.22, 0.5]} />
          </mesh>
        ))}
      </group>

      {/* EI House Interactive USB Type-B Cable Plug */}
      {!suppressExternalCables && (
        isUsbPlugged ? (
          <group
            position={[-30.48, 6.8, -11.43]}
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
            {/* Nickel Shroud entering socket */}
            <mesh position={[-3, 0, 0]} material={materials.usbPlugMetal}>
              <boxGeometry args={[6, 9.5, 10.5]} />
            </mesh>
            {/* Molded Blue PVC Plug Body */}
            <mesh position={[-10, 0, 0]} material={materials.usbCablePvc} castShadow>
              <boxGeometry args={[10, 11, 12]} />
            </mesh>
            {/* Strain Relief Boot Collar */}
            <mesh position={[-15, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbCablePvc}>
              <cylinderGeometry args={[3.2, 4.2, 4, 16]} />
            </mesh>
            {/* Continuous Flexible Blue USB Cable trailing across workbench */}
            <mesh geometry={usbCableTubeGeo} material={materials.usbCablePvc} castShadow />
          </group>
        ) : (
          <group
            position={[-50, 2.5, -11.43]}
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
            <mesh position={[0, 0, 0]} material={materials.usbPlugMetal}>
              <boxGeometry args={[6, 9.5, 10.5]} />
            </mesh>
            <mesh position={[-9, 0, 0]} material={materials.usbCablePvc}>
              <boxGeometry args={[12, 11, 12]} />
            </mesh>
          </group>
        )
      )}

      {/* DC Barrel Jack (Matching Official CAD X1 at [-28.96, 18.29]) */}
      <group position={[-28.96, 6.3, 18.29]}>
        <mesh material={materials.barrelPlastic} castShadow>
          <boxGeometry args={[13.5, 9.4, 9.0]} />
        </mesh>
        {/* Top slot cutout */}
        <mesh position={[0, 4.6, 0]}>
          <boxGeometry args={[11.0, 0.4, 2.0]} />
          <meshBasicMaterial color="#05080E" />
        </mesh>
        {/* Front circular collar */}
        <mesh position={[-6.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[4.2, 4.2, 0.6, 24]} />
          <meshStandardMaterial color="#0A0A0A" roughness={0.6} />
        </mesh>
        {/* Center 2.1mm metal ground pin */}
        <mesh position={[-3.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbMetal}>
          <cylinderGeometry args={[1.05, 1.05, 5.0, 16]} />
        </mesh>
      </group>

      {/* DC Barrel Jack Cable Plug when active */}
      {isDcJackPlugged && !suppressExternalCables && (
        <group position={[-28.96, 6.3, 18.29]}>
          <mesh position={[-8, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbPlugMetal}>
            <cylinderGeometry args={[2.7, 2.7, 7, 16]} />
          </mesh>
          <mesh position={[-16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[4.5, 4.5, 12, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Tactile Reset Button (Matching Official CAD RESET at [-27.94, -22.73]) */}
      <group position={[-27.94, 2.7, -22.73]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[5.5, 2.2, 5.5]} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[1.5, 1.5, 0.4, 20]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 0.5, 18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.3} />
        </mesh>
        {/* 4 corner metallic leads */}
        {[-2.5, 2.5].map((lx, ix) =>
          [-2.5, 2.5].map((lz, iz) => (
            <mesh key={`rst-lead-${ix}-${iz}`} position={[lx, -0.8, lz]} material={materials.solderSilver}>
              <boxGeometry args={[0.7, 0.4, 0.7]} />
            </mesh>
          ))
        )}
      </group>

      {/* ICSP1 Header (2x3 male gold pins for ATmega16U2 - CAD ICSP1 at [-16.00, -19.56]) */}
      <group position={[-16.00, 3.8, -19.56]}>
        <mesh position={[0, -0.6, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.0, 2.2, 7.5]} />
        </mesh>
        {[-1.27, 1.27].map((px, ix) =>
          [-2.54, 0, 2.54].map((pz, iz) => (
            <mesh key={`icsp1-${ix}-${iz}`} position={[px, 1.5, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.64, 5.2, 0.64]} />
            </mesh>
          ))
        )}
      </group>

      {/* ATmega16U2 USB-Serial MCU in QFN-32 package (CAD U3 at [-14.35, -8.00]) */}
      <group position={[-14.35, 2.1, -8.00]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[5.0, 1.0, 5.0]} />
        </mesh>
        <mesh position={[-1.8, 0.51, -1.8]}>
          <cylinderGeometry args={[0.25, 0.25, 0.05, 12]} />
          <meshBasicMaterial color="#64748B" />
        </mesh>
      </group>

      {/* 16MHz Quartz Crystal Oscillator for ATmega16U2 (CAD Y1 at [-15.37, 0.51]) */}
      <group position={[-15.37, 3.4, 0.51]}>
        {/* Oblong silver can */}
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[10.5, 3.2, 4.2]} />
        </mesh>
        {/* Rounded oval ends */}
        {[-5.25, 5.25].map((cx_i, i) => (
          <mesh key={`crystal-end-${i}`} position={[cx_i, 0, 0]} material={materials.usbMetal}>
            <cylinderGeometry args={[2.1, 2.1, 3.2, 20]} />
          </mesh>
        ))}
        {/* Laser marked 16.000 top face */}
        {crystalTexture && (
          <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.5, 3.6]} />
            <meshBasicMaterial map={crystalTexture} transparent opacity={0.85} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* 16MHz Ceramic Resonator for ATmega328P (CAD Y2 at [6.98, 1.78]) */}
      <group position={[6.98, 2.0, 1.78]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[3.2, 1.0, 1.3]} />
        </mesh>
        {[-1.0, 0, 1.0].map((lx, idx) => (
          <mesh key={`y2-term-${idx}`} position={[lx, -0.3, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.4, 0.3, 1.4]} />
          </mesh>
        ))}
      </group>

      {/* 5V Voltage Regulator (CAD U1 NCP1117ST50T3G at [-26.54, 9.27]) */}
      <group position={[-26.54, 2.4, 9.27]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[6.5, 1.6, 3.5]} />
        </mesh>
        <mesh position={[0, 0.6, 1.8]} material={materials.usbMetal}>
          <boxGeometry args={[3.4, 0.35, 1.6]} />
        </mesh>
        {[-2.0, 0, 2.0].map((lx, idx) => (
          <mesh key={`ams-lead-${idx}`} position={[lx, -0.4, -2.1]} material={materials.solderSilver}>
            <boxGeometry args={[0.8, 0.25, 1.2]} />
          </mesh>
        ))}
      </group>

      {/* 3.3V LP2985-33 Voltage Regulator (CAD U2 at [-12.32, 11.43]) */}
      <group position={[-12.32, 2.0, 11.43]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[2.9, 0.9, 1.6]} />
        </mesh>
        {[-0.95, 0, 0.95].map((lx, idx) => (
          <mesh key={`u2-lead-${idx}`} position={[lx, -0.3, 0.9]} material={materials.solderSilver}>
            <boxGeometry args={[0.35, 0.2, 0.4]} />
          </mesh>
        ))}
      </group>

      {/* LMV358 Dual Op-Amp (CAD U5 at [-15.24, 6.35]) */}
      <group position={[-15.24, 2.1, 6.35]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[3.1, 1.0, 3.1]} />
        </mesh>
        {[-0.97, -0.32, 0.32, 0.97].map((lx, idx) => (
          <group key={`u5-leads-${idx}`}>
            <mesh position={[lx, -0.3, -1.7]} material={materials.solderSilver}>
              <boxGeometry args={[0.3, 0.2, 0.5]} />
            </mesh>
            <mesh position={[lx, -0.3, 1.7]} material={materials.solderSilver}>
              <boxGeometry args={[0.3, 0.2, 0.5]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* PC1 & PC2 (47µF 25V) Aluminum Electrolytic Capacitors (CAD PC2 at [-15.88, 17.53], PC1 at [-8.76, 17.53]) */}
      <group position={[-15.88, 5.0, 17.53]}>
        <mesh position={[0, -2.35, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.4, 0.8, 5.4]} />
        </mesh>
        <mesh material={materials.usbMetal} castShadow>
          <cylinderGeometry args={[2.5, 2.5, 5.5, 24]} />
        </mesh>
        {capTexture && (
          <mesh position={[0, 2.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.45, 24]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      <group position={[-8.76, 5.0, 17.53]}>
        <mesh position={[0, -2.35, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.4, 0.8, 5.4]} />
        </mesh>
        <mesh material={materials.usbMetal} castShadow>
          <cylinderGeometry args={[2.5, 2.5, 5.5, 24]} />
        </mesh>
        {capTexture && (
          <mesh position={[0, 2.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.45, 24]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      {/* Polyfuse 500mA F1 (CAD F1 at [-30.23, 0.13]) */}
      <group position={[-30.23, 1.9, 0.13]}>
        <mesh material={materials.fuseGold}>
          <boxGeometry args={[4.5, 0.8, 3.2]} />
        </mesh>
        {[-2.3, 2.3].map((x, i) => (
          <mesh key={`f1-term-${i}`} position={[x, 0, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.5, 0.85, 3.3]} />
          </mesh>
        ))}
      </group>

      {/* Reverse Polarity Protection Diode D1 (CAD D1 at [-12.70, 23.88]) */}
      <group position={[-12.70, 2.0, 23.88]}>
        <mesh material={materials.diodeBlack}>
          <boxGeometry args={[4.5, 1.2, 2.4]} />
        </mesh>
        <mesh position={[-1.3, 0.61, 0]}>
          <boxGeometry args={[0.6, 0.05, 2.3]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        {[-2.3, 2.3].map((x, i) => (
          <mesh key={`d1-lead-${i}`} position={[x, -0.3, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.6, 0.35, 1.8]} />
          </mesh>
        ))}
      </group>

      {/* ATmega328P DIP-28 IC Package with Dual-Wipe Socket (CAD ZU4 at [12.06, 10.29]) */}
      <group position={[12.06, 4.2, 10.29]}>
        {/* Black DIP socket base */}
        <mesh position={[0, -1.7, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[35.5, 1.8, 9.5]} />
        </mesh>
        {/* Lower molded black DIP body (y = -1.60 to +1.18) */}
        <mesh position={[0, -0.21, 0]} material={materials.icPlastic} castShadow>
          <boxGeometry args={[35.0, 2.78, 8.2]} />
        </mesh>
        {/* Upper molded cap with genuine 3D semicircular Pin-1 notch indentation on left (-X) edge (y = +1.18 to +1.60) */}
        <mesh position={[0, 1.18, 0]} geometry={atmegaTopCapGeo} material={materials.icPlastic} castShadow />
        {/* Dark recessed floor inside the semicircular Pin-1 notch */}
        <mesh position={[-17.5, 1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.52, 24, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#06090F" roughness={0.85} />
        </mesh>
        {/* Crisp Pin-1 circular dimple & chamfer rim on bottom-left corner */}
        <mesh position={[-14.8, 1.62, 2.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.78, 20]} />
          <meshBasicMaterial color="#94A3B8" />
        </mesh>
        <mesh position={[-14.8, 1.62, 2.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.52, 20]} />
          <meshBasicMaterial color="#090D16" />
        </mesh>
        {/* Laser etched marking: AIMEL 35473D / ATMEGA328P-PU */}
        {atmegaTexture && (
          <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[26, 6.2]} />
            <meshBasicMaterial map={atmegaTexture} transparent opacity={0.88} depthWrite={false} />
          </mesh>
        )}
        {/* 28 Metallic lead pins entering DIP socket */}
        {Array.from({ length: 14 }).map((_, idx) => {
          const px = -16.51 + idx * 2.54;
          return (
            <group key={`dip-pin-${idx}`}>
              <mesh position={[px, -1.1, -4.5]} material={materials.solderSilver}>
                <boxGeometry args={[0.6, 2.2, 0.8]} />
              </mesh>
              <mesh position={[px, -1.1, 4.5]} material={materials.solderSilver}>
                <boxGeometry args={[0.6, 2.2, 0.8]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ICSP Header (2x3 male gold pin header for ATmega328P - CAD ICSP at [30.61, -1.27]) */}
      <group position={[30.61, 3.8, -1.27]}>
        <mesh position={[0, -0.6, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.0, 2.2, 7.5]} />
        </mesh>
        {[-1.27, 1.27].map((px, ix) =>
          [-2.54, 0, 2.54].map((pz, iz) => (
            <mesh key={`icsp-${ix}-${iz}`} position={[px, 1.5, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.64, 5.2, 0.64]} />
            </mesh>
          ))
        )}
      </group>

      {/* Glowing Power ON LED (CAD ON at [24.13, -9.91]) */}
      <group position={[24.13, 2.5, -9.91]}>
        {/* SMD 0805 Package End-caps */}
        <mesh position={[-0.8, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.3, 0.75, 1.0]} />
        </mesh>
        <mesh position={[0.8, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.3, 0.75, 1.0]} />
        </mesh>
        {/* Central Epoxy Body */}
        <mesh material={ledState.pwrLedOn ? materials.ledOnActive : materials.ledOnInactive}>
          <boxGeometry args={[1.3, 0.8, 0.96]} />
        </mesh>
        {/* Vibrant Glowing Lens & Halo Bloom */}
        {ledState.pwrLedOn && (
          <>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.85, 16, 16]} />
              <meshBasicMaterial color="#00FF66" transparent opacity={0.7} />
            </mesh>
            <pointLight position={[0, 2.0, 0]} color="#00FF66" intensity={14} distance={35} decay={2} />
          </>
        )}
      </group>

      {/* L (Pin 13) Built-in LED (CAD L at [-6.35, -15.49]) — driven strictly by D13 firmware state */}
      <group position={[-6.35, 2.5, -15.49]}>
        {/* SMD 0805 Package End-caps */}
        <mesh position={[-0.8, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.3, 0.75, 1.0]} />
        </mesh>
        <mesh position={[0.8, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.3, 0.75, 1.0]} />
        </mesh>
        {/* Central Epoxy Body */}
        <mesh material={ledState.userLedOn ? materials.ledLActive : materials.ledLInactive}>
          <boxGeometry args={[1.3, 0.8, 0.96]} />
        </mesh>
        {ledState.userLedOn && (
          <>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.75, 16, 16]} />
              <meshBasicMaterial color="#FFAA00" transparent opacity={Math.max(0.15, 0.65 * ledState.userLedBrightness)} />
            </mesh>
            <pointLight position={[0, 1.5, 0]} color="#FFAA00" intensity={6 * ledState.userLedBrightness} distance={20} decay={2} />
          </>
        )}
      </group>

      {/* TX / RX SMD LEDs (CAD TX at [-6.35, -9.91], RX at [-6.35, -7.62]) — pulsed by Serial UART TX/RX */}
      <group position={[-6.35, 2.4, -9.91]}>
        <mesh position={[-0.7, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.25, 0.65, 0.85]} />
        </mesh>
        <mesh position={[0.7, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.25, 0.65, 0.85]} />
        </mesh>
        <mesh material={ledState.txLedOn ? materials.ledTxRxActive : materials.ledTxRxInactive}>
          <boxGeometry args={[1.15, 0.7, 0.82]} />
        </mesh>
        {ledState.txLedOn && (
          <>
            <mesh position={[0, 0.4, 0]}>
              <sphereGeometry args={[0.7, 14, 14]} />
              <meshBasicMaterial color="#FBBF24" transparent opacity={0.75} />
            </mesh>
            <pointLight position={[0, 1.4, 0]} color="#FBBF24" intensity={6} distance={18} decay={2} />
          </>
        )}
      </group>

      <group position={[-6.35, 2.4, -7.62]}>
        <mesh position={[-0.7, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.25, 0.65, 0.85]} />
        </mesh>
        <mesh position={[0.7, 0, 0]} material={materials.ledCapSilver}>
          <boxGeometry args={[0.25, 0.65, 0.85]} />
        </mesh>
        <mesh material={ledState.rxLedOn ? materials.ledTxRxActive : materials.ledTxRxInactive}>
          <boxGeometry args={[1.15, 0.7, 0.82]} />
        </mesh>
        {ledState.rxLedOn && (
          <>
            <mesh position={[0, 0.4, 0]}>
              <sphereGeometry args={[0.7, 14, 14]} />
              <meshBasicMaterial color="#FBBF24" transparent opacity={0.75} />
            </mesh>
            <pointLight position={[0, 1.4, 0]} color="#FBBF24" intensity={6} distance={18} decay={2} />
          </>
        )}
      </group>

      {/* Female Pin Header Strips - 4 Authentic Separate Blocks with 160mil Gap from A000066.PDF */}
      {/* 1. Top Left: 10-Pin Digital / PWM / I2C Header (SCL..8) */}
      <mesh position={[-12.73, 5.86, -23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[25.4, 8.5, 2.5]} />
      </mesh>
      {/* 2. Top Right: 8-Pin Digital / Serial Header (7..RX0) */}
      <mesh position={[12.19, 5.86, -23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[20.32, 8.5, 2.5]} />
      </mesh>
      {/* 3. Bottom Left: 8-Pin Power Header (IOREF..VIN) */}
      <mesh position={[-11.46, 5.86, 23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[20.32, 8.5, 2.5]} />
      </mesh>
      {/* 4. Bottom Right: 6-Pin Analog In Header (A0..A5) */}
      <mesh position={[9.65, 5.86, 23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[15.24, 8.5, 2.5]} />
      </mesh>

      {/* Dedicated SCL & SDA Receptacle Sockets on 10-Pin Header */}
      {[-24.16, -21.62].map((sclX, si) => (
        <group key={`scl-sda-receptacle-${si}`} position={[sclX, 0, -23.0]}>
          <mesh position={[0, 10.12, 0]}>
            <boxGeometry args={[1.3, 0.2, 1.3]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
          <mesh position={[0, 9.95, 0]} material={materials.goldPin}>
            <boxGeometry args={[0.6, 0.1, 0.6]} />
          </mesh>
        </group>
      ))}

      {/* Clickable 3D Pin Anchors with Authentic Female Receptacle Sockets & Gold Leaf Contacts on Top of Headers */}
      {ARDUINO_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={[pin.localPos[0], 0, pin.localPos[2]]}>
            {/* Dark recessed socket entry hole at top of header (y = 10.12) */}
            <mesh position={[0, 10.12, 0]}>
              <boxGeometry args={[1.3, 0.2, 1.3]} />
              <meshBasicMaterial color={isHovered ? '#1E293B' : '#0B0F19'} />
            </mesh>
            {/* Gold leaf contact visible inside socket */}
            <mesh position={[0, 9.95, 0]} material={materials.goldPin}>
              <boxGeometry args={[0.6, 0.1, 0.6]} />
            </mesh>

            {/* Responsive Click & Hover Target */}
            <mesh
              position={[0, 6.1, 0]}
              renderOrder={100}
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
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
              <boxGeometry args={[2.4, 8.8, 2.4]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
