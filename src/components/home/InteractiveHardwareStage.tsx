'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

type HardwareLayerId = 'pcb' | 'silicon' | 'firmware' | 'cad';

interface HardwareLayerSpec {
  id: HardwareLayerId;
  tab: string;
  title: string;
  layer: string;
  interface: string;
  architecture: string;
  status: string;
}

const HARDWARE_LAYERS: readonly HardwareLayerSpec[] = [
  {
    id: 'pcb',
    tab: '01 PCB',
    title: 'Multi-Layer High-Speed Layout',
    layer: '4-Layer FR4 / Impedance',
    interface: 'USB-C 90Ω Diff · SPI',
    architecture: 'KiCad 8 · DFM Validated',
    status: 'DRC PASS · 0.15MM',
  },
  {
    id: 'silicon',
    tab: '02 SILICON',
    title: 'Mixed-Signal MCU Matrix',
    layer: 'LQFP-48 SoC Die',
    interface: 'SWD · CAN-FD · 12-Bit ADC',
    architecture: 'STM32 Cortex-M / ESP32',
    status: 'PINMUX LOCKED',
  },
  {
    id: 'firmware',
    tab: '03 FIRMWARE',
    title: 'Real-Time Deterministic Bus',
    layer: 'Bare-Metal HAL + RTOS',
    interface: 'DMA Ring Buffer · 24 MHz',
    architecture: 'Zero-Wait ISR Pipeline',
    status: 'SYNC · 18.4 NS JITTER',
  },
  {
    id: 'cad',
    tab: '04 3D CAD',
    title: 'Parametric Enclosure Geometry',
    layer: 'Anodized Al / PETG-CF',
    interface: 'STEP AP214 · Tolerance ±0.1mm',
    architecture: 'Fusion 360 / FreeCAD Mesh',
    status: 'CNC & SLA READY',
  },
];

function PcbSchematicSvg() {
  return (
    <svg
      viewBox="0 0 640 340"
      className="w-full h-full select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Multi-layer PCB differential routing diagram"
    >
      {/* Board boundary & mounting fiducials */}
      <rect x="44" y="28" width="552" height="284" rx="12" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
      <rect x="52" y="36" width="536" height="268" rx="8" stroke="rgba(59,130,246,0.22)" strokeDasharray="4 4" strokeWidth="1" />
      <circle cx="68" cy="52" r="5" stroke="#F59E0B" strokeWidth="1.4" />
      <circle cx="572" cy="52" r="5" stroke="#F59E0B" strokeWidth="1.4" />
      <circle cx="68" cy="288" r="5" stroke="#F59E0B" strokeWidth="1.4" />
      <circle cx="572" cy="288" r="5" stroke="#F59E0B" strokeWidth="1.4" />

      {/* Center BGA / SoC footprint */}
      <rect x="252" y="102" width="136" height="136" rx="6" fill="#0B1220" stroke="#3B82F6" strokeWidth="1.5" />
      <rect x="268" y="118" width="104" height="104" rx="4" fill="#070B14" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
      <text x="320" y="164" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontFamily="monospace" fontWeight="700" letterSpacing="2">
        EI-CORE U1
      </text>
      <text x="320" y="182" textAnchor="middle" fill="#F59E0B" fontSize="9" fontFamily="monospace" letterSpacing="1.5">
        90Ω DIFF BUS
      </text>

      {/* Perimeter BGA breakout pads */}
      {[122, 146, 170, 194, 218].map((y, idx) => (
        <g key={`p-lr-${idx}`}>
          <rect x="242" y={y - 3} width="10" height="6" rx="1" fill="#F59E0B" opacity="0.85" />
          <rect x="388" y={y - 3} width="10" height="6" rx="1" fill="#3B82F6" opacity="0.9" />
        </g>
      ))}
      {[276, 298, 320, 342, 364].map((x, idx) => (
        <g key={`p-tb-${idx}`}>
          <rect x={x - 3} y="92" width="6" height="10" rx="1" fill="#3B82F6" opacity="0.85" />
          <rect x={x - 3} y="238" width="6" height="10" rx="1" fill="#F59E0B" opacity="0.85" />
        </g>
      ))}

      {/* Differential pair routing traces (Electric Blue #3B82F6) */}
      <path d="M398 146 H452 L482 116 H548" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M398 158 H446 L478 126 H548" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
      <path d="M398 194 H466 L496 224 H548" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M276 92 V64 L250 48 H130" stroke="#3B82F6" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M298 92 V70 L272 54 H130" stroke="#3B82F6" strokeWidth="1.75" strokeLinecap="round" strokeOpacity="0.7" />

      {/* Amber Power & Clock Rails (#F59E0B) */}
      <path d="M242 122 H178 L148 92 H94" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M242 170 H164 L132 202 H94" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.85" />
      <path d="M320 248 V276 L354 292 H516" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Copper Vias */}
      {[
        [178, 122, '#F59E0B'],
        [452, 146, '#3B82F6'],
        [466, 194, '#3B82F6'],
        [164, 170, '#F59E0B'],
        [548, 116, '#3B82F6'],
        [548, 126, '#3B82F6'],
        [548, 224, '#3B82F6'],
        [94, 92, '#F59E0B'],
      ].map(([cx, cy, color], idx) => (
        <g key={`via-${idx}`}>
          <circle cx={cx} cy={cy} r="5.5" fill="#05080F" stroke={String(color)} strokeWidth="1.6" />
          <circle cx={cx} cy={cy} r="2" fill={String(color)} />
        </g>
      ))}

      {/* Sub-module headers on left & right */}
      <rect x="76" y="74" width="44" height="36" rx="4" fill="#0B1220" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1" />
      <text x="98" y="96" textAnchor="middle" fill="#F59E0B" fontSize="9" fontFamily="monospace">5V PMIC</text>
      <rect x="520" y="102" width="48" height="44" rx="4" fill="#0B1220" stroke="#3B82F6" strokeOpacity="0.6" strokeWidth="1" />
      <text x="544" y="128" textAnchor="middle" fill="#93C5FD" fontSize="9" fontFamily="monospace">USB-C</text>
    </svg>
  );
}

function SiliconMatrixSvg() {
  return (
    <svg
      viewBox="0 0 640 340"
      className="w-full h-full select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Silicon die and QFP microcontroller pinout architecture"
    >
      {/* Die outline */}
      <rect x="195" y="45" width="250" height="250" rx="14" fill="#0B1220" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
      <rect x="215" y="65" width="210" height="210" rx="8" fill="#070B14" stroke="#3B82F6" strokeOpacity="0.45" strokeWidth="1.2" />
      <circle cx="228" cy="78" r="4" fill="#F59E0B" />

      {/* Internal silicon functional blocks */}
      <rect x="232" y="96" width="84" height="72" rx="4" fill="#0F1B33" stroke="#3B82F6" strokeWidth="1.2" />
      <text x="274" y="128" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace" fontWeight="700">CORTEX-M</text>
      <text x="274" y="144" textAnchor="middle" fill="#60A5FA" fontSize="8.5" fontFamily="monospace">168 MHZ ALU</text>

      <rect x="328" y="96" width="80" height="72" rx="4" fill="#0F1B33" stroke="#F59E0B" strokeOpacity="0.7" strokeWidth="1.2" />
      <text x="368" y="128" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="monospace" fontWeight="700">DMA + SRAM</text>
      <text x="368" y="144" textAnchor="middle" fill="#F59E0B" fontSize="8.5" fontFamily="monospace">ZERO WAIT</text>

      <rect x="232" y="182" width="176" height="72" rx="4" fill="#0A1324" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <text x="320" y="213" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="monospace" fontWeight="700">
        MIXED-SIGNAL PERIPHERAL BUS
      </text>
      <text x="320" y="232" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">
        SPI · I2C · CAN-FD · 12B ADC · PWM
      </text>

      {/* Internal bond interconnects */}
      <path d="M316 132 H328" stroke="#F59E0B" strokeWidth="2" />
      <path d="M274 168 V182" stroke="#3B82F6" strokeWidth="2" />
      <path d="M368 168 V182" stroke="#F59E0B" strokeWidth="2" />

      {/* Perimeter QFP pins & Bus labels */}
      {[84, 110, 136, 162, 188, 214, 240, 266].map((y, idx) => (
        <g key={`qfp-side-${idx}`}>
          <rect x="175" y={y - 4} width="20" height="8" rx="1.5" fill={idx % 3 === 0 ? '#F59E0B' : '#3B82F6'} opacity="0.85" />
          <line x1="120" y1={y} x2="175" y2={y} stroke={idx % 3 === 0 ? '#F59E0B' : '#3B82F6'} strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="445" y={y - 4} width="20" height="8" rx="1.5" fill={idx % 2 === 0 ? '#3B82F6' : '#F59E0B'} opacity="0.85" />
          <line x1="465" y1={y} x2="520" y2={y} stroke={idx % 2 === 0 ? '#3B82F6' : '#F59E0B'} strokeOpacity="0.4" strokeWidth="1.2" />
        </g>
      ))}
      <text x="88" y="138" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="monospace">VDD 3V3</text>
      <text x="88" y="218" textAnchor="middle" fill="#60A5FA" fontSize="9" fontFamily="monospace">SWDIO</text>
      <text x="556" y="140" textAnchor="middle" fill="#60A5FA" fontSize="9" fontFamily="monospace">CAN_TX</text>
      <text x="556" y="218" textAnchor="middle" fill="#F59E0B" fontSize="9" fontFamily="monospace">ADC_IN</text>
    </svg>
  );
}

function FirmwareTimingSvg() {
  const channels = [
    { name: 'CLK  24MHz', color: '#3B82F6', y: 74, path: 'M140 74 H172 V48 H204 V74 H236 V48 H268 V74 H300 V48 H332 V74 H364 V48 H396 V74 H428 V48 H460 V74 H492 V48 H524 V74 H580' },
    { name: 'MOSI TX   ', color: '#F59E0B', y: 142, path: 'M140 142 H190 V116 H254 V142 H284 V116 H350 V142 H412 V116 H476 V142 H580' },
    { name: 'MISO RX   ', color: '#3B82F6', y: 210, path: 'M140 210 H220 V184 H284 V210 H364 V184 H442 V210 H508 V184 H556 V210 H580' },
    { name: 'IRQ / CS_N', color: '#10B981', y: 278, path: 'M140 252 H170 V278 H540 V252 H580' },
  ];

  return (
    <svg
      viewBox="0 0 640 340"
      className="w-full h-full select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Real-time SPI bus logic timing analyzer waveform"
    >
      {/* Vertical timing cursor lines */}
      {[172, 268, 364, 460, 540].map((x) => (
        <line key={`t-${x}`} x1={x} y1="26" x2={x} y2="306" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" strokeWidth="1" />
      ))}

      {/* Active trigger cursor */}
      <line x1="170" y1="24" x2="170" y2="310" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="1.2" />
      <rect x="148" y="14" width="44" height="16" rx="3" fill="#F59E0B" />
      <text x="170" y="25" textAnchor="middle" fill="#05080F" fontSize="8.5" fontFamily="monospace" fontWeight="700">TRIG</text>

      {channels.map((ch) => (
        <g key={ch.name}>
          <rect x="34" y={ch.y - 26} width="94" height="24" rx="4" fill="#0B1220" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <text x="44" y={ch.y - 10} fill={ch.color} fontSize="9.5" fontFamily="monospace" fontWeight="700">
            {ch.name}
          </text>
          <path d={ch.path} stroke={ch.color} strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" />
        </g>
      ))}

      {/* Byte decode callout */}
      <rect x="268" y="106" width="82" height="16" rx="3" fill="#0B1220" stroke="#F59E0B" strokeOpacity="0.5" strokeWidth="1" />
      <text x="309" y="117" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontFamily="monospace">0xA4 DMA_HDR</text>
    </svg>
  );
}

function CadWireframeSvg() {
  return (
    <svg
      viewBox="0 0 640 340"
      className="w-full h-full select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Isometric parametric 3D CAD enclosure wireframe"
    >
      {/* Isometric Base Plate */}
      <polygon points="320,256 500,168 320,80 140,168" fill="#0B1220" fillOpacity="0.6" stroke="#3B82F6" strokeWidth="1.6" />
      <polygon points="320,282 500,194 500,168 320,256" fill="#070B14" stroke="#3B82F6" strokeOpacity="0.7" strokeWidth="1.3" />
      <polygon points="320,282 140,194 140,168 320,256" fill="#09101D" stroke="#3B82F6" strokeOpacity="0.85" strokeWidth="1.3" />

      {/* Elevated Motor Mount Housing Wireframe */}
      <polygon points="320,178 424,126 320,74 216,126" fill="#0F1B33" fillOpacity="0.65" stroke="#F59E0B" strokeWidth="1.8" />
      <polygon points="320,214 424,162 424,126 320,178" stroke="#F59E0B" strokeOpacity="0.75" strokeWidth="1.4" />
      <polygon points="320,214 216,162 216,126 320,178" stroke="#F59E0B" strokeOpacity="0.85" strokeWidth="1.4" />

      {/* Precision Cylindrical Bore Ring */}
      <ellipse cx="320" cy="126" rx="44" ry="22" stroke="#3B82F6" strokeWidth="1.6" strokeDasharray="4 3" />
      <ellipse cx="320" cy="126" rx="22" ry="11" stroke="#F59E0B" strokeWidth="1.8" />
      <line x1="320" y1="62" x2="320" y2="196" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 4" strokeWidth="1" />

      {/* Dimension callout lines */}
      <path d="M500 168 L536 150 M320 282 L356 300" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <line x1="532" y1="152" x2="352" y2="298" stroke="#F59E0B" strokeWidth="1.2" strokeOpacity="0.75" />
      <text x="470" y="252" fill="#FDE68A" fontSize="9.5" fontFamily="monospace" fontWeight="700">128.00 MM ±0.1</text>

      {/* XYZ Origin Triad */}
      <g transform="translate(88, 268)">
        <line x1="0" y1="0" x2="0" y2="-36" stroke="#3B82F6" strokeWidth="1.8" />
        <line x1="0" y1="0" x2="32" y2="14" stroke="#F59E0B" strokeWidth="1.8" />
        <line x1="0" y1="0" x2="-28" y2="14" stroke="#10B981" strokeWidth="1.8" />
        <text x="-3" y="-42" fill="#93C5FD" fontSize="9" fontFamily="monospace">Z</text>
        <text x="36" y="18" fill="#F59E0B" fontSize="9" fontFamily="monospace">X</text>
        <text x="-38" y="18" fill="#34D399" fontSize="9" fontFamily="monospace">Y</text>
      </g>
    </svg>
  );
}

export function InteractiveHardwareStage() {
  const [activeId, setActiveId] = useState<HardwareLayerId>('pcb');
  const activeSpec = HARDWARE_LAYERS.find((l) => l.id === activeId) || HARDWARE_LAYERS[0];

  return (
    <div className="relative w-full min-w-0 rounded-2xl border border-white/15 bg-[#05080F] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] overflow-hidden ring-1 ring-white/5">
      {/* Architectural 1px grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(5,8,15,0.85)_100%)]"
      />

      {/* Corner crosshairs */}
      <span aria-hidden="true" className="pointer-events-none absolute top-11 left-2.5 z-20 font-mono text-xs text-white/30 select-none">+</span>
      <span aria-hidden="true" className="pointer-events-none absolute top-11 right-2.5 z-20 font-mono text-xs text-white/30 select-none">+</span>

      {/* Top console header bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070B14]/95 px-3.5 sm:px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-slate-300 truncate">
            EI-HOUSE // HARDWARE STACK
          </span>
        </div>

        <div role="tablist" aria-label="Hardware engineering architecture layers" className="flex flex-wrap items-center gap-1">
          {HARDWARE_LAYERS.map((layer) => {
            const isActive = layer.id === activeId;
            return (
              <button
                key={layer.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(layer.id)}
                className={cn(
                  'px-2 py-1 rounded font-mono text-[10px] tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#3B82F6]/20 text-white border border-[#3B82F6]/60 shadow-[0_0_12px_rgba(59,130,246,0.25)]'
                    : 'text-slate-400 hover:text-white border border-transparent hover:border-white/10'
                )}
              >
                {layer.tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Display (fixed aspect ratio guarantees CLS = 0) */}
      <div className="relative z-10 w-full aspect-[4/3] sm:aspect-[16/10] overflow-hidden">
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-300',
            activeId === 'pcb' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          )}
        >
          <PcbSchematicSvg />
        </div>
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-300',
            activeId === 'silicon' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          )}
        >
          <SiliconMatrixSvg />
        </div>
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-300',
            activeId === 'firmware' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          )}
        >
          <FirmwareTimingSvg />
        </div>
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-300',
            activeId === 'cad' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          )}
        >
          <CadWireframeSvg />
        </div>
      </div>

      {/* Bottom monospace telemetry readout strip */}
      <div className="relative z-10 border-t border-white/10 bg-[#070B14]/95 px-3.5 sm:px-4 py-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
          <div className="min-w-0">
            <span className="block font-mono text-[9px] tracking-widest uppercase text-slate-500">Layer</span>
            <span className="block font-mono text-[10px] leading-snug text-slate-200 mt-0.5">{activeSpec.layer}</span>
          </div>
          <div className="min-w-0">
            <span className="block font-mono text-[9px] tracking-widest uppercase text-slate-500">Interface</span>
            <span className="block font-mono text-[10px] leading-snug text-sky-300 mt-0.5">{activeSpec.interface}</span>
          </div>
          <div className="min-w-0">
            <span className="block font-mono text-[9px] tracking-widest uppercase text-slate-500">Architecture</span>
            <span className="block font-mono text-[10px] leading-snug text-slate-200 mt-0.5">{activeSpec.architecture}</span>
          </div>
          <div className="min-w-0">
            <span className="block font-mono text-[9px] tracking-widest uppercase text-slate-500">Status</span>
            <span className="block font-mono text-[10px] leading-snug text-[#F59E0B] mt-0.5">{activeSpec.status}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
