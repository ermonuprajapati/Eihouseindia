'use client';

import React from 'react';
import Link from 'next/link';
import {
  Printer,
  ExternalLink,
  FileText,
  Cpu,
  Thermometer,
  Layers,
  ShieldCheck,
  Compass,
  ArrowLeft,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ComponentTemplate } from '@/modules/engineering-lab/circuit-engine/taxonomy/types';
import type { PadSpec } from '@/modules/engineering-lab/types';
import { getCategory25ForComponent } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';

export interface RelatedDatasheetLinkItem {
  id: string;
  partNumber: string;
  manufacturer: string;
  footprint: string;
  localDatasheetUrl: string;
}

interface CatalogDatasheetViewProps {
  entry: ComponentTemplate;
  isModal?: boolean;
  relatedComponents?: RelatedDatasheetLinkItem[];
  categoryHref?: string;
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getWorkingPrincipleSummary(entry: ComponentTemplate, categoryName: string) {
  const sig = `${entry.type} ${entry.familyType} ${entry.subType} ${entry.subSubType} ${categoryName} ${entry.name}`.toUpperCase();
  const val = entry.defaultValue || entry.name;
  const pinSummary =
    entry.pins.length > 0
      ? entry.pins.map((p) => `${p.id} (${p.name})`).join(' · ')
      : 'Passive / terminal network';

  let principle =
    `${entry.name} (${val}) operates as a ${entry.subSubType || entry.subType || categoryName} element in the ${categoryName} family. ` +
    (entry.description ? `${entry.description} ` : '') +
    `In circuit, current and node voltages distribute across its ${entry.pins.length} terminal(s) according to datasheet operating limits.`;

  if (sig.includes('RESISTOR') || sig.includes('POTENTIOMETER') || sig.includes('THERMISTOR') || sig.includes('VARISTOR')) {
    principle =
      `Resists current flow proportionally to voltage (V = I × R) at nominal ${val}, converting electrical power (P = I²R) into thermal energy for biasing, current limiting, voltage division, or sensing.`;
  } else if (sig.includes('CAPACITOR') || sig.includes('SUPERCAP')) {
    principle =
      `Stores electrostatic energy in the dielectric electric field between plates (I = C × dV/dt at nominal ${val}), blocking steady-state DC while shunting AC ripple, decoupling supply transients, and setting RC timing intervals.`;
  } else if (sig.includes('TRANSFORMER')) {
    principle =
      `Transfers AC energy across galvanically isolated windings by Faraday mutual magnetic induction (V₁/V₂ ≈ N₁/N₂), stepping voltage/current levels or providing impedance matching and isolation.`;
  } else if (sig.includes('INDUCTOR') || sig.includes('CHOKE') || sig.includes('COIL')) {
    principle =
      `Stores magnetic flux energy around the core (V = L × dI/dt at ${val}), opposing rapid current changes for switch-mode energy storage, LC resonance, and EMI suppression.`;
  } else if (sig.includes('BATTERY') || sig.includes('SOLAR') || sig.includes('POWER_SUPPLY') || sig.includes('CELL')) {
    principle =
      `Supplies regulated or electrochemical EMF (${val}) between positive and negative terminals to energize active stages, bias loads, and establish the circuit DC reference rail.`;
  } else if (sig.includes('LED') || sig.includes('OPTO') || sig.includes('PHOTODIODE') || sig.includes('LASER') || sig.includes('IR_')) {
    principle =
      `Converts between electrical carriers and optical photons across a compound semiconductor junction—emitting/detecting light or bridging signals across an optically isolated barrier.`;
  } else if (sig.includes('DIODE') || sig.includes('ZENER') || sig.includes('RECTIFIER') || sig.includes('SCHOTTKY')) {
    principle =
      `Conducts forward current once anode-to-cathode voltage exceeds the junction threshold while blocking reverse conduction (or clamping/regulating at breakdown voltage for Zener/TVS devices).`;
  } else if (sig.includes('BJT') || sig.includes('TRANSISTOR') || sig.includes('MOSFET') || sig.includes('JFET') || sig.includes('IGBT') || sig.includes('THYRISTOR') || sig.includes('TRIAC')) {
    principle =
      `Uses a small base current or insulated gate electric field at the control terminal to modulate main channel conduction (C–E / D–S / MT1–MT2), enabling high-speed switching and linear gain amplification.`;
  } else if (sig.includes('SENSOR') || sig.includes('TRANSDUCER') || sig.includes('THERMOCOUPLE') || sig.includes('HALL') || sig.includes('ULTRASONIC')) {
    principle =
      `Converts a physical environmental quantity (temperature, distance, gas, pressure, light, motion, or magnetic field) into a conditioned analog voltage or digital serial readout (I2C/SPI/1-Wire).`;
  } else if (sig.includes('RELAY') || sig.includes('CONTACTOR') || sig.includes('SWITCH') || sig.includes('BREAKER') || sig.includes('KEYPAD')) {
    principle =
      `Makes or breaks low-resistance conductive paths between switched poles either manually, via matrix row/column scanning, or through an isolated energizing coil driving NO/NC armature contacts.`;
  } else if (sig.includes('FUSE') || sig.includes('PPTC') || sig.includes('SURGE') || sig.includes('SPD') || sig.includes('PROTECTION')) {
    principle =
      `Remains low-impedance during normal load current and transitions rapidly to open-circuit (or clamping shunt) under fault overcurrent or transient overvoltage conditions to protect downstream hardware.`;
  } else if (sig.includes('555') || sig.includes('OPAMP') || sig.includes('MCU') || sig.includes('ARDUINO') || sig.includes('ESP') || sig.includes('REGULATOR') || sig.includes('IC') || sig.includes('LOGIC')) {
    principle =
      `Integrates precision semiconductor stages powered across its supply rails to execute timing, analog gain/regulation, logic gating, or programmable firmware I/O control across the signal pins listed below.`;
  } else if (sig.includes('DISPLAY') || sig.includes('LCD') || sig.includes('OLED') || sig.includes('BUZZER') || sig.includes('MOTOR') || sig.includes('SERVO')) {
    principle =
      `Acts as an electromechanical, acoustic, or visual output transducer—translating control pulses, PWM duty cycles, or bus commands into mechanical torque, sound pressure, or pixel illumination.`;
  } else if (sig.includes('CONNECTOR') || sig.includes('HEADER') || sig.includes('TERMINAL') || sig.includes('PLUG') || sig.includes('JACK')) {
    principle =
      `Provides a keyed, mechanically retained, low-contact-resistance electrical interface between PCB traces, field harnesses, power leads, or external peripheral buses.`;
  }

  const simNote = entry.simulationModel
    ? `Active simulation model: ${entry.simulationModel} (${entry.simulationStatus || 'behavioral'}).`
    : `Simulation status: ${entry.simulationStatus || 'datasheet-verified'}.`;

  return { principle, pinSummary, simNote };
}

export function CatalogDatasheetView({
  entry,
  isModal = false,
  relatedComponents = [],
  categoryHref,
}: CatalogDatasheetViewProps) {
  const cat25 = getCategory25ForComponent(entry);
  const links = resolveCatalogDatasheetLinks(entry);
  const spec = entry.physicalSpec;
  const pads: PadSpec[] = spec?.pads || [];

  const widthMm = spec?.bodyDimensionsMm?.width ?? spec?.dimensionsMm?.width ?? 12.0;
  const heightMm = spec?.bodyDimensionsMm?.height ?? spec?.dimensionsMm?.height ?? 6.0;
  const depthMm = spec?.bodyDimensionsMm?.depth ?? spec?.dimensionsMm?.depth ?? 5.0;
  const cwMm = spec?.courtyardMm?.width ?? widthMm + 2.0;
  const cdMm = spec?.courtyardMm?.depth ?? depthMm + 2.0;
  const pitchMm = spec?.pinPitchMm ?? 2.54;
  const pkgCode = spec?.packageCode ?? entry.footprint ?? entry.packageType ?? 'THT';
  const mountType = entry.mountingType ?? spec?.mountingType ?? entry.packageType ?? 'THT';

  let minX = -cwMm / 2;
  let maxX = cwMm / 2;
  let minY = -cdMm / 2;
  let maxY = cdMm / 2;
  pads.forEach((p) => {
    const r = (p.padDiameterMm || 1.8) / 2;
    if (p.xMm - r < minX) minX = p.xMm - r;
    if (p.xMm + r > maxX) maxX = p.xMm + r;
    if (p.yMm - r < minY) minY = p.yMm - r;
    if (p.yMm + r > maxY) maxY = p.yMm + r;
  });
  const padMargin = 2.5;
  const vbX = minX - padMargin;
  const vbY = minY - padMargin;
  const vbW = Math.max(12, maxX - minX + 2 * padMargin);
  const vbH = Math.max(12, maxY - minY + 2 * padMargin);

  // Merge datasheetRatings + electricalParameters + defaultParams cleanly without duplicates
  const mergedRatings: Array<[string, string]> = [];
  const seenKeys = new Set<string>();
  const addRatingsSource = (obj?: Record<string, unknown>) => {
    if (!obj || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj)) {
      if (v === undefined || v === null || v === '') continue;
      if (k === 'id' || k === 'name' || k === 'datasheet_url' || k === 'simulation_model_available') continue;
      const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (seenKeys.has(norm)) continue;
      seenKeys.add(norm);
      mergedRatings.push([formatKeyLabel(k), String(v)]);
    }
  };
  addRatingsSource(entry.datasheetRatings as Record<string, unknown>);
  addRatingsSource(entry.electricalParameters as Record<string, unknown>);
  addRatingsSource(entry.defaultParams as Record<string, unknown>);

  const tempRange =
    entry.operatingTempMinC !== undefined && entry.operatingTempMaxC !== undefined
      ? `${entry.operatingTempMinC}°C to ${entry.operatingTempMaxC >= 0 ? `+${entry.operatingTempMaxC}` : entry.operatingTempMaxC}°C`
      : '-40°C to +85°C';

  const workingInfo = getWorkingPrincipleSummary(entry, cat25.name);

  return (
    <div className={isModal ? 'space-y-6 text-slate-900' : 'min-h-screen bg-[#F8FAFC] py-8 px-4 sm:px-6 lg:px-8 print:bg-white print:py-0'}>
      <div className={isModal ? 'space-y-6' : 'mx-auto max-w-5xl space-y-6'}>
        {!isModal && (
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <Link
              href="/datasheets"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1528]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Datasheet Finder</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => window.print()}
                className="bg-[#172D4D] hover:bg-[#0B1528] text-white text-xs font-semibold gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save PDF</span>
              </Button>
              <Button asChild size="sm" variant="outline" className="text-xs font-semibold gap-1.5 bg-white">
                <Link href="/engineering-lab">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Open Engineering Lab</span>
                </Link>
              </Button>
            </div>
          </div>
        )}

        {/* Main Technical Datasheet Sheet */}
        <article className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden print:border-none print:shadow-none">
          {/* Header Banner */}
          <header className="border-b border-slate-200/80 bg-gradient-to-r from-[#0B1528] via-[#132542] to-[#172D4D] text-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 font-semibold text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    EIHOUSE Technical Datasheet
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-sky-200 uppercase">
                    {entry.libraryTier || 'real'} Tier
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-amber-200">
                    {mountType} · {pkgCode}
                  </span>
                </div>

                <h1 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {links.partNumber}
                </h1>
                <p className="text-sm sm:text-base font-medium text-sky-200">
                  {entry.name}
                </p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {entry.description}
                </p>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 text-xs font-mono space-y-1.5 min-w-[220px]">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Manufacturer:</span>
                  <span className="font-semibold text-white text-right">{links.manufacturer}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Series:</span>
                  <span className="font-semibold text-emerald-300 text-right">{entry.series || links.cleanSearchTerm}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Designator:</span>
                  <span className="font-semibold text-amber-300">{entry.designatorPrefix}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Pin Count:</span>
                  <span className="font-semibold text-white">{entry.pins.length} Pins</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400">Default Value:</span>
                  <span className="font-semibold text-sky-300 text-right">{entry.defaultValue}</span>
                </div>
              </div>
            </div>

            {/* 4-Level Taxonomy Hierarchy Bar */}
            <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-300">
              <Layers className="h-3.5 w-3.5 text-emerald-400 mr-1" />
              <span className="text-slate-400">Taxonomy:</span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-white font-semibold">
                {cat25.number}. {cat25.name}
              </span>
              <span className="text-slate-500">→</span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-cyan-200">
                {entry.familyType}
              </span>
              <span className="text-slate-500">→</span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-slate-100">
                {entry.subType}
              </span>
              <span className="text-slate-500">→</span>
              <span className="rounded bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-emerald-200 font-semibold">
                {entry.subSubType}
              </span>
            </div>
          </header>

          {/* External Manufacturer & Reference Actions Bar */}
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Compass className="h-4 w-4 text-blue-600" />
              <span className="font-mono font-semibold text-slate-800">ID: {links.id}</span>
              {entry.simulationModel && (
                <span className="hidden sm:inline text-slate-500">
                  · Model: {entry.simulationModel}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {links.verifiedManufacturerUrl && (
                <Button asChild size="sm" className="h-8 bg-[#172D4D] hover:bg-[#0B1528] text-white text-xs gap-1.5">
                  <a href={links.verifiedManufacturerUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Official Manufacturer PDF</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </Button>
              )}
              <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 bg-white">
                <a href={links.allDataSheetUrl} target="_blank" rel="noopener noreferrer">
                  <span>AllDataSheet ({links.cleanSearchTerm})</span>
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 bg-white">
                <a href={links.digiKeyUrl} target="_blank" rel="noopener noreferrer">
                  <span>DigiKey</span>
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 bg-white">
                <a href={links.mouserUrl} target="_blank" rel="noopener noreferrer">
                  <span>Mouser</span>
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </Button>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Mechanical Package & KiCad Footprint Section */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-blue-600" />
                  <span>Package, Mechanical &amp; Thermal Envelope</span>
                </h2>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 grid grid-cols-2 gap-3 text-xs font-mono">
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Package Code</span>
                    <span className="font-bold text-slate-900">{pkgCode}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Mounting Type</span>
                    <span className="font-bold text-slate-900">{mountType}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Body Dimensions</span>
                    <span className="font-bold text-slate-900">{widthMm} × {depthMm} × {heightMm} mm</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Courtyard Envelope</span>
                    <span className="font-bold text-slate-900">{cwMm.toFixed(1)} × {cdMm.toFixed(1)} mm</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block">Pin Pitch</span>
                    <span className="font-bold text-slate-900">{pitchMm} mm</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-slate-500 block flex items-center gap-1">
                      <Thermometer className="h-3 w-3 text-amber-600" />
                      Operating Temp
                    </span>
                    <span className="font-bold text-amber-700">{tempRange}</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-200">
                    <span className="text-[10px] uppercase text-slate-500 block">KiCad Footprint</span>
                    <span className="font-semibold text-slate-800 break-all">{entry.footprint}</span>
                  </div>
                </div>
              </div>

              {/* Vector KiCad Footprint Diagram */}
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  IPC-7351 PCB Land Pattern &amp; Pad Geometry
                </h2>
                <div className="h-48 w-full rounded-xl bg-[#07131F] border border-slate-800 flex items-center justify-center p-3">
                  <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} className="w-full h-full max-h-40">
                    <rect
                      x={vbX}
                      y={vbY}
                      width={vbW}
                      height={vbH}
                      rx="1"
                      fill="#091824"
                      stroke="#00878F"
                      strokeWidth={vbW > 50 ? '0.8' : '0.4'}
                    />
                    <rect
                      x={-cwMm / 2}
                      y={-cdMm / 2}
                      width={cwMm}
                      height={cdMm}
                      rx="0.5"
                      fill="#031E2A"
                      stroke="#00C4CC"
                      strokeWidth={vbW > 50 ? '0.5' : '0.25'}
                      strokeDasharray="1.5,1.5"
                      opacity="0.85"
                    />
                    <rect
                      x={-widthMm / 2}
                      y={-depthMm / 2}
                      width={widthMm}
                      height={depthMm}
                      rx="0.4"
                      fill="none"
                      stroke="#F8FAFC"
                      strokeWidth={vbW > 50 ? '0.6' : '0.3'}
                    />
                    <circle
                      cx={-widthMm / 2 + Math.min(1.2, widthMm * 0.1)}
                      cy={-depthMm / 2 + Math.min(1.2, depthMm * 0.1)}
                      r={Math.max(0.3, Math.min(0.8, widthMm * 0.04))}
                      fill="#F8FAFC"
                    />
                    {pads.map((pad, idx) => {
                      const dia = pad.padDiameterMm || 1.8;
                      const hole = pad.drillMm ?? (pad.shape === 'rect' ? 0 : 0.9);
                      const isSquare = pad.shape === 'rect' || idx === 0 || pad.pinNumber === 1 || pad.pinNumber === '1';
                      return (
                        <g key={`ds-pad-${pad.pinId}-${idx}`}>
                          {isSquare ? (
                            <rect
                              x={pad.xMm - dia / 2}
                              y={pad.yMm - dia / 2}
                              width={dia}
                              height={dia}
                              fill="#F59E0B"
                              stroke="#D97706"
                              strokeWidth={dia * 0.08}
                            />
                          ) : (
                            <circle
                              cx={pad.xMm}
                              cy={pad.yMm}
                              r={dia / 2}
                              fill="#F59E0B"
                              stroke="#D97706"
                              strokeWidth={dia * 0.08}
                            />
                          )}
                          {hole > 0 && <circle cx={pad.xMm} cy={pad.yMm} r={hole / 2} fill="#031E2A" />}
                          <text
                            x={pad.xMm}
                            y={pad.yMm + dia * 0.18}
                            fill="#031E2A"
                            fontSize={Math.max(0.8, dia * 0.52)}
                            fontFamily="monospace"
                            textAnchor="middle"
                            fontWeight="bold"
                          >
                            {pad.pinNumber}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </section>

            {/* Electrical & Datasheet Ratings Matrix */}
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Electrical, Thermal &amp; Parametric Datasheet Ratings ({mergedRatings.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {mergedRatings.map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-500 font-medium truncate" title={label}>
                      {label}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 text-right shrink-0 max-w-[180px] truncate" title={val}>
                      {val}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Working Principle & In-Circuit Operation */}
            <section className="space-y-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                  Working Principle &amp; In-Circuit Operation
                </h2>
                <span className="text-[11px] font-mono text-emerald-700">
                  {workingInfo.simNote}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {workingInfo.principle}
              </p>
              <div className="rounded-lg border border-emerald-200 bg-white/80 px-3 py-2 text-[11px] font-mono text-slate-700">
                <span className="font-bold text-emerald-800">Pinout Function Map: </span>
                <span>{workingInfo.pinSummary}</span>
              </div>
            </section>

            {/* Terminal Pinout Configuration Table */}
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pin Configuration &amp; Terminal Functions ({entry.pins.length} Pins)
              </h2>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Pin ID</th>
                      <th className="px-4 py-2.5">Signal / Terminal Name</th>
                      <th className="px-4 py-2.5">Electrical Direction</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {entry.pins.map((pin, idx) => (
                      <tr key={`${pin.id}-${idx}`} className="hover:bg-slate-50">
                        <td className="px-4 py-2 text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-2 font-bold text-[#0B1528]">{pin.id}</td>
                        <td className="px-4 py-2 font-semibold text-emerald-700">{pin.name}</td>
                        <td className="px-4 py-2 uppercase text-slate-600">{pin.pinType}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {!isModal && relatedComponents.length > 0 && (
              <section className="space-y-3 border-t border-slate-200 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Related {entry.familyType || cat25.name} Datasheets
                  </h2>
                  <Link
                    href={categoryHref || '/datasheets'}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Browse All {cat25.name} Datasheets
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {relatedComponents.map((rel) => (
                    <Link
                      key={rel.id}
                      href={rel.localDatasheetUrl}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-[#172D4D]/40 hover:bg-white transition-colors block"
                    >
                      <span className="font-mono text-xs font-bold text-[#0B1528] block truncate">
                        {rel.partNumber}
                      </span>
                      <span className="text-[11px] text-slate-600 block truncate">
                        {rel.manufacturer}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 block truncate mt-0.5">
                        {rel.footprint}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
