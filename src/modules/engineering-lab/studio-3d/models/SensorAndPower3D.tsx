'use client';

import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DPartMarking } from '../resolve-3d-model';
import { HardwarePinPost } from './HardwarePinPost';

export interface SensorAndPower3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  mode: 'sensor' | 'battery' | 'solar';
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

export function SensorAndPower3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  mode,
  type = '',
  footprint = '',
  value = '',
  label = '',
  parameters = {},
  pins,
  isSelected = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
}: SensorAndPower3DProps) {
  const s = `${type} ${footprint} ${label} ${value} ${String(parameters?.originalType || '')} ${String(parameters?.partNumber || '')} ${String(parameters?.manufacturerPartNumber || '')}`.toUpperCase();
  const isSmd = isSmdComponent(type, footprint, parameters);
  const mtUpper = String(parameters?.mountingType || '').toUpperCase();
  const ptUpper = String(parameters?.packageType || '').toUpperCase();
  const isAcMains =
    s.includes('AC_MAINS') ||
    s.includes('AC_SOURCE') ||
    s.includes('AC_VOLTAGE') ||
    s.includes('AC_POWER') ||
    s.includes('230V') ||
    s.includes('220V') ||
    s.includes('120V') ||
    s.includes('400V') ||
    s.includes('415V') ||
    s.includes('THREE_PHASE') ||
    s.includes('3-PHASE') ||
    s.includes('3PHASE');
  const is3PhaseSupply =
    s.includes('THREE_PHASE') ||
    s.includes('3-PHASE') ||
    s.includes('3PHASE') ||
    s.includes('400V') ||
    s.includes('415V') ||
    parameters?.phaseMode === '3-phase' ||
    Number(parameters?.phases || 0) === 3;
  const isDc12v =
    !isAcMains &&
    (s.includes('DC_SUPPLY') ||
      (s.includes('SUPPLY') && (s.includes('12V') || s.includes('5V') || s.includes('DC'))) ||
      s.includes('DC_VOLTAGE') ||
      s.includes('BENCH_SUPPLY') ||
      s.includes('BENCH_PSU') ||
      s.includes('LINEAR_PSU') ||
      s.includes('SIM_VOLTAGE') ||
      s.includes('TEST_EQUIP'));
  const isLeadAcid = s.includes('LEAD_ACID') || s.includes('SLA');
  const isDinSmps = s.includes('POWER_SUPPLY_24V') || s.includes('SMPS') || s.includes('PSU_DIN') || s.includes('POWER_SUPPLY');
  const isPsu = isDinSmps || isDc12v || isAcMains || isLeadAcid || s.includes('PSU') || s.includes('BENCH') || s.includes('DCDC') || s.includes('SUPPLY') || s.includes('VOLTAGE');
  const isWorkbenchPower =
    mode === 'solar' ||
    (mode === 'battery' &&
      (mtUpper === 'CHASSIS' ||
        ptUpper === 'CHASSIS' ||
        isPsu ||
        s.includes('18650') ||
        s.includes('21700') ||
        s.includes('LIPO') ||
        s.includes('BATTERY_PACK') ||
        s.includes('SOLAR')));
  const mark = useMemo(() => resolve3DPartMarking(type, value, label, parameters), [type, value, label, parameters]);

  const pinList = useMemo(() => {
    const dyn = getDynamicTaxonomyPins3D(type, {
      footprint,
      mountingType: isSmd ? 'SMD' : isWorkbenchPower ? 'CHASSIS' : 'THT',
      packageType: ptUpper || (isSmd ? 'SMD' : isWorkbenchPower ? 'Chassis' : 'THT'),
      templateId: String(parameters?.templateId || ''),
      value,
      label,
      pins,
      parameters,
    });
    if (dyn && dyn.length > 0) return dyn;
    if (mode === 'battery' || mode === 'solar') {
      return [
        { id: '+', label: '+ (POS)', x: -2.54, y: 0, z: 0 },
        { id: '-', label: '- (NEG)', x: 2.54, y: 0, z: 0 },
      ];
    }
    return [
      { id: '1', label: 'VCC', x: -2.54, y: 0, z: 0 },
      { id: '2', label: 'DATA', x: 0, y: 0, z: 0 },
      { id: '3', label: 'GND', x: 2.54, y: 0, z: 0 },
    ];
  }, [type, footprint, isSmd, isWorkbenchPower, pins, parameters, mode]);

  const sExt = `${s} ${String(parameters?.subCategory || '')} ${String(parameters?.sensingPrinciple || '')} ${String(parameters?.measurementParameter || '')}`.toUpperCase();
  const isDht = sExt.includes('DHT') || (sExt.includes('HUMID') && !sExt.includes('DEW_POINT')) || sExt.includes('HUMIDITY');
  const isPir = sExt.includes('PIR') || sExt.includes('MOTION') || sExt.includes('RESPIRATION') || sExt.includes('BIOPOTENTIAL');
  const isGas = sExt.includes('GAS') || sExt.includes('MQ') || sExt.includes('PARTICULATE') || sExt.includes('AEROSOL') || sExt.includes('AIR_QUALITY');
  const isLoadCell = sExt.includes('LOAD') || sExt.includes('FORCE') || sExt.includes('STRAIN') || sExt.includes('TORQUE') || sExt.includes('TACTILE');
  const isTo92Sensor =
    pinList.length <= 3 &&
    !sExt.includes('MODULE_I2C') &&
    (sExt.includes('TO-92') || sExt.includes('LM35') || sExt.includes('DS18B20') || sExt.includes('TMP36') || sExt.includes('HALL')) &&
    !sExt.includes('TRANSMITTER');
  const isIrTemp = sExt.includes('INFRARED') && (sExt.includes('TEMP') || sExt.includes('MLX'));
  const isProbe =
    !isIrTemp &&
    pinList.length <= 3 &&
    !sExt.includes('MODULE_I2C') &&
    (sExt.includes('THERMOCOUPLE') || sExt.includes('RTD') || sExt.includes('PT100') || sExt.includes('NTC') || (sExt.includes('TEMPERATURE') && !isTo92Sensor));
  const isHeatsink = sExt.includes('HEATSINK');
  const isPeltier = sExt.includes('PELTIER') || sExt.includes('TEC1');
  const isUltrasonic = sExt.includes('ULTRASONIC');
  const isVisionCam = sExt.includes('IMAGE') || sExt.includes('VISION') || sExt.includes('CAMERA') || sExt.includes('OV2640') || sExt.includes('OV7670');
  const isFlowMeter = sExt.includes('FLOW') || sExt.includes('CORIOLIS') || sExt.includes('VORTEX') || sExt.includes('WIND') || sExt.includes('ANEMOMETER');
  const isElectrical = sExt.includes('CURRENT') || sExt.includes('VOLTAGE') || sExt.includes('POWER_SENSOR') || sExt.includes('ENERGY_SENSOR') || sExt.includes('ELECTRICAL') || sExt.includes('ACS712') || sExt.includes('INA219') || sExt.includes('CLAMP_CT') || sExt.includes('CT_SPLIT');
  const isChemProbe = sExt.includes('PH ') || sExt.includes('_PH') || sExt.includes('ORP') || sExt.includes('CONDUCTIVITY') || sExt.includes('WATER') || sExt.includes('DISSOLVED') || sExt.includes('DENSITY') || sExt.includes('VISCOSITY') || sExt.includes('MOISTURE') || sExt.includes('RAIN') || sExt.includes('FLOAT') || sExt.includes('TURBIDITY');
  const isProxBarrel = sExt.includes('INDUCTIVE') || sExt.includes('CAPACITIVE') || sExt.includes('PROXIMITY') || sExt.includes('LVDT') || sExt.includes('DISPLACEMENT') || sExt.includes('RADAR') || (sExt.includes('LEVEL') && !isUltrasonic);
  const isIrObstacle = sExt.includes('IR_OBSTACLE') || sExt.includes('SENSOR_IR') || (sExt.includes('INFRARED') && !isIrTemp && !sExt.includes('TOF') && !sExt.includes('VL53'));
  const isOpticalTof = !isIrObstacle && (isIrTemp || sExt.includes('TIME-OF-FLIGHT') || sExt.includes('TOF') || sExt.includes('DISTANCE') || sExt.includes('PHOTOELECTRIC') || sExt.includes('LIGHT') || sExt.includes('COLOR') || sExt.includes('SPECTRAL') || sExt.includes('ULTRAVIOLET') || sExt.includes('UV ') || sExt.includes('SOLAR_AND_RADIATION') || sExt.includes('CARDIOVASCULAR') || sExt.includes('OPTICAL') || sExt.includes('INFRARED'));
  const isRotary = sExt.includes('ENCODER') || sExt.includes('SPEED') || sExt.includes('ROTATION') || sExt.includes('ROTARY') || sExt.includes('POTENTIOMETRIC');
  const isAcousticVib = sExt.includes('ACOUSTIC') || sExt.includes('SOUND') || sExt.includes('MIC') || sExt.includes('VIBRATION') || sExt.includes('SHOCK') || sExt.includes('IMPACT');
  const isKeypad = sExt.includes('KEYPAD');
  const isLora = sExt.includes('LORA') || sExt.includes('SX127') || sExt.includes('SX126') || sExt.includes('SUB-GHZ') || sExt.includes('ANTENNA');
  const isRfWireless = isLora || sExt.includes('NRF24') || sExt.includes('WIFI') || sExt.includes('ESP01');
  const isMemsPcb = sExt.includes('ACCEL') || sExt.includes('GYRO') || sExt.includes('IMU') || sExt.includes('INCLIN') || sExt.includes('TILT') || sExt.includes('MAGNET') || sExt.includes('PRESSURE') || sExt.includes('BARO') || sExt.includes('ENVIRONMENTAL');
  const useFrontHeaderL =
    !isSmd &&
    pinList.length >= 2 &&
    pinList.every((p) => Math.abs(p.z) < 1.0) &&
    (isIrObstacle ||
      isOpticalTof ||
      isAcousticVib ||
      isRfWireless ||
      isMemsPcb ||
      isElectrical ||
      isChemProbe ||
      isPir ||
      isGas);

  const isCoin = s.includes('COIN') || s.includes('CR2032') || s.includes('SR44');
  const is18650 = !isPsu && (s.includes('18650') || s.includes('21700') || s.includes('26650') || s.includes('ALKALINE') || s.includes('AA') || (type.toUpperCase() === 'BATTERY' && !isLeadAcid && !/(?:^|[^0-9.])9V\b/.test(s)));
  const isLipo = !isPsu && (s.includes('LIPO') || s.includes('POUCH'));

  const badgeTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (mode === 'solar') {
      ctx.fillStyle = '#0F2557';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 2;
      for (let x = 32; x < 512; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
      }
      for (let y = 32; y < 256; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 80, 512, 6);
      ctx.fillRect(0, 170, 512, 6);
    } else if (isDht) {
      ctx.fillStyle = s.includes('22') ? '#F8FAFC' : '#1D4ED8';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = s.includes('22') ? '#334155' : '#0F172A';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          ctx.fillRect(46 + c * 88, 28 + r * 54, 62, 34);
        }
      }
      ctx.fillStyle = s.includes('22') ? '#0F172A' : '#FFFFFF';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(mark.slice(0, 12), 256, 224, 420);
    } else if (isGas) {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      for (let x = 0; x < 512; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
      }
      for (let y = 0; y < 256; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(96, 86, 320, 84);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mark.slice(0, 10), 256, 128, 300);
    } else {
      if (isAcMains) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(0, 0, 512, 48);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(is3PhaseSupply ? '3-PHASE AC MAINS SUPPLY' : '1-PHASE AC MAINS SUPPLY', 256, 24);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 54px monospace';
        ctx.fillText(is3PhaseSupply ? '400V 3~ 50Hz' : '230V~ 50Hz', 256, 132);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(is3PhaseSupply ? 'L1  L2  L3  N  PE' : 'L (LINE)  N  PE', 256, 210);
      } else if (isDinSmps || isDc12v) {
        ctx.fillStyle = isDinSmps ? '#1E293B' : '#0F172A';
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = isDinSmps ? '#0284C7' : '#DC2626';
        ctx.fillRect(0, 0, 128, 256);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isDinSmps ? '24V' : s.includes('5V') ? '5V' : '12V', 64, 128);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 42px monospace';
        ctx.fillText(isDinSmps ? 'DIN SMPS 24VDC' : s.includes('5V') ? '5V DC SOURCE' : '12V DC RAIL', 320, 102, 340);
        ctx.fillStyle = '#10B981';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(isDinSmps ? 'REGULATED 5.0A' : 'REGULATED DC', 320, 178, 340);
      } else {
        ctx.fillStyle = mode === 'battery' ? '#0F172A' : '#1E293B';
        ctx.fillRect(0, 0, 512, 256);
        if (mode === 'battery') {
          ctx.fillStyle = '#D97706';
          ctx.fillRect(0, 0, 150, 256);
        }
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 46px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(mark.slice(0, 14), mode === 'battery' ? 320 : 256, 128, 340);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [mode, mark, isDht, isGas, isAcMains, is3PhaseSupply, isDinSmps, isDc12v, s]);

  const mats = useMemo(() => {
    return {
      pcbBlue: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#1D4ED8', roughness: 0.45 }),
      pcbGreen: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#065F46', roughness: 0.45 }),
      pcbPurple: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#5B21B6', roughness: 0.45 }),
      whiteDome: new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35 }),
      steel: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.22 }),
      copper: new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.85, roughness: 0.25 }),
      blackBody: new THREE.MeshStandardMaterial({ color: isSelected ? '#38BDF8' : '#18181B', roughness: 0.5 }),
      silverFoil: new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.78, roughness: 0.25 }),
      benchSlate: new THREE.MeshStandardMaterial({ color: isSelected ? '#1E3A8A' : '#1E293B', metalness: 0.38, roughness: 0.42 }),
      dinIvory: new THREE.MeshStandardMaterial({ color: isSelected ? '#BAE6FD' : '#E2E8F0', roughness: 0.36 }),
      breakerRed: new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.34 }),
      terminalRed: new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35 }),
      terminalBlack: new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4 }),
      ledRed: new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 1.0 }),
      ledAmber: new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 1.0 }),
      ledBlue: new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#38BDF8', emissiveIntensity: 1.0 }),
      ledGreen: new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#10B981', emissiveIntensity: 1.2 }),
      amberCap: new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.35, metalness: 0.1 }),
      sapphireLens: new THREE.MeshPhysicalMaterial({ color: '#1E293B', roughness: 0.1, metalness: 0.3, clearcoat: 1.0 }),
      badge: new THREE.MeshStandardMaterial({
        ...(badgeTex ? { map: badgeTex } : {}),
        color: '#FFFFFF',
        roughness: 0.35,
      }),
      frame: new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.25 }),
    };
  }, [isSelected, badgeTex]);

  useEffect(() => {
    return () => {
      badgeTex?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [badgeTex, mats]);

  const pinXs = pinList.map((p) => p.x);
  const pinSpanX = pinXs.length > 0 ? Math.max(...pinXs) - Math.min(...pinXs) : Math.max(0, (pinList.length - 1) * 2.54);
  const spanX = Math.max(8.0, pinSpanX + 5.0);

  if (mode === 'solar') {
    return (
      <group position={position} rotation={rotation}>
        <mesh position={[0, 1.4, 0]} material={mats.frame} castShadow>
          <boxGeometry args={[32.0, 2.4, 22.0]} />
        </mesh>
        <mesh position={[0, 2.62, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
          <planeGeometry args={[29.2, 19.2]} />
        </mesh>
        <mesh position={[0, 1.2, 9.2]} material={mats.blackBody}>
          <boxGeometry args={[10.0, 2.2, 3.0]} />
        </mesh>
        {pinList.map((p) => (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, 0, 0]}
            leadTopY={1.5}
            leadBottomY={0.0}
            radius={0.42}
            metalColor="#F59E0B"
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        ))}
      </group>
    );
  }

  if (mode === 'battery') {
    return (
      <group position={position} rotation={rotation}>
        {isCoin ? (
          <group>
            <mesh position={[0, 1.5, 0]} material={mats.blackBody}>
              <cylinderGeometry args={[10.5, 10.5, 2.8, 28]} />
            </mesh>
            <mesh position={[0, 3.0, 0]} material={mats.steel}>
              <cylinderGeometry args={[9.4, 9.4, 0.8, 28]} />
            </mesh>
            <mesh position={[0, 3.45, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[12.0, 6.0]} />
            </mesh>
          </group>
        ) : is18650 ? (
          <group>
            <mesh position={[0, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.badge} castShadow>
              <cylinderGeometry args={[4.6, 4.6, 22.0, 24]} />
            </mesh>
            <mesh position={[-11.2, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
              <cylinderGeometry args={[1.8, 1.8, 1.2, 16]} />
            </mesh>
            <mesh position={[11.2, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
              <cylinderGeometry args={[4.4, 4.4, 0.6, 20]} />
            </mesh>
            <mesh position={[0, 0.6, 0]} material={mats.blackBody}>
              <boxGeometry args={[24.0, 1.2, 10.5]} />
            </mesh>
          </group>
        ) : isLipo ? (
          <group>
            <mesh position={[0, 3.2, 0]} material={mats.silverFoil} castShadow>
              <boxGeometry args={[26.0, 5.5, 16.0]} />
            </mesh>
            <mesh position={[0, 6.0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[20.0, 10.0]} />
            </mesh>
            <mesh position={[-11.5, 3.2, 0]} material={mats.copper}>
              <boxGeometry args={[3.5, 5.7, 15.8]} />
            </mesh>
          </group>
        ) : isAcMains ? (
          <group>
            {/* Industrial DIN-Rail Consumer Breaker / 1-Phase 230V or 3-Phase 400V AC Mains Distribution Unit */}
            <mesh position={[0, 7.6, -1.4]} material={mats.dinIvory} castShadow>
              <boxGeometry args={[is3PhaseSupply ? 30.0 : 25.0, 14.2, 13.2]} />
            </mesh>
            {/* Recessed Dark Industrial Control Escutcheon */}
            <mesh position={[0, 14.8, -1.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[is3PhaseSupply ? 27.0 : 22.0, 11.2]} />
            </mesh>
            {/* Rear DIN Rail Snap Clip */}
            <mesh position={[0, 1.0, -7.8]} material={mats.steel}>
              <boxGeometry args={[10.0, 2.0, 1.8]} />
            </mesh>
            {/* Breaker Toggle Rocker(s) + Contact Flag + Tie-Bar (3 ganged toggles if 3-Phase) */}
            {(is3PhaseSupply ? [-5.5, 0, 5.5] : [6.5]).map((bx, idx) => (
              <group key={idx} position={[bx, 15.3, 1.6]}>
                <mesh material={mats.breakerRed} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[3.4, 2.2, 2.8]} />
                </mesh>
              </group>
            ))}
            {is3PhaseSupply && (
              <mesh position={[0, 16.4, 2.0]} material={mats.breakerRed}>
                <boxGeometry args={[15.0, 0.75, 0.9]} />
              </mesh>
            )}
            {/* Live Phase Neon Indicator Jewels */}
            {(is3PhaseSupply ? [-6.5, -2.5, 1.5] : [-5.5]).map((lx, idx) => (
              <mesh
                key={idx}
                position={[lx, 14.9, 3.4]}
                material={idx === 0 ? mats.ledRed : idx === 1 ? mats.ledAmber : mats.ledBlue}
              >
                <sphereGeometry args={[0.8, 12, 12]} />
              </mesh>
            ))}
            {/* Front Recessed Finger-Safe Screw Terminal Shroud + Slotted Terminal Collars */}
            <mesh position={[0, 1.8, 8.2]} material={mats.pcbGreen}>
              <boxGeometry args={[Math.max(16.0, pinList.length * 5.2), 3.4, 4.6]} />
            </mesh>
            {pinList.map((p) => (
              <mesh key={`collar-${p.id}`} position={[p.x, 2.4, p.z]} material={mats.copper}>
                <cylinderGeometry args={[1.05, 1.05, 2.6, 12]} />
              </mesh>
            ))}
          </group>
        ) : isDinSmps ? (
          <group>
            {/* Industrial DIN-Rail Perforated Aluminum SMPS Housing + Cooling Slots + V.ADJ Potentiometer */}
            <mesh position={[0, 8.0, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[24.0, 14.8, 12.2]} />
            </mesh>
            {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((vx, vi) => (
              <mesh key={vi} position={[vx, 15.45, 0]} material={mats.blackBody}>
                <boxGeometry args={[1.1, 0.2, 8.5]} />
              </mesh>
            ))}
            <mesh position={[0, 15.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[21.0, 10.5]} />
            </mesh>
            {/* V.ADJ Trimmer + DC OK LED */}
            <mesh position={[-6.5, 15.65, 3.6]} material={mats.pcbBlue}>
              <cylinderGeometry args={[1.1, 1.1, 0.6, 14]} />
            </mesh>
            <mesh position={[6.5, 15.65, 3.6]} material={mats.ledGreen}>
              <sphereGeometry args={[0.75, 12, 12]} />
            </mesh>
            {/* Top AC Input & Front DC Output Green Screw Terminal Strips */}
            <mesh position={[0, 1.7, -8.2]} material={mats.pcbGreen}>
              <boxGeometry args={[16.0, 3.2, 4.2]} />
            </mesh>
            <mesh position={[0, 1.7, 8.2]} material={mats.pcbGreen}>
              <boxGeometry args={[14.0, 3.2, 4.2]} />
            </mesh>
          </group>
        ) : isDc12v ? (
          <group>
            {/* Bench / Rail Regulated DC Power Supply w/ Rear Heatsink Fins, 7-Seg Display, Trim Knob & Binding Posts */}
            <mesh position={[0, 7.4, -1.4]} material={mats.benchSlate} castShadow>
              <boxGeometry args={[25.0, 13.8, 13.0]} />
            </mesh>
            {/* Aluminum Front Bezel Rim */}
            <mesh position={[0, 14.35, -1.4]} material={mats.steel}>
              <boxGeometry args={[24.2, 0.45, 12.2]} />
            </mesh>
            <mesh position={[0, 14.65, -1.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[21.5, 10.2]} />
            </mesh>
            {/* Extruded Rear Aluminum Heatsink Cooling Fins */}
            {[-9.0, -6.0, -3.0, 0, 3.0, 6.0, 9.0].map((hx, hi) => (
              <mesh key={hi} position={[hx, 7.4, -8.3]} material={mats.steel}>
                <boxGeometry args={[0.9, 12.2, 1.4]} />
              </mesh>
            ))}
            {/* Knurled Voltage Adjust Rotary Knob & Power Rocker LED */}
            <mesh position={[7.5, 15.4, 1.8]} material={mats.steel}>
              <cylinderGeometry args={[1.6, 1.75, 1.6, 20]} />
            </mesh>
            <mesh position={[-7.5, 15.0, 1.8]} material={mats.ledGreen}>
              <sphereGeometry args={[0.75, 12, 12]} />
            </mesh>
            {/* Front Shrouded Red/Black Binding Post Shelf (joined flush to PSU front wall) */}
            <mesh position={[0, 1.7, 7.0]} material={mats.blackBody}>
              <boxGeometry args={[16.0, 3.2, 4.8]} />
            </mesh>
            {pinList.map((p, idx) => (
              <mesh key={`bp-${p.id}`} position={[p.x, 2.5, p.z]} material={idx === 0 ? mats.terminalRed : mats.terminalBlack}>
                <cylinderGeometry args={[1.45, 1.55, 2.8, 16]} />
              </mesh>
            ))}
          </group>
        ) : (
          <group>
            <mesh position={[0, 7.5, isWorkbenchPower ? -1.0 : 0]} material={isPsu ? mats.steel : mats.blackBody} castShadow>
              <boxGeometry args={[26.0, 14.0, isWorkbenchPower ? 13.2 : 16.0]} />
            </mesh>
            <mesh position={[0, 14.55, isWorkbenchPower ? -1.0 : 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
              <planeGeometry args={[22.0, 11.2]} />
            </mesh>
            {isWorkbenchPower && (
              <mesh position={[0, 1.5, 8.2]} material={mats.pcbGreen}>
                <boxGeometry args={[14.0, 2.8, 4.0]} />
              </mesh>
            )}
          </group>
        )}
        {pinList.map((p) => {
          const pUpper = `${p.id} ${p.label}`.toUpperCase();
          const isHot = pUpper.includes('+') || pUpper.includes('12V') || pUpper.includes('24V') || pUpper.includes('L1') || pUpper.startsWith('L ') || p.id.toLowerCase() === 'l' || p.id.toLowerCase() === 'p';
          const isEarth = pUpper.includes('PE') || pUpper.includes('EARTH');
          return (
            <HardwarePinPost
              key={p.id}
              pinId={p.id}
              position={[p.x, p.y, p.z]}
              leadTopY={isWorkbenchPower ? 4.2 : 2.8}
              leadBottomY={isSmd || isWorkbenchPower ? 0.0 : -5.6}
              radius={0.44}
              metalColor={isEarth ? '#10B981' : isHot ? '#EF4444' : '#CBD5E1'}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          );
        })}
      </group>
    );
  }

  // MODE === 'sensor'
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, useFrontHeaderL ? 2.0 : 0, useFrontHeaderL ? -7.2 : 0]}>
      {isDht ? (
        <group>
          <mesh position={[0, 7.5, 0]} material={s.includes('22') ? mats.whiteDome : mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(12.5, spanX), 13.5, 5.5]} />
          </mesh>
          <mesh position={[0, 8.0, 2.8]} material={mats.badge}>
            <planeGeometry args={[10.5, 10.5]} />
          </mesh>
        </group>
      ) : isPir ? (
        <group>
          <mesh position={[0, 1.5, 0]} material={mats.pcbGreen}>
            <boxGeometry args={[24.0, 1.8, 24.0]} />
          </mesh>
          <mesh position={[0, 5.2, 0]} material={mats.whiteDome}>
            <sphereGeometry args={[9.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          </mesh>
        </group>
      ) : isGas ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.pcbGreen}>
            <boxGeometry args={[18.0, 1.6, 16.0]} />
          </mesh>
          <mesh position={[0, 7.0, 0]} material={mats.badge} castShadow>
            <cylinderGeometry args={[6.8, 6.8, 10.0, 22]} />
          </mesh>
          <mesh position={[0, 12.1, 0]} material={mats.copper}>
            <cylinderGeometry args={[6.5, 6.5, 0.6, 22]} />
          </mesh>
        </group>
      ) : isLoadCell ? (
        <group>
          <mesh position={[0, 5.5, 0]} material={mats.steel} castShadow>
            <boxGeometry args={[34.0, 9.0, 9.0]} />
          </mesh>
          <mesh position={[0, 10.1, 0]} material={mats.whiteDome}>
            <boxGeometry args={[10.0, 0.8, 7.2]} />
          </mesh>
          <mesh position={[0, 10.55, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[24.0, 6.0]} />
          </mesh>
        </group>
      ) : isTo92Sensor ? (
        <group>
          <mesh position={[0, 4.2, -0.3]} material={mats.blackBody}>
            <cylinderGeometry args={[2.3, 2.3, 4.8, 16, 1, false, 0, Math.PI]} />
          </mesh>
          <mesh position={[0, 4.2, 0.4]} material={mats.blackBody}>
            <boxGeometry args={[4.6, 4.8, 1.8]} />
          </mesh>
          <mesh position={[0, 4.2, 1.33]} material={mats.badge}>
            <planeGeometry args={[4.2, 4.0]} />
          </mesh>
        </group>
      ) : isProbe ? (
        <group>
          <mesh position={[0, 1.6, 0]} material={mats.copper}>
            <cylinderGeometry args={[2.6, 2.6, 2.0, 6]} />
          </mesh>
          <mesh position={[0, 7.2, 0]} material={mats.steel}>
            <cylinderGeometry args={[1.5, 1.5, 9.8, 16]} />
          </mesh>
          <mesh position={[0, 12.4, 0]} material={mats.steel}>
            <cylinderGeometry args={[0.3, 1.5, 1.2, 16]} />
          </mesh>
          <mesh position={[0, 5.0, 1.6]} material={mats.badge}>
            <planeGeometry args={[4.5, 2.2]} />
          </mesh>
        </group>
      ) : isHeatsink ? (
        <group>
          <mesh position={[0, 1.0, 0]} material={mats.blackBody} castShadow>
            <boxGeometry args={[16.0, 1.4, 14.0]} />
          </mesh>
          {[-6.0, -3.6, -1.2, 1.2, 3.6, 6.0].map((fx, fi) => (
            <mesh key={fi} position={[fx, 7.2, 0]} material={mats.blackBody} castShadow>
              <boxGeometry args={[1.0, 11.2, 13.6]} />
            </mesh>
          ))}
        </group>
      ) : isPeltier ? (
        <group>
          <mesh position={[0, 0.9, 0]} material={mats.whiteDome} castShadow>
            <boxGeometry args={[18.0, 0.8, 18.0]} />
          </mesh>
          <mesh position={[0, 2.0, 0]} material={mats.copper}>
            <boxGeometry args={[16.8, 1.4, 16.8]} />
          </mesh>
          <mesh position={[0, 3.1, 0]} material={mats.whiteDome} castShadow>
            <boxGeometry args={[18.0, 0.8, 18.0]} />
          </mesh>
          <mesh position={[0, 3.55, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[14.0, 6.5]} />
          </mesh>
        </group>
      ) : isUltrasonic ? (
        <group>
          <mesh position={[0, 1.5, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(22.0, spanX + 6.0), 1.6, 12.0]} />
          </mesh>
          {[-5.8, 5.8].map((ux, ui) => (
            <group key={ui} position={[ux, 5.8, 0]}>
              <mesh material={mats.steel} castShadow>
                <cylinderGeometry args={[4.2, 4.2, 7.2, 20]} />
              </mesh>
              <mesh position={[0, 3.65, 0]} material={mats.blackBody}>
                <cylinderGeometry args={[3.4, 3.4, 0.25, 20]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 2.35, -3.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[12.0, 3.2]} />
          </mesh>
        </group>
      ) : isVisionCam ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.blackBody} castShadow>
            <boxGeometry args={[Math.max(16.0, spanX + 4.0), 1.6, 16.0]} />
          </mesh>
          <mesh position={[0, 4.4, 0]} material={mats.blackBody} castShadow>
            <boxGeometry args={[8.5, 4.4, 8.5]} />
          </mesh>
          <mesh position={[0, 8.2, 0]} material={mats.steel}>
            <cylinderGeometry args={[4.2, 4.5, 3.8, 22]} />
          </mesh>
          <mesh position={[0, 10.2, 0]} material={mats.sapphireLens}>
            <cylinderGeometry args={[3.1, 3.1, 0.4, 20]} />
          </mesh>
        </group>
      ) : isFlowMeter ? (
        <group>
          <mesh position={[0, 4.8, 0]} material={mats.blackBody} castShadow>
            <boxGeometry args={[14.0, 8.2, 12.0]} />
          </mesh>
          <mesh position={[0, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.copper}>
            <cylinderGeometry args={[3.6, 3.6, 22.0, 20]} />
          </mesh>
          <mesh position={[0, 9.2, 0]} material={mats.steel}>
            <cylinderGeometry args={[4.8, 4.8, 1.4, 20]} />
          </mesh>
          <mesh position={[0, 9.95, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 5.2]} />
          </mesh>
        </group>
      ) : isElectrical ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(16.0, spanX + 6.0), 1.6, 14.5]} />
          </mesh>
          <mesh position={[0, 5.4, 1.2]} material={mats.blackBody} castShadow>
            <cylinderGeometry args={[4.4, 4.4, 6.8, 22]} />
          </mesh>
          <mesh position={[0, 5.4, 1.2]} material={mats.copper}>
            <cylinderGeometry args={[2.1, 2.1, 7.1, 16]} />
          </mesh>
          <mesh position={[-5.2, 3.2, -3.5]} material={mats.pcbGreen}>
            <boxGeometry args={[5.5, 2.4, 4.2]} />
          </mesh>
          <mesh position={[4.5, 2.35, -3.8]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 3.8]} />
          </mesh>
        </group>
      ) : isChemProbe ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.pcbGreen} castShadow>
            <boxGeometry args={[Math.max(14.0, spanX + 4.0), 1.6, 12.0]} />
          </mesh>
          <mesh position={[-2.0, 6.2, 0]} material={mats.blackBody}>
            <boxGeometry args={[2.2, 8.8, 1.2]} />
          </mesh>
          <mesh position={[2.0, 6.2, 0]} material={mats.copper}>
            <boxGeometry args={[2.2, 8.8, 1.2]} />
          </mesh>
          <mesh position={[0, 2.3, -3.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 3.6]} />
          </mesh>
        </group>
      ) : isProxBarrel ? (
        <group>
          <mesh position={[0, 1.3, 0]} material={mats.blackBody}>
            <boxGeometry args={[Math.max(12.0, spanX + 2.0), 1.4, 10.0]} />
          </mesh>
          <mesh position={[0, 7.6, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[4.4, 4.4, 11.2, 22]} />
          </mesh>
          <mesh position={[0, 5.2, 0]} material={mats.copper}>
            <cylinderGeometry args={[5.6, 5.6, 1.4, 6]} />
          </mesh>
          <mesh position={[0, 13.9, 0]} material={mats.amberCap}>
            <cylinderGeometry args={[4.2, 4.4, 1.6, 22]} />
          </mesh>
          <mesh position={[3.6, 2.8, 2.6]} material={mats.ledGreen}>
            <sphereGeometry args={[0.65, 10, 10]} />
          </mesh>
        </group>
      ) : isIrObstacle ? (
        <group>
          {/* Active IR Obstacle Avoidance Sensor PCB + Forward-Facing Dual 5mm IR Emitter/Receiver + Trimmer + LM393 */}
          <mesh position={[0, 1.4, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(15.0, spanX + 5.0), 1.6, 15.0]} />
          </mesh>
          {/* Clear IR Emitter LED (Left, forward-facing +Z) */}
          <mesh position={[-3.2, 3.8, 5.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.sapphireLens}>
            <cylinderGeometry args={[2.2, 2.2, 5.0, 16]} />
          </mesh>
          <mesh position={[-3.2, 3.8, 7.7]} material={mats.sapphireLens}>
            <sphereGeometry args={[2.2, 16, 12]} />
          </mesh>
          {/* Dark Tinted IR Receiver Photodiode (Right, forward-facing +Z) */}
          <mesh position={[3.2, 3.8, 5.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.blackBody}>
            <cylinderGeometry args={[2.2, 2.2, 5.0, 16]} />
          </mesh>
          <mesh position={[3.2, 3.8, 7.7]} material={mats.blackBody}>
            <sphereGeometry args={[2.2, 16, 12]} />
          </mesh>
          {/* LM393 Comparator SOIC-8 + Blue Sensitivity Trimmer Pot + Status LED */}
          <mesh position={[-2.8, 2.6, -1.5]} material={mats.blackBody}>
            <boxGeometry args={[4.4, 1.2, 4.8]} />
          </mesh>
          <mesh position={[3.5, 3.2, -1.5]} material={mats.pcbBlue}>
            <boxGeometry args={[4.8, 2.4, 4.8]} />
          </mesh>
          <mesh position={[3.5, 4.5, -1.5]} material={mats.steel}>
            <cylinderGeometry args={[1.4, 1.4, 0.4, 14]} />
          </mesh>
          <mesh position={[0, 2.26, -5.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[11.5, 3.0]} />
          </mesh>
        </group>
      ) : isOpticalTof ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.pcbPurple} castShadow>
            <boxGeometry args={[Math.max(12.0, spanX + 4.0), 1.6, 11.5]} />
          </mesh>
          <mesh position={[0, 3.0, 0]} material={mats.blackBody}>
            <boxGeometry args={[7.2, 1.8, 4.6]} />
          </mesh>
          <mesh position={[-1.6, 4.0, 0]} material={mats.sapphireLens}>
            <cylinderGeometry args={[1.1, 1.1, 0.5, 16]} />
          </mesh>
          <mesh position={[1.6, 4.0, 0]} material={mats.amberCap}>
            <cylinderGeometry args={[1.1, 1.1, 0.5, 16]} />
          </mesh>
          <mesh position={[0, 2.26, -3.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 3.2]} />
          </mesh>
        </group>
      ) : isRotary ? (
        <group>
          <mesh position={[0, 2.8, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(13.0, spanX + 4.0), 3.2, 13.0]} />
          </mesh>
          <mesh position={[0, 5.2, 0]} material={mats.copper}>
            <cylinderGeometry args={[3.6, 3.6, 2.0, 6]} />
          </mesh>
          <mesh position={[0, 9.6, 0]} material={mats.steel}>
            <cylinderGeometry args={[2.5, 2.5, 7.0, 20]} />
          </mesh>
          <mesh position={[0, 4.45, -4.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 3.2]} />
          </mesh>
        </group>
      ) : isAcousticVib ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(13.0, spanX + 4.0), 1.6, 12.0]} />
          </mesh>
          <mesh position={[0, 4.2, 0]} material={mats.steel}>
            <cylinderGeometry args={[4.4, 4.4, 4.2, 24]} />
          </mesh>
          <mesh position={[0, 6.35, 0]} material={mats.blackBody}>
            <cylinderGeometry args={[2.6, 2.6, 0.25, 20]} />
          </mesh>
          <mesh position={[4.2, 2.8, 2.5]} material={mats.pcbBlue}>
            <boxGeometry args={[3.4, 1.8, 3.4]} />
          </mesh>
          <mesh position={[0, 2.26, -3.8]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[10.0, 3.0]} />
          </mesh>
        </group>
      ) : isKeypad ? (
        <group>
          {/* 4x4 Matrix Membrane Keypad Bezel + 16 Tactile Keys + Flat Flex Header */}
          <mesh position={[0, 1.5, -5.5]} material={mats.blackBody} castShadow>
            <boxGeometry args={[Math.max(22.0, spanX + 2.0), 1.8, 22.0]} />
          </mesh>
          {[0, 1, 2, 3].map((rowIdx) =>
            [0, 1, 2, 3].map((colIdx) => (
              <mesh
                key={`kp_${rowIdx}_${colIdx}`}
                position={[-6.75 + colIdx * 4.5, 2.65, -12.25 + rowIdx * 4.5]}
                material={colIdx === 3 ? mats.terminalRed : mats.pcbBlue}
              >
                <boxGeometry args={[3.4, 0.7, 3.4]} />
              </mesh>
            ))
          )}
          <mesh position={[0, 1.4, 2.0]} material={mats.amberCap}>
            <boxGeometry args={[Math.max(16.0, spanX - 2.0), 0.35, 6.0]} />
          </mesh>
        </group>
      ) : isRfWireless ? (
        <group>
          <mesh position={[0, 1.4, 0]} material={isLora ? mats.blackBody : mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(isLora ? 18.0 : 15.0, pinSpanX + (isLora ? 10.4 : 7.0)), 1.6, isLora ? 16.4 : 14.5]} />
          </mesh>
          {/* Shielded RF Transceiver Can (LoRa SX1278) or Metallic Crystal + QFN Transceiver (NRF24L01/ESP01) */}
          <mesh position={[-1.0, 2.9, 0]} material={isLora ? mats.steel : mats.blackBody}>
            <boxGeometry args={[9.2, 1.6, 7.6]} />
          </mesh>
          {/* Gold Zig-Zag Meander PCB Antenna Trace (NRF24/WiFi) or Gold Edge Coax + SMA Whip Antenna (LoRa) */}
          {!isLora && (
            <mesh position={[0, 2.26, 4.6]} material={mats.copper}>
              <boxGeometry args={[10.5, 0.25, 1.8]} />
            </mesh>
          )}
          {isLora && (
            <>
              {/* Dual-Row 2.54mm Pin Header Shrouds aligned to 4-column pin span (x = ±3.81, z = ±6.35mm) */}
              {pinList.some((p) => Math.abs(p.z) > 1.0) &&
                [-6.35, 6.35].map((hz) => (
                  <mesh key={`lora_hdr_${hz}`} position={[0, 0.5, hz]} material={mats.blackBody}>
                    <boxGeometry args={[Math.max(10.6, pinSpanX + 2.6), 1.0, 2.54]} />
                  </mesh>
                ))}
              <mesh position={[Math.max(8.2, (pinSpanX + 10.4) * 0.5 + 0.6), 2.8, 0]} material={mats.copper}>
                <cylinderGeometry args={[1.4, 1.4, 2.6, 6]} />
              </mesh>
              <mesh position={[Math.max(8.2, (pinSpanX + 10.4) * 0.5 + 0.6), 9.2, 0]} material={mats.blackBody}>
                <cylinderGeometry args={[0.95, 1.15, 10.5, 14]} />
              </mesh>
            </>
          )}
          <mesh position={[-1.0, 3.8, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[8.4, 5.2]} />
          </mesh>
        </group>
      ) : (
        <group>
          {/* MEMS Breakout PCB (IMU, Accelerometer, Gyro, Barometric Pressure, Magnetometer) */}
          <mesh position={[0, 1.4, 0]} material={mats.pcbBlue} castShadow>
            <boxGeometry args={[Math.max(12.5, spanX + 4.0), 1.6, 13.0]} />
          </mesh>
          <mesh position={[0, 2.5, 0]} material={isMemsPcb && sExt.includes('PRESSURE') ? mats.steel : mats.blackBody}>
            <boxGeometry args={[4.4, 1.2, 4.4]} />
          </mesh>
          {[-4.2, 4.2].map((hx, hi) => (
            <mesh key={hi} position={[hx, 2.25, -4.4]} material={mats.copper}>
              <cylinderGeometry args={[0.9, 0.9, 0.25, 14]} />
            </mesh>
          ))}
          <mesh position={[0, 2.26, -3.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.badge}>
            <planeGeometry args={[spanX + 2.0, 3.8]} />
          </mesh>
        </group>
      )}
      </group>

      {useFrontHeaderL && (
        <mesh
          position={[
            (Math.min(...pinList.map((p) => p.x)) + Math.max(...pinList.map((p) => p.x))) / 2,
            2.2,
            pinList[0]?.z ?? 0,
          ]}
          material={mats.blackBody}
        >
          <boxGeometry args={[Math.max(5.5, spanX + 2.2), 2.2, 2.4]} />
        </mesh>
      )}

      {pinList.map((p) => {
        return (
          <HardwarePinPost
            key={p.id}
            pinId={p.id}
            position={[p.x, p.y, p.z]}
            leadTopY={useFrontHeaderL ? 3.2 : isDht || isGas ? 3.2 : isLora ? 2.6 : 2.4}
            leadBottomY={isSmd ? 0.0 : -5.6}
            square={useFrontHeaderL || (isLora && pinList.some((pin) => Math.abs(pin.z) > 1.0))}
            lShape={useFrontHeaderL}
            bendZ={-3.2}
            radius={0.34}
            metalColor="#E2E8F0"
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      })}
    </group>
  );
}
