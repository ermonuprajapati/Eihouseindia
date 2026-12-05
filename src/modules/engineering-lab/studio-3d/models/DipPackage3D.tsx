'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { BurnSmokeFX } from './BurnSmokeFX';

export interface DipPinInfo {
  id: string;
  name: string;
  num: number;
}

export interface DipPackage3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  pinCount?: number;
  rowPitchMm?: number;
  partName?: string;
  pinNames?: Record<number, string>;
  isBurned?: boolean;
  isSelected?: boolean;
  renderContext?: 'studio' | '3d-view';
  onPinClick?: (pinId: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinId: string | null) => void;
}

const DEFAULT_555_PINS: Record<number, string> = {
  1: 'GND',
  2: 'TRIG',
  3: 'OUT',
  4: 'RESET',
  5: 'CTRL',
  6: 'THRES',
  7: 'DISCH',
  8: 'VCC',
};

export function DipPackage3D({
  position = [0, 5, 0],
  rotation = [0, 0, 0],
  pinCount = 8,
  rowPitchMm = 3.81,
  partName = 'NE555P',
  pinNames = DEFAULT_555_PINS,
  isBurned = false,
  isSelected = false,
  renderContext = 'studio',
  onPinClick,
  hoveredPin,
  onHoverPin,
}: DipPackage3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const halfPins = Math.floor(pinCount / 2);
  const pitch = 2.54;
  const chipLength = Math.max(9.5, (halfPins + 0.5) * pitch);
  const isWideDip = rowPitchMm > 5.0;
  const chipWidth = isWideDip ? 12.8 : 6.4;
  const chipHeight = 3.6;

  // Silkscreen top texture with crisp manufacturer badge, Pin-1 notch, index dot, and part marking
  const topTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle molded epoxy grain & bevel border
    ctx.strokeStyle = '#27272F';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 1000, 488);

    // Recessed Pin-1 Orientation Notch Shadow Ring (Top-right end)
    ctx.beginPath();
    ctx.arc(1024, 256, 74, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Recessed Circular Pin-1 Index Pit + Subtle Laser Ring (Top-Right)
    ctx.beginPath();
    ctx.arc(908, 108, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(908, 108, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#94A3B8';
    ctx.fill();

    // Mold Ejector Pin Gate Marks (Opposite Left End)
    ctx.beginPath();
    ctx.arc(112, 256, 36, 0, Math.PI * 2);
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 4;
    ctx.stroke();

    const rawDisplay = (partName || 'DIP-IC')
      .replace(/\(.*\)/g, '')
      .replace(/\s+DIP-\d+.*$/i, '')
      .trim();
    const displayPart = (rawDisplay.length > 16 ? rawDisplay.split(/\s+/)[0] : rawDisplay).toUpperCase();
    const isAtmel = displayPart.includes('89S52') || displayPart.includes('89C51') || displayPart.includes('ATMEGA') || displayPart.includes('ATTINY');

    // Manufacturer Laser Logo Stamp
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isAtmel ? 'ATMEL / MICROCHIP' : 'EIHOUSE SILICON', 488, 148, 660);

    // Primary Laser Part Number Marking
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 76px monospace';
    ctx.fillText(displayPart, 488, 246, 680);

    // Package & Lead-Free / Lot Code
    ctx.font = 'bold 36px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`JEDEC DIP-${pinCount}  •  2614 INDIA  e3`, 488, 338, 680);

    // Crisp Corner Pin Indices + Pin 1 Marker (JEDEC CCW from Top-Right: 1 -> halfPins Top-Left, halfPins+1 Bottom-Left -> pinCount Bottom-Right)
    ctx.font = 'bold 40px monospace';
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('1', 926, 58);
    ctx.fillText(String(halfPins), 96, 58);
    ctx.fillText(String(halfPins + 1), 96, 456);
    ctx.fillText(String(pinCount), 926, 456);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }, [partName, halfPins, pinCount]);

  useEffect(() => {
    return () => {
      topTexture?.dispose();
    };
  }, [topTexture]);

  const materials = useMemo(() => {
    return {
      icBody: new THREE.MeshStandardMaterial({
        color: isBurned ? '#0F0E0E' : isSelected ? '#38BDF8' : '#18181B',
        roughness: isBurned ? 0.95 : 0.6,
        metalness: isBurned ? 0.05 : 0.1,
        transparent: false,
        opacity: 1,
        depthWrite: true,
      }),
      leadSilver: new THREE.MeshStandardMaterial({
        color: isBurned ? '#71717A' : '#d4dce6',
        metalness: isBurned ? 0.4 : 0.88,
        roughness: isBurned ? 0.6 : 0.22,
        transparent: false,
        opacity: 1,
        depthWrite: true,
      }),
      solderFillet: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.18,
      }),
      pinHover: new THREE.MeshBasicMaterial({
        color: '#38BDF8',
      }),
      dimpleRim: new THREE.MeshStandardMaterial({
        color: isBurned ? '#1C1917' : '#27272A',
        roughness: 0.78,
        metalness: 0.08,
      }),
      notchMat: new THREE.MeshStandardMaterial({
        color: '#070709',
        roughness: 0.85,
        metalness: 0.04,
      }),
    };
  }, [isSelected, isBurned]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Authentic molded JEDEC epoxy geometry with a true concave semicircular Pin-1 U-notch carved into the +X (Right) face
  const packageGeometries = useMemo(() => {
    const createNotchedShape = (len: number, wid: number, notchRadius: number, cornerChamfer: number) => {
      const hx = len / 2;
      const hz = wid / 2;
      const nr = Math.min(notchRadius, hz * 0.42);
      const c = Math.min(cornerChamfer, hx * 0.15, hz * 0.15);
      const shape = new THREE.Shape();
      shape.moveTo(hx, nr);
      shape.absarc(hx, 0, nr, Math.PI / 2, (3 * Math.PI) / 2, false);
      shape.lineTo(hx, -hz + c);
      shape.lineTo(hx - c, -hz);
      shape.lineTo(-hx + c, -hz);
      shape.lineTo(-hx, -hz + c);
      shape.lineTo(-hx, hz - c);
      shape.lineTo(-hx + c, hz);
      shape.lineTo(hx - c, hz);
      shape.lineTo(hx, hz - c);
      shape.closePath();
      return shape;
    };

    const notchRadius = Math.min(1.05, chipWidth * 0.16);
    const lowerShape = createNotchedShape(chipLength * 0.96, chipWidth * 0.96, notchRadius * 0.85, 0.24);
    const lowerBody = new THREE.ExtrudeGeometry(lowerShape, {
      depth: chipHeight * 0.4,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
      curveSegments: 20,
    });
    lowerBody.rotateX(-Math.PI / 2);

    const flangeShape = createNotchedShape(chipLength * 0.99, chipWidth + 0.3, notchRadius * 0.9, 0.24);
    const flange = new THREE.ExtrudeGeometry(flangeShape, {
      depth: 0.45,
      bevelEnabled: false,
      curveSegments: 20,
    });
    flange.rotateX(-Math.PI / 2);

    const upperShape = createNotchedShape(chipLength * 0.95, chipWidth * 0.94, notchRadius, 0.28);
    const upperBody = new THREE.ExtrudeGeometry(upperShape, {
      depth: chipHeight * 0.5,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.15,
      bevelSegments: 2,
      curveSegments: 20,
    });
    upperBody.rotateX(-Math.PI / 2);

    const topLen = chipLength * 0.92;
    const topWid = chipWidth * 0.9;
    const topShape = createNotchedShape(topLen, topWid, notchRadius * 0.92, 0.22);
    const topFace = new THREE.ShapeGeometry(topShape, 20);
    const uvAttr = topFace.attributes.uv;
    const posAttr = topFace.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      uvAttr.setXY(i, (vx + topLen / 2) / topLen, (vy + topWid / 2) / topWid);
    }
    uvAttr.needsUpdate = true;
    topFace.rotateX(-Math.PI / 2);

    return { lowerBody, flange, upperBody, topFace, notchRadius };
  }, [chipLength, chipWidth, chipHeight]);

  useEffect(() => {
    return () => {
      packageGeometries.lowerBody.dispose();
      packageGeometries.flange.dispose();
      packageGeometries.upperBody.dispose();
      packageGeometries.topFace.dispose();
    };
  }, [packageGeometries]);

  // Compute pin positions relative to DIP package center (JEDEC CCW starting Top-Right +X/-rowZ -> Top-Left -X/-rowZ -> Bottom-Left -X/+rowZ -> Bottom-Right +X/+rowZ)
  const pins = useMemo(() => {
    const list: { id: string; num: number; name: string; pos: [number, number, number] }[] = [];
    const startX = -((halfPins - 1) * pitch) / 2;
    const rowZ = isWideDip ? 7.62 : 3.81;

    for (let i = 0; i < halfPins; i++) {
      const pinNum = i + 1;
      const px = -startX - i * pitch;
      list.push({
        id: String(pinNum),
        num: pinNum,
        name: pinNames[pinNum] || `P${pinNum}`,
        pos: [px, -0.6, -rowZ],
      });
    }

    for (let i = 0; i < halfPins; i++) {
      const pinNum = halfPins + 1 + i;
      const px = startX + i * pitch;
      list.push({
        id: String(pinNum),
        num: pinNum,
        name: pinNames[pinNum] || `P${pinNum}`,
        pos: [px, -0.6, rowZ],
      });
    }

    return list;
  }, [halfPins, pitch, pinCount, pinNames, renderContext, isWideDip]);

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {isBurned && <BurnSmokeFX position={[0, chipHeight, 0]} heightOffset={1} />}

      {/* 2-Tier Molded Bevelled Epoxy Package Body w/ Real Carved Concave Pin-1 U-Notch */}
      <mesh
        position={[0, 0.08, 0]}
        geometry={packageGeometries.lowerBody}
        material={materials.icBody}
        castShadow
      />
      <mesh
        position={[0, chipHeight * 0.34, 0]}
        geometry={packageGeometries.flange}
        material={materials.icBody}
        castShadow
      />
      <mesh
        position={[0, chipHeight * 0.42, 0]}
        geometry={packageGeometries.upperBody}
        material={materials.icBody}
        castShadow
      />
      {/* Deep Matte Concave Floor inside the Right (+X) U-Notch & Recessed Molded Top-Right Pin-1 Dimple */}
      <mesh
        position={[chipLength * 0.475 - packageGeometries.notchRadius * 0.25, chipHeight * 0.5, 0]}
        rotation={[0, Math.PI, 0]}
        material={materials.notchMat}
      >
        <cylinderGeometry
          args={[
            packageGeometries.notchRadius * 0.88,
            packageGeometries.notchRadius * 0.88,
            0.22,
            18,
            1,
            false,
            0,
            Math.PI,
          ]}
        />
      </mesh>
      <group position={[chipLength / 2 - 1.5, chipHeight - 0.09, -chipWidth * 0.28]}>
        <mesh material={materials.dimpleRim} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.24, 0.42, 18]} />
        </mesh>
        <mesh position={[0, -0.02, 0]} material={materials.notchMat}>
          <cylinderGeometry args={[0.24, 0.2, 0.06, 16]} />
        </mesh>
      </group>
      {/* Top Silkscreen Texture clipped cleanly around the carved U-Notch */}
      {topTexture && (
        <mesh position={[0, chipHeight - 0.11, 0]} geometry={packageGeometries.topFace}>
          <meshBasicMaterial map={topTexture} />
        </mesh>
      )}

      {pins.map((pin) => {
        const isHovered = hoveredPin === pin.id;
        const shoulderLen = isWideDip
          ? (renderContext === '3d-view' ? 2.4 : 2.1)
          : (renderContext === '3d-view' ? 1.9 : 1.4);

        return (
          <group
            key={pin.id}
            position={pin.pos}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (onPinClick && groupRef.current) {
                const wPos = new THREE.Vector3();
                wPos.set(pin.pos[0], pin.pos[1], pin.pos[2]);
                wPos.applyMatrix4(groupRef.current.matrixWorld);
                onPinClick(pin.id, wPos);
              }
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHoverPin?.(pin.id);
            }}
            onPointerOut={() => onHoverPin?.(null)}
          >
            <mesh
              position={[
                0,
                1.2,
                pin.pos[2] < 0 ? shoulderLen / 2 : -shoulderLen / 2,
              ]}
              material={materials.leadSilver}
            >
              <boxGeometry args={[0.92, 0.34, shoulderLen]} />
            </mesh>

            {/* Stamped wide upper Alloy-42 shoulder + stepped knee + lower solder-dip pin */}
            <mesh
              position={[0, 0.45, 0]}
              material={isHovered ? materials.pinHover : materials.leadSilver}
            >
              <boxGeometry args={[1.05, 1.7, 0.5]} />
            </mesh>

            <mesh
              position={[0, renderContext === '3d-view' ? -0.95 : -2.2, 0]}
              material={
                isHovered
                  ? materials.pinHover
                  : materials.leadSilver
              }
            >
              <boxGeometry args={[0.52, renderContext === '3d-view' ? 3.5 : 5.4, 0.42]} />
            </mesh>

            {renderContext === '3d-view' && (
              <mesh position={[0, 0.75, 0]} material={materials.solderFillet}>
                <cylinderGeometry args={[0.55, 0.85, 0.3, 12]} />
              </mesh>
            )}

            {isHovered && (
              <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.5, 1.3, 24]} />
                <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
              </mesh>
            )}

            {renderContext === 'studio' && (
              <mesh
                position={[0, 0, 0]}
                renderOrder={100}
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onPinClick && groupRef.current) {
                    const wPos = new THREE.Vector3();
                    wPos.set(pin.pos[0], pin.pos[1], pin.pos[2]);
                    wPos.applyMatrix4(groupRef.current.matrixWorld);
                    onPinClick(pin.id, wPos);
                  }
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverPin?.(pin.id);
                }}
                onPointerOut={() => onHoverPin?.(null)}
              >
                <sphereGeometry args={[1.8, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
