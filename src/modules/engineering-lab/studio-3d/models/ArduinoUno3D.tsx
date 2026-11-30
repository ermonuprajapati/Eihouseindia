'use client';

import React, { useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';

export interface ArduinoUno3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  isSelected?: boolean;
  isUsbPlugged?: boolean;
  isDcJackPlugged?: boolean;
  onToggleUsb?: () => void;
  isPowered?: boolean;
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

  // Common PBR materials for hardware realism matching robotics-lab.si & authentic hardware
  const materials = useMemo(() => {
    return {
      pcbSubstrate: new THREE.MeshStandardMaterial({
        color: '#007077', // Base core FR-4
        roughness: 0.35,
        metalness: 0.05,
      }),
      usbMetal: new THREE.MeshStandardMaterial({
        color: '#DCE3EB',
        metalness: 0.92,
        roughness: 0.18,
      }),
      usbPlugMetal: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.12,
      }),
      usbCablePvc: new THREE.MeshStandardMaterial({
        color: '#0284C7', // Arduino royal blue cable jacket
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
        color: '#B45309', // tan ceramic 0805
        roughness: 0.48,
      }),
      smdResistor: new THREE.MeshStandardMaterial({
        color: '#0F172A', // black 0805
        roughness: 0.35,
      }),
      ledOnActive: new THREE.MeshStandardMaterial({
        color: '#22C55E',
        emissive: new THREE.Color('#22C55E'),
        emissiveIntensity: 2.8,
        roughness: 0.2,
      }),
      ledOnInactive: new THREE.MeshStandardMaterial({
        color: '#14532D',
        roughness: 0.7,
      }),
      ledLActive: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: new THREE.Color('#F59E0B'),
        emissiveIntensity: 1.0,
        roughness: 0.2,
      }),
      ledLInactive: new THREE.MeshStandardMaterial({
        color: '#78350F',
        roughness: 0.7,
      }),
    };
  }, []);

  useEffect(() => {
    materials.usbCablePvc.color.set(usbHovered ? '#38BDF8' : '#0284C7');
    materials.pcbSubstrate.color.set(isSelected ? '#00878F' : '#007077');
  }, [materials, usbHovered, isSelected]);

  // High-Resolution 2048x1536 Opaque Artwork: Solder Mask, Copper Traces, Solder Pads, Vias & Official Arduino Silkscreen Matching Arduino.png & R3.PDF
  const pcbTopTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1536;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Coordinate conversion formula from 3D mm to Canvas 2048x1536 pixels
    const cx = (x: number) => ((x + 34.3) / 68.6) * 2048;
    const cy = (z: number) => ((z + 26.7) / 53.4) * 1536;

    // 1. Solid Authentic Italian Arduino Turquoise Cyan Solder Mask Background
    ctx.fillStyle = '#00878F';
    ctx.fillRect(0, 0, 2048, 1536);

    // 2. Copper Ground Plane Isolation Borders & Signal Route Traces
    ctx.strokeStyle = '#00757D';
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // ATmega328P signal traces routing to top and bottom headers
    for (let i = 0; i < 14; i++) {
      const pinX = -7.01 + i * 2.54;
      // Top header trace
      ctx.beginPath();
      ctx.moveTo(cx(pinX), cy(3.5));
      ctx.lineTo(cx(pinX), cy(-6.0));
      ctx.lineTo(cx(pinX + (i > 7 ? 2.5 : -2.5)), cy(-12.0));
      ctx.lineTo(cx(pinX + (i > 7 ? 2.5 : -2.5)), cy(-20.5));
      ctx.stroke();

      // Bottom header trace
      ctx.beginPath();
      ctx.moveTo(cx(pinX), cy(12.5));
      ctx.lineTo(cx(pinX), cy(16.5));
      ctx.lineTo(cx(pinX + (i > 6 ? 2.5 : -2.5)), cy(19.0));
      ctx.lineTo(cx(pinX + (i > 6 ? 2.5 : -2.5)), cy(20.5));
      ctx.stroke();
    }

    // USB differential data traces
    ctx.beginPath();
    ctx.moveTo(cx(-20.0), cy(-11.0));
    ctx.lineTo(cx(-17.0), cy(-11.0));
    ctx.lineTo(cx(-15.5), cy(-8.5));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx(-20.0), cy(-12.0));
    ctx.lineTo(cx(-17.0), cy(-12.0));
    ctx.lineTo(cx(-14.5), cy(-8.5));
    ctx.stroke();

    // Heavy power bus traces
    ctx.lineWidth = 6.0;
    ctx.strokeStyle = '#006C74';
    ctx.beginPath();
    ctx.moveTo(cx(-14.0), cy(3.5));
    ctx.lineTo(cx(-11.46), cy(20.5));
    ctx.stroke();

    // 3. Plated Through-Hole Vias (Annular gold/tin ring + dark hole core)
    const viaCoords = [
      { x: -16.0, z: -10.0 }, { x: -12.0, z: -11.0 }, { x: -10.0, z: -8.0 },
      { x: -5.0, z: -15.0 }, { x: -2.0, z: -18.0 }, { x: 5.0, z: -16.0 },
      { x: 12.0, z: -16.0 }, { x: 18.0, z: -17.0 }, { x: 24.0, z: -15.0 },
      { x: -12.0, z: 8.0 }, { x: -5.0, z: 10.0 }, { x: -2.0, z: 8.0 },
      { x: 3.0, z: 6.0 }, { x: 6.0, z: 12.0 }, { x: 14.0, z: 14.0 },
      { x: 22.0, z: 12.0 }, { x: 28.0, z: 14.0 }, { x: -22.0, z: 18.0 },
      { x: -15.0, z: 19.0 }, { x: -7.0, z: 18.0 }, { x: 0.0, z: 18.0 },
      { x: 8.0, z: 18.0 }, { x: 18.0, z: 18.0 }, { x: 25.0, z: 5.0 },
      { x: 25.0, z: -7.0 }, { x: 28.0, z: -12.0 }, { x: -25.0, z: -3.0 },
    ];
    viaCoords.forEach((v) => {
      ctx.fillStyle = '#C0C7D0';
      ctx.beginPath();
      ctx.arc(cx(v.x), cy(v.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#060A10';
      ctx.beginPath();
      ctx.arc(cx(v.x), cy(v.z), 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Component Solder Pads (Silver/tin finish)
    ctx.fillStyle = '#D1D5DB';
    for (let i = 0; i < 14; i++) {
      const px = -7.01 + i * 2.54;
      ctx.fillRect(cx(px) - 4, cy(3.4) - 6, 8, 12);
      ctx.fillRect(cx(px) - 4, cy(12.6) - 6, 8, 12);
    }

    // 5. Official Arduino Silkscreen Graphics Matching Arduino.png & R3.PDF
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';

    // Helper to draw vertical silkscreen text aligned with header pins (matching Arduino.png)
    const drawVerticalText = (text: string, x: number, y: number, align: CanvasTextAlign = 'center') => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 2); // Downward vertical orientation matching Arduino.png
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };

    // A. Main Branding: Official Arduino Infinity Logo
    // Left ribbon loop with cutout negative '—'
    ctx.beginPath();
    ctx.arc(cx(5.2), cy(-9.0), 34, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx(5.2), cy(-9.0), 22, 0, Math.PI * 2);
    ctx.fillStyle = '#00878F';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('—', cx(5.2), cy(-9.0));

    // Right ribbon loop with cutout positive '+'
    ctx.beginPath();
    ctx.arc(cx(10.0), cy(-9.0), 34, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx(10.0), cy(-9.0), 22, 0, Math.PI * 2);
    ctx.fillStyle = '#00878F';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('+', cx(10.0), cy(-9.0));

    // Registered trademark symbol ®
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('®', cx(12.6), cy(-11.8));

    // Official bold "ARDUINO" wordmark under infinity logo
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('ARDUINO', cx(7.6), cy(-3.6));

    // B. Official "( UNO )" Box + adjacent "R3" (Matching Arduino.png)
    const boxX = cx(1.0);
    const boxY = cy(-1.4);
    const boxW = 144;
    const boxH = 58;
    const boxR = 10;
    ctx.lineWidth = 4.0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(boxX + boxR, boxY);
    ctx.lineTo(boxX + boxW - boxR, boxY);
    ctx.arcTo(boxX + boxW, boxY, boxX + boxW, boxY + boxR, boxR);
    ctx.arcTo(boxX + boxW, boxY + boxH, boxX + boxW - boxR, boxY + boxH, boxR);
    ctx.lineTo(boxX + boxR, boxY + boxH);
    ctx.arcTo(boxX, boxY + boxH, boxX, boxY + boxH - boxR, boxR);
    ctx.arcTo(boxX, boxY, boxX + boxR, boxY, boxR);
    ctx.closePath();
    ctx.stroke();

    // "UNO" inside box
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 38px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('UNO', boxX + boxW / 2, boxY + boxH / 2 + 1);

    // "R3" adjacent to box
    ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('R3', cx(11.2), cy(0.4));

    // C. Official "ARDUINO.CC" silkscreen above ATmega328P
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('ARDUINO.CC', cx(11.2), cy(3.8));

    // D. Top Digital Header Labels (Vertical Numbers 1:1 with ARDUINO_PINS from Arduino.png)
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    const topPinLabels = [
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
      drawVerticalText(p.text, cx(p.x), cy(-19.2), 'center');
    });

    // Outline boxes and section headers
    ctx.lineWidth = 3.0;
    ctx.strokeStyle = '#FFFFFF';
    // Bounding box around 13..8
    ctx.strokeRect(cx(-15.1), cy(-21.8), cx(-0.2) - cx(-15.1), 112);
    // Bounding box around GND
    ctx.strokeRect(cx(-17.6), cy(-21.8), cx(-15.4) - cx(-17.6), 112);
    // Bounding box around 7..2
    ctx.strokeRect(cx(2.2), cy(-21.8), cx(17.1) - cx(2.2), 112);
    // Bounding box around TX/RX
    ctx.strokeRect(cx(17.4), cy(-21.8), cx(22.2) - cx(17.4), 112);

    // Horizontal "DIGITAL - PWM~" label below 13..8
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('DIGITAL - PWM~', cx(-7.65), cy(-14.2));

    // E. Bottom Power & Analog Header Labels (Vertical Numbers 1:1 with ARDUINO_PINS from Arduino.png)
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

    // Bounding outline boxes for Power & Analog sections
    ctx.strokeRect(cx(-20.2), cy(16.5), cx(-2.7) - cx(-20.2), 115);
    ctx.strokeRect(cx(-9.9), cy(16.5), cx(-5.3) - cx(-9.9), 115); // Shared box around dual GND
    ctx.strokeRect(cx(2.2), cy(16.5), cx(17.1) - cx(2.2), 115);

    // Section title headers
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('POWER', cx(-11.5), cy(15.0));
    ctx.fillText('ANALOG IN', cx(9.65), cy(15.0));

    // F. Status Indicator Markings (Matching Arduino.png)
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ON', cx(16.0), cy(-10.5));
    ctx.fillText('L', cx(-11.5), cy(-12.5));
    ctx.fillText('TX', cx(-11.5), cy(-9.0));
    ctx.fillText('RX', cx(-11.5), cy(-5.5));

    // G. ICSP & Reset Switch Markings
    ctx.font = 'bold 20px sans-serif';
    drawVerticalText('ICSP', cx(27.5), cy(-5.0));
    drawVerticalText('RESET', cx(-28.0), cy(-17.5));

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // Dedicated laser marking texture for ATmega328P DIP-28 top face (AIMEL / ATMEGA328P-PU from Arduino.png)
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
    ctx.fillText('AIMEL 2020YGB', 256, 42);
    ctx.font = 'bold 32px monospace';
    ctx.fillText('ATMEGA328P-PU', 256, 86);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Stamped top face texture for PC1/PC2 47µF 25V aluminum electrolytic capacitors (from Arduino.png)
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
      Object.values(materials).forEach((m) => m.dispose());
      pcbTopTexture?.dispose();
      atmegaTexture?.dispose();
      capTexture?.dispose();
      crystalTexture?.dispose();
    };
  }, [usbCableTubeGeo, materials, pcbTopTexture, atmegaTexture, capTexture, crystalTexture]);

  const activePowered = !suppressExternalCables && isPowered && (isUsbPlugged || isDcJackPlugged);

  return (
    <group position={position} rotation={rotation}>
      {/* Selection Glow Indicator */}
      {isSelected && (
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[72, 1, 56]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
      )}

      {/* Main Solid PCB Substrate (68.6mm x 1.6mm x 53.4mm) - Non-flickering rock-solid base */}
      <mesh position={[0, 0.8, 0]} material={materials.pcbSubstrate} castShadow receiveShadow>
        <boxGeometry args={[68.6, 1.6, 53.4]} />
      </mesh>

      {/* Rock-Solid Opaque PCB Top Surface with Official Silkscreen, Branding & Pin Labels (Zero Z-Fighting) */}
      {pcbTopTexture && (
        <mesh position={[0, 1.605, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[68.6, 53.4]} />
          <meshStandardMaterial
            map={pcbTopTexture}
            roughness={0.28}
            metalness={0.08}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      )}

      {/* 4 Standard Uno M3 Corner Mounting Holes with Copper/Tin Annular Rings */}
      {[
        { x: -20.32, z: -24.13 },
        { x: 30.48, z: -17.78 },
        { x: 30.48, z: 10.16 },
        { x: -20.32, z: 24.13 },
      ].map((hole, i) => (
        <group key={`mhole-${i}`} position={[hole.x, 1.61, hole.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.6, 2.9, 28]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <cylinderGeometry args={[1.6, 1.6, 1.8, 16]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        </group>
      ))}

      {/* USB Type-B Port on Board (Authentic Stamped Nickel Shell with Latch Windows & Tabs) */}
      <group position={[-27.8, 7.1, -11.5]}>
        {/* Main brushed metal shell body */}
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
          <boxGeometry args={[15.5, 11.0, 12.0]} />
        </mesh>

        {/* Top folded seam */}
        <mesh position={[0, 5.52, 0]}>
          <boxGeometry args={[15.6, 0.2, 0.5]} />
          <meshBasicMaterial color="#94A3B8" />
        </mesh>

        {/* Side Grounding Spring Retention Tabs (matching physical USB-B jack) */}
        {[-5.2, 5.2].map((sz, si) => (
          <group key={`usb-side-tab-${si}`} position={[-1.0, 0, sz]}>
            <mesh material={materials.usbMetal}>
              <boxGeometry args={[4.0, 3.5, 0.3]} />
            </mesh>
            <mesh position={[0, 0, sz > 0 ? 0.2 : -0.2]}>
              <boxGeometry args={[2.5, 1.8, 0.1]} />
              <meshBasicMaterial color="#0B0F19" />
            </mesh>
          </group>
        ))}

        {/* Top retention tab */}
        <mesh position={[-1.0, 5.52, 0]} material={materials.usbMetal}>
          <boxGeometry args={[3.5, 0.2, 3.0]} />
        </mesh>

        {/* Recessed black socket cavity on left entry */}
        <mesh position={[-7.8, 0, 0]}>
          <boxGeometry args={[0.2, 9.2, 10.2]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>

        {/* White PBT internal insulator tongue */}
        <mesh position={[-6.2, -1.5, 0]}>
          <boxGeometry args={[2.8, 1.4, 7.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>

        {/* 4 Gold contact spring leaf pins */}
        {[-2.25, -0.75, 0.75, 2.25].map((z, idx) => (
          <mesh key={`usb-pin-${idx}`} position={[-5.4, -0.7, z]} material={materials.goldPin}>
            <boxGeometry args={[1.6, 0.22, 0.5]} />
          </mesh>
        ))}

        {/* 4 Grounded PCB Solder Mounting Tabs */}
        {[-6.0, 6.0].map((tx, ti) =>
          [-6.0, 6.0].map((tz, tz_i) => (
            <mesh key={`usb-tab-${ti}-${tz_i}`} position={[tx, -5.6, tz]} material={materials.solderSilver}>
              <boxGeometry args={[1.2, 0.6, 1.2]} />
            </mesh>
          ))
        )}
      </group>

      {/* EI House Interactive USB Type-B Cable Plug */}
      {!suppressExternalCables && (
        isUsbPlugged ? (
          <group
            position={[-27.8, 7.1, -11.5]}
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
          /* Unplugged USB cable resting near socket - click to plug in */
          <group
            position={[-50, 2.5, -11.5]}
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

      {/* DC Barrel Jack (High-Realism Molded PBT Body & 2.1mm Center Ground Pin) */}
      <group position={[-29.5, 6.2, 14.5]}>
        {/* Main PBT casing */}
        <mesh material={materials.barrelPlastic} castShadow>
          <boxGeometry args={[13.5, 9.2, 9.0]} />
        </mesh>
        {/* Top slot cutout */}
        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[11.0, 0.4, 2.0]} />
          <meshBasicMaterial color="#05080E" />
        </mesh>
        {/* Front circular collar */}
        <mesh position={[-6.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[4.2, 4.2, 0.6, 24]} />
          <meshStandardMaterial color="#0A0A0A" roughness={0.6} />
        </mesh>
        {/* Inner socket bore */}
        <mesh position={[-4.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[3.2, 3.2, 4.5, 24]} />
          <meshBasicMaterial color="#05080E" />
        </mesh>
        {/* Inner 2.1mm center metallic ground pin */}
        <mesh position={[-3.5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbMetal}>
          <cylinderGeometry args={[1.05, 1.05, 5.0, 16]} />
        </mesh>
        {/* 3 Solder Terminal Tabs */}
        {[-4.0, 0, 4.0].map((sx, si) => (
          <mesh key={`dc-tab-${si}`} position={[sx, -4.7, 0]} material={materials.solderSilver}>
            <boxGeometry args={[1.5, 0.6, 1.2]} />
          </mesh>
        ))}
      </group>

      {/* DC Barrel Jack Cable Plug when active */}
      {isDcJackPlugged && !suppressExternalCables && (
        <group position={[-29.5, 6.2, 14.5]}>
          <mesh position={[-8, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.usbPlugMetal}>
            <cylinderGeometry args={[2.7, 2.7, 7, 16]} />
          </mesh>
          <mesh position={[-16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[4.5, 4.5, 12, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
          <mesh position={[-32, -3, 0]} rotation={[0, 0, Math.PI / 3]}>
            <cylinderGeometry args={[2.2, 2.2, 24, 12]} />
            <meshStandardMaterial color="#111827" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* AMS1117-5.0 Voltage Regulator with Large Metallic Heatsink Tab & Gull-Wing Leads */}
      <group position={[-17.0, 2.4, -2.5]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[6.5, 1.6, 3.5]} />
        </mesh>
        {/* Large metallic heatsink tab on back */}
        <mesh position={[0, 0.6, 1.8]} material={materials.usbMetal}>
          <boxGeometry args={[3.4, 0.35, 1.6]} />
        </mesh>
        {/* Solder fillet on heatsink tab */}
        <mesh position={[0, -0.6, 2.4]} material={materials.solderSilver}>
          <boxGeometry args={[3.8, 0.4, 0.8]} />
        </mesh>
        {/* 3 Front Gullwing Leads with Solder Fillets */}
        {[-2.0, 0, 2.0].map((lx, idx) => (
          <group key={`ams-lead-${idx}`} position={[lx, -0.4, -2.1]}>
            <mesh material={materials.usbMetal}>
              <boxGeometry args={[0.8, 0.25, 1.2]} />
            </mesh>
            <mesh position={[0, -0.2, -0.4]} material={materials.solderSilver}>
              <boxGeometry args={[1.0, 0.3, 0.6]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* PC1 (Input Filter 47µF/25V) Aluminum Electrolytic Capacitor with Black SMT Base - Side by side with PC2 matching Arduino.png */}
      <group position={[-17.5, 5.16, 14.0]}>
        {/* Black Square Thermoplastic SMT Base with Chamfered Corners */}
        <mesh position={[0, -2.4, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.4, 0.8, 5.4]} />
        </mesh>
        {/* 2 Solder Lugs */}
        {[-2.8, 2.8].map((lx, li) => (
          <mesh key={`pc1-lug-${li}`} position={[lx, -2.6, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.8, 0.3, 1.8]} />
          </mesh>
        ))}
        {/* Brushed Aluminum Cylinder Can */}
        <mesh material={materials.usbMetal} castShadow>
          <cylinderGeometry args={[2.5, 2.5, 5.5, 28]} />
        </mesh>
        {/* Stamped top disc with black crescent polarity marking */}
        {capTexture && (
          <mesh position={[0, 2.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.45, 28]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      {/* PC2 (Output Filter 47µF/25V) Aluminum Electrolytic Capacitor with Black SMT Base - Side by side with PC1 matching Arduino.png */}
      <group position={[-11.5, 5.16, 14.0]}>
        {/* Black Square Thermoplastic SMT Base with Chamfered Corners */}
        <mesh position={[0, -2.4, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.4, 0.8, 5.4]} />
        </mesh>
        {/* 2 Solder Lugs */}
        {[-2.8, 2.8].map((lx, li) => (
          <mesh key={`pc2-lug-${li}`} position={[lx, -2.6, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.8, 0.3, 1.8]} />
          </mesh>
        ))}
        {/* Brushed Aluminum Cylinder Can */}
        <mesh material={materials.usbMetal} castShadow>
          <cylinderGeometry args={[2.5, 2.5, 5.5, 28]} />
        </mesh>
        {/* Stamped top disc with black crescent polarity marking */}
        {capTexture && (
          <mesh position={[0, 2.76, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.45, 28]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      {/* ICSP Header (2x3 male gold pin header for ATmega328P) at right edge */}
      <group position={[27.5, 3.2, -1.0]}>
        <mesh position={[0, 0.6, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.2, 2.2, 7.8]} />
        </mesh>
        {[-1.27, 1.27].map((px, ix) =>
          [-2.54, 0, 2.54].map((pz, iz) => (
            <mesh key={`icsp-${ix}-${iz}`} position={[px, 3.2, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.64, 5.2, 0.64]} />
            </mesh>
          ))
        )}
      </group>

      {/* ICSP1 Header (2x3 male gold pin header for ATmega16U2) near USB */}
      <group position={[-16.5, 3.2, -15.5]}>
        <mesh position={[0, 0.6, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.0, 2.2, 7.5]} />
        </mesh>
        {[-1.27, 1.27].map((px, ix) =>
          [-2.54, 0, 2.54].map((pz, iz) => (
            <mesh key={`icsp1-${ix}-${iz}`} position={[px, 3.2, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.64, 5.2, 0.64]} />
            </mesh>
          ))
        )}
      </group>

      {/* ATmega16U2 USB-Serial MCU in QFN-32 package */}
      <group position={[-14.0, 2.1, -8.0]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[5.0, 0.9, 5.0]} />
        </mesh>
        {/* Pin 1 indentation dot */}
        <mesh position={[-1.8, 0.46, -1.8]}>
          <cylinderGeometry args={[0.25, 0.25, 0.05, 12]} />
          <meshBasicMaterial color="#64748B" />
        </mesh>
      </group>

      {/* 16MHz Quartz Crystal Resonator for USB-Serial */}
      <group position={[-19.0, 2.0, -8.0]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[3.2, 0.9, 1.6]} />
        </mesh>
        {[-1.6, 1.6].map((tx, ti) => (
          <mesh key={`u2-xtal-pad-${ti}`} position={[tx, -0.4, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.4, 0.2, 1.2]} />
          </mesh>
        ))}
      </group>

      {/* ATmega328P DIP-28 IC Package with Dual-Wipe Socket, Notch, Dimple, and 28 Metallic Leads */}
      <group position={[9.5, 4.4, 8.0]}>
        {/* Dual-wipe black DIP socket base with central ladder opening */}
        <mesh position={[0, -1.4, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[36.0, 1.6, 9.6]} />
        </mesh>
        {/* Central ladder window cutout exposing PCB underneath */}
        <mesh position={[0, -1.38, 0]}>
          <boxGeometry args={[28.0, 1.62, 5.0]} />
          <meshBasicMaterial color="#00878F" />
        </mesh>

        {/* Black plastic DIP body */}
        <mesh material={materials.icPlastic} castShadow>
          <boxGeometry args={[35.5, 3.2, 8.5]} />
        </mesh>

        {/* Semi-circular notch on pin 1 end (left edge) */}
        <mesh position={[-17.75, 0.9, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.3, 1.3, 0.4, 16, 1, false, 0, Math.PI]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>

        {/* Pin 1 indentation dot */}
        <mesh position={[-15.0, 1.62, 2.8]}>
          <cylinderGeometry args={[0.55, 0.55, 0.1, 16]} />
          <meshBasicMaterial color="#475569" />
        </mesh>

        {/* Laser-etched marking: AIMEL 2020YGB / ATMEGA328P-PU */}
        {atmegaTexture && (
          <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[26, 6.2]} />
            <meshBasicMaterial map={atmegaTexture} transparent opacity={0.88} depthWrite={false} />
          </mesh>
        )}

        {/* 28 Metallic lead pins entering DIP socket */}
        {Array.from({ length: 14 }).map((_, idx) => {
          const px = -16.51 + idx * 2.54;
          return (
            <group key={`dip-pin-${idx}`}>
              <mesh position={[px, -1.1, -4.6]} material={materials.solderSilver}>
                <boxGeometry args={[0.6, 2.2, 0.8]} />
              </mesh>
              <mesh position={[px, -1.1, 4.6]} material={materials.solderSilver}>
                <boxGeometry args={[0.6, 2.2, 0.8]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 16MHz Quartz Crystal Oscillator for ATmega328P (HC-49/US Oval Silver Can with Laser Stamp matching Arduino.png) */}
      <group position={[-14.5, 3.5, 4.0]}>
        {/* Black insulating base spacer underneath */}
        <mesh position={[0, -1.3, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[10.8, 0.4, 4.6]} />
        </mesh>
        {/* Flared bottom sealing rim */}
        <mesh position={[0, -0.9, 0]} material={materials.usbMetal}>
          <boxGeometry args={[11.5, 0.4, 5.0]} />
        </mesh>
        {/* Main oblong silver can */}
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
            <meshBasicMaterial map={crystalTexture} transparent opacity={0.82} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* Surface Mount Status LEDs (Matching genuine Uno R3 layout) */}
      {/* 1. ON (Power) LED to the right of UNO badge at [16.0, 1.8, -8.0] */}
      <group position={[16.0, 1.8, -8.0]}>
        <mesh material={activePowered ? materials.ledOnActive : materials.ledOnInactive}>
          <boxGeometry args={[1.6, 0.6, 0.8]} />
        </mesh>
        {[-0.9, 0.9].map((sx, si) => (
          <mesh key={`on-cap-${si}`} position={[sx, 0, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.3, 0.65, 0.85]} />
          </mesh>
        ))}
      </group>
      {activePowered && (
        <pointLight position={[16.0, 3.2, -8.0]} color="#22C55E" intensity={1.8} distance={30} />
      )}

      {/* 2. L (Pin 13) Builtin Amber LED below D13 at [-9.0, 1.8, -12.5] */}
      <group position={[-9.0, 1.8, -12.5]}>
        <mesh material={activePowered ? materials.ledLActive : materials.ledLInactive}>
          <boxGeometry args={[1.6, 0.6, 0.8]} />
        </mesh>
        {[-0.9, 0.9].map((sx, si) => (
          <mesh key={`l-cap-${si}`} position={[sx, 0, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.3, 0.65, 0.85]} />
          </mesh>
        ))}
      </group>
      {activePowered && (
        <pointLight position={[-9.0, 3.2, -12.5]} color="#F59E0B" intensity={0.5} distance={20} />
      )}

      {/* TX / RX SMD LEDs below L LED at [-9.0, 1.8, -9.0] and [-9.0, 1.8, -5.5] */}
      {[-9.0, -5.5].map((lz, li) => (
        <group key={`txrx-led-${li}`} position={[-9.0, 1.8, lz]}>
          <mesh material={materials.ledLInactive}>
            <boxGeometry args={[1.4, 0.5, 0.8]} />
          </mesh>
          {[-0.8, 0.8].map((sx, si) => (
            <mesh key={`txrx-cap-${li}-${si}`} position={[sx, 0, 0]} material={materials.solderSilver}>
              <boxGeometry args={[0.25, 0.55, 0.85]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Reset Pushbutton at top-left corner beside USB connector (Matching Arduino.png) */}
      <group position={[-28.0, 2.7, -22.5]}>
        {/* Metal bracket housing */}
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[6.0, 2.2, 6.0]} />
        </mesh>
        {/* Circular collar */}
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[2.0, 2.0, 0.3, 20]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Red tactile actuator plunger */}
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[1.4, 1.4, 1.2, 18]} />
          <meshStandardMaterial color="#E11D48" roughness={0.32} />
        </mesh>
        {/* 4 corner metallic gull-wing solder leads with solder fillets */}
        {[-2.7, 2.7].map((lx, ix) =>
          [-2.7, 2.7].map((lz, iz) => (
            <mesh key={`rst-lead-${ix}-${iz}`} position={[lx, -0.8, lz]} material={materials.solderSilver}>
              <boxGeometry args={[0.8, 0.4, 0.8]} />
            </mesh>
          ))
        )}
      </group>

      {/* F1: 500mA Gold/Brass PTC Resettable Fuse (Behind USB port) */}
      <group position={[-21.0, 2.0, -1.5]}>
        <mesh material={materials.fuseGold}>
          <boxGeometry args={[4.2, 0.8, 2.4]} />
        </mesh>
        {/* Green dielectric bar */}
        <mesh position={[0, 0.41, 0]}>
          <boxGeometry args={[2.4, 0.05, 2.3]} />
          <meshBasicMaterial color="#15803D" />
        </mesh>
        {[-1.8, 1.8].map((x, i) => (
          <mesh key={`fuse-pad-${i}`} position={[x, -0.1, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.6, 0.5, 2.4]} />
          </mesh>
        ))}
      </group>

      {/* D1: M7 Reverse Polarity Protection Diode (Beside DC Jack) */}
      <group position={[-25.5, 2.2, 22.0]}>
        <mesh material={materials.diodeBlack}>
          <boxGeometry args={[4.5, 1.2, 2.4]} />
        </mesh>
        {/* White cathode band */}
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

      {/* LM358 Dual Op-Amp (SOIC-8 Auto-Voltage Comparator) */}
      <group position={[-14.5, 2.2, 9.5]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[5.0, 1.2, 4.0]} />
        </mesh>
        {/* Pin 1 dot */}
        <mesh position={[-1.8, 0.61, 1.3]}>
          <circleGeometry args={[0.3, 12]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        {/* 8 metallic gullwing leads with solder fillets */}
        {[-1.27, 0, 1.27].map((x, idx) => (
          <group key={`opamp-leads-${idx}`}>
            <mesh position={[x, -0.3, -2.3]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.25, 0.8]} />
            </mesh>
            <mesh position={[x, -0.3, 2.3]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.25, 0.8]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* LP2985-33 3.3V Low-Dropout Regulator (SOT-23-5) */}
      <group position={[-18.5, 2.0, 18.0]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[3.0, 0.9, 1.8]} />
        </mesh>
        {[-1.0, 0, 1.0].map((lx, li) => (
          <mesh key={`sot-lead-${li}`} position={[lx, -0.3, 1.1]} material={materials.solderSilver}>
            <boxGeometry args={[0.35, 0.2, 0.5]} />
          </mesh>
        ))}
      </group>

      {/* SMD 0805 Decoupling Ceramic Capacitors & Resistor Arrays */}
      {[
        { x: -22.0, z: 5.5 },
        { x: -14.0, z: -1.5 },
        { x: 3.5, z: 15.5 },
        { x: 22.0, z: -6.0 },
      ].map((cap, i) => (
        <group key={`smd-cap-${i}`} position={[cap.x, 1.95, cap.z]}>
          <mesh material={materials.smdCapacitor}>
            <boxGeometry args={[2.0, 0.7, 1.2]} />
          </mesh>
          {[-1.0, 1.0].map((cx_i, ci) => (
            <mesh key={`smd-cap-term-${ci}`} position={[cx_i, 0, 0]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.75, 1.25]} />
            </mesh>
          ))}
        </group>
      ))}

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

      {/* Clickable 3D Pin Anchors with Authentic Female Receptacle Sockets & Gold Leaf Contacts on Top of Headers */}
      {ARDUINO_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={[pin.localPos[0], 0, pin.localPos[2]]}>
            {/* Dark recessed female header receptacle socket at top of header (y = 10.12) */}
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
              position={[0, 6.0, 0]}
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
              <boxGeometry args={[2.4, 9.0, 2.4]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
