'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import { HardwarePinPost } from './HardwarePinPost';

export interface Inductor3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  value?: string;
  label?: string;
  type?: string;
  footprint?: string;
  templateId?: string;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  parameters?: Record<string, unknown>;
  isSelected?: boolean;
  renderContext?: 'studio' | '3d-view';
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
}

type InductorCadVariant = 'axial' | 'radial_bobbin' | 'toroid' | 'reactor_3phase' | 'smd_drum' | 'smd_shielded' | 'smd_chip' | 'magnetic_core';

function resolveInductorVariant(
  type?: string,
  footprint?: string,
  templateId?: string,
  parameters?: Record<string, unknown>,
  isSmd?: boolean,
  value?: string,
  label?: string
): InductorCadVariant {
  const tid = (templateId || '').toLowerCase();
  const fp = (footprint || '').toUpperCase();
  const t = (type || '').toUpperCase();
  const bs = String(parameters?.bodyShape || '').toLowerCase();
  const textHint = `${t} ${fp} ${tid} ${value || ''} ${label || ''}`.toUpperCase();

  if (
    !isSmd &&
    (tid.startsWith('rct_') ||
      textHint.includes('SINE-WAVE') ||
      textHint.includes('SINE WAVE') ||
      textHint.includes('SINE FILTER') ||
      textHint.includes('LINE REACTOR') ||
      textHint.includes('REACTOR') ||
      (textHint.includes('3-PHASE') && (t.includes('INDUCTOR') || tid.startsWith('chk_') || tid.startsWith('rct_'))))
  ) {
    return 'reactor_3phase';
  }

  if (tid.startsWith('geom_') || fp.includes('CORE_') || fp.includes('ETD') || fp.includes('PQ_') || fp.includes('RM_') || fp.includes('POT_')) {
    return 'magnetic_core';
  }
  if (tid.includes('toroid') || tid.includes('cm_choke') || tid.includes('common_mode') || fp.includes('TOROID') || fp.includes('T106') || fp.includes('FT50') || bs === 'toroid') {
    return 'toroid';
  }
  if (fp.includes('0201') || fp.includes('0402') || fp.includes('0603') || fp.includes('0805') || fp.includes('1206') || fp.includes('BEAD') || tid.includes('bead') || tid.includes('multilayer')) {
    return 'smd_chip';
  }
  if (fp.includes('CD54') || fp.includes('CD75') || tid.includes('unshielded') || tid.includes('cd54')) {
    return 'smd_drum';
  }
  if (
    isSmd ||
    bs === 'smd_chip' ||
    fp.includes('SMD') ||
    fp.includes('CDRH') ||
    fp.includes('SRN') ||
    fp.includes('IHLP') ||
    fp.includes('XAL') ||
    fp.includes('PLANAR') ||
    t.includes('SMD')
  ) {
    return 'smd_shielded';
  }
  if (fp.includes('PK0810') || fp.includes('PK1012') || fp.includes('RADIAL') || tid.includes('pk0810') || tid.includes('pk1012') || tid.includes('radial') || tid.includes('bobbin')) {
    return 'radial_bobbin';
  }
  return 'axial';
}

function formatInductorCode(value: string, label: string, parameters?: Record<string, unknown>): string {
  const m = resolve3DPartMarking('INDUCTOR', value || '10mH', label, parameters);
  return (m || value || '10mH').slice(0, 10).toUpperCase();
}

/**
 * Hardware-grade Inductor & Magnetic Core 3D CAD Component
 * Dispatches authentic geometry across Axial Helical-Coil Choke, Radial Ferrite Bobbin,
 * Toroidal Copper-Wound Core, SMD Ferrite Drum, SMD Shielded Power Inductor,
 * SMD Multilayer Chip/Bead, and Magnetic Core Geometries.
 */
export function Inductor3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  value = '10mH',
  label = '',
  type = 'INDUCTOR',
  footprint = '',
  templateId = '',
  pins: propPins,
  parameters = {},
  isSelected = false,
  renderContext = 'studio',
  onPinClick,
  hoveredPin,
  onHoverPin,
}: Inductor3DProps) {
  const isSmd = isSmdComponent(type, footprint, parameters);
  const variant = useMemo(
    () => resolveInductorVariant(type, footprint, templateId, parameters, isSmd, value, label),
    [type, footprint, templateId, parameters, isSmd, value, label]
  );

  const indCode = useMemo(() => formatInductorCode(value, label, parameters), [value, label, parameters]);

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : 'THT',
      packageType: isSmd ? 'SMD' : 'THT',
      pins: propPins,
      parameters,
      templateId,
    });
    if (dyn && dyn.length > 0) return dyn;
    const span = variant === 'radial_bobbin' ? 2.54 : variant === 'smd_chip' ? 1.05 : variant === 'smd_drum' || variant === 'smd_shielded' ? 2.8 : 5.08;
    return [
      { id: '1', label: '1', x: -span, y: isSmd ? 0.35 : 0, z: 0 },
      { id: '2', label: '2', x: span, y: isSmd ? 0.35 : 0, z: 0 },
    ];
  }, [type, footprint, isSmd, propPins, parameters, templateId, variant]);

  const halfPinSpan = Math.max(1.05, Math.abs(pinList[0]?.x || 2.54));

  const materials = useMemo(() => {
    return {
      bodyCoating: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#047857',
        roughness: 0.35,
        metalness: 0.1,
      }),
      ferriteDark: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#27272A',
        roughness: 0.52,
        metalness: 0.25,
      }),
      ferriteSlate: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#1E293B',
        roughness: 0.48,
        metalness: 0.3,
      }),
      ceramicBrown: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#7C2D12',
        roughness: 0.4,
        metalness: 0.1,
      }),
      shrinkBlack: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#09090B',
        roughness: 0.65,
        metalness: 0.05,
      }),
      copperWire: new THREE.MeshStandardMaterial({
        color: '#D97706',
        metalness: 0.85,
        roughness: 0.25,
      }),
      silverLead: new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        metalness: 0.95,
        roughness: 0.15,
      }),
    };
  }, [isSelected]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const topMarkTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = variant === 'axial' ? '#047857' : variant === 'smd_chip' ? '#7C2D12' : '#1E293B';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = variant === 'axial' ? '#065F46' : '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(variant === 'reactor_3phase' ? '3Φ SINE REACTOR' : indCode, 128, 64, 224);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [variant, indCode]);

  useEffect(() => {
    return () => {
      topMarkTexture?.dispose();
    };
  }, [topMarkTexture]);

  const thtLeadBottom = renderContext === '3d-view' ? -2.2 : -5.6;

  return (
    <group position={position} rotation={rotation}>
      {variant === 'reactor_3phase' && (
        <group>
          {/* Steel Base Mounting Bracket + 4 Anchor Bolts */}
          <mesh position={[0, 1.0, 0]} material={materials.ferriteSlate} castShadow>
            <boxGeometry args={[24.0, 2.0, 13.0]} />
          </mesh>
          {[[-10.2, -5.0], [10.2, -5.0], [-10.2, 5.0], [10.2, 5.0]].map(([bx, bz], bi) => (
            <mesh key={bi} position={[bx, 2.1, bz]} material={materials.silverLead}>
              <cylinderGeometry args={[0.8, 0.8, 0.5, 6]} />
            </mesh>
          ))}
          {/* 3-Limb Laminated Silicon-Steel Reactor Core (Yoke + 3 Phase Limbs + Upper Yoke) */}
          <mesh position={[0, 3.0, 0]} material={materials.ferriteDark} castShadow>
            <boxGeometry args={[21.5, 2.2, 9.6]} />
          </mesh>
          <mesh position={[0, 12.2, 0]} material={materials.ferriteDark} castShadow>
            <boxGeometry args={[21.5, 2.2, 9.6]} />
          </mesh>
          {[-6.8, 0, 6.8].map((lx, li) => (
            <group key={li} position={[lx, 7.6, 0]}>
              <mesh material={materials.ferriteDark} castShadow>
                <boxGeometry args={[3.0, 7.6, 9.4]} />
              </mesh>
              {/* Enameled Copper Reactor Phase Winding Coil */}
              <mesh material={materials.copperWire} castShadow>
                <cylinderGeometry args={[2.8, 2.8, 6.4, 24]} />
              </mesh>
              {[-2.2, -1.1, 0, 1.1, 2.2].map((wy, wi) => (
                <mesh key={wi} position={[0, wy, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.copperWire}>
                  <torusGeometry args={[2.85, 0.24, 8, 20]} />
                </mesh>
              ))}
            </group>
          ))}
          {/* Top Insulated Phenolic Terminal Strip & Spec Plate */}
          <mesh position={[0, 14.0, 0]} material={materials.bodyCoating}>
            <boxGeometry args={[16.5, 1.4, 5.2]} />
          </mesh>
          {topMarkTexture && (
            <mesh position={[0, 12.2, 4.9]} rotation={[0, 0, 0]}>
              <planeGeometry args={[12.0, 2.0]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
        </group>
      )}

      {variant === 'magnetic_core' && (
        <group>
          {(footprint || '').toUpperCase().includes('TOROID') || templateId.includes('toroid') ? (
            <mesh position={[0, 3.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ferriteDark} castShadow>
              <torusGeometry args={[6.0, 2.2, 18, 36]} />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, 1.8, 0]} material={materials.ferriteDark} castShadow>
                <boxGeometry args={[14.0, 3.2, 10.0]} />
              </mesh>
              <mesh position={[0, 5.2, 0]} material={materials.ferriteDark} castShadow>
                <cylinderGeometry args={[2.8, 2.8, 4.0, 20]} />
              </mesh>
              <mesh position={[-5.4, 5.2, 0]} material={materials.ferriteDark} castShadow>
                <boxGeometry args={[2.6, 4.0, 10.0]} />
              </mesh>
              <mesh position={[5.4, 5.2, 0]} material={materials.ferriteDark} castShadow>
                <boxGeometry args={[2.6, 4.0, 10.0]} />
              </mesh>
              <mesh position={[0, 8.6, 0]} material={materials.ferriteDark} castShadow>
                <boxGeometry args={[14.0, 3.0, 10.0]} />
              </mesh>
            </group>
          )}
          {topMarkTexture && (
            <mesh position={[0, 10.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[10.0, 5.0]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
        </group>
      )}

      {variant === 'toroid' && (
        <group>
          {/* Seated Toroid Base & Enameled Copper Wound Ferrite Ring */}
          <mesh position={[0, 6.2, 0]} material={materials.ferriteDark} castShadow>
            <torusGeometry args={[4.4, 1.5, 18, 32]} />
          </mesh>
          {Array.from({ length: 14 }).map((_, i) => {
            const ang = (i / 14) * Math.PI * 2;
            const tx = Math.cos(ang) * 4.4;
            const ty = 6.2 + Math.sin(ang) * 4.4;
            return (
              <mesh key={i} position={[tx, ty, 0]} rotation={[0, 0, ang]} material={materials.copperWire}>
                <torusGeometry args={[1.64, 0.34, 8, 16]} />
              </mesh>
            );
          })}
          {/* Horizontal Tapped Wire Shoulders Connecting Wound Ring to Exact Pin Coordinates */}
          <mesh position={[-halfPinSpan * 0.72, 2.2, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.silverLead}>
            <cylinderGeometry args={[0.34, 0.34, Math.max(1.0, Math.abs(halfPinSpan - 2.6)), 10]} />
          </mesh>
          <mesh position={[halfPinSpan * 0.72, 2.2, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.silverLead}>
            <cylinderGeometry args={[0.34, 0.34, Math.max(1.0, Math.abs(halfPinSpan - 2.6)), 10]} />
          </mesh>
        </group>
      )}

      {variant === 'smd_drum' && (
        <group>
          <mesh position={[0, 0.65, 0]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[Math.max(2.6, halfPinSpan + 0.6), Math.max(2.6, halfPinSpan + 0.6), 1.0, 24]} />
          </mesh>
          <mesh position={[0, 4.0, 0]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[Math.max(2.6, halfPinSpan + 0.6), Math.max(2.6, halfPinSpan + 0.6), 0.9, 24]} />
          </mesh>
          <mesh position={[0, 2.32, 0]} material={materials.copperWire} castShadow>
            <cylinderGeometry args={[Math.max(2.1, halfPinSpan), Math.max(2.1, halfPinSpan), 2.5, 24]} />
          </mesh>
          {topMarkTexture && (
            <mesh position={[0, 4.47, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[4.4, 2.4]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
          <mesh position={[-halfPinSpan, 0.28, 0]} material={materials.silverLead}>
            <boxGeometry args={[1.2, 0.42, 2.6]} />
          </mesh>
          <mesh position={[halfPinSpan, 0.28, 0]} material={materials.silverLead}>
            <boxGeometry args={[1.2, 0.42, 2.6]} />
          </mesh>
        </group>
      )}

      {variant === 'smd_shielded' && (
        <group>
          {/* Chamfered Shielded Ferrite Molded Composite Block Matched Strictly to Pin Span */}
          <mesh position={[0, 2.1, 0]} material={materials.ferriteSlate} castShadow>
            <boxGeometry args={[Math.max(4.4, halfPinSpan * 1.85), 4.0, Math.max(4.4, halfPinSpan * 1.85)]} />
          </mesh>
          {topMarkTexture && (
            <mesh position={[0, 4.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[Math.max(3.8, halfPinSpan * 1.65), Math.max(2.2, halfPinSpan)]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
          <mesh position={[-halfPinSpan, 0.95, 0]} material={materials.silverLead}>
            <boxGeometry args={[0.85, 1.8, 3.0]} />
          </mesh>
          <mesh position={[halfPinSpan, 0.95, 0]} material={materials.silverLead}>
            <boxGeometry args={[0.85, 1.8, 3.0]} />
          </mesh>
        </group>
      )}

      {variant === 'smd_chip' && (
        <group>
          {/* Multilayer Ferrite/Ceramic Chip Strictly Sized to Pin End-Caps */}
          <mesh position={[0, 0.85, 0]} material={materials.ceramicBrown} castShadow>
            <boxGeometry args={[halfPinSpan * 1.65, 1.5, Math.max(1.3, halfPinSpan * 1.1)]} />
          </mesh>
          <mesh position={[-halfPinSpan, 0.85, 0]} material={materials.silverLead}>
            <boxGeometry args={[0.65, 1.54, Math.max(1.34, halfPinSpan * 1.12)]} />
          </mesh>
          <mesh position={[halfPinSpan, 0.85, 0]} material={materials.silverLead}>
            <boxGeometry args={[0.65, 1.54, Math.max(1.34, halfPinSpan * 1.12)]} />
          </mesh>
          {topMarkTexture && (
            <mesh position={[0, 1.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[halfPinSpan * 1.4, Math.max(1.0, halfPinSpan * 0.9)]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
        </group>
      )}

      {variant === 'radial_bobbin' && (
        <group>
          <mesh position={[0, 1.5, 0]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[3.4, 3.4, 0.9, 24]} />
          </mesh>
          <mesh position={[0, 5.2, 0]} material={materials.shrinkBlack} castShadow>
            <cylinderGeometry args={[3.45, 3.45, 6.5, 24]} />
          </mesh>
          <mesh position={[0, 8.6, 0]} material={materials.copperWire}>
            <cylinderGeometry args={[2.5, 2.5, 0.3, 20]} />
          </mesh>
          <mesh position={[0, 8.8, 0]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[3.4, 3.4, 0.8, 24]} />
          </mesh>
          {topMarkTexture && (
            <mesh position={[0, 9.23, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[4.4, 2.6]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
        </group>
      )}

      {variant === 'axial' && (
        <group>
          {/* Molded Ferrite Choke End Collars & Visible Helical Copper Coil Ribs (Unmistakable vs Resistors) */}
          <mesh position={[-3.3, 4.5, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[2.0, 2.0, 0.9, 24]} />
          </mesh>
          <mesh position={[3.3, 4.5, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.ferriteDark} castShadow>
            <cylinderGeometry args={[2.0, 2.0, 0.9, 24]} />
          </mesh>
          <mesh position={[0, 4.5, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.bodyCoating} castShadow>
            <cylinderGeometry args={[1.65, 1.65, 5.8, 24]} />
          </mesh>
          {[-2.1, -1.35, 1.35, 2.1].map((wx, idx) => (
            <mesh key={idx} position={[wx, 4.5, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.copperWire}>
              <torusGeometry args={[1.66, 0.24, 10, 20]} />
            </mesh>
          ))}
          {topMarkTexture && (
            <mesh position={[0, 6.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.4, 1.4]} />
              <meshBasicMaterial map={topMarkTexture} />
            </mesh>
          )}
          {/* Horizontal Wire Stems Directly Entering Both Ferrite End Collars */}
          <mesh position={[-(3.3 + halfPinSpan) / 2, 4.5, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.silverLead}>
            <cylinderGeometry args={[0.36, 0.36, Math.max(0.8, halfPinSpan - 2.9), 12]} />
          </mesh>
          <mesh position={[(3.3 + halfPinSpan) / 2, 4.5, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.silverLead}>
            <cylinderGeometry args={[0.36, 0.36, Math.max(0.8, halfPinSpan - 2.9), 12]} />
          </mesh>
        </group>
      )}

      {/* Interactive Pin Terminals Strictly Aligned with Body Geometry */}
      {pinList.map((p) => (
        <HardwarePinPost
          key={p.id}
          pinId={p.id}
          position={[p.x, isSmd ? 0.35 : 0, p.z]}
          leadTopY={isSmd ? 0.4 : variant === 'axial' ? 4.5 : variant === 'reactor_3phase' ? 14.5 : 3.0}
          leadBottomY={isSmd || variant === 'reactor_3phase' ? 0.0 : thtLeadBottom}
          radius={isSmd ? 0.35 : variant === 'reactor_3phase' ? 0.48 : 0.38}
          metalColor={isSmd ? '#F59E0B' : '#E2E8F0'}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      ))}
    </group>
  );
}
