'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';

export interface TransistorTO220_3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  partName?: string; // e.g. 'IRF540N', 'FGA25N120ANTD', 'LM7805', 'LM2596', 'MBR20100CT'
  pinLabels?: string[]; // e.g. ['G', 'D', 'S'], ['G', 'C', 'E'], ['G', 'C', 'KE', 'E'], ['IN', 'GND', 'OUT']
  deviceCategory?: 'igbt' | 'mosfet' | 'bjt' | 'thyristor' | 'regulator' | 'diode';
  isSelected?: boolean;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
}

/**
 * Hardware-grade TO-220 Power Package 3D Model
 * Metallic heatsink tab with mounting hole, molded black epoxy body,
 * laser-etched silkscreen, and 2, 3, or 5 robust metallic leads at 2.54mm pitch.
 */
export function TransistorTO220_3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  partName = 'IRF540N',
  pinLabels = ['G', 'D', 'S'],
  deviceCategory,
  isSelected = false,
  onPinClick,
  hoveredPin,
  onHoverPin,
}: TransistorTO220_3DProps) {
  const safeLabels = pinLabels.length >= 2 ? pinLabels : ['1', '2', '3'];
  const pinCount = safeLabels.length;
  const bodyWidth = pinCount >= 5 ? 14.2 : 10.0;

  const materials = useMemo(() => {
    return {
      heatsinkTab: new THREE.MeshStandardMaterial({
        color: '#D1D5DB',
        metalness: 0.95,
        roughness: 0.2,
      }),
      bodyBlack: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#18181B',
        roughness: 0.6,
        metalness: 0.1,
      }),
      silverLead: new THREE.MeshStandardMaterial({
        color: '#d4dce6',
        metalness: 0.88,
        roughness: 0.22,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
    };
  }, [isSelected]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 500);

    ctx.fillStyle = '#E2E8F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px monospace';
    ctx.fillText(partName.toUpperCase(), 256, 155, 450);

    const pUp = partName.toUpperCase();
    const lblUp = safeLabels.map((l) => l.toUpperCase());
    const looksLikeIgbt =
      deviceCategory === 'igbt' ||
      (lblUp.includes('C') && lblUp.includes('E') && lblUp.includes('G')) ||
      /IGBT|IRG4|IRG7|STGW|STGF|IKW|IKZ|FGA|FGH|FGD|HGTG|NGTB|IXGH|RJH|APT\d+GF|CM\d+DY|FF\d+R|FS\d+R|SKM/.test(pUp);
    const looksLikeBjt = deviceCategory === 'bjt' || (lblUp.includes('B') && lblUp.includes('C') && lblUp.includes('E'));
    const looksLikeThyristor =
      deviceCategory === 'thyristor' || lblUp.includes('A1') || (lblUp.includes('A') && lblUp.includes('K') && lblUp.includes('G'));

    ctx.font = '30px monospace';
    ctx.fillStyle = '#94A3B8';
    const subTitle =
      deviceCategory === 'diode' || pinCount === 2
        ? 'POWER SCHOTTKY'
        : pinCount >= 5
        ? 'SWITCHING REG TO-220-5'
        : deviceCategory === 'regulator' || safeLabels[0] === 'IN'
        ? 'LINEAR REGULATOR'
        : looksLikeIgbt
        ? pinCount === 4
          ? '4-PIN KELVIN IGBT'
          : 'IGBT POWER'
        : looksLikeBjt
        ? 'BJT POWER'
        : looksLikeThyristor
        ? 'THYRISTOR / SCR'
        : pinCount === 4
        ? '4-PIN SiC MOSFET'
        : 'HEXFET POWER';
    ctx.fillText(subTitle, 256, 245, 450);

    const colors = ['#38BDF8', '#F59E0B', '#10B981', '#EC4899', '#A855F7'];
    ctx.font = `bold ${pinCount >= 5 ? 36 : pinCount === 4 ? 42 : 52}px monospace`;
    safeLabels.forEach((lbl, idx) => {
      const px = ((idx + 0.5) / pinCount) * 460 + 26;
      ctx.fillStyle = colors[idx % colors.length];
      ctx.fillText(lbl, px, 410, 440 / pinCount);
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [partName, safeLabels, pinCount, deviceCategory]);

  useEffect(() => {
    return () => {
      silkscreenTexture?.dispose();
    };
  }, [silkscreenTexture]);

  const pins = useMemo(() => {
    if (pinCount === 2) {
      return [
        { name: safeLabels[0].toLowerCase(), label: safeLabels[0], x: -2.54 },
        { name: safeLabels[1].toLowerCase(), label: safeLabels[1], x: 2.54 },
      ];
    }
    const startX = -((pinCount - 1) * 2.54) / 2;
    return safeLabels.map((lbl, idx) => ({
      name: lbl.toLowerCase(),
      label: lbl,
      x: startX + idx * 2.54,
    }));
  }, [safeLabels, pinCount]);

  return (
    <group position={position} rotation={rotation}>
      {/* 1. Metal Heatsink Backplate & Tab with Mounting Hole */}
      <mesh position={[0, 9.5, -2.2]} material={materials.heatsinkTab} castShadow>
        <boxGeometry args={[bodyWidth + 0.2, 15.0, 1.3]} />
      </mesh>
      <mesh position={[0, 14.5, -2.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.8, 1.8, 1.35, 24]} />
        <meshBasicMaterial color="#090D16" />
      </mesh>

      {/* 2. Molded Black Epoxy Lower Body */}
      <mesh position={[0, 6.5, 0.0]} material={materials.bodyBlack} castShadow>
        <boxGeometry args={[bodyWidth, 9.0, 3.2]} />
      </mesh>

      {/* 3. Laser-etched Silkscreen on Front Face */}
      {silkscreenTexture && (
        <mesh position={[0, 6.5, 1.62]}>
          <planeGeometry args={[bodyWidth - 0.6, 8.4]} />
          <meshBasicMaterial map={silkscreenTexture} />
        </mesh>
      )}

      {/* 4. Robust Rectangular Metallic Leads entering body at y = 4.0 and extending into breadboard */}
      {pins.map((p) => {
        const isHovered = hoveredPin === p.name || hoveredPin === p.label || Boolean(hoveredPin && hoveredPin.toLowerCase() === p.name);

        return (
          <group key={p.name}>
            <mesh position={[p.x, -1.5, 0.0]} material={materials.silverLead}>
              <boxGeometry args={[0.7, 11.0, 0.5]} />
            </mesh>

            <group position={[p.x, 0, 0.0]}>
              <mesh material={isHovered ? materials.pinHover : materials.silverLead}>
                <sphereGeometry args={[isHovered ? 0.9 : 0.6, 12, 12]} />
              </mesh>
              {isHovered && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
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
          </group>
        );
      })}
    </group>
  );
}
