'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';

export interface Diode3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  partName?: string;
  footprint?: string;
  isSelected?: boolean;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
}

export function Diode3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  partName = '1N4007',
  footprint = '',
  isSelected = false,
  onPinClick,
  hoveredPin,
  onHoverPin,
}: Diode3DProps) {
  const fpU = (footprint || '').toUpperCase();
  const pU = (partName || '1N4007').toUpperCase();
  const isGlassDo35 = fpU.includes('DO-35') || pU.includes('1N4148') || pU.includes('ZENER') || pU.includes('BZX') || pU.includes('1N47');
  const isLargeDo201 = fpU.includes('DO-201') || fpU.includes('R-6') || pU.includes('1N540');
  const displayPart = pU.replace(/\(.*?\)/g, '').split(/\s+/)[0].slice(0, 10) || '1N4007';

  const materials = useMemo(() => {
    return {
      body: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : isGlassDo35 ? '#EA580C' : '#18181B',
        roughness: isGlassDo35 ? 0.2 : 0.4,
        transparent: isGlassDo35,
        opacity: isGlassDo35 ? 0.88 : 1,
        depthWrite: true,
      }),
      cathodeBand: new THREE.MeshStandardMaterial({
        color: isGlassDo35 ? '#0F172A' : '#E2E8F0',
        roughness: 0.3,
        metalness: isGlassDo35 ? 0.1 : 0.8,
        transparent: false,
        opacity: 1,
        depthWrite: true,
      }),
      lead: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.9,
        transparent: false,
        opacity: 1,
        depthWrite: true,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
    };
  }, [isSelected, isGlassDo35]);

  const silkscreenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = isGlassDo35 ? '#0F172A' : '#CBD5E1';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayPart, 128, 64, 236);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [displayPart, isGlassDo35]);

  useEffect(() => {
    return () => {
      silkscreenTexture?.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [silkscreenTexture, materials]);

  // Anode at -5.08, Cathode at 5.08
  const pins = [
    { name: '1', label: 'Anode (+)', x: -5.08 },
    { name: '2', label: 'Cathode (-)', x: 5.08 },
  ];
  const rBody = isLargeDo201 ? 1.85 : isGlassDo35 ? 1.0 : 1.3;
  const lenBody = isLargeDo201 ? 6.2 : isGlassDo35 ? 4.2 : 5.0;

  return (
    <group position={position} rotation={rotation}>
      {/* Cylindrical Diode Body */}
      <mesh position={[0, 4.0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.body}>
        <cylinderGeometry args={[rBody, rBody, lenBody, 24]} />
      </mesh>

      {/* Cathode Polarity Stripe on the positive X side */}
      <mesh position={[lenBody * 0.32, 4.0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.cathodeBand}>
        <cylinderGeometry args={[rBody + 0.02, rBody + 0.02, 0.95, 24]} />
      </mesh>

      {/* Laser-etched Part Marking */}
      {silkscreenTexture && (
        <mesh position={[-0.4, 4.0, rBody + 0.02]}>
          <planeGeometry args={[2.8, 1.4]} />
          <meshBasicMaterial map={silkscreenTexture} transparent />
        </mesh>
      )}

      {/* Bent Wire Leads */}
      {pins.map((p) => {
        const isHovered = hoveredPin === p.name;
        return (
          <group key={p.name}>
            <mesh position={[p.x / 2, 4.0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.lead}>
              <cylinderGeometry args={[0.3, 0.3, Math.abs(p.x), 8]} />
            </mesh>
            <mesh position={[p.x, 4.0, 0]} material={materials.lead}>
              <sphereGeometry args={[0.3, 10, 10]} />
            </mesh>
            <mesh position={[p.x, -2.0, 0]} material={materials.lead}>
              <cylinderGeometry args={[0.3, 0.3, 12.0, 8]} />
            </mesh>
            <group position={[p.x, 0, 0]}>
              <mesh material={isHovered ? materials.pinHover : materials.lead}>
                <sphereGeometry args={[isHovered ? 0.9 : 0.6, 12, 12]} />
              </mesh>
              {isHovered && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
                  <ringGeometry args={[0.6, 1.4, 24]} />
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
