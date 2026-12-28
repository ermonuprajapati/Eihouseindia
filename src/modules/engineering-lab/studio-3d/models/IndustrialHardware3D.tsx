'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import { HardwarePinPost } from './HardwarePinPost';

export interface IndustrialHardware3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  domain: 'protection' | 'switchgear' | 'motor' | 'meter' | 'crystal' | 'power_resistor';
  type?: string;
  footprint?: string;
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  pins?: Array<{ id: string; name?: string; label?: string }>;
  isSelected?: boolean;
  isSimulating?: boolean;
  simState?: {
    voltage?: number;
    current?: number;
    on?: boolean;
    rpm?: number;
    phase?: number;
    motorAngleDeg?: number;
    motorDirection?: 1 | -1 | 0;
  };
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
}

export function IndustrialHardware3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  domain,
  type = '',
  footprint = '',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  isSimulating = false,
  simState,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: IndustrialHardware3DProps) {
  const motorShaftRef = useRef<THREE.Group>(null);
  const stepperShaftRef = useRef<THREE.Group>(null);
  const fanRotorRef = useRef<THREE.Group>(null);
  const s = `${type} ${footprint} ${label} ${value}`.toUpperCase();
  const isSmd = isSmdComponent(type, footprint, parameters);
  const mtUpper = String(parameters?.mountingType || '').toUpperCase();
  const ptUpper = String(parameters?.packageType || '').toUpperCase();
  const isChassis = mtUpper === 'CHASSIS' || mtUpper === 'PANEL_DIN' || ptUpper === 'CHASSIS' || s.includes('CHASSIS') || s.includes('HS25') || s.includes('DIN-MCB');
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : isChassis ? 'CHASSIS' : undefined,
      packageType: isSmd ? 'SMD' : undefined,
      pins,
      parameters,
    });
    if (dyn && dyn.length > 0) return dyn;
    if (domain === 'motor') {
      return [
        { id: '1', label: 'U', x: -2.54, y: 17.5, z: 0 },
        { id: '2', label: 'V', x: 2.54, y: 17.5, z: 0 },
      ];
    }
    if (domain === 'meter') {
      return [
        { id: '1', label: '+', x: -4.0, y: 2.5, z: 6.8 },
        { id: '2', label: '-', x: 4.0, y: 2.5, z: 6.8 },
      ];
    }
    if (domain === 'switchgear') {
      const isLow = s.includes('SOLENOID') || s.includes('ELECTROMAGNET') || s.includes('HAPTIC');
      if (isLow) {
        return [
          { id: '1', label: '+', x: -2.54, y: 0, z: 0 },
          { id: '2', label: '-', x: 2.54, y: 0, z: 0 },
        ];
      }
      return [
        { id: '1', label: 'L1', x: -5.08, y: 27.5, z: -4.0 },
        { id: '2', label: 'T1', x: 5.08, y: 27.5, z: -4.0 },
        { id: 'A1', label: 'A1', x: -5.08, y: 27.5, z: 4.0 },
        { id: 'A2', label: 'A2', x: 5.08, y: 27.5, z: 4.0 },
      ];
    }
    return [
      { id: '1', label: '1', x: -5.08, y: 0, z: 0 },
      { id: '2', label: '2', x: 5.08, y: 0, z: 0 },
    ];
  }, [type, footprint, isSmd, isChassis, pins, parameters, domain, s]);

  const halfPinX = Math.max(2.54, Math.max(...pinList.map((p) => Math.abs(p.x))));
  const leadBottom = isSmd || isChassis ? 0.0 : -5.6;

  const plateTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (domain === 'meter') {
      const isScope = s.includes('OSCILLOSCOPE') || s.includes('DSO') || s.includes('MSO');
      const isAnalog = s.includes('ANALOG') || s.includes('PANEL');
      if (isScope) {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        for (let gx = 0; gx < 512; gx += 64) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 256); ctx.stroke(); }
        for (let gy = 0; gy < 256; gy += 64) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(512, gy); ctx.stroke(); }
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 8) {
          const y = 128 + Math.sin(x * 0.04) * 68;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (isAnalog) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(256, 240, 175, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(256, 236);
        ctx.lineTo(310, 74);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(mark.slice(0, 10), 256, 198, 280);
      } else {
        ctx.fillStyle = '#84CC16';
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 72px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('00.00V', 478, 124);
        ctx.font = 'bold 28px monospace';
        ctx.fillText(mark.slice(0, 14), 478, 214, 420);
      }
    } else if (domain === 'switchgear' && (s.includes('SOFT_STARTER') || s.includes('SOFTSTARTER') || s.includes('ATS01') || s.includes('THYRISTOR'))) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, 0, 512, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('3Φ THYRISTOR SOFT STARTER', 256, 27);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 40px monospace';
      ctx.fillText('ATS01 / RAMP 415V', 256, 128);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('1/L1 3/L2 5/L3 -> T1 T2 T3', 256, 208);
    } else if (domain === 'switchgear' && (s.includes('CHANGEOVER') || s.includes('ATS') || s.includes('STS') || s.includes('ISOLATOR') || s.includes('OT40'))) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 240);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 46px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('I   0   II', 256, 86);
      ctx.font = 'bold 28px monospace';
      ctx.fillText('3Φ MANUAL CHANGEOVER', 256, 196);
    } else {
      const isLightBg = domain === 'protection' || (domain === 'power_resistor' && (s.includes('CEMENT') || String(parameters?.bodyShape || '') === 'cement_block'));
      ctx.fillStyle = isLightBg ? '#F8FAFC' : domain === 'power_resistor' ? '#B45309' : '#1E293B';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = isLightBg ? '#CBD5E1' : '#475569';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 244);
      ctx.fillStyle = isLightBg ? '#0F172A' : '#F8FAFC';
      ctx.font = 'bold 52px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((mark || 'PART').slice(0, 14), 256, 128, 430);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [domain, s, mark, parameters]);

  const mats = useMemo(() => {
    return {
      steel: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.22 }),
      castIron: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#334155', metalness: 0.55, roughness: 0.45 }),
      copper: new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.88, roughness: 0.22 }),
      brass: new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.9, roughness: 0.2 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.42, roughness: 0.1 }),
      movBlue: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#2563EB', roughness: 0.45 }),
      bladeAmber: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#F59E0B', transparent: true, opacity: 0.85, roughness: 0.3 }),
      dinWhite: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#F1F5F9', roughness: 0.45 }),
      dmmYellow: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#FACC15', roughness: 0.45 }),
      dark: new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.55 }),
      redHandle: new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4 }),
      goldChassis: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#D97706', metalness: 0.72, roughness: 0.28 }),
      ceramicWhite: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#F8FAFC', roughness: 0.65 }),
      ledGreen: new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 1.5 }),
      ledStandby: new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.4 }),
      propellerBlue: new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.28, metalness: 0.12 }),
      industrialBlue: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#1E3A8A', metalness: 0.48, roughness: 0.36 }),
      finAlloy: new THREE.MeshStandardMaterial({ color: isSelected ? '#60A5FA' : '#1E293B', metalness: 0.58, roughness: 0.34 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#B45309', metalness: 0.85, roughness: 0.28 }),
      jstWhite: new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.4 }),
      plate: new THREE.MeshStandardMaterial({
        ...(plateTex ? { map: plateTex } : {}),
        color: '#FFFFFF',
        roughness: 0.35,
      }),
    };
  }, [isSelected, plateTex]);

  const isMotorRunning = Boolean(
    domain === 'motor' &&
      isSimulating &&
      (simState?.on ??
        (Math.abs(Number(simState?.current ?? 0)) > 0.005 ||
          Math.abs(Number(simState?.voltage ?? 0)) > 0.6 ||
          Number(simState?.rpm ?? 0) > 1))
  );
  const motorDirection =
    simState?.motorDirection !== undefined
      ? simState.motorDirection
      : Number(simState?.voltage ?? 1) < 0
      ? -1
      : 1;

  useFrame((_, delta) => {
    if (stepperShaftRef.current && simState?.motorAngleDeg !== undefined) {
      stepperShaftRef.current.rotation.y = (simState.motorAngleDeg * Math.PI) / 180;
    }
    if (!isMotorRunning) return;
    const rawRpm = Number(simState?.rpm || parameters?.rpm || parameters?.ratedRpm || 0);
    const radPerSec = rawRpm > 0 ? Math.min(28, Math.max(4, (rawRpm / 120) * Math.PI)) : 14;
    const dir = motorDirection === 0 ? 1 : motorDirection;
    const step = delta * radPerSec * dir;
    if (fanRotorRef.current) fanRotorRef.current.rotation.z -= step;
    if (stepperShaftRef.current && simState?.motorAngleDeg === undefined) {
      stepperShaftRef.current.rotation.y += step * 0.55;
    }
    if (motorShaftRef.current) {
      if (simState?.motorAngleDeg !== undefined && rawRpm > 0) {
        motorShaftRef.current.rotation.x += step;
      } else {
        motorShaftRef.current.rotation.x += step;
      }
    }
  });

  useEffect(() => {
    return () => {
      plateTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [plateTex, mats]);

  // 1. CRYSTAL RESONATOR (HC-49U Metal Can + Insulating Phenolic Base + Frequency Marking + Attached Leads)
  if (domain === 'crystal') {
    return (
      <group position={position} rotation={rotation}>
        <mesh position={[0, 0.7, 0]} material={mats.dark}>
          <boxGeometry args={[10.4, 0.7, 4.4]} />
        </mesh>
        <mesh position={[0, 3.0, 0]} material={mats.steel} castShadow>
          <boxGeometry args={[10.0, 4.0, 4.0]} />
        </mesh>
        <mesh position={[-5.0, 3.0, 0]} material={mats.steel}>
          <cylinderGeometry args={[2.0, 2.0, 4.0, 16]} />
        </mesh>
        <mesh position={[5.0, 3.0, 0]} material={mats.steel}>
          <cylinderGeometry args={[2.0, 2.0, 4.0, 16]} />
        </mesh>
        <mesh position={[0, 5.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
          <planeGeometry args={[8.4, 2.8]} />
        </mesh>
        {pinList.map((p) => (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, 0, p.z]}
            leadTopY={2.0}
            leadBottomY={leadBottom}
            radius={0.34}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        ))}
      </group>
    );
  }

  // 2. POWER RESISTOR (Wire-wound Cement Block or Gold Aluminum Finned Chassis Mount w/ Side Lugs & Marking)
  if (domain === 'power_resistor') {
    const isCement = s.includes('CEMENT') || String(parameters?.bodyShape || '') === 'cement_block';
    return (
      <group position={position} rotation={rotation}>
        {isCement ? (
          <group>
            <mesh position={[0, 5.4, 0]} material={mats.ceramicWhite} castShadow>
              <boxGeometry args={[16.0, 8.2, 8.0]} />
            </mesh>
            <mesh position={[0, 9.52, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
              <planeGeometry args={[13.6, 5.8]} />
            </mesh>
            {/* Horizontal tinned stems entering both cement ends down into vertical pins */}
            <mesh position={[-(4.0 + halfPinX / 2), 5.0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
              <cylinderGeometry args={[0.38, 0.38, Math.max(1.2, Math.abs(halfPinX - 8.0) + 1.0), 10]} />
            </mesh>
            <mesh position={[4.0 + halfPinX / 2, 5.0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
              <cylinderGeometry args={[0.38, 0.38, Math.max(1.2, Math.abs(halfPinX - 8.0) + 1.0), 10]} />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position={[0, 5.0, 0]} material={mats.goldChassis} castShadow>
              <boxGeometry args={[18.0, 9.5, 11.5]} />
            </mesh>
            {[-4, -2, 0, 2, 4].map((fz, i) => (
              <mesh key={i} position={[0, 10.2, fz * 1.1]} material={mats.goldChassis}>
                <boxGeometry args={[17.8, 1.2, 0.6]} />
              </mesh>
            ))}
            <mesh position={[0, 5.0, 5.8]} material={mats.plate}>
              <planeGeometry args={[13.5, 5.2]} />
            </mesh>
            {/* Gold Chassis End Lugs Extending Horizontally to Terminal Pins */}
            <mesh position={[-halfPinX, 5.0, 0]} material={mats.brass}>
              <boxGeometry args={[Math.max(2.0, halfPinX * 0.4), 1.0, 3.2]} />
            </mesh>
            <mesh position={[halfPinX, 5.0, 0]} material={mats.brass}>
              <boxGeometry args={[Math.max(2.0, halfPinX * 0.4), 1.0, 3.2]} />
            </mesh>
          </group>
        )}
        {pinList.map((p) => (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, 0, p.z]}
            leadTopY={5.2}
            leadBottomY={leadBottom}
            radius={0.38}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        ))}
      </group>
    );
  }

  // 3. PROTECTION DEVICES
  if (domain === 'protection') {
    const isBreaker = s.includes('MCB') || s.includes('MCCB') || s.includes('RCCB') || s.includes('RCBO') || s.includes('SPD') || s.includes('BREAKER') || s.includes('PANEL_DIN');
    const isBlade = s.includes('BLADE') || s.includes('AUTOMOTIVE_ATO');
    const isDisc = s.includes('MOV') || s.includes('PPTC') || s.includes('MLV') || s.includes('THERMISTOR') || s.includes('RV_DISC') || s.includes('DISC');

    if (isBreaker) {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 12.0, 0]} material={mats.dinWhite} castShadow>
            <boxGeometry args={[18.0, 24.0, 20.0]} />
          </mesh>
          <mesh position={[0, 14.0, 10.6]} material={mats.redHandle}>
            <boxGeometry args={[7.0, 8.5, 3.2]} />
          </mesh>
          <mesh position={[0, 20.8, 10.05]} material={mats.plate}>
            <planeGeometry args={[14.0, 5.6]} />
          </mesh>
          {pinList.map((p) => (
            <group key={p.id}>
              <mesh position={[p.x, 2.2, p.z]} material={mats.brass}>
                <boxGeometry args={[3.4, 3.6, 4.2]} />
              </mesh>
              <HardwarePinPost
                pinId={p.id}
                position={[p.x, p.y, p.z]}
                leadTopY={2.0}
                leadBottomY={-0.6}
                radius={0.55}
                metalColor="#F59E0B"
                hoveredPin={hoveredPin}
                onHoverPin={onHoverPin}
                onPinClick={onPinClick}
              />
            </group>
          ))}
        </group>
      );
    }

    if (isDisc) {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 6.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.movBlue} castShadow>
            <cylinderGeometry args={[Math.max(4.4, halfPinX + 1.4), Math.max(4.4, halfPinX + 1.4), 2.4, 24]} />
          </mesh>
          <mesh position={[0, 6.2, 1.24]} material={mats.plate}>
            <planeGeometry args={[6.4, 4.0]} />
          </mesh>
          {pinList.map((p) => (
            <HardwarePinPost
              key={p.id}
              pinId={p.id}
              position={[p.x, 0, p.z]}
              leadTopY={4.0}
              leadBottomY={leadBottom}
              radius={0.34}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          ))}
        </group>
      );
    }

    if (isBlade) {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 7.5, 0]} material={mats.bladeAmber} castShadow>
            <boxGeometry args={[14.0, 10.5, 4.5]} />
          </mesh>
          <mesh position={[0, 12.8, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
            <planeGeometry args={[11.0, 3.8]} />
          </mesh>
          {pinList.map((p) => (
            <HardwarePinPost
              key={p.id}
              pinId={p.id}
              position={[p.x, 0, p.z]}
              leadTopY={5.5}
              leadBottomY={isChassis ? 0 : -3.5}
              radius={0.55}
              square
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          ))}
        </group>
      );
    }

    // Standard Glass 5x20mm Cartridge Fuse with Internal Copper Filament + Rating Label + Solid End-Cap Leads
    return (
      <group position={position} rotation={rotation}>
        <mesh position={[0, 4.2, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.glass}>
          <cylinderGeometry args={[2.3, 2.3, 9.6, 20]} />
        </mesh>
        <mesh position={[0, 4.2, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.copper}>
          <cylinderGeometry args={[0.16, 0.16, 10.2, 8]} />
        </mesh>
        <mesh position={[-4.9, 4.2, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
          <cylinderGeometry args={[2.45, 2.45, 3.0, 20]} />
        </mesh>
        <mesh position={[4.9, 4.2, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
          <cylinderGeometry args={[2.45, 2.45, 3.0, 20]} />
        </mesh>
        <mesh position={[0, 6.55, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
          <planeGeometry args={[6.0, 2.2]} />
        </mesh>
        {pinList.map((p) => (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, 0, p.z]}
            leadTopY={4.2}
            leadBottomY={leadBottom}
            radius={0.35}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        ))}
      </group>
    );
  }

  // 4. SWITCHGEAR, SOLENOIDS & HAPTIC ACTUATORS
  if (domain === 'switchgear') {
    const isHaptic = s.includes('HAPTIC') || s.includes('COIN_10MM');
    const isSolenoid = s.includes('SOLENOID') || s.includes('ELECTROMAGNET');

    if (isHaptic) {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 1.5, 0]} material={mats.steel}>
            <cylinderGeometry args={[5.0, 5.0, 2.8, 24]} />
          </mesh>
          <mesh position={[0, 2.95, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
            <planeGeometry args={[6.5, 3.2]} />
          </mesh>
          {pinList.map((p) => (
            <HardwarePinPost
              key={p.id}
              pinId={p.id}
              position={[p.x, 0, p.z]}
              leadTopY={1.5}
              leadBottomY={leadBottom}
              radius={0.3}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          ))}
        </group>
      );
    }

    if (isSolenoid) {
      return (
        <group position={position} rotation={rotation}>
          <mesh position={[0, 6.8, 0]} material={mats.steel} castShadow>
            <boxGeometry args={[18.0, 12.6, 13.5]} />
          </mesh>
          <mesh position={[0, 6.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.copper}>
            <cylinderGeometry args={[5.0, 5.0, 13.0, 20]} />
          </mesh>
          <mesh position={[12.5, 6.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
            <cylinderGeometry args={[2.1, 2.1, 10.0, 16]} />
          </mesh>
          <mesh position={[0, 13.15, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plate}>
            <planeGeometry args={[13.0, 6.5]} />
          </mesh>
          {/* Molded Terminal Collar Under Frame Anchoring Both Coil Pins */}
          <mesh position={[0, 0.8, 0]} material={mats.dark}>
            <boxGeometry args={[Math.max(8.0, halfPinX * 2 + 2.5), 1.4, 4.0]} />
          </mesh>
          {pinList.map((p) => (
            <HardwarePinPost
              key={p.id}
              pinId={p.id}
              position={[p.x, 0, p.z]}
              leadTopY={2.4}
              leadBottomY={leadBottom}
              radius={0.36}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          ))}
        </group>
      );
    }

    const isSoftStarter = s.includes('SOFT_STARTER') || s.includes('SOFTSTARTER') || s.includes('ATS01') || (s.includes('THYRISTOR') && s.includes('STARTER'));
    const isChangeover = s.includes('CHANGEOVER') || s.includes('ATS') || s.includes('STS') || s.includes('ISOLATOR') || s.includes('OT40');

    if (isSoftStarter) {
      return (
        <group position={position} rotation={rotation}>
          {/* Extruded Rear Aluminum Thyristor Heatsink (8 Vertical Fins) */}
          <mesh position={[0, 13.0, -7.8]} material={mats.steel} castShadow>
            <boxGeometry args={[24.0, 24.5, 2.2]} />
          </mesh>
          {[-9.0, -6.4, -3.8, -1.2, 1.4, 4.0, 6.6, 9.2].map((fx, fi) => (
            <mesh key={fi} position={[fx, 13.0, -9.8]} material={mats.steel}>
              <boxGeometry args={[1.0, 23.5, 2.6]} />
            </mesh>
          ))}
          {/* Main Slate Industrial Soft-Starter Chassis */}
          <mesh position={[0, 13.0, 0]} material={mats.castIron} castShadow>
            <boxGeometry args={[25.0, 24.8, 13.5]} />
          </mesh>
          {/* Cyan Front Escutcheon Rim & Fascia Plate */}
          <mesh position={[0, 15.2, 6.82]} material={mats.plate}>
            <planeGeometry args={[21.5, 11.2]} />
          </mesh>
          {/* 3 Status Indicator LEDs: PWR (Green), RAMP (Amber), FAULT (Red) */}
          <mesh position={[-6.5, 21.8, 6.9]} material={mats.ledGreen}>
            <sphereGeometry args={[0.85, 12, 12]} />
          </mesh>
          <mesh position={[0, 21.8, 6.9]} material={mats.ledStandby}>
            <sphereGeometry args={[0.85, 12, 12]} />
          </mesh>
          <mesh position={[6.5, 21.8, 6.9]} material={mats.redHandle}>
            <sphereGeometry args={[0.85, 12, 12]} />
          </mesh>
          {/* Dual Ramp Time & Start Torque Rotary Trimmer Dials */}
          <mesh position={[-5.5, 6.5, 7.1]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[1.8, 1.8, 1.4, 18]} />
          </mesh>
          <mesh position={[5.5, 6.5, 7.1]} rotation={[Math.PI / 2, 0, 0]} material={mats.brass}>
            <cylinderGeometry args={[1.8, 1.8, 1.4, 18]} />
          </mesh>
          {/* Top 1/L1, 3/L2, 5/L3 & Bottom 2/T1, 4/T2, 6/T3 Terminal Shrouds */}
          <mesh position={[0, 24.5, -8.5]} material={mats.dark}>
            <boxGeometry args={[18.5, 2.8, 4.8]} />
          </mesh>
          <mesh position={[0, 24.5, 8.5]} material={mats.dark}>
            <boxGeometry args={[18.5, 2.8, 4.8]} />
          </mesh>
          {pinList.map((p) => (
            <group key={p.id}>
              <mesh position={[p.x, p.y - 0.5, p.z]} material={mats.brass}>
                <boxGeometry args={[2.4, 1.6, 2.4]} />
              </mesh>
              <HardwarePinPost
                pinId={p.id}
                position={[p.x, p.y, p.z]}
                leadTopY={1.4}
                leadBottomY={-1.6}
                radius={0.46}
                metalColor="#F59E0B"
                hoveredPin={hoveredPin}
                onHoverPin={onHoverPin}
                onPinClick={onPinClick}
              />
            </group>
          ))}
        </group>
      );
    }

    if (isChangeover) {
      return (
        <group position={position} rotation={rotation}>
          {/* Molded 3-Pole Cam Stack Housing Base */}
          <mesh position={[0, 12.0, 0]} material={mats.dinWhite} castShadow>
            <boxGeometry args={[23.0, 22.0, 14.5]} />
          </mesh>
          {/* Inter-phase Dielectric Barriers */}
          {[-4.2, 4.2].map((bx, bi) => (
            <mesh key={bi} position={[bx, 12.0, 0]} material={mats.dark}>
              <boxGeometry args={[0.7, 22.4, 14.9]} />
            </mesh>
          ))}
          {/* Safety Yellow Front Escutcheon Plate ("I - 0 - II") */}
          <mesh position={[0, 12.0, 7.3]} material={mats.dmmYellow}>
            <boxGeometry args={[18.0, 18.0, 1.2]} />
          </mesh>
          <mesh position={[0, 12.0, 7.95]} material={mats.plate}>
            <planeGeometry args={[15.5, 9.5]} />
          </mesh>
          {/* Red Ergonomic Rotary Cam Selector Handle + Hub */}
          <group position={[0, 12.0, 8.8]} rotation={[0, 0, String(parameters?.source ?? '1') === '2' ? 0.65 : String(parameters?.source ?? '1') === '0' ? 0 : -0.65]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.dark}>
              <cylinderGeometry args={[3.2, 3.4, 1.8, 20]} />
            </mesh>
            <mesh position={[0, 0, 1.6]} material={mats.redHandle}>
              <boxGeometry args={[2.8, 12.5, 2.6]} />
            </mesh>
          </group>
          {/* Top Source Terminals (S1-L1/L2/L3) & Bottom Load Terminals (LOAD-L1/L2/L3) */}
          <mesh position={[0, 24.0, -8.5]} material={mats.dark}>
            <boxGeometry args={[18.5, 2.8, 4.6]} />
          </mesh>
          <mesh position={[0, 24.0, 8.5]} material={mats.dark}>
            <boxGeometry args={[18.5, 2.8, 4.6]} />
          </mesh>
          {pinList.map((p) => (
            <group key={p.id}>
              <mesh position={[p.x, p.y - 0.5, p.z]} material={mats.brass}>
                <boxGeometry args={[2.4, 1.5, 2.4]} />
              </mesh>
              <HardwarePinPost
                pinId={p.id}
                position={[p.x, p.y, p.z]}
                leadTopY={1.4}
                leadBottomY={-1.6}
                radius={0.46}
                metalColor="#F59E0B"
                hoveredPin={hoveredPin}
                onHoverPin={onHoverPin}
                onPinClick={onPinClick}
              />
            </group>
          ))}
        </group>
      );
    }

    const isPcbContactor = !isChassis && footprint.toUpperCase().includes('PCB');
    return (
      <group position={position} rotation={rotation}>
        <mesh position={[0, isPcbContactor ? 7.2 : 14.0, 0]} material={mats.castIron} castShadow>
          <boxGeometry args={[isPcbContactor ? 18.0 : 24.0, isPcbContactor ? 14.0 : 28.0, isPcbContactor ? 13.0 : 24.0]} />
        </mesh>
        <mesh position={[0, isPcbContactor ? 7.2 : 14.0, isPcbContactor ? 6.6 : 12.2]} material={mats.movBlue}>
          <boxGeometry args={[isPcbContactor ? 6.5 : 9.0, isPcbContactor ? 6.5 : 9.0, 1.4]} />
        </mesh>
        <mesh position={[0, isPcbContactor ? 11.6 : 22.8, isPcbContactor ? 6.55 : 12.06]} material={mats.plate}>
          <planeGeometry args={[isPcbContactor ? 14.0 : 18.0, isPcbContactor ? 4.2 : 6.2]} />
        </mesh>
        {pinList.map((p) => (
          <group key={p.id}>
            <mesh position={[p.x, isPcbContactor ? 1.2 : 26.8, p.z]} material={mats.brass}>
              <boxGeometry args={[2.2, 1.4, 2.2]} />
            </mesh>
            <HardwarePinPost
              pinId={p.id}
              position={[p.x, p.y, p.z]}
              leadTopY={isPcbContactor ? 2.4 : 0.8}
              leadBottomY={isPcbContactor ? (isSmd ? 0 : -5.6) : -1.8}
              radius={0.44}
              metalColor="#F59E0B"
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          </group>
        ))}
      </group>
    );
  }

  // 5. ELECTRIC MOTORS & DRIVES (CAD-Grade NEMA-17 Stepper, Swept-Blade DC Fan, Brushed DC Motor, IEC 3-Phase Induction Motor)
  if (domain === 'motor') {
    const isStepper = s.includes('STEPPER') || s.includes('NEMA');
    const isFan = s.includes('FAN') || s.includes('BLOWER');
    const isSmallDcMotor =
      !isStepper &&
      !isFan &&
      (s.includes('ACTUATOR_DC_MOTOR') ||
        s.includes('DC_MOTOR') ||
        s.includes('MINI MOTOR') ||
        s.includes('MINI ELECTRIC MOTOR') ||
        s.includes('5V DC') ||
        s.includes('FF-130') ||
        s.includes('CORELESS') ||
        s.includes('SLOTLESS') ||
        (s.includes('MOTOR_DC') && !s.includes('THREE')) ||
        (s.includes('DC') && !s.includes('3-PHASE') && !s.includes('THREE_PHASE') && !s.includes('AC ')));

    return (
      <group position={position} rotation={rotation}>
        {isStepper ? (
          <group>
            {/* NEMA-17 3-Stack Laminated Hybrid Stepper Body */}
            <mesh position={[0, 1.3, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[21.0, 2.6, 21.0]} />
            </mesh>
            {/* 5-Layer Black Oxide Laminated Stator Core Stack */}
            {[0, 1, 2, 3, 4].map((layer) => (
              <mesh key={layer} position={[0, 3.6 + layer * 2.2, 0]} material={mats.dark} castShadow>
                <boxGeometry args={[20.2, 1.9, 20.2]} />
              </mesh>
            ))}
            {/* Front Machined Aluminum Mounting Endcap w/ Pilot Boss & 4 Corner Hex Bolts */}
            <mesh position={[0, 15.0, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[21.0, 2.6, 21.0]} />
            </mesh>
            <mesh position={[0, 16.5, 0]} material={mats.steel}>
              <cylinderGeometry args={[5.4, 5.6, 0.8, 28]} />
            </mesh>
            {[[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].map(([bx, bz], i) => (
              <mesh key={i} position={[bx, 16.45, bz]} material={mats.castIron}>
                <cylinderGeometry args={[0.9, 0.9, 0.5, 6]} />
              </mesh>
            ))}
            {/* Rotating D-Shaft + Anodized Aluminum GT2 Timing Pulley */}
            <group ref={stepperShaftRef} position={[0, 20.8, 0]}>
              <mesh material={mats.steel}>
                <cylinderGeometry args={[1.5, 1.5, 8.5, 20]} />
              </mesh>
              <mesh position={[0, 1.8, 0]} material={mats.steel}>
                <cylinderGeometry args={[3.4, 3.4, 3.2, 20]} />
              </mesh>
              <mesh position={[0, 3.55, 0]} material={mats.brass}>
                <cylinderGeometry args={[4.1, 4.1, 0.45, 20]} />
              </mesh>
              <mesh position={[0, 0.05, 0]} material={mats.brass}>
                <cylinderGeometry args={[4.1, 4.1, 0.45, 20]} />
              </mesh>
              <mesh position={[1.9, 3.7, 0]} material={mats.propellerBlue}>
                <boxGeometry args={[3.8, 0.55, 1.0]} />
              </mesh>
            </group>
            {/* Front Riveted Spec Nameplate */}
            <mesh position={[0, 8.2, 10.22]} material={mats.plate}>
              <planeGeometry args={[14.5, 7.0]} />
            </mesh>
            {/* Status Run LED */}
            <mesh position={[8.2, 16.55, -8.2]} material={isMotorRunning ? mats.ledGreen : mats.ledStandby}>
              <sphereGeometry args={[0.75, 12, 12]} />
            </mesh>
            {/* White JST-PH 4-Pin Shroud Connector Housing */}
            <mesh position={[0, 16.8, 6.5]} material={mats.jstWhite}>
              <boxGeometry args={[Math.max(9.0, pinList.length * 2.54 + 2.4), 1.9, 3.8]} />
            </mesh>
          </group>
        ) : isFan ? (
          <group>
            {/* Molded PBT Square Cooling Fan Housing Frame w/ Venturi Shroud Ring */}
            <mesh position={[0, 8.5, 0]} material={mats.dark} castShadow>
              <boxGeometry args={[22.0, 17.0, 6.8]} />
            </mesh>
            <mesh position={[0, 8.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.castIron}>
              <cylinderGeometry args={[7.4, 7.4, 7.0, 28, 1, true]} />
            </mesh>
            {/* 4 Corner Mounting Screw Bosses */}
            {[[-9.2, 15.2], [9.2, 15.2], [-9.2, 1.8], [9.2, 1.8]].map(([fx, fy], i) => (
              <mesh key={i} position={[fx, fy, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steel}>
                <cylinderGeometry args={[1.05, 1.05, 7.1, 14]} />
              </mesh>
            ))}
            {/* 4 Rear Stator Guard Struts */}
            {[0, 1, 2, 3].map((st) => (
              <mesh key={st} position={[0, 8.5, -3.2]} rotation={[0, 0, (st * Math.PI) / 4]} material={mats.castIron}>
                <boxGeometry args={[14.8, 0.75, 0.5]} />
              </mesh>
            ))}
            {/* 7-Blade Swept Airfoil Brushless Impeller */}
            <group ref={fanRotorRef} position={[0, 8.5, 0.3]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.castIron}>
                <cylinderGeometry args={[3.4, 3.4, 4.4, 24]} />
              </mesh>
              {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                <mesh
                  key={b}
                  position={[Math.cos((b * Math.PI * 2) / 7) * 5.2, Math.sin((b * Math.PI * 2) / 7) * 5.2, 0]}
                  rotation={[0.42, 0, (b * Math.PI * 2) / 7 + 0.35]}
                  material={mats.propellerBlue}
                >
                  <boxGeometry args={[4.4, 1.9, 0.45]} />
                </mesh>
              ))}
              <mesh position={[0, 0, 2.35]} material={mats.plate}>
                <circleGeometry args={[3.0, 24]} />
              </mesh>
            </group>
            <mesh position={[9.2, 15.8, 3.5]} material={isMotorRunning ? mats.ledGreen : mats.ledStandby}>
              <sphereGeometry args={[0.7, 10, 10]} />
            </mesh>
            <mesh position={[0, 17.2, 0]} material={mats.jstWhite}>
              <boxGeometry args={[Math.max(7.6, pinList.length * 2.54 + 2.0), 1.6, 3.4]} />
            </mesh>
          </group>
        ) : isSmallDcMotor ? (
          <group>
            {/* Polished Brushed Steel Cylindrical DC Motor Can + Flux Band + Bronze Nose Bearing */}
            <mesh position={[0, 7.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel} castShadow>
              <cylinderGeometry args={[6.4, 6.4, 16.5, 28]} />
            </mesh>
            {/* Magnetic Flux Shield Band Collar */}
            <mesh position={[0, 7.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.industrialBlue}>
              <cylinderGeometry args={[6.65, 6.65, 8.5, 28]} />
            </mesh>
            {/* Rear Black Nylon Brush Endbell Cap */}
            <mesh position={[-8.6, 7.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
              <cylinderGeometry args={[6.2, 6.2, 2.2, 24]} />
            </mesh>
            {/* Front Stamped Steel Endbell + Bronze Sintered Bearing Boss */}
            <mesh position={[8.6, 7.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.castIron}>
              <cylinderGeometry args={[6.2, 5.2, 1.6, 24]} />
            </mesh>
            <mesh position={[9.6, 7.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.bronze}>
              <cylinderGeometry args={[2.1, 2.1, 1.2, 18]} />
            </mesh>
            {/* Rotating Stepped Drive Shaft + Aerodynamic 3-Blade Propeller */}
            <group ref={motorShaftRef} position={[12.8, 7.6, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
                <cylinderGeometry args={[1.05, 1.05, 6.8, 16]} />
              </mesh>
              <mesh position={[2.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
                <cylinderGeometry args={[1.85, 1.65, 1.5, 18]} />
              </mesh>
              {[0, 1, 2].map((b) => (
                <mesh
                  key={b}
                  position={[2.7, Math.cos((b * Math.PI * 2) / 3) * 4.4, Math.sin((b * Math.PI * 2) / 3) * 4.4]}
                  rotation={[0.38, 0, 0]}
                  material={mats.propellerBlue}
                >
                  <boxGeometry args={[0.45, 7.8, 1.5]} />
                </mesh>
              ))}
            </group>
            {/* Top Terminal Block Housing + Nameplate */}
            <mesh position={[0, 15.6, 0]} material={mats.dark}>
              <boxGeometry args={[Math.max(8.5, pinList.length * 2.54 + 2.5), 2.8, 5.5]} />
            </mesh>
            <mesh position={[0, 7.6, 6.72]} material={mats.plate}>
              <planeGeometry args={[8.0, 4.4]} />
            </mesh>
            <mesh position={[5.0, 15.8, 2.6]} material={isMotorRunning ? mats.ledGreen : mats.ledStandby}>
              <sphereGeometry args={[0.7, 10, 10]} />
            </mesh>
            {/* Cradle Stand Base */}
            <mesh position={[0, 0.9, 0]} material={mats.castIron}>
              <boxGeometry args={[16.0, 1.8, 13.0]} />
            </mesh>
          </group>
        ) : (
          <group>
            {/* IEC 3-Phase / Industrial Finned Stator Barrel + DE/NDE End-Bells + Fan Cowl + IM B3 Feet */}
            <mesh position={[0, 8.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.industrialBlue} castShadow>
              <cylinderGeometry args={[6.9, 6.9, 17.5, 32]} />
            </mesh>
            {/* 16 Extruded Radial Axial Cooling Fins around Stator Core */}
            {Array.from({ length: 16 }).map((_, fi) => {
              const ang = (fi * Math.PI * 2) / 16;
              return (
                <mesh
                  key={fi}
                  position={[0, 8.8 + Math.sin(ang) * 7.25, Math.cos(ang) * 7.25]}
                  rotation={[ang, 0, 0]}
                  material={mats.industrialBlue}
                >
                  <boxGeometry args={[16.4, 0.42, 1.05]} />
                </mesh>
              );
            })}
            {/* Front Drive-End (DE) & Non-Drive-End (NDE) Cast End-Bells w/ Bearing Boss & Bolts */}
            <mesh position={[9.4, 8.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.finAlloy}>
              <cylinderGeometry args={[6.4, 7.0, 2.2, 28]} />
            </mesh>
            <mesh position={[10.8, 8.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
              <cylinderGeometry args={[2.8, 3.2, 1.2, 20]} />
            </mesh>
            {/* Rear NDE Slotted Cooling Fan Cowl Shroud */}
            <mesh position={[-10.2, 8.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.finAlloy}>
              <cylinderGeometry args={[6.6, 7.1, 4.2, 28]} />
            </mesh>
            <mesh position={[-12.35, 8.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}>
              <cylinderGeometry args={[5.4, 6.4, 0.5, 24]} />
            </mesh>
            {/* Spinning Keyed Steel Output Shaft + V-Belt Pulley & Indicator Vane */}
            <group ref={motorShaftRef} position={[14.2, 8.8, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
                <cylinderGeometry args={[1.55, 1.55, 6.8, 20]} />
              </mesh>
              <mesh position={[2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.castIron}>
                <cylinderGeometry args={[3.4, 3.4, 1.9, 24]} />
              </mesh>
              <mesh position={[2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
                <cylinderGeometry args={[3.9, 3.9, 0.4, 24]} />
              </mesh>
              <mesh position={[2.2, 0, 0]} material={mats.propellerBlue}>
                <boxGeometry args={[0.9, 9.6, 1.3]} />
              </mesh>
            </group>
            {/* Top Cast Terminal Junction Box + Brass M20 Cable Gland + Lid Legend + Eyebolt */}
            <mesh position={[0, 15.8, 0]} material={mats.finAlloy} castShadow>
              <boxGeometry args={[Math.max(11.2, pinList.length * 2.54 + 2.4), 3.9, pinList.length === 6 ? 10.6 : 8.6]} />
            </mesh>
            <mesh position={[0, 17.65, 0]} material={mats.castIron}>
              <boxGeometry args={[Math.max(11.6, pinList.length * 2.54 + 2.8), 0.55, pinList.length === 6 ? 11.0 : 9.0]} />
            </mesh>
            <mesh position={[6.5, 15.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
              <cylinderGeometry args={[1.25, 1.25, 2.2, 6]} />
            </mesh>
            <mesh position={[-7.2, 16.4, 0]} material={mats.steel}>
              <torusGeometry args={[1.15, 0.32, 10, 20]} />
            </mesh>
            {/* Side IEC Rating Nameplate */}
            <mesh position={[0, 8.8, 8.0]} material={mats.plate}>
              <planeGeometry args={[12.5, 5.4]} />
            </mesh>
            <mesh position={[7.6, 16.0, 4.4]} material={isMotorRunning ? mats.ledGreen : mats.ledStandby}>
              <sphereGeometry args={[0.8, 12, 12]} />
            </mesh>
            {/* Heavy Slotted IM B3 Mounting Feet w/ 4 M6 Anchor Bolts */}
            <mesh position={[0, 0.95, 0]} material={mats.castIron} castShadow>
              <boxGeometry args={[21.5, 1.9, 17.5]} />
            </mesh>
            {[[-8.5, -7.0], [8.5, -7.0], [-8.5, 7.0], [8.5, 7.0]].map(([fx, fz], i) => (
              <mesh key={i} position={[fx, 2.05, fz]} material={mats.steel}>
                <cylinderGeometry args={[0.85, 0.85, 0.6, 6]} />
              </mesh>
            ))}
          </group>
        )}

        {pinList.map((p) => (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, p.y, p.z]}
            leadTopY={1.0}
            leadBottomY={-1.8}
            radius={0.44}
            metalColor="#F59E0B"
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        ))}
      </group>
    );
  }

  // 6. MEASURING INSTRUMENTS (DMM, Clamp Meter, Oscilloscope, Panel Meter w/ Front Banana Sockets)
  const isClamp = s.includes('CLAMP') || s.includes('ROGOWSKI');
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 8.5, 0]} material={isClamp ? mats.redHandle : mats.dmmYellow} castShadow>
        <boxGeometry args={[20.0, 17.0, 12.0]} />
      </mesh>
      <mesh position={[0, 8.5, 0.2]} material={mats.dark}>
        <boxGeometry args={[18.2, 15.2, 11.8]} />
      </mesh>
      <mesh position={[0, 11.2, 6.15]} material={mats.plate}>
        <planeGeometry args={[15.0, 7.2]} />
      </mesh>
      <mesh position={[0, 5.8, 6.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.steel}>
        <cylinderGeometry args={[2.2, 2.4, 1.2, 18]} />
      </mesh>
      {pinList.map((p, idx) => (
        <group key={p.id}>
          <mesh position={[p.x, p.y, 6.2]} rotation={[Math.PI / 2, 0, 0]} material={idx === 0 ? mats.redHandle : mats.dark}>
            <cylinderGeometry args={[1.35, 1.35, 1.2, 14]} />
          </mesh>
          <mesh position={[p.x, p.y, 6.6]} rotation={[Math.PI / 2, 0, 0]} material={mats.steel}>
            <cylinderGeometry args={[0.75, 0.75, 1.4, 12]} />
          </mesh>
          <HardwarePinPost
            pinId={p.id}
            position={[p.x, p.y, p.z]}
            leadTopY={0.4}
            leadBottomY={-0.6}
            radius={0.42}
            metalColor="#E2E8F0"
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        </group>
      ))}
    </group>
  );
}
