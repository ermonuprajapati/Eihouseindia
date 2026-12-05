'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import { HardwarePinPost } from './HardwarePinPost';

export interface ConnectorHardware3DProps {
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

type ConnVariant = 'pin_header' | 'socket_header' | 'shrouded_box' | 'usb' | 'rj45' | 'barrel_dc' | 'coax_sma' | 'sip_network' | 'terminal_block';

function detectConnVariant(type: string, fp: string): ConnVariant {
  const s = `${type} ${fp}`.toUpperCase();
  if (s.includes('R_ARRAY') || s.includes('SIP')) return 'sip_network';
  if (s.includes('USB')) return 'usb';
  if (s.includes('RJ45') || s.includes('ETHERNET') || s.includes('MODULAR_JACK')) return 'rj45';
  if (s.includes('BARREL') || s.includes('DC_JACK') || s.includes('POWER_JACK') || s.includes('AUDIO_35') || s.includes('PHONE_JACK')) return 'barrel_dc';
  if (s.includes('SMA') || s.includes('BNC') || s.includes('COAX') || s.includes('UFL') || s.includes('RF_')) return 'coax_sma';
  if (s.includes('SOCKET') || s.includes('FEMALE')) return 'socket_header';
  if (s.includes('SHROUD') || s.includes('BOX') || s.includes('JST') || s.includes('IDC') || s.includes('LATCH')) return 'shrouded_box';
  if (s.includes('HEADER') || s.includes('PINHEADER') || s.includes('MEZZANINE') || s.includes('PCIE') || s.includes('FPC')) return 'pin_header';
  return 'terminal_block';
}

export function ConnectorHardware3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  type = 'TERMINAL_BLOCK',
  footprint = '',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: ConnectorHardware3DProps) {
  const isSmd = isSmdComponent(type, footprint, parameters);
  const variant = useMemo(() => detectConnVariant(type, footprint), [type, footprint]);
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
    const n = Number(parameters?.pinsCount || 2);
    const startX = -((n - 1) * 2.54) / 2;
    return Array.from({ length: n }, (_, i) => ({
      id: String(i + 1),
      label: String(i + 1),
      x: startX + i * 2.54,
      y: 0,
      z: 0,
    }));
  }, [type, footprint, isSmd, pins, parameters]);

  const labelTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark.slice(0, 14), 128, 32, 230);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [mark]);

  const mats = useMemo(() => {
    return {
      blackPlastic: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#18181B', roughness: 0.55 }),
      greenTerm: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#059669', roughness: 0.45 }),
      whiteJst: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#F1F5F9', roughness: 0.4 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.92, roughness: 0.18 }),
      brass: new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.9, roughness: 0.2 }),
      blueTongue: new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.4 }),
    };
  }, [isSelected]);

  useEffect(() => {
    return () => {
      labelTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [labelTex, mats]);

  const minX = Math.min(...pinList.map((p) => p.x), -2.54);
  const maxX = Math.max(...pinList.map((p) => p.x), 2.54);
  const spanX = Math.max(6.0, maxX - minX + 3.2);
  const hasDualZ = pinList.some((p) => Math.abs(p.z) > 0.5);
  const spanZ = hasDualZ ? 5.6 : 2.8;

  return (
    <group position={position} rotation={rotation}>
      {variant === 'usb' ? (
        <group>
          <mesh position={[0, 2.2, 0]} material={mats.chrome}>
            <boxGeometry args={[12.5, 4.2, 9.5]} />
          </mesh>
          <mesh position={[0, 2.2, 4.6]} material={mats.blueTongue}>
            <boxGeometry args={[10.5, 1.8, 0.8]} />
          </mesh>
          {labelTex && (
            <mesh position={[0, 4.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[10.0, 4.0]} />
              <meshBasicMaterial map={labelTex} transparent />
            </mesh>
          )}
        </group>
      ) : variant === 'rj45' ? (
        <group>
          <mesh position={[0, 6.2, 0]} material={mats.chrome}>
            <boxGeometry args={[16.0, 12.2, 16.0]} />
          </mesh>
          <mesh position={[0, 5.8, 7.9]} material={mats.blackPlastic}>
            <boxGeometry args={[12.0, 8.8, 0.6]} />
          </mesh>
          <mesh position={[-5.5, 10.6, 8.05]}>
            <boxGeometry args={[2.0, 1.4, 0.4]} />
            <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[5.5, 10.6, 8.05]}>
            <boxGeometry args={[2.0, 1.4, 0.4]} />
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ) : variant === 'barrel_dc' ? (
        <group>
          <mesh position={[0, 5.2, 0]} material={mats.blackPlastic}>
            <boxGeometry args={[9.0, 10.4, 14.2]} />
          </mesh>
          <mesh position={[0, 5.4, 7.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
            <cylinderGeometry args={[3.4, 3.4, 0.6, 20]} />
          </mesh>
          <mesh position={[0, 5.4, 6.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[1.05, 1.05, 4.0, 14]} />
          </mesh>
        </group>
      ) : variant === 'coax_sma' ? (
        <group>
          <mesh position={[0, 3.2, 0]} material={mats.brass}>
            <boxGeometry args={[7.2, 6.4, 7.2]} />
          </mesh>
          <mesh position={[0, 9.2, 0]} material={mats.brass}>
            <cylinderGeometry args={[3.2, 3.2, 6.0, 18]} />
          </mesh>
          <mesh position={[0, 12.4, 0]} material={mats.whiteJst}>
            <cylinderGeometry args={[2.2, 2.2, 0.5, 16]} />
          </mesh>
          <mesh position={[0, 12.6, 0]} material={mats.brass}>
            <cylinderGeometry args={[0.7, 0.7, 1.2, 12]} />
          </mesh>
        </group>
      ) : variant === 'pin_header' ? (
        <group>
          {/* Black Molded Header Insulator Block */}
          <mesh position={[0, 1.3, 0]} material={mats.blackPlastic}>
            <boxGeometry args={[spanX, 2.4, spanZ]} />
          </mesh>
          {/* Top Protruding Gold Square Header Posts Seated Solidly in Plastic */}
          {pinList.map((p) => (
            <mesh key={`post_${p.id}`} position={[p.x, 4.8, p.z]} material={mats.brass}>
              <boxGeometry args={[0.64, 5.6, 0.64]} />
            </mesh>
          ))}
        </group>
      ) : variant === 'socket_header' || variant === 'shrouded_box' ? (
        <group>
          <mesh
            position={[0, 4.2, 0]}
            material={variant === 'shrouded_box' && footprint.includes('JST') ? mats.whiteJst : mats.blackPlastic}
          >
            <boxGeometry args={[spanX + 1.2, 8.2, spanZ + 1.6]} />
          </mesh>
          <mesh position={[0, 8.35, 0]} material={mats.blackPlastic}>
            <boxGeometry args={[spanX - 1.2, 0.4, spanZ - 0.6]} />
          </mesh>
        </group>
      ) : variant === 'sip_network' ? (
        <group>
          {/* Molded Black Epoxy Single-In-Line Resistor Network Body */}
          <mesh position={[0, 4.4, 0]} material={mats.blackPlastic} castShadow>
            <boxGeometry args={[spanX, 6.2, 2.2]} />
          </mesh>
          {/* Pin 1 Polarity/Common Stripe */}
          <mesh position={[-spanX / 2 + 1.0, 4.4, 1.12]} material={mats.whiteJst}>
            <boxGeometry args={[0.7, 5.4, 0.08]} />
          </mesh>
          {labelTex && (
            <mesh position={[0, 4.4, 1.14]}>
              <planeGeometry args={[spanX * 0.72, 2.8]} />
              <meshBasicMaterial map={labelTex} transparent />
            </mesh>
          )}
        </group>
      ) : (
        <group>
          {/* Screw Terminal Block with Brass Wire Cage Screws & Top Label */}
          <mesh position={[0, 5.2, 0]} material={mats.greenTerm}>
            <boxGeometry args={[spanX + 1.8, 10.2, 7.6]} />
          </mesh>
          {pinList.map((p) => (
            <group key={`screw_${p.id}`} position={[p.x, 10.35, 0]}>
              <mesh material={mats.chrome}>
                <cylinderGeometry args={[1.2, 1.2, 0.6, 16]} />
              </mesh>
              <mesh position={[0, 0.35, 0]} material={mats.blackPlastic}>
                <boxGeometry args={[2.0, 0.25, 0.35]} />
              </mesh>
            </group>
          ))}
          {labelTex && (
            <mesh position={[0, 5.2, 3.85]}>
              <planeGeometry args={[spanX * 0.85, 2.8]} />
              <meshBasicMaterial map={labelTex} transparent />
            </mesh>
          )}
        </group>
      )}

      {/* Metallic Terminals Firmly Attached Into Connector Body */}
      {pinList.map((p) => (
        <HardwarePinPost
          key={p.id}
          pinId={p.id}
          position={[p.x, p.y, p.z]}
          leadTopY={isSmd ? 0.6 : 2.8}
          leadBottomY={isSmd ? 0.0 : -5.5}
          radius={0.34}
          square
          metalColor={variant === 'pin_header' ? '#F59E0B' : '#CBD5E1'}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      ))}
    </group>
  );
}
