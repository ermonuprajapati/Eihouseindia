'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import {
  OLED_DISPLAY_SPEC,
  isMultiPinSpiOled,
  resolveOledPinDescriptors3D,
} from '../component-pin-descriptors';
import { HardwarePinPost } from './HardwarePinPost';

export interface DisplayOpto3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  type?: string;
  footprint?: string;
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  isSelected?: boolean;
  isSimulating?: boolean;
  segments?: Record<string, number>;
  oledFrame?: number[];
  oledInverted?: boolean;
  oledRevision?: number;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
}

export function DisplayOpto3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  type = 'LED_DISPLAY',
  footprint = '',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  isSimulating = false,
  segments,
  oledFrame,
  oledInverted = false,
  oledRevision = 0,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: DisplayOpto3DProps) {
  const s = `${type} ${footprint} ${label}`.toUpperCase();
  const isSmd = isSmdComponent(type, footprint, parameters);
  const variant: '7seg' | '7seg_4' | 'bargraph' | 'matrix' | 'oled' | 'tft' =
    s.includes('OLED') || footprint.toUpperCase().includes('OLED')
      ? 'oled'
      : s.includes('TFT') || s.includes('TOUCH') || s.includes('EPAPER') || footprint.toUpperCase().includes('TFT')
      ? 'tft'
      : s.includes('BARGRAPH') || s.includes('BAR_GRAPH')
      ? 'bargraph'
      : s.includes('MATRIX')
      ? 'matrix'
      : s.includes('4DIGIT') || s.includes('DIP12')
      ? '7seg_4'
      : '7seg';
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const pinList = useMemo(() => {
    const templateId = typeof parameters?.templateId === 'string' ? parameters.templateId : undefined;
    if (variant === 'oled' && !isSmd) {
      return resolveOledPinDescriptors3D({ type, footprint, templateId, pins, parameters }).map((p) => ({
        id: p.id,
        label: p.label,
        x: p.x,
        y: p.y,
        z: p.z,
      }));
    }
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : 'THT',
      packageType: isSmd ? 'SMD' : 'THT',
      pins,
      parameters,
    });
    if (dyn && dyn.length > 0) return dyn;
    return [
      { id: '1', label: '1', x: -3.81, y: 0, z: 0 },
      { id: '2', label: '2', x: -1.27, y: 0, z: 0 },
      { id: '3', label: '3', x: 1.27, y: 0, z: 0 },
      { id: '4', label: '4', x: 3.81, y: 0, z: 0 },
    ];
  }, [variant, type, footprint, isSmd, pins, parameters]);

  const faceTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (variant === '7seg') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 512, 512);
      const drawSeg = (id: string, x: number, y: number, w: number, h: number) => {
        const bri = segments ? (segments[id] ?? 0) : (isSimulating ? 1 : 0);
        ctx.fillStyle = bri > 0.05 ? '#EF4444' : '#3F1D1D';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();
      };
      drawSeg('a', 140, 48, 200, 38);
      drawSeg('b', 346, 92, 38, 148);
      drawSeg('c', 346, 272, 38, 148);
      drawSeg('d', 140, 424, 200, 38);
      drawSeg('e', 96, 272, 38, 148);
      drawSeg('f', 96, 92, 38, 148);
      drawSeg('g', 140, 236, 200, 38);
      const dpBri = segments ? (segments.dp ?? 0) : (isSimulating ? 1 : 0);
      ctx.beginPath();
      ctx.arc(432, 444, 24, 0, Math.PI * 2);
      ctx.fillStyle = dpBri > 0.05 ? '#EF4444' : '#3F1D1D';
      ctx.fill();
    } else if (variant === '7seg_4') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = isSimulating ? '#EF4444' : '#991B1B';
      ctx.font = 'bold 148px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('88:88', 256, 240, 470);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '26px monospace';
      ctx.fillText(mark.slice(0, 14), 256, 440, 460);
    } else if (variant === 'bargraph') {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i < 6 ? '#10B981' : i < 8 ? '#FACC15' : '#EF4444';
        ctx.fillRect(28 + i * 46, 70, 34, 340);
      }
    } else if (variant === 'matrix') {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const on = isSimulating ? (r + c) % 2 === 0 : false;
          ctx.beginPath();
          ctx.arc(46 + c * 60, 46 + r * 60, 20, 0, Math.PI * 2);
          ctx.fillStyle = on ? '#EF4444' : '#475569';
          ctx.fill();
        }
      }
    } else if (variant === 'oled') {
      if (!isSimulating) {
        // Strictly unpowered / unwired OLED panel stays pure dark blank glass
        ctx.fillStyle = '#03060B';
        ctx.fillRect(0, 0, 512, 512);
      } else if (oledFrame && oledFrame.length >= 1024) {
        // Real 128x64 monochrome GDDRAM pixel rendering (8 pages x 128 cols, 4x8 texels per pixel)
        const bg = oledInverted ? '#22D3EE' : '#000000';
        const fg = oledInverted ? '#000000' : '#22D3EE';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 512, 512);
        for (let py = 0; py < 64; py++) {
          const page = Math.floor(py / 8);
          const bitMask = 1 << (py & 7);
          const topColor = py < 16 && !oledInverted ? '#FACC15' : fg; // Dual-zone yellow/cyan SSD1306
          ctx.fillStyle = topColor;
          for (let px = 0; px < 128; px++) {
            if ((oledFrame[page * 128 + px] & bitMask) !== 0) {
              ctx.fillRect(px * 4, py * 8, 4, 8);
            }
          }
        }
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, 512, 512);
        ctx.fillStyle = '#22D3EE';
        ctx.font = 'bold 44px monospace';
        ctx.fillText('OLED 128x64', 36, 96, 440);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 30px monospace';
        ctx.fillText('I2C 0x3C READY', 36, 178, 440);
      }
    } else {
      ctx.fillStyle = s.includes('EPAPER') ? '#F1F5F9' : '#020617';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = s.includes('EPAPER') ? '#0F172A' : '#34D399';
      ctx.font = 'bold 42px monospace';
      ctx.fillText(s.includes('EPAPER') ? 'ePAPER DISP' : 'TFT 240x320', 36, 96, 440);
      ctx.fillStyle = s.includes('EPAPER') ? '#334155' : '#F8FAFC';
      ctx.font = 'bold 34px monospace';
      ctx.fillText(mark.slice(0, 14), 36, 178, 440);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 36; x <= 470; x += 12) {
        const y = 320 + Math.sin(x * 0.04) * 65;
        if (x === 36) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [variant, isSimulating, mark, s, segments, oledFrame, oledInverted, oledRevision]);

  const mats = useMemo(() => {
    return {
      caseMat: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : variant === 'oled' ? '#1E3A8A' : variant === 'tft' ? '#991B1B' : '#1E293B',
        roughness: 0.45,
      }),
      faceMat: new THREE.MeshStandardMaterial({
        ...(faceTex ? { map: faceTex } : {}),
        color: '#FFFFFF',
        roughness: 0.22,
        emissive: variant === 'oled' && isSimulating ? '#FFFFFF' : '#000000',
        ...(variant === 'oled' && isSimulating && faceTex ? { emissiveMap: faceTex } : {}),
        emissiveIntensity: variant === 'oled' && isSimulating ? 0.8 : 0,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      bezelGlass: new THREE.MeshStandardMaterial({
        color: '#020617',
        roughness: 0.18,
      }),
      ribbon: new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.4 }),
    };
  }, [isSelected, variant, faceTex, isSimulating]);

  useEffect(() => {
    return () => {
      faceTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [faceTex, mats]);

  const minX = Math.min(...pinList.map((p) => p.x), -4);
  const maxX = Math.max(...pinList.map((p) => p.x), 4);
  const pinSpanW = Math.max(14.0, maxX - minX + 4.0);

  const dims =
    variant === 'matrix'
      ? { W: 32.0, H: 8.0, D: 32.0 }
      : variant === 'oled'
      ? {
          ...OLED_DISPLAY_SPEC.dims,
          W: isMultiPinSpiOled({
            type,
            footprint,
            templateId: typeof parameters?.templateId === 'string' ? parameters.templateId : undefined,
            pins,
            parameters,
          })
            ? Math.max(OLED_DISPLAY_SPEC.dims.W, pinSpanW)
            : OLED_DISPLAY_SPEC.dims.W,
        }
      : variant === 'tft'
      ? { W: 40.0, H: 5.5, D: 28.0 }
      : variant === '7seg_4'
      ? { W: Math.max(30.0, pinSpanW), H: 7.2, D: 14.0 }
      : variant === 'bargraph'
      ? { W: Math.max(25.4, pinSpanW), H: 6.2, D: 10.2 }
      : { W: 14.0, H: 7.2, D: 19.0 };

  const useFrontDisplayHeader = !isSmd && pinList.every((p) => Math.abs(p.z) < 0.8);
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, 0, useFrontDisplayHeader ? -(dims.D * 0.45) : 0]}>
      <mesh position={[0, dims.H / 2 + 0.5, 0]} material={mats.caseMat} castShadow>
        <boxGeometry args={[dims.W, dims.H, dims.D]} />
      </mesh>
      {variant === 'oled' && (
        <mesh position={[0, dims.H + 0.57, 0]} material={mats.bezelGlass}>
          <boxGeometry args={[dims.W * 0.94, 0.1, dims.D * 0.86]} />
        </mesh>
      )}
      <mesh
        position={[0, variant === 'oled' ? dims.H + 0.68 : dims.H + 0.54, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={mats.faceMat}
        renderOrder={2}
      >
        <planeGeometry args={[dims.W * 0.88, dims.D * 0.8]} />
      </mesh>
      {variant === 'oled' && (
        <mesh position={[0, dims.H + 0.44, dims.D * 0.45]} material={mats.ribbon}>
          <boxGeometry args={[10.0, 0.1, 2.8]} />
        </mesh>
      )}
      </group>
      {useFrontDisplayHeader && pinList.length >= 2 && (
        <mesh
          position={[(minX + maxX) / 2, 1.1, pinList[0]?.z ?? 0]}
          material={mats.caseMat}
        >
          <boxGeometry args={[Math.max(8.0, maxX - minX + 2.4), 2.2, 2.4]} />
        </mesh>
      )}
      {pinList.map((p) => (
        <HardwarePinPost
          key={p.id}
          pinId={p.id}
          position={[p.x, p.y, p.z]}
          leadTopY={isSmd ? 0.6 : variant === 'oled' ? OLED_DISPLAY_SPEC.leadTopY : 2.4}
          leadBottomY={isSmd ? 0.0 : variant === 'oled' ? OLED_DISPLAY_SPEC.leadBottomY : -5.6}
          square={useFrontDisplayHeader}
          lShape={useFrontDisplayHeader}
          bendZ={variant === 'oled' ? OLED_DISPLAY_SPEC.bendZ : -3.0}
          radius={0.32}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      ))}
    </group>
  );
}

export interface SwitchRelayHardware3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  mode: 'switch' | 'relay';
  type?: string;
  footprint?: string;
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  isSelected?: boolean;
  isActive?: boolean;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
}

export function SwitchRelayHardware3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  mode,
  type = '',
  footprint = '',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  isActive = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: SwitchRelayHardware3DProps) {
  const s = `${type} ${footprint} ${label}`.toUpperCase();
  const isSmd = isSmdComponent(type, footprint, parameters);
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : 'THT',
      packageType: isSmd ? 'SMD' : 'THT',
      pins,
      parameters,
    });
    if (dyn && dyn.length > 0) return dyn;
    if (mode === 'relay') {
      return [
        { id: 'COIL1', label: 'COIL1', x: -5.08, y: 0, z: -2.54 },
        { id: 'COIL2', label: 'COIL2', x: -5.08, y: 0, z: 2.54 },
        { id: 'COM', label: 'COM', x: 0, y: 0, z: 0 },
        { id: 'NO', label: 'NO', x: 5.08, y: 0, z: -2.54 },
        { id: 'NC', label: 'NC', x: 5.08, y: 0, z: 2.54 },
      ];
    }
    return [
      { id: '1', label: '1', x: -2.54, y: 0, z: 0 },
      { id: '2', label: '2', x: 2.54, y: 0, z: 0 },
    ];
  }, [type, footprint, isSmd, pins, parameters, mode]);

  const topTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = mode === 'relay' ? '#1D4ED8' : s.includes('ESTOP') ? '#FACC15' : '#18181B';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = s.includes('ESTOP') ? '#0F172A' : '#FFFFFF';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark.slice(0, 14) || (mode === 'relay' ? 'SRD-05VDC' : 'SW'), 256, 86, 440);
    if (mode === 'relay') {
      ctx.font = '26px monospace';
      ctx.fillStyle = '#DBEAFE';
      ctx.fillText('10A 250VAC  COIL', 256, 152, 440);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 178, 72, 34);
    } else if (s.includes('ESTOP')) {
      ctx.font = 'bold 30px monospace';
      ctx.fillStyle = '#DC2626';
      ctx.fillText('EMERGENCY STOP', 256, 176, 440);
    } else {
      ctx.font = '26px monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('ON  /  OFF', 256, 176, 440);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [mode, mark, s]);

  const mats = useMemo(() => {
    return {
      blueRelay: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#1D4ED8', roughness: 0.4 }),
      redEstop: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#DC2626', roughness: 0.35 }),
      yellowBase: new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 }),
      darkBody: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#18181B', roughness: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.16 }),
      topMat: new THREE.MeshStandardMaterial({
        ...(topTex ? { map: topTex } : {}),
        color: '#FFFFFF',
        roughness: 0.35,
      }),
      redDip: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#DC2626', roughness: 0.4 }),
      whiteAct: new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3 }),
    };
  }, [isSelected, topTex]);

  useEffect(() => {
    return () => {
      topTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [topTex, mats]);

  const isEstop = s.includes('ESTOP') || s.includes('EMERGENCY') || s.includes('40MM');
  const isToggle = s.includes('TOGGLE') || s.includes('KEYLOCK') || s.includes('ROTARY');
  const isRocker = s.includes('ROCKER');
  const isDipSw = s.includes('DIP') && !isSmd;
  const minX = Math.min(...pinList.map((p) => p.x), -4);
  const maxX = Math.max(...pinList.map((p) => p.x), 4);
  const pinSpanX = Math.max(10.0, maxX - minX + 3.0);

  const isSingleRowSwitch = !isSmd && mode === 'switch' && !isDipSw && pinList.every((p) => Math.abs(p.z) < 0.6);

  return (
    <group position={position} rotation={rotation}>
      <group position={[0, 0, isSingleRowSwitch ? -3.4 : 0]}>
      {mode === 'relay' ? (
        <group>
          <mesh position={[0, 7.8, 0]} material={mats.blueRelay} castShadow>
            <boxGeometry args={[Math.max(16.0, pinSpanX), 14.8, 15.5]} />
          </mesh>
          <mesh position={[0, 15.22, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.topMat}>
            <planeGeometry args={[Math.max(14.0, pinSpanX - 1.6), 13.5]} />
          </mesh>
        </group>
      ) : isEstop ? (
        <group>
          <mesh position={[0, 7.5, 0]} material={mats.yellowBase} castShadow>
            <boxGeometry args={[24.0, 14.0, 24.0]} />
          </mesh>
          <mesh position={[0, 7.5, 12.05]} material={mats.topMat}>
            <planeGeometry args={[18.0, 8.0]} />
          </mesh>
          <mesh position={[0, 16.5, 0]} material={mats.chrome}>
            <cylinderGeometry args={[3.5, 3.5, 4.5, 18]} />
          </mesh>
          <mesh position={[0, 20.0, 0]} material={mats.redEstop} castShadow>
            <cylinderGeometry args={[11.5, 10.0, 6.0, 28]} />
          </mesh>
        </group>
      ) : isToggle ? (
        <group>
          <mesh position={[0, 4.2, 0]} material={mats.blueRelay}>
            <boxGeometry args={[Math.max(12.5, pinSpanX), 7.6, 8.0]} />
          </mesh>
          <mesh position={[0, 4.2, 4.05]} material={mats.topMat}>
            <planeGeometry args={[10.5, 5.2]} />
          </mesh>
          <mesh position={[0, 10.2, 0]} material={mats.chrome}>
            <cylinderGeometry args={[2.8, 2.8, 4.5, 16]} />
          </mesh>
          <mesh position={[0, 9.0, 0]} material={mats.chrome}>
            <cylinderGeometry args={[4.2, 4.2, 1.4, 6]} />
          </mesh>
          <mesh position={[isActive ? 1.8 : -1.8, 15.8, 0]} rotation={[0, 0, isActive ? -0.35 : 0.35]} material={mats.chrome}>
            <cylinderGeometry args={[1.3, 0.85, 8.0, 14]} />
          </mesh>
        </group>
      ) : isRocker ? (
        <group>
          <mesh position={[0, 5.5, 0]} material={mats.darkBody}>
            <boxGeometry args={[14.0, 10.0, 9.5]} />
          </mesh>
          <mesh position={[0, 5.5, 4.8]} material={mats.topMat}>
            <planeGeometry args={[11.5, 5.5]} />
          </mesh>
          <mesh position={[0, 10.5, 0]} material={mats.darkBody}>
            <boxGeometry args={[16.2, 1.4, 11.2]} />
          </mesh>
          <mesh position={[0, 11.6, 0]} rotation={[0, 0, isActive ? -0.2 : 0.2]} material={mats.redEstop}>
            <boxGeometry args={[11.5, 2.2, 7.6]} />
          </mesh>
        </group>
      ) : isDipSw ? (
        <group>
          <mesh position={[0, 2.2, 0]} material={mats.redDip}>
            <boxGeometry args={[Math.max(10.0, pinSpanX), 3.6, 9.8]} />
          </mesh>
          <mesh position={[0, 2.2, 4.95]} material={mats.topMat}>
            <planeGeometry args={[Math.max(8.0, pinSpanX - 1.5), 2.8]} />
          </mesh>
          {Array.from({ length: Math.max(2, Math.floor(pinList.length / 2)) }).map((_, idx) => {
            const xOff = -((Math.max(2, Math.floor(pinList.length / 2)) - 1) * 2.54) / 2 + idx * 2.54;
            return (
              <mesh key={idx} position={[xOff, 4.1, 0]} material={mats.whiteAct}>
                <boxGeometry args={[1.2, 0.9, 3.2]} />
              </mesh>
            );
          })}
        </group>
      ) : (
        <group>
          <mesh position={[0, 2.6, 0]} material={mats.darkBody}>
            <boxGeometry args={[Math.max(8.8, pinSpanX), 4.2, 4.6]} />
          </mesh>
          <mesh position={[0, 2.6, 2.34]} material={mats.topMat}>
            <planeGeometry args={[Math.max(7.2, pinSpanX - 1.4), 3.2]} />
          </mesh>
          <mesh position={[isActive ? 1.6 : -1.6, 5.2, 0]} material={mats.whiteAct}>
            <boxGeometry args={[2.2, 1.8, 2.2]} />
          </mesh>
        </group>
      )}
      </group>

      {!isSmd && mode === 'relay' && pinList.map((p) => (
        <mesh key={`tab_${p.id}`} position={[p.x * 0.72, 2.2, p.z * 0.72]} material={mats.chrome}>
          <boxGeometry args={[Math.max(1.1, Math.abs(p.x) * 0.5), 0.5, 0.8]} />
        </mesh>
      ))}

      {pinList.map((p) => (
        <HardwarePinPost
          key={p.id}
          pinId={p.id}
          position={[p.x, p.y, p.z]}
          leadTopY={isSmd ? 0.6 : 2.8}
          leadBottomY={isSmd ? 0.0 : -5.6}
          square={!isSmd && mode === 'relay'}
          lShape={isSingleRowSwitch}
          bendZ={-2.8}
          radius={0.34}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      ))}
    </group>
  );
}
