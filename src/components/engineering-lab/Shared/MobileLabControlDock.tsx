'use client';

import React, { useState } from 'react';
import {
  Layers,
  Sliders,
  Play,
  Square,
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  Copy,
  Trash2,
  Crosshair,
  ChevronDown,
  ChevronUp,
  Spline,
  MousePointer,
  Maximize2,
} from 'lucide-react';

export interface MobileLabControlDockProps {
  activeMode: string;
  isSimulating: boolean;
  onToggleSimulation?: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
  canRedo?: boolean;
  onRedo?: () => void;
  isBrowserOpen?: boolean;
  onToggleBrowser?: () => void;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  selectedCompId?: string | null;
  selectedWireId?: string | null;
  onRotateComponent?: (id: string) => void;
  onMirrorComponent?: (id: string) => void;
  onDuplicateComponent?: (id: string) => void;
  onDeleteComponent?: (id: string) => void;
  onDeleteWire?: (id: string) => void;
  isQuickProbeOpen?: boolean;
  onToggleQuickProbe?: () => void;
  componentCount?: number;
  toolMode?: 'select' | 'wire' | 'pan' | string;
  onToggleToolMode?: () => void;
  onZoomFit?: () => void;
}

export function MobileLabControlDock({
  activeMode,
  isSimulating,
  onToggleSimulation,
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  isBrowserOpen = false,
  onToggleBrowser,
  isInspectorOpen = false,
  onToggleInspector,
  selectedCompId,
  selectedWireId,
  onRotateComponent,
  onMirrorComponent,
  onDuplicateComponent,
  onDeleteComponent,
  onDeleteWire,
  isQuickProbeOpen = false,
  onToggleQuickProbe,
  componentCount = 0,
  toolMode = 'select',
  onToggleToolMode,
  onZoomFit,
}: MobileLabControlDockProps) {
  const [isMinimized, setIsMinimized] = useState(false);

  const hasSelection = Boolean(selectedCompId || selectedWireId);
  const showSimButton = activeMode !== 'pcb2d' && activeMode !== 'pcb3d' && activeMode !== 'schematicEditor';
  const isWireMode = toolMode === 'wire';

  const handleZoomFitInternal = () => {
    if (onZoomFit) {
      onZoomFit();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ei:lab:zoom-fit'));
    }
  };

  // Floating Minimized FAB pill for mobile screens (< lg: < 1024px)
  if (isMinimized) {
    return (
      <div className="fixed bottom-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:bottom-9 right-3 z-40 flex lg:hidden items-center gap-1.5 bg-[#0B1528]/95 border border-slate-700/90 rounded-full shadow-2xl p-1.5 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
        {onToggleBrowser && (
          <button
            type="button"
            onClick={onToggleBrowser}
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isBrowserOpen
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-900 text-slate-300 hover:text-white'
            }`}
            title="Open Component Library"
            aria-label="Open Component Library"
          >
            <Layers className="w-4 h-4" />
          </button>
        )}

        {showSimButton && onToggleSimulation && (
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center font-bold transition-all shadow-md cursor-pointer ${
              isSimulating
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
            title={isSimulating ? 'Stop Simulation' : 'Run Simulation'}
            aria-label={isSimulating ? 'Stop Simulation' : 'Run Simulation'}
          >
            {isSimulating ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
          title="Expand Mobile Controls Dock"
          aria-label="Expand Mobile Controls Dock"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <nav
      data-testid="mobile-lab-control-dock"
      aria-label="Mobile and Tablet Virtual Lab Interactive Controls"
      className="fixed bottom-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:bottom-9 left-1/2 -translate-x-1/2 z-40 flex lg:hidden items-center gap-1 sm:gap-1.5 bg-[#0B1528]/95 border border-slate-700/90 rounded-2xl shadow-2xl p-1.5 backdrop-blur-md max-w-[calc(100vw-1rem)] overflow-x-auto no-scrollbar touch-scroll select-none animate-in fade-in slide-in-from-bottom-2 duration-150 box-border"
    >
      {/* 1. Component Library Drawer Trigger */}
      {onToggleBrowser && (
        <button
          type="button"
          onClick={onToggleBrowser}
          className={`flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2.5 rounded-xl font-medium text-xs transition-colors shrink-0 cursor-pointer ${
            isBrowserOpen
              ? 'bg-emerald-600 text-white shadow-sm font-semibold'
              : 'bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700/60 active:bg-slate-800'
          }`}
          title="Toggle Component Library (+ Parts)"
          aria-label="Toggle Component Library"
        >
          <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold whitespace-nowrap hidden sm:inline">+ Parts</span>
          {componentCount > 0 && (
            <span className="text-[9px] px-1 py-0 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-mono">
              {componentCount}
            </span>
          )}
        </button>
      )}

      {/* 2. Wire Mode / Tool Mode Toggle for Schematic */}
      {activeMode === 'schematic' && onToggleToolMode && (
        <button
          type="button"
          onClick={onToggleToolMode}
          className={`flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2.5 rounded-xl font-medium text-xs transition-colors shrink-0 cursor-pointer ${
            isWireMode
              ? 'bg-amber-600 text-white shadow-sm font-semibold ring-1 ring-amber-400'
              : 'bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700/60 active:bg-slate-800'
          }`}
          title={isWireMode ? 'Switch to Select Mode (V)' : 'Switch to Wire Mode (W)'}
          aria-label={isWireMode ? 'Wire Mode Active, click to select' : 'Select Mode Active, click to wire'}
        >
          {isWireMode ? (
            <>
              <Spline className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[11px] font-semibold whitespace-nowrap hidden sm:inline">Wire</span>
            </>
          ) : (
            <>
              <MousePointer className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-[11px] font-semibold whitespace-nowrap hidden sm:inline">Select</span>
            </>
          )}
        </button>
      )}

      {/* 3. Properties Inspector Drawer Trigger */}
      {onToggleInspector && (
        <button
          type="button"
          onClick={onToggleInspector}
          className={`flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-2.5 rounded-xl font-medium text-xs transition-colors shrink-0 cursor-pointer ${
            isInspectorOpen
              ? 'bg-sky-600 text-white shadow-sm font-semibold'
              : hasSelection
              ? 'bg-slate-900/90 text-sky-400 border border-sky-600/60 active:bg-slate-800'
              : 'bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700/60 active:bg-slate-800'
          }`}
          title="Toggle Properties Inspector (Inspect)"
          aria-label="Toggle Properties Inspector"
        >
          <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-[11px] whitespace-nowrap hidden sm:inline">Inspect</span>
        </button>
      )}

      <div className="w-px h-6 bg-slate-700/80 mx-0.5 shrink-0" />

      {/* 4. Contextual Action Cluster: If component/wire is selected, show immediate mobile actions */}
      {hasSelection ? (
        <div className="flex items-center gap-1 shrink-0 bg-slate-900/80 rounded-xl p-0.5 border border-cyan-500/40">
          {selectedCompId && onRotateComponent && (
            <button
              type="button"
              onClick={() => onRotateComponent(selectedCompId)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-emerald-400 active:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Rotate 90°"
              aria-label="Rotate Selected Component 90 Degrees"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          )}

          {selectedCompId && onMirrorComponent && (
            <button
              type="button"
              onClick={() => onMirrorComponent(selectedCompId)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-cyan-400 active:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Mirror / Flip"
              aria-label="Mirror Selected Component"
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>
          )}

          {selectedCompId && onDuplicateComponent && (
            <button
              type="button"
              onClick={() => onDuplicateComponent(selectedCompId)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-amber-400 active:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Duplicate"
              aria-label="Duplicate Selected Component"
            >
              <Copy className="w-4 h-4" />
            </button>
          )}

          {selectedCompId && onDeleteComponent && (
            <button
              type="button"
              onClick={() => onDeleteComponent(selectedCompId)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-rose-400 hover:text-rose-300 active:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
              title="Delete Component"
              aria-label="Delete Selected Component"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          {selectedWireId && !selectedCompId && onDeleteWire && (
            <button
              type="button"
              onClick={() => onDeleteWire(selectedWireId)}
              className="min-w-[44px] min-h-[44px] px-2 flex items-center justify-center gap-1 text-rose-400 hover:text-rose-300 active:bg-rose-950/60 rounded-lg transition-colors cursor-pointer text-xs"
              title="Delete Wire"
              aria-label="Delete Selected Wire"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Del Wire</span>
            </button>
          )}
        </div>
      ) : (
        /* If no selection, show Undo, Redo, Zoom Fit, and Quick-Probe */
        <div className="flex items-center gap-1 shrink-0">
          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-colors ${
                canUndo
                  ? 'text-slate-200 hover:text-white active:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 opacity-40 cursor-not-allowed'
              }`}
              title="Undo"
              aria-label="Undo Last Action"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {onRedo && (
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-colors ${
                canRedo
                  ? 'text-slate-200 hover:text-white active:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 opacity-40 cursor-not-allowed'
              }`}
              title="Redo"
              aria-label="Redo Last Action"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          )}

          {/* Fit / Zoom Reset Tool */}
          <button
            type="button"
            onClick={handleZoomFitInternal}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-300 hover:text-white active:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Zoom to Fit Canvas (F)"
            aria-label="Zoom to Fit Canvas"
          >
            <Maximize2 className="w-4 h-4 text-teal-400" />
          </button>

          {onToggleQuickProbe && (
            <button
              type="button"
              onClick={onToggleQuickProbe}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center gap-1 px-2 rounded-lg text-xs font-mono transition-colors shrink-0 cursor-pointer ${
                isQuickProbeOpen
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'text-cyan-400 hover:text-cyan-300 hover:bg-slate-800/80 border border-cyan-800/50'
              }`}
              title="Toggle Live Quick Probe"
              aria-label="Toggle Quick Probe Overlay"
            >
              <Crosshair className="w-4 h-4" />
              <span className="hidden sm:inline text-[11px]">Probe</span>
            </button>
          )}
        </div>
      )}

      {/* 5. Master Run / Stop Button */}
      {showSimButton && onToggleSimulation && (
        <>
          <div className="w-px h-6 bg-slate-700/80 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`flex items-center justify-center gap-1.5 min-w-[56px] min-h-[44px] px-3.5 rounded-xl font-bold text-xs shadow-md transition-all shrink-0 whitespace-nowrap active:scale-95 cursor-pointer ${
              isSimulating
                ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
            title="Toggle Live Circuit Simulation (Spacebar)"
            aria-label={isSimulating ? 'Stop Circuit Simulation' : 'Run Circuit Simulation'}
          >
            {isSimulating ? (
              <>
                <Square className="w-4 h-4 fill-current shrink-0" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Run</span>
              </>
            )}
          </button>
        </>
      )}

      {/* 6. Minimize Dock Button */}
      <button
        type="button"
        onClick={() => setIsMinimized(true)}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-200 active:bg-slate-800 rounded-lg transition-colors ml-0.5 shrink-0 cursor-pointer"
        title="Minimize Mobile Controls"
        aria-label="Minimize Mobile Controls Dock"
      >
        <ChevronDown className="w-4 h-4" />
      </button>
    </nav>
  );
}
