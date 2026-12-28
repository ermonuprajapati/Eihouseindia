'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, resolve3DPartMarking } from '../resolve-3d-model';

export interface SmdIc3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  type?: string;
  footprint?: string;
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  isSelected?: boolean;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
}

type SmdIcShape = 'sot23' | 'dpak' | 'soic' | 'qfp' | 'qfn' | 'bga';

function detectSmdIcShape(fp: string, pinCount: number): SmdIcShape {
  const f = fp.toUpperCase();
  if (f.includes('BGA') || f.includes('LGA')) return 'bga';
  if (f.includes('QFN') || f.includes('DFN')) return 'qfn';
  if (f.includes('DPAK') || f.includes('D2PAK') || f.includes('TO-252') || f.includes('TO-263') || f.includes('SOT-223') || f.includes('SOT-89')) return 'dpak';
  if (f.includes('SOT-23') && pinCount <= 3) return 'sot23';
  if (f.includes('QFP') || f.includes('LQFP') || f.includes('TQFP') || f.includes('PLCC') || pinCount >= 24) return 'qfp';
  return 'soic';
}

export function SmdIc3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  type = 'IC',
  footprint = 'SOIC-8',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: SmdIc3DProps) {
  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, { footprint, mountingType: 'SMD', packageType: 'SMD', pins, parameters });
    if (dyn && dyn.length > 0) return dyn;
    return [
      { id: '1', label: '1', x: 1.9, y: 0.25, z: -3.0 },
      { id: '2', label: '2', x: 0.63, y: 0.25, z: -3.0 },
      { id: '3', label: '3', x: -0.63, y: 0.25, z: -3.0 },
      { id: '4', label: '4', x: -1.9, y: 0.25, z: -3.0 },
      { id: '5', label: '5', x: -1.9, y: 0.25, z: 3.0 },
      { id: '6', label: '6', x: -0.63, y: 0.25, z: 3.0 },
      { id: '7', label: '7', x: 0.63, y: 0.25, z: 3.0 },
      { id: '8', label: '8', x: 1.9, y: 0.25, z: 3.0 },
    ];
  }, [type, footprint, pins, parameters]);

  const shape = useMemo(() => detectSmdIcShape(footprint, pinList.length), [footprint, pinList.length]);
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  // Exact epoxy body geometry synced 1:1 with getDynamicTaxonomyPins3D so pins NEVER disappear inside body!
  const dims = useMemo(() => {
    const fpU = footprint.toUpperCase();
    if (shape === 'sot23') return { W: 3.0, D: 1.5, H: 1.1 };
    if (shape === 'dpak') return { W: 6.4, D: 4.8, H: 2.2 };
    if (shape === 'qfp' || shape === 'qfn' || shape === 'bga') {
      const perSide = Math.max(4, Math.ceil(pinList.length / 4));
      const pitch = Math.min(1.0, Math.max(0.75, 11.2 / Math.max(perSide, 4)));
      const side = Math.max(5.6, (perSide - 1) * pitch + 1.8);
      return { W: side, D: side, H: shape === 'qfn' ? 1.0 : 1.65, pitch };
    }
    const half = Math.max(2, Math.ceil(pinList.length / 2));
    const d = fpU.includes('SOT') ? 2.1 : fpU.includes('TSSOP') || fpU.includes('MSOP') ? 3.8 : 4.2;
    return { W: Math.max(3.8, (half - 1) * 1.27 + 1.4), D: d, H: 1.6, pitch: 1.27 };
  }, [shape, pinList.length, footprint]);

  const topTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    // Build 1024x512 crisp laser-etched SMD marking texture
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = shape === 'bga' ? '#0D3B2E' : '#141418';
    ctx.fillRect(0, 0, 1024, 512);
    if (shape === 'bga') {
      // Exposed central silicon flip-chip die / brushed IHS cap
      ctx.fillStyle = '#334155';
      ctx.fillRect(160, 72, 704, 368);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 6;
      ctx.strokeRect(160, 72, 704, 368);
    }
    ctx.beginPath();
    ctx.arc(932, 92, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark.slice(0, 14), 512, 210, 760);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 46px monospace';
    ctx.fillText(`${(footprint.split(':').pop() || shape.toUpperCase()).slice(0, 20)} • P1`, 512, 344, 760);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [mark, footprint, shape]);

  const mats = useMemo(() => {
    return {
      epoxy: new THREE.MeshStandardMaterial({ color: isSelected ? '#1E3A8A' : '#18181B', roughness: 0.45, metalness: 0.1 }),
      topMat: new THREE.MeshStandardMaterial({
        ...(topTex ? { map: topTex } : {}),
        color: isSelected ? '#38BDF8' : '#FFFFFF',
        roughness: 0.42,
      }),
      lead: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.18 }),
      copperTab: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.94, roughness: 0.15 }),
      goldPad: new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.9, roughness: 0.22 }),
      pin1Dot: new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35 }),
      notchMat: new THREE.MeshStandardMaterial({ color: '#070709', roughness: 0.7 }),
      hover: new THREE.MeshBasicMaterial({ color: '#38BDF8' }),
    };
  }, [isSelected, topTex]);

  useEffect(() => {
    return () => {
      topTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [topTex, mats]);

  const leadPositions = useMemo(() => {
    if (pinList.length <= 128) return pinList;
    const step = Math.ceil(pinList.length / 128);
    return pinList.filter((_, idx) => idx % step === 0);
  }, [pinList]);

  const hitPins = useMemo(() => {
    if (pinList.length <= 256) return pinList;
    return pinList.slice(0, 256);
  }, [pinList]);

  return (
    <group position={position} rotation={rotation}>
      {/* Bevelled Molded Epoxy SMD IC Body / Flip-Chip IHS Stack */}
      <mesh position={[0, dims.H * 0.45 + 0.18, 0]} material={mats.epoxy} castShadow>
        <boxGeometry args={[dims.W, dims.H * 0.7, dims.D]} />
      </mesh>
      <mesh position={[0, dims.H * 0.72 + 0.18, 0]} material={mats.epoxy} castShadow>
        <boxGeometry args={[dims.W * 0.94, dims.H * 0.52, dims.D * 0.94]} />
      </mesh>

      {/* Top Silkscreen / Laser Etched Marking Face */}
      <mesh position={[0, dims.H + 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.topMat}>
        <planeGeometry args={[dims.W * 0.91, dims.D * 0.91]} />
      </mesh>

      {/* Physical 3D Pin-1 Orientation Notch (SOIC/SOP on +X) & Pin-1 Index Dimple (Top-Right: +X, -Z) */}
      {shape === 'soic' && (
        <mesh position={[dims.W / 2 - 0.06, dims.H + 0.02, 0]} rotation={[0, Math.PI, 0]} material={mats.notchMat}>
          <cylinderGeometry args={[0.55, 0.55, 0.35, 16, 1, false, 0, Math.PI]} />
        </mesh>
      )}
      <mesh position={[dims.W * 0.34, dims.H + 0.21, -dims.D * 0.30]} material={mats.pin1Dot}>
        <cylinderGeometry args={[0.28, 0.28, 0.08, 14]} />
      </mesh>

      {/* Exposed Drain/Thermal Copper Tab on DPAK / SOT-223 / QFN */}
      {(shape === 'dpak' || shape === 'qfn') && (
        <mesh
          position={shape === 'dpak' ? [0, 0.35, -dims.D * 0.56] : [0, 0.2, 0]}
          material={mats.copperTab}
        >
          <boxGeometry args={shape === 'dpak' ? [dims.W * 0.72, 0.4, 1.8] : [dims.W * 0.55, 0.22, dims.D * 0.55]} />
        </mesh>
      )}

      {/* Metallic Gullwing / QFN / BGA Leads Continuously Joining Sidewalls to Solder Pads */}
      {leadPositions.map((p, idx) => {
        const isQuad = shape === 'qfp' || shape === 'qfn' || shape === 'bga';
        const isLeftRightSide = isQuad && Math.abs(p.x) >= Math.abs(p.z);
        const leadPitch = dims.pitch ?? 1.27;
        const leadThick = isQuad
          ? Math.min(0.40, Math.max(0.22, leadPitch * 0.48))
          : 0.46;

        if (shape === 'bga') {
          return (
            <mesh key={`ball_${idx}`} position={[p.x, 0.2, p.z]} material={mats.lead}>
              <sphereGeometry args={[0.28, 8, 8]} />
            </mesh>
          );
        }

        if (shape === 'qfn') {
          const sx = isLeftRightSide ? Math.sign(p.x) * (dims.W / 2 + 0.18) : p.x;
          const sz = isLeftRightSide ? p.z : Math.sign(p.z) * (dims.D / 2 + 0.18);
          return (
            <group key={`land_${idx}`}>
              <mesh position={[sx, 0.32, sz]} material={mats.lead}>
                <boxGeometry args={[isLeftRightSide ? 0.65 : leadThick, 0.38, isLeftRightSide ? leadThick : 0.65]} />
              </mesh>
              <mesh position={[p.x, 0.24, p.z]} material={mats.lead}>
                <boxGeometry args={[isLeftRightSide ? 0.9 : leadThick, 0.2, isLeftRightSide ? leadThick : 0.9]} />
              </mesh>
            </group>
          );
        }

        // Gullwing: continuous metallic shoulder emerging out of epoxy sidewall + bent vertical knee + flat foot on pad
        const bodyEdgeX = Math.sign(p.x) * (dims.W / 2 - 0.1);
        const bodyEdgeZ = Math.sign(p.z) * (dims.D / 2 - 0.1);
        const midX = isLeftRightSide ? (bodyEdgeX + p.x) / 2 : p.x;
        const midZ = isLeftRightSide ? p.z : (bodyEdgeZ + p.z) / 2;
        const shoulderSpan = isLeftRightSide
          ? Math.max(0.6, Math.abs(p.x - bodyEdgeX) + 0.25)
          : Math.max(0.6, Math.abs(p.z - bodyEdgeZ) + 0.25);

        return (
          <group key={`gw_${idx}`}>
            {/* Horizontal top shoulder emerging directly out of epoxy wall */}
            <mesh position={[midX, 0.78, midZ]} material={mats.lead}>
              <boxGeometry args={[isLeftRightSide ? shoulderSpan : leadThick, 0.22, isLeftRightSide ? leadThick : shoulderSpan]} />
            </mesh>
            {/* Vertical bent knee & flat solder foot at p.x, p.z */}
            <mesh position={[p.x, 0.48, p.z]} material={mats.lead}>
              <boxGeometry args={[isLeftRightSide ? 0.55 : leadThick, 0.68, isLeftRightSide ? leadThick : 0.55]} />
            </mesh>
          </group>
        );
      })}

      {/* Clickable Gold PCB Solder Pads (Strictly Pitch-Bounded to Prevent Pin Overlap) */}
      {hitPins.map((p) => {
        const isHovered = Boolean(hoveredPin && hoveredPin.toLowerCase() === p.id.toLowerCase());
        const padSize = Math.min(0.62, Math.max(0.36, (dims.pitch ?? 1.27) * 0.60));
        return (
          <group key={p.id} position={[p.x, p.y, p.z]}>
            <mesh material={isHovered ? mats.hover : mats.goldPad}>
              <boxGeometry args={[padSize, 0.16, padSize]} />
            </mesh>
            {isHovered && (
              <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.5, 1.1, 16]} />
                <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
              </mesh>
            )}
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                const wp = new THREE.Vector3();
                e.object.getWorldPosition(wp);
                onPinClick?.(p.id, wp);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverPin?.(p.id);
              }}
              onPointerOut={() => onHoverPin?.(null)}
            >
              <sphereGeometry args={[1.1, 8, 8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
