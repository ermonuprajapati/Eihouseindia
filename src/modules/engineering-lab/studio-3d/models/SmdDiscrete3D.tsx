'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, resolve3DPartMarking } from '../resolve-3d-model';

export interface SmdDiscrete3DProps {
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

type SmdDiscreteKind =
  | 'resistor_chip'
  | 'resistor_melf'
  | 'mlcc'
  | 'smd_electrolytic'
  | 'tantalum'
  | 'diode'
  | 'led'
  | 'crystal'
  | 'fuse'
  | 'coin_cell'
  | 'switch';

function detectSmdDiscreteKind(type: string, fp: string, params?: Record<string, unknown>): SmdDiscreteKind {
  const t = type.toUpperCase();
  const f = fp.toUpperCase();
  if (f.includes('MELF')) return 'resistor_melf';
  if (t.includes('CRYSTAL') || t.includes('OSCILLATOR') || f.includes('CRYSTAL') || f.includes('HC49') || f.includes('3225') || f.includes('5032')) return 'crystal';
  if (t.includes('FUSE') || t.includes('PPTC') || t.includes('MOV') || t.includes('MLV') || f.includes('FUSE')) return 'fuse';
  if (t.includes('BATTERY') || f.includes('CR2032') || f.includes('COIN') || f.includes('SR44')) return 'coin_cell';
  if (t.includes('SWITCH') || t.includes('BUTTON') || t.includes('TACT') || f.startsWith('SW_')) return 'switch';
  if (t.includes('LED') || t === 'IR_EMITTER' || t === 'LASER_DIODE' || f.includes('5050') || f.includes('3528') || f.includes('2835') || f.includes('WS2812') || f.includes('LED')) return 'led';
  if (t.includes('DIODE') || t.includes('RECTIFIER') || t.includes('TVS') || t.includes('ESD') || t === 'DIAC' || t === 'SIDAC' || f.includes('SOD') || f.includes('SMA') || f.includes('SMB') || f.includes('SMC') || f.includes('DO-214') || f.includes('POWERDI')) return 'diode';
  if (f.includes('TANTALUM') || t.includes('TANTALUM')) return 'tantalum';
  if (f.includes('C_ELEC') || f.includes('POLYMER') || t.includes('ELECTROLYTIC') || t.includes('SUPERCAP') || Boolean(params?.polarized)) return 'smd_electrolytic';
  if (t.includes('CAPACITOR') || f.startsWith('C_')) return 'mlcc';
  return 'resistor_chip';
}

export function SmdDiscrete3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  type = 'RESISTOR',
  footprint = '0805',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: SmdDiscrete3DProps) {
  const kind = useMemo(() => detectSmdDiscreteKind(type, footprint, parameters), [type, footprint, parameters]);
  const fpU = footprint.toUpperCase();
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, { footprint, mountingType: 'SMD', packageType: 'SMD', pins, parameters });
    if (dyn && dyn.length > 0) return dyn;
    return [
      { id: '1', label: '1', x: -1.05, y: 0.35, z: 0 },
      { id: '2', label: '2', x: 1.05, y: 0.35, z: 0 },
    ];
  }, [type, footprint, pins, parameters]);

  const pinHalfSpan = useMemo(() => {
    const maxAbsX = Math.max(...pinList.map((p) => Math.abs(p.x)), 1.05);
    return maxAbsX;
  }, [pinList]);

  const dims = useMemo(() => {
    if (fpU.includes('0402')) return { L: 2.0, W: 1.15, H: 0.85 };
    if (fpU.includes('0603')) return { L: 2.6, W: 1.45, H: 1.05 };
    if (fpU.includes('1206') || fpU.includes('SMB')) return { L: 4.5, W: 2.5, H: 1.55 };
    if (fpU.includes('2512') || fpU.includes('SMC')) return { L: 7.0, W: 4.0, H: 2.2 };
    if (fpU.includes('SMA') || fpU.includes('SOD-123') || fpU.includes('POWERDI')) return { L: 4.4, W: 2.4, H: 1.85 };
    if (fpU.includes('5050') || fpU.includes('WS2812')) return { L: 5.0, W: 5.0, H: 1.65 };
    if (kind === 'coin_cell') return { L: 14.0, W: 12.0, H: 3.4 };
    if (kind === 'switch') return { L: 6.2, W: 6.2, H: 2.8 };
    if (kind === 'crystal') return { L: 6.4, W: 4.2, H: 1.9 };
    if (kind === 'smd_electrolytic') return { L: 6.2, W: 6.2, H: 5.8 };
    // Match exact end-cap overlap around 0805 pinHalfSpan
    return { L: Math.max(3.1, pinHalfSpan * 2.1), W: 1.95, H: 1.25 };
  }, [fpU, kind, pinHalfSpan]);

  const topTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (kind === 'smd_electrolytic') {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, 256, 128);
      // Black cathode crescent MUST align with +X (Pin 2 / Cathode '-') side
      ctx.fillStyle = '#09090B';
      ctx.fillRect(178, 0, 78, 128);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 40px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('-', 214, 64);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 34px monospace';
      ctx.fillText(mark.slice(0, 8), 92, 64, 155);
    } else if (kind === 'crystal') {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 248, 120);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mark.slice(0, 8), 128, 64, 220);
    } else {
      ctx.clearRect(0, 0, 256, 128);
      ctx.fillStyle =
        kind === 'resistor_chip' || kind === 'diode' || kind === 'resistor_melf'
          ? '#F8FAFC'
          : '#0F172A';
      ctx.font = 'bold 44px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mark.slice(0, 8), 128, 64, 220);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [mark, kind]);

  const mats = useMemo(() => {
    const bodyColor =
      isSelected
        ? '#38BDF8'
        : kind === 'resistor_chip'
        ? '#18181B'
        : kind === 'resistor_melf'
        ? '#B91C1C'
        : kind === 'mlcc'
        ? '#C27848'
        : kind === 'tantalum'
        ? '#FACC15'
        : kind === 'smd_electrolytic'
        ? '#CBD5E1'
        : kind === 'diode'
        ? '#111827'
        : kind === 'led'
        ? '#F8FAFC'
        : kind === 'crystal'
        ? '#CBD5E1'
        : kind === 'fuse'
        ? '#E2E8F0'
        : kind === 'coin_cell'
        ? '#0F172A'
        : '#1E293B';

    return {
      body: new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: kind === 'crystal' || kind === 'smd_electrolytic' ? 0.22 : 0.45,
        metalness: kind === 'crystal' || kind === 'smd_electrolytic' ? 0.85 : 0.1,
      }),
      ceramicBase: new THREE.MeshStandardMaterial({ color: '#D6D3D1', roughness: 0.55 }),
      blackBase: new THREE.MeshStandardMaterial({ color: '#09090B', roughness: 0.65 }),
      tinCap: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.16 }),
      goldCap: new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.9, roughness: 0.2 }),
      band: new THREE.MeshStandardMaterial({ color: kind === 'tantalum' ? '#B45309' : '#CBD5E1', roughness: 0.35 }),
      ledLens: new THREE.MeshStandardMaterial({
        color: type.includes('IR') ? '#4338CA' : '#FACC15',
        emissive: type.includes('IR') ? '#312E81' : '#F59E0B',
        emissiveIntensity: 0.18,
        roughness: 0.2,
      }),
      hover: new THREE.MeshBasicMaterial({ color: '#38BDF8' }),
    };
  }, [kind, isSelected, type]);

  useEffect(() => {
    return () => {
      topTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [topTex, mats]);

  return (
    <group position={position} rotation={rotation}>
      {kind === 'resistor_melf' ? (
        <group position={[0, dims.H * 0.55, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mats.body}>
            <cylinderGeometry args={[dims.W * 0.44, dims.W * 0.44, pinHalfSpan * 1.4, 20]} />
          </mesh>
          <mesh position={[-pinHalfSpan * 0.82, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.tinCap}>
            <cylinderGeometry args={[dims.W * 0.47, dims.W * 0.47, pinHalfSpan * 0.45, 20]} />
          </mesh>
          <mesh position={[pinHalfSpan * 0.82, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.tinCap}>
            <cylinderGeometry args={[dims.W * 0.47, dims.W * 0.47, pinHalfSpan * 0.45, 20]} />
          </mesh>
          {topTex && (
            <mesh position={[0, dims.W * 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[pinHalfSpan * 1.2, dims.W * 0.5]} />
              <meshBasicMaterial map={topTex} transparent />
            </mesh>
          )}
        </group>
      ) : kind === 'smd_electrolytic' ? (
        <group>
          {/* Black V-Chip Chamfered Plastic Base */}
          <mesh position={[0, 0.35, 0]} material={mats.blackBase}>
            <boxGeometry args={[dims.W, 0.7, dims.W]} />
          </mesh>
          {/* Upright Brushed Aluminum Can */}
          <mesh position={[0, dims.H * 0.5 + 0.5, 0]} material={mats.body} castShadow>
            <cylinderGeometry args={[dims.W * 0.44, dims.W * 0.44, dims.H, 24]} />
          </mesh>
          {topTex && (
            <mesh position={[0, dims.H + 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[dims.W * 0.41, 24]} />
              <meshBasicMaterial map={topTex} />
            </mesh>
          )}
          {/* Tinned Gullwing Terminal Feet Flush Underneath Base */}
          <mesh position={[-pinHalfSpan, 0.25, 0]} material={mats.tinCap}>
            <boxGeometry args={[1.3, 0.3, 1.4]} />
          </mesh>
          <mesh position={[pinHalfSpan, 0.25, 0]} material={mats.tinCap}>
            <boxGeometry args={[1.3, 0.3, 1.4]} />
          </mesh>
        </group>
      ) : kind === 'crystal' ? (
        <group>
          <mesh position={[0, 0.45, 0]} material={mats.ceramicBase}>
            <boxGeometry args={[dims.L, 0.7, dims.W]} />
          </mesh>
          <mesh position={[0, 1.25, 0]} material={mats.body} castShadow>
            <boxGeometry args={[dims.L * 0.9, 1.0, dims.W * 0.88]} />
          </mesh>
          {topTex && (
            <mesh position={[0, 1.77, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[dims.L * 0.86, dims.W * 0.84]} />
              <meshBasicMaterial map={topTex} />
            </mesh>
          )}
        </group>
      ) : kind === 'coin_cell' ? (
        <group>
          <mesh position={[0, 1.0, 0]} material={mats.body}>
            <cylinderGeometry args={[5.5, 5.5, 1.8, 28]} />
          </mesh>
          <mesh position={[0, 2.2, 0]} material={mats.tinCap}>
            <cylinderGeometry args={[4.8, 4.8, 1.2, 28]} />
          </mesh>
          <mesh position={[0, 2.82, 0]} material={mats.tinCap}>
            <boxGeometry args={[12.8, 0.35, 3.0]} />
          </mesh>
          <mesh position={[-pinHalfSpan, 0.5, 0]} material={mats.goldCap}>
            <boxGeometry args={[1.4, 0.9, 2.8]} />
          </mesh>
          <mesh position={[pinHalfSpan, 0.5, 0]} material={mats.goldCap}>
            <boxGeometry args={[1.4, 0.9, 2.8]} />
          </mesh>
        </group>
      ) : kind === 'switch' ? (
        <group>
          <mesh position={[0, 1.1, 0]} material={mats.body}>
            <boxGeometry args={[dims.L, 2.0, dims.W]} />
          </mesh>
          <mesh position={[0, 2.15, 0]} material={mats.tinCap}>
            <boxGeometry args={[dims.L + 0.2, 0.25, dims.W - 0.6]} />
          </mesh>
          <mesh position={[0, 2.65, 0]} material={mats.band}>
            <cylinderGeometry args={[1.4, 1.4, 0.9, 18]} />
          </mesh>
          {pinList.map((p, idx) => (
            <mesh key={idx} position={[p.x, 0.3, p.z]} material={mats.tinCap}>
              <boxGeometry args={[1.2, 0.35, 0.85]} />
            </mesh>
          ))}
        </group>
      ) : kind === 'diode' ? (
        <group position={[0, dims.H / 2 + 0.2, 0]}>
          {/* Molded Epoxy DO-214 / SOD Diode Body */}
          <mesh material={mats.body} castShadow>
            <boxGeometry args={[Math.max(2.2, pinHalfSpan * 1.48), dims.H, dims.W]} />
          </mesh>
          {/* Silver Cathode Band strictly on +X (Pin 2 / Cathode '-') side */}
          <mesh position={[pinHalfSpan * 0.48, dims.H * 0.5 + 0.02, 0]} material={mats.band}>
            <boxGeometry args={[pinHalfSpan * 0.24, 0.06, dims.W * 0.94]} />
          </mesh>
          {/* Folded Metallic J-Leads Tucked Flush Under Both Ends */}
          <mesh position={[-pinHalfSpan, -dims.H * 0.22, 0]} material={mats.tinCap}>
            <boxGeometry args={[Math.max(0.75, pinHalfSpan * 0.45), dims.H * 0.58, dims.W * 0.65]} />
          </mesh>
          <mesh position={[pinHalfSpan, -dims.H * 0.22, 0]} material={mats.tinCap}>
            <boxGeometry args={[Math.max(0.75, pinHalfSpan * 0.45), dims.H * 0.58, dims.W * 0.65]} />
          </mesh>
          {topTex && (
            <mesh position={[-pinHalfSpan * 0.12, dims.H * 0.5 + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[pinHalfSpan * 0.9, dims.W * 0.72]} />
              <meshBasicMaterial map={topTex} transparent />
            </mesh>
          )}
        </group>
      ) : (
        <group position={[0, dims.H / 2 + 0.05, 0]}>
          {/* Main Molded / Ceramic SMD Body Sized Strictly Within Pin End Caps */}
          <mesh material={mats.body} castShadow>
            <boxGeometry args={[Math.max(1.4, pinHalfSpan * 1.55), dims.H, dims.W]} />
          </mesh>
          {/* Left & Right Metallic Wrap-Around Solder Terminations Aligned to Exact Pin Span */}
          <mesh position={[-pinHalfSpan, 0, 0]} material={mats.tinCap}>
            <boxGeometry args={[Math.max(0.55, pinHalfSpan * 0.46), dims.H + 0.06, dims.W + 0.06]} />
          </mesh>
          <mesh position={[pinHalfSpan, 0, 0]} material={mats.tinCap}>
            <boxGeometry args={[Math.max(0.55, pinHalfSpan * 0.46), dims.H + 0.06, dims.W + 0.06]} />
          </mesh>
          {kind === 'tantalum' && (
            <mesh position={[-pinHalfSpan * 0.42, dims.H * 0.5 + 0.02, 0]} material={mats.band}>
              <boxGeometry args={[pinHalfSpan * 0.25, 0.06, dims.W * 0.92]} />
            </mesh>
          )}
          {/* Recessed Flat Phosphor Cavity + Cathode Mark (+X) for SMD LEDs */}
          {kind === 'led' && (
            <group>
              <mesh position={[0, dims.H * 0.5 + 0.02, 0]} material={mats.ledLens}>
                <cylinderGeometry args={[Math.min(dims.L, dims.W) * 0.34, Math.min(dims.L, dims.W) * 0.34, 0.14, 20]} />
              </mesh>
              <mesh position={[pinHalfSpan * 0.48, dims.H * 0.5 + 0.03, 0]} material={mats.blackBase}>
                <boxGeometry args={[pinHalfSpan * 0.16, 0.06, dims.W * 0.85]} />
              </mesh>
            </group>
          )}
          {topTex && kind !== 'led' && (
            <mesh position={[0, dims.H * 0.5 + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[pinHalfSpan * 1.15, dims.W * 0.72]} />
              <meshBasicMaterial map={topTex} transparent />
            </mesh>
          )}
        </group>
      )}

      {/* Interactive Gold Solder Pads Attached Strictly at Exact Pin Terminations */}
      {pinList.map((p) => {
        const isHovered = Boolean(hoveredPin && hoveredPin.toLowerCase() === p.id.toLowerCase());
        return (
          <group key={p.id} position={[p.x, p.y, p.z]}>
            <mesh material={isHovered ? mats.hover : mats.goldCap}>
              <boxGeometry args={[0.75, 0.2, 0.9]} />
            </mesh>
            {isHovered && (
              <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.7, 1.35, 20]} />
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
              <sphereGeometry args={[1.4, 10, 10]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
