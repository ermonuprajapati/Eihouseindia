'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Resistor3D } from './models/Resistor3D';
import { Led3D } from './models/Led3D';
import { RgbLed3D } from './models/RgbLed3D';
import { HcSr04_3D } from './models/HcSr04_3D';
import { Diode3D } from './models/Diode3D';
import { Inductor3D } from './models/Inductor3D';
import { Transformer3D } from './models/Transformer3D';
import { Ldr3D } from './models/Ldr3D';
import { Buzzer3D } from './models/Buzzer3D';
import { TransistorTO92_3D } from './models/TransistorTO92_3D';
import { TransistorTO220_3D } from './models/TransistorTO220_3D';
import { Pushbutton3D } from './models/Pushbutton3D';
import { SlideSwitch3D } from './models/SlideSwitch3D';
import { Battery9V3D } from './models/Battery9V3D';
import { DipPackage3D } from './models/DipPackage3D';
import { ServoSG903D } from './models/ServoSG903D';
import { Lcd1602_3D } from './models/Lcd1602_3D';
import { ArduinoUno3D } from './models/ArduinoUno3D';
import { ArduinoMega3D } from './models/ArduinoMega3D';
import { ArduinoNano3D } from './models/ArduinoNano3D';
import { Esp32DevKit3D } from './models/Esp32DevKit3D';
import { NodeMcuEsp8266_3D } from './models/NodeMcuEsp8266_3D';
import { Stm32BluePill_3D } from './models/Stm32BluePill_3D';
import { RaspberryPi4_3D } from './models/RaspberryPi4_3D';
import { RaspberryPiPico3D } from './models/RaspberryPiPico3D';
import { CapacitorElectrolytic3D } from './models/CapacitorElectrolytic3D';
import { CapacitorCeramic3D } from './models/CapacitorCeramic3D';
import { Potentiometer3D } from './models/Potentiometer3D';
import { BluetoothHC05_3D } from './models/BluetoothHC05_3D';
import { TerminalBlock3D } from './models/TerminalBlock3D';
import { SmdDiscrete3D } from './models/SmdDiscrete3D';
import { SmdIc3D } from './models/SmdIc3D';
import { ConnectorHardware3D } from './models/ConnectorHardware3D';
import { DisplayOpto3D, SwitchRelayHardware3D } from './models/DisplayAndSwitch3D';
import { SensorAndPower3D } from './models/SensorAndPower3D';
import { IndustrialHardware3D } from './models/IndustrialHardware3D';
import { findCatalogTemplate } from '../circuit-engine/component-catalog';
import {
  Canonical3DModelType,
  resolve3DModelType,
  isSmdComponent,
  isGenuine9VBatteryModel,
} from './resolve-3d-model';

export type { Canonical3DModelType };
export { resolve3DModelType, isSmdComponent, isGenuine9VBatteryModel };

export interface SharedComponent3DProps {
  componentId: string;
  type: string;
  footprint?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  value?: string;
  label?: string;
  parameters?: Record<string, unknown>;
  renderContext?: 'studio' | '3d-view';
  isSelected?: boolean;
  isSimulating?: boolean;
  simState?: {
    voltage?: number;
    current?: number;
    on?: boolean;
    rpm?: number;
    phase?: number;
    brightness?: number;
    status?: 'NORMAL' | 'WARNING' | 'BURNED';
    burned?: boolean;
    onRed?: boolean;
    onGreen?: boolean;
    onBlue?: boolean;
    redBrightness?: number;
    greenBrightness?: number;
    blueBrightness?: number;
    rLevel?: number;
    gLevel?: number;
    bLevel?: number;
    servoAngle?: number;
    servoPulseUs?: number;
    toneHz?: number;
    lcdLines?: [string, string];
    lcdBacklight?: boolean;
    oledFrame?: number[];
    oledInverted?: boolean;
    oledRevision?: number;
    segments?: Record<string, number>;
    motorAngleDeg?: number;
    motorDirection?: 1 | -1 | 0;
  };
  gpioStates?: Record<number | string, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number }>;
  txActive?: boolean;
  rxActive?: boolean;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
  hideExternalCables?: boolean;
  isPcbAssemblyMode?: boolean;
  usbConnected?: boolean;
}

/**
 * Universal SharedComponent3D Component
 * Used in both 3D View and 3D Studio to guarantee 100% visual and geometric parity
 * across all 174 reference components and all 8,706 Categories 01-17 taxonomy parts.
 */
export function SharedComponent3D({
  type: rawType,
  footprint = '',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  value = '',
  label = '',
  parameters = {},
  renderContext = '3d-view',
  isSelected = false,
  isSimulating = false,
  simState,
  gpioStates,
  txActive = false,
  rxActive = false,
  hoveredPin,
  onHoverPin,
  onPinClick,
  hideExternalCables = false,
  isPcbAssemblyMode = false,
  usbConnected,
}: SharedComponent3DProps) {
  const type = String((parameters.originalType as string) || rawType || '');
  const isPcbMode = isPcbAssemblyMode || renderContext === '3d-view';
  const suppressCables = hideExternalCables || isPcbMode || usbConnected === false;

  const tId = String((parameters.templateId as string) || '').toLowerCase();
  const catalogItem = useMemo(
    () => findCatalogTemplate(type, parameters.templateId ? String(parameters.templateId) : undefined),
    [type, parameters.templateId]
  );

  const effectiveFootprint = footprint || catalogItem?.footprint || '';
  const effectiveMount = String(parameters.mountingType || catalogItem?.mountingType || '');
  const effectivePkg = String(parameters.packageType || catalogItem?.packageType || '');
  const enrichedParams = useMemo(
    () => ({
      ...parameters,
      ...(effectiveMount ? { mountingType: effectiveMount } : {}),
      ...(effectivePkg ? { packageType: effectivePkg } : {}),
    }),
    [parameters, effectiveMount, effectivePkg]
  );

  const isSmd = useMemo(
    () => isSmdComponent(type, effectiveFootprint, enrichedParams),
    [type, effectiveFootprint, enrichedParams]
  );

  const modelType = useMemo(
    () => resolve3DModelType(type, effectiveFootprint, enrichedParams),
    [type, effectiveFootprint, enrichedParams]
  );

  const isBurned = Boolean(simState?.status === 'BURNED' || simState?.burned);
  const catalogPins = catalogItem?.pins;
  const upperType = (type || '').toUpperCase();
  const fpUpper = effectiveFootprint.toUpperCase();
  const isTaxonomyItem = Boolean(tId);

  switch (modelType) {
    case 'LED_RGB': {
      const hasSolverChannels =
        isSimulating &&
        Boolean(
          simState &&
            (typeof simState.redBrightness === 'number' ||
              typeof simState.greenBrightness === 'number' ||
              typeof simState.blueBrightness === 'number' ||
              typeof simState.rLevel === 'number' ||
              typeof simState.gLevel === 'number' ||
              typeof simState.bLevel === 'number')
        );
      let rLevel = hasSolverChannels ? 0 : ((parameters.rLevel as number) ?? (parameters.r as number));
      let gLevel = hasSolverChannels ? 0 : ((parameters.gLevel as number) ?? (parameters.g as number));
      let bLevel = hasSolverChannels ? 0 : ((parameters.bLevel as number) ?? (parameters.b as number));

      if (simState) {
        if (simState.onRed) rLevel = Math.max(rLevel ?? 0, simState.redBrightness ?? 1.0);
        if (simState.onGreen) gLevel = Math.max(gLevel ?? 0, simState.greenBrightness ?? 1.0);
        if (simState.onBlue) bLevel = Math.max(bLevel ?? 0, simState.blueBrightness ?? 1.0);
        if (typeof simState.rLevel === 'number') rLevel = Math.max(rLevel ?? 0, simState.rLevel);
        if (typeof simState.gLevel === 'number') gLevel = Math.max(gLevel ?? 0, simState.gLevel);
        if (typeof simState.bLevel === 'number') bLevel = Math.max(bLevel ?? 0, simState.bLevel);
      }

      const isPowered =
        !isPcbMode &&
        (isSimulating
          ? Boolean(simState?.on || (rLevel && rLevel > 0) || (gLevel && gLevel > 0) || (bLevel && bLevel > 0))
          : false);

      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }

      return (
        <RgbLed3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned && isPowered}
          rLevel={rLevel}
          gLevel={gLevel}
          bLevel={bLevel}
          color={String(parameters.color || '#EC4899')}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'HC_SR04':
      return (
        <HcSr04_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ARDUINO_UNO':
      return (
        <ArduinoUno3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isExternallyPowered={Boolean(isSimulating && simState?.on)}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          isDcJackPlugged={parameters.dcJackPlugged === true}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ARDUINO_MEGA':
      return (
        <ArduinoMega3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          isDcJackPlugged={parameters.dcJackPlugged === true}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ARDUINO_NANO':
      return (
        <ArduinoNano3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ESP32_DEVKIT':
      return (
        <Esp32DevKit3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ESP8266_NODEMCU':
      return (
        <NodeMcuEsp8266_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'STM32_BLUEPILL':
      return (
        <Stm32BluePill_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'RASPBERRY_PI_4':
      return (
        <RaspberryPi4_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'RASPBERRY_PI_PICO':
      return (
        <RaspberryPiPico3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={!isBurned}
          isSimulating={isSimulating}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          isUsbPlugged={parameters.usbPlugged !== false}
          hideExternalCables={suppressCables}
          isPcbAssemblyMode={isPcbMode}
          usbConnected={suppressCables ? false : usbConnected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'RESISTOR': {
      const bodyShape =
        (parameters.cad3dDescriptor as { bodyShape?: string } | undefined)?.bodyShape ||
        (parameters.bodyShape as string) ||
        (catalogItem as { cad3dDescriptor?: { bodyShape?: string } } | undefined)?.cad3dDescriptor?.bodyShape;

      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }

      if (
        bodyShape === 'cement_block' ||
        bodyShape === 'chassis_finned' ||
        upperType.includes('CEMENT') ||
        fpUpper.includes('HS10') ||
        fpUpper.includes('HS25')
      ) {
        return (
          <IndustrialHardware3D
            position={position}
            rotation={rotation}
            domain="power_resistor"
            type={type}
            footprint={effectiveFootprint}
            value={value || label}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }

      if (fpUpper.includes('DISC') || fpUpper.includes('RV_')) {
        return (
          <IndustrialHardware3D
            position={position}
            rotation={rotation}
            domain="protection"
            type={type}
            footprint={effectiveFootprint}
            value={value || label}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }

      if (isTaxonomyItem && catalogPins && catalogPins.length >= 4) {
        if (fpUpper.includes('SIP')) {
          return (
            <ConnectorHardware3D
              position={position}
              rotation={rotation}
              type={type}
              footprint={effectiveFootprint}
              value={value || label}
              label={label}
              parameters={enrichedParams}
              pins={catalogPins}
              isSelected={isSelected}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          );
        }
        return (
          <DipPackage3D
            position={position}
            rotation={rotation}
            pinCount={catalogPins.length}
            partName={String(catalogItem?.partNumber || value || 'RES-NET')}
            isBurned={isBurned}
            isSelected={isSelected}
            renderContext={renderContext}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }

      return (
        <Resistor3D
          position={position}
          rotation={rotation}
          value={value || '1kΩ'}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'LED': {
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      const isPowered = Boolean(
        !isPcbMode && isSimulating && (simState?.on || (simState?.current && Math.abs(simState.current) > 0.001))
      );
      const brightness = isSimulating && isPowered ? (simState?.brightness ?? 1.0) : 0;
      const ledColor = String(parameters.color || value || (label.toLowerCase().includes('green') ? '#10B981' : '#EF4444'));

      return (
        <Led3D
          position={position}
          rotation={rotation}
          color={ledColor}
          isPowered={isPowered}
          brightness={brightness}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'DIODE': {
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      if (upperType === 'BRIDGE_RECTIFIER' && catalogPins && catalogPins.length >= 4) {
        return (
          <DipPackage3D
            position={position}
            rotation={rotation}
            pinCount={4}
            partName={String(catalogItem?.partNumber || value || 'DB107')}
            pinNames={{ 1: '~AC1', 2: '~AC2', 3: '-NEG', 4: '+POS' }}
            isSelected={isSelected}
            renderContext={renderContext}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <Diode3D
          position={position}
          rotation={rotation}
          partName={String(catalogItem?.partNumber || value || '1N4007')}
          footprint={effectiveFootprint}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'INDUCTOR':
      return (
        <Inductor3D
          position={position}
          rotation={rotation}
          value={value || '10mH'}
          label={label}
          type={type}
          footprint={effectiveFootprint}
          templateId={tId}
          pins={catalogPins}
          parameters={enrichedParams}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SENSOR_LDR':
      return (
        <Ldr3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'BUZZER_ACTIVE': {
      const isSounding =
        isSimulating &&
        !isBurned &&
        Boolean(
          simState?.on ||
            (simState?.current && Math.abs(simState.current) > 0.0005) ||
            (simState?.voltage && Math.abs(simState.voltage) > 1.8)
        );

      return (
        <Buzzer3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isSounding={isSounding}
          frequency={Number(parameters.frequencyHz || parameters.frequency || 2300)}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TRANSISTOR_TO92': {
      if (isSmd) {
        return (
          <SmdIc3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint || 'SOT-23'}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      if (catalogPins && catalogPins.length >= 6 && (fpUpper.includes('DIP') || upperType.includes('ARRAY'))) {
        const isWideArray = fpUpper.includes('15.24') || fpUpper.includes('600') || fpUpper.includes('DIP-40') || catalogPins.length >= 40;
        return (
          <DipPackage3D
            position={position}
            rotation={rotation}
            pinCount={catalogPins.length}
            rowPitchMm={isWideArray ? 7.62 : 3.81}
            partName={String(catalogItem?.partNumber || value || 'ARRAY')}
            isSelected={isSelected}
            renderContext={renderContext}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      const isNpn = !type.includes('PNP');
      const part = String(parameters.transistor || catalogItem?.partNumber || value || (isNpn ? '2N2222A' : '2N2907A'));

      return (
        <TransistorTO92_3D
          position={position}
          rotation={rotation}
          partName={part}
          isNpn={isNpn}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TRANSISTOR_TO220': {
      if (isSmd) {
        return (
          <SmdIc3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint || 'DPAK'}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      const isRegulator = type.includes('REGULATOR') || type.includes('LM78') || type.includes('LM79') || type.includes('LM317') || type.includes('DC_DC');
      const isIgbt = upperType.includes('IGBT');
      const isBjt = !isIgbt && (upperType.includes('BJT') || upperType === 'TRANSISTOR' || upperType.includes('NPN') || upperType.includes('PNP'));
      const isThyristor = ['SCR', 'TRIAC', 'QUADRAC', 'GTO', 'IGCT', 'MCT', 'SITH', 'LASCR', 'ETO'].includes(upperType) || upperType.includes('THYRISTOR');
      const isPowerDiode = upperType.includes('DIODE') || upperType.includes('RECTIFIER');
      const normalizePinBadge = (p: { id: string; name?: string }) => {
        const raw = (p.name || p.id || '').trim();
        const paren = raw.match(/^([A-Za-z0-9_+.-]{1,5})\s*\(/);
        if (paren) return paren[1].toUpperCase();
        const up = raw.toUpperCase();
        if (up === 'GATE') return 'G';
        if (up === 'COLLECTOR') return 'C';
        if (up === 'EMITTER') return 'E';
        if (up.includes('KELVIN') && up.includes('EMITTER')) return 'KE';
        if (up.includes('KELVIN') && up.includes('SOURCE')) return 'KS';
        if (up === 'DRAIN') return 'D';
        if (up === 'SOURCE') return 'S';
        if (up === 'BASE') return 'B';
        return raw.split(/\s+/)[0].slice(0, 4).toUpperCase();
      };
      const dynamicPinLabels =
        catalogPins && catalogPins.length >= 2 && catalogPins.length <= 5
          ? catalogPins.map(normalizePinBadge)
          : isRegulator
          ? ['IN', 'GND', 'OUT']
          : isIgbt
          ? ['G', 'C', 'E']
          : isBjt
          ? ['B', 'C', 'E']
          : isThyristor
          ? ['A1', 'A2', 'G']
          : isPowerDiode
          ? ['A', 'K', 'A2']
          : ['G', 'D', 'S'];
      const part = String(
        parameters.part ||
          catalogItem?.partNumber ||
          value ||
          (isRegulator ? 'LM7805' : isIgbt ? 'FGA25N120ANTD' : type.includes('P') ? 'IRF9540N' : 'IRF540N')
      );
      const devCategory: 'igbt' | 'mosfet' | 'bjt' | 'thyristor' | 'regulator' | 'diode' =
        isPowerDiode ? 'diode' : isRegulator ? 'regulator' : isIgbt ? 'igbt' : isBjt ? 'bjt' : isThyristor ? 'thyristor' : 'mosfet';

      return (
        <TransistorTO220_3D
          position={position}
          rotation={rotation}
          partName={part}
          pinLabels={dynamicPinLabels}
          deviceCategory={devCategory}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'CAPACITOR_ELECTROLYTIC':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={{ ...enrichedParams, polarized: true }}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <CapacitorElectrolytic3D
          position={position}
          rotation={rotation}
          value={value || '10µF'}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'CAPACITOR_CERAMIC':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <CapacitorCeramic3D
          position={position}
          rotation={rotation}
          value={value || '100nF'}
          footprint={effectiveFootprint}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'PUSHBUTTON':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      if (upperType.includes('VANDAL') || upperType.includes('ESTOP') || (catalogPins && catalogPins.length !== 4)) {
        return (
          <SwitchRelayHardware3D
            position={position}
            rotation={rotation}
            mode="switch"
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            isActive={Boolean(parameters.pressed)}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <Pushbutton3D
          position={position}
          rotation={rotation}
          isPressed={Boolean(parameters.pressed)}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SLIDE_SWITCH':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      if (
        (isTaxonomyItem && upperType !== 'SLIDE_SWITCH' && upperType !== 'SWITCH_SLIDE_SPDT' && upperType !== 'SWITCH_SLIDE') ||
        (upperType !== 'SLIDE_SWITCH' && upperType !== 'SWITCH_SLIDE_SPDT' && upperType !== 'SWITCH_SLIDE' && (upperType.startsWith('SWITCH_') || (catalogPins && catalogPins.length !== 3)))
      ) {
        return (
          <SwitchRelayHardware3D
            position={position}
            rotation={rotation}
            mode="switch"
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            isActive={parameters.closed === true}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <SlideSwitch3D
          position={position}
          rotation={rotation}
          isOn={parameters.closed === true}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'POTENTIOMETER':
      return (
        <Potentiometer3D
          position={position}
          rotation={rotation}
          value={value || '10kΩ'}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'BATTERY_9V':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      const upperT = type.toUpperCase();
      const valU = (value || '').toUpperCase();
      const lblU = (label || '').toUpperCase();
      const isGenuine9VBattery = isGenuine9VBatteryModel({
        type: upperT,
        templateId: tId,
        value: valU,
        label: lblU,
        model3d: parameters?.model3d,
      });
      if (!isGenuine9VBattery) {
        return (
          <SensorAndPower3D
            position={position}
            rotation={rotation}
            mode="battery"
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <Battery9V3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'BLUETOOTH_HC05': {
      const btPowered = Boolean(
        isSimulating &&
          !isBurned &&
          (simState?.on || (simState?.voltage !== undefined && Math.abs(simState.voltage) > 2.0) || (simState?.current !== undefined && Math.abs(simState.current) > 0.0005))
      );
      return (
        <BluetoothHC05_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={btPowered}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'SERVO_SG90':
      return (
        <ServoSG903D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          angle={
            isSimulating && simState?.servoAngle !== undefined
              ? Number(simState.servoAngle)
              : Number(parameters.currentAngle ?? parameters.angleDeg ?? 90)
          }
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'DISPLAY_OLED_SSD1306':
    case 'LCD_1602': {
      const displayPowered = Boolean(
        isSimulating &&
          !isBurned &&
          (simState?.on || (simState?.voltage !== undefined && Math.abs(simState.voltage) > 2.0) || (simState?.current !== undefined && Math.abs(simState.current) > 0.0005))
      );
      if (
        upperType.includes('LED_DISPLAY') ||
        upperType.includes('OLED') ||
        upperType.includes('TFT') ||
        upperType.includes('EPAPER') ||
        upperType.includes('MICROLED') ||
        upperType.includes('TOUCH_PANEL') ||
        upperType.includes('SPECIALTY_DISPLAY') ||
        upperType.includes('7SEG') ||
        upperType.includes('SEVEN_SEG') ||
        fpUpper.includes('7SEG') ||
        fpUpper.includes('DOTMATRIX') ||
        fpUpper.includes('BARGRAPH') ||
        fpUpper.includes('OLED') ||
        fpUpper.includes('TFT')
      ) {
        return (
          <DisplayOpto3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            isSimulating={displayPowered}
            segments={simState?.segments}
            oledFrame={simState?.oledFrame}
            oledInverted={simState?.oledInverted}
            oledRevision={simState?.oledRevision}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <Lcd1602_3D
          position={position}
          rotation={rotation}
          isSelected={isSelected}
          isPowered={displayPowered}
          displayText={
            isSimulating && simState?.lcdLines && (simState.lcdLines[0] || simState.lcdLines[1])
              ? `${simState.lcdLines[0]}\n${simState.lcdLines[1]}`
              : String(parameters.text || 'EI HOUSE LAB 16x2\nSYSTEM READY OK')
          }
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }

    case 'TERMINAL_BLOCK':
      if (isTaxonomyItem) {
        return (
          <ConnectorHardware3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <TerminalBlock3D
          position={position}
          rotation={rotation}
          pinsCount={Number(parameters.pinsCount || 2)}
          isSelected={isSelected}
          renderContext={renderContext}
        />
      );

    case 'TRANSFORMER':
      return (
        <Transformer3D
          position={position}
          rotation={rotation}
          value={value || '230V:12V'}
          label={label}
          type={type}
          footprint={effectiveFootprint}
          templateId={tId}
          pins={catalogPins}
          parameters={enrichedParams}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'RELAY_MODULE':
      return (
        <SwitchRelayHardware3D
          position={position}
          rotation={rotation}
          mode="relay"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          isActive={isSimulating && Boolean(simState?.on)}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'CRYSTAL_RESONATOR':
      if (isSmd) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <IndustrialHardware3D
          position={position}
          rotation={rotation}
          domain="crystal"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'PROTECTION_FUSE_BREAKER':
      if (isSmd && !upperType.includes('BREAKER')) {
        return (
          <SmdDiscrete3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <IndustrialHardware3D
          position={position}
          rotation={rotation}
          domain="protection"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SWITCHGEAR_CONTACTOR':
      return (
        <IndustrialHardware3D
          position={position}
          rotation={rotation}
          domain="switchgear"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SENSOR_TRANSDUCER':
      if (isSmd && !fpUpper.includes('MODULE') && !fpUpper.includes('I2C')) {
        if ((catalogPins?.length || 0) <= 2) {
          return (
            <SmdDiscrete3D
              position={position}
              rotation={rotation}
              type={type}
              footprint={effectiveFootprint || '1206'}
              value={value}
              label={label}
              parameters={enrichedParams}
              pins={catalogPins}
              isSelected={isSelected}
              hoveredPin={hoveredPin}
              onHoverPin={onHoverPin}
              onPinClick={onPinClick}
            />
          );
        }
        return (
          <SmdIc3D
            position={position}
            rotation={rotation}
            type={type}
            footprint={effectiveFootprint || 'SOT-23'}
            value={value}
            label={label}
            parameters={enrichedParams}
            pins={catalogPins}
            isSelected={isSelected}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      if (fpUpper.includes('DIP') && (catalogPins?.length || 0) >= 4) {
        const isWideOpto = fpUpper.includes('15.24') || fpUpper.includes('600') || fpUpper.includes('DIP-40') || (catalogPins?.length || 0) >= 40;
        return (
          <DipPackage3D
            position={position}
            rotation={rotation}
            pinCount={catalogPins!.length}
            rowPitchMm={isWideOpto ? 7.62 : 3.81}
            partName={String(catalogItem?.partNumber || value || 'OPTO-IC')}
            pinNames={Object.fromEntries(catalogPins!.map((p, idx) => [Number(p.id) || idx + 1, p.name || p.id]))}
            isSelected={isSelected}
            renderContext={renderContext}
            hoveredPin={hoveredPin}
            onHoverPin={onHoverPin}
            onPinClick={onPinClick}
          />
        );
      }
      return (
        <SensorAndPower3D
          position={position}
          rotation={rotation}
          mode="sensor"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SOLAR_POWER_SOURCE':
      return (
        <SensorAndPower3D
          position={position}
          rotation={rotation}
          mode="solar"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'SMD_CHIP_IC':
      return (
        <SmdIc3D
          position={position}
          rotation={rotation}
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'ELECTRIC_MOTOR':
      return (
        <IndustrialHardware3D
          position={position}
          rotation={rotation}
          domain="motor"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          isSimulating={isSimulating}
          simState={simState}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'MEASURING_INSTRUMENT':
      return (
        <IndustrialHardware3D
          position={position}
          rotation={rotation}
          domain="meter"
          type={type}
          footprint={effectiveFootprint}
          value={value}
          label={label}
          parameters={enrichedParams}
          pins={catalogPins}
          isSelected={isSelected}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );

    case 'DIP_PACKAGE':
    default: {
      const dipMatch = fpUpper.match(/DIP[-_]?(\d+)/);
      const is14 = fpUpper.includes('DIP-14') || /74HC(00|02|04|08|10|14|20|32|86)|LM324/i.test(`${upperType} ${tId} ${value}`);
      const is16 = fpUpper.includes('DIP-16') || /74HC595|CD4017|ULN2003|L293D/i.test(`${upperType} ${tId} ${value}`);
      const pinCount = catalogPins?.length || (dipMatch ? Number(dipMatch[1]) : is16 ? 16 : is14 ? 14 : 8);

      const icHint = `${upperType} ${tId} ${value} ${label} ${(catalogItem as { partNumber?: string } | undefined)?.partNumber || ''}`.toUpperCase();
      const partName = String(
        parameters.ic ||
          parameters.partNumber ||
          (catalogItem as { partNumber?: string } | undefined)?.partNumber ||
          value ||
          (icHint.includes('74HC32')
            ? '74HC32'
            : icHint.includes('74HC00')
            ? '74HC00'
            : icHint.includes('74HC02')
            ? '74HC02'
            : icHint.includes('74HC04')
            ? '74HC04'
            : icHint.includes('74HC08')
            ? '74HC08'
            : icHint.includes('74HC14')
            ? '74HC14'
            : icHint.includes('74HC86')
            ? '74HC86'
            : icHint.includes('74HC595')
            ? '74HC595'
            : icHint.includes('CD4017')
            ? 'CD4017'
            : icHint.includes('ULN2003')
            ? 'ULN2003A'
            : icHint.includes('L293')
            ? 'L293D'
            : icHint.includes('LM324')
            ? 'LM324'
            : type.includes('555')
            ? 'NE555P'
            : type.includes('358')
            ? 'LM358'
            : type.includes('741')
            ? 'LM741'
            : label || 'DIP-IC')
      );

      let opampPins: Record<number, string> | undefined =
        icHint.includes('LM358')
          ? { 1: 'OUT1', 2: 'IN1-', 3: 'IN1+', 4: 'GND', 5: 'IN2+', 6: 'IN2-', 7: 'OUT2', 8: 'VCC' }
          : icHint.includes('LM741')
          ? { 1: 'OFST1', 2: 'IN-', 3: 'IN+', 4: 'V-', 5: 'OFST2', 6: 'OUT', 7: 'V+', 8: 'NC' }
          : icHint.includes('74HC00') || icHint.includes('74HC08') || icHint.includes('74HC32') || icHint.includes('74HC86')
          ? { 1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'VCC' }
          : icHint.includes('74HC02')
          ? { 1: '1Y', 2: '1A', 3: '1B', 4: '2Y', 5: '2A', 6: '2B', 7: 'GND', 8: '3A', 9: '3B', 10: '3Y', 11: '4A', 12: '4B', 13: '4Y', 14: 'VCC' }
          : icHint.includes('74HC04') || icHint.includes('74HC14')
          ? { 1: '1A', 2: '1Y', 3: '2A', 4: '2Y', 5: '3A', 6: '3Y', 7: 'GND', 8: '4Y', 9: '4A', 10: '5Y', 11: '5A', 12: '6Y', 13: '6A', 14: 'VCC' }
          : icHint.includes('LM324')
          ? { 1: '1OUT', 2: '1IN-', 3: '1IN+', 4: 'VCC', 5: '2IN+', 6: '2IN-', 7: '2OUT', 8: '3OUT', 9: '3IN-', 10: '3IN+', 11: 'GND', 12: '4IN+', 13: '4IN-', 14: '4OUT' }
          : icHint.includes('595')
          ? { 1: 'QB', 2: 'QC', 3: 'QD', 4: 'QE', 5: 'QF', 6: 'QG', 7: 'QH', 8: 'GND', 9: "QH'", 10: '~SRCLR', 11: 'SRCLK', 12: 'RCLK', 13: '~OE', 14: 'SER', 15: 'QA', 16: 'VCC' }
          : icHint.includes('4017')
          ? { 1: 'Q5', 2: 'Q1', 3: 'Q0', 4: 'Q2', 5: 'Q6', 6: 'Q7', 7: 'Q3', 8: 'GND', 9: 'Q8', 10: 'Q4', 11: 'Q9', 12: 'CO', 13: '~EN', 14: 'CLK', 15: 'RST', 16: 'VDD' }
          : icHint.includes('2003')
          ? { 1: '1B', 2: '2B', 3: '3B', 4: '4B', 5: '5B', 6: '6B', 7: '7B', 8: 'COM_E', 9: 'COM_K', 10: '7C', 11: '6C', 12: '5C', 13: '4C', 14: '3C', 15: '2C', 16: '1C' }
          : icHint.includes('293')
          ? { 1: '1,2EN', 2: '1A', 3: '1Y', 4: 'GND', 5: 'GND', 6: '2Y', 7: '2A', 8: 'VCC2', 9: '3,4EN', 10: '3A', 11: '3Y', 12: 'GND', 13: 'GND', 14: '4Y', 15: '4A', 16: 'VCC1' }
          : undefined;
      if (!opampPins && catalogPins?.length) {
        opampPins = Object.fromEntries(catalogPins.map((p, idx) => [Number(p.id) || idx + 1, p.name || p.id]));
      }

      const isWideDip =
        fpUpper.includes('15.24') ||
        fpUpper.includes('600') ||
        fpUpper.includes('DIP-40') ||
        pinCount >= 40 ||
        (fpUpper.includes('DIP-28') && !fpUpper.includes('7.62') && upperType.includes('MCU'));

      return (
        <DipPackage3D
          position={position}
          rotation={rotation}
          pinCount={pinCount}
          rowPitchMm={isWideDip ? 7.62 : 3.81}
          partName={partName}
          pinNames={opampPins}
          isBurned={isBurned}
          isSelected={isSelected}
          renderContext={renderContext}
          hoveredPin={hoveredPin}
          onHoverPin={onHoverPin}
          onPinClick={onPinClick}
        />
      );
    }
  }
}
