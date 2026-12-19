import React from 'react';
import { cn } from '@/lib/utils';

export interface SpecIndexBadgeProps {
  index: number | string;
  label?: string;
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Subtle monospace engineering index tag (`01`, `02`, `03`, ...).
 * Server-safe, zero JS runtime cost.
 */
export function SpecIndexBadge({
  index,
  label,
  variant = 'light',
  className,
}: SpecIndexBadgeProps) {
  const formatted =
    typeof index === 'number' ? String(index).padStart(2, '0') : index;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-[11px] tracking-widest uppercase px-2 py-0.5 rounded',
        variant === 'dark'
          ? 'text-[#F59E0B] bg-white/10 border border-white/15'
          : 'text-[#F59E0B] bg-[#0B1528]/5 border border-[#0B1528]/10',
        className
      )}
    >
      <span>{formatted}</span>
      {label ? <span className={variant === 'dark' ? 'text-slate-300' : 'text-slate-600'}>/ {label}</span> : null}
    </span>
  );
}

const PIPELINE_STAGES = [
  {
    code: '01',
    title: '01 Ideation & Spec',
    spec: 'ARCH · BOM · POWER BUDGET',
    nodeColor: '#1D4ED8',
  },
  {
    code: '02',
    title: '02 Schematic & PCB',
    spec: 'KICAD · DFM · IMPEDANCE',
    nodeColor: '#1D4ED8',
  },
  {
    code: '03',
    title: '03 Prototyping & Firmware',
    spec: 'SMT · STM32/ESP32 · RTOS',
    nodeColor: '#F59E0B',
  },
  {
    code: '04',
    title: '04 Validation & Deploy',
    spec: 'SCOPE · THERMAL · HANDOFF',
    nodeColor: '#10B981',
  },
] as const;

export function HardwarePipelineDiagram({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_12px_36px_-18px_rgba(11,21,40,0.12)]',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-slate-200/70">
        <span className="font-mono text-[11px] tracking-widest uppercase text-[#0B1528] font-semibold">
          Hardware Engineering Pipeline
        </span>
        <span className="font-mono text-[11px] tracking-wider uppercase text-slate-500">
          SPEC → CAD → SILICON → BENCH
        </span>
      </div>

      {/* Desktop horizontal SVG trace bus */}
      <div className="hidden md:block pt-5 pb-2 px-6" aria-hidden="true">
        <svg
          viewBox="0 0 900 28"
          className="w-full h-7 overflow-visible"
          fill="none"
          preserveAspectRatio="none"
        >
          <line
            x1="40"
            y1="14"
            x2="860"
            y2="14"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <line x1="40" y1="14" x2="600" y2="14" stroke="#1D4ED8" strokeWidth="2" strokeOpacity="0.65" />
          <line x1="600" y1="14" x2="860" y2="14" stroke="#F59E0B" strokeWidth="2" strokeOpacity="0.85" />
          <circle cx="40" cy="14" r="5" fill="#1D4ED8" />
          <circle cx="313" cy="14" r="5" fill="#1D4ED8" />
          <circle cx="586" cy="14" r="5" fill="#F59E0B" />
          <circle cx="860" cy="14" r="5" fill="#10B981" />
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-3 md:pt-1">
        {PIPELINE_STAGES.map((stage, idx) => (
          <div
            key={stage.code}
            className="relative flex md:block items-start gap-3.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4"
          >
            {/* Mobile vertical connector indicator */}
            <div className="md:hidden flex flex-col items-center pt-1 shrink-0" aria-hidden="true">
              <span
                className="h-3 w-3 rounded-full ring-4 ring-white"
                style={{ backgroundColor: stage.nodeColor }}
              />
              {idx < PIPELINE_STAGES.length - 1 ? (
                <span className="w-px h-7 bg-slate-300 mt-1.5" />
              ) : null}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <SpecIndexBadge index={stage.code} />
                <svg
                  width="18"
                  height="10"
                  viewBox="0 0 18 10"
                  fill="none"
                  aria-hidden="true"
                  className="hidden md:block shrink-0"
                >
                  <path
                    d="M1 5H15M15 5L11.5 1.5M15 5L11.5 8.5"
                    stroke={stage.nodeColor}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0B1528]">
                {stage.title}
              </h3>
              <p className="font-mono text-[10px] tracking-wider uppercase text-slate-500">
                {stage.spec}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SUPPLY_TIERS = [
  {
    code: '01',
    tier: 'PCB & Silicon',
    spec: 'FR4 · 2-6 LAYER · ARM / RISC-V',
  },
  {
    code: '02',
    tier: 'Embedded Modules',
    spec: 'ESP32 · STM32 · LORA · CAN',
  },
  {
    code: '03',
    tier: 'Lab Instruments',
    spec: 'DSO · BENCH PSU · LOGIC PROBES',
  },
  {
    code: '04',
    tier: 'Partner Fulfillment',
    spec: 'ROBU · QUARTZ · DIGIKEY · MOUSER',
  },
] as const;

export function SupplyChainGridStrip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'bg-[#0B1528] text-white border-y border-white/10',
        className
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10 rounded-xl border border-white/10 bg-white/[0.03]">
          {SUPPLY_TIERS.map((item) => (
            <div key={item.code} className="p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <SpecIndexBadge index={item.code} variant="dark" />
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              </div>
              <p className="font-display text-sm font-bold text-white pt-1">{item.tier}</p>
              <p className="font-mono text-[10px] tracking-wider uppercase text-slate-400">
                {item.spec}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
