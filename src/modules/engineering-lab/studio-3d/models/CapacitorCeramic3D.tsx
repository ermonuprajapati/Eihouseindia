'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { BurnSmokeFX } from './BurnSmokeFX';

export interface CapacitorCeramic3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  value?: string;
  footprint?: string;
  isBurned?: boolean;
  isSelected?: boolean;
  renderContext?: 'studio' | '3d-view';
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
}

function formatCapStamp(val: string = '100nF'): string {
  const s = (val || '').trim();
  if (/^\d{3}$/.test(s)) return s;
  const u = s.toUpperCase().replace(/\s+/g, '');
  if (u.startsWith('100NF')) return '104';
  if (u.startsWith('10NF')) return '103';
  if (u.startsWith('1NF')) return '102';
  if (u.startsWith('470NF') || u.startsWith('0.47UF') || u.startsWith('0.47µF')) return '474';
  if (u.startsWith('47NF')) return '473';
  if (u.startsWith('22NF')) return '223';
  if (u.startsWith('22PF')) return '220';
  if (u.startsWith('10PF')) return '100';
  if (u.startsWith('100PF')) return '101';
  if (u.startsWith('1UF') || u.startsWith('1µF')) return '105';
  const clean = s.split(/[/(]/)[0].trim();
  return clean.length > 0 && clean.length <= 7 ? clean : '104';
}

/**
 * Hardware-grade Ceramic Disc / Radial Film Capacitor 3D Model
 * Upright tan disc or radial polypropylene/MLCC box, laser-etched capacitance marking,
 * solid metallic leads with elbow joints, and shiny solder fillets.
 */
export function CapacitorCeramic3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  value = '100nF',
  footprint = '',
  isBurned = false,
  isSelected = false,
  renderContext = 'studio',
  onPinClick,
  hoveredPin,
  onHoverPin,
}: CapacitorCeramic3DProps) {
  const fpU = (footprint || '').toUpperCase();
  const isBoxFilm = fpU.includes('C_RECT') || fpU.includes('FILM') || fpU.includes('MKP') || fpU.includes('MKT') || fpU.includes('BOX');
  const isRadialMlcc = !isBoxFilm && (fpU.includes('C_RADIAL') || fpU.includes('MLCC'));
  const stamp = useMemo(() => formatCapStamp(value), [value]);

  const materials = useMemo(() => {
    return {
      discBody: new THREE.MeshStandardMaterial({
        color: isBurned ? '#18181B' : isSelected ? '#38BDF8' : isBoxFilm ? '#2563EB' : isRadialMlcc ? '#EAB308' : '#D97706',
        roughness: isBurned ? 0.95 : 0.6,
        metalness: 0.1,
      }),
      leadMetal: new THREE.MeshStandardMaterial({
        color: isBurned ? '#71717A' : '#CBD5E1',
        metalness: isBurned ? 0.4 : 0.95,
        roughness: 0.18,
      }),
      solderFillet: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.18,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
    };
  }, [isBurned, isSelected, isBoxFilm, isRadialMlcc]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Laser-etched capacitance stamp decal
  const laserTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 160, 64);
    ctx.fillStyle = isBurned ? '#3F3F46' : isBoxFilm ? '#F8FAFC' : '#78350F';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stamp, 80, 32, 144);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, [isBurned, isBoxFilm, stamp]);

  useEffect(() => {
    return () => {
      laserTexture?.dispose();
    };
  }, [laserTexture]);

  return (
    <group position={position} rotation={rotation}>
      {/* 3D Burnout Overheat FX & Smoke Particles */}
      {isBurned && <BurnSmokeFX position={[0, 4.5, 0]} heightOffset={1} />}

      {/* Upright Ceramic Disc or Molded Box Film Body */}
      {isBoxFilm ? (
        <mesh position={[0, 4.6, 0]} material={materials.discBody} castShadow>
          <boxGeometry args={[7.2, 5.2, 2.8]} />
        </mesh>
      ) : (
        <mesh position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.discBody} castShadow>
          <cylinderGeometry args={[2.5, 2.5, 1.2, 28]} />
        </mesh>
      )}

      {/* Laser-etched capacitance stamp on front face */}
      {laserTexture && (
        <mesh position={[0, isBoxFilm ? 4.6 : 4.5, isBoxFilm ? 1.42 : 0.62]}>
          <planeGeometry args={[isBoxFilm ? 5.6 : 3.2, 1.8]} />
          <meshBasicMaterial map={laserTexture} transparent depthWrite={false} />
        </mesh>
      )}

      {/* Solid Angled Lead Stems with Seamless Elbow Spheres (radius 0.35mm) */}
      <mesh position={[-1.77, 2.4, 0]} rotation={[0, 0, -Math.atan2(1.54, 1.6)]} material={materials.leadMetal}>
        <cylinderGeometry args={[0.35, 0.35, 2.22, 10]} />
      </mesh>
      <mesh position={[-2.54, 1.6, 0]} material={materials.leadMetal}>
        <sphereGeometry args={[0.35, 8, 8]} />
      </mesh>
      <mesh position={[-2.54, -1.8, 0]} material={materials.leadMetal}>
        <cylinderGeometry args={[0.35, 0.35, 7.0, 10]} />
      </mesh>

      <mesh position={[1.77, 2.4, 0]} rotation={[0, 0, Math.atan2(1.54, 1.6)]} material={materials.leadMetal}>
        <cylinderGeometry args={[0.35, 0.35, 2.22, 10]} />
      </mesh>
      <mesh position={[2.54, 1.6, 0]} material={materials.leadMetal}>
        <sphereGeometry args={[0.35, 8, 8]} />
      </mesh>
      <mesh position={[2.54, -1.8, 0]} material={materials.leadMetal}>
        <cylinderGeometry args={[0.35, 0.35, 7.0, 10]} />
      </mesh>

      {/* Solder Fillet Cones on PCB pads */}
      <mesh position={[-2.54, 0.15, 0]} material={materials.solderFillet}>
        <cylinderGeometry args={[0.5, 0.75, 0.3, 12]} />
      </mesh>
      <mesh position={[2.54, 0.15, 0]} material={materials.solderFillet}>
        <cylinderGeometry args={[0.5, 0.75, 0.3, 12]} />
      </mesh>

      {/* Interactive Hitboxes (Studio only) */}
      {renderContext === 'studio' &&
        [-2.54, 2.54].map((px, i) => {
          const pinId = String(i + 1);
          const isHovered = hoveredPin === pinId;
          return (
            <group key={pinId} position={[px, 0, 0]}>
              <mesh material={isHovered ? materials.pinHover : materials.leadMetal}>
                <cylinderGeometry args={[isHovered ? 0.5 : 0.35, 0.35, 1.2, 10]} />
              </mesh>
              <mesh
                renderOrder={100}
                onClick={(e) => {
                  e.stopPropagation();
                  const w = new THREE.Vector3();
                  e.object.getWorldPosition(w);
                  onPinClick?.(pinId, w);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverPin?.(pinId);
                }}
                onPointerOut={() => onHoverPin?.(null)}
              >
                <sphereGeometry args={[1.6, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
