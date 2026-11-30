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

  // Smooth continuous CatmullRomCurve3 USB Cable Tube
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

  // Common materials
  const materials = useMemo(() => {
    return {
      pcb: new THREE.MeshStandardMaterial({
        color: '#00878F', // Authentic Arduino royal cyan-blue matching 60043.jpg
        roughness: 0.28,
        metalness: 0.08,
      }),
      usbMetal: new THREE.MeshStandardMaterial({
        color: '#D1D5DB',
        metalness: 0.85,
        roughness: 0.2,
      }),
      usbPlugMetal: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.9,
        roughness: 0.15,
      }),
      usbCablePvc: new THREE.MeshStandardMaterial({
        color: '#0284C7', // Arduino blue cable jacket
        roughness: 0.4,
      }),
      barrelPlastic: new THREE.MeshStandardMaterial({
        color: '#111827',
        roughness: 0.6,
      }),
      icPlastic: new THREE.MeshStandardMaterial({
        color: '#1F2937',
        roughness: 0.4,
      }),
      headerPlastic: new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.5,
      }),
      goldPin: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.9,
        roughness: 0.1,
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
        emissiveIntensity: 0.8,
      }),
      ledLInactive: new THREE.MeshStandardMaterial({
        color: '#78350F',
        roughness: 0.8,
      }),
      fuseGold: new THREE.MeshStandardMaterial({
        color: '#D97706',
        metalness: 0.85,
        roughness: 0.25,
      }),
      diodeBlack: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.4,
      }),
      smdCapacitor: new THREE.MeshStandardMaterial({
        color: '#B45309', // tan ceramic 0805
        roughness: 0.5,
      }),
      smdResistor: new THREE.MeshStandardMaterial({
        color: '#0F172A', // black 0805
        roughness: 0.35,
      }),
      solderSilver: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.9,
        roughness: 0.2,
      }),
    };
  }, []);

  useEffect(() => {
    materials.usbCablePvc.color.set(usbHovered ? '#38BDF8' : '#0284C7');
    materials.pcb.color.set(isSelected ? '#00A896' : '#00878F');
  }, [materials, usbHovered, isSelected]);

  // High-Resolution 1024x768 Silkscreen Texture (Exact Graphic Artwork from 60043.jpg)
  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 1024, 768);

    // 1. Subtle physical copper traces under solder mask (matching 60043.jpg)
    ctx.strokeStyle = '#007982';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Traces routing from MCU leads
    for (let i = 0; i < 14; i++) {
      const tx = 480 + i * 22;
      ctx.beginPath();
      ctx.moveTo(tx, 440);
      ctx.lineTo(tx, 380);
      ctx.lineTo(tx + (i > 7 ? 20 : -20), 340);
      ctx.lineTo(tx + (i > 7 ? 20 : -20), 160);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tx, 540);
      ctx.lineTo(tx, 580);
      ctx.lineTo(tx + (i > 6 ? 15 : -15), 620);
      ctx.stroke();
    }

    // Traces connecting USB and ATmega16U2
    ctx.beginPath();
    ctx.moveTo(140, 260);
    ctx.lineTo(260, 260);
    ctx.lineTo(300, 310);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(140, 275);
    ctx.lineTo(250, 275);
    ctx.lineTo(290, 325);
    ctx.stroke();

    // Power rails
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#007079';
    ctx.beginPath();
    ctx.moveTo(180, 520);
    ctx.lineTo(320, 520);
    ctx.lineTo(380, 480);
    ctx.lineTo(440, 480);
    ctx.stroke();

    // 2. White Silkscreen Artwork (Exact match to 60043.jpg)
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // A. Main Branding: Authentic Arduino Infinity Logo (Circle loops with +/- and trademark)
    // Left loop with cutout '—' (negative)
    ctx.beginPath();
    ctx.arc(580, 268, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#00878F'; // Background cutout for +/- symbol
    ctx.font = '900 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('—', 580, 268);

    // Right loop with cutout '+' (positive)
    ctx.beginPath();
    ctx.arc(622, 268, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#00878F';
    ctx.font = '900 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('+', 622, 268);

    // Trademark symbol ® next to infinity logo
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('®', 644, 252);

    // "ARDUINO" bold geometric branding under infinity logo
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('ARDUINO', 601, 305);

    // B. Authentic "( UNO )" Stadium Badge and adjacent "[ R3 ]" Badge (from Arduino.png & R3.PDF)
    const pillX = 665;
    const pillY = 246;
    const pillW = 86;
    const pillH = 44;
    const pillR = 22;
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY);
    ctx.lineTo(pillX + pillW - pillR, pillY);
    ctx.arcTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR, pillR);
    ctx.arcTo(pillX + pillW, pillY + pillH, pillX + pillW - pillR, pillY + pillH, pillR);
    ctx.lineTo(pillX + pillR, pillY + pillH);
    ctx.arcTo(pillX, pillY + pillH, pillX, pillY + pillH - pillR, pillR);
    ctx.arcTo(pillX, pillY, pillX + pillR, pillY, pillR);
    ctx.closePath();
    ctx.stroke();

    ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('UNO', pillX + pillW / 2, pillY + pillH / 2);

    // Adjacent R3 Badge
    const r3X = 760;
    const r3Y = 252;
    const r3W = 42;
    const r3H = 32;
    const r3R = 10;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(r3X + r3R, r3Y);
    ctx.lineTo(r3X + r3W - r3R, r3Y);
    ctx.arcTo(r3X + r3W, r3Y, r3X + r3W, r3Y + r3R, r3R);
    ctx.arcTo(r3X + r3W, r3Y + r3H, r3X + r3W - r3R, r3Y + r3H, r3R);
    ctx.lineTo(r3X + r3R, r3Y + r3H);
    ctx.arcTo(r3X, r3Y + r3H, r3X, r3Y + r3H - r3R, r3R);
    ctx.arcTo(r3X, r3Y, r3X + r3R, r3Y, r3R);
    ctx.closePath();
    ctx.stroke();

    ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('R3', r3X + r3W / 2, r3Y + r3H / 2);

    // C. "WWW.ARDUINO.CC - MADE IN ITALY" below ATmega328P
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('WWW.ARDUINO.CC - MADE IN ITALY', 680, 416);

    // D. Top Digital Header Labels (Aligned 1:1 with ARDUINO_PINS 3D socket coordinates)
    // Left 10-Pin Header: SCL, SDA, AREF, GND, 13, 12, ~11, ~10, ~9, 8
    // Right 8-Pin Header: 7, ~6, ~5, 4, ~3, 2, TX → 1, RX ← 0
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const topPins = [
      // Left 10-Pin Block (Adjacent to USB & Reset button)
      { text: 'SCL', x: 148 },
      { text: 'SDA', x: 186 },
      { text: 'AREF', x: 225 },
      { text: 'GND', x: 263 },
      { text: '13', x: 301 },
      { text: '12', x: 339 },
      { text: '~11', x: 378 },
      { text: '~10', x: 416 },
      { text: '~9', x: 454 },
      { text: '8', x: 493 },
      // Right 8-Pin Block (Serial & Digital)
      { text: '7', x: 562 },
      { text: '~6', x: 600 },
      { text: '~5', x: 638 },
      { text: '4', x: 677 },
      { text: '~3', x: 715 },
      { text: '2', x: 753 },
      { text: 'TX→1', x: 791 },
      { text: 'RX←0', x: 830 },
    ];
    topPins.forEach((p) => ctx.fillText(p.text, p.x, 88));

    // Section outline headers and authentic labels matching Arduino.png & R3.PDF
    ctx.font = 'bold 11.5px sans-serif';
    ctx.fillText('DIGITAL (PWM ~)', 398, 40);
    ctx.lineWidth = 1.8;
    // Outline box around 13..8
    ctx.strokeRect(285, 58, 226, 52);
    // Outline box around GND
    ctx.strokeRect(248, 70, 30, 36);
    // Outline box around 7..2
    ctx.strokeRect(545, 58, 226, 52);
    // Outline box around TX/RX
    ctx.strokeRect(775, 58, 75, 52);

    // E. Bottom Power & Analog Header Labels (Aligned 1:1 with ARDUINO_PINS 3D socket coordinates)
    // Left 8-Pin Power Header: IOREF, RESET, 3.3V, 5V, GND, GND, VIN
    // Right 6-Pin Analog Header: A0, A1, A2, A3, A4, A5
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const pwrPins = [
      { text: 'IOREF', x: 225 },
      { text: 'RESET', x: 263 },
      { text: '3.3V', x: 301 },
      { text: '5V', x: 339 },
      { text: 'GND', x: 378 },
      { text: 'GND', x: 416 },
      { text: 'VIN', x: 454 },
    ];
    pwrPins.forEach((p) => ctx.fillText(p.text, p.x, 672));

    ctx.font = 'bold 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const analogPins = [
      { text: 'A0', x: 562 },
      { text: 'A1', x: 600 },
      { text: 'A2', x: 638 },
      { text: 'A3', x: 677 },
      { text: 'A4', x: 715 },
      { text: 'A5', x: 753 },
    ];
    analogPins.forEach((p) => ctx.fillText(p.text, p.x, 672));

    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('◀ POWER', 340, 722);
    ctx.fillText('ANALOG IN', 658, 722);
    ctx.strokeRect(210, 645, 260, 52); // Power header box clear of DC barrel jack
    ctx.strokeRect(362, 656, 72, 34);  // Shared outline box around dual GND pins
    ctx.strokeRect(545, 645, 225, 52); // Analog In header box

    // F. Status Indicator Markings (Aligned with 3D LED positions)
    ctx.font = 'bold 11px monospace';
    ctx.fillText('ON', 840, 319);
    ctx.fillText('L', 352, 183);   // Left of D13 L LED
    ctx.fillText('TX', 352, 233);  // Left of TX LED
    ctx.fillText('RX', 352, 276);  // Left of RX LED

    // G. ICSP header markings
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('ICSP', 880, 420);
    ctx.fillText('ICSP1', 255, 175);

    // H. Reset Switch Markings
    ctx.font = 'bold 10px monospace';
    ctx.fillText('RESET', 145, 130);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // Dedicated laser marking texture for ATmega328P DIP-28 top face (AIMEL 1533 / ATMEGA328P-PU from 60043.jpg)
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
    ctx.fillText('AIMEL 1533', 256, 42);
    ctx.font = 'bold 32px monospace';
    ctx.fillText('ATMEGA328P-PU', 256, 86);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Dedicated stamped top face texture for PC1/PC2 47µF 25V aluminum electrolytic capacitors (from 60043.jpg)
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

  // Dedicated stamped top face texture for 16.000 MHz crystal oscillator (from 60043.jpg)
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
    ctx.fillText('H16.000', 128, 64);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      silkscreenTexture?.dispose();
      atmegaTexture?.dispose();
      capTexture?.dispose();
      crystalTexture?.dispose();
    };
  }, [materials, silkscreenTexture, atmegaTexture, capTexture, crystalTexture]);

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

      {/* Main PCB Substrate (68.6mm x 53.4mm x 1.6mm) */}
      <mesh position={[0, 0.8, 0]} material={materials.pcb} castShadow receiveShadow>
        <boxGeometry args={[68.6, 1.6, 53.4]} />
      </mesh>

      {/* 4 Standard Uno M3 Corner Mounting Holes with Copper Annular Rings */}
      {[
        { x: -20.32, z: -24.13 },
        { x: 30.48, z: -17.78 },
        { x: 30.48, z: 10.16 },
        { x: -20.32, z: 24.13 },
      ].map((hole, i) => (
        <group key={`mhole-${i}`} position={[hole.x, 1.61, hole.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.6, 2.8, 24]} />
            <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.2} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.8, 0]}>
            <cylinderGeometry args={[1.6, 1.6, 1.8, 16]} />
            <meshBasicMaterial color="#0B0F19" />
          </mesh>
        </group>
      ))}

      {/* High-Resolution White Silkscreen Face Overlay */}
      {silkscreenTexture && (
        <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[68.0, 52.8]} />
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

      {/* USB Type-B Port on Board (Metallic silver shell with inner connector detail) */}
      <group position={[-28, 5.5, -14]}>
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
          <boxGeometry args={[14, 11, 12]} />
        </mesh>
        {/* Recessed black socket cavity on left entry */}
        <mesh position={[-7.05, 0, 0]}>
          <boxGeometry args={[0.2, 9.0, 10.0]} />
          <meshBasicMaterial color="#0B0F19" />
        </mesh>
        {/* White plastic internal tongue */}
        <mesh position={[-5.8, -1.5, 0]}>
          <boxGeometry args={[2.5, 1.4, 7.0]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        {/* 4 Gold contact spring leaf pins */}
        {[-2.25, -0.75, 0.75, 2.25].map((z, idx) => (
          <mesh key={`usb-pin-${idx}`} position={[-5.0, -0.7, z]} material={materials.goldPin}>
            <boxGeometry args={[1.5, 0.2, 0.5]} />
          </mesh>
        ))}
      </group>

      {/* EI House Interactive USB Type-B Cable Plug */}
      {!suppressExternalCables && (
        isUsbPlugged ? (
          <group
            position={[-28, 5.5, -14]}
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
            {/* Nickel Shroud Plug entering socket */}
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
            position={[-50, 2.5, -14]}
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

      {/* DC Barrel Jack (Shifted clear of Power header so IOREF is never cut off) */}
      <mesh position={[-28.5, 5.2, 14.5]} material={materials.barrelPlastic} castShadow>
        <boxGeometry args={[13, 9.2, 9.2]} />
      </mesh>
      <mesh position={[-34.6, 5.2, 14.5]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[4.0, 4.0, 0.4, 24]} />
        <meshStandardMaterial color="#0A0A0A" />
      </mesh>
      {/* Inner 2.1mm center metallic ground pin */}
      <mesh position={[-32.5, 5.2, 14.5]} rotation={[0, 0, Math.PI / 2]} material={materials.usbMetal}>
        <cylinderGeometry args={[1.05, 1.05, 4.5, 16]} />
      </mesh>
      {/* DC Barrel Jack Cable Plug when active */}
      {isDcJackPlugged && !suppressExternalCables && (
        <group position={[-28.5, 5.2, 14.5]}>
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

      {/* AMS1117-5.0 Voltage Regulator with metal heatsink tab */}
      <group position={[-16, 2.2, 4]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[6.5, 1.6, 3.5]} />
        </mesh>
        <mesh position={[0, 0.6, 1.8]} material={materials.usbMetal}>
          <boxGeometry args={[3.2, 0.4, 1.4]} />
        </mesh>
        {[-2.0, 0, 2.0].map((lx, idx) => (
          <mesh key={`ams-lead-${idx}`} position={[lx, -0.4, -2.1]} material={materials.usbMetal}>
            <boxGeometry args={[0.8, 0.3, 1.0]} />
          </mesh>
        ))}
      </group>

      {/* PC1 (Input Filter 47µF/25V) Aluminum Electrolytic Capacitor beside DC Jack (Matching 60043.jpg) */}
      <group position={[-18.5, 4.0, 11.0]}>
        <mesh material={materials.usbMetal}>
          <cylinderGeometry args={[2.8, 2.8, 6.0, 24]} />
        </mesh>
        {capTexture && (
          <mesh position={[0, 3.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.7, 24]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      {/* PC2 (Output Filter 47µF/25V) Aluminum Electrolytic Capacitor beside 5V rail (Matching 60043.jpg) */}
      <group position={[-12.5, 4.0, 11.0]}>
        <mesh material={materials.usbMetal}>
          <cylinderGeometry args={[2.8, 2.8, 6.0, 24]} />
        </mesh>
        {capTexture && (
          <mesh position={[0, 3.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.7, 24]} />
            <meshBasicMaterial map={capTexture} />
          </mesh>
        )}
      </group>

      {/* ICSP Header (2x3 male gold pin header for ATmega328P) at right edge */}
      <group position={[27.5, 2.5, 0]}>
        <mesh position={[0, 0.8, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[5.2, 2.5, 7.8]} />
        </mesh>
        {[-1.27, 1.27].map((px, ix) =>
          [-2.54, 0, 2.54].map((pz, iz) => (
            <mesh key={`icsp-${ix}-${iz}`} position={[px, 3.2, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.6, 5.0, 0.6]} />
            </mesh>
          ))
        )}
      </group>

      {/* ICSP1 Header (2x3 male gold pin header for ATmega16U2) near USB */}
      <group position={[-19.0, 2.5, -17.5]}>
        <mesh position={[0, 0.8, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[7.8, 2.5, 5.2]} />
        </mesh>
        {[-2.54, 0, 2.54].map((px, ix) =>
          [-1.27, 1.27].map((pz, iz) => (
            <mesh key={`icsp1-${ix}-${iz}`} position={[px, 3.2, pz]} material={materials.goldPin}>
              <boxGeometry args={[0.6, 5.0, 0.6]} />
            </mesh>
          ))
        )}
      </group>

      {/* ATmega16U2 USB-Serial MCU in QFN-32 package */}
      <mesh position={[-16, 2.0, -8]} material={materials.icPlastic}>
        <boxGeometry args={[5, 1.0, 5]} />
      </mesh>
      {/* 12MHz Quartz Crystal for USB-Serial */}
      <mesh position={[-21, 2.2, -9]} rotation={[0, 0, Math.PI / 2]} material={materials.usbMetal}>
        <cylinderGeometry args={[1.5, 1.5, 4.5, 12]} />
      </mesh>

      {/* ATmega328P DIP-28 IC Package with socket, notch, pin 1 dot, and 28 metallic leads */}
      <group position={[8, 3.2, 8]}>
        {/* Dual-wipe black DIP socket base */}
        <mesh position={[0, -0.6, 0]} material={materials.headerPlastic}>
          <boxGeometry args={[36.0, 1.4, 9.2]} />
        </mesh>
        {/* Black plastic DIP body */}
        <mesh material={materials.icPlastic} castShadow>
          <boxGeometry args={[35.5, 3.2, 8.5]} />
        </mesh>
        {/* Semi-circular notch on pin 1 end (left edge) */}
        <mesh position={[-17.75, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.2, 1.2, 0.4, 16, 1, false, 0, Math.PI]} />
          <meshBasicMaterial color="#0F172A" />
        </mesh>
        {/* Pin 1 indentation dot */}
        <mesh position={[-15.0, 1.62, 2.8]}>
          <cylinderGeometry args={[0.5, 0.5, 0.1, 12]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        {/* Printed laser marking: AIMEL 1533 / ATMEGA328P-PU (Matching 60043.jpg) */}
        {atmegaTexture && (
          <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[26, 6.2]} />
            <meshBasicMaterial map={atmegaTexture} transparent opacity={0.85} depthWrite={false} />
          </mesh>
        )}
        {/* 28 Metallic lead pins entering DIP socket */}
        {Array.from({ length: 14 }).map((_, idx) => {
          const px = -16.51 + idx * 2.54;
          return (
            <group key={`dip-pin-${idx}`}>
              <mesh position={[px, -1.0, -4.6]} material={materials.usbMetal}>
                <boxGeometry args={[0.6, 2.0, 0.8]} />
              </mesh>
              <mesh position={[px, -1.0, 4.6]} material={materials.usbMetal}>
                <boxGeometry args={[0.6, 2.0, 0.8]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 16MHz Quartz Crystal Oscillator (HC-49US Oval Silver Can from 60043.jpg) */}
      <group position={[-7.5, 2.4, -1.0]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[10.5, 3.2, 4.2]} />
        </mesh>
        {/* Rounded oval ends */}
        {[-5.25, 5.25].map((cx, i) => (
          <mesh key={`crystal-end-${i}`} position={[cx, 0, 0]} material={materials.usbMetal}>
            <cylinderGeometry args={[2.1, 2.1, 3.2, 16]} />
          </mesh>
        ))}
        {/* Laser marked H16.000 top face */}
        {crystalTexture && (
          <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[9.5, 3.6]} />
            <meshBasicMaterial map={crystalTexture} transparent opacity={0.8} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* Surface Mount LEDs (Matching 60043.jpg) */}
      {/* 1. ON (Power) LED to the right of UNO badge at [20.0, 1.8, -4.5] */}
      <mesh position={[20.0, 1.8, -4.5]} material={activePowered ? materials.ledOnActive : materials.ledOnInactive}>
        <boxGeometry args={[1.6, 0.6, 0.8]} />
      </mesh>
      {activePowered && (
        <pointLight position={[20.0, 3.0, -4.5]} color="#22C55E" intensity={1.8} distance={30} />
      )}

      {/* 2. L (Pin 13) Builtin Amber LED below D13 at [-8.8, 1.8, -14.0] */}
      <mesh position={[-8.8, 1.8, -14.0]} material={activePowered ? materials.ledLActive : materials.ledLInactive}>
        <boxGeometry args={[1.6, 0.6, 0.8]} />
      </mesh>
      {activePowered && (
        <pointLight position={[-8.8, 3.0, -14.0]} color="#F59E0B" intensity={0.4} distance={20} />
      )}

      {/* TX / RX SMD LEDs below L LED at [-8.8, 1.8, -10.5] and [-8.8, 1.8, -7.5] */}
      <mesh position={[-8.8, 1.8, -10.5]} material={materials.ledLInactive}>
        <boxGeometry args={[1.2, 0.5, 0.8]} />
      </mesh>
      <mesh position={[-8.8, 1.8, -7.5]} material={materials.ledLInactive}>
        <boxGeometry args={[1.2, 0.5, 0.8]} />
      </mesh>

      {/* Reset Pushbutton at top-left corner beside USB connector (Matching 60043.jpg) */}
      <group position={[-24.0, 2.6, -21.5]}>
        <mesh material={materials.usbMetal}>
          <boxGeometry args={[5.5, 2.2, 5.5]} />
        </mesh>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[1.5, 1.5, 1.0, 16]} />
          <meshStandardMaterial color="#E11D48" roughness={0.35} />
        </mesh>
        {/* 4 corner metallic solder leads */}
        {[-2.5, 2.5].map((lx, ix) =>
          [-2.5, 2.5].map((lz, iz) => (
            <mesh key={`rst-lead-${ix}-${iz}`} position={[lx, -0.6, lz]} material={materials.solderSilver}>
              <boxGeometry args={[0.6, 0.4, 0.6]} />
            </mesh>
          ))
        )}
      </group>

      {/* F1: 500mA Gold/Brass PTC Resettable Fuse (Behind USB port) */}
      <group position={[-23.0, 1.7, -7.0]}>
        <mesh material={materials.fuseGold}>
          <boxGeometry args={[3.2, 0.7, 2.2]} />
        </mesh>
        {[-1.6, 1.6].map((x, i) => (
          <mesh key={`fuse-pad-${i}`} position={[x, -0.1, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.5, 0.5, 2.4]} />
          </mesh>
        ))}
      </group>

      {/* D1: M7 / 1N4007 Reverse Polarity Protection Diode (Beside DC Jack) */}
      <group position={[-21.0, 1.7, 17.0]}>
        <mesh material={materials.diodeBlack}>
          <boxGeometry args={[4.2, 1.2, 2.4]} />
        </mesh>
        {/* White cathode band */}
        <mesh position={[-1.2, 0.61, 0]}>
          <boxGeometry args={[0.6, 0.05, 2.3]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        {[-2.2, 2.2].map((x, i) => (
          <mesh key={`d1-lead-${i}`} position={[x, -0.3, 0]} material={materials.solderSilver}>
            <boxGeometry args={[0.6, 0.3, 1.8]} />
          </mesh>
        ))}
      </group>

      {/* LM358 Dual Op-Amp (SOIC-8 Auto-Voltage Comparator) */}
      <group position={[-12.0, 1.6, 12.0]}>
        <mesh material={materials.icPlastic}>
          <boxGeometry args={[5.0, 1.0, 4.0]} />
        </mesh>
        {/* Pin 1 dot */}
        <mesh position={[-1.8, 0.51, 1.3]}>
          <circleGeometry args={[0.3, 12]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        {/* 8 metallic gullwing leads */}
        {[-1.27, 0, 1.27].map((x, idx) => (
          <group key={`opamp-leads-${idx}`}>
            <mesh position={[x, -0.2, -2.3]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.2, 0.7]} />
            </mesh>
            <mesh position={[x, -0.2, 2.3]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.2, 0.7]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* LP2985-33 3.3V Low-Dropout Regulator (SOT-23-5) */}
      <mesh position={[-14.0, 1.5, 18.0]} material={materials.icPlastic}>
        <boxGeometry args={[3.0, 0.9, 1.8]} />
      </mesh>

      {/* SMD 0805 Decoupling Ceramic Capacitors & Resistor Arrays (from A000066.PDF) */}
      {[
        { x: -22.0, z: 3.5 },
        { x: -12.0, z: -5.0 },
        { x: -9.0, z: 3.0 },
        { x: 22.0, z: -5.0 },
      ].map((cap, i) => (
        <group key={`smd-cap-${i}`} position={[cap.x, 1.5, cap.z]}>
          <mesh material={materials.smdCapacitor}>
            <boxGeometry args={[2.0, 0.6, 1.2]} />
          </mesh>
          {[-1.0, 1.0].map((cx, ci) => (
            <mesh key={`smd-cap-term-${ci}`} position={[cx, 0, 0]} material={materials.solderSilver}>
              <boxGeometry args={[0.4, 0.65, 1.25]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Female Pin Header Strips - 4 Authentic Separate Blocks with 160mil Gap from A000066.PDF */}
      {/* 1. Top Left: 10-Pin Digital / PWM / I2C Header (SCL..8) */}
      <mesh position={[-12.73, 4.5, -23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[25.4, 8.5, 2.5]} />
      </mesh>
      {/* 2. Top Right: 8-Pin Digital / Serial Header (7..RX0) */}
      <mesh position={[12.19, 4.5, -23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[20.32, 8.5, 2.5]} />
      </mesh>
      {/* 3. Bottom Left: 8-Pin Power Header (IOREF..VIN) */}
      <mesh position={[-11.46, 4.5, 23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[20.32, 8.5, 2.5]} />
      </mesh>
      {/* 4. Bottom Right: 6-Pin Analog In Header (A0..A5) */}
      <mesh position={[9.65, 4.5, 23.0]} material={materials.headerPlastic} castShadow>
        <boxGeometry args={[15.24, 8.5, 2.5]} />
      </mesh>

      {/* Clickable 3D Pin Anchors with Authentic Female Receptacle Sockets */}
      {ARDUINO_PINS.map((pin) => {
        const isHovered = hoveredPin === pin.name;
        return (
          <group key={pin.name} position={pin.localPos}>
            {/* Dark recessed female header receptacle socket */}
            <mesh position={[0, 4.0, 0]}>
              <boxGeometry args={[1.3, 0.4, 1.3]} />
              <meshBasicMaterial color={isHovered ? '#1E293B' : '#0B0F19'} />
            </mesh>

            {/* Invisible Responsive Click & Hover Target */}
            <mesh
              position={[0, 4.0, 0]}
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
              <boxGeometry args={[2.4, 6.0, 2.4]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
