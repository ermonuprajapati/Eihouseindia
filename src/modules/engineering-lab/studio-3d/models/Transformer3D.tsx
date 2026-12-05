'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import { HardwarePinPost } from './HardwarePinPost';

export interface Transformer3DProps {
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

type TransformerVariant = 'toroid' | 'current_transformer' | 'smps_ferrite' | 'smd_planar' | 'ei_laminated';

function resolveTransformerVariant(
  type?: string,
  footprint?: string,
  templateId?: string,
  parameters?: Record<string, unknown>,
  isSmd?: boolean
): TransformerVariant {
  const fp = (footprint || '').toUpperCase();
  const t = (type || '').toUpperCase();
  const tid = (templateId || '').toLowerCase();
  const bs = String(parameters?.bodyShape || '').toLowerCase();

  if (fp.includes('CLAMP_CT') || tid.includes('_ct_') || tid.includes('current_trans') || fp.includes('CT_')) {
    return 'current_transformer';
  }
  if (fp.includes('TOROID') || t.includes('TOROID') || tid.includes('toroid') || bs === 'toroid') {
    return 'toroid';
  }
  if (isSmd || fp.includes('PLANAR') || fp.includes('SOIC-16') || fp.includes('EFD25') || fp.includes('GDT_SMD')) {
    return 'smd_planar';
  }
  if (
    fp.includes('EE16') ||
    fp.includes('ETD') ||
    fp.includes('PQ') ||
    fp.includes('PULSE') ||
    tid.includes('smps') ||
    tid.includes('flyback') ||
    tid.includes('gate_drive') ||
    tid.includes('pulse')
  ) {
    return 'smps_ferrite';
  }
  return 'ei_laminated';
}

/**
 * Hardware-grade Transformer 3D CAD Model
 * Supports Laminated Silicon-Steel EI Power/Audio Transformers, SMPS MnZn Ferrite EE/ETD/PQ Cores,
 * Potted Toroidal Power Transformers, Epoxy Current Transformers, and SMD Planar/MagJack Transformers.
 * Every pin is rendered cleanly along visible bobbin solder flanges and anchored solidly into the body.
 */
export function Transformer3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  value = '230V:12V',
  label = '',
  type = 'TRANSFORMER',
  footprint = '',
  templateId = '',
  pins,
  parameters = {},
  isSelected = false,
  renderContext = 'studio',
  onPinClick,
  hoveredPin,
  onHoverPin,
}: Transformer3DProps) {
  const isSmd = isSmdComponent(type, footprint, parameters);
  const fpUpper = (footprint || '').toUpperCase();
  const mtUpper = String(parameters?.mountingType || '').toUpperCase();
  const isChassis = mtUpper === 'CHASSIS' || fpUpper.includes('EI48') || fpUpper.includes('CHASSIS') || fpUpper.includes('TOROID_D80');

  const variant = useMemo(
    () => resolveTransformerVariant(type, footprint, templateId, parameters, isSmd),
    [type, footprint, templateId, parameters, isSmd]
  );

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : isChassis ? 'CHASSIS' : 'THT',
      packageType: isSmd ? 'SMD' : isChassis ? 'Chassis' : 'THT',
      pins,
      parameters,
      templateId,
    });
    if (dyn && dyn.length > 0) return dyn;
    return [
      { id: 'p1', label: 'p1', x: -5.08, y: 0, z: -2.54 },
      { id: 'p2', label: 'p2', x: -5.08, y: 0, z: 2.54 },
      { id: 's1', label: 's1', x: 5.08, y: 0, z: -2.54 },
      { id: 's2', label: 's2', x: 5.08, y: 0, z: 2.54 },
    ];
  }, [type, footprint, isSmd, isChassis, pins, parameters, templateId]);

  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const materials = useMemo(() => {
    return {
      phenolicBase: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#1E293B',
        roughness: 0.55,
        metalness: 0.1,
      }),
      siliconSteel: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#64748B',
        metalness: 0.78,
        roughness: 0.32,
      }),
      ferriteCore: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#27272A',
        metalness: 0.25,
        roughness: 0.5,
      }),
      copperPrimary: new THREE.MeshStandardMaterial({
        color: '#D97706',
        metalness: 0.86,
        roughness: 0.24,
      }),
      copperSecondary: new THREE.MeshStandardMaterial({
        color: '#B45309',
        metalness: 0.82,
        roughness: 0.28,
      }),
      kaptonTape: new THREE.MeshStandardMaterial({
        color: '#EAB308',
        roughness: 0.28,
        metalness: 0.15,
      }),
      nylonBobbin: new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.6,
      }),
      toroidJacket: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#1D4ED8',
        roughness: 0.4,
        metalness: 0.15,
      }),
      epoxyNavy: new THREE.MeshStandardMaterial({
        color: isSelected ? '#38BDF8' : '#0369A1',
        roughness: 0.38,
        metalness: 0.12,
      }),
      brassTab: new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.9,
        roughness: 0.2,
      }),
      silverMetal: new THREE.MeshStandardMaterial({
        color: '#CBD5E1',
        metalness: 0.92,
        roughness: 0.2,
      }),
    };
  }, [isSelected]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const labelTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = variant === 'smd_planar' ? '#18181B' : '#EAB308';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = variant === 'smd_planar' ? '#334155' : '#78350F';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = variant === 'smd_planar' ? '#F8FAFC' : '#0F172A';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hdr =
      variant === 'toroid'
        ? 'XFMR // TOROID'
        : variant === 'current_transformer'
        ? 'CT // CURRENT'
        : variant === 'smd_planar'
        ? 'XFMR // SMD'
        : variant === 'smps_ferrite'
        ? 'XFMR // SMPS'
        : 'XFMR // EI-ISO';
    ctx.fillText(hdr, 128, 36, 230);
    ctx.font = 'bold 30px monospace';
    ctx.fillText((mark || value || '230V:12V').slice(0, 14), 128, 86, 230);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [mark, value, variant]);

  useEffect(() => {
    return () => {
      labelTexture?.dispose();
    };
  }, [labelTexture]);

  // Span nylon terminal carrier width conservatively inside pin columns so pins sit cleanly on exposed side shelves
  const minX = Math.min(...pinList.map((p) => p.x), -2.54);
  const maxX = Math.max(...pinList.map((p) => p.x), 2.54);
  const maxAbsZ = Math.max(...pinList.map((p) => Math.abs(p.z)), 2.54);
  const carrierW = Math.max(8.0, maxX - minX - 1.2);
  const carrierD = Math.max(8.0, maxAbsZ * 2 + 2.4);
  const pinBottomY = isSmd ? 0.0 : isChassis ? 0.0 : renderContext === '3d-view' ? -2.2 : -5.6;

  return (
    <group position={position} rotation={rotation}>
      {variant === 'smd_planar' ? (
        <group>
          {/* Low-Profile Molded Ferrite & Epoxy SMD Transformer Housing */}
          <mesh position={[0, 2.2, 0]} material={materials.ferriteCore} castShadow>
            <boxGeometry args={[Math.max(8.0, maxX - minX + 1.0), 3.8, Math.max(5.0, maxAbsZ * 2 - 1.2)]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={materials.kaptonTape}>
            <boxGeometry args={[Math.max(6.4, maxX - minX - 0.6), 2.2, Math.max(5.2, maxAbsZ * 2 - 0.8)]} />
          </mesh>
          {labelTexture && (
            <mesh position={[0, 4.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[Math.max(6.5, maxX - minX - 0.4), Math.max(4.0, maxAbsZ * 1.4)]} />
              <meshBasicMaterial map={labelTexture} />
            </mesh>
          )}
          {/* Exposed SMD Gullwing Shoulder Bridges Connecting Body to Terminal Pads */}
          {pinList.map((p) => (
            <mesh
              key={`smd_bridge_${p.id}`}
              position={[p.x * 0.85, 0.55, p.z * 0.85]}
              material={materials.silverMetal}
            >
              <boxGeometry args={[0.8, 0.35, Math.max(1.0, Math.abs(p.z) * 0.38)]} />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          {/* Lower Insulating Nylon Bobbin Base Seated at y = 0.8..2.0 */}
          <mesh position={[0, 1.4, 0]} material={materials.phenolicBase} castShadow receiveShadow>
            <boxGeometry args={[carrierW, 1.2, carrierD]} />
          </mesh>

          {variant === 'toroid' && (
            <group>
              {/* Potted Toroidal Coil Seated Directly Flush on Bobbin Plate */}
              <mesh position={[0, 4.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.toroidJacket} castShadow>
                <torusGeometry args={[5.4, 2.45, 20, 36]} />
              </mesh>
              {/* Exposed Copper Inner Winding Turns Visible inside Bore */}
              <mesh position={[0, 4.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.copperPrimary}>
                <torusGeometry args={[3.35, 0.55, 12, 28]} />
              </mesh>
              {/* Central Steel Potting Dish + M5 Hex Mounting Bolt */}
              <mesh position={[0, 4.45, 0]} material={materials.silverMetal}>
                <cylinderGeometry args={[2.5, 2.5, 4.9, 24]} />
              </mesh>
              <mesh position={[0, 7.15, 0]} material={materials.siliconSteel}>
                <cylinderGeometry args={[0.9, 0.9, 0.8, 6]} />
              </mesh>
              {labelTexture && (
                <mesh position={[0, 7.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[5.6, 3.0]} />
                  <meshBasicMaterial map={labelTexture} />
                </mesh>
              )}
            </group>
          )}

          {variant === 'current_transformer' && (
            <group>
              <mesh position={[0, 7.2, 0]} material={materials.epoxyNavy} castShadow>
                <cylinderGeometry args={[6.2, 6.2, 5.5, 28, 1, true]} />
              </mesh>
              <mesh position={[0, 7.2, 0]} material={materials.toroidJacket} castShadow>
                <torusGeometry args={[4.6, 1.65, 16, 28]} />
              </mesh>
              <mesh position={[0, 2.8, 0]} material={materials.nylonBobbin}>
                <boxGeometry args={[Math.max(10.0, carrierW), 2.4, 7.6]} />
              </mesh>
              {labelTexture && (
                <mesh position={[0, 7.2, 6.26]}>
                  <planeGeometry args={[7.2, 3.6]} />
                  <meshBasicMaterial map={labelTexture} />
                </mesh>
              )}
            </group>
          )}

          {variant === 'smps_ferrite' && (
            <group>
              {/* Twin MnZn Ferrite E-Core Legs & Yoke */}
              <mesh position={[-5.2, 4.8, 0]} material={materials.ferriteCore} castShadow>
                <boxGeometry args={[2.4, 5.8, 10.6]} />
              </mesh>
              <mesh position={[5.2, 4.8, 0]} material={materials.ferriteCore} castShadow>
                <boxGeometry args={[2.4, 5.8, 10.6]} />
              </mesh>
              <mesh position={[0, 7.4, 0]} material={materials.ferriteCore} castShadow>
                <boxGeometry args={[12.8, 1.4, 10.6]} />
              </mesh>
              <mesh position={[0, 2.3, 0]} material={materials.ferriteCore} castShadow>
                <boxGeometry args={[12.8, 1.2, 10.6]} />
              </mesh>
              {/* Kapton-Insulated Copper Windings */}
              <mesh position={[0, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.copperPrimary}>
                <cylinderGeometry args={[3.3, 3.3, 7.4, 20]} />
              </mesh>
              <mesh position={[0, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.kaptonTape}>
                <cylinderGeometry args={[3.45, 3.45, 2.6, 20]} />
              </mesh>
              {labelTexture && (
                <mesh position={[0, 8.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[11.6, 7.0]} />
                  <meshBasicMaterial map={labelTexture} />
                </mesh>
              )}
            </group>
          )}

          {variant === 'ei_laminated' && (
            <group>
              {/* Laminated Silicon-Steel Outer E-I Frame Cheeks */}
              <mesh position={[-5.6, 7.2, 0]} material={materials.siliconSteel} castShadow>
                <boxGeometry args={[2.4, 10.4, 12.2]} />
              </mesh>
              <mesh position={[5.6, 7.2, 0]} material={materials.siliconSteel} castShadow>
                <boxGeometry args={[2.4, 10.4, 12.2]} />
              </mesh>
              <mesh position={[0, 11.7, 0]} material={materials.siliconSteel} castShadow>
                <boxGeometry args={[13.6, 1.8, 12.2]} />
              </mesh>
              {/* Lamination Stack Seam Grooves */}
              <mesh position={[0, 6.2, 0]} material={materials.nylonBobbin}>
                <boxGeometry args={[13.7, 0.25, 12.3]} />
              </mesh>
              {/* Nylon Bobbin Upper & Lower Flanges */}
              <mesh position={[0, 10.4, 0]} material={materials.nylonBobbin}>
                <boxGeometry args={[8.4, 0.7, 10.0]} />
              </mesh>
              <mesh position={[0, 2.5, 0]} material={materials.nylonBobbin}>
                <boxGeometry args={[8.4, 0.7, 10.0]} />
              </mesh>
              {/* Exposed Primary & Secondary Enameled Copper Windings */}
              <mesh position={[-2.0, 6.45, 0]} material={materials.copperPrimary} castShadow>
                <cylinderGeometry args={[3.25, 3.25, 7.2, 24]} />
              </mesh>
              <mesh position={[2.0, 6.45, 0]} material={materials.copperSecondary} castShadow>
                <cylinderGeometry args={[3.25, 3.25, 7.2, 24]} />
              </mesh>
              <mesh position={[0, 6.45, 0]} material={materials.kaptonTape}>
                <boxGeometry args={[8.6, 2.1, 6.9]} />
              </mesh>
              {labelTexture && (
                <mesh position={[0, 12.63, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[12.2, 8.0]} />
                  <meshBasicMaterial map={labelTexture} />
                </mesh>
              )}
              {isChassis && (
                <>
                  <mesh position={[-9.2, 1.2, 0]} material={materials.siliconSteel}>
                    <boxGeometry args={[3.2, 0.8, 8.0]} />
                  </mesh>
                  <mesh position={[9.2, 1.2, 0]} material={materials.siliconSteel}>
                    <boxGeometry args={[3.2, 0.8, 8.0]} />
                  </mesh>
                </>
              )}
            </group>
          )}

          {/* Horizontal Brass Bobbin Stand-off Bars Physically Anchoring Outer Pins into the Transformer Base */}
          {pinList.map((p) => (
            <mesh
              key={`anchor_${p.id}`}
              position={[p.x * 0.72, 1.4, p.z * 0.72]}
              material={materials.brassTab}
            >
              <boxGeometry args={[Math.max(1.2, Math.abs(p.x) * 0.65), 0.55, 0.85]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Solid Metallic Interactive Terminal Leads Matched 1:1 with Taxonomy Pins */}
      {pinList.map((p) => (
        <HardwarePinPost
          key={p.id}
          pinId={p.id}
          position={[p.x, p.y, p.z]}
          leadTopY={isSmd ? 0.55 : 2.2}
          leadBottomY={pinBottomY}
          radius={isSmd ? 0.42 : 0.4}
          square={!isSmd}
          metalColor={isSmd ? '#E2E8F0' : '#FBBF24'}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      ))}
    </group>
  );
}
