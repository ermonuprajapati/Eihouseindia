'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import {
  EngineeringProject,
  WorkspaceMode,
  CircuitComponent,
  CircuitWire,
  GuidedExperiment,
  SimulationWaveformPoint,
  WireInteractionMode,
} from '@/modules/engineering-lab/types';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { CircuitSolver, SolverStepResult } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { VirtualMcuRuntime, GpioState, VirtualSpiDevice } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import { TARGET_BOARDS } from '@/modules/engineering-lab/embedded-engine/board-definitions';
import { FirmwareCompiler } from '@/modules/engineering-lab/embedded-engine/firmware-compiler';
import { sharedRfAirLink, syncLiveRfAndSpiPeripherals } from '@/modules/engineering-lab/embedded-engine/rf-air-link';
import { unlockBuzzerAudio, syncBuzzerAudio, stopAllBuzzerAudio } from '@/modules/engineering-lab/audio/buzzer-audio';
import { PcbGenerator, isVirtualSchematicSymbol } from '@/modules/engineering-lab/pcb-engine/pcb-generator';
import { autoAnnotateComponents } from '@/modules/engineering-lab/circuit-engine/schematic-erc';

import { LabHeader, ExportFormat } from './Header/LabHeader';
import { SchematicCanvas } from './Canvas/SchematicCanvas';
import { LabStatusBar } from './StatusBar/LabStatusBar';
import { MobileLabControlDock } from './Shared/MobileLabControlDock';
import { toast } from 'sonner';
import { RefreshCw, Crosshair, Send, Radio, X, RotateCcw, ShieldAlert } from 'lucide-react';

const ComponentBrowser = dynamic(
  () => import('./Panels/ComponentBrowser').then((m) => m.ComponentBrowser),
  { ssr: false }
);

const PropertiesInspector = dynamic(
  () => import('./Panels/PropertiesInspector').then((m) => m.PropertiesInspector),
  { ssr: false }
);

const QuickProbeOverlay = dynamic(
  () => import('./Panels/VirtualInstruments/QuickProbeOverlay').then((m) => m.QuickProbeOverlay),
  { ssr: false }
);
import {
  parseEihouseProject,
  safeParseProjectJson,
} from '@/modules/engineering-lab/utils/export-helpers';
import type { UniversalExportFormat } from '@/modules/engineering-lab/export-engine/universal-exporter';
import { useLabAuthGuard } from '@/hooks/useLabAuthGuard';
import { LabAuthModal } from './Shared/LabAuthModal';
import {
  saveUserExplicitProject,
  loadUserExplicitProject,
  clearUserExplicitProject,
  isUnmodifiedStarter555Snapshot,
} from '@/modules/engineering-lab/utils/storage-persistence';

// DYNAMIC LAZY-LOADING OF HEAVY MODULES FOR SECTION 12 PERFORMANCE OPTIMIZATION
const PcbView = dynamic(
  () => import('./Panels/PcbView').then((m) => m.PcbView),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#070D18] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-emerald-400" />
        Initializing 2D/3D PCB CAD Engine...
      </div>
    ),
  }
);

const FirmwareEditor = dynamic(
  () => import('./Panels/FirmwareEditor').then((m) => m.FirmwareEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#070D18] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-purple-400" />
        Loading Firmware Development Environment & Toolchain...
      </div>
    ),
  }
);

const InstrumentPanel = dynamic(
  () => import('./Panels/InstrumentPanel').then((m) => m.InstrumentPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#070D18] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-sky-400" />
        Loading Virtual Instruments Bench...
      </div>
    ),
  }
);

const CalculatorsPanel = dynamic(
  () => import('./Panels/CalculatorsPanel').then((m) => m.CalculatorsPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#070D18] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-amber-400" />
        Loading Engineering Calculators...
      </div>
    ),
  }
);

const Virtual3dStudio = dynamic(
  () => import('./Panels/Virtual3dStudio').then((m) => m.Virtual3dStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#060B14] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-emerald-400" />
        Launching 3D Virtual Electronics Studio...
      </div>
    ),
  }
);

const LabExperimentsModal = dynamic(
  () => import('./Panels/LabExperimentsModal').then((m) => m.LabExperimentsModal),
  { ssr: false }
);

const CommunityProjectsModal = dynamic(
  () => import('./Panels/CommunityProjectsModal').then((m) => m.CommunityProjectsModal),
  { ssr: false }
);

const ShareProjectModal = dynamic(
  () => import('./Panels/ShareProjectModal').then((m) => m.ShareProjectModal),
  { ssr: false }
);

const SchematicEditorPanel = dynamic(
  () => import('./Panels/SchematicEditorPanel').then((m) => m.SchematicEditorPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center bg-[#060B14] text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-cyan-400" />
        Loading Professional Schematic Editor...
      </div>
    ),
  }
);

const TAB_PARAM_MAP: Record<string, WorkspaceMode> = {
  'schematic': 'schematic',
  '3d-studio': 'virtual3d',
  'virtual3d': 'virtual3d',
  'studio3d': 'virtual3d',
  'schematic-editor': 'schematicEditor',
  'schematicEditor': 'schematicEditor',
  'instruments': 'instruments',
  'pcb-2d': 'pcb2d',
  'pcb2d': 'pcb2d',
  'pcb-3d': 'pcb3d',
  'pcb3d': 'pcb3d',
  'mcu': 'firmware',
  'firmware': 'firmware',
  'calculators': 'calculators',
  'experiments': 'schematic',
};

const MODE_TO_PARAM: Record<WorkspaceMode, string> = {
  'schematic': 'schematic',
  'virtual3d': '3d-studio',
  'studio3d': '3d-studio',
  'schematicEditor': 'schematic-editor',
  'instruments': 'instruments',
  'pcb2d': 'pcb-2d',
  'pcb3d': 'pcb-3d',
  'firmware': 'mcu',
  'mcu': 'mcu',
  'calculators': 'calculators',
  'experiments': 'experiments',
  'simulation': 'schematic',
};

function areGpioStatesEqual(
  a: Record<string | number, GpioState> | undefined,
  b: Record<string | number, GpioState>
): boolean {
  if (a === b) return true;
  if (!a) return Object.keys(b).length === 0;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysB) {
    const va = a[k];
    const vb = b[k];
    if (!va) return false;
    if (
      va.mode !== vb.mode ||
      va.value !== vb.value ||
      va.analogVal !== vb.analogVal ||
      va.servoAngle !== vb.servoAngle ||
      va.servoPulseUs !== vb.servoPulseUs ||
      va.toneHz !== vb.toneHz
    ) {
      return false;
    }
  }
  return true;
}

export function EngineeringLabApp() {
  const {
    isAuthenticated,
    userId: currentUserId,
    authModalOpen,
    pendingActionLabel,
    openAuthModal,
    closeAuthModal,
    completeAuthModal,
    guardAction,
    requireAuthForAction,
    wasTriggeredByModal,
  } = useLabAuthGuard();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  const initialUserIdRef = useRef<string | null>(currentUserId);
  const loadedFromExternalRef = useRef(false);

  // Project State
  const [project, setProject] = useState<EngineeringProject>(TEMPLATE_555_ASTABLE);
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('schematic');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showResetWorkspaceModal, setShowResetWorkspaceModal] = useState(false);
  const [showExternalFirmwareModal, setShowExternalFirmwareModal] = useState(false);
  const hasEditedWorkspaceRef = useRef(false);

  // Synchronized Project Ref to prevent stale closures in history/save
  const projectRef = useRef<EngineeringProject>(project);
  useEffect(() => {
    projectRef.current = project;
  }, [project]);
  const activeModeRef = useRef<WorkspaceMode>(activeMode);
  activeModeRef.current = activeMode;

  // Per-User Account Switch Detection & Memory Cleanup (Strict Multi-User Isolation)
  useEffect(() => {
    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentUserId;
      return;
    }
    if (prevUserIdRef.current !== currentUserId) {
      const previousUserId = prevUserIdRef.current;
      prevUserIdRef.current = currentUserId;

      // Guest -> Authenticated upgrade inside LabAuthModal (or while viewing external shared circuit):
      // preserve active in-memory circuit unless user was still untouched on starter template with no URL load.
      if (previousUserId === null && currentUserId !== null) {
        if (!loadedFromExternalRef.current && !hasUnsavedChanges && !wasTriggeredByModal()) {
          const savedUserProject = loadUserExplicitProject(currentUserId);
          if (savedUserProject) {
            setProject(savedUserProject);
            toast.success(`Restored saved workspace: "${savedUserProject.title}"`, { duration: 2500 });
          }
        }
        return;
      }

      // Account switch (uidA -> uidB) or explicit sign-out (uidA -> null)
      const savedUserProject = loadUserExplicitProject(currentUserId);
      if (savedUserProject) {
        setProject(savedUserProject);
        toast.info(`Switched to user workspace: "${savedUserProject.title}"`);
      } else {
        setProject(TEMPLATE_555_ASTABLE);
        toast.info('Switched account: loaded fresh default NE555 circuit');
      }
      hasEditedWorkspaceRef.current = false;
      setHasUnsavedChanges(false);
      setSelectedCompId(null);
      setSelectedWireId(null);
      solverRef.current.reset();
      mcuRef.current.resetGpio();
    }
  }, [currentUserId, hasUnsavedChanges, wasTriggeredByModal]);

  // Synchronize Tab with URL query parameter and localStorage
  const handleModeChange = useCallback((newMode: WorkspaceMode) => {
    const normalizedMode: WorkspaceMode =
      newMode === 'studio3d' ? 'virtual3d' :
      newMode === 'mcu' ? 'firmware' : newMode;

    // When returning from MCU IDE to live Schematic / 3D Studio with simulation already active,
    // auto-compile & run user-edited firmware so valid sketches immediately produce output.
    const curProj = projectRef.current;
    const hasMcuInCircuit = curProj.components.some(
      (c) =>
        c.type.startsWith('ARDUINO_') ||
        c.type.startsWith('ESP32') ||
        c.type.startsWith('STM32') ||
        c.type.startsWith('RASPBERRY_PI') ||
        c.type === 'ESP8266_NODEMCU' ||
        c.type === 'MCU_ARDUINO_UNO' ||
        c.type.includes('MCU')
    );
    if (
      activeModeRef.current === 'firmware' &&
      normalizedMode !== 'firmware' &&
      isSimulatingRef.current &&
      !isFaultLockedRef.current &&
      hasMcuInCircuit &&
      !curProj.firmware.isRunning &&
      hasEditedFirmwareRef.current
    ) {
      const strippedCode = (curProj.firmware.code || '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')
        .replace(/void\s+(?:setup|loop)\s*\(\s*\)\s*\{\s*\}/g, '')
        .trim();
      if (strippedCode.length > 0) {
        const boardSpec = TARGET_BOARDS.find((b) => b.id === curProj.firmware.boardId) || TARGET_BOARDS[0];
        const files =
          curProj.firmware.projectFiles && curProj.firmware.projectFiles.length > 0
            ? curProj.firmware.projectFiles
            : [{ name: 'sketch.ino', content: curProj.firmware.code || '' }];
        const compileRes = FirmwareCompiler.compile(boardSpec, files);
        if (compileRes.success) {
          hasEditedFirmwareRef.current = false;
          mcuRef.current.resetGpio();
          setProject((prev) => ({
            ...prev,
            firmware: {
              ...prev.firmware,
              compiledOutput: compileRes.output || prev.firmware.compiledOutput,
              isRunning: true,
            },
          }));
        }
      }
    }

    setActiveMode(normalizedMode);

    if (newMode === 'pcb2d' || newMode === 'pcb3d') {
      setProject((prev) => {
        if (!prev.pcb) {
          const updatedPcb = PcbGenerator.generatePcbFromSchematic(
            prev.components,
            prev.wires,
            80,
            60
          );
          return { ...prev, pcb: updatedPcb };
        }
        // Preserve 2D edits (custom boardShape, dimensions, cutouts, placements):
        // only regenerate if schematic physical components genuinely changed
        const schematicRealCompIds = new Set(
          prev.components
            .filter((c) => !isVirtualSchematicSymbol(c.type))
            .map((c) => c.id)
        );
        const pcbCompIds = new Set(
          (prev.pcb.components || [])
            .filter((c) => !isVirtualSchematicSymbol(c.type))
            .map((c) => c.componentId)
        );
        const idsMatch =
          schematicRealCompIds.size === pcbCompIds.size &&
          [...schematicRealCompIds].every((id) => pcbCompIds.has(id));

        const hasMissingInitialTracks =
          prev.wires.length > 0 &&
          schematicRealCompIds.size >= 2 &&
          (!prev.pcb.tracks || prev.pcb.tracks.length === 0) &&
          !prev.pcb.boardShape &&
          !(prev.pcb.components || []).some((c) => c.isCustomMoved);

        if (!idsMatch || hasMissingInitialTracks) {
          const updatedPcb = PcbGenerator.generatePcbFromSchematic(
            prev.components,
            prev.wires,
            prev.pcb.widthMm || 80,
            prev.pcb.heightMm || 60,
            prev.pcb
          );
          return { ...prev, pcb: updatedPcb };
        }
        return prev;
      });
    }
    if (typeof window !== 'undefined') {
      const slug = MODE_TO_PARAM[newMode] || newMode;
      try {
        localStorage.setItem('ei_lab_active_tab', slug);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', slug);
        window.history.replaceState(null, '', url.toString());
      } catch {}
    }
  }, []);

  // Undo / Redo Stacks (Capped at 50 steps) with StrictMode-safe refs
  const [undoStack, setUndoStack] = useState<EngineeringProject[]>([]);
  const [redoStack, setRedoStack] = useState<EngineeringProject[]>([]);
  const undoStackRef = useRef<EngineeringProject[]>([]);
  const redoStackRef = useRef<EngineeringProject[]>([]);

  // Selection
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const selectedWireIdRef = useRef<string | null>(selectedWireId);
  selectedWireIdRef.current = selectedWireId;

  // SECTION 11: WORKSPACE PERSISTENCE & LAYOUT PREFERENCES
  const [isBrowserOpen, setIsBrowserOpen] = useState(true);
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [browserWidth, setBrowserWidth] = useState(288);
  const [inspectorWidth, setInspectorWidth] = useState(320);
  const [isExperimentsModalOpen, setIsExperimentsModalOpen] = useState(false);
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isQuickProbeOpen, setIsQuickProbeOpen] = useState(false);
  const [schematicToolMode, setSchematicToolMode] = useState<WireInteractionMode>('select');

  // Load layout preferences, sync active tab, and restore saved project from localStorage on mount
  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('ei_house_virtual3d_project') !== null) {
        localStorage.removeItem('ei_house_virtual3d_project');
      }
      const saved = localStorage.getItem('ei_lab_workspace_layout_prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.isBrowserOpen === 'boolean') setIsBrowserOpen(parsed.isBrowserOpen);
        if (typeof parsed.isInspectorOpen === 'boolean') setIsInspectorOpen(parsed.isInspectorOpen);
        if (typeof parsed.browserWidth === 'number' && parsed.browserWidth >= 200) setBrowserWidth(parsed.browserWidth);
        if (typeof parsed.inspectorWidth === 'number' && parsed.inspectorWidth >= 200) setInspectorWidth(parsed.inspectorWidth);
      }

      // Responsive auto-collapse on screens < 1024px (Mobile, Tablet, Laptop mini)
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setIsBrowserOpen(false);
        setIsInspectorOpen(false);
      }

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const queryTab = params.get('tab');
        const savedTab = localStorage.getItem('ei_lab_active_tab');
        const targetTab = queryTab || savedTab;

        // Restore exact tab from URL query or localStorage (zero forced redirect to Schematic)
        if (targetTab && TAB_PARAM_MAP[targetTab]) {
          const mode = TAB_PARAM_MAP[targetTab];
          setActiveMode(mode);
          if (targetTab === 'experiments') {
            setIsExperimentsModalOpen(true);
          }
          const currentSlug = MODE_TO_PARAM[mode] || mode;
          if (!queryTab) {
            params.set('tab', currentSlug);
            window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
          }
        }

        const shareParam = params.get('share') || params.get('data');
        const loadId = params.get('load') || params.get('project');

        const loadExternalProject = (extProj: EngineeringProject, label: string) => {
          loadedFromExternalRef.current = true;
          hasEditedWorkspaceRef.current = false;
          setHasUnsavedChanges(false);
          const hasUntrustedFirmware =
            typeof extProj.firmware?.code === 'string' &&
            extProj.firmware.code.trim().length > 0;
          if (hasUntrustedFirmware) {
            mcuRef.current.pause();
            setIsSimulating(false);
            setProject({
              ...extProj,
              firmware: {
                ...extProj.firmware,
                isRunning: false,
              },
            });
            setShowExternalFirmwareModal(true);
            toast.info(`${label} (simulation paused pending firmware review)`);
          } else {
            setProject(extProj);
            toast.success(label);
          }
        };

        // Check if direct share payload is in URL
        if (shareParam) {
          try {
            let jsonStr = '';
            try {
              jsonStr = decodeURIComponent(escape(atob(shareParam)));
            } catch {
              jsonStr = decodeURIComponent(shareParam);
            }
            const decoded = safeParseProjectJson(jsonStr);
            if (decoded && Array.isArray(decoded.components) && Array.isArray(decoded.wires)) {
              loadExternalProject(decoded, `Loaded shared project "${decoded.title}"`);
              return;
            }
          } catch {
            console.warn('Could not parse share payload from URL');
          }
        }

        // Check if project ID is provided in URL
        if (loadId) {
          loadedFromExternalRef.current = true;
          const raw = localStorage.getItem(`ei_lab_${loadId}`);
          if (raw) {
            const parsedProject = safeParseProjectJson(raw);
            if (parsedProject && Array.isArray(parsedProject.components) && Array.isArray(parsedProject.wires)) {
              loadExternalProject(parsedProject, `Loaded project "${parsedProject.title}"`);
              return;
            }
          }

          // Fetch from cloud API if not in local storage
          fetch(`/api/engineering-lab/projects?id=${encodeURIComponent(loadId)}`)
            .then((r) => r.json())
            .then((res) => {
              if (res.project && Array.isArray(res.project.components)) {
                const validated = safeParseProjectJson(JSON.stringify(res.project));
                if (validated) {
                  loadExternalProject(validated, `Loaded community project "${validated.title}"`);
                }
              }
            })
            .catch(() => {});
          return;
        }

        // Explicit-Save Hydration with Strict Multi-User Isolation
        // If neither shareParam nor loadId, hydrate from the last explicitly saved project for this user
        const savedActive = loadUserExplicitProject(initialUserIdRef.current);
        if (savedActive) {
          setProject(savedActive);
          hasEditedWorkspaceRef.current = false;
          setHasUnsavedChanges(false);
          toast.success(`Restored saved workspace: "${savedActive.title}"`, { duration: 2500 });
        } else {
          // If never saved or guest, ensure pristine starter presentation circuit
          setProject(TEMPLATE_555_ASTABLE);
          hasEditedWorkspaceRef.current = false;
          setHasUnsavedChanges(false);
        }
      }
    } catch {}
  }, []); // Run initial URL/storage hydration once on mount; account changes handled above

  // Debounce layout preference persistence so resize drag does not flush localStorage on every mousemove
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          'ei_lab_workspace_layout_prefs',
          JSON.stringify({ isBrowserOpen, isInspectorOpen, browserWidth, inspectorWidth })
        );
      } catch {}
    }, 250);
    return () => window.clearTimeout(timer);
  }, [isBrowserOpen, isInspectorOpen, browserWidth, inspectorWidth]);

  // Reset workspace layout
  const handleResetLayout = () => {
    setIsBrowserOpen(true);
    setIsInspectorOpen(true);
    setBrowserWidth(288);
    setInspectorWidth(320);
    try {
      localStorage.removeItem('ei_lab_workspace_layout_prefs');
    } catch {}
    toast.success('Workspace layout reset to defaults');
  };

  // Simulation State
  const rfSpiAdaptersRef = useRef<Map<string, VirtualSpiDevice>>(new Map());
  const [isSimulating, setIsSimulating] = useState(true);
  const isSimulatingRef = useRef(isSimulating);
  isSimulatingRef.current = isSimulating;
  const [simTime, setSimTime] = useState(0);
  const [simStates, setSimStates] = useState<SolverStepResult['componentStates']>({});
  const [wireCurrents, setWireCurrents] = useState<Record<string, number>>({});
  const [waveformData, setWaveformData] = useState<Record<string, SimulationWaveformPoint[]>>({});
  const [activeFaults, setActiveFaults] = useState<SolverStepResult['faults']>([]);
  const activeFaultsCountRef = useRef(0);
  activeFaultsCountRef.current = activeFaults?.length ?? 0;
  const [isFaultLocked, setIsFaultLocked] = useState(false);

  // Schematic Editor Interactive Placement Ghost State
  const [editorPlacingComponent, setEditorPlacingComponent] = useState<CircuitComponent | null>(null);

  // Firmware & MCU State
  const [isFlashing, setIsFlashing] = useState(false);
  const [quickSerialInput, setQuickSerialInput] = useState('');
  const [isQuickSerialOpen, setIsQuickSerialOpen] = useState(true);
  const [serialLedState, setSerialLedState] = useState<{ txActive: boolean; rxActive: boolean }>({
    txActive: false,
    rxActive: false,
  });
  const lastTxRxRef = useRef<{ txActive: boolean; rxActive: boolean }>({
    txActive: false,
    rxActive: false,
  });

  // Engines & References
  const solverRef = useRef<CircuitSolver>(new CircuitSolver());
  const mcuRef = useRef<VirtualMcuRuntime>(new VirtualMcuRuntime());
  const firmwareRef = useRef(project.firmware);
  const hasEditedFirmwareRef = useRef(false);
  const notifiedFaultsRef = useRef<Set<string>>(new Set());
  const isFaultLockedRef = useRef(false);

  useEffect(() => {
    firmwareRef.current = project.firmware;
  }, [project.firmware]);

  const clearStaleFaultLock = useCallback((stripComponentFaults: boolean = false) => {
    isFaultLockedRef.current = false;
    setIsFaultLocked(false);
    solverRef.current.reset();
    mcuRef.current.resume();
    notifiedFaultsRef.current.clear();
    setActiveFaults([]);
    setWireCurrents({});
    setSimStates((prevStates) => {
      const resetStates = { ...prevStates };
      Object.keys(resetStates).forEach((k) => {
        if (resetStates[k]) {
          resetStates[k] = {
            ...resetStates[k],
            voltage: 0,
            current: 0,
            on: false,
            brightness: 0,
            onRed: false,
            onGreen: false,
            onBlue: false,
            status: 'NORMAL',
            faultState: 'NORMAL',
            burned: false,
            isBurnedOut: false,
            thermalStress: 0,
            fault: undefined,
          };
        }
      });
      return resetStates;
    });
    if (stripComponentFaults) {
      setProject((prev) => ({
        ...prev,
        components: prev.components.map((c) => {
          if (!c.state) return c;
          return {
            ...c,
            state: {
              ...c.state,
              faultState: 'NORMAL',
              status: 'NORMAL',
              burned: false,
              isBurnedOut: false,
              thermalStress: 0,
              fault: undefined,
            },
          };
        }),
      }));
    }
  }, []);

  // Reset all component electrical faults, burned states, and unlock MCU/simulation
  const handleResetFaults = useCallback(() => {
    clearStaleFaultLock(true);
    setIsSimulating(true);
    toast.success('Faults cleared & circuit components restored to normal');
  }, [clearStaleFaultLock]);

  // Toggle simulation with fault-latch protection (must Reset & fix circuit before re-running after burnout/overload)
  const handleToggleSimulation = useCallback(() => {
    if (!isSimulating && isFaultLockedRef.current) {
      toast.error('Fault latched! Fix the circuit overload/error and click "Reset & Unlock" before restarting.', {
        action: { label: 'Reset & Unlock', onClick: handleResetFaults },
      });
      return;
    }
    setIsSimulating((prev) => {
      const next = !prev;
      if (next) {
        unlockBuzzerAudio();
        // Automatically reset faultState, isBurnedOut, thermalStress & unlock MCU on simulation restart
        isFaultLockedRef.current = false;
        setIsFaultLocked(false);
        solverRef.current.resetBurntComponents();
        mcuRef.current.resume();
        notifiedFaultsRef.current.clear();
        setActiveFaults([]);
        setSimStates((prevStates) => {
          const resetStates = { ...prevStates };
          Object.keys(resetStates).forEach((k) => {
            if (resetStates[k]) {
              resetStates[k] = {
                ...resetStates[k],
                status: 'NORMAL',
                faultState: 'NORMAL',
                burned: false,
                isBurnedOut: false,
                thermalStress: 0,
                fault: undefined,
              };
            }
          });
          return resetStates;
        });
        setProject((prev) => {
          const hasMcuInCircuit = prev.components.some(
            (c) =>
              c.type.startsWith('ARDUINO_') ||
              c.type.startsWith('ESP32') ||
              c.type.startsWith('STM32') ||
              c.type.startsWith('RASPBERRY_PI') ||
              c.type === 'ESP8266_NODEMCU' ||
              c.type === 'MCU_ARDUINO_UNO' ||
              c.type.includes('MCU')
          );
          const strippedFirmwareCode = (prev.firmware.code || '')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\/\/[^\n]*/g, '')
            .replace(/void\s+(?:setup|loop)\s*\(\s*\)\s*\{\s*\}/g, '')
            .trim();
          const shouldAutoStartFirmware = Boolean(
            hasMcuInCircuit && !prev.firmware.isRunning && strippedFirmwareCode.length > 0
          );
          if (shouldAutoStartFirmware || prev.firmware.isRunning) {
            mcuRef.current.resetGpio();
          }
          return {
            ...prev,
            ...(shouldAutoStartFirmware ? { firmware: { ...prev.firmware, isRunning: true } } : {}),
            components: prev.components.map((c) => {
              if (!c.state) return c;
              return {
                ...c,
                state: {
                  ...c.state,
                  faultState: 'NORMAL',
                  status: 'NORMAL',
                  burned: false,
                  isBurnedOut: false,
                  thermalStress: 0,
                  fault: undefined,
                },
              };
            }),
          };
        });
      } else {
        // Complete turn-OFF reset on Stop simulation: zero voltage, current, brightness, and ON states
        setSimStates((prevStates) => {
          const resetStates = { ...prevStates };
          Object.keys(resetStates).forEach((k) => {
            if (resetStates[k]) {
              resetStates[k] = {
                ...resetStates[k],
                voltage: 0,
                current: 0,
                on: false,
                brightness: 0,
              };
            }
          });
          return resetStates;
        });
      }
      return next;
    });
  }, [isSimulating, handleResetFaults]);

  // Save current project state to Undo stack before changes (capped at 50 steps)
  const recordHistory = useCallback(() => {
    const snapshot = JSON.parse(JSON.stringify(projectRef.current)) as EngineeringProject;
    const nextUndo = [...undoStackRef.current.slice(-49), snapshot];
    undoStackRef.current = nextUndo;
    redoStackRef.current = [];
    setUndoStack(nextUndo);
    setRedoStack([]);
    hasEditedWorkspaceRef.current = true;
    setHasUnsavedChanges(true);
  }, []);

  // Reliable Undo action (StrictMode-pure, auto-recovers fault/burn latch when reverting faulty circuit edits)
  const handleUndo = useCallback(() => {
    if (!isAuthenticated) {
      requireAuthForAction('undo circuit edits');
      return;
    }
    const prevUndo = undoStackRef.current;
    if (prevUndo.length === 0) return;
    const previous = prevUndo[prevUndo.length - 1];
    const newUndo = prevUndo.slice(0, prevUndo.length - 1);
    const currentClone = JSON.parse(JSON.stringify(projectRef.current)) as EngineeringProject;
    const newRedo = [...redoStackRef.current.slice(-49), currentClone];

    undoStackRef.current = newUndo;
    redoStackRef.current = newRedo;
    setUndoStack(newUndo);
    setRedoStack(newRedo);

    const sanitizedPrev: EngineeringProject = {
      ...previous,
      components: previous.components.map((c) =>
        c.state
          ? {
              ...c,
              state: {
                ...c.state,
                faultState: 'NORMAL',
                status: 'NORMAL',
                burned: false,
                isBurnedOut: false,
                thermalStress: 0,
                fault: undefined,
              },
            }
          : c
      ),
    };
    projectRef.current = sanitizedPrev;
    setProject(sanitizedPrev);
    solverRef.current.resetBurntComponents();
    if (isFaultLockedRef.current || notifiedFaultsRef.current.size > 0) {
      clearStaleFaultLock(false);
      setIsSimulating(true);
    }
    setHasUnsavedChanges(true);
    setSelectedCompId(null);
    setSelectedWireId(null);
    toast.info('Reverted previous change (Undo)');
  }, [clearStaleFaultLock, isAuthenticated, requireAuthForAction]);

  // Reliable Redo action (StrictMode-pure, syncs fault recovery state cleanly)
  const handleRedo = useCallback(() => {
    if (!isAuthenticated) {
      requireAuthForAction('redo circuit edits');
      return;
    }
    const prevRedo = redoStackRef.current;
    if (prevRedo.length === 0) return;
    const next = prevRedo[prevRedo.length - 1];
    const newRedo = prevRedo.slice(0, prevRedo.length - 1);
    const currentClone = JSON.parse(JSON.stringify(projectRef.current)) as EngineeringProject;
    const newUndo = [...undoStackRef.current.slice(-49), currentClone];

    redoStackRef.current = newRedo;
    undoStackRef.current = newUndo;
    setRedoStack(newRedo);
    setUndoStack(newUndo);

    projectRef.current = next;
    setProject(next);
    solverRef.current.resetBurntComponents();
    if (isFaultLockedRef.current || notifiedFaultsRef.current.size > 0) {
      clearStaleFaultLock(false);
    }
    setHasUnsavedChanges(true);
    setSelectedCompId(null);
    setSelectedWireId(null);
    toast.info('Re-applied change (Redo)');
  }, [clearStaleFaultLock, isAuthenticated, requireAuthForAction]);

  // Reset to Blank Project
  const handleNewBlankProject = useCallback(() => {
    guardAction('create a new blank project', () => {
      recordHistory();
      const blankProject: EngineeringProject = {
        ...TEMPLATE_555_ASTABLE,
        id: `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: 'New Blank Circuit',
        description: 'Empty schematic workspace ready for custom component placement.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        components: [],
        wires: [],
        pcb: {
          ...TEMPLATE_555_ASTABLE.pcb,
          pads: [],
          tracks: [],
          drcErrors: [],
        },
        firmware: {
          ...TEMPLATE_555_ASTABLE.firmware,
          code: '// EI House Virtual Lab Blank Sketch\nvoid setup() {\n  // Initialize pins here\n}\n\nvoid loop() {\n  // Main loop\n}\n',
          serialLog: [],
          isRunning: false,
          gpioStates: {},
        },
        instruments: TEMPLATE_555_ASTABLE.instruments,
      };
      setProject(blankProject);
      setSelectedCompId(null);
      setSelectedWireId(null);
      solverRef.current.reset();
      mcuRef.current.resetGpio();
      clearUserExplicitProject(currentUserId);
      hasEditedWorkspaceRef.current = false;
      setHasUnsavedChanges(false);
      toast.success('Started fresh with a new blank project');
    });
  }, [guardAction, recordHistory, currentUserId]);

  // Load Sample NE555 Astable Template (never wipes user's saved custom workspace)
  const handleLoadTemplate = useCallback(() => {
    guardAction('load the NE555 demo template', () => {
      recordHistory();
      setProject(TEMPLATE_555_ASTABLE);
      setSelectedCompId(null);
      setSelectedWireId(null);
      solverRef.current.reset();
      mcuRef.current.resetGpio();
      hasEditedWorkspaceRef.current = false;
      setHasUnsavedChanges(true);
      toast.success('Loaded NE555 Astable Demo Template');
    });
  }, [guardAction, recordHistory]);

  // Close custom confirmation modals cleanly on Escape
  useEffect(() => {
    if (!showResetWorkspaceModal && !showExternalFirmwareModal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowResetWorkspaceModal(false);
        setShowExternalFirmwareModal(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showResetWorkspaceModal, showExternalFirmwareModal]);

  // Explicitly reset saved workspace slot back to the default NE555 template via accessible custom modal
  const handleResetSavedWorkspace = useCallback(() => {
    guardAction('reset your saved workspace', () => {
      setShowResetWorkspaceModal(true);
    });
  }, [guardAction]);

  const confirmResetSavedWorkspace = useCallback(() => {
    setShowResetWorkspaceModal(false);
    clearUserExplicitProject(currentUserId);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setUndoStack([]);
    setRedoStack([]);
    hasEditedWorkspaceRef.current = false;
    setHasUnsavedChanges(false);
    setProject(TEMPLATE_555_ASTABLE);
    setSelectedCompId(null);
    setSelectedWireId(null);
    solverRef.current.reset();
    mcuRef.current.resetGpio();
    toast.success('Saved workspace reset to default NE555 template.');
  }, [currentUserId]);

  // ----------------------------------------------------------------
  // SECTION 12: 1:1 REAL-TIME SIMULATION TIMESTEP ACCUMULATOR
  // ----------------------------------------------------------------
  useEffect(() => {
    if (!isSimulating) {
      stopAllBuzzerAudio();
      if (!isFaultLockedRef.current) {
        setSimStates({});
        setWireCurrents({});
        if (lastTxRxRef.current.txActive || lastTxRxRef.current.rxActive) {
          lastTxRxRef.current = { txActive: false, rxActive: false };
          setSerialLedState({ txActive: false, rxActive: false });
        }
      }
      return;
    }

    let animId: number;
    let lastUiUpdate = performance.now();
    let lastSerialFlush = performance.now();
    let lastFrameTime = performance.now();
    let simAccumulator = 0;
    let lastNodeVoltages: Record<string, number> = {};
    let lastCompStates: SolverStepResult['componentStates'] = {};
    let prevAnyOledReady = false;
    let hasAutoResetOled = false;
    const pendingSerialLines: string[] = [];

    // Synchronous zero-delay initial re-solve so wire disconnects/rewires cut open-circuit power in 0ms
    if (!isFaultLockedRef.current) {
      const immRes = solverRef.current.step(
        project.components,
        project.wires,
        0.0001,
        1.0,
        project.instruments,
        mcuRef.current.getGpioState()
      );
      lastNodeVoltages = immRes.nodeVoltages || {};
      lastCompStates = immRes.componentStates || {};
      setSimStates(immRes.componentStates);
      setWireCurrents(immRes.wireCurrents || {});
      setWaveformData(immRes.waveformData);
      setSimTime(solverRef.current.getCurrentTime());
    }

    const loop = () => {
      const now = performance.now();
      const realDt = Math.min((now - lastFrameTime) / 1000, 0.05); // Cap at 50ms to prevent spiral of death
      lastFrameTime = now;

      if (isSimulating && !isFaultLockedRef.current && typeof document !== 'undefined' && document.visibilityState !== 'hidden') {
        const curFirmware = firmwareRef.current;
        let currentGpioStates: Record<string | number, GpioState> | undefined = undefined;
        let currentMcuPowered = false;

        // Execute MCU slice if MCU is running
        if (curFirmware.isRunning) {
          // Seed initial DC operating point before Tick-0 MCU setup() so I2C displays (OLED/LCD/MPU) see valid 5V/3.3V power immediately
          if (Object.keys(lastCompStates).length === 0 && project.components.length > 0) {
            const seedStep = solverRef.current.step(
              project.components,
              project.wires,
              0,
              1.0,
              project.instruments,
              mcuRef.current.getGpioState(),
              { skipWireCurrents: true, skipWaveformObj: true }
            );
            if (seedStep?.nodeVoltages) lastNodeVoltages = seedStep.nodeVoltages;
            if (seedStep?.componentStates) lastCompStates = seedStep.componentStates;
          }
          const sonarComp = project.components.find((c) => c.type === 'SENSOR_ULTRASONIC' || c.type === 'HC_SR04');
          const dhtComp = project.components.find((c) => c.type === 'SENSOR_DHT11' || c.type === 'SENSOR_DHT22');
          const ldrComp = project.components.find((c) => c.type === 'SENSOR_LDR');

          const mcuComp = project.components.find((c) =>
            c.type.startsWith('ARDUINO_') ||
            c.type.startsWith('ESP32') ||
            c.type.startsWith('STM32') ||
            c.type.startsWith('RASPBERRY_PI_PICO') ||
            c.type.startsWith('RASPBERRY_PI') ||
            c.type === 'ESP8266_NODEMCU' ||
            c.type === 'MCU_ARDUINO_UNO' ||
            c.type.includes('MCU')
          );

          const pinVoltages: Record<string, number> = {};
          const pinSensors: Record<string, { type: string; distanceCm?: number; temperatureC?: number; humidityPercent?: number; lightLux?: number; isPowered?: boolean }> = {};
          const i2cDevices: Array<{
            compId: string;
            type: string;
            address: number;
            isPowered: boolean;
            isBusConnected: boolean;
            accelX?: number;
            accelY?: number;
            accelZ?: number;
            gyroX?: number;
            gyroY?: number;
            gyroZ?: number;
            temperatureC?: number;
          }> = [];
          if (mcuComp && mcuComp.pins && solverRef.current) {
            const sensorComponents = project.components.filter((sc) => sc.type.startsWith('SENSOR_') || sc.type === 'HC_SR04');
            const mcuNets = new Set<string>();
            for (const pin of mcuComp.pins) {
              const pinNet = solverRef.current.getNetForPin(mcuComp.id, pin.id);
              if (pinNet) {
                mcuNets.add(pinNet);
                const v = solverRef.current.getPinVoltage(mcuComp.id, pin.id, lastNodeVoltages);
                pinVoltages[pin.id] = v;
                const stripped = pin.id.replace(/^[D|GP|GPIO]/, '');
                if (stripped && stripped !== pin.id) {
                  pinVoltages[stripped] = v;
                }
                for (const sc of sensorComponents) {
                  const scMatch = sc.pins?.some((sp) => solverRef.current.getNetForPin(sc.id, sp.id) === pinNet);
                  if (scMatch) {
                    const reading = {
                      type: sc.type,
                      distanceCm: Number(sc.parameters?.distanceCm ?? 45.0),
                      temperatureC: Number(sc.parameters?.temperatureC ?? 24.0),
                      humidityPercent: Number(sc.parameters?.humidityPercent ?? 45.0),
                      lightLux: Number(sc.parameters?.lux ?? sc.parameters?.lightLux ?? 350.0),
                      isPowered: lastCompStates[sc.id]?.on ?? true,
                    };
                    pinSensors[pin.id] = reading;
                    if (stripped) pinSensors[stripped] = reading;
                  }
                }
              }
            }

            const hasI2cBus = (dev: CircuitComponent) => {
              const sdaPin = dev.pins?.find((p) => /sda/i.test(`${p.id} ${p.name}`));
              const sclPin = dev.pins?.find((p) => /(?:scl|sck)/i.test(`${p.id} ${p.name}`));
              const sdaNet = sdaPin ? solverRef.current.getNetForPin(dev.id, sdaPin.id) : undefined;
              const sclNet = sclPin ? solverRef.current.getNetForPin(dev.id, sclPin.id) : undefined;
              return Boolean(sdaNet && sclNet && mcuNets.has(sdaNet) && mcuNets.has(sclNet));
            };

            for (const comp of project.components) {
              const isOledComp =
                comp.type === 'DISPLAY_OLED_SSD1306' ||
                comp.type === 'OLED_DISPLAY' ||
                comp.type.toUpperCase().includes('OLED') ||
                String(comp.footprint || '').toUpperCase().includes('OLED');
              if (isOledComp) {
                const rawParam = comp.parameters?.i2cAddress;
                const parsedAddr =
                  typeof rawParam === 'number'
                    ? rawParam
                    : typeof rawParam === 'string' && rawParam.trim()
                    ? Number(
                        rawParam.trim().startsWith('0x') || rawParam.trim().startsWith('0X')
                          ? rawParam.trim()
                          : `0x${rawParam.trim()}`
                      )
                    : 0x3c;
                const addr = Number.isFinite(parsedAddr) && parsedAddr > 0 ? parsedAddr : 0x3c;
                i2cDevices.push({
                  compId: comp.id,
                  type: comp.type,
                  address: addr,
                  isPowered: Boolean(lastCompStates[comp.id]?.on),
                  isBusConnected: hasI2cBus(comp),
                });
              } else if (comp.type === 'SENSOR_MPU6050') {
                const rawAddr = Number(comp.parameters?.i2cAddress ?? 0x68);
                i2cDevices.push({
                  compId: comp.id,
                  type: comp.type,
                  address: Number.isFinite(rawAddr) ? rawAddr : 0x68,
                  isPowered: Boolean(lastCompStates[comp.id]?.on),
                  isBusConnected: hasI2cBus(comp),
                  accelX: Number(comp.parameters?.accelX ?? 0),
                  accelY: Number(comp.parameters?.accelY ?? 0),
                  accelZ: Number(comp.parameters?.accelZ ?? 1.0),
                  gyroX: Number(comp.parameters?.gyroX ?? 0),
                  gyroY: Number(comp.parameters?.gyroY ?? 0),
                  gyroZ: Number(comp.parameters?.gyroZ ?? 0),
                  temperatureC: Number(comp.parameters?.temperatureC ?? 25.0),
                });
              } else if (comp.type === 'DISPLAY_LCD1602' || comp.type === 'LCD_1602') {
                i2cDevices.push({
                  compId: comp.id,
                  type: comp.type,
                  address: Number(comp.parameters?.i2cAddress ?? 0x27) || 0x27,
                  isPowered: Boolean(lastCompStates[comp.id]?.on),
                  isBusConnected: true,
                });
              }
            }
          }

          const hasUsbOrJack = Boolean(mcuComp?.parameters?.usbPlugged !== false || mcuComp?.parameters?.dcJackPlugged === true);
          const hasExtPower = mcuComp ? Boolean(lastCompStates[mcuComp.id]?.on) : true;
          currentMcuPowered = mcuComp ? (hasUsbOrJack || hasExtPower) : true;

          const { spiDevices, hc05Nodes } = syncLiveRfAndSpiPeripherals({
            components: project.components,
            getNetForPin: (compId, pinId) => solverRef.current.getNetForPin(compId, pinId),
            mcuCompId: mcuComp?.id,
            mcuPinIds: mcuComp?.pins?.map((p) => p.id) ?? [],
            compStates: lastCompStates,
            adapterCache: rfSpiAdaptersRef.current,
          });

          for (const hc of hc05Nodes) {
            if (!hc.isConnected) continue;
            let inbound = sharedRfAirLink.popNextText(hc.compId);
            while (inbound !== null) {
              mcuRef.current.pushSerialInput(inbound, true);
              inbound = sharedRfAirLink.popNextText(hc.compId);
            }
          }

          const anyOledReady = i2cDevices.some(
            (d) =>
              (d.type.toUpperCase().includes('OLED') || d.address === 0x3c || d.address === 0x3d) &&
              d.isPowered &&
              d.isBusConnected
          );
          if (anyOledReady && !prevAnyOledReady && !hasAutoResetOled && mcuRef.current.getOledState().revision === 0) {
            hasAutoResetOled = true;
            mcuRef.current.resetGpio();
          }
          prevAnyOledReady = anyOledReady;

          const mcuRes = mcuRef.current.executeCycle(curFirmware, {
            distanceCm: Number(sonarComp?.parameters?.distanceCm ?? 45.0),
            temperatureC: Number(dhtComp?.parameters?.temperatureC ?? 24.0),
            humidityPercent: Number(dhtComp?.parameters?.humidityPercent ?? 45.0),
            lightLux: Number(ldrComp?.parameters?.lux ?? ldrComp?.parameters?.lightLux ?? 350.0),
            isPowered: currentMcuPowered,
            isFaultLocked: isFaultLockedRef.current,
            pinVoltages,
            pinSensors,
            i2cDevices,
            spiDevices,
            baudRate: curFirmware.baudRate,
          });

          if (mcuRes.serialLines.length > 0 && hc05Nodes.length > 0) {
            for (const hc of hc05Nodes) {
              if (!hc.isConnected) continue;
              for (const line of mcuRes.serialLines) {
                const cleanPayload = line.replace(/^\[\d+ms\]\s*/, '');
                sharedRfAirLink.transmitPacket(hc.compId, 'HC05_UART', hc.channelKey, cleanPayload);
              }
            }
          }

          currentGpioStates = mcuRes.gpioUpdates;

          const nextTx = Boolean(currentMcuPowered && mcuRes.txActive);
          const nextRx = Boolean(currentMcuPowered && mcuRes.rxActive);
          if (nextTx !== lastTxRxRef.current.txActive || nextRx !== lastTxRxRef.current.rxActive) {
            lastTxRxRef.current = { txActive: nextTx, rxActive: nextRx };
            setSerialLedState({ txActive: nextTx, rxActive: nextRx });
          }

          if (mcuRes.serialLines.length > 0) {
            pendingSerialLines.push(...mcuRes.serialLines);
          }

          if (mcuRes.executionError) {
            isFaultLockedRef.current = true;
            setIsFaultLocked(true);
            mcuRef.current.pause();
            setIsSimulating(false);
            setActiveFaults([
              {
                compId: mcuComp?.id || 'mcu',
                compLabel: mcuComp?.label || 'MCU',
                type: 'SHORT_CIRCUIT',
                message: `MCU Firmware Error: ${mcuRes.executionError}`,
                timestamp: Date.now(),
              },
            ]);
            toast.error(`MCU Fault: ${mcuRes.executionError}`, {
              id: 'mcu-exec-fault',
              duration: 7000,
              action: { label: 'Reset & Unlock', onClick: handleResetFaults },
            });
          }
        } else {
          const mcuComp = project.components.find((c) =>
            c.type.startsWith('ARDUINO_') ||
            c.type.startsWith('ESP32') ||
            c.type.startsWith('STM32') ||
            c.type.startsWith('RASPBERRY_PI') ||
            c.type === 'ESP8266_NODEMCU' ||
            c.type === 'MCU_ARDUINO_UNO' ||
            c.type.includes('MCU')
          );
          const hasUsbOrJack = Boolean(mcuComp?.parameters?.usbPlugged !== false || mcuComp?.parameters?.dcJackPlugged === true);
          const hasExtPower = mcuComp ? Boolean(lastCompStates[mcuComp.id]?.on) : true;
          currentMcuPowered = mcuComp ? (hasUsbOrJack || hasExtPower) : true;
          const idleTxRx = mcuRef.current.getTxRxState();
          const nextTx = Boolean(currentMcuPowered && idleTxRx.txActive);
          const nextRx = Boolean(currentMcuPowered && idleTxRx.rxActive);
          if (nextTx !== lastTxRxRef.current.txActive || nextRx !== lastTxRxRef.current.rxActive) {
            lastTxRxRef.current = { txActive: nextTx, rxActive: nextRx };
            setSerialLedState({ txActive: nextTx, rxActive: nextRx });
          }
        }

        // 1:1 Real-Time Simulation Speed: Accumulate realDt and step in fixed sub-steps (1ms)
        const solver = solverRef.current;
        simAccumulator += realDt;
        const SUB_STEP = 0.001;
        const plannedSubsteps = Math.min(50, Math.floor(simAccumulator / SUB_STEP));
        const mcuLcdState = curFirmware.isRunning ? mcuRef.current.getLcdState() : undefined;
        const mcuOledState = curFirmware.isRunning ? mcuRef.current.getOledState() : undefined;
        let result: SolverStepResult | null = null;
        let stepCount = 0;

        while (simAccumulator >= SUB_STEP && stepCount < 50) {
          const isIntermediateSubstep = stepCount + 1 < plannedSubsteps;
          const stepRes = solver.step(
            project.components,
            project.wires,
            SUB_STEP,
            1.0,
            project.instruments,
            currentGpioStates || mcuRef.current.getGpioState(),
            {
              ...(isIntermediateSubstep ? { skipWireCurrents: true, skipWaveformObj: true } : {}),
              ...(mcuLcdState ? { mcuLcdState } : {}),
              ...(mcuOledState && mcuOledState.revision > 0 ? { mcuOledState } : {}),
            }
          );
          if (!result) {
            result = stepRes;
          } else {
            result = {
              ...stepRes,
              faults: stepRes.faults && stepRes.faults.length > 0
                ? [...(result.faults || []), ...stepRes.faults]
                : result.faults,
            };
          }
          if (stepRes && stepRes.nodeVoltages) {
            lastNodeVoltages = stepRes.nodeVoltages;
          }
          if (stepRes && stepRes.componentStates) {
            lastCompStates = stepRes.componentStates;
          }
          simAccumulator -= SUB_STEP;
          stepCount++;
        }

        // HALT & latch fault lock on overload / component burnout until explicit Reset & fix
        let hasLatchedFault = false;
        if (result && result.faults && result.faults.length > 0) {
          hasLatchedFault = true;
          isFaultLockedRef.current = true;
          setIsFaultLocked(true);
          mcuRef.current.pause();
          setIsSimulating(false);
          setActiveFaults(result.faults);
          setWireCurrents({});
          // Shut off all active load glow/drive on fault halt while preserving BURNED fault status
          Object.keys(result.componentStates).forEach((k) => {
            const st = result.componentStates[k];
            if (st) {
              result.componentStates[k] = {
                ...st,
                voltage: 0,
                current: 0,
                on: false,
                brightness: 0,
                onRed: false,
                onGreen: false,
                onBlue: false,
              };
            }
          });
          result.faults.forEach((fault) => {
            const faultKey = `${fault.compId}:${fault.type}`;
            if (!notifiedFaultsRef.current.has(faultKey)) {
              notifiedFaultsRef.current.add(faultKey);
              toast.error(fault.message, {
                id: 'fault-' + fault.compId,
                duration: 7000,
                action: {
                  label: 'Reset & Unlock',
                  onClick: handleResetFaults,
                },
              });
            }
          });
        }

        // Throttle UI commits to ~30 FPS to prevent memory churn and high CPU usage (always flush immediately on fault latch)
        if (result && (hasLatchedFault || now - lastUiUpdate >= 33)) {
          lastUiUpdate = now;
          setSimStates(result.componentStates);
          if (hasLatchedFault) {
            stopAllBuzzerAudio();
          } else {
            const buzzerSamples = project.components
              .filter(
                (c) =>
                  c.type === 'ACTUATOR_BUZZER_ACTIVE' ||
                  c.type === 'ACTUATOR_BUZZER_PIEZO' ||
                  c.type === 'ACTUATOR_SPEAKER_8OHM' ||
                  c.type === 'BUZZER_ACTIVE' ||
                  c.type === 'BUZZER' ||
                  c.type.startsWith('BUZZER_')
              )
              .map((c) => {
                const st = result!.componentStates[c.id];
                return {
                  id: c.id,
                  type: c.type,
                  on: Boolean(st?.on),
                  vDiff: Number(st?.voltage ?? 0),
                  toneHz: st?.toneHz,
                };
              });
            syncBuzzerAudio(buzzerSamples);
          }
          if (!hasLatchedFault) {
            setWireCurrents(result.wireCurrents || {});
          }
          setWaveformData(result.waveformData);
          setSimTime(solver.getCurrentTime());
        }

        // Throttle serial & GPIO snapshot updates to every 150ms to keep 60 FPS buttery smooth
        if ((pendingSerialLines.length > 0 || curFirmware.isRunning) && now - lastSerialFlush >= 150) {
          lastSerialFlush = now;
          const linesToCommit = pendingSerialLines.splice(0, pendingSerialLines.length);
          const nextGpio = currentGpioStates || mcuRef.current.getGpioState();
          const gpioChanged = !areGpioStatesEqual(curFirmware.gpioStates, nextGpio);
          if (linesToCommit.length > 0 || gpioChanged) {
            setProject((prev) => {
              if (linesToCommit.length === 0 && areGpioStatesEqual(prev.firmware.gpioStates, nextGpio)) {
                return prev;
              }
              return {
                ...prev,
                firmware: {
                  ...prev.firmware,
                  serialLog: linesToCommit.length > 0 ? [...prev.firmware.serialLog, ...linesToCommit].slice(-100) : prev.firmware.serialLog,
                  gpioStates: nextGpio,
                },
              };
            });
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      stopAllBuzzerAudio();
    };
  }, [isSimulating, project.components, project.wires, project.instruments, handleResetFaults]);

  // Schematic topology signature to only trigger PCB re-sync when schematic netlist or active PCB tab updates
  const lastSchematicSigRef = useRef<string>('');
  const currentSchematicSig = useMemo(() => {
    const cSig = project.components
      .map((c) => `${c.id}:${c.type}:${c.designator || ''}:${c.x}:${c.y}:${c.rotation ?? 0}:${Boolean(c.mirrored)}:${c.label || ''}:${c.value || ''}:${c.footprint || ''}:${String(c.parameters?.packageType || '')}:${String(c.parameters?.mountingType || '')}:${String(c.parameters?.commonType || '')}:${c.pins?.length ?? 0}`)
      .join(';');
    const wSig = project.wires
      .map((w) => `${w.id}:${w.fromCompId}:${w.fromPinId}-${w.toCompId}:${w.toPinId}:${w.netName || ''}:${w.tappedWireId || ''}`)
      .join(';');
    return `${cSig}#${wSig}`;
  }, [project.components, project.wires]);

  useEffect(() => {
    const isPcbView = activeMode === 'pcb2d' || activeMode === 'pcb3d';
    if (lastSchematicSigRef.current === '') {
      lastSchematicSigRef.current = currentSchematicSig;
      const hasPhysicalComps = project.components.some(
        (c) => c.type !== 'GROUND' && c.type !== 'VCC' && c.type !== 'EARTH_PE' && !c.id.toLowerCase().startsWith('gnd')
      );
      const pcbNeedsSync =
        hasPhysicalComps &&
        ((project.pcb?.pads?.length || 0) === 0 || (project.wires.length > 0 && (project.pcb?.tracks?.length || 0) === 0));
      if (!pcbNeedsSync) {
        return;
      }
    } else if (!isPcbView || lastSchematicSigRef.current === currentSchematicSig) {
      return;
    }
    lastSchematicSigRef.current = currentSchematicSig;

    setProject((prev) => {
      const updatedPcb = PcbGenerator.generatePcbFromSchematic(
        prev.components,
        prev.wires,
        prev.pcb?.widthMm || 80,
        prev.pcb?.heightMm || 60,
        prev.pcb
      );
      return { ...prev, pcb: updatedPcb };
    });
  }, [currentSchematicSig, activeMode]);

  // ----------------------------------------------------------------
  // Component Actions (Action-Gated for Guest Explore Mode)
  // ----------------------------------------------------------------
  const handleAddComponent = useCallback((newComp: CircuitComponent) => {
    guardAction('place components in the workspace', () => {
      recordHistory();
      setProject((prev) => ({
        ...prev,
        components: [...prev.components, newComp],
      }));
      setSelectedCompId(newComp.id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setIsBrowserOpen(false);
      }
      toast.success(`Added ${newComp.label}`);
    });
  }, [guardAction, recordHistory]);

  const handleUpdateComponent = useCallback((updated: CircuitComponent) => {
    guardAction('modify component parameters', () => {
      recordHistory();
      if (isFaultLockedRef.current || (activeFaults?.length ?? 0) > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        components: prev.components.map((c) => (c.id === updated.id ? updated : c)),
      }));
    });
  }, [guardAction, recordHistory, activeFaults, clearStaleFaultLock]);

  const handleUpdateComponentPosition = useCallback((id: string, x: number, y: number) => {
    if (!isAuthenticated) {
      requireAuthForAction('move components on the canvas');
      return;
    }
    hasEditedWorkspaceRef.current = true;
    setProject((prev) => ({
      ...prev,
      components: prev.components.map((c) => (c.id === id ? { ...c, x, y } : c)),
    }));
  }, [isAuthenticated, requireAuthForAction]);

  const handleUpdateComponent3DPosition = useCallback((id: string, x3d: number, y3d: number, z3d: number) => {
    if (!isAuthenticated) {
      requireAuthForAction('reposition 3D components');
      return;
    }
    hasEditedWorkspaceRef.current = true;
    setProject((prev) => ({
      ...prev,
      components: prev.components.map((c) => (c.id === id ? { ...c, x3d, y3d, z3d } : c)),
    }));
  }, [isAuthenticated, requireAuthForAction]);

  const handleRotateComponent = useCallback((id: string) => {
    guardAction('rotate components', () => {
      recordHistory();
      setProject((prev) => ({
        ...prev,
        components: prev.components.map((c) => {
          if (c.id !== id) return c;
          const nextRot = ((c.rotation + 90) % 360) as 0 | 90 | 180 | 270;
          return { ...c, rotation: nextRot };
        }),
      }));
    });
  }, [guardAction, recordHistory]);

  const handleMirrorComponent = useCallback((id: string) => {
    guardAction('mirror components', () => {
      recordHistory();
      setProject((prev) => ({
        ...prev,
        components: prev.components.map((c) => {
          if (c.id !== id) return c;
          return { ...c, mirrored: !c.mirrored };
        }),
      }));
    });
  }, [guardAction, recordHistory]);

  const handleDeleteComponent = useCallback((id: string) => {
    guardAction('delete components', () => {
      recordHistory();
      if (isFaultLockedRef.current || notifiedFaultsRef.current.size > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        components: prev.components.filter((c) => c.id !== id),
        wires: prev.wires.filter((w) => w.fromCompId !== id && w.toCompId !== id),
      }));
      setSelectedCompId((prev) => (prev === id ? null : prev));
      toast.info('Component deleted');
    });
  }, [guardAction, recordHistory, clearStaleFaultLock]);

  // Component Clipboard state for Copy/Paste & Duplicate
  const [componentClipboard, setComponentClipboard] = useState<CircuitComponent | null>(null);

  const handleDuplicateComponent = (id: string) => {
    if (!isAuthenticated) {
      guardAction('duplicate components', () => handleDuplicateComponent(id));
      return;
    }
    const target = projectRef.current.components.find((c) => c.id === id);
    if (!target) return;
    guardAction('duplicate components', () => {
      recordHistory();
      const curComps = projectRef.current.components;
      const prefix = (target.designator || 'COMP1').replace(/[0-9]/g, '') || 'COMP';
      const samePrefixCount = curComps.filter((c) => (c.designator || '').startsWith(prefix)).length;
      const newDesignator = `${prefix}${samePrefixCount + 1}`;
      const newComp: CircuitComponent = {
        ...JSON.parse(JSON.stringify(target)),
        id: `c_${Math.random().toString(36).substring(2, 9)}`,
        designator: newDesignator,
        label: newDesignator,
        x: target.x + 30,
        y: target.y + 30,
      };
      setProject((prev) => ({
        ...prev,
        components: [...prev.components, newComp],
      }));
      setSelectedCompId(newComp.id);
      toast.success(`Duplicated ${target.designator || 'Component'} as ${newDesignator}`);
    });
  };

  const handleCopyComponent = (id: string) => {
    const target = projectRef.current.components.find((c) => c.id === id);
    if (!target) return;
    setComponentClipboard(JSON.parse(JSON.stringify(target)));
    toast.info(`Copied ${target.designator || 'Component'} to clipboard`);
  };

  const handlePasteComponent = (atX?: number, atY?: number) => {
    if (!isAuthenticated) {
      guardAction('paste components', () => handlePasteComponent(atX, atY));
      return;
    }
    if (!componentClipboard) {
      toast.error('Clipboard is empty. Select a component and press Ctrl+C first.');
      return;
    }
    guardAction('paste components', () => {
      recordHistory();
      const curComps = projectRef.current.components;
      const prefix = (componentClipboard.designator || 'COMP1').replace(/[0-9]/g, '') || 'COMP';
      const samePrefixCount = curComps.filter((c) => (c.designator || '').startsWith(prefix)).length;
      const newDesignator = `${prefix}${samePrefixCount + 1}`;
      const newComp: CircuitComponent = {
        ...JSON.parse(JSON.stringify(componentClipboard)),
        id: `c_${Math.random().toString(36).substring(2, 9)}`,
        designator: newDesignator,
        label: newDesignator,
        x: typeof atX === 'number' ? Math.round(atX / 10) * 10 : componentClipboard.x + 40,
        y: typeof atY === 'number' ? Math.round(atY / 10) * 10 : componentClipboard.y + 40,
      };
      setProject((prev) => ({
        ...prev,
        components: [...prev.components, newComp],
      }));
      setSelectedCompId(newComp.id);
      toast.success(`Pasted ${newDesignator}`);
    });
  };

  const handleBatchUpdatePositions = (updates: { id: string; x: number; y: number }[]) => {
    if (!isAuthenticated) {
      requireAuthForAction('move selected components');
      return;
    }
    hasEditedWorkspaceRef.current = true;
    const updateMap = new Map(updates.map((u) => [u.id, { x: u.x, y: u.y }]));
    setProject((prev) => ({
      ...prev,
      components: prev.components.map((c) => {
        const pos = updateMap.get(c.id);
        return pos ? { ...c, x: pos.x, y: pos.y } : c;
      }),
    }));
  };

  const handleBatchDelete = (compIds: string[], wireIds: string[]) => {
    guardAction('delete selected items', () => {
      recordHistory();
      if (isFaultLockedRef.current || (activeFaults?.length ?? 0) > 0) {
        clearStaleFaultLock(false);
      }
      const compIdSet = new Set(compIds);
      const wireIdSet = new Set(wireIds);
      setProject((prev) => ({
        ...prev,
        components: prev.components.filter((c) => !compIdSet.has(c.id)),
        wires: prev.wires.filter(
          (w) => !wireIdSet.has(w.id) && !compIdSet.has(w.fromCompId) && !compIdSet.has(w.toCompId)
        ),
      }));
      setSelectedCompId(null);
      setSelectedWireId(null);
      toast.info(`Deleted ${compIds.length + wireIds.length} items`);
    });
  };

  const handleAutoAnnotate = () => {
    guardAction('auto-annotate schematic components', () => {
      recordHistory();
      setProject((prev) => ({
        ...prev,
        components: autoAnnotateComponents(prev.components),
      }));
      toast.success('Schematic auto-annotated sequentially');
    });
  };

  // ----------------------------------------------------------------
  // Wire Actions (Action-Gated for Guest Explore Mode)
  // ----------------------------------------------------------------
  const handleAddWire = useCallback((wire: Omit<CircuitWire, 'id'> & { id?: string }) => {
    guardAction('wire components together', () => {
      recordHistory();
      if (isFaultLockedRef.current || activeFaultsCountRef.current > 0) {
        clearStaleFaultLock(false);
      }
      const newWire: CircuitWire = {
        ...wire,
        id: wire.id || `w_${Math.random().toString(36).substring(2, 9)}`,
      };
      setProject((prev) => ({
        ...prev,
        wires: [...prev.wires, newWire],
      }));
    });
  }, [guardAction, recordHistory, clearStaleFaultLock]);

  const handleUpdateWire = useCallback((updatedWire: CircuitWire, skipHistory = false) => {
    guardAction('edit wire properties', () => {
      if (!skipHistory) recordHistory();
      else {
        hasEditedWorkspaceRef.current = true;
        setHasUnsavedChanges(true);
      }
      setProject((prev) => ({
        ...prev,
        wires: prev.wires.map((w) => (w.id === updatedWire.id ? updatedWire : w)),
      }));
    });
  }, [guardAction, recordHistory]);

  const handleClearSheet = useCallback(() => {
    guardAction('clear the schematic sheet', () => {
      recordHistory();
      setProject((prev) => ({
        ...prev,
        components: [],
        wires: [],
      }));
      setSelectedCompId(null);
      setSelectedWireId(null);
      toast.success('Schematic sheet cleared (Undo with Ctrl+Z)');
    });
  }, [guardAction, recordHistory]);

  const handleDeleteWire = useCallback((wireId: string) => {
    guardAction('delete wires', () => {
      recordHistory();
      if (isFaultLockedRef.current || activeFaultsCountRef.current > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        wires: prev.wires
          .filter((w) => w.id !== wireId)
          .map((w) => (w.tappedWireId === wireId ? { ...w, tappedWireId: undefined, junctionPoint: undefined } : w)),
      }));
      if (selectedWireIdRef.current === wireId) {
        setSelectedWireId(null);
      }
      toast.info('Wire deleted');
    });
  }, [guardAction, recordHistory, clearStaleFaultLock]);

  const handleDisconnectWire = useCallback((wireId: string) => {
    guardAction('disconnect wires', () => {
      recordHistory();
      if (isFaultLockedRef.current || activeFaultsCountRef.current > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        wires: prev.wires
          .filter((w) => w.id !== wireId)
          .map((w) => (w.tappedWireId === wireId ? { ...w, tappedWireId: undefined, junctionPoint: undefined } : w)),
      }));
      if (selectedWireIdRef.current === wireId) {
        setSelectedWireId(null);
      }
      toast.info('Wire disconnected');
    });
  }, [guardAction, recordHistory, clearStaleFaultLock]);

  const handleDisconnectWireEndpoint = (wireId: string, endpoint: 'start' | 'end') => {
    guardAction('disconnect wire pins', () => {
      recordHistory();
      if (isFaultLockedRef.current || (activeFaults?.length ?? 0) > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        wires: prev.wires.filter((w) => w.id !== wireId),
      }));
      if (selectedWireId === wireId) {
        setSelectedWireId(null);
      }
      toast.info(`Wire ${endpoint === 'start' ? 'Start' : 'End'} pin disconnected`);
    });
  };

  // ----------------------------------------------------------------
  // Project & File Operations
  // ----------------------------------------------------------------
  const handleSaveProject = useCallback(() => {
    guardAction('save your project', () => {
      try {
        const curProject = projectRef.current;
        const shouldMarkUserEdited =
          curProject.userEdited === true || hasEditedWorkspaceRef.current;
        const projectToSave: EngineeringProject = shouldMarkUserEdited
          ? { ...curProject, userEdited: true }
          : curProject;
        const saveRes = saveUserExplicitProject(currentUserId, projectToSave);
        if (!saveRes.saved && saveRes.skippedReason === 'unmodified-starter') {
          hasEditedWorkspaceRef.current = false;
          setHasUnsavedChanges(false);
          toast.info('Already using the latest default NE555 template.');
          return;
        }
        if (!saveRes.saved) {
          toast.error('Failed to save project locally.');
          return;
        }
        if (projectToSave.userEdited && !curProject.userEdited) {
          setProject((prev) => ({ ...prev, userEdited: true }));
        }
        hasEditedWorkspaceRef.current = false;
        setHasUnsavedChanges(false);
        toast.success(`Project "${projectToSave.title}" saved! Changes will persist on refresh.`);
      } catch {
        toast.error('Failed to save project locally.');
      }
    });
  }, [guardAction, currentUserId]);

  const projectImportInputRef = useRef<HTMLInputElement>(null);
  const triggerProjectImport = useCallback(() => {
    guardAction('import a project file', () => {
      projectImportInputRef.current?.click();
    });
  }, [guardAction]);

  const handleLoadProjectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAuthenticated) {
      requireAuthForAction('import a project file');
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawText = event.target?.result as string;
        const loaded = parseEihouseProject(rawText);
        if (loaded && Array.isArray(loaded.components) && Array.isArray(loaded.wires)) {
          recordHistory();
          const importedProject: EngineeringProject = { ...loaded, userEdited: true };
          setProject(importedProject);
          setSelectedCompId(null);
          setSelectedWireId(null);
          solverRef.current.reset();
          mcuRef.current.resetGpio();
          hasEditedWorkspaceRef.current = false;
          setHasUnsavedChanges(false);
          saveUserExplicitProject(currentUserId, importedProject);
          toast.success(`Imported project "${importedProject.title || file.name}"`);
        } else {
          toast.error('Invalid file format. Please select a valid .eihouse.json or .json project.');
        }
      } catch {
        toast.error('Failed to parse EI House project file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportProject = async (format: ExportFormat | UniversalExportFormat) => {
    const curProject = projectRef.current;
    const normalizedFormat: UniversalExportFormat =
      format === 'gerber' ? 'gerber-zip' : (format as UniversalExportFormat);
    const { runUniversalExport } = await import('@/modules/engineering-lab/export-engine/universal-exporter');
    await runUniversalExport(normalizedFormat, {
      project: curProject,
      activeMode,
    });
  };

  const handleLoadExperiment = (exp: GuidedExperiment) => {
    if (!isAuthenticated) {
      guardAction('load a guided experiment into the workspace', () => handleLoadExperiment(exp));
      return;
    }
    recordHistory();
    loadedFromExternalRef.current = true;
    setProject(exp.initialProject);
    setSelectedCompId(null);
    solverRef.current.reset();
    mcuRef.current.resetGpio();
    toast.success(`Loaded Experiment: "${exp.title}"`);
  };

  // ----------------------------------------------------------------
  // Firmware Actions
  // ----------------------------------------------------------------
  const handleFlashFirmware = () => {
    guardAction('compile and flash firmware', () => {
      setIsFlashing(true);
      setTimeout(() => {
        setIsFlashing(false);
        mcuRef.current.resetGpio();
        if (!isFaultLockedRef.current) {
          setIsSimulating(true);
        }
        setProject((prev) => ({
          ...prev,
          firmware: {
            ...prev.firmware,
            isRunning: true,
            serialLog: [
              ...prev.firmware.serialLog,
              `[BUILD] Invoking compiler for ${prev.firmware.targetMcu}...`,
              `[VERIFIED] 100% flashed to Virtual MCU runtime.`,
              `[Core] Virtual MCU Online and executing instructions.`,
            ],
          },
        }));
        toast.success('Firmware compiled & running on Virtual MCU!');
      }, 700);
    });
  };

  const handleSendSerialCommand = useCallback(
    (rawCmd: string) => {
      const cmd = rawCmd.trim();
      if (!cmd) return;
      guardAction('send serial commands to the MCU', () => {
        if (isFaultLockedRef.current) {
          toast.error('Circuit fault is locked. Click Reset & Unlock to test Serial RX.');
          return;
        }
        if (!isSimulating) {
          setIsSimulating(true);
        }
        mcuRef.current.pushSerialInput(cmd);
        lastTxRxRef.current = { ...lastTxRxRef.current, rxActive: true };
        setSerialLedState((s) => ({ ...s, rxActive: true }));
        setTimeout(() => {
          const st = mcuRef.current.getTxRxState();
          if (!st.rxActive && lastTxRxRef.current.rxActive) {
            lastTxRxRef.current = { ...lastTxRxRef.current, rxActive: false };
            setSerialLedState((s) => ({ ...s, rxActive: false }));
          }
        }, 130);
        setProject((p) => ({
          ...p,
          firmware: {
            ...p.firmware,
            serialLog: [...p.firmware.serialLog, `> ${cmd}`].slice(-100),
          },
        }));
      });
    },
    [guardAction, isSimulating]
  );

  const hasMcuComponent = useMemo(
    () =>
      project.components.some(
        (c) =>
          c.type.startsWith('ARDUINO_') ||
          c.type.startsWith('ESP32') ||
          c.type.startsWith('STM32') ||
          c.type.startsWith('RASPBERRY_PI') ||
          c.type === 'ESP8266_NODEMCU' ||
          c.type === 'MCU_ARDUINO_UNO' ||
          c.type.includes('MCU')
      ),
    [project.components]
  );

  const renderSerialRxQuickBar = () => {
    if (!hasMcuComponent) return null;
    if (!isQuickSerialOpen) {
      return (
        <button
          type="button"
          onClick={() => setIsQuickSerialOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all shadow-xl backdrop-blur bg-slate-900/90 text-amber-300 border border-slate-700 hover:bg-slate-800"
          title="Open Serial RX quick-send bar to test onboard RX/TX LEDs live"
        >
          <Radio className="w-3.5 h-3.5 text-amber-400" />
          <span>Serial RX</span>
          <span
            className={`w-2 h-2 rounded-full transition-colors ${
              serialLedState.rxActive ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]' : 'bg-slate-600'
            }`}
          />
        </button>
      );
    }

    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs shadow-xl backdrop-blur bg-slate-900/95 border border-slate-700/90">
        <div className="flex items-center gap-1.5 pr-1.5 border-r border-slate-700/80 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-slate-300" title="Onboard MCU RX LED status">
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                serialLedState.rxActive ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]' : 'bg-slate-600'
              }`}
            />
            RX
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400" title="Onboard MCU TX LED status">
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                serialLedState.txActive ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]' : 'bg-slate-600'
              }`}
            />
            TX
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickSerialInput.trim()) return;
            handleSendSerialCommand(quickSerialInput);
            setQuickSerialInput('');
          }}
          className="flex items-center gap-1"
        >
          <input
            type="text"
            value={quickSerialInput}
            onChange={(e) => setQuickSerialInput(e.target.value)}
            placeholder="UART cmd..."
            aria-label="Serial RX quick-send command"
            className="w-24 sm:w-32 bg-slate-950/90 border border-slate-700 rounded px-2 py-0.5 text-[11px] font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={!quickSerialInput.trim()}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-bold cursor-pointer transition-colors"
            title="Send UART bytes to MCU Serial RX"
          >
            <Send className="w-3 h-3" />
            <span>Send</span>
          </button>
        </form>

        <button
          type="button"
          onClick={() => handleSendSerialCommand('PING')}
          className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 font-bold text-[11px] cursor-pointer transition-colors shrink-0"
          title="Send test UART packet ('PING') to flash onboard RX LED"
        >
          Ping RX
        </button>

        <button
          type="button"
          onClick={() => setIsQuickSerialOpen(false)}
          aria-label="Minimize Serial RX bar"
          title="Minimize Serial RX bar"
          className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  };

  const handleUpdatePcbDimensions = useCallback((widthMm: number, heightMm: number) => {
    guardAction('resize the PCB board', () => {
      recordHistory();
      setProject((p) => ({
        ...p,
        pcb: { ...p.pcb, widthMm, heightMm },
      }));
      toast.info(`Updated PCB dimensions to ${widthMm}x${heightMm} mm`);
    });
  }, [guardAction, recordHistory]);

  const handleUpdatePcb = useCallback((updatedPcb: EngineeringProject['pcb']) => {
    guardAction('edit the PCB layout', () => {
      recordHistory();
      setProject((p) => ({ ...p, pcb: updatedPcb }));
    });
  }, [guardAction, recordHistory]);

  const handleBeforeDragMoveGuarded = useCallback(() => {
    if (!requireAuthForAction('move components on the canvas')) return;
    recordHistory();
  }, [requireAuthForAction, recordHistory]);

  const handleSelectComponentStable = useCallback((id: string | null) => {
    setSelectedCompId(id);
    if (id) {
      setSelectedWireId(null);
    }
  }, []);

  const handleSelectWireStable = useCallback((id: string | null) => {
    setSelectedWireId(id);
    if (id) {
      setSelectedCompId(null);
    }
  }, []);

  const handleRecordHistory3D = useCallback(() => {
    if (!requireAuthForAction('edit the 3D breadboard circuit')) return;
    recordHistory();
  }, [requireAuthForAction, recordHistory]);

  const handleSyncProjectSnapshot3D = useCallback(
    (nextComps: CircuitComponent[], nextWires: CircuitWire[], skipHistory = false) => {
      if (!requireAuthForAction('edit the 3D breadboard circuit')) return;
      const isStarterAutoLayoutOnly =
        !hasEditedWorkspaceRef.current &&
        isUnmodifiedStarter555Snapshot(projectRef.current) &&
        isUnmodifiedStarter555Snapshot({
          ...projectRef.current,
          components: nextComps,
          wires: nextWires,
        });
      if (!isStarterAutoLayoutOnly) {
        if (!skipHistory) {
          recordHistory();
        } else {
          hasEditedWorkspaceRef.current = true;
          setHasUnsavedChanges(true);
        }
      }
      if (isFaultLockedRef.current || activeFaultsCountRef.current > 0 || notifiedFaultsRef.current.size > 0) {
        clearStaleFaultLock(false);
      }
      setProject((prev) => ({
        ...prev,
        components: nextComps,
        wires: nextWires,
      }));
    },
    [requireAuthForAction, recordHistory, clearStaleFaultLock]
  );

  const handleToggleBrowserStable = useCallback(() => {
    setIsBrowserOpen((o) => !o);
  }, []);

  const handleToggleInspectorStable = useCallback(() => {
    setIsInspectorOpen((o) => !o);
  }, []);

  // ----------------------------------------------------------------
  // SECTION 11: KEYBOARD SHORTCUTS
  // ----------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (authModalOpen || showResetWorkspaceModal || showExternalFirmwareModal) {
        return;
      }

      // Save: Ctrl+S / Cmd+S universally (even when inside inputs)
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (!isAuthenticated) e.stopPropagation();
        handleSaveProject();
        return;
      }

      // Don't trigger canvas shortcuts while typing in inputs
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      // Undo: Ctrl+Z / Cmd+Z (without Shift)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (!isAuthenticated) e.stopPropagation();
        handleUndo();
        return;
      }

      // Redo: Ctrl+Y / Cmd+Y OR Ctrl+Shift+Z / Cmd+Shift+Z
      if (
        ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z'))
      ) {
        e.preventDefault();
        if (!isAuthenticated) e.stopPropagation();
        handleRedo();
        return;
      }

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        handleToggleSimulation();
      } else if (e.key === 'b' || e.key === 'B') {
        setIsBrowserOpen((o) => !o);
      } else if (e.key === 'i' || e.key === 'I') {
        setIsInspectorOpen((o) => !o);
      } else if (e.key === 'r' || e.key === 'R') {
        if (selectedCompId) {
          if (!isAuthenticated) {
            e.preventDefault();
            e.stopPropagation();
          }
          handleRotateComponent(selectedCompId);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        if (selectedCompId) {
          if (!isAuthenticated) {
            e.preventDefault();
            e.stopPropagation();
          }
          handleMirrorComponent(selectedCompId);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedCompId) {
          if (!isAuthenticated) {
            e.preventDefault();
            e.stopPropagation();
          }
          handleDeleteComponent(selectedCompId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    authModalOpen,
    showResetWorkspaceModal,
    showExternalFirmwareModal,
    isAuthenticated,
    selectedCompId,
    handleSaveProject,
    handleUndo,
    handleRedo,
    handleToggleSimulation,
    handleRotateComponent,
    handleMirrorComponent,
    handleDeleteComponent,
  ]);

  const selectedComponent = project.components.find((c) => c.id === selectedCompId) || null;
  const selectedWire = project.wires.find((w) => w.id === selectedWireId) || null;

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-[100vw] overflow-x-hidden bg-[#070D18]">
      {/* Top Application Header */}
      <LabHeader
        projectTitle={project.title}
        onTitleChange={(title) => {
          guardAction('rename this project', () => {
            recordHistory();
            hasEditedWorkspaceRef.current = true;
            setProject((p) => ({ ...p, title }));
            setHasUnsavedChanges(true);
          });
        }}
        activeMode={activeMode}
        onModeChange={handleModeChange}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        onResetSimulation={() => {
          solverRef.current.reset();
          handleResetFaults();
          mcuRef.current.resetGpio();
          setSimTime(0);
        }}
        onNewProject={handleNewBlankProject}
        onNewBlankProject={handleNewBlankProject}
        onLoadTemplate={handleLoadTemplate}
        onResetSavedWorkspace={handleResetSavedWorkspace}
        onSaveProject={handleSaveProject}
        onLoadProject={handleLoadProjectFile}
        onExportProject={handleExportProject}
        onOpenExperiments={() => setIsExperimentsModalOpen(true)}
        onOpenCommunityProjects={() => setIsCommunityModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        hasUnsavedChanges={hasUnsavedChanges}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isBrowserOpen={isBrowserOpen}
        onToggleBrowser={handleToggleBrowserStable}
        isInspectorOpen={isInspectorOpen}
        onToggleInspector={handleToggleInspectorStable}
        onResetLayout={handleResetLayout}
        isAuthenticated={isAuthenticated}
        onRequireAuth={openAuthModal}
      />

      {/* Hidden File Input for universal project import across all tabs */}
      <input
        ref={projectImportInputRef}
        type="file"
        accept=".eihouse.json,.json"
        onChange={handleLoadProjectFile}
        className="hidden"
      />

      {/* Main Workspace Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Schematic Mode */}
        {activeMode === 'schematic' && (
          <>
            {isBrowserOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsBrowserOpen(false)}
              />
            )}
            <ComponentBrowser
              onAddComponent={handleAddComponent}
              existingComponents={project.components}
              isOpen={isBrowserOpen}
              onToggleOpen={handleToggleBrowserStable}
              width={browserWidth}
              onWidthChange={setBrowserWidth}
            />

            <main className="flex-1 min-h-0 min-w-0 h-full relative overflow-hidden">
              {/* Circuit Overload / Component Burnout Alert Banner (Positioned Below Floating Toolbar) */}
              {(isFaultLocked || Object.values(simStates).some((s) => s.status === 'BURNED' || s.burned || s.isBurnedOut) || (activeFaults && activeFaults.length > 0)) && (
                <div className="absolute top-[72px] left-1/2 -translate-x-1/2 z-40 bg-rose-950/95 border border-rose-500 text-rose-200 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 font-mono text-xs backdrop-blur animate-in fade-in slide-in-from-top-2 duration-200 max-w-2xl w-[calc(100%-1.5rem)]">
                  <span className="font-bold text-rose-400 flex items-center gap-1.5 shrink-0">
                    <span>💥</span>
                    <span>{isFaultLocked ? 'MCU/SIM LOCKED · FAULT:' : 'CIRCUIT FAULT:'}</span>
                  </span>
                  <span
                    className="text-rose-100 flex-1 truncate"
                    title={
                      Object.values(simStates).find((s) => (s.status === 'BURNED' || s.burned || s.isBurnedOut) && s.fault)?.fault ||
                      (activeFaults && activeFaults.length > 0 ? activeFaults[0].message : undefined)
                    }
                  >
                    {Object.values(simStates).find((s) => (s.status === 'BURNED' || s.burned || s.isBurnedOut) && s.fault)?.fault ||
                      (activeFaults && activeFaults.length > 0 ? activeFaults[0].message : 'Component burned out due to electrical overload!')}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFaults}
                    className="px-3 py-1 bg-rose-800 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer transition-colors shrink-0 shadow flex items-center gap-1.5"
                  >
                    <span>↺</span>
                    <span>{isFaultLocked ? 'Reset & Unlock' : 'Reset Faults'}</span>
                  </button>
                </div>
              )}

              <SchematicCanvas
                components={project.components}
                wires={project.wires}
                selectedCompId={selectedCompId}
                selectedWireId={selectedWireId}
                onSelectComponent={(id) => {
                  setSelectedCompId(id);
                  if (id) setSelectedWireId(null);
                }}
                onSelectWire={(id) => {
                  setSelectedWireId(id);
                  if (id) setSelectedCompId(null);
                }}
                onUpdateComponentPosition={handleUpdateComponentPosition}
                onRotateComponent={handleRotateComponent}
                onMirrorComponent={handleMirrorComponent}
                onDeleteComponent={handleDeleteComponent}
                onAddWire={handleAddWire}
                onDeleteWire={handleDeleteWire}
                onDisconnectWire={handleDisconnectWire}
                onUpdateWire={(updatedWire) => handleUpdateWire(updatedWire)}
                onClearSheet={handleClearSheet}
                isSimulating={isSimulating}
                simulationStates={simStates}
                wireCurrents={wireCurrents}
                gpioStates={project.firmware.gpioStates}
                txActive={serialLedState.txActive}
                rxActive={serialLedState.rxActive}
                onDuplicateComponent={handleDuplicateComponent}
                onCopyComponent={handleCopyComponent}
                onPasteComponent={handlePasteComponent}
                projectTitle={project.title}
                onAddComponent={handleAddComponent}
                onBeforeDragMove={handleBeforeDragMoveGuarded}
                onBatchUpdatePositions={handleBatchUpdatePositions}
                onBatchDelete={handleBatchDelete}
                onAutoAnnotate={handleAutoAnnotate}
                activeToolMode={schematicToolMode}
                onToolModeChange={setSchematicToolMode}
                isAuthenticated={isAuthenticated}
                onRequireAuth={openAuthModal}
              />

              {/* Quick-Probe & Live Serial RX Dock */}
              <div className="flex flex-wrap items-center gap-2 absolute bottom-20 left-3 lg:bottom-4 lg:left-56 z-20 max-w-[calc(100%-1.5rem)]">
                <button
                  type="button"
                  onClick={() => setIsQuickProbeOpen((o) => !o)}
                  className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all shadow-xl backdrop-blur ${
                    isQuickProbeOpen
                      ? 'bg-cyan-600 text-white border border-cyan-400'
                      : 'bg-slate-900/90 text-cyan-300 border border-slate-700 hover:bg-slate-800'
                  }`}
                  title="Toggle Live Circuit Quick-Probe Tool"
                >
                  <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{isQuickProbeOpen ? 'Close Quick-Probe' : 'Quick-Probe'}</span>
                </button>
                {renderSerialRxQuickBar()}
              </div>

              <QuickProbeOverlay
                isOpen={isQuickProbeOpen}
                onClose={() => setIsQuickProbeOpen(false)}
                components={project.components}
                wires={project.wires}
                simStates={simStates}
                wireCurrents={wireCurrents}
                waveformData={waveformData}
              />
            </main>

            {isInspectorOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsInspectorOpen(false)}
              />
            )}
            <PropertiesInspector
              component={selectedComponent}
              selectedWire={selectedWire}
              components={project.components}
              wires={project.wires}
              onUpdateComponent={handleUpdateComponent}
              onUpdateWire={(updatedWire) => handleUpdateWire(updatedWire)}
              onRotateComponent={handleRotateComponent}
              onMirrorComponent={handleMirrorComponent}
              onDeleteComponent={handleDeleteComponent}
              onDeleteWire={handleDeleteWire}
              onDisconnectWire={handleDisconnectWire}
              onDisconnectWireEndpoint={handleDisconnectWireEndpoint}
              onDuplicateComponent={handleDuplicateComponent}
              onClose={() => setIsInspectorOpen(false)}
              isOpen={isInspectorOpen}
              onToggleOpen={() => setIsInspectorOpen(!isInspectorOpen)}
              width={inspectorWidth}
              onWidthChange={setInspectorWidth}
              simState={selectedCompId ? simStates[selectedCompId] : undefined}
              wireCurrent={selectedWireId ? wireCurrents[selectedWireId] : undefined}
              isAuthenticated={isAuthenticated}
              onRequireAuth={openAuthModal}
            />
          </>
        )}

        {/* 3D Virtual Electronics Studio (Direct 3D-First Electronics Design) */}
        {activeMode === 'virtual3d' && (
          <div className="flex-1 flex overflow-hidden relative w-full h-full min-w-0">
            {/* Quick-Probe & Live Serial RX Dock */}
            <div className="flex flex-wrap items-center gap-2 absolute bottom-16 left-3 lg:bottom-4 lg:left-64 z-20 max-w-[calc(100%-1.5rem)]">
              <button
                type="button"
                onClick={() => setIsQuickProbeOpen((o) => !o)}
                className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer transition-all shadow-xl backdrop-blur ${
                  isQuickProbeOpen
                    ? 'bg-cyan-600 text-white border border-cyan-400'
                    : 'bg-slate-900/90 text-cyan-300 border border-slate-700 hover:bg-slate-800'
                }`}
                title="Toggle Live Circuit Quick-Probe Tool"
              >
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isQuickProbeOpen ? 'Close Quick-Probe' : 'Quick-Probe'}</span>
              </button>
              {renderSerialRxQuickBar()}
            </div>

            <QuickProbeOverlay
              isOpen={isQuickProbeOpen}
              onClose={() => setIsQuickProbeOpen(false)}
              components={project.components}
              wires={project.wires}
              simStates={simStates}
              wireCurrents={wireCurrents}
              waveformData={waveformData}
            />

            <div className="flex-1 h-full w-full relative overflow-hidden min-w-0">
              {/* Circuit Overload / Electrical Fault Alert Banner (3D Studio) */}
              {(isFaultLocked || Object.values(simStates).some((s) => s.status === 'BURNED' || s.burned || s.isBurnedOut) || (activeFaults && activeFaults.length > 0)) && (
                <div className="absolute top-[72px] left-1/2 -translate-x-1/2 z-40 bg-rose-950/95 border border-rose-500 text-rose-200 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-3 font-mono text-xs backdrop-blur animate-in fade-in slide-in-from-top-2 duration-200 max-w-2xl w-[calc(100%-1.5rem)]">
                  <span className="font-bold text-rose-400 flex items-center gap-1.5 shrink-0">
                    <span>💥</span>
                    <span>{isFaultLocked ? 'MCU/SIM LOCKED · FAULT:' : 'CIRCUIT FAULT:'}</span>
                  </span>
                  <span
                    className="text-rose-100 flex-1 truncate"
                    title={
                      Object.values(simStates).find((s) => (s.status === 'BURNED' || s.burned || s.isBurnedOut) && s.fault)?.fault ||
                      (activeFaults && activeFaults.length > 0 ? activeFaults[0].message : undefined)
                    }
                  >
                    {Object.values(simStates).find((s) => (s.status === 'BURNED' || s.burned || s.isBurnedOut) && s.fault)?.fault ||
                      (activeFaults && activeFaults.length > 0 ? activeFaults[0].message : 'Component burned out due to electrical overload!')}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFaults}
                    className="px-3 py-1 bg-rose-800 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer transition-colors shrink-0 shadow flex items-center gap-1.5"
                  >
                    <span>↺</span>
                    <span>{isFaultLocked ? 'Reset & Unlock' : 'Reset Faults'}</span>
                  </button>
                </div>
              )}

              <Virtual3dStudio
                project={project}
                components={project.components}
                wires={project.wires}
                selectedCompId={selectedCompId}
                selectedWireId={selectedWireId}
                onSelectComponent={handleSelectComponentStable}
                onSelectWire={handleSelectWireStable}
                onAddComponent={handleAddComponent}
                onUpdateComponent={handleUpdateComponent}
                onUpdateComponentPosition={handleUpdateComponentPosition}
                onUpdateComponent3DPosition={handleUpdateComponent3DPosition}
                onDeleteComponent={handleDeleteComponent}
                onAddWire={handleAddWire}
                onDeleteWire={handleDeleteWire}
                onDisconnectWire={handleDisconnectWire}
                onRecordHistory={handleRecordHistory3D}
                onSyncProjectSnapshot={handleSyncProjectSnapshot3D}
                isSimulating={isSimulating}
                simulationStates={simStates}
                wireCurrents={wireCurrents}
                gpioStates={project.firmware.gpioStates}
                txActive={serialLedState.txActive}
                rxActive={serialLedState.rxActive}
                isInspectorOpen={isInspectorOpen}
                onToggleInspector={handleToggleInspectorStable}
                onSaveWorkspace={handleSaveProject}
                onExportProject={handleExportProject}
                onTriggerImport={triggerProjectImport}
                isAuthenticated={isAuthenticated}
                onRequireAuth={openAuthModal}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
              />
            </div>

            {isInspectorOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsInspectorOpen(false)}
              />
            )}
            <PropertiesInspector
              component={selectedComponent}
              selectedWire={selectedWire}
              components={project.components}
              wires={project.wires}
              onUpdateComponent={handleUpdateComponent}
              onUpdateWire={(updatedWire) => handleUpdateWire(updatedWire)}
              onRotateComponent={handleRotateComponent}
              onMirrorComponent={handleMirrorComponent}
              onDeleteComponent={handleDeleteComponent}
              onDeleteWire={handleDeleteWire}
              onDisconnectWire={handleDisconnectWire}
              onDisconnectWireEndpoint={handleDisconnectWireEndpoint}
              onDuplicateComponent={handleDuplicateComponent}
              onClose={() => setIsInspectorOpen(false)}
              isOpen={isInspectorOpen}
              onToggleOpen={() => setIsInspectorOpen(!isInspectorOpen)}
              width={inspectorWidth}
              onWidthChange={setInspectorWidth}
              simState={selectedCompId ? simStates[selectedCompId] : undefined}
              wireCurrent={selectedWireId ? wireCurrents[selectedWireId] : undefined}
              isAuthenticated={isAuthenticated}
              onRequireAuth={openAuthModal}
            />
          </div>
        )}

        {/* Professional Schematic Capture & Design Mode */}
        {activeMode === 'schematicEditor' && (
          <div className="flex-1 flex overflow-hidden relative w-full h-full min-w-0">
            {isBrowserOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsBrowserOpen(false)}
              />
            )}
            <ComponentBrowser
              onAddComponent={(comp) => {
                guardAction('place schematic symbols', () => {
                  setEditorPlacingComponent(comp);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setIsBrowserOpen(false);
                  }
                });
              }}
              existingComponents={project.components}
              isOpen={isBrowserOpen}
              onToggleOpen={() => setIsBrowserOpen(!isBrowserOpen)}
              width={browserWidth}
              onWidthChange={setBrowserWidth}
            />

            <main className="flex-1 min-h-0 min-w-0 h-full relative overflow-hidden">
              <SchematicEditorPanel
                project={project}
                components={project.components}
                wires={project.wires}
                selectedCompId={selectedCompId}
                selectedWireId={selectedWireId}
                placingComponent={editorPlacingComponent}
                onFinishPlacing={(placedComp) => {
                  handleAddComponent(placedComp);
                  setEditorPlacingComponent(null);
                }}
                onCancelPlacing={() => setEditorPlacingComponent(null)}
                onSelectComponent={(id) => {
                  setSelectedCompId(id);
                  setSelectedWireId(null);
                }}
                onSelectWire={(id) => {
                  setSelectedWireId(id);
                  setSelectedCompId(null);
                }}
                onUpdateComponentPosition={handleUpdateComponentPosition}
                onRotateComponent={handleRotateComponent}
                onMirrorComponent={handleMirrorComponent}
                onDeleteComponent={handleDeleteComponent}
                onAddWire={handleAddWire}
                onDeleteWire={handleDeleteWire}
                onUpdateComponents={(comps, skipHistory = false) => {
                  if (!requireAuthForAction('edit schematic symbols')) return;
                  if (!skipHistory) recordHistory();
                  else {
                    hasEditedWorkspaceRef.current = true;
                    setHasUnsavedChanges(true);
                  }
                  setProject((prev) => ({ ...prev, components: comps }));
                }}
                onUpdateWires={(wires, skipHistory = false) => {
                  if (!requireAuthForAction('edit schematic wires')) return;
                  if (!skipHistory) recordHistory();
                  else {
                    hasEditedWorkspaceRef.current = true;
                    setHasUnsavedChanges(true);
                  }
                  setProject((prev) => ({ ...prev, wires }));
                }}
                onBeforeDragMove={handleBeforeDragMoveGuarded}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onExportProject={handleExportProject}
                onTriggerImport={triggerProjectImport}
                onSaveProject={handleSaveProject}
                isSimulating={isSimulating}
                simulationStates={simStates}
                isAuthenticated={isAuthenticated}
                onRequireAuth={openAuthModal}
              />
            </main>

            {isInspectorOpen && (
              <div
                className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                onClick={() => setIsInspectorOpen(false)}
              />
            )}
            <PropertiesInspector
              component={selectedComponent}
              selectedWire={selectedWire}
              components={project.components}
              wires={project.wires}
              onUpdateComponent={handleUpdateComponent}
              onRotateComponent={handleRotateComponent}
              onDeleteComponent={handleDeleteComponent}
              onUpdateWire={(updatedWire) => handleUpdateWire(updatedWire, true)}
              onDuplicateComponent={handleDuplicateComponent}
              onClose={() => setIsInspectorOpen(false)}
              isOpen={isInspectorOpen}
              onToggleOpen={() => setIsInspectorOpen(!isInspectorOpen)}
              width={inspectorWidth}
              onWidthChange={setInspectorWidth}
              simState={selectedCompId ? simStates[selectedCompId] : undefined}
              wireCurrent={selectedWireId ? wireCurrents[selectedWireId] : undefined}
              isAuthenticated={isAuthenticated}
              onRequireAuth={openAuthModal}
            />
          </div>
        )}

        {/* Virtual Instruments Mode */}
        {activeMode === 'instruments' && (
          <InstrumentPanel
            instruments={project.instruments}
            onUpdateInstruments={(instruments) => {
              guardAction('configure virtual instruments', () => {
                setProject((p) => ({ ...p, instruments }));
              });
            }}
            waveformData={waveformData}
            isSimulating={isSimulating}
            components={project.components}
            wires={project.wires}
            simStates={simStates}
            wireCurrents={wireCurrents}
            onToggleSimulation={handleToggleSimulation}
          />
        )}

        {/* 2D PCB Layout Mode */}
        {activeMode === 'pcb2d' && (
          <PcbView
            pcb={project.pcb}
            components={project.components}
            wires={project.wires}
            projectTitle={project.title}
            onExportGerber={() => handleExportProject('gerber-zip')}
            onExportProject={handleExportProject}
            onTriggerImport={triggerProjectImport}
            onUpdateDimensions={handleUpdatePcbDimensions}
            onUpdatePcb={handleUpdatePcb}
            is3DMode={false}
            isAuthenticated={isAuthenticated}
            onRequireAuth={openAuthModal}
          />
        )}

        {/* 3D Photorealistic PCB WebGL Mode */}
        {activeMode === 'pcb3d' && (
          <PcbView
            pcb={project.pcb}
            components={project.components}
            wires={project.wires}
            projectTitle={project.title}
            onExportGerber={() => handleExportProject('gerber-zip')}
            onExportProject={handleExportProject}
            onTriggerImport={triggerProjectImport}
            onUpdateDimensions={handleUpdatePcbDimensions}
            onUpdatePcb={handleUpdatePcb}
            is3DMode={true}
            isSimulating={isSimulating}
            simulationStates={simStates}
            isAuthenticated={isAuthenticated}
            onRequireAuth={openAuthModal}
          />
        )}

        {/* Embedded Firmware IDE Mode */}
        {activeMode === 'firmware' && (
          <FirmwareEditor
            firmware={project.firmware}
            onUpdateFirmware={(firmware) => {
              guardAction('edit embedded firmware code', () => {
                if (firmware.code !== projectRef.current.firmware.code) {
                  hasEditedFirmwareRef.current = true;
                }
                if (firmware.isRunning) {
                  hasEditedFirmwareRef.current = false;
                }
                hasEditedWorkspaceRef.current = true;
                setProject((p) => ({ ...p, firmware }));
                setHasUnsavedChanges(true);
              });
            }}
            onFlashFirmware={handleFlashFirmware}
            isFlashing={isFlashing}
            onSendSerialCommand={handleSendSerialCommand}
            onClearSerial={() => {
              guardAction('clear serial monitor logs', () => {
                setProject((p) => ({
                  ...p,
                  firmware: { ...p.firmware, serialLog: [] },
                }));
              });
            }}
            isAuthenticated={isAuthenticated}
            onRequireAuth={openAuthModal}
          />
        )}

        {/* R&D Engineering Calculators Mode */}
        {activeMode === 'calculators' && <CalculatorsPanel />}
      </div>

      {/* Guided Experiments Modal */}
      <LabExperimentsModal
        isOpen={isExperimentsModalOpen}
        onClose={() => setIsExperimentsModalOpen(false)}
        onLoadExperiment={handleLoadExperiment}
      />

      {/* EI House Community Projects Showcase & Discovery Hub */}
      <CommunityProjectsModal
        isOpen={isCommunityModalOpen}
        onClose={() => setIsCommunityModalOpen(false)}
        onLoadProject={(proj) => {
          if (isAuthenticated) {
            recordHistory();
          }
          loadedFromExternalRef.current = true;
          setProject(proj);
          setSelectedCompId(null);
          solverRef.current.reset();
          mcuRef.current.resetGpio();
          toast.success(`Loaded "${proj.title}"`);
        }}
        onOpenPublishModal={() => {
          guardAction('publish your project to the Community Hub', () => {
            setIsShareModalOpen(true);
          });
        }}
        onForkProject={(proj: EngineeringProject) => {
          guardAction('fork this community project', () => {
            recordHistory();
            const forkedProj = {
              ...proj,
              id: `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              title: `${proj.title} (Fork)`,
            };
            setProject(forkedProj);
            setSelectedCompId(null);
            solverRef.current.reset();
            mcuRef.current.resetGpio();
            toast.success(`Forked "${proj.title}" to your workspace!`);
          });
        }}
      />

      {/* Share, Direct Link & Web Publishing Modal */}
      <ShareProjectModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        project={project}
        isAuthenticated={isAuthenticated}
        onRequireAuth={openAuthModal}
      />

      {/* Action-Gated In-Place Login/Signup Modal */}
      <LabAuthModal
        open={authModalOpen}
        onClose={closeAuthModal}
        onAuthSuccess={completeAuthModal}
        actionLabel={pendingActionLabel}
      />

      {/* External Shared URL Untrusted Firmware Consent Modal */}
      {showExternalFirmwareModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none animate-in fade-in duration-150"
          onClick={() => setShowExternalFirmwareModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="external-firmware-modal-title"
            aria-describedby="external-firmware-modal-desc"
            className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-[#0B1528] text-slate-100 shadow-2xl p-6 space-y-5 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="external-firmware-modal-title"
                    className="text-base font-bold text-white tracking-tight"
                  >
                    Untrusted External Firmware
                  </h2>
                  <p className="text-[11px] text-amber-300/90 mt-0.5">
                    Simulation paused until you confirm
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExternalFirmwareModal(false)}
                aria-label="Close external firmware warning dialog"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p
              id="external-firmware-modal-desc"
              className="text-xs text-slate-300 leading-relaxed font-sans"
            >
              This externally shared circuit contains embedded MCU firmware code. Inspect the schematic and Firmware IDE first, and only run simulation if you trust the source.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowExternalFirmwareModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Keep Paused
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExternalFirmwareModal(false);
                  setIsSimulating(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-semibold shadow-lg transition-colors cursor-pointer"
              >
                Trust &amp; Run Simulation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Accessible Saved-Workspace Reset Confirmation Modal */}
      {showResetWorkspaceModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none animate-in fade-in duration-150"
          onClick={() => setShowResetWorkspaceModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-workspace-modal-title"
            aria-describedby="reset-workspace-modal-desc"
            className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#0B1528] text-slate-100 shadow-2xl p-6 space-y-5 font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="reset-workspace-modal-title"
                    className="text-base font-bold text-white tracking-tight"
                  >
                    Reset Saved Workspace?
                  </h2>
                  <p className="text-[11px] text-amber-300/90 mt-0.5">
                    Restores the default NE555 starter template
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetWorkspaceModal(false)}
                aria-label="Close reset workspace dialog"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p
              id="reset-workspace-modal-desc"
              className="text-xs text-slate-300 leading-relaxed font-sans"
            >
              Only your active saved workspace slot will be cleared and reset to the default NE555 Astable template. Unrelated saved projects in your library stay intact.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowResetWorkspaceModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmResetSavedWorkspace}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-950/40 transition-colors cursor-pointer"
              >
                Reset Workspace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Full Interactive Control Dock (< lg: < 1024px) */}
      <MobileLabControlDock
        activeMode={activeMode}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        canUndo={undoStack.length > 0}
        onUndo={handleUndo}
        canRedo={redoStack.length > 0}
        onRedo={handleRedo}
        isBrowserOpen={isBrowserOpen}
        onToggleBrowser={handleToggleBrowserStable}
        isInspectorOpen={isInspectorOpen}
        onToggleInspector={handleToggleInspectorStable}
        selectedCompId={selectedCompId}
        selectedWireId={selectedWireId}
        onRotateComponent={handleRotateComponent}
        onMirrorComponent={handleMirrorComponent}
        onDuplicateComponent={handleDuplicateComponent}
        onDeleteComponent={handleDeleteComponent}
        onDeleteWire={handleDeleteWire}
        isQuickProbeOpen={isQuickProbeOpen}
        onToggleQuickProbe={() => setIsQuickProbeOpen((o) => !o)}
        componentCount={project.components.length}
        toolMode={schematicToolMode}
        onToggleToolMode={() => {
          if (schematicToolMode !== 'wire' && !requireAuthForAction('wire components together')) {
            return;
          }
          setSchematicToolMode((m) => (m === 'wire' ? 'select' : 'wire'));
        }}
      />

      {/* Bottom Status Bar */}
      <LabStatusBar
        isSimulating={isSimulating}
        simTime={simTime}
        compCount={project.components.length}
        wireCount={project.wires.length}
        selectedCompLabel={selectedComponent?.label}
      />
    </div>
  );
}
