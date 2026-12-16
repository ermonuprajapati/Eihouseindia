'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  PcbLayout,
  PcbTrack,
  PcbPad,
  PcbSilkscreenText,
  PcbMountingHole,
  PcbBoardShapeSpec,
  PcbOutlinePoint,
  PcbShapeParams,
  PcbShapePresetId,
  CircuitComponent,
  CircuitWire,
  PhysicalSpec,
} from '@/modules/engineering-lab/types';
import { PcbAutoRouter, compute45RoutePoints } from '@/modules/engineering-lab/pcb-engine/autorouter';
import { DrcEngine, DrcViolation } from '@/modules/engineering-lab/pcb-engine/drc-engine';
import { GerberExporter } from '@/modules/engineering-lab/pcb-engine/gerber-exporter';
import { UniversalExportFormat } from '@/modules/engineering-lab/export-engine/universal-exporter';
import { FootprintRenderer } from '@/modules/engineering-lab/pcb-engine/footprint-renderer';
import { PcbGenerator, isVirtualSchematicSymbol, DEFAULT_GND_POUR_LAYER } from '@/modules/engineering-lab/pcb-engine/pcb-generator';
import {
  SHAPE_PRESET_CATALOG,
  applyBooleanCutout,
  autoPlaceComponentsInsideShape,
  buildPresetBoardShape,
  buildShapeFromPoints,
  computeDimensionGuides,
  deleteOutlineCutoutHole,
  filterTracksInsideBoardShape,
  hitTestBoardShapeElement,
  insertOutlineVertexOnSegment,
  isPointInBoardShape,
  placeOrMoveComponentOnPcb,
  resizeBoardShape,
  smoothFreehandToOutline,
  smoothPointsToCurveOutline,
  toggleOutlineVertexCurve,
  traceBoardShapePath,
} from '@/modules/engineering-lab/pcb-engine/pcb-shape-studio';
import { resolvePhysicalSpec } from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import {
  Layers,
  Download,
  AlertTriangle,
  CheckCircle,
  Route,
  Trash2,
  Sliders,
  RotateCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  Wand2,
  Disc,
  CircleDot,
  Grid,
  Shield,
  Settings,
  Hand,
  MousePointer,
  ChevronDown,
  FileSpreadsheet,
  FileCode,
  Printer,
  GripHorizontal,
  X,
  Type,
  Copy,
  Check,
  Save,
  Upload,
  Shapes,
  Lock,
  Unlock,
  PenTool,
  Spline,
  Scissors,
  PlusSquare,
  Edit3,
  Search,
  MapPin,
} from 'lucide-react';
import { exportCanvasAsPng, exportCanvasAsJpg, exportCanvasAsPdf } from '@/modules/engineering-lab/export-engine/raster-export';
import { toast } from 'sonner';

export interface Pcb2dEditorProps {
  pcb: PcbLayout;
  components?: CircuitComponent[];
  wires?: CircuitWire[];
  projectTitle?: string;
  onUpdatePcb?: (updated: PcbLayout) => void;
  onUpdateDimensions?: (widthMm: number, heightMm: number) => void;
  onExportGerber?: () => void;
  onExportProject?: (format: UniversalExportFormat) => void;
  onTriggerImport?: () => void;
  isAuthenticated?: boolean;
  onRequireAuth?: (actionLabel?: string) => void;
}

const TRACE_WIDTH_PRESETS = [
  { label: '0.2 mm (8 mil)', value: 0.2 },
  { label: '0.25 mm (10 mil)', value: 0.25 },
  { label: '0.4 mm (16 mil)', value: 0.4 },
  { label: '0.5 mm (20 mil)', value: 0.5 },
  { label: '0.8 mm (Power)', value: 0.8 },
  { label: '1.0 mm (Heavy Power)', value: 1.0 },
];

const DRILL_SIZE_PRESETS = [
  { label: '0.3 mm (Via)', value: 0.3 },
  { label: '0.6 mm (Small)', value: 0.6 },
  { label: '0.8 mm (Standard IC)', value: 0.8 },
  { label: '1.0 mm (Pin Header)', value: 1.0 },
  { label: '1.2 mm (Power/Terminal)', value: 1.2 },
];

const GRID_SPACING_PRESETS = [
  { label: '0.5 mm', value: 0.5 },
  { label: '1.0 mm', value: 1.0 },
  { label: '2.54 mm (0.1")', value: 2.54 },
];

/**
 * Computes responsive fit scale and origin offsets so both 2D rendering
 * and pointer coordinate hit-testing stay strictly 1:1 synchronized.
 */
function computePcbViewportMetrics(
  canvasWidth: number,
  canvasHeight: number,
  boardWidthMm: number,
  boardHeightMm: number,
  zoomLevel: number,
  panOffset: { x: number; y: number } = { x: 0, y: 0 }
) {
  const safeBoardW = Math.max(1, boardWidthMm);
  const safeBoardH = Math.max(1, boardHeightMm);
  const horizPadding = canvasWidth > 420 ? 120 : 80;
  const vertPadding = canvasHeight > 320 ? 54 : 44;
  const baseScale = Math.min(
    Math.max(0.5, canvasWidth - horizPadding) / safeBoardW,
    Math.max(0.5, canvasHeight - vertPadding) / safeBoardH
  );
  const scale = baseScale * zoomLevel;
  const offsetX = (canvasWidth - safeBoardW * scale) / 2 + panOffset.x;
  const offsetY = (canvasHeight - safeBoardH * scale) / 2 + panOffset.y;
  return { baseScale, scale, offsetX, offsetY };
}

export function Pcb2dEditor({
  pcb,
  components = [],
  wires = [],
  projectTitle = 'EI_House_PCB',
  onUpdatePcb,
  onUpdateDimensions,
  onExportGerber,
  onExportProject,
  onTriggerImport,
  isAuthenticated = true,
  onRequireAuth,
}: Pcb2dEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasViewportRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 850,
    height: 560,
  });

  // Dynamically size #pcb-2d-canvas to fill the available viewport container without overflow
  useEffect(() => {
    const container = canvasViewportRef.current;
    if (!container) return;

    const updateSize = () => {
      // Subtract 2px for the 1px canvas border so sizing never triggers ResizeObserver feedback loops
      const nextWidth = Math.max(320, Math.floor(container.clientWidth) - 2);
      const nextHeight = Math.max(240, Math.floor(container.clientHeight) - 2);
      setCanvasSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateSize());
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Board dimensions
  const [boardWidth, setBoardWidth] = useState(pcb.widthMm);
  const [boardHeight, setBoardHeight] = useState(pcb.heightMm);

  // Synchronize board dimensions when auto-sized from schematic placement
  useEffect(() => {
    setBoardWidth(pcb.widthMm);
    setBoardHeight(pcb.heightMm);
  }, [pcb.widthMm, pcb.heightMm]);

  // Active routing / editing layer
  const [activeLayer, setActiveLayer] = useState<'top_copper' | 'bottom_copper'>('top_copper');
  const [gndPourLayer, setGndPourLayer] = useState<'bottom_copper' | 'top_copper' | 'off'>(DEFAULT_GND_POUR_LAYER);

  // Tool Modes
  const [toolMode, setToolMode] = useState<'select' | 'route' | 'via' | 'pan'>('select');

  // Selected parameters
  const [traceWidth, setTraceWidth] = useState<number>(0.35);
  const [drillSize, setDrillSize] = useState<number>(0.8);
  const [units, setUnits] = useState<'mm' | 'mil'>(pcb.units || 'mm');
  const [gridSpacingMm, setGridSpacingMm] = useState<number>(1.0);
  const [isSnapToGrid, setIsSnapToGrid] = useState<boolean>(true);

  // Interactive routing state
  const [routingStartPad, setRoutingStartPad] = useState<{ id: string; x: number; y: number } | null>(null);
  const [hoveredPadId, setHoveredPadId] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedPadId, setSelectedPadId] = useState<string | null>(null);
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [isDraggingComp, setIsDraggingComp] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedHoleId, setSelectedHoleId] = useState<string | null>(null);
  const [isDraggingHole, setIsDraggingHole] = useState<boolean>(false);
  const [holeDragOffset, setHoleDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Canvas mouse coordinates
  const [mouseCoord, setMouseCoord] = useState<{
    mmX: number;
    mmY: number;
    canvasX: number;
    canvasY: number;
    clientX?: number;
    clientY?: number;
  } | null>(null);

  // Zoom & Pan
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Layer Visibility
  const [visibleLayers, setVisibleLayers] = useState({
    topCopper: true,
    bottomCopper: true,
    silkscreen: true,
    drillHoles: true,
    ratsnest: true,
    copperPour: true,
  });

  const [showLayerPanel, setShowLayerPanel] = useState<boolean>(false);

  // Sidebar / Inspector Active Tab
  const [sidebarTab, setSidebarTab] = useState<'drc' | 'stackup' | 'inspector' | 'studio'>('drc');
  const [studioSection, setStudioSection] = useState<'shapes' | 'staging'>('shapes');
  const [aspectLocked, setAspectLocked] = useState<boolean>(pcb.boardShape?.aspectLocked ?? true);
  const [studioToolMode, setStudioToolMode] = useState<
    'none' | 'polygon' | 'bezier' | 'freehand' | 'cutout_sub' | 'cutout_add' | 'edit_nodes' | 'place_component'
  >('none');
  const [booleanCutterKind, setBooleanCutterKind] = useState<'rect' | 'circle'>('rect');
  const [draftPoints, setDraftPoints] = useState<PcbOutlinePoint[]>([]);
  const [bezierDragAnchor, setBezierDragAnchor] = useState<{ x: number; y: number } | null>(null);
  const [cutoutDragRect, setCutoutDragRect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [highlightedParamKey, setHighlightedParamKey] = useState<string | null>(null);
  const [selectedVertexIdx, setSelectedVertexIdx] = useState<number | null>(null);
  const [draggingVertexIdx, setDraggingVertexIdx] = useState<number | null>(null);
  const [draggingControlIdx, setDraggingControlIdx] = useState<number | null>(null);
  const [draggingControlWhich, setDraggingControlWhich] = useState<1 | 2>(1);
  const [selectedSegmentIdx, setSelectedSegmentIdx] = useState<number | null>(null);
  const [selectedHoleOutlineIdx, setSelectedHoleOutlineIdx] = useState<number | null>(null);
  const [stagingSearch, setStagingSearch] = useState<string>('');
  const [stagingSelectedCompId, setStagingSelectedCompId] = useState<string | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const [drcViolations, setDrcViolations] = useState<DrcViolation[]>([]);
  const [highlightLocation, setHighlightLocation] = useState<{ x: number; y: number } | null>(null);
  const [pcbContextMenu, setPcbContextMenu] = useState<{
    x: number;
    y: number;
    type: 'canvas' | 'comp' | 'track';
  } | null>(null);

  // Silkscreen Text State
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [isAddingText, setIsAddingText] = useState<boolean>(false);
  const [newTextValue, setNewTextValue] = useState<string>('REV 1.0');
  const [newTextFontSizeMm, setNewTextFontSizeMm] = useState<number>(2.0);
  const [newTextLayer, setNewTextLayer] = useState<'F.SilkS' | 'B.SilkS'>('F.SilkS');
  const [isDraggingText, setIsDraggingText] = useState<boolean>(false);
  const [textDragOffset, setTextDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Draggable Floating Stackup Modal State
  const [isStackupModalOpen, setIsStackupModalOpen] = useState<boolean>(false);
  const [stackupModalPos, setStackupModalPos] = useState<{ x: number; y: number }>({ x: 40, y: 65 });
  const [isDraggingStackup, setIsDraggingStackup] = useState<boolean>(false);
  const [stackupDragStart, setStackupDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Manufacturing Export Dropdown State
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [exportMenuPos, setExportMenuPos] = useState<{ top: number; right: number }>({ top: 46, right: 12 });

  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        exportBtnRef.current?.contains(target) ||
        exportMenuRef.current?.contains(target)
      ) {
        return;
      }
      setIsExportMenuOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isExportMenuOpen]);

  // Stackup specs
  const [copperLayers, setCopperLayers] = useState<2 | 4 | 6 | 8>(pcb.copperLayers || 2);
  const [boardThicknessMm, setBoardThicknessMm] = useState<number>(pcb.boardThicknessMm || 1.6);
  const [copperWeightOz, setCopperWeightOz] = useState<number>(1);

  // Net-to-Layer Assignment Map
  const [netAssignments, setNetAssignments] = useState<Record<string, string>>({
    VCC: 'top_copper',
    GND: 'bottom_copper',
    SIGNALS: 'auto',
  });

  // 2D PCB Dedicated Undo / Redo Stacks (Capped at 50 states)
  const [undoStack, setUndoStack] = useState<PcbLayout[]>([]);
  const [redoStack, setRedoStack] = useState<PcbLayout[]>([]);
  const isUndoRedoRef = useRef(false);
  const lastPcbRef = useRef<PcbLayout>(pcb);

  useEffect(() => {
    if (!isUndoRedoRef.current && lastPcbRef.current !== pcb) {
      setUndoStack((prev) => [...prev.slice(-49), lastPcbRef.current]);
      setRedoStack([]);
    }
    lastPcbRef.current = pcb;
  }, [pcb]);

  const guardMutation = useCallback(
    (actionLabel: string): boolean => {
      if (isAuthenticated) return true;
      onRequireAuth?.(actionLabel);
      return false;
    },
    [isAuthenticated, onRequireAuth]
  );

  const handleUndo = useCallback(() => {
    if (!guardMutation('undo PCB changes')) return;
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, s.length - 1));
    setRedoStack((s) => [...s.slice(-49), JSON.parse(JSON.stringify(pcb))]);
    isUndoRedoRef.current = true;
    if (onUpdatePcb) onUpdatePcb(prev);
    setTimeout(() => {
      isUndoRedoRef.current = false;
    }, 0);
    toast.info('Reverted 2D PCB change (Undo)');
  }, [guardMutation, undoStack, pcb, onUpdatePcb]);

  const handleRedo = useCallback(() => {
    if (!guardMutation('redo PCB changes')) return;
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, s.length - 1));
    setUndoStack((s) => [...s.slice(-49), JSON.parse(JSON.stringify(pcb))]);
    isUndoRedoRef.current = true;
    if (onUpdatePcb) onUpdatePcb(next);
    setTimeout(() => {
      isUndoRedoRef.current = false;
    }, 0);
    toast.info('Re-applied 2D PCB change (Redo)');
  }, [guardMutation, redoStack, pcb, onUpdatePcb]);

  // Run initial and reactive DRC
  useEffect(() => {
    const violations = DrcEngine.runChecks(pcb, { wires });
    setDrcViolations(violations);
  }, [pcb, wires]);

  // Handle snap to grid calculation
  const snapCoord = useCallback(
    (val: number) => {
      if (!isSnapToGrid || gridSpacingMm <= 0) return val;
      return Math.round(val / gridSpacingMm) * gridSpacingMm;
    },
    [isSnapToGrid, gridSpacingMm]
  );

  // Rotate selected component 90 degrees
  const handleRotateSelectedComponent = useCallback(() => {
    if (!guardMutation('rotate PCB components')) return;
    if (!selectedCompId || !pcb.components || !onUpdatePcb) return;
    const targetComp = pcb.components.find((c) => c.componentId === selectedCompId);
    if (!targetComp) return;

    const newRot = ((targetComp.rotation || 0) + 90) % 360;
    const updatedComponents = pcb.components.map((c) =>
      c.componentId === selectedCompId ? { ...c, rotation: newRot, isCustomMoved: true } : c
    );

    const padMapping = new Map<string, { oldX: number; oldY: number; newX: number; newY: number }>();
    const updatedPads = pcb.pads.map((p) => {
      if (p.componentId === selectedCompId) {
        const relX = p.x - targetComp.x;
        const relY = p.y - targetComp.y;
        const newPadX = Math.round((targetComp.x - relY) * 10) / 10;
        const newPadY = Math.round((targetComp.y + relX) * 10) / 10;
        padMapping.set(p.id, { oldX: p.x, oldY: p.y, newX: newPadX, newY: newPadY });
        return { ...p, x: newPadX, y: newPadY };
      }
      return p;
    });

    const updatedTracks = pcb.tracks.map((t) => {
      let from = { ...t.from };
      let to = { ...t.to };
      for (const [, m] of padMapping) {
        if (Math.hypot(t.from.x - m.oldX, t.from.y - m.oldY) < 0.3) {
          from = { x: m.newX, y: m.newY };
        }
        if (Math.hypot(t.to.x - m.oldX, t.to.y - m.oldY) < 0.3) {
          to = { x: m.newX, y: m.newY };
        }
      }
      return { ...t, from, to };
    });

    onUpdatePcb({
      ...pcb,
      components: updatedComponents,
      pads: updatedPads,
      tracks: updatedTracks,
    });
    toast.success(`Rotated ${targetComp.designator} to ${newRot}°`);
  }, [guardMutation, selectedCompId, pcb, onUpdatePcb]);

  // Plated Via insertion for layer transition [Shortcut: V]
  const handleInsertPlatedVia = useCallback(() => {
    if (!guardMutation('insert a plated via')) return;
    const nextLayer = activeLayer === 'top_copper' ? 'bottom_copper' : 'top_copper';
    const viaX = mouseCoord ? snapCoord(mouseCoord.mmX) : Math.round(pcb.widthMm / 2);
    const viaY = mouseCoord ? snapCoord(mouseCoord.mmY) : Math.round(pcb.heightMm / 2);

    const viaPad: PcbPad = {
      id: `via_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      componentId: 'VIA',
      pinId: 'VIA',
      x: viaX,
      y: viaY,
      diameterMm: 0.8,
      holeMm: 0.4,
      shape: 'round',
      layer: 'all',
      netId: routingStartPad ? (pcb.pads.find((p) => p.id === routingStartPad.id)?.netId || undefined) : undefined,
      isManual: true,
    };

    if (routingStartPad && onUpdatePcb) {
      const pts = compute45RoutePoints(routingStartPad, { x: viaX, y: viaY });
      const newTracks: PcbTrack[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        newTracks.push({
          id: `trk_via_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
          layer: activeLayer,
          from: pts[i],
          to: pts[i + 1],
          widthMm: traceWidth,
          netId: viaPad.netId,
          isManual: true,
        });
      }

      setActiveLayer(nextLayer);
      onUpdatePcb({
        ...pcb,
        pads: [...pcb.pads, viaPad],
        tracks: [...pcb.tracks, ...newTracks],
      });

      setRoutingStartPad({ id: viaPad.id, x: viaX, y: viaY });
      toast.info(`Placed Via at (${viaX.toFixed(1)}, ${viaY.toFixed(1)}) mm & switched to ${nextLayer === 'top_copper' ? 'F.Cu' : 'B.Cu'}`);
    } else if (onUpdatePcb) {
      onUpdatePcb({
        ...pcb,
        pads: [...pcb.pads, viaPad],
      });
      setActiveLayer(nextLayer);
      toast.info(`Placed Plated Via at (${viaX.toFixed(1)}, ${viaY.toFixed(1)}) mm & active layer is now ${nextLayer === 'top_copper' ? 'F.Cu' : 'B.Cu'}`);
    } else {
      setActiveLayer(nextLayer);
    }
  }, [guardMutation, activeLayer, mouseCoord, snapCoord, pcb, routingStartPad, onUpdatePcb, traceWidth]);

  const handleDeleteSelectedText = useCallback(() => {
    if (!guardMutation('delete silkscreen text')) return;
    if (!selectedTextId || !onUpdatePcb) return;
    const nextTexts = (pcb.texts || []).filter((t) => t.id !== selectedTextId);
    onUpdatePcb({ ...pcb, texts: nextTexts });
    setSelectedTextId(null);
    toast.success('Deleted silkscreen text');
  }, [guardMutation, selectedTextId, pcb, onUpdatePcb]);

  const handleRotateSelectedText = useCallback(() => {
    if (!guardMutation('rotate silkscreen text')) return;
    if (!selectedTextId || !onUpdatePcb) return;
    const nextTexts = (pcb.texts || []).map((t) =>
      t.id === selectedTextId ? { ...t, rotation: ((t.rotation || 0) + 90) % 360 } : t
    );
    onUpdatePcb({ ...pcb, texts: nextTexts });
    toast.info('Rotated silkscreen text 90°');
  }, [guardMutation, selectedTextId, pcb, onUpdatePcb]);

  const handleDeleteSelectedHole = useCallback(() => {
    if (!guardMutation('delete mounting holes')) return;
    if (!selectedHoleId || !onUpdatePcb) return;
    const baseHoles: PcbMountingHole[] = pcb.mountingHoles && pcb.mountingHoles.length > 0
      ? pcb.mountingHoles
      : [
          { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
        ];
    const nextHoles = baseHoles.filter((h, idx) => (h.id || `m3_${idx}`) !== selectedHoleId);
    onUpdatePcb({ ...pcb, mountingHoles: nextHoles });
    setSelectedHoleId(null);
    toast.success('Mounting hole deleted');
  }, [guardMutation, selectedHoleId, pcb, onUpdatePcb]);

  const handleAddMountingHole = useCallback(() => {
    if (!guardMutation('add mounting holes')) return;
    if (!onUpdatePcb) return;
    const baseHoles: PcbMountingHole[] = pcb.mountingHoles && pcb.mountingHoles.length > 0
      ? pcb.mountingHoles
      : [
          { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
        ];
    const newHoleX = Math.round(pcb.widthMm / 2);
    const newHoleY = Math.round(pcb.heightMm / 2);
    const newHoleId = `hole_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newHole: PcbMountingHole = {
      id: newHoleId,
      xMm: newHoleX,
      yMm: newHoleY,
      x: newHoleX,
      y: newHoleY,
      drillMm: 3.2,
      outerMm: 6.0,
      diameterMm: 3.2,
      isCustomMoved: true,
    };
    onUpdatePcb({ ...pcb, mountingHoles: [...baseHoles, newHole] });
    setSelectedHoleId(newHoleId);
    setSelectedCompId(null);
    setSelectedTrackId(null);
    setSelectedTextId(null);
    setSidebarTab('inspector');
    toast.success(`Added M3 mounting hole at (${newHoleX}, ${newHoleY}) mm`);
  }, [guardMutation, pcb, onUpdatePcb]);

  const handleResetCornerHoles = useCallback(() => {
    if (!guardMutation('reset mounting holes')) return;
    if (!onUpdatePcb) return;
    const cornerInset = 5.0;
    const w = pcb.widthMm;
    const h = pcb.heightMm;
    const standardCorners: PcbMountingHole[] = [
      { id: 'mount_tl', xMm: cornerInset, yMm: cornerInset, x: cornerInset, y: cornerInset, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2, isCustomMoved: false },
      { id: 'mount_tr', xMm: w - cornerInset, yMm: cornerInset, x: w - cornerInset, y: cornerInset, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2, isCustomMoved: false },
      { id: 'mount_bl', xMm: cornerInset, yMm: h - cornerInset, x: cornerInset, y: h - cornerInset, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2, isCustomMoved: false },
      { id: 'mount_br', xMm: w - cornerInset, yMm: h - cornerInset, x: w - cornerInset, y: h - cornerInset, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2, isCustomMoved: false },
    ];
    onUpdatePcb({ ...pcb, mountingHoles: standardCorners });
    setSelectedHoleId(null);
    toast.success('Reset 4 corner M3 mounting holes to (5mm, 5mm) insets');
  }, [guardMutation, pcb, onUpdatePcb]);

  // ------------------------------------------------------------------
  // Phase 2: Shape Studio & Component Staging Isolated Helpers
  // ------------------------------------------------------------------
  const handleApplyBoardDimensions = useCallback(
    (rawW: number, rawH: number, changedAxis?: 'w' | 'h') => {
      if (!guardMutation('resize the PCB board')) return;
      const clampedW = Math.max(20, Math.min(300, Number(rawW) || 20));
      const clampedH = Math.max(20, Math.min(300, Number(rawH) || 20));
      let nextW = clampedW;
      let nextH = clampedH;

      if (aspectLocked && changedAxis) {
        const ratio = pcb.boardShape?.aspectRatio || (pcb.widthMm / Math.max(1, pcb.heightMm));
        if (changedAxis === 'w') {
          nextH = Math.round(Math.max(20, Math.min(300, clampedW / ratio)) * 10) / 10;
        } else {
          nextW = Math.round(Math.max(20, Math.min(300, clampedH * ratio)) * 10) / 10;
        }
      }

      setBoardWidth(nextW);
      setBoardHeight(nextH);

      if (onUpdatePcb) {
        const baseHoles: PcbMountingHole[] =
          pcb.mountingHoles && pcb.mountingHoles.length > 0
            ? pcb.mountingHoles
            : [
                { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
              ];
        const updatedHoles: PcbMountingHole[] = baseHoles.map((h) => {
          let nx = h.x ?? h.xMm ?? 5.0;
          let ny = h.y ?? h.yMm ?? 5.0;
          if (!h.isCustomMoved && (h.id === 'mount_tr' || h.id === 'mount_br' || h.id === 'm3_tr' || h.id === 'm3_br' || Math.abs(nx - (pcb.widthMm - 5.0)) < 1.5)) {
            nx = nextW - 5.0;
          }
          if (!h.isCustomMoved && (h.id === 'mount_bl' || h.id === 'mount_br' || h.id === 'm3_bl' || h.id === 'm3_br' || Math.abs(ny - (pcb.heightMm - 5.0)) < 1.5)) {
            ny = nextH - 5.0;
          }
          return { ...h, x: nx, xMm: nx, y: ny, yMm: ny };
        });

        const nextBoardShape = pcb.boardShape
          ? resizeBoardShape(pcb.boardShape, pcb.widthMm, pcb.heightMm, nextW, nextH)
          : undefined;

        onUpdatePcb({
          ...pcb,
          widthMm: nextW,
          heightMm: nextH,
          mountingHoles: updatedHoles,
          ...(nextBoardShape ? { boardShape: nextBoardShape } : {}),
        });
      } else if (onUpdateDimensions) {
        onUpdateDimensions(nextW, nextH);
      }
    },
    [aspectLocked, guardMutation, onUpdateDimensions, onUpdatePcb, pcb]
  );

  const handleSelectShapePreset = useCallback(
    (presetId: PcbShapePresetId) => {
      if (!guardMutation('change the PCB board shape')) return;
      if (!onUpdatePcb) return;
      if (presetId === 'rectangle') {
        const rectShape = buildPresetBoardShape('rectangle', boardWidth, boardHeight, {}, aspectLocked);
        onUpdatePcb({ ...pcb, boardShape: rectShape });
        setStudioToolMode('none');
        setSelectedVertexIdx(null);
        setSelectedSegmentIdx(null);
        toast.success('Applied Rectangle PCB outline');
        return;
      }
      const nextShape = buildPresetBoardShape(presetId, boardWidth, boardHeight, undefined, aspectLocked);
      onUpdatePcb({ ...pcb, boardShape: nextShape });
      setStudioToolMode('none');
      setDraftPoints([]);
      setSelectedVertexIdx(null);
      setSelectedSegmentIdx(null);
      const label = SHAPE_PRESET_CATALOG.find((c) => c.id === presetId)?.label || presetId;
      toast.success(`Applied ${label} board shape`);
    },
    [aspectLocked, boardHeight, boardWidth, guardMutation, onUpdatePcb, pcb]
  );

  const handleUpdateShapeParam = useCallback(
    (key: keyof PcbShapeParams, value: number) => {
      if (!guardMutation('customize PCB shape parameters')) return;
      if (!onUpdatePcb) return;
      const activePreset = pcb.boardShape?.preset && pcb.boardShape.preset !== 'custom'
        ? pcb.boardShape.preset
        : 'rounded_rect';
      const nextParams: PcbShapeParams = {
        ...(pcb.boardShape?.params || {}),
        [key]: value,
      };
      if (key === 'innerRadiusMm') {
        delete nextParams.ringThicknessMm;
      } else if (key === 'ringThicknessMm') {
        delete nextParams.innerRadiusMm;
      }
      const nextShape = buildPresetBoardShape(activePreset, boardWidth, boardHeight, nextParams, aspectLocked);
      onUpdatePcb({ ...pcb, boardShape: nextShape });
    },
    [aspectLocked, boardHeight, boardWidth, guardMutation, onUpdatePcb, pcb]
  );

  const handleCommitDraftOutline = useCallback(
    (pointsToCommit?: PcbOutlinePoint[]) => {
      if (!guardMutation('save custom board outline')) return;
      if (!onUpdatePcb) return;
      const rawPts = pointsToCommit || draftPoints;
      if (rawPts.length < 3) {
        toast.info('Place at least 3 points to create a closed board outline');
        return;
      }
      const pts =
        studioToolMode === 'bezier'
          ? smoothPointsToCurveOutline(rawPts, 0.24)
          : rawPts;
      const nextShape: PcbBoardShapeSpec = {
        preset: 'custom',
        params: pcb.boardShape?.params || {},
        aspectLocked,
        aspectRatio: Math.round((boardWidth / Math.max(1, boardHeight)) * 100) / 100,
        outlinePoints: pts,
        holes: pcb.boardShape?.holes,
      };
      onUpdatePcb({ ...pcb, boardShape: nextShape });
      setDraftPoints([]);
      setBezierDragAnchor(null);
      setStudioToolMode('none');
      toast.success(
        studioToolMode === 'bezier'
          ? `Closed smooth Curve/Arc outline (${pts.length} nodes)`
          : `Closed custom board outline (${pts.length} nodes)`
      );
    },
    [aspectLocked, boardHeight, boardWidth, draftPoints, guardMutation, onUpdatePcb, pcb, studioToolMode]
  );

  const handleResetToDefaultRectangle = useCallback(() => {
    if (!guardMutation('reset PCB board outline')) return;
    if (!onUpdatePcb) return;
    const { boardShape: _removed, ...rest } = pcb;
    onUpdatePcb(rest);
    setStudioToolMode('none');
    setDraftPoints([]);
    setSelectedVertexIdx(null);
    setSelectedSegmentIdx(null);
    toast.info('Reset to default rectangular PCB outline');
  }, [guardMutation, onUpdatePcb, pcb]);

  const handleUpdateSegmentGeometry = useCallback(
    (segIdx: number, nextLengthMm?: number, nextAngleDeg?: number) => {
      if (!guardMutation('edit PCB outline dimensions')) return;
      if (!onUpdatePcb || !pcb.boardShape || pcb.boardShape.outlinePoints.length < 3) return;
      const pts = pcb.boardShape.outlinePoints.map((p) => ({ ...p }));
      const n = pts.length;
      const p1 = pts[segIdx % n];
      const nextIdx = (segIdx + 1) % n;
      const p2 = pts[nextIdx];
      const curDx = p2.x - p1.x;
      const curDy = p2.y - p1.y;
      const curLen = Math.max(0.5, Math.hypot(curDx, curDy));
      const curAngle = (Math.atan2(curDy, curDx) * 180) / Math.PI;
      const len = nextLengthMm !== undefined ? Math.max(0.5, Math.min(300, nextLengthMm)) : curLen;
      const rad = (((nextAngleDeg !== undefined ? nextAngleDeg : curAngle)) * Math.PI) / 180;
      pts[nextIdx] = {
        ...p2,
        x: Math.round(Math.max(0, Math.min(boardWidth, p1.x + len * Math.cos(rad))) * 100) / 100,
        y: Math.round(Math.max(0, Math.min(boardHeight, p1.y + len * Math.sin(rad))) * 100) / 100,
      };
      onUpdatePcb({
        ...pcb,
        boardShape: { ...pcb.boardShape, preset: 'custom', outlinePoints: pts },
      });
    },
    [boardHeight, boardWidth, guardMutation, onUpdatePcb, pcb]
  );

  const handleDeleteSelectedVertex = useCallback(() => {
    if (!guardMutation('delete PCB outline vertices')) return;
    if (!onUpdatePcb || !pcb.boardShape || selectedVertexIdx === null) return;
    if (pcb.boardShape.outlinePoints.length <= 3) {
      toast.info('A closed PCB outline requires at least 3 vertices');
      return;
    }
    const nextPts = pcb.boardShape.outlinePoints.filter((_, idx) => idx !== selectedVertexIdx);
    onUpdatePcb({
      ...pcb,
      boardShape: { ...pcb.boardShape, preset: 'custom', outlinePoints: nextPts },
    });
    setSelectedVertexIdx(null);
    toast.success('Removed outline vertex');
  }, [guardMutation, onUpdatePcb, pcb, selectedVertexIdx]);

  const handleAutoPlaceInsideShape = useCallback(
    (onlyOutside: boolean = false) => {
      if (!guardMutation('auto-place PCB components')) return;
      if (!onUpdatePcb) return;
      const { nextPcb, placedCount, outsideRemaining } = autoPlaceComponentsInsideShape(
        pcb,
        components,
        onlyOutside
      );

      let finalPcb = nextPcb;
      if (wires.length > 0) {
        const manualTracks = nextPcb.tracks.filter((t) => t.isManual);
        const nonViaPads = nextPcb.pads.filter((p) => p.componentId !== 'VIA');
        const { tracks: autoTracks, vias } = PcbAutoRouter.route(
          nonViaPads,
          wires,
          nextPcb.widthMm,
          nextPcb.heightMm,
          { defaultSignalWidthMm: traceWidth, powerTrackWidthMm: Math.max(traceWidth * 2, 0.8) },
          components
        );
        const inShapeAutoTracks = filterTracksInsideBoardShape(
          autoTracks,
          nextPcb.widthMm,
          nextPcb.heightMm,
          nextPcb.boardShape,
          0.75
        );
        const inShapeVias = nextPcb.boardShape
          ? vias.filter((v) =>
              isPointInBoardShape(v.x, v.y, nextPcb.widthMm, nextPcb.heightMm, nextPcb.boardShape, 0.9)
            )
          : vias;
        const combinedTracks = [...manualTracks, ...inShapeAutoTracks];
        const combinedPads = [...nonViaPads, ...inShapeVias];
        const drcFresh = DrcEngine.runChecks(
          { ...nextPcb, pads: combinedPads, tracks: combinedTracks },
          { wires }
        );
        setDrcViolations(drcFresh);
        finalPcb = {
          ...nextPcb,
          pads: combinedPads,
          tracks: combinedTracks,
          drcErrors: drcFresh.map((v) => ({ id: v.id, message: v.message, severity: v.severity })),
        };
      } else {
        const drcFresh = DrcEngine.runChecks(nextPcb, { wires });
        setDrcViolations(drcFresh);
        finalPcb = {
          ...nextPcb,
          drcErrors: drcFresh.map((v) => ({ id: v.id, message: v.message, severity: v.severity })),
        };
      }

      onUpdatePcb(finalPcb);
      if (outsideRemaining > 0) {
        toast.warning(`Placed ${placedCount} component(s); ${outsideRemaining} need larger outline dimensions`);
      } else {
        toast.success(`Placed ${placedCount} component(s) cleanly inside active board shape`);
      }
    },
    [components, guardMutation, onUpdatePcb, pcb, traceWidth, wires]
  );

  const stagingComponentsList = useMemo(() => {
    const physicalSch = components.filter((c) => !isVirtualSchematicSymbol(c.type));
    const schMap = new Map(physicalSch.map((c) => [c.id, c]));
    const rows: {
      componentId: string;
      designator: string;
      label: string;
      value: string;
      footprint: string;
      x?: number;
      y?: number;
      isPlaced: boolean;
      isInside: boolean;
      schComp?: CircuitComponent;
    }[] = [];

    const seen = new Set<string>();
    (pcb.components || []).forEach((pc) => {
      if (isVirtualSchematicSymbol(pc.type)) return;
      seen.add(pc.componentId);
      const spec = resolvePhysicalSpec(pc.type, pc.footprint);
      const checkMargin = Math.max(1.5, Math.min(spec.bodyDimensionsMm?.width || 8, spec.bodyDimensionsMm?.depth || 6) * 0.25);
      const inside = isPointInBoardShape(
        pc.x,
        pc.y,
        pcb.widthMm,
        pcb.heightMm,
        pcb.boardShape,
        checkMargin
      );
      rows.push({
        componentId: pc.componentId,
        designator: pc.designator || pc.label,
        label: pc.label,
        value: pc.value || '',
        footprint: pc.footprint || '',
        x: pc.x,
        y: pc.y,
        isPlaced: true,
        isInside: inside,
        schComp: schMap.get(pc.componentId),
      });
    });

    physicalSch.forEach((sc) => {
      if (seen.has(sc.id)) return;
      rows.push({
        componentId: sc.id,
        designator: sc.designator || sc.label,
        label: sc.label,
        value: sc.value || '',
        footprint: sc.footprint || '',
        isPlaced: false,
        isInside: false,
        schComp: sc,
      });
    });

    const q = stagingSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.designator.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.value.toLowerCase().includes(q) ||
        r.footprint.toLowerCase().includes(q)
    );
  }, [components, pcb.boardShape, pcb.components, pcb.heightMm, pcb.widthMm, stagingSearch]);

  const handleCancelStudioTool = useCallback(() => {
    setStudioToolMode('none');
    setDraftPoints([]);
    setCutoutDragRect(null);
    setBezierDragAnchor(null);
    setDraggingVertexIdx(null);
    setDraggingControlIdx(null);
    setSelectedVertexIdx(null);
    setSelectedSegmentIdx(null);
    setSelectedHoleOutlineIdx(null);
  }, []);

  const activateStudioTool = useCallback(
    (
      mode: 'polygon' | 'bezier' | 'freehand' | 'cutout_sub' | 'cutout_add' | 'edit_nodes' | 'place_component'
    ) => {
      if (!guardMutation('use Shape Studio editing tools')) return;
      setDraftPoints([]);
      setCutoutDragRect(null);
      setBezierDragAnchor(null);
      setDraggingVertexIdx(null);
      setDraggingControlIdx(null);
      setSelectedVertexIdx(null);
      setSelectedSegmentIdx(null);
      setSelectedHoleOutlineIdx(null);
      // Guard against accidental track/pad/hole deletion or routing collision while Shape Studio tool is active
      setRoutingStartPad(null);
      setSelectedTrackId(null);
      setSelectedPadId(null);
      setSelectedTextId(null);
      setSelectedHoleId(null);
      setStudioToolMode((prev) => (prev === mode ? 'none' : mode));
    },
    [guardMutation]
  );

  const handleInsertVertexOnSegment = useCallback(
    (segIdx: number) => {
      if (!guardMutation('edit PCB outline nodes')) return;
      if (!onUpdatePcb || !pcb.boardShape) return;
      const { nextShape, insertedIdx } = insertOutlineVertexOnSegment(pcb.boardShape, segIdx);
      onUpdatePcb({ ...pcb, boardShape: nextShape });
      setSelectedVertexIdx(insertedIdx);
      setSelectedSegmentIdx(null);
      toast.success(`Inserted outline node #${insertedIdx + 1}`);
    },
    [guardMutation, onUpdatePcb, pcb]
  );

  const handleToggleSelectedVertexCurve = useCallback(() => {
    if (!guardMutation('edit PCB outline curves')) return;
    if (!onUpdatePcb || !pcb.boardShape || selectedVertexIdx === null) return;
    const nextShape = toggleOutlineVertexCurve(pcb.boardShape, selectedVertexIdx, boardWidth, boardHeight);
    onUpdatePcb({ ...pcb, boardShape: nextShape });
    const pt = nextShape.outlinePoints[selectedVertexIdx];
    toast.info(pt?.cx !== undefined ? 'Enabled Bezier curve handle on node' : 'Converted segment to straight line');
  }, [boardHeight, boardWidth, guardMutation, onUpdatePcb, pcb, selectedVertexIdx]);

  const handleUpdateSelectedVertexCoord = useCallback(
    (axis: 'x' | 'y', val: number) => {
      if (!guardMutation('edit PCB outline coordinates')) return;
      if (!onUpdatePcb || !pcb.boardShape || selectedVertexIdx === null || !Number.isFinite(val)) return;
      const clamped = Math.round(Math.max(0, Math.min(axis === 'x' ? boardWidth : boardHeight, val)) * 100) / 100;
      const nextPts = pcb.boardShape.outlinePoints.map((pt, idx) =>
        idx === selectedVertexIdx ? { ...pt, [axis]: clamped } : pt
      );
      onUpdatePcb({
        ...pcb,
        boardShape: { ...pcb.boardShape, preset: 'custom', outlinePoints: nextPts },
      });
    },
    [boardHeight, boardWidth, guardMutation, onUpdatePcb, pcb, selectedVertexIdx]
  );

  const handleDeleteSelectedHoleOutline = useCallback(() => {
    if (!guardMutation('delete board cutouts')) return;
    if (!onUpdatePcb || !pcb.boardShape || selectedHoleOutlineIdx === null) return;
    const nextShape = deleteOutlineCutoutHole(pcb.boardShape, selectedHoleOutlineIdx);
    onUpdatePcb({ ...pcb, boardShape: nextShape });
    setSelectedHoleOutlineIdx(null);
    toast.success('Deleted selected board cutout');
  }, [guardMutation, onUpdatePcb, pcb, selectedHoleOutlineIdx]);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (!isAuthenticated) {
          e.stopPropagation();
          e.stopImmediatePropagation?.();
        }
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        if (!isAuthenticated) {
          e.stopPropagation();
          e.stopImmediatePropagation?.();
        }
        handleRedo();
        return;
      }

      if (e.key === 'Enter' && (studioToolMode === 'polygon' || studioToolMode === 'bezier') && draftPoints.length >= 3) {
        e.preventDefault();
        handleCommitDraftOutline();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (studioToolMode === 'edit_nodes') {
          if (selectedVertexIdx !== null) {
            e.preventDefault();
            handleDeleteSelectedVertex();
          } else if (selectedHoleOutlineIdx !== null) {
            e.preventDefault();
            handleDeleteSelectedHoleOutline();
          }
          return;
        }
        if (studioToolMode !== 'none') {
          return;
        }
        if (selectedTextId && onUpdatePcb) {
          e.preventDefault();
          handleDeleteSelectedText();
        } else if (selectedTrackId && onUpdatePcb) {
          e.preventDefault();
          if (!guardMutation('delete copper traces')) return;
          const nextTracks = pcb.tracks.filter((t) => t.id !== selectedTrackId);
          onUpdatePcb({ ...pcb, tracks: nextTracks });
          setSelectedTrackId(null);
          toast.success('Copper track deleted');
        } else if (selectedHoleId && onUpdatePcb) {
          e.preventDefault();
          handleDeleteSelectedHole();
        }
      } else if (e.key === 'Escape') {
        if (studioToolMode !== 'none') {
          e.preventDefault();
          handleCancelStudioTool();
          return;
        }
        handleCancelStudioTool();
        setRoutingStartPad(null);
        setSelectedTrackId(null);
        setSelectedPadId(null);
        setSelectedCompId(null);
        setSelectedTextId(null);
        setSelectedHoleId(null);
        setIsDraggingComp(false);
        setIsDraggingText(false);
        setIsDraggingHole(false);
        setIsAddingText(false);
        setToolMode('select');
        setIsExportMenuOpen(false);
        setPcbContextMenu(null);
      } else if (studioToolMode !== 'none') {
        // Prevent single-letter canvas hotkeys from colliding with active Shape Studio tools
        return;
      } else if (e.key === 'r' || e.key === 'R') {
        if (selectedTextId && onUpdatePcb) {
          e.preventDefault();
          handleRotateSelectedText();
        } else if (selectedCompId && pcb.components && onUpdatePcb) {
          e.preventDefault();
          handleRotateSelectedComponent();
        } else {
          setToolMode((m) => (m === 'route' ? 'select' : 'route'));
          setRoutingStartPad(null);
        }
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        if (!guardMutation('add silkscreen text')) {
          e.stopPropagation();
          return;
        }
        setIsAddingText((prev) => !prev);
      } else if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        if (!guardMutation('route copper traces')) {
          e.stopPropagation();
          return;
        }
        setToolMode('route');
        setRoutingStartPad(null);
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setToolMode((m) => (m === 'pan' ? 'select' : 'pan'));
        setRoutingStartPad(null);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setToolMode('select');
        setRoutingStartPad(null);
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        handleInsertPlatedVia();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedTrackId,
    selectedCompId,
    selectedTextId,
    selectedHoleId,
    routingStartPad,
    mouseCoord,
    activeLayer,
    pcb,
    onUpdatePcb,
    snapCoord,
    handleRotateSelectedComponent,
    handleRotateSelectedText,
    handleDeleteSelectedText,
    handleDeleteSelectedHole,
    traceWidth,
    handleInsertPlatedVia,
    handleUndo,
    handleRedo,
    studioToolMode,
    draftPoints,
    selectedVertexIdx,
    selectedHoleOutlineIdx,
    handleCommitDraftOutline,
    handleDeleteSelectedVertex,
    handleDeleteSelectedHoleOutline,
    handleCancelStudioTool,
  ]);

  // Dismiss PCB Layout right-click menu cleanly when clicking anywhere else on console/viewport
  useEffect(() => {
    if (!pcbContextMenu) return;
    const handleOutside = (e: Event) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-testid="pcb-context-menu"]')) return;
      setPcbContextMenu(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPcbContextMenu(null);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [pcbContextMenu]);

  // Run full Auto-Router with Manhattan 45-chamfered tracks
  const handleAutoRoute = () => {
    if (!guardMutation('auto-route PCB traces')) return;
    if (!onUpdatePcb) return;
    const { tracks: routedTracks, vias } = PcbAutoRouter.route(
      pcb.pads,
      wires,
      boardWidth,
      boardHeight,
      { defaultSignalWidthMm: traceWidth, powerTrackWidthMm: Math.max(traceWidth * 2, 0.8) },
      components
    );

    // Filter out previous auto-routed vias to eliminate duplicate keys & duplicate vias
    const nonViaPads = pcb.pads.filter((p) => p.componentId !== 'VIA');
    const updatedPads = [...nonViaPads, ...vias];
    const drcViolationsFresh = DrcEngine.runChecks({ ...pcb, pads: updatedPads, tracks: routedTracks }, { wires });

    onUpdatePcb({
      ...pcb,
      pads: updatedPads,
      tracks: routedTracks,
      drcErrors: drcViolationsFresh.map((v) => ({ id: v.id, message: v.message, severity: v.severity })),
    });

    setDrcViolations(drcViolationsFresh);
    toast.success(`Auto-routed ${routedTracks.length} tracks with ${vias.length} layer-hop vias`);
  };

  // Courtyard-Aware Zero-Overlap Auto-Placement & Dynamic Board Auto-Sizing
  const handleAutoPlace = useCallback(() => {
    if (!guardMutation('auto-place PCB components')) return;
    if (!onUpdatePcb) return;
    if (pcb.boardShape && pcb.boardShape.outlinePoints.length >= 3) {
      handleAutoPlaceInsideShape(false);
      return;
    }
    const newPcb = PcbGenerator.generatePcbFromSchematic(components, wires);
    onUpdatePcb(newPcb);
    if (onUpdateDimensions) {
      onUpdateDimensions(newPcb.widthMm, newPcb.heightMm);
    }
    toast.success(`Auto-placed ${newPcb.components?.length || 0} components (${newPcb.widthMm}×${newPcb.heightMm}mm board)`);
  }, [components, guardMutation, handleAutoPlaceInsideShape, onUpdateDimensions, onUpdatePcb, pcb.boardShape, wires]);

  // Clear all tracks
  const handleClearAllTraces = () => {
    if (!guardMutation('clear PCB copper traces')) return;
    if (!onUpdatePcb) return;
    onUpdatePcb({
      ...pcb,
      tracks: [],
    });
    setSelectedTrackId(null);
    setRoutingStartPad(null);
    toast.info('Cleared all copper traces');
  };

  // Auto-Fix DRC Clearances
  const handleFixDrcClearances = () => {
    if (!guardMutation('apply PCB DRC auto-fixes')) return;
    if (!onUpdatePcb) return;
    const fixedPcb = DrcEngine.autoFixClearances(pcb, 0.25);
    onUpdatePcb(fixedPcb);
    const violations = DrcEngine.runChecks(fixedPcb, { wires });
    setDrcViolations(violations);
    toast.success('Applied automatic minimum trace width & clearance corrections');
  };

  // Multi-Format Manufacturing File Exporters
  const handleDownloadGerberZip = () => {
    setIsExportMenuOpen(false);
    if (onExportProject) {
      onExportProject('gerber-zip');
    } else if (onExportGerber) {
      onExportGerber();
    } else {
      GerberExporter.exportGerberZip(pcb, components, projectTitle);
    }
  };

  const handleDownloadBomCsv = () => {
    setIsExportMenuOpen(false);
    const csv = GerberExporter.exportBomCsv(components);
    GerberExporter.downloadFile(`${projectTitle}_BOM.csv`, csv, 'text/csv');
    toast.success('Downloaded Bill of Materials (BOM.csv)');
  };

  const handleDownloadPickAndPlaceCsv = () => {
    setIsExportMenuOpen(false);
    const csv = GerberExporter.exportPickAndPlaceCsv(pcb);
    GerberExporter.downloadFile(`${projectTitle}_CPL.csv`, csv, 'text/csv');
    toast.success('Downloaded Pick & Place Centroid (CPL.csv)');
  };

  const handleDownloadBlueprintSvg = () => {
    setIsExportMenuOpen(false);
    const svg = GerberExporter.exportBlueprintSvg(pcb);
    GerberExporter.downloadFile(`${projectTitle}_Blueprint.svg`, svg, 'image/svg+xml');
    toast.success('Downloaded 2D Vector Blueprint (Blueprint.svg)');
  };

  // ----------------------------------------------------
  // 2D PCB Canvas Drawing Effect
  // ----------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Dark EDA board canvas background
    ctx.fillStyle = '#050D1A';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);

    const { scale, offsetX, offsetY } = computePcbViewportMetrics(
      width,
      height,
      pcb.widthMm,
      pcb.heightMm,
      zoomLevel
    );

    // EDA background grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    const gridPx = gridSpacingMm * scale;
    if (gridPx > 6) {
      for (let x = offsetX % gridPx; x < width; x += gridPx) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = offsetY % gridPx; y < height; y += gridPx) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // 1. Draw FR4 Board Substrate (Custom Shape Studio outline or default rectangle)
    ctx.fillStyle = '#0B1117';
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 2;
    const hasCustomBoardShape = Boolean(pcb.boardShape && pcb.boardShape.outlinePoints.length >= 3);
    if (hasCustomBoardShape && pcb.boardShape) {
      traceBoardShapePath(ctx, pcb.boardShape, offsetX, offsetY, scale);
      ctx.fill('evenodd');
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(offsetX, offsetY, pcb.widthMm * scale, pcb.heightMm * scale, 8 * zoomLevel);
      ctx.fill();
      ctx.stroke();
    }

    // 1.1 Ground Pour / GND Plane (KiCad / Altium Professional 2-Layer Standard)
    // Strictly beneath signal tracks, with isolation clearance around non-GND pads/vias and traces.
    if (visibleLayers.copperPour && gndPourLayer !== 'off') {
      const margin = 1.8 * scale;
      const isBottomGnd = gndPourLayer === 'bottom_copper';

      ctx.save();
      if (hasCustomBoardShape && pcb.boardShape) {
        traceBoardShapePath(ctx, pcb.boardShape, offsetX, offsetY, scale);
        ctx.clip('evenodd');
      }

      // Subtle translucent ground pour plane (B.Cu blue or F.Cu red)
      ctx.fillStyle = isBottomGnd ? 'rgba(37, 99, 235, 0.22)' : 'rgba(239, 68, 68, 0.18)';
      ctx.fillRect(offsetX + margin, offsetY + margin, pcb.widthMm * scale - margin * 2, pcb.heightMm * scale - margin * 2);
      ctx.strokeStyle = isBottomGnd ? 'rgba(59, 130, 246, 0.5)' : 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(offsetX + margin, offsetY + margin, pcb.widthMm * scale - margin * 2, pcb.heightMm * scale - margin * 2);

      // Isolation clearance gaps around non-GND through-hole pads & vias
      pcb.pads.forEach((pad) => {
        const isGnd = pad.netId === 'GND' || pad.pinId.toLowerCase().includes('gnd');
        if (!isGnd) {
          const px = offsetX + pad.x * scale;
          const py = offsetY + pad.y * scale;
          const clearR = (pad.diameterMm * scale) / 2 + 0.6 * scale;
          ctx.fillStyle = '#0B1117';
          ctx.beginPath();
          if (pad.shape === 'rect') {
            ctx.fillRect(px - clearR, py - clearR, clearR * 2, clearR * 2);
          } else {
            ctx.arc(px, py, clearR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });

      // Isolation clearance gaps around non-GND traces on this pour layer
      const pourTrackLayer = isBottomGnd ? 'bottom_copper' : 'top_copper';
      ctx.strokeStyle = '#0B1117';
      ctx.lineWidth = 1.5 * scale;
      ctx.lineCap = 'round';
      pcb.tracks
        .filter((t) => t.layer === pourTrackLayer && t.netId !== 'GND')
        .forEach((t) => {
          ctx.beginPath();
          ctx.moveTo(offsetX + t.from.x * scale, offsetY + t.from.y * scale);
          ctx.lineTo(offsetX + t.to.x * scale, offsetY + t.to.y * scale);
          ctx.stroke();
        });

      ctx.restore();

      // Silkscreen / Copper zone indicator in top-left corner
      ctx.fillStyle = isBottomGnd ? 'rgba(59, 130, 246, 0.85)' : 'rgba(239, 68, 68, 0.85)';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(
        isBottomGnd ? 'B.Cu GND ZONE (COPPER POUR)' : 'F.Cu GND ZONE (COPPER POUR)',
        offsetX + margin + 6,
        offsetY + margin + 12
      );
    }

    // 2. Corner M3 Mounting Holes (Single source of truth synchronized with 3D PCB View)
    const effectiveHoles: PcbMountingHole[] =
      pcb.mountingHoles && pcb.mountingHoles.length > 0
        ? pcb.mountingHoles
        : [
            { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
            { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
            { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
            { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
          ];

    effectiveHoles.forEach((hole, idx) => {
      const hId = hole.id || `m3_${idx}`;
      const isSelected = hId === selectedHoleId;
      const posX = hole.xMm ?? hole.x ?? 0;
      const posY = hole.yMm ?? hole.y ?? 0;
      const drill = hole.drillMm ?? hole.diameterMm ?? 3.2;
      const outer = hole.outerMm ?? (drill + 2.8);
      const hx = offsetX + posX * scale;
      const hy = offsetY + posY * scale;
      const padR = (outer / 2) * scale;
      const drillR = (drill / 2) * scale;

      // Outer ENIG gold annular ring
      ctx.fillStyle = '#D4AF37';
      ctx.beginPath();
      ctx.arc(hx, hy, padR, 0, Math.PI * 2);
      ctx.fill();

      // Inner see-through drill hole bore
      ctx.fillStyle = '#050D1A';
      ctx.beginPath();
      ctx.arc(hx, hy, drillR, 0, Math.PI * 2);
      ctx.fill();

      // Plated copper barrel edge
      ctx.strokeStyle = '#C87D55';
      ctx.lineWidth = Math.max(1, 0.25 * scale);
      ctx.beginPath();
      ctx.arc(hx, hy, drillR, 0, Math.PI * 2);
      ctx.stroke();

      // Selection halo if selected
      if (isSelected) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hx, hy, padR + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Small silkscreen label
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `bold ${Math.max(8, Math.round(1.1 * scale))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('M3', hx, hy + padR + 1.5);
    });

    // 2.1 CAD Dimensions & Outer Extension Lines
    const pcbW = pcb.widthMm * scale;
    const pcbH = pcb.heightMm * scale;

    ctx.strokeStyle = '#06B6D4';
    ctx.lineWidth = 1;
    // Top dimension
    ctx.beginPath();
    ctx.moveTo(offsetX, offsetY - 14);
    ctx.lineTo(offsetX + pcbW, offsetY - 14);
    ctx.stroke();

    ctx.fillStyle = '#042F2E';
    ctx.strokeStyle = '#0D9488';
    ctx.fillRect(offsetX + pcbW / 2 - 34, offsetY - 22, 68, 16);
    ctx.strokeRect(offsetX + pcbW / 2 - 34, offsetY - 22, 68, 16);
    ctx.fillStyle = '#2DD4BF';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`${pcb.widthMm.toFixed(1)} mm`, offsetX + pcbW / 2 - 24, offsetY - 10);

    // Left dimension
    ctx.strokeStyle = '#06B6D4';
    ctx.beginPath();
    ctx.moveTo(offsetX - 14, offsetY);
    ctx.lineTo(offsetX - 14, offsetY + pcbH);
    ctx.stroke();

    ctx.fillStyle = '#042F2E';
    ctx.strokeStyle = '#0D9488';
    ctx.fillRect(offsetX - 58, offsetY + pcbH / 2 - 8, 52, 16);
    ctx.strokeRect(offsetX - 58, offsetY + pcbH / 2 - 8, 52, 16);
    ctx.fillStyle = '#2DD4BF';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`${pcb.heightMm.toFixed(1)} mm`, offsetX - 54, offsetY + pcbH / 2 + 4);

    // 3. Ratsnest (Airwires) - Live connection guides
    if (visibleLayers.ratsnest && wires.length > 0) {
      const padLookup = new Map<string, { x: number; y: number }>();
      pcb.pads.forEach((p) => padLookup.set(`${p.componentId}:${p.pinId}`, { x: p.x, y: p.y }));

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      wires.forEach((wire) => {
        const p1 = padLookup.get(`${wire.fromCompId}:${wire.fromPinId}`);
        const p2 = padLookup.get(`${wire.toCompId}:${wire.toPinId}`);
        if (p1 && p2) {
          const isConnected = pcb.tracks.some((t) => {
            const near1 = Math.hypot(t.from.x - p1.x, t.from.y - p1.y) < 0.5 || Math.hypot(t.to.x - p1.x, t.to.y - p1.y) < 0.5;
            const near2 = Math.hypot(t.from.x - p2.x, t.from.y - p2.y) < 0.5 || Math.hypot(t.to.x - p2.x, t.to.y - p2.y) < 0.5;
            return near1 && near2;
          });

          if (!isConnected) {
            ctx.beginPath();
            ctx.moveTo(offsetX + p1.x * scale, offsetY + p1.y * scale);
            ctx.lineTo(offsetX + p2.x * scale, offsetY + p2.y * scale);
            ctx.stroke();
          }
        }
      });
      ctx.setLineDash([]);
    }

    // 4. Draw Bottom Copper Tracks (B.Cu - Blue)
    if (visibleLayers.bottomCopper) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const isLayerActive = activeLayer === 'bottom_copper';

      pcb.tracks
        .filter((t) => t.layer === 'bottom_copper')
        .forEach((t) => {
          const isSelected = t.id === selectedTrackId;
          const pxWidth = Math.max(t.widthMm * scale, isLayerActive ? 2.0 : 1.2);

          if (isSelected) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = pxWidth + 4;
            ctx.beginPath();
            ctx.moveTo(offsetX + t.from.x * scale, offsetY + t.from.y * scale);
            ctx.lineTo(offsetX + t.to.x * scale, offsetY + t.to.y * scale);
            ctx.stroke();
          }

          ctx.strokeStyle = isSelected
            ? '#F59E0B'
            : isLayerActive
            ? '#3B82F6'
            : 'rgba(59, 130, 246, 0.35)';
          ctx.lineWidth = pxWidth;
          ctx.beginPath();
          ctx.moveTo(offsetX + t.from.x * scale, offsetY + t.from.y * scale);
          ctx.lineTo(offsetX + t.to.x * scale, offsetY + t.to.y * scale);
          ctx.stroke();
        });
    }

    // 5. Draw Top Copper Tracks (F.Cu - Red)
    if (visibleLayers.topCopper) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const isLayerActive = activeLayer === 'top_copper';

      pcb.tracks
        .filter((t) => t.layer === 'top_copper')
        .forEach((t) => {
          const isSelected = t.id === selectedTrackId;
          const pxWidth = Math.max(t.widthMm * scale, isLayerActive ? 2.0 : 1.2);

          if (isSelected) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = pxWidth + 4;
            ctx.beginPath();
            ctx.moveTo(offsetX + t.from.x * scale, offsetY + t.from.y * scale);
            ctx.lineTo(offsetX + t.to.x * scale, offsetY + t.to.y * scale);
            ctx.stroke();
          }

          ctx.strokeStyle = isSelected
            ? '#F59E0B'
            : isLayerActive
            ? '#EF4444'
            : 'rgba(239, 68, 68, 0.35)';
          ctx.lineWidth = pxWidth;
          ctx.beginPath();
          ctx.moveTo(offsetX + t.from.x * scale, offsetY + t.from.y * scale);
          ctx.lineTo(offsetX + t.to.x * scale, offsetY + t.to.y * scale);
          ctx.stroke();
        });
    }

    // 6. Interactive 45°-Chamfered Rubberband Trace Preview
    if (routingStartPad && mouseCoord) {
      const sx = offsetX + routingStartPad.x * scale;
      const sy = offsetY + routingStartPad.y * scale;

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 5 * scale, 0, Math.PI * 2);
      ctx.stroke();

      const dx = mouseCoord.mmX - routingStartPad.x;
      const dy = mouseCoord.mmY - routingStartPad.y;
      const signX = Math.sign(dx) || 1;
      const signY = Math.sign(dy) || 1;
      const chamfer = Math.min(Math.abs(dx), Math.abs(dy));

      let midMmX = routingStartPad.x;
      let midMmY = routingStartPad.y;

      if (Math.abs(dx) >= Math.abs(dy)) {
        midMmX = routingStartPad.x + (Math.abs(dx) - chamfer) * signX;
        midMmY = routingStartPad.y;
      } else {
        midMmX = routingStartPad.x;
        midMmY = routingStartPad.y + (Math.abs(dy) - chamfer) * signY;
      }

      ctx.strokeStyle = activeLayer === 'top_copper' ? '#EF4444' : '#3B82F6';
      ctx.lineWidth = Math.max(traceWidth * scale, 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(offsetX + midMmX * scale, offsetY + midMmY * scale);
      ctx.lineTo(mouseCoord.canvasX, mouseCoord.canvasY);
      ctx.stroke();

      const distMm = Math.hypot(dx, dy);
      ctx.fillStyle = '#020617';
      ctx.fillRect(mouseCoord.canvasX + 8, mouseCoord.canvasY - 18, 54, 16);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      ctx.strokeRect(mouseCoord.canvasX + 8, mouseCoord.canvasY - 18, 54, 16);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(`${distMm.toFixed(1)} mm`, mouseCoord.canvasX + 11, mouseCoord.canvasY - 6);
    }

    // 7. Silkscreen Outlines and Tight, Legible Labels Right Beside Courtyards (Strictly ABOVE Copper Tracks)
    if (visibleLayers.silkscreen) {
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.font = 'bold 9px monospace';

      ctx.fillText('EI HOUSE ENG LAB', offsetX + 14 * scale, offsetY + 5.5 * scale);
      ctx.fillText(`REV 2.0 (${pcb.widthMm}x${pcb.heightMm}mm)`, offsetX + 14 * scale, offsetY + pcb.heightMm * scale - 4 * scale);

      // User Custom Silkscreen Texts
      if (pcb.texts && pcb.texts.length > 0) {
        pcb.texts.forEach((txt) => {
          const tx = offsetX + txt.xMm * scale;
          const ty = offsetY + txt.yMm * scale;
          const isTextSelected = txt.id === selectedTextId;
          const isTop = txt.layer === 'F.SilkS' || !txt.layer;

          ctx.save();
          ctx.translate(tx, ty);
          if (txt.rotation) {
            ctx.rotate((txt.rotation * Math.PI) / 180);
          }
          const fontPx = Math.max(9, Math.round((txt.fontSizeMm || 2.0) * scale));
          ctx.font = `bold ${fontPx}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          if (isTextSelected) {
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 3]);
            const textMetrics = ctx.measureText(txt.text);
            const boxW = textMetrics.width + 8;
            const boxH = fontPx + 6;
            ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
            ctx.setLineDash([]);
            ctx.fillStyle = '#38BDF8';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('↺ [R]', -boxW / 2 + 10, boxH / 2 + 8);
            ctx.font = `bold ${fontPx}px monospace`;
          }

          ctx.fillStyle = isTextSelected ? '#38BDF8' : isTop ? '#F8FAFC' : '#93C5FD';
          ctx.fillText(txt.text, 0, 0);
          ctx.restore();
        });
      }

      if (pcb.components) {
        pcb.components.filter((comp) => !isVirtualSchematicSymbol(comp.type)).forEach((comp) => {
          const cx = offsetX + comp.x * scale;
          const cy = offsetY + comp.y * scale;
          const isCompSelected = comp.componentId === selectedCompId;

          ctx.save();
          ctx.translate(cx, cy);
          if (comp.rotation) {
            ctx.rotate((comp.rotation * Math.PI) / 180);
          }

          const spec = resolvePhysicalSpec(comp.type, comp.footprint);
          const selW = (spec.courtyardMm?.width || spec.bodyDimensionsMm?.width || 12) * scale;
          const selH = (spec.courtyardMm?.depth || spec.bodyDimensionsMm?.depth || 10) * scale;

          if (isCompSelected) {
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(-selW / 2, -selH / 2, selW, selH);
            ctx.setLineDash([]);
            ctx.fillStyle = '#38BDF8';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('↺ [R]', -selW / 2 + 2, selH / 2 + 10);
          }

          // Render complete IPC-7351 production silkscreen
          FootprintRenderer.renderSilkscreen(ctx, comp, {
            scale,
            isSelected: isCompSelected,
            silkColor: isCompSelected ? '#38BDF8' : '#F8FAFC',
            is3dDecal: false,
          });

          ctx.restore();
        });
      }
    }

    // 8. Exposed Metallic Pads, Thermal Relief Spokes, Annular Rings & Drill Holes (Top Layer)
    pcb.pads.forEach((pad) => {
      const px = offsetX + pad.x * scale;
      const py = offsetY + pad.y * scale;
      const radius = (pad.diameterMm * scale) / 2;
      const isHovered = pad.id === hoveredPadId;
      const isStart = routingStartPad?.id === pad.id;
      const isSelected = pad.id === selectedPadId;
      const isVia = pad.componentId === 'VIA' || pad.id.startsWith('via_');
      const matchingComp = pcb.components?.find((c) => c.componentId === pad.componentId);
      const upperType = matchingComp ? (matchingComp.type || '').toUpperCase() : '';
      const upperVal = matchingComp ? (matchingComp.value || '').toUpperCase() : '';
      const isCeramicCap =
        upperType.includes('CAPACITOR') &&
        !upperType.includes('ELECTROLYTIC') &&
        !upperType.includes('RADIAL') &&
        !upperType.includes('TANTALUM') &&
        !upperVal.includes('UF') &&
        !upperVal.includes('µF');
      const isPlainResistor = upperType.includes('RESISTOR') && !upperType.includes('POT') && !upperType.includes('TRIMMER');
      const isNonPolarizedPassive = isCeramicCap || isPlainResistor;
      const isPin1 =
        !isNonPolarizedPassive &&
        (pad.pinId === '1' || pad.pinId.toLowerCase() === 'k' || pad.pinId.toLowerCase() === 'c' || pad.shape === 'rect');
      const isRect = !isVia && (pad.shape === 'rect' || isPin1);
      const isGnd = pad.netId === 'GND' || pad.pinId.toLowerCase().includes('gnd');

      // Thermal Relief 4-Spoke Cross for GND Pads connecting to Ground Pour
      if (isGnd && visibleLayers.copperPour && gndPourLayer !== 'off') {
        const spokeColor = gndPourLayer === 'bottom_copper' ? '#3B82F6' : '#EF4444';
        // Clearance isolation circular trough in substrate color
        ctx.strokeStyle = '#0B1117';
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.arc(px, py, radius + 1.2 * scale, 0, Math.PI * 2);
        ctx.stroke();

        // 4 orthogonal copper spokes connecting to ground pour (+ shape)
        ctx.strokeStyle = spokeColor;
        ctx.lineWidth = Math.max(1.5, 0.6 * scale);
        ctx.beginPath();
        ctx.moveTo(px - radius - 2.0 * scale, py);
        ctx.lineTo(px + radius + 2.0 * scale, py);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(px, py - radius - 2.0 * scale);
        ctx.lineTo(px, py + radius + 2.0 * scale);
        ctx.stroke();
      }

      // Solder Mask Relief / Clearance Ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (isRect) {
        ctx.strokeRect(px - radius - 1.5, py - radius - 1.5, (radius + 1.5) * 2, (radius + 1.5) * 2);
      } else {
        ctx.arc(px, py, radius + 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selection / Hover Halo
      if (isHovered || isStart || isSelected) {
        ctx.strokeStyle = isStart ? '#10B981' : isSelected ? '#F59E0B' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isRect) {
          ctx.strokeRect(px - radius - 3.5, py - radius - 3.5, (radius + 3.5) * 2, (radius + 3.5) * 2);
        } else {
          ctx.arc(px, py, radius + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // ENIG Gold Plated Annular Pad (Pin 1 is distinct square/chamfered)
      ctx.fillStyle = isHovered ? '#FDE047' : isSelected ? '#FBBF24' : isPin1 ? '#F59E0B' : '#D97706';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1;

      ctx.beginPath();
      if (isRect) {
        ctx.rect(px - radius, py - radius, radius * 2, radius * 2);
      } else {
        ctx.arc(px, py, radius, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      // Plated Through Hole Barrel & Drill Center
      if (visibleLayers.drillHoles) {
        const drillRadius = (pad.holeMm * scale) / 2;
        // Inner plated barrel rim
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, drillRadius + 0.6, 0, Math.PI * 2);
        ctx.stroke();

        // Dark hollow drill hole
        ctx.fillStyle = '#050D1A';
        ctx.beginPath();
        ctx.arc(px, py, drillRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp miniature centered / beside net text (GND, 5V, VCC, Pin) readable when zoomed in
      if (scale >= 1.6) {
        const netLabel = pad.netId ? pad.netId : isGnd ? 'GND' : pad.pinId;
        ctx.fillStyle = isGnd ? '#10B981' : isPin1 ? '#F59E0B' : '#CBD5E1';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(netLabel, px, py - (radius + 2.5));
      }
    });

    // 9. Real Geometric DRC Violation Red Ring Markers on Board
    drcViolations.forEach((v) => {
      if (v.location) {
        const vx = offsetX + v.location.x * scale;
        const vy = offsetY + v.location.y * scale;

        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vx, vy, 8 * zoomLevel, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 10. Selected DRC Marker Pulsing Target
    if (highlightLocation) {
      const hx = offsetX + highlightLocation.x * scale;
      const hy = offsetY + highlightLocation.y * scale;

      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 11. Shape Studio Live Dimension Guides & Interactive Drawing/Node/Staging Overlays
    if (pcb.boardShape || sidebarTab === 'studio') {
      const guides = computeDimensionGuides(pcb.widthMm, pcb.heightMm, pcb.boardShape);
      guides.forEach((g) => {
        const isHot = highlightedParamKey === g.paramKey;
        const gx1 = offsetX + g.from.x * scale;
        const gy1 = offsetY + g.from.y * scale;
        const gx2 = offsetX + g.to.x * scale;
        const gy2 = offsetY + g.to.y * scale;

        ctx.save();
        ctx.strokeStyle = isHot ? '#F59E0B' : 'rgba(34, 211, 238, 0.72)';
        ctx.lineWidth = isHot ? 2.5 : 1.25;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(gx1, gy1);
        ctx.lineTo(gx2, gy2);
        ctx.stroke();
        ctx.setLineDash([]);

        [
          { x: gx1, y: gy1 },
          { x: gx2, y: gy2 },
        ].forEach((endPt) => {
          ctx.fillStyle = isHot ? '#F59E0B' : '#22D3EE';
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, isHot ? 3.5 : 2.5, 0, Math.PI * 2);
          ctx.fill();
        });

        const midX = (gx1 + gx2) / 2;
        const midY = (gy1 + gy2) / 2;
        ctx.font = 'bold 9px monospace';
        const textW = ctx.measureText(g.label).width + 8;
        ctx.fillStyle = isHot ? 'rgba(120, 53, 15, 0.92)' : 'rgba(11, 21, 40, 0.88)';
        ctx.strokeStyle = isHot ? '#F59E0B' : '#0891B2';
        ctx.fillRect(midX - textW / 2, midY - 8, textW, 15);
        ctx.strokeRect(midX - textW / 2, midY - 8, textW, 15);
        ctx.fillStyle = isHot ? '#FDE68A' : '#67E8F9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.label, midX, midY);
        ctx.restore();
      });
    }

    // Polygon / Bezier / Freehand Live Draft
    if (
      (studioToolMode === 'polygon' || studioToolMode === 'bezier' || studioToolMode === 'freehand') &&
      draftPoints.length > 0
    ) {
      const renderDraftPts =
        studioToolMode === 'bezier' && draftPoints.length >= 3
          ? smoothPointsToCurveOutline(draftPoints, 0.24)
          : draftPoints;
      ctx.save();
      ctx.strokeStyle = studioToolMode === 'freehand' ? '#A78BFA' : studioToolMode === 'bezier' ? '#2DD4BF' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(offsetX + renderDraftPts[0].x * scale, offsetY + renderDraftPts[0].y * scale);
      for (let i = 1; i < renderDraftPts.length; i++) {
        const pt = renderDraftPts[i];
        const px = offsetX + pt.x * scale;
        const py = offsetY + pt.y * scale;
        if (pt.cx !== undefined && pt.cy !== undefined && pt.cx2 !== undefined && pt.cy2 !== undefined) {
          ctx.bezierCurveTo(
            offsetX + pt.cx * scale,
            offsetY + pt.cy * scale,
            offsetX + pt.cx2 * scale,
            offsetY + pt.cy2 * scale,
            px,
            py
          );
        } else if (pt.cx !== undefined && pt.cy !== undefined) {
          ctx.quadraticCurveTo(offsetX + pt.cx * scale, offsetY + pt.cy * scale, px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      if ((studioToolMode === 'polygon' || studioToolMode === 'bezier') && mouseCoord) {
        const last = draftPoints[draftPoints.length - 1];
        const curX = snapCoord(mouseCoord.mmX);
        const curY = snapCoord(mouseCoord.mmY);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = studioToolMode === 'bezier' ? '#2DD4BF' : '#22D3EE';
        ctx.beginPath();
        ctx.moveTo(offsetX + last.x * scale, offsetY + last.y * scale);
        if (studioToolMode === 'bezier' && bezierDragAnchor) {
          const ctrlX = 2 * bezierDragAnchor.x - curX;
          const ctrlY = 2 * bezierDragAnchor.y - curY;
          ctx.quadraticCurveTo(
            offsetX + ctrlX * scale,
            offsetY + ctrlY * scale,
            offsetX + bezierDragAnchor.x * scale,
            offsetY + bezierDragAnchor.y * scale
          );
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(offsetX + ctrlX * scale, offsetY + ctrlY * scale);
          ctx.lineTo(offsetX + curX * scale, offsetY + curY * scale);
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(offsetX + ctrlX * scale - 3, offsetY + ctrlY * scale - 3, 6, 6);
        } else if (studioToolMode === 'bezier') {
          const prevRef = draftPoints.length >= 2 ? draftPoints[draftPoints.length - 2] : last;
          const mx = (last.x + curX) / 2 + (curY - prevRef.y) * 0.14;
          const my = (last.y + curY) / 2 - (curX - prevRef.x) * 0.14;
          ctx.quadraticCurveTo(offsetX + mx * scale, offsetY + my * scale, offsetX + curX * scale, offsetY + curY * scale);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.lineTo(offsetX + curX * scale, offsetY + curY * scale);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const segLen = Math.hypot(curX - last.x, curY - last.y);
        const segDeg = Math.round((Math.atan2(curY - last.y, curX - last.x) * 180) / Math.PI);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(offsetX + curX * scale + 8, offsetY + curY * scale - 18, 86, 15);
        ctx.fillStyle = '#67E8F9';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${segLen.toFixed(1)}mm ${segDeg}°`, offsetX + curX * scale + 11, offsetY + curY * scale - 10);

        if (draftPoints.length >= 3 && Math.hypot(curX - draftPoints[0].x, curY - draftPoints[0].y) < 3.0) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(offsetX + draftPoints[0].x * scale, offsetY + draftPoints[0].y * scale, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (studioToolMode !== 'freehand') {
        draftPoints.forEach((pt, idx) => {
          ctx.fillStyle = idx === 0 ? '#10B981' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(offsetX + pt.x * scale, offsetY + pt.y * scale, idx === 0 ? 5 : 4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }

    // Boolean Cutout / Add Marquee Preview
    if ((studioToolMode === 'cutout_sub' || studioToolMode === 'cutout_add') && cutoutDragRect) {
      const rx1 = offsetX + Math.min(cutoutDragRect.x1, cutoutDragRect.x2) * scale;
      const ry1 = offsetY + Math.min(cutoutDragRect.y1, cutoutDragRect.y2) * scale;
      const rw = Math.abs(cutoutDragRect.x2 - cutoutDragRect.x1) * scale;
      const rh = Math.abs(cutoutDragRect.y2 - cutoutDragRect.y1) * scale;
      ctx.save();
      ctx.fillStyle = studioToolMode === 'cutout_sub' ? 'rgba(244, 63, 94, 0.25)' : 'rgba(16, 185, 129, 0.25)';
      ctx.strokeStyle = studioToolMode === 'cutout_sub' ? '#F43F5E' : '#10B981';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      if (booleanCutterKind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(rx1 + rw / 2, ry1 + rh / 2, Math.max(2, rw / 2), Math.max(2, rh / 2), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(rx1, ry1, rw, rh);
        ctx.strokeRect(rx1, ry1, rw, rh);
      }
      ctx.restore();
    }

    // Interactive Vertex / Node, Cutout Hole & Segment Editing Handles
    if (studioToolMode === 'edit_nodes' && pcb.boardShape?.outlinePoints) {
      const pts = pcb.boardShape.outlinePoints;
      const n = pts.length;
      ctx.save();

      // Highlight cutout holes for selection / safe delete
      if (pcb.boardShape.holes && pcb.boardShape.holes.length > 0) {
        pcb.boardShape.holes.forEach((holePts, hIdx) => {
          if (holePts.length < 3) return;
          const isSelHole = selectedHoleOutlineIdx === hIdx;
          ctx.strokeStyle = isSelHole ? '#F43F5E' : 'rgba(251, 113, 133, 0.6)';
          ctx.lineWidth = isSelHole ? 3 : 1.5;
          ctx.beginPath();
          ctx.moveTo(offsetX + holePts[0].x * scale, offsetY + holePts[0].y * scale);
          for (let i = 1; i < holePts.length; i++) {
            ctx.lineTo(offsetX + holePts[i].x * scale, offsetY + holePts[i].y * scale);
          }
          ctx.closePath();
          ctx.stroke();
        });
      }

      if (selectedSegmentIdx !== null && n >= 2) {
        const p1 = pts[selectedSegmentIdx % n];
        const p2 = pts[(selectedSegmentIdx + 1) % n];
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(offsetX + p1.x * scale, offsetY + p1.y * scale);
        ctx.lineTo(offsetX + p2.x * scale, offsetY + p2.y * scale);
        ctx.stroke();

        const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const segDeg = Math.round((Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI);
        const mx = offsetX + ((p1.x + p2.x) / 2) * scale;
        const my = offsetY + ((p1.y + p2.y) / 2) * scale - 14;
        const label = `${segLen.toFixed(1)}mm · ${segDeg}°`;
        ctx.font = 'bold 9px monospace';
        const tw = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(120, 53, 15, 0.94)';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1;
        ctx.fillRect(mx - tw / 2, my - 8, tw, 15);
        ctx.strokeRect(mx - tw / 2, my - 8, tw, 15);
        ctx.fillStyle = '#FDE68A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
      }

      // Segment midpoint (+) handles for inserting new vertices
      if (n >= 3 && n <= 40) {
        for (let i = 0; i < n; i++) {
          const p1 = pts[i];
          const p2 = pts[(i + 1) % n];
          if (Math.hypot(p2.x - p1.x, p2.y - p1.y) < 3.5) continue;
          const mx = offsetX + ((p1.x + p2.x) / 2) * scale;
          const my = offsetY + ((p1.y + p2.y) / 2) * scale;
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      pts.forEach((pt, idx) => {
        const px = offsetX + pt.x * scale;
        const py = offsetY + pt.y * scale;
        const prevPt = pts[(idx - 1 + n) % n];
        if (pt.cx !== undefined && pt.cy !== undefined) {
          const cxp = offsetX + pt.cx * scale;
          const cyp = offsetY + pt.cy * scale;
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(offsetX + prevPt.x * scale, offsetY + prevPt.y * scale);
          ctx.lineTo(cxp, cyp);
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(cxp - 3.5, cyp - 3.5, 7, 7);
        }
        if (pt.cx2 !== undefined && pt.cy2 !== undefined) {
          const cx2p = offsetX + pt.cx2 * scale;
          const cy2p = offsetY + pt.cy2 * scale;
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(cx2p, cy2p);
          ctx.stroke();
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(cx2p - 3.5, cy2p - 3.5, 7, 7);
        }
        ctx.fillStyle = idx === selectedVertexIdx ? '#F59E0B' : '#38BDF8';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, idx === selectedVertexIdx ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    // Staged Component Ghost Preview during place_component mode
    if (studioToolMode === 'place_component' && stagingSelectedCompId && mouseCoord) {
      const gxMm = snapCoord(mouseCoord.mmX);
      const gyMm = snapCoord(mouseCoord.mmY);
      const stagedItem = stagingComponentsList.find((item) => item.componentId === stagingSelectedCompId);
      const spec = resolvePhysicalSpec(stagedItem?.schComp?.type || 'RESISTOR', stagedItem?.footprint);
      const cw = Math.max(spec.courtyardMm?.width || spec.bodyDimensionsMm?.width || 10, 8);
      const cd = Math.max(spec.courtyardMm?.depth || spec.bodyDimensionsMm?.depth || 8, 6);
      const valid = isPointInBoardShape(gxMm, gyMm, pcb.widthMm, pcb.heightMm, pcb.boardShape, Math.min(cw, cd) * 0.25);

      ctx.save();
      ctx.fillStyle = valid ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.25)';
      ctx.strokeStyle = valid ? '#10B981' : '#F43F5E';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.fillRect(offsetX + (gxMm - cw / 2) * scale, offsetY + (gyMm - cd / 2) * scale, cw * scale, cd * scale);
      ctx.strokeRect(offsetX + (gxMm - cw / 2) * scale, offsetY + (gyMm - cd / 2) * scale, cw * scale, cd * scale);
      ctx.setLineDash([]);
      ctx.fillStyle = valid ? '#34D399' : '#FB7185';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stagedItem?.designator || 'PLACE', offsetX + gxMm * scale, offsetY + gyMm * scale);
      ctx.restore();
    }

    ctx.restore();
  }, [
    pcb,
    wires,
    visibleLayers,
    activeLayer,
    routingStartPad,
    mouseCoord,
    hoveredPadId,
    selectedTrackId,
    selectedPadId,
    selectedCompId,
    selectedTextId,
    traceWidth,
    zoomLevel,
    panOffset,
    highlightLocation,
    gridSpacingMm,
    drcViolations,
    gndPourLayer,
    canvasSize,
    sidebarTab,
    studioToolMode,
    draftPoints,
    bezierDragAnchor,
    cutoutDragRect,
    highlightedParamKey,
    selectedVertexIdx,
    selectedSegmentIdx,
    selectedHoleOutlineIdx,
    stagingSelectedCompId,
    stagingComponentsList,
    booleanCutterKind,
    snapCoord,
  ]);

  // ----------------------------------------------------
  // Canvas Mouse & Mobile Touch Interaction Handlers
  // ----------------------------------------------------
  const pcbPinchDistRef = useRef<number | null>(null);
  const pcbPinchZoomRef = useRef<number>(1);
  const pcbTouchLastRef = useRef<{ x: number; y: number } | null>(null);

  const getCanvasCoords = (e: { clientX: number; clientY: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const canvasX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const canvasY = (e.clientY - rect.top) * (canvas.height / rect.height);

    const { scale, offsetX, offsetY } = computePcbViewportMetrics(
      canvas.width,
      canvas.height,
      pcb.widthMm,
      pcb.heightMm,
      zoomLevel,
      panOffset
    );

    const mmX = (canvasX - offsetX) / scale;
    const mmY = (canvasY - offsetY) / scale;

    return { canvasX, canvasY, mmX, mmY, clientX: e.clientX, clientY: e.clientY };
  };

  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      pcbTouchLastRef.current = null;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pcbPinchDistRef.current = dist;
      pcbPinchZoomRef.current = zoomLevel;
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      pcbTouchLastRef.current = { x: t.clientX, y: t.clientY };
      const synth = {
        button: 0,
        clientX: t.clientX,
        clientY: t.clientY,
        preventDefault: () => {},
      } as unknown as React.MouseEvent<HTMLCanvasElement>;
      handleCanvasMouseDown(synth);
      // If tapping empty space in select mode, enable smooth single-finger pan
      const coords = getCanvasCoords({ clientX: t.clientX, clientY: t.clientY });
      if (coords && !isDraggingComp && !isDraggingHole && !isDraggingText && toolMode !== 'route') {
        setPanStart({ x: coords.canvasX - panOffset.x, y: coords.canvasY - panOffset.y });
      }
    }
  };

  const handleCanvasTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && pcbPinchDistRef.current) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = dist / pcbPinchDistRef.current;
      setZoomLevel(Math.max(0.4, Math.min(4.0, Number((pcbPinchZoomRef.current * scale).toFixed(2)))));
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const coords = getCanvasCoords({ clientX: t.clientX, clientY: t.clientY });
      if (!coords) return;
      if (isDraggingComp || isDraggingHole || isDraggingText || isPanning) {
        handleCanvasMouseMove({
          clientX: t.clientX,
          clientY: t.clientY,
        } as unknown as React.MouseEvent<HTMLCanvasElement>);
      } else if (pcbTouchLastRef.current && Math.hypot(t.clientX - pcbTouchLastRef.current.x, t.clientY - pcbTouchLastRef.current.y) > 5) {
        setIsPanning(true);
      }
    }
  };

  const handleCanvasTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length < 2) {
      pcbPinchDistRef.current = null;
    }
    if (e.touches.length === 0) {
      if (pcbTouchLastRef.current && !isPanning && !isDraggingComp && !isDraggingHole && !isDraggingText) {
        handleCanvasClick({
          button: 0,
          clientX: pcbTouchLastRef.current.x,
          clientY: pcbTouchLastRef.current.y,
        } as unknown as React.MouseEvent<HTMLCanvasElement>);
      }
      pcbTouchLastRef.current = null;
      handleCanvasMouseUp();
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    if (!coords) return;
    setMouseCoord(coords);

    if (isPanning) {
      setPanOffset({
        x: coords.canvasX - panStart.x,
        y: coords.canvasY - panStart.y,
      });
      return;
    }

    // Shape Studio interactive drawing / node editing moves (isolated when studioToolMode !== 'none')
    if (studioToolMode === 'freehand' && draftPoints.length > 0) {
      const last = draftPoints[draftPoints.length - 1];
      if (Math.hypot(coords.mmX - last.x, coords.mmY - last.y) >= 0.8) {
        setDraftPoints((prev) => [...prev, { x: coords.mmX, y: coords.mmY }]);
      }
      return;
    }
    if ((studioToolMode === 'cutout_sub' || studioToolMode === 'cutout_add') && cutoutDragRect) {
      setCutoutDragRect((prev) =>
        prev ? { ...prev, x2: snapCoord(coords.mmX), y2: snapCoord(coords.mmY) } : null
      );
      return;
    }
    if (studioToolMode === 'edit_nodes' && pcb.boardShape && onUpdatePcb) {
      if (draggingControlIdx !== null && pcb.boardShape.outlinePoints[draggingControlIdx]) {
        const nextPts = pcb.boardShape.outlinePoints.map((pt, idx) =>
          idx === draggingControlIdx
            ? draggingControlWhich === 2
              ? { ...pt, cx2: snapCoord(coords.mmX), cy2: snapCoord(coords.mmY) }
              : { ...pt, cx: snapCoord(coords.mmX), cy: snapCoord(coords.mmY) }
            : pt
        );
        onUpdatePcb({ ...pcb, boardShape: { ...pcb.boardShape, preset: 'custom', outlinePoints: nextPts } });
        return;
      }
      if (draggingVertexIdx !== null && pcb.boardShape.outlinePoints[draggingVertexIdx]) {
        const nx = Math.max(0, Math.min(pcb.widthMm, snapCoord(coords.mmX)));
        const ny = Math.max(0, Math.min(pcb.heightMm, snapCoord(coords.mmY)));
        const nextPts = pcb.boardShape.outlinePoints.map((pt, idx) =>
          idx === draggingVertexIdx ? { ...pt, x: nx, y: ny } : pt
        );
        onUpdatePcb({ ...pcb, boardShape: { ...pcb.boardShape, preset: 'custom', outlinePoints: nextPts } });
        return;
      }
    }

    // Live M3 Mounting Hole Dragging
    if (isDraggingHole && selectedHoleId && pcb.mountingHoles && onUpdatePcb) {
      const targetHole = pcb.mountingHoles.find((h, idx) => (h.id || `m3_${idx}`) === selectedHoleId);
      if (targetHole) {
        const rawSnapX = snapCoord(coords.mmX - holeDragOffset.x);
        const rawSnapY = snapCoord(coords.mmY - holeDragOffset.y);
        const clampedX = Math.max(3, Math.min(pcb.widthMm - 3, rawSnapX));
        const clampedY = Math.max(3, Math.min(pcb.heightMm - 3, rawSnapY));
        const prevX = targetHole.xMm ?? targetHole.x ?? clampedX;
        const prevY = targetHole.yMm ?? targetHole.y ?? clampedY;
        if (Math.abs(clampedX - prevX) > 0.05 || Math.abs(clampedY - prevY) > 0.05) {
          if (!guardMutation('move mounting holes')) {
            setIsDraggingHole(false);
            return;
          }
          const nextHoles = pcb.mountingHoles.map((h, idx) =>
            (h.id || `m3_${idx}`) === selectedHoleId
              ? { ...h, id: h.id || `m3_${idx}`, xMm: clampedX, yMm: clampedY, x: clampedX, y: clampedY, isCustomMoved: true }
              : h
          );
          onUpdatePcb({ ...pcb, mountingHoles: nextHoles });
        }
        return;
      }
    }

    // Live Silkscreen Text Dragging
    if (isDraggingText && selectedTextId && pcb.texts && onUpdatePcb) {
      const targetText = pcb.texts.find((t) => t.id === selectedTextId);
      const snapX = snapCoord(coords.mmX - textDragOffset.x);
      const snapY = snapCoord(coords.mmY - textDragOffset.y);
      const clampedX = Math.max(2, Math.min(pcb.widthMm - 2, snapX));
      const clampedY = Math.max(2, Math.min(pcb.heightMm - 2, snapY));
      if (!targetText || Math.abs(clampedX - targetText.xMm) > 0.05 || Math.abs(clampedY - targetText.yMm) > 0.05) {
        if (!guardMutation('move silkscreen text')) {
          setIsDraggingText(false);
          return;
        }
        const nextTexts = pcb.texts.map((t) =>
          t.id === selectedTextId ? { ...t, xMm: clampedX, yMm: clampedY } : t
        );
        onUpdatePcb({ ...pcb, texts: nextTexts });
      }
      return;
    }

    // Live Component Dragging with Instant Ratsnest Updates
    if (isDraggingComp && selectedCompId && pcb.components && onUpdatePcb) {
      const targetComp = pcb.components.find((c) => c.componentId === selectedCompId);
      if (targetComp) {
        const rawSnapX = snapCoord(coords.mmX - dragOffset.x);
        const rawSnapY = snapCoord(coords.mmY - dragOffset.y);
        const clampedX = Math.max(6, Math.min(pcb.widthMm - 6, rawSnapX));
        const clampedY = Math.max(6, Math.min(pcb.heightMm - 6, rawSnapY));
        const deltaX = clampedX - targetComp.x;
        const deltaY = clampedY - targetComp.y;

        if (Math.abs(deltaX) > 0.05 || Math.abs(deltaY) > 0.05) {
          if (!guardMutation('move PCB components')) {
            setIsDraggingComp(false);
            return;
          }
          const updatedComponents = pcb.components.map((c) =>
            c.componentId === selectedCompId ? { ...c, x: clampedX, y: clampedY } : c
          );
          const padMapping = new Map<string, { oldX: number; oldY: number; newX: number; newY: number }>();
          const updatedPads = pcb.pads.map((p) => {
            if (p.componentId === selectedCompId) {
              const newX = Math.round((p.x + deltaX) * 10) / 10;
              const newY = Math.round((p.y + deltaY) * 10) / 10;
              padMapping.set(p.id, { oldX: p.x, oldY: p.y, newX, newY });
              return { ...p, x: newX, y: newY };
            }
            return p;
          });
          const updatedTracks = pcb.tracks.map((t) => {
            let from = { ...t.from };
            let to = { ...t.to };
            for (const [, m] of padMapping) {
              if (Math.hypot(t.from.x - m.oldX, t.from.y - m.oldY) < 0.3) {
                from = { x: m.newX, y: m.newY };
              }
              if (Math.hypot(t.to.x - m.oldX, t.to.y - m.oldY) < 0.3) {
                to = { x: m.newX, y: m.newY };
              }
            }
            return { ...t, from, to };
          });
          onUpdatePcb({
            ...pcb,
            components: updatedComponents,
            pads: updatedPads,
            tracks: updatedTracks,
          });
        }
      }
    }

    const hovered = pcb.pads.find((p) => {
      const d = Math.hypot(p.x - coords.mmX, p.y - coords.mmY);
      return d <= Math.max(p.diameterMm, 2.5);
    });
    setHoveredPadId(hovered ? hovered.id : null);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || (e.button === 0 && toolMode === 'pan')) {
      e.preventDefault();
      setIsPanning(true);
      const coords = getCanvasCoords(e);
      if (coords) setPanStart({ x: coords.canvasX - panOffset.x, y: coords.canvasY - panOffset.y });
      return;
    }

    if (e.button !== 0) return;
    const coords = getCanvasCoords(e);
    if (!coords) return;
    const { mmX, mmY } = coords;

    // Shape Studio tool mouseDown capture
    if (studioToolMode === 'freehand') {
      if (!guardMutation('sketch a freehand board outline')) return;
      setDraftPoints([{ x: mmX, y: mmY }]);
      return;
    }
    if (studioToolMode === 'cutout_sub' || studioToolMode === 'cutout_add') {
      if (!guardMutation('modify board cutouts')) return;
      const sx = snapCoord(mmX);
      const sy = snapCoord(mmY);
      setCutoutDragRect({ x1: sx, y1: sy, x2: sx, y2: sy });
      return;
    }
    if (studioToolMode === 'bezier') {
      if (!guardMutation('draw a custom board outline')) return;
      const sx = snapCoord(mmX);
      const sy = snapCoord(mmY);
      if (draftPoints.length >= 3 && Math.hypot(sx - draftPoints[0].x, sy - draftPoints[0].y) < 3.0) {
        handleCommitDraftOutline();
        return;
      }
      setBezierDragAnchor({ x: sx, y: sy });
      return;
    }
    if (studioToolMode === 'edit_nodes' && pcb.boardShape?.outlinePoints) {
      const hit = hitTestBoardShapeElement(pcb.boardShape, mmX, mmY, 2.6);
      if (hit?.kind === 'control') {
        if (!guardMutation('edit PCB outline nodes')) return;
        setDraggingControlIdx(hit.vertexIdx);
        setDraggingControlWhich(hit.controlWhich);
        setSelectedVertexIdx(hit.vertexIdx);
        setSelectedHoleOutlineIdx(null);
        return;
      }
      if (hit?.kind === 'vertex') {
        if (!guardMutation('edit PCB outline nodes')) return;
        setDraggingVertexIdx(hit.vertexIdx);
        setSelectedVertexIdx(hit.vertexIdx);
        setSelectedHoleOutlineIdx(null);
        return;
      }
      if (hit?.kind === 'midpoint' && onUpdatePcb) {
        if (!guardMutation('edit PCB outline nodes')) return;
        const { nextShape, insertedIdx } = insertOutlineVertexOnSegment(pcb.boardShape, hit.segIdx);
        onUpdatePcb({ ...pcb, boardShape: nextShape });
        setSelectedVertexIdx(insertedIdx);
        setDraggingVertexIdx(insertedIdx);
        setSelectedSegmentIdx(null);
        setSelectedHoleOutlineIdx(null);
        return;
      }
      if (hit?.kind === 'segment') {
        setSelectedSegmentIdx(hit.segIdx);
        setSelectedVertexIdx(null);
        setSelectedHoleOutlineIdx(null);
        return;
      }
      if (hit?.kind === 'hole') {
        setSelectedHoleOutlineIdx(hit.holeIdx);
        setSelectedVertexIdx(null);
        setSelectedSegmentIdx(null);
        return;
      }

      setSelectedVertexIdx(null);
      setSelectedSegmentIdx(null);
      setSelectedHoleOutlineIdx(null);
      return;
    }
    if (studioToolMode === 'polygon' || studioToolMode === 'place_component') {
      return;
    }

    // Direct canvas shape/node/edge/cutout selection when browsing Shape Studio
    if (
      sidebarTab === 'studio' &&
      studioToolMode === 'none' &&
      toolMode === 'select' &&
      !routingStartPad &&
      pcb.boardShape?.outlinePoints
    ) {
      const hit = hitTestBoardShapeElement(pcb.boardShape, mmX, mmY, 2.5);
      if (hit) {
        if (hit.kind === 'control' || hit.kind === 'vertex' || hit.kind === 'midpoint') {
          if (!guardMutation('edit PCB outline nodes')) return;
        }
        setStudioToolMode('edit_nodes');
        setSelectedTrackId(null);
        setSelectedPadId(null);
        setSelectedTextId(null);
        setSelectedHoleId(null);
        if (hit.kind === 'control') {
          setDraggingControlIdx(hit.vertexIdx);
          setDraggingControlWhich(hit.controlWhich);
          setSelectedVertexIdx(hit.vertexIdx);
          setSelectedHoleOutlineIdx(null);
        } else if (hit.kind === 'vertex') {
          setDraggingVertexIdx(hit.vertexIdx);
          setSelectedVertexIdx(hit.vertexIdx);
          setSelectedHoleOutlineIdx(null);
        } else if (hit.kind === 'midpoint' && onUpdatePcb) {
          const { nextShape, insertedIdx } = insertOutlineVertexOnSegment(pcb.boardShape, hit.segIdx);
          onUpdatePcb({ ...pcb, boardShape: nextShape });
          setSelectedVertexIdx(insertedIdx);
          setDraggingVertexIdx(insertedIdx);
          setSelectedSegmentIdx(null);
          setSelectedHoleOutlineIdx(null);
        } else if (hit.kind === 'segment') {
          setSelectedSegmentIdx(hit.segIdx);
          setSelectedVertexIdx(null);
          setSelectedHoleOutlineIdx(null);
        } else if (hit.kind === 'hole') {
          setSelectedHoleOutlineIdx(hit.holeIdx);
          setSelectedVertexIdx(null);
          setSelectedSegmentIdx(null);
        }
        return;
      }
    }

    if (toolMode === 'select' && !routingStartPad) {
      // Check M3 mounting holes
      if (visibleLayers.drillHoles) {
        const effectiveHoles: PcbMountingHole[] =
          pcb.mountingHoles && pcb.mountingHoles.length > 0
            ? pcb.mountingHoles
            : [
                { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
              ];
        const clickedHole = effectiveHoles.find((h, idx) => {
          const posX = h.xMm ?? h.x ?? 0;
          const posY = h.yMm ?? h.y ?? 0;
          const drill = h.drillMm ?? h.diameterMm ?? 3.2;
          const outer = h.outerMm ?? (drill + 2.8);
          const d = Math.hypot(posX - mmX, posY - mmY);
          return d <= Math.max(outer / 2, 3.5);
        });
        if (clickedHole) {
          const hId = clickedHole.id || `m3_${effectiveHoles.indexOf(clickedHole)}`;
          if (isAuthenticated && (!pcb.mountingHoles || pcb.mountingHoles.length === 0)) {
            onUpdatePcb?.({ ...pcb, mountingHoles: effectiveHoles });
          }
          const posX = clickedHole.xMm ?? clickedHole.x ?? 0;
          const posY = clickedHole.yMm ?? clickedHole.y ?? 0;
          setSelectedHoleId(hId);
          setSelectedCompId(null);
          setSelectedTrackId(null);
          setSelectedPadId(null);
          setSelectedTextId(null);
          setIsDraggingHole(true);
          setHoleDragOffset({ x: mmX - posX, y: mmY - posY });
          if (sidebarTab !== 'studio') setSidebarTab('inspector');
          return;
        }
      }

      if (pcb.texts && visibleLayers.silkscreen) {
        const clickedText = pcb.texts.find((t) => {
          const charCount = t.text.length || 1;
          const halfW = Math.max((t.fontSizeMm || 2.0) * 0.7 * charCount, 6) / 2;
          const halfH = Math.max((t.fontSizeMm || 2.0) * 1.2, 4) / 2;
          return Math.abs(t.xMm - mmX) <= halfW + 1 && Math.abs(t.yMm - mmY) <= halfH + 1;
        });
        if (clickedText) {
          setSelectedTextId(clickedText.id);
          setSelectedCompId(null);
          setSelectedTrackId(null);
          setSelectedPadId(null);
          setIsDraggingText(true);
          setTextDragOffset({ x: mmX - clickedText.xMm, y: mmY - clickedText.yMm });
          if (sidebarTab !== 'studio') setSidebarTab('inspector');
          return;
        }
      }

      const clickedComp = pcb.components?.find((c) => {
        if (isVirtualSchematicSymbol(c.type)) return false;
        const spec = resolvePhysicalSpec(c.type, c.footprint);
        const halfW = (spec.courtyardMm?.width || spec.bodyDimensionsMm?.width || 12) / 2;
        const halfH = (spec.courtyardMm?.depth || spec.bodyDimensionsMm?.depth || 10) / 2;
        return Math.abs(c.x - mmX) <= Math.max(halfW, 5) && Math.abs(c.y - mmY) <= Math.max(halfH, 5);
      });
      if (clickedComp) {
        setSelectedCompId(clickedComp.componentId);
        setSelectedTrackId(null);
        setSelectedPadId(null);
        setSelectedTextId(null);
        setIsDraggingComp(true);
        setDragOffset({ x: mmX - clickedComp.x, y: mmY - clickedComp.y });
        if (sidebarTab !== 'studio') setSidebarTab('inspector');
        return;
      }
    }
  };

  const handleCanvasMouseUp = (e?: React.MouseEvent<HTMLCanvasElement>) => {
    if (studioToolMode === 'freehand') {
      suppressNextClickRef.current = true;
      if (draftPoints.length >= 3 && onUpdatePcb) {
        const smoothed = smoothFreehandToOutline(draftPoints, pcb.widthMm, pcb.heightMm);
        onUpdatePcb({
          ...pcb,
          boardShape: {
            preset: 'custom',
            params: pcb.boardShape?.params || {},
            aspectLocked,
            aspectRatio: Math.round((pcb.widthMm / Math.max(1, pcb.heightMm)) * 100) / 100,
            outlinePoints: smoothed,
            holes: pcb.boardShape?.holes,
          },
        });
        setDraftPoints([]);
        setStudioToolMode('none');
        toast.success(`Smoothed freehand outline (${smoothed.length} curve points)`);
      } else {
        setDraftPoints([]);
        if (draftPoints.length > 0) {
          toast.info('Hold and drag across canvas to sketch a closed freehand outline');
        }
      }
    } else if (
      (studioToolMode === 'cutout_sub' || studioToolMode === 'cutout_add') &&
      cutoutDragRect &&
      onUpdatePcb
    ) {
      suppressNextClickRef.current = true;
      const w = Math.abs(cutoutDragRect.x2 - cutoutDragRect.x1);
      const h = Math.abs(cutoutDragRect.y2 - cutoutDragRect.y1);
      if (w >= 2 && h >= 2) {
        const cutterPts = buildShapeFromPoints(
          booleanCutterKind,
          cutoutDragRect.x1,
          cutoutDragRect.y1,
          cutoutDragRect.x2,
          cutoutDragRect.y2
        );
        const nextShape = applyBooleanCutout(
          pcb.boardShape,
          pcb.widthMm,
          pcb.heightMm,
          cutterPts,
          booleanCutterKind,
          studioToolMode === 'cutout_sub' ? 'subtract' : 'add'
        );
        onUpdatePcb({ ...pcb, boardShape: nextShape });
        toast.success(
          studioToolMode === 'cutout_sub'
            ? `Applied cutout/notch (${w.toFixed(1)}×${h.toFixed(1)}mm)`
            : `Merged extension tab (${w.toFixed(1)}×${h.toFixed(1)}mm)`
        );
      }
      setCutoutDragRect(null);
    } else if (studioToolMode === 'bezier' && bezierDragAnchor) {
      suppressNextClickRef.current = true;
      const coords = e ? getCanvasCoords(e) : mouseCoord;
      const pullX = coords ? snapCoord(coords.mmX) : bezierDragAnchor.x;
      const pullY = coords ? snapCoord(coords.mmY) : bezierDragAnchor.y;
      const dist = Math.hypot(pullX - bezierDragAnchor.x, pullY - bezierDragAnchor.y);
      const nextPt: PcbOutlinePoint =
        dist > 1.5 && draftPoints.length > 0
          ? {
              x: bezierDragAnchor.x,
              y: bezierDragAnchor.y,
              cx: Math.round((2 * bezierDragAnchor.x - pullX) * 100) / 100,
              cy: Math.round((2 * bezierDragAnchor.y - pullY) * 100) / 100,
            }
          : { x: bezierDragAnchor.x, y: bezierDragAnchor.y };
      setDraftPoints((prev) => [...prev, nextPt]);
      setBezierDragAnchor(null);
    } else if (draggingVertexIdx !== null || draggingControlIdx !== null) {
      suppressNextClickRef.current = true;
    }

    setDraggingVertexIdx(null);
    setDraggingControlIdx(null);
    setIsDraggingComp(false);
    setIsDraggingText(false);
    setIsDraggingHole(false);
    setIsPanning(false);
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('button, input, textarea, select, [data-testid="pcb-context-menu"]')) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (studioToolMode !== 'none') {
      handleCancelStudioTool();
      setPcbContextMenu(null);
      toast.info('Cancelled active Shape Studio tool');
      return;
    }
    if (routingStartPad) {
      setRoutingStartPad(null);
      setPcbContextMenu(null);
      toast.info('Cancelled track routing');
      return;
    }
    const coords = canvasRef.current ? getCanvasCoords(e as unknown as React.MouseEvent<HTMLCanvasElement>) : null;
    if (coords) {
      const { mmX, mmY } = coords;
      let hitTrack: PcbTrack | null = null;
      for (const track of pcb.tracks) {
        const dx = track.to.x - track.from.x;
        const dy = track.to.y - track.from.y;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) continue;
        const t = Math.max(0, Math.min(1, ((mmX - track.from.x) * dx + (mmY - track.from.y) * dy) / lenSq));
        const dist = Math.hypot(mmX - (track.from.x + t * dx), mmY - (track.from.y + t * dy));
        if (dist < Math.max(track.widthMm, 1.5)) {
          hitTrack = track;
          break;
        }
      }
      if (hitTrack) {
        setSelectedTrackId(hitTrack.id);
        setSelectedCompId(null);
        setSelectedPadId(null);
        setPcbContextMenu({ x: e.clientX, y: e.clientY, type: 'track' });
        return;
      }
      const hitComp = pcb.components?.find((c) => {
        const compPads = pcb.pads.filter((p) => p.componentId === c.componentId);
        if (compPads.length > 0) {
          const xs = compPads.map((p) => p.x);
          const ys = compPads.map((p) => p.y);
          return mmX >= Math.min(...xs) - 2.5 && mmX <= Math.max(...xs) + 2.5 && mmY >= Math.min(...ys) - 2.5 && mmY <= Math.max(...ys) + 2.5;
        }
        return Math.hypot(mmX - c.x, mmY - c.y) <= 5.0;
      });
      if (hitComp) {
        setSelectedCompId(hitComp.componentId);
        setSelectedTrackId(null);
        setSelectedPadId(null);
        setPcbContextMenu({ x: e.clientX, y: e.clientY, type: 'comp' });
        return;
      }
    }
    setSelectedTrackId(null);
    setSelectedCompId(null);
    setPcbContextMenu({ x: e.clientX, y: e.clientY, type: 'canvas' });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || toolMode === 'pan') return;
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    const coords = getCanvasCoords(e);
    if (!coords) return;
    const { mmX, mmY } = coords;

    // Shape Studio click tools take priority only when explicitly active
    if (studioToolMode === 'place_component' && stagingSelectedCompId && onUpdatePcb) {
      if (!guardMutation('place components on the PCB')) return;
      const targetItem = stagingComponentsList.find((item) => item.componentId === stagingSelectedCompId);
      const schComp: CircuitComponent =
        targetItem?.schComp || {
          id: stagingSelectedCompId,
          type: 'RESISTOR',
          label: targetItem?.label || stagingSelectedCompId,
          designator: targetItem?.designator || stagingSelectedCompId,
          category: 'passive',
          value: targetItem?.value || '',
          footprint: targetItem?.footprint || '',
          x: mmX,
          y: mmY,
          rotation: 0,
          pins: [],
          parameters: {},
        };
      const snappedX = snapCoord(mmX);
      const snappedY = snapCoord(mmY);
      const nextPcb = placeOrMoveComponentOnPcb(pcb, schComp, snappedX, snappedY);
      onUpdatePcb(nextPcb);
      setSelectedCompId(stagingSelectedCompId);
      setStudioToolMode('none');
      toast.success(`Placed ${targetItem?.designator || stagingSelectedCompId} at (${snappedX.toFixed(1)}, ${snappedY.toFixed(1)}) mm`);
      return;
    }

    if (studioToolMode === 'polygon') {
      if (!guardMutation('draw a custom board outline')) return;
      const sx = Math.max(0, Math.min(pcb.widthMm, snapCoord(mmX)));
      const sy = Math.max(0, Math.min(pcb.heightMm, snapCoord(mmY)));
      if (draftPoints.length >= 3 && Math.hypot(sx - draftPoints[0].x, sy - draftPoints[0].y) < 3.0) {
        handleCommitDraftOutline();
        return;
      }
      setDraftPoints((prev) => [...prev, { x: sx, y: sy }]);
      return;
    }

    if (studioToolMode !== 'none') {
      return;
    }

    const clickedPad = pcb.pads.find((p) => {
      const d = Math.hypot(p.x - mmX, p.y - mmY);
      return d <= Math.max(p.diameterMm, 2.5);
    });

    if (clickedPad) {
      setSelectedPadId(clickedPad.id);
      setSelectedCompId(null);
      setSelectedTrackId(null);
      if (sidebarTab !== 'studio') setSidebarTab('inspector');

      if (toolMode === 'route' || routingStartPad) {
        if (!guardMutation('route copper traces')) return;
        if (!routingStartPad) {
          setRoutingStartPad({ id: clickedPad.id, x: clickedPad.x, y: clickedPad.y });
        } else if (routingStartPad.id !== clickedPad.id) {
          const pts = compute45RoutePoints(routingStartPad, { x: clickedPad.x, y: clickedPad.y });
          const newTracks: PcbTrack[] = [];
          for (let i = 0; i < pts.length - 1; i++) {
            newTracks.push({
              id: `trk_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
              layer: activeLayer,
              from: pts[i],
              to: pts[i + 1],
              widthMm: traceWidth,
              netId: clickedPad.netId,
              isManual: true,
            });
          }
          if (onUpdatePcb) {
            onUpdatePcb({
              ...pcb,
              tracks: [...pcb.tracks, ...newTracks],
            });
          }
          setRoutingStartPad(null);
          toast.success(`Connected trace on ${activeLayer === 'top_copper' ? 'F.Cu' : 'B.Cu'}`);
        }
        return;
      }
    }

    if (routingStartPad) {
      if (!guardMutation('route copper traces')) return;
      const snapX = snapCoord(mmX);
      const snapY = snapCoord(mmY);
      const pts = compute45RoutePoints(routingStartPad, { x: snapX, y: snapY });
      const newTracks: PcbTrack[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        newTracks.push({
          id: `trk_seg_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
          layer: activeLayer,
          from: pts[i],
          to: pts[i + 1],
          widthMm: traceWidth,
          isManual: true,
        });
      }
      if (onUpdatePcb) {
        onUpdatePcb({
          ...pcb,
          tracks: [...pcb.tracks, ...newTracks],
        });
      }
      setRoutingStartPad({ id: `wp_${Date.now()}`, x: snapX, y: snapY });
      return;
    }

    let clickedTrack: PcbTrack | null = null;
    for (const track of pcb.tracks) {
      const dx = track.to.x - track.from.x;
      const dy = track.to.y - track.from.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;
      const t = Math.max(0, Math.min(1, ((mmX - track.from.x) * dx + (mmY - track.from.y) * dy) / lenSq));
      const projX = track.from.x + t * dx;
      const projY = track.from.y + t * dy;
      const dist = Math.hypot(mmX - projX, mmY - projY);
      if (dist < Math.max(track.widthMm, 1.5)) {
        clickedTrack = track;
        break;
      }
    }

    if (clickedTrack) {
      setSelectedTrackId(clickedTrack.id);
      setSelectedPadId(null);
      setSelectedCompId(null);
      setSelectedTextId(null);
      if (sidebarTab !== 'studio') setSidebarTab('inspector');
    } else {
      setSelectedTrackId(null);
    }
  };

  const handleUpdateSelectedTrackWidth = (w: number) => {
    if (!guardMutation('edit copper track width')) return;
    if (!selectedTrackId || !onUpdatePcb) return;
    const nextTracks = pcb.tracks.map((t) => (t.id === selectedTrackId ? { ...t, widthMm: w } : t));
    onUpdatePcb({ ...pcb, tracks: nextTracks });
    toast.success(`Updated track width to ${w} mm`);
  };

  const handleUpdateSelectedPadHole = (h: number) => {
    if (!guardMutation('edit pad drill size')) return;
    if (!selectedPadId || !onUpdatePcb) return;
    const nextPads = pcb.pads.map((p) => (p.id === selectedPadId ? { ...p, holeMm: h } : p));
    onUpdatePcb({ ...pcb, pads: nextPads });
    toast.success(`Updated pad drill diameter to ${h} mm`);
  };

  const handleAddSilkscreenText = () => {
    if (!guardMutation('add silkscreen text')) return;
    if (!newTextValue.trim() || !onUpdatePcb) return;
    const newText: PcbSilkscreenText = {
      id: `txt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      text: newTextValue.trim(),
      xMm: Math.round((pcb.widthMm / 2) * 10) / 10,
      yMm: Math.round((pcb.heightMm / 2) * 10) / 10,
      fontSizeMm: newTextFontSizeMm,
      layer: newTextLayer,
      rotation: 0,
    };
    const nextTexts = [...(pcb.texts || []), newText];
    onUpdatePcb({ ...pcb, texts: nextTexts });
    setSelectedTextId(newText.id);
    setSelectedCompId(null);
    setSelectedTrackId(null);
    setSelectedPadId(null);
    setIsAddingText(false);
    setSidebarTab('inspector');
    toast.success(`Added silkscreen text "${newText.text}"`);
  };

  const handleUpdateSelectedText = (updates: Partial<PcbSilkscreenText>) => {
    if (!guardMutation('edit silkscreen text')) return;
    if (!selectedTextId || !onUpdatePcb) return;
    const nextTexts = (pcb.texts || []).map((t) =>
      t.id === selectedTextId ? { ...t, ...updates } : t
    );
    onUpdatePcb({ ...pcb, texts: nextTexts });
  };

  const handleCopyDrcReport = () => {
    if (drcViolations.length === 0) {
      navigator.clipboard?.writeText('DRC CLEAN: 0 violations detected.');
      toast.success('Copied DRC status to clipboard!');
      return;
    }
    const report = drcViolations
      .map((v) => {
        const loc = v.location ? ` at (${v.location.x.toFixed(1)}mm, ${v.location.y.toFixed(1)}mm)` : '';
        return `[${v.severity.toUpperCase()}][${v.rule.toUpperCase()}] ${v.message}${loc}`;
      })
      .join('\n');
    navigator.clipboard?.writeText(report);
    toast.success(`Copied ${drcViolations.length} DRC diagnostic item(s) to clipboard!`);
  };

  const handleCopySingleViolation = (v: DrcViolation) => {
    const loc = v.location ? ` at (${v.location.x.toFixed(1)}mm, ${v.location.y.toFixed(1)}mm)` : '';
    const text = `[${v.severity.toUpperCase()}][${v.rule.toUpperCase()}] ${v.message}${loc}`;
    navigator.clipboard?.writeText(text);
    toast.success('Copied DRC violation to clipboard!');
  };

  // Draggable Stackup Header Mouse Handlers
  const handleStackupMouseDown = (e: React.MouseEvent) => {
    setIsDraggingStackup(true);
    setStackupDragStart({
      x: e.clientX - stackupModalPos.x,
      y: e.clientY - stackupModalPos.y,
    });
  };

  useEffect(() => {
    const handleMouseMoveWindow = (e: MouseEvent) => {
      if (isDraggingStackup) {
        setStackupModalPos({
          x: Math.max(10, Math.min(window.innerWidth - 380, e.clientX - stackupDragStart.x)),
          y: Math.max(50, Math.min(window.innerHeight - 300, e.clientY - stackupDragStart.y)),
        });
      }
    };

    const handleMouseUpWindow = () => {
      setIsDraggingStackup(false);
    };

    if (isDraggingStackup) {
      window.addEventListener('mousemove', handleMouseMoveWindow);
      window.addEventListener('mouseup', handleMouseUpWindow);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMoveWindow);
      window.removeEventListener('mouseup', handleMouseUpWindow);
    };
  }, [isDraggingStackup, stackupDragStart]);

  const selectedTrack = pcb.tracks.find((t) => t.id === selectedTrackId);
  const selectedPad = pcb.pads.find((p) => p.id === selectedPadId);
  const selectedComp = pcb.components?.find((c) => c.componentId === selectedCompId);
  const selectedText = pcb.texts?.find((t) => t.id === selectedTextId);
  const selectedHole = (pcb.mountingHoles && pcb.mountingHoles.length > 0
    ? pcb.mountingHoles
    : [
        { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
        { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
        { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
        { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
      ]
  ).find((h, idx) => (h.id || `m3_${idx}`) === selectedHoleId);

  const hoveredPad = hoveredPadId ? pcb.pads.find((p) => p.id === hoveredPadId) : null;
  const hoveredComp = hoveredPad ? pcb.components?.find((c) => c.componentId === hoveredPad.componentId) : null;
  const hoveredPadNet = useMemo(() => {
    if (!hoveredPad) return null;
    const connectedTrack = pcb.tracks.find(
      (t) =>
        Math.hypot(t.from.x - hoveredPad.x, t.from.y - hoveredPad.y) < 0.5 ||
        Math.hypot(t.to.x - hoveredPad.x, t.to.y - hoveredPad.y) < 0.5
    );
    if (connectedTrack?.netId) return connectedTrack.netId;
    const connectedWire = wires.find(
      (w) =>
        (w.fromCompId === hoveredPad.componentId && w.fromPinId === hoveredPad.pinId) ||
        (w.toCompId === hoveredPad.componentId && w.toPinId === hoveredPad.pinId)
    );
    if (connectedWire) return connectedWire.id;
    return 'Unrouted / Floating';
  }, [hoveredPad, pcb.tracks, wires]);

  return (
    <div
      className="flex-1 min-h-0 min-w-0 flex flex-col bg-[#070D18] text-slate-200 select-none overflow-hidden h-full"
      onContextMenu={(e) => {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.id === 'pcb-2d-canvas') return;
        handleCanvasContextMenu(e);
      }}
    >
      {/* ---------------------------------------------------- */}
      {/* Top KiCad / Altium-Style Professional Engineering Console */}
      {/* ---------------------------------------------------- */}
      <div className="min-h-10 py-1 bg-[#0B1528] border-b border-slate-800 flex flex-wrap items-center justify-between px-2 gap-1.5 text-xs shrink-0 select-none font-mono">
        {/* Left Section: Tools Group + Active Layer + Track Width + GND Mode + Layer Visibility */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* Brand/Label */}
          <div className="flex items-center gap-1 text-slate-300 pr-1.5 border-r border-slate-800 shrink-0">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-[11px] hidden md:inline text-cyan-200">PCB 2D</span>
          </div>

          {/* Tools Group: Undo/Redo, Select, Pan (H), Route Track (X), Place Via (V), Auto-Route */}
          <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 shrink-0 gap-0.5">
            {/* Undo / Redo */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className={`h-7 px-1.5 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                undoStack.length === 0
                  ? 'text-slate-600 opacity-40 cursor-not-allowed pointer-events-none'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
              title="Undo 2D Edit [Shortcut: Ctrl+Z]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className={`h-7 px-1.5 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                redoStack.length === 0
                  ? 'text-slate-600 opacity-40 cursor-not-allowed pointer-events-none'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
              title="Redo 2D Edit [Shortcut: Ctrl+Y / Ctrl+Shift+Z]"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setToolMode('select');
                setRoutingStartPad(null);
              }}
              className={`h-7 px-2 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                toolMode === 'select'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
              title="Select & Move Objects [Shortcut: S / Esc]"
            >
              <MousePointer className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Select</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setToolMode((m) => (m === 'pan' ? 'select' : 'pan'));
                setRoutingStartPad(null);
              }}
              className={`h-7 px-2 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                toolMode === 'pan'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
              title="Pan Tool [Shortcut: H] — Left-drag to pan canvas smoothly"
            >
              <Hand className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Pan (H)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setToolMode('route');
                setRoutingStartPad(null);
              }}
              className={`h-7 px-2 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                toolMode === 'route' || routingStartPad
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
              title="Interactive 45° Manual Copper Routing [Shortcut: X / R]"
            >
              <Route className="w-3.5 h-3.5" />
              <span>{routingStartPad ? 'Routing...' : 'Route (X)'}</span>
            </button>

            <button
              type="button"
              onClick={handleInsertPlatedVia}
              className="h-7 px-2 rounded font-semibold text-[11px] text-amber-300 hover:text-amber-200 hover:bg-amber-950/60 transition-all cursor-pointer flex items-center gap-1"
              title="Place Plated Through-Hole Via [Shortcut: V]"
            >
              <Disc className="w-3 h-3 text-amber-400" />
              <span className="hidden md:inline">+Via (V)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddingText(true)}
              className={`h-7 px-2 rounded font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                isAddingText || selectedTextId
                  ? 'bg-cyan-900 border border-cyan-500 text-cyan-200'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
              title="Place Silkscreen Text [Shortcut: T]"
            >
              <Type className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">Text (T)</span>
            </button>

            <button
              type="button"
              onClick={handleAddMountingHole}
              className="h-7 px-2 rounded font-semibold text-[11px] text-purple-300 hover:text-purple-200 hover:bg-purple-950/60 transition-all cursor-pointer flex items-center gap-1"
              title="Place M3 Mounting Hole (3.2mm drill, 6.0mm annular pad)"
            >
              <CircleDot className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">+Hole</span>
            </button>

            <button
              type="button"
              onClick={handleAutoRoute}
              className="h-7 px-2 rounded font-semibold text-[11px] text-cyan-300 hover:text-white hover:bg-cyan-950/60 transition-all cursor-pointer flex items-center gap-1"
              title="Auto-Route all unrouted nets with 45° mitered tracks"
            >
              <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Auto-Route</span>
            </button>

            <button
              type="button"
              onClick={handleAutoPlace}
              className="h-7 px-2 rounded font-semibold text-[11px] text-amber-300 hover:text-white hover:bg-amber-950/60 transition-all cursor-pointer flex items-center gap-1"
              title="Courtyard-Aware Zero-Overlap Auto-Placement & Dynamic Board Auto-Sizing"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden xl:inline">Auto-Place</span>
            </button>
          </div>

          {/* Active Layer Pill: [● F.Cu] and [● B.Cu] */}
          <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setActiveLayer('top_copper')}
              className={`h-7 px-2 rounded font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeLayer === 'top_copper'
                  ? 'bg-red-950 border border-red-500 text-red-200'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Top Copper Routing Layer (F.Cu - KiCad Red)"
            >
              <span className="w-2 h-2 rounded-full bg-red-500 shadow-sm shadow-red-500/50" />
              <span>F.Cu</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('bottom_copper')}
              className={`h-7 px-2 rounded font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeLayer === 'bottom_copper'
                  ? 'bg-blue-950 border border-blue-500 text-blue-200'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Bottom Copper Routing Layer (B.Cu - KiCad Blue)"
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 shadow-sm shadow-blue-500/50" />
              <span>B.Cu</span>
            </button>
          </div>

          {/* Track Width Selector */}
          <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-slate-800 shrink-0">
            <span className="text-slate-500 text-[10px] hidden md:inline">Track:</span>
            <select
              value={traceWidth}
              onChange={(e) => {
                const w = parseFloat(e.target.value);
                setTraceWidth(w);
                if (selectedTrackId) handleUpdateSelectedTrackWidth(w);
              }}
              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-emerald-400 font-mono text-[11px] cursor-pointer"
              title="Active trace routing width"
            >
              <option value={0.25}>0.25mm (Signal)</option>
              <option value={0.35}>0.35mm (Standard)</option>
              <option value={0.55}>0.55mm (Power/GND)</option>
              <option value={0.80}>0.80mm (Heavy)</option>
              <option value={1.00}>1.00mm (Power Bus)</option>
            </select>
          </div>

          {/* GND Plane Mode Selector */}
          <div className="hidden md:flex items-center gap-1 pl-1 border-l border-slate-800 shrink-0">
            <span className="text-slate-500 text-[10px] hidden lg:inline">GND:</span>
            <select
              value={gndPourLayer}
              onChange={(e) => {
                const val = e.target.value as 'bottom_copper' | 'top_copper' | 'off';
                setGndPourLayer(val);
                setVisibleLayers((l) => ({ ...l, copperPour: val !== 'off' }));
              }}
              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-blue-400 font-mono text-[11px] cursor-pointer"
              title="Ground Plane Mode (B.Cu Pour standard, F.Cu Pour, or Tracks Only with pour hidden)"
            >
              <option value="bottom_copper">B.Cu Pour</option>
              <option value="top_copper">F.Cu Pour</option>
              <option value="off">Tracks Only</option>
            </select>
          </div>

          {/* Layer Visibility Compact Strip */}
          <div className="hidden xl:flex items-center gap-1.5 pl-1.5 border-l border-slate-800 text-[10px] text-slate-400 shrink-0">
            <label className="flex items-center gap-1 cursor-pointer select-none text-red-400">
              <input
                type="checkbox"
                checked={visibleLayers.topCopper}
                onChange={(e) => setVisibleLayers({ ...visibleLayers, topCopper: e.target.checked })}
                className="w-3 h-3 accent-red-500"
              />
              <span>F.Cu</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer select-none text-blue-400">
              <input
                type="checkbox"
                checked={visibleLayers.bottomCopper}
                onChange={(e) => setVisibleLayers({ ...visibleLayers, bottomCopper: e.target.checked })}
                className="w-3 h-3 accent-blue-500"
              />
              <span>B.Cu</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer select-none text-emerald-400">
              <input
                type="checkbox"
                checked={visibleLayers.copperPour}
                onChange={(e) => {
                  const c = e.target.checked;
                  setVisibleLayers({ ...visibleLayers, copperPour: c });
                  if (!c) setGndPourLayer('off');
                  else if (gndPourLayer === 'off') setGndPourLayer('bottom_copper');
                }}
                className="w-3 h-3 accent-emerald-500"
              />
              <span>GND</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer select-none text-slate-300">
              <input
                type="checkbox"
                checked={visibleLayers.silkscreen}
                onChange={(e) => setVisibleLayers({ ...visibleLayers, silkscreen: e.target.checked })}
                className="w-3 h-3 accent-slate-300"
              />
              <span>Silk</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer select-none text-amber-400">
              <input
                type="checkbox"
                checked={visibleLayers.drillHoles}
                onChange={(e) => setVisibleLayers({ ...visibleLayers, drillHoles: e.target.checked })}
                className="w-3 h-3 accent-amber-500"
              />
              <span>Pads</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer select-none text-yellow-400">
              <input
                type="checkbox"
                checked={visibleLayers.ratsnest}
                onChange={(e) => setVisibleLayers({ ...visibleLayers, ratsnest: e.target.checked })}
                className="w-3 h-3 accent-yellow-500"
              />
              <span>Airwires</span>
            </label>
          </div>
        </div>

        {/* Right Section: Viewport, Stackup & Manufacturing */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 ml-auto">
          {/* Zoom & View Reset */}
          <div className="flex items-center bg-slate-950/80 rounded border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.15))}
              className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(3.0, z + 0.15))}
              className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomLevel(1.0);
                setPanOffset({ x: 0, y: 0 });
              }}
              className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded"
              title="Reset View / Fit (100%)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-mono px-1.5 text-cyan-400 border-l border-slate-800">
              {Math.round(zoomLevel * 100)}%
            </span>
          </div>

          {/* Rotate Selected Footprint */}
          {selectedCompId && (
            <button
              type="button"
              onClick={handleRotateSelectedComponent}
              className="px-2 py-1 bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-600 rounded flex items-center gap-1 font-mono text-[11px] transition-colors"
              title="Rotate Selected Component 90° [Shortcut: R]"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Rotate</span>
            </button>
          )}

          {/* Delete Track */}
          {selectedTrackId && (
            <button
              type="button"
              onClick={() => {
                if (!guardMutation('delete copper traces')) return;
                if (onUpdatePcb) {
                  onUpdatePcb({ ...pcb, tracks: pcb.tracks.filter((t) => t.id !== selectedTrackId) });
                  setSelectedTrackId(null);
                  toast.success('Deleted track');
                }
              }}
              className="px-2 py-1 bg-red-900/60 hover:bg-red-800 text-red-200 border border-red-700 rounded flex items-center gap-1 font-mono text-[11px]"
              title="Delete Selected Track [Shortcut: Delete]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}

          {/* Draggable Stackup Toggle */}
          <button
            type="button"
            onClick={() => setIsStackupModalOpen((prev) => !prev)}
            className={`h-7 px-2 rounded font-bold text-[11px] flex items-center gap-1 transition-all ${
              isStackupModalOpen
                ? 'bg-cyan-950 border border-cyan-500 text-cyan-300'
                : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
            title="Layer Stackup & Impedance Manager"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">Stackup</span>
          </button>

          {/* Clear Traces */}
          <button
            type="button"
            onClick={handleClearAllTraces}
            className="p-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white rounded border border-slate-800 transition-colors"
            title="Clear All Tracks to Route Fresh"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Export Manufacturing Files ▾ Dropdown Menu */}
          <div className="relative">
            <button
              ref={exportBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const rect = exportBtnRef.current?.getBoundingClientRect();
                if (rect) {
                  setExportMenuPos({
                    top: rect.bottom + 6,
                    right: Math.max(8, (typeof window !== 'undefined' ? window.innerWidth : 1000) - rect.right),
                  });
                }
                setIsExportMenuOpen((prev) => !prev);
              }}
              className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-semibold text-[11px] flex items-center gap-1 shadow cursor-pointer"
              title="Export complete manufacturing files (Gerbers, Drill, BOM, CPL, SVG)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </button>

            {isExportMenuOpen && (
              <div
                ref={exportMenuRef}
                style={{ top: exportMenuPos.top, right: exportMenuPos.right }}
                className="fixed w-64 bg-[#0B1528] border border-slate-700/80 rounded-xl shadow-2xl py-1.5 z-[9999] font-mono text-xs animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  onClick={handleDownloadGerberZip}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2 text-emerald-400 font-bold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <div>
                    <div>Production Gerber (.zip)</div>
                    <div className="text-[10px] text-slate-400 font-normal">JLCPCB / PCBWay RS-274X + DRL</div>
                  </div>
                </button>
                <div className="h-px bg-slate-800 my-1" />
                <button
                  type="button"
                  onClick={handleDownloadBomCsv}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                  <span>Bill of Materials (BOM .csv)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPickAndPlaceCsv}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Pick &amp; Place Centroid (CPL .csv)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlueprintSvg}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-purple-400" />
                  <span>2D Print Blueprint (.svg)</span>
                </button>
                <div className="h-px bg-slate-800 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    if (onExportProject) {
                      onExportProject('pdf');
                    } else if (canvasRef.current) {
                      exportCanvasAsPdf(canvasRef.current, `${projectTitle}_pcb2d.pdf`, {
                        title: projectTitle,
                        viewLabel: 'PCB 2D Layout & Fabrication Blueprint',
                      }, '#042F2E');
                    }
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-rose-400" />
                  <span>Production PDF (.pdf)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    if (onExportProject) {
                      onExportProject('png');
                    } else if (canvasRef.current) {
                      exportCanvasAsPng(canvasRef.current, `${projectTitle}_pcb2d.png`);
                    }
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span>2D Board Image (.png)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    if (onExportProject) {
                      onExportProject('jpg');
                    } else if (canvasRef.current) {
                      exportCanvasAsJpg(canvasRef.current, `${projectTitle}_pcb2d.jpg`, '#042F2E');
                    }
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-slate-300 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>2D Board Image (.jpg)</span>
                </button>
                <div className="h-px bg-slate-800 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    if (onExportProject) {
                      onExportProject('eihouse');
                    }
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-emerald-400 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Local File (.eihouse.json)</span>
                </button>
                {onTriggerImport && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsExportMenuOpen(false);
                      onTriggerImport();
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex items-center gap-2 text-cyan-400 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import Local Project...</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* Main Canvas & Right Inspector */}
      {/* ---------------------------------------------------- */}
      <div
        className="flex-1 min-h-0 min-w-0 flex flex-col lg:flex-row overflow-hidden relative"
        onContextMenu={(e) => {
          const targetEl = e.target as HTMLElement | null;
          if (targetEl?.closest('button, input, textarea, select, [data-testid="pcb-context-menu"]')) return;
          if (targetEl?.id === 'pcb-2d-canvas') return;
          handleCanvasContextMenu(e);
        }}
      >
        {/* Canvas Area */}
        <div
          className="flex-1 min-h-0 min-w-0 relative flex items-center justify-center p-1 bg-[#050D1A] overflow-hidden"
          onContextMenu={(e) => {
            const targetEl = e.target as HTMLElement | null;
            if (targetEl?.closest('button, input, textarea, select, [data-testid="pcb-context-menu"]')) return;
            if (targetEl?.id === 'pcb-2d-canvas') return;
            handleCanvasContextMenu(e);
          }}
        >
          {/* Add Silkscreen Text Dialog Popover */}
          {isAddingText && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 bg-[#0B1528]/95 backdrop-blur-md border border-cyan-500/70 rounded-xl p-4 shadow-2xl font-mono text-xs min-w-[280px] max-w-[340px] space-y-3 animate-in fade-in zoom-in-95 duration-100">
              <div className="flex items-center justify-between pb-1 border-b border-slate-700">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-cyan-400" />
                  Place Silkscreen Text
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingText(false)}
                  className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Text String</label>
                <input
                  type="text"
                  value={newTextValue}
                  onChange={(e) => setNewTextValue(e.target.value)}
                  placeholder="e.g. REV 1.0 or EI HOUSE"
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs focus:border-cyan-500 focus:outline-hidden"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddSilkscreenText();
                    if (e.key === 'Escape') setIsAddingText(false);
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Font Size (mm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="1.0"
                    max="10.0"
                    value={newTextFontSizeMm}
                    onChange={(e) => setNewTextFontSizeMm(Math.max(1, parseFloat(e.target.value) || 2.0))}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-emerald-400 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Layer</label>
                  <select
                    value={newTextLayer}
                    onChange={(e) => setNewTextLayer(e.target.value as 'F.SilkS' | 'B.SilkS')}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-cyan-300 font-mono text-xs cursor-pointer"
                  >
                    <option value="F.SilkS">F.SilkS (Top)</option>
                    <option value="B.SilkS">B.SilkS (Bottom)</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddSilkscreenText}
                  className="flex-1 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded flex items-center justify-center gap-1 cursor-pointer shadow transition-colors"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Place on Board</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingText(false)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Routing Guide Banner */}
          {routingStartPad && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-slate-950/90 border border-emerald-500/80 text-emerald-300 font-mono text-[11px] px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                Routing on {activeLayer === 'top_copper' ? 'F.Cu (Top Red)' : 'B.Cu (Bottom Blue)'}: Click destination pad to connect | Press [V] for Via | Right-click to cancel
              </span>
            </div>
          )}

          {/* Shape Studio Active Tool Banner */}
          {studioToolMode !== 'none' && !routingStartPad && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-slate-950/95 border border-cyan-500/80 text-cyan-200 font-mono text-[11px] px-3 py-1.5 rounded-full shadow-2xl backdrop-blur flex items-center gap-2 max-w-[95%] flex-wrap justify-center">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <span className="truncate">
                {studioToolMode === 'polygon' && `Polygon (${draftPoints.length} pts): Click to add • Start / Double-click / Enter to close`}
                {studioToolMode === 'bezier' && `Curve/Arc (${draftPoints.length} pts): Click or drag handles • Double-click / Enter to close`}
                {studioToolMode === 'freehand' && 'Freehand: Hold & drag to sketch outline'}
                {studioToolMode === 'cutout_sub' && `Cutout (-): Drag ${booleanCutterKind} on board to subtract`}
                {studioToolMode === 'cutout_add' && `Boolean Add (+): Drag ${booleanCutterKind} edge overlap to merge`}
                {studioToolMode === 'edit_nodes' && 'Edit Nodes: Drag nodes/handles • Click (+) midpoint to insert • Del removes node/cutout'}
                {studioToolMode === 'place_component' && 'Component Placement: Click inside board outline to place'}
              </span>
              {(studioToolMode === 'polygon' || studioToolMode === 'bezier') && draftPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraftPoints((prev) => prev.slice(0, -1))}
                  className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] cursor-pointer"
                >
                  Undo Pt
                </button>
              )}
              {(studioToolMode === 'polygon' || studioToolMode === 'bezier') && draftPoints.length >= 3 && (
                <button
                  type="button"
                  onClick={() => handleCommitDraftOutline()}
                  className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold cursor-pointer"
                >
                  Close Outline
                </button>
              )}
              <button
                type="button"
                onClick={handleCancelStudioTool}
                className="px-2 py-0.5 bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 rounded text-[10px] cursor-pointer"
              >
                {studioToolMode === 'edit_nodes' ? 'Done' : 'Cancel (Esc)'}
              </button>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* Draggable Floating Stackup & Layer-Signal Manager */}
          {/* ---------------------------------------------------- */}
          {isStackupModalOpen && (
            <div
              style={{
                left: `${stackupModalPos.x}px`,
                top: `${stackupModalPos.y}px`,
              }}
              className="absolute z-40 w-80 bg-[#0B1528]/95 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-2xl font-mono text-xs flex flex-col pointer-events-auto select-none"
            >
              {/* Draggable Title Bar */}
              <div
                onMouseDown={handleStackupMouseDown}
                className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 rounded-t-xl cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-[11px]">
                  <GripHorizontal className="w-4 h-4 text-slate-500" />
                  <span>Layer Stackup &amp; Signal Manager</span>
                </div>
                <button
                  onClick={() => setIsStackupModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-3 space-y-3 max-h-[420px] overflow-y-auto">
                {/* Active Layer Quick Selector */}
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Active Routing Layer</div>
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => {
                        setActiveLayer('top_copper');
                        toast.info('Switched active layer to L1: F.Cu (Top Copper)');
                      }}
                      className={`px-2.5 py-1.5 rounded flex items-center justify-between font-bold text-[11px] transition-all cursor-pointer ${
                        activeLayer === 'top_copper'
                          ? 'bg-red-950 border border-red-500 text-red-200'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>L1: F.Cu (Top Copper)</span>
                      <span className="text-[10px] font-normal">35 µm / 1 oz</span>
                    </button>

                    {copperLayers >= 4 && (
                      <>
                        <div className="px-2.5 py-1 bg-emerald-950/60 border border-emerald-800/60 rounded text-emerald-300 flex items-center justify-between text-[10px]">
                          <span>In1.Cu (Internal GND Plane)</span>
                          <span>35 µm</span>
                        </div>
                        <div className="px-2.5 py-1 bg-amber-950/60 border border-amber-800/60 rounded text-amber-300 flex items-center justify-between text-[10px]">
                          <span>In2.Cu (Internal PWR Plane)</span>
                          <span>35 µm</span>
                        </div>
                      </>
                    )}

                    <button
                      onClick={() => {
                        setActiveLayer('bottom_copper');
                        toast.info('Switched active layer to L2: B.Cu (Bottom Copper)');
                      }}
                      className={`px-2.5 py-1.5 rounded flex items-center justify-between font-bold text-[11px] transition-all cursor-pointer ${
                        activeLayer === 'bottom_copper'
                          ? 'bg-blue-950 border border-blue-500 text-blue-200'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>L{copperLayers}: B.Cu (Bottom Copper)</span>
                      <span className="text-[10px] font-normal">35 µm / 1 oz</span>
                    </button>
                  </div>
                </div>

                {/* Layer Count */}
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Stackup Count</div>
                  <div className="grid grid-cols-4 gap-1">
                    {[2, 4, 6, 8].map((l) => (
                      <button
                        key={l}
                        onClick={() => {
                          if (!guardMutation('change PCB copper layer stackup')) return;
                          setCopperLayers(l as 2 | 4 | 6 | 8);
                          if (onUpdatePcb) onUpdatePcb({ ...pcb, copperLayers: l as 2 | 4 | 6 | 8 });
                        }}
                        className={`py-1 rounded font-bold text-[10px] transition-colors ${
                          copperLayers === l
                            ? 'bg-cyan-950 border border-cyan-500 text-cyan-300'
                            : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {l}L
                      </button>
                    ))}
                  </div>
                </div>

                {/* Substrate Thickness & Copper Weight */}
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <label className="text-slate-400 uppercase font-bold block mb-1">Thickness</label>
                    <select
                      value={boardThicknessMm}
                      onChange={(e) => {
                        if (!guardMutation('change PCB board thickness')) return;
                        const th = parseFloat(e.target.value);
                        setBoardThicknessMm(th);
                        if (onUpdatePcb) onUpdatePcb({ ...pcb, boardThicknessMm: th });
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-slate-200"
                    >
                      <option value={0.8}>0.8 mm</option>
                      <option value={1.0}>1.0 mm</option>
                      <option value={1.6}>1.6 mm</option>
                      <option value={2.0}>2.0 mm</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 uppercase font-bold block mb-1">Copper Weight</label>
                    <select
                      value={copperWeightOz}
                      onChange={(e) => setCopperWeightOz(parseInt(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-slate-200"
                    >
                      <option value={1}>1 oz (35 µm)</option>
                      <option value={2}>2 oz (70 µm)</option>
                    </select>
                  </div>
                </div>

                {/* Signal / Net Layer Assignment Section */}
                <div className="space-y-1 pt-1 border-t border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Signal &amp; Power Net Routing Rules</div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] p-1.5 rounded bg-slate-950 border border-slate-800/80">
                      <span className="text-red-400 font-bold">VCC / Power</span>
                      <select
                        value={netAssignments.VCC || 'top_copper'}
                        onChange={(e) => setNetAssignments({ ...netAssignments, VCC: e.target.value })}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        <option value="top_copper">L1: F.Cu (Top)</option>
                        <option value="bottom_copper">L2: B.Cu (Bot)</option>
                        <option value="auto">Auto Router</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between text-[11px] p-1.5 rounded bg-slate-950 border border-slate-800/80">
                      <span className="text-blue-400 font-bold">GND / Ground</span>
                      <select
                        value={netAssignments.GND || 'bottom_copper'}
                        onChange={(e) => setNetAssignments({ ...netAssignments, GND: e.target.value })}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        <option value="bottom_copper">L2: B.Cu (GND Plane)</option>
                        <option value="top_copper">L1: F.Cu (Top)</option>
                        <option value="auto">Auto Router</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between text-[11px] p-1.5 rounded bg-slate-950 border border-slate-800/80">
                      <span className="text-emerald-400 font-bold">Digital / Analog Signals</span>
                      <select
                        value={netAssignments.SIGNALS || 'auto'}
                        onChange={(e) => setNetAssignments({ ...netAssignments, SIGNALS: e.target.value })}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        <option value="auto">Auto / Both Layers</option>
                        <option value="top_copper">F.Cu Only</option>
                        <option value="bottom_copper">B.Cu Only</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2D EDA Canvas */}
          <div
            ref={canvasViewportRef}
            className="w-full h-full min-w-0 min-h-0 flex items-center justify-center overflow-hidden"
          >
            <canvas
              id="pcb-2d-canvas"
              ref={canvasRef}
              width={canvasSize.width}
              height={canvasSize.height}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={(e) => handleCanvasMouseUp(e)}
              onDoubleClick={() => {
                if ((studioToolMode === 'polygon' || studioToolMode === 'bezier') && draftPoints.length >= 3) {
                  handleCommitDraftOutline();
                }
              }}
              onTouchStart={handleCanvasTouchStart}
              onTouchMove={handleCanvasTouchMove}
              onTouchEnd={handleCanvasTouchEnd}
              onTouchCancel={handleCanvasTouchEnd}
              onClick={(e) => {
                setPcbContextMenu(null);
                handleCanvasClick(e);
              }}
              onContextMenu={handleCanvasContextMenu}
              style={{
                cursor:
                  isPanning
                    ? 'grabbing'
                    : toolMode === 'pan'
                    ? 'grab'
                    : studioToolMode !== 'none'
                    ? 'crosshair'
                    : toolMode === 'route' || routingStartPad
                    ? 'crosshair'
                    : isDraggingComp
                    ? 'grabbing'
                    : selectedCompId
                    ? 'grab'
                    : 'default',
              }}
              className="block touch-none max-w-full max-h-full rounded-xl border border-slate-800 shadow-2xl"
            />
          </div>

          {/* Interactive Hover HUD Tooltip for Pads / Vias */}
          {hoveredPad && mouseCoord?.clientX && mouseCoord?.clientY && (
            <div
              className="pointer-events-none fixed z-50 bg-[#0B1528]/95 backdrop-blur-md border border-cyan-500/70 rounded-xl p-3 shadow-2xl font-mono text-xs min-w-[220px] animate-in fade-in duration-100"
              style={{
                left: Math.min(window.innerWidth - 240, mouseCoord.clientX + 16),
                top: Math.min(window.innerHeight - 190, mouseCoord.clientY + 16),
              }}
            >
              <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-slate-700/80">
                <span className="font-bold text-cyan-400">
                  {hoveredPad.componentId === 'VIA' ? 'Through-Hole Via' : `${hoveredComp?.designator || hoveredPad.componentId}`}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-600/70 text-amber-300 font-bold">
                  {hoveredPad.layer === 'all'
                    ? 'Through-Hole'
                    : hoveredPad.layer === 'top'
                    ? 'F.Cu (Top)'
                    : 'B.Cu (Bot)'}
                </span>
              </div>
              <div className="space-y-1 text-[11px] text-slate-300">
                {hoveredPad.componentId !== 'VIA' && (
                  <div className="flex justify-between text-slate-400">
                    <span>Pin / Name:</span>
                    <span className="text-white font-semibold">
                      Pin {hoveredPad.pinId}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400">
                  <span>Net:</span>
                  <span className="text-emerald-400 font-bold">{hoveredPadNet}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Coordinates:</span>
                  <span className="text-slate-200">
                    X: {hoveredPad.x.toFixed(2)} mm, Y: {hoveredPad.y.toFixed(2)} mm
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Pad / Drill:</span>
                  <span className="text-cyan-300">
                    Ø {hoveredPad.diameterMm} mm / Ø {hoveredPad.holeMm} mm
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- */}
        {/* Right Sidebar: DRC & Stackup Inspector */}
        {/* ---------------------------------------------------- */}
        <div className="w-full lg:w-72 max-h-[38vh] lg:max-h-none shrink-0 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col font-mono text-xs overflow-y-auto">
          {/* Tab Navigation */}
          <div className="flex border-b border-slate-800 bg-slate-950 text-[11px]">
            <button
              onClick={() => setSidebarTab('drc')}
              className={`flex-1 py-2 text-center font-bold flex items-center justify-center gap-1.5 transition-colors ${
                sidebarTab === 'drc'
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-slate-900/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>DRC ({drcViolations.length})</span>
            </button>
            <button
              onClick={() => setSidebarTab('stackup')}
              className={`flex-1 py-2 text-center font-bold flex items-center justify-center gap-1.5 transition-colors ${
                sidebarTab === 'stackup'
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-slate-900/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Stackup</span>
            </button>
            <button
              onClick={() => setSidebarTab('inspector')}
              className={`flex-1 py-2 text-center font-bold flex items-center justify-center gap-1 transition-colors ${
                sidebarTab === 'inspector'
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-slate-900/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Inspect</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('studio')}
              className={`flex-1 py-2 text-center font-bold flex items-center justify-center gap-1 transition-colors ${
                sidebarTab === 'studio'
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-slate-900/60'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Board Outline Shape Studio & Component Staging"
            >
              <Shapes className="w-3.5 h-3.5" />
              <span>Shape</span>
            </button>
          </div>

          {/* TAB 1: Real-Time DRC */}
          {sidebarTab === 'drc' && (
            <div className="flex-1 p-3 flex flex-col overflow-y-auto space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-slate-100 text-[11px] uppercase">
                  Manufacturing DRC
                </span>
                {drcViolations.length === 0 ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                    <CheckCircle className="w-3.5 h-3.5" />
                    PASS
                  </span>
                ) : (
                  <span className="text-amber-400 font-bold flex items-center gap-1 text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {drcViolations.length} Warning(s)
                  </span>
                )}
              </div>

              {/* Standard Rules Specs */}
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-1 text-[11px]">
                <div className="text-[10px] text-slate-400 uppercase font-bold">IPC-2221 Class 2 Fab Rules</div>
                <div className="flex justify-between text-slate-300">
                  <span>Min Track Width:</span>
                  <span className="text-emerald-400 font-bold">0.15 mm (6 mil)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Min Clearance:</span>
                  <span className="text-emerald-400 font-bold">0.20 mm (8 mil)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Board Edge Clearance:</span>
                  <span className="text-emerald-400 font-bold">1.00 mm</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Min Drill Hole:</span>
                  <span className="text-emerald-400 font-bold">0.30 mm</span>
                </div>
              </div>

              {/* DRC Violation Items */}
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    {drcViolations.length} Issue(s)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDrcReport}
                    className="px-2 py-0.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500 text-cyan-300 rounded text-[10px] font-mono flex items-center gap-1 cursor-pointer transition-colors"
                    title="Copy DRC diagnostic report in standard AI troubleshooting format"
                  >
                    <Copy className="w-3 h-3 text-cyan-400" />
                    <span>Copy All (AI Format)</span>
                  </button>
                </div>

                {drcViolations.length === 0 ? (
                  <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded text-emerald-400 text-[11px] space-y-1">
                    <p className="font-bold">✓ Zero DRC Violations Found</p>
                    <p className="text-[10px] text-emerald-500">
                      Layout satisfies board outline, minimum track widths, annular rings, and isolation clearances.
                    </p>
                  </div>
                ) : (
                  drcViolations.map((v, vIdx) => (
                    <div
                      key={`${v.id}_${vIdx}`}
                      className="p-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/60 rounded text-[11px] transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-bold uppercase text-[9px] px-1 py-0.5 rounded ${
                            v.severity === 'error'
                              ? 'bg-rose-950 text-rose-400 border border-rose-800'
                              : 'bg-amber-950 text-amber-400 border border-amber-800'
                          }`}
                        >
                          {v.rule.replace('_', ' ')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {v.location && (
                            <button
                              type="button"
                              onClick={() => {
                                setHighlightLocation(v.location!);
                                toast.info(`Focused on ${v.rule}`);
                              }}
                              className="text-[9px] text-cyan-400 hover:text-cyan-200 flex items-center gap-0.5 cursor-pointer"
                              title="Focus view on coordinates"
                            >
                              <Crosshair className="w-2.5 h-2.5" />
                              {v.location.x.toFixed(1)}, {v.location.y.toFixed(1)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopySingleViolation(v);
                            }}
                            className="p-0.5 text-slate-400 hover:text-cyan-300 rounded hover:bg-slate-800 cursor-pointer"
                            title="Copy this DRC issue"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-slate-300 text-[10px] font-mono select-text cursor-text leading-relaxed">
                        {v.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Fix Clearances Auto-Button */}
              {drcViolations.length > 0 && (
                <button
                  onClick={handleFixDrcClearances}
                  className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded text-[11px] flex items-center justify-center gap-1.5 shadow"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Fix All Clearances</span>
                </button>
              )}
            </div>
          )}

          {/* TAB 2: Stackup & Fab Specs */}
          {sidebarTab === 'stackup' && (
            <div className="flex-1 p-3 overflow-y-auto space-y-3 text-[11px]">
              <div className="font-bold text-slate-100 text-[11px] uppercase pb-2 border-b border-slate-800">
                Layer Stack &amp; Substrate Specs
              </div>

              {/* Board Size Inputs */}
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Board Dimensions (mm)</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
                    <span className="text-slate-500 mr-1">W:</span>
                    <input
                      type="number"
                      value={boardWidth}
                      onChange={(e) => {
                        const w = Math.max(20, Math.min(300, Number(e.target.value)));
                        handleApplyBoardDimensions(w, boardHeight, 'w');
                      }}
                      className="w-full bg-transparent text-emerald-400 text-center focus:outline-hidden"
                    />
                  </div>
                  <span className="text-slate-500">×</span>
                  <div className="flex-1 flex items-center bg-slate-950 border border-slate-800 rounded px-2 py-1">
                    <span className="text-slate-500 mr-1">H:</span>
                    <input
                      type="number"
                      value={boardHeight}
                      onChange={(e) => {
                        const h = Math.max(20, Math.min(300, Number(e.target.value)));
                        handleApplyBoardDimensions(boardWidth, h, 'h');
                      }}
                      className="w-full bg-transparent text-emerald-400 text-center focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Layer Count */}
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Copper Layers</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[2, 4, 6, 8].map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        if (!guardMutation('change PCB copper layer stackup')) return;
                        setCopperLayers(l as 2 | 4 | 6 | 8);
                        if (onUpdatePcb) onUpdatePcb({ ...pcb, copperLayers: l as 2 | 4 | 6 | 8 });
                      }}
                      className={`py-1 rounded font-bold transition-colors ${
                        copperLayers === l
                          ? 'bg-cyan-950 border border-cyan-500 text-cyan-300'
                          : 'bg-slate-950 border border-slate-800 text-slate-400'
                      }`}
                    >
                      {l}L
                    </button>
                  ))}
                </div>
              </div>

              {/* Thickness */}
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Board Thickness</label>
                <select
                  value={boardThicknessMm}
                  onChange={(e) => {
                    if (!guardMutation('change PCB board thickness')) return;
                    const th = parseFloat(e.target.value);
                    setBoardThicknessMm(th);
                    if (onUpdatePcb) onUpdatePcb({ ...pcb, boardThicknessMm: th });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-200"
                >
                  <option value={0.8}>0.8 mm (Ultra Thin)</option>
                  <option value={1.0}>1.0 mm (Thin FR-4)</option>
                  <option value={1.6}>1.6 mm (Standard IPC-2221)</option>
                  <option value={2.0}>2.0 mm (Heavy Duty)</option>
                </select>
              </div>

              {/* Copper Weight */}
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[10px] font-bold">Copper Weight</label>
                <select
                  value={copperWeightOz}
                  onChange={(e) => setCopperWeightOz(parseInt(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-200"
                >
                  <option value={1}>1 oz (35 µm standard signal)</option>
                  <option value={2}>2 oz (70 µm power copper)</option>
                </select>
              </div>

              {/* Layer Stackup Miniature Diagram */}
              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-1 mt-2">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Cross-Section Profile</div>
                <div className="flex justify-between text-red-400 font-bold">
                  <span>L1: F.Cu (Top Copper)</span>
                  <span>35 µm</span>
                </div>
                <div className="h-3 bg-emerald-950 border border-emerald-800/80 rounded flex items-center justify-center text-[8px] text-emerald-300">
                  FR-4 Core ({boardThicknessMm - (copperLayers === 2 ? 0.07 : 0.14)} mm)
                </div>
                <div className="flex justify-between text-blue-400 font-bold">
                  <span>L{copperLayers}: B.Cu (Bottom Copper)</span>
                  <span>35 µm</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Selected Object Inspector */}
          {sidebarTab === 'inspector' && (
            <div className="flex-1 p-3 overflow-y-auto space-y-3 text-[11px]">
              <div className="font-bold text-slate-100 text-[11px] uppercase pb-2 border-b border-slate-800">
                Selected Element Inspector
              </div>

              {/* Silkscreen Text Selected */}
              {selectedText && (
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 flex items-center gap-1">
                      <Type className="w-3.5 h-3.5 text-cyan-400" />
                      Silkscreen Text
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedText.id}</span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Text String:</label>
                    <input
                      type="text"
                      value={selectedText.text}
                      onChange={(e) => handleUpdateSelectedText({ text: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs focus:border-cyan-500 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Font Size (mm):</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1.0"
                      max="12.0"
                      value={selectedText.fontSizeMm}
                      onChange={(e) => handleUpdateSelectedText({ fontSizeMm: Math.max(1, parseFloat(e.target.value) || 2.0) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-emerald-400 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Layer:</label>
                    <select
                      value={selectedText.layer}
                      onChange={(e) => handleUpdateSelectedText({ layer: e.target.value as 'F.SilkS' | 'B.SilkS' })}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-cyan-300 font-mono text-xs cursor-pointer"
                    >
                      <option value="F.SilkS">F.SilkS (Top Silkscreen)</option>
                      <option value="B.SilkS">B.SilkS (Bottom Silkscreen)</option>
                    </select>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Position:</span>
                    <span className="font-mono text-cyan-400">
                      ({selectedText.xMm.toFixed(1)}, {selectedText.yMm.toFixed(1)}) mm
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Rotation:</span>
                    <span className="font-mono text-cyan-400">{selectedText.rotation || 0}°</span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleRotateSelectedText}
                      className="flex-1 py-1 bg-blue-950 hover:bg-blue-900 text-blue-300 border border-blue-800 rounded font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Rotate 90° [R]</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelectedText}
                      className="flex-1 py-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Track Selected */}
              {selectedTrack && (
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-400">Copper Track</span>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedTrack.id}</span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Track Width (mm):</label>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.05"
                        min="0.15"
                        max="3.0"
                        value={selectedTrack.widthMm}
                        onChange={(e) => handleUpdateSelectedTrackWidth(parseFloat(e.target.value) || 0.35)}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-emerald-400 font-bold"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Layer:</span>
                    <span className={selectedTrack.layer === 'top_copper' ? 'text-red-400 font-bold' : 'text-blue-400 font-bold'}>
                      {selectedTrack.layer === 'top_copper' ? 'F.Cu (Top)' : 'B.Cu (Bottom)'}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Length:</span>
                    <span className="text-cyan-400">
                      {Math.hypot(selectedTrack.to.x - selectedTrack.from.x, selectedTrack.to.y - selectedTrack.from.y).toFixed(2)} mm
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (!guardMutation('delete copper traces')) return;
                      if (onUpdatePcb) {
                        onUpdatePcb({ ...pcb, tracks: pcb.tracks.filter((t) => t.id !== selectedTrack.id) });
                        setSelectedTrackId(null);
                        toast.success('Deleted track');
                      }
                    }}
                    className="w-full py-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded font-bold flex items-center justify-center gap-1 mt-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Track</span>
                  </button>
                </div>
              )}

              {/* Pad / Via Selected */}
              {selectedPad && (
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-400 flex items-center gap-1">
                      <Disc className="w-3.5 h-3.5" />
                      {selectedPad.componentId === 'VIA' ? 'Through-Hole Via' : `Pad ${selectedPad.pinId}`}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedPad.componentId}</span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Drill Hole Diameter (mm):</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.2"
                      max="3.5"
                      value={selectedPad.holeMm}
                      onChange={(e) => handleUpdateSelectedPadHole(parseFloat(e.target.value) || 0.8)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-cyan-400 font-bold"
                    />
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Pad Diameter:</span>
                    <span className="text-amber-400 font-bold">{selectedPad.diameterMm} mm</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Position:</span>
                    <span className="text-slate-400 font-mono">
                      X: {selectedPad.x.toFixed(1)}, Y: {selectedPad.y.toFixed(1)}
                    </span>
                  </div>
                </div>
              )}

              {/* Component Selected */}
              {selectedComp && (
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-400">{selectedComp.designator}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedComp.type}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Value / Spec:</span>
                    <span className="text-cyan-400 font-bold">{selectedComp.value || '-'}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Rotation:</span>
                    <span className="text-slate-300 font-bold">{selectedComp.rotation || 0}°</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Position:</span>
                    <span className="text-slate-400 font-mono">
                      X: {selectedComp.x.toFixed(1)}, Y: {selectedComp.y.toFixed(1)} mm
                    </span>
                  </div>
                  <button
                    onClick={handleRotateSelectedComponent}
                    className="w-full py-1 bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-600 rounded font-bold flex items-center justify-center gap-1 mt-2"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate 90° [R]</span>
                  </button>
                </div>
              )}

              {/* M3 Mounting Hole Selected */}
              {selectedHole && (
                <div className="p-2.5 bg-slate-950 border border-amber-500/40 rounded space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      <CircleDot className="w-3.5 h-3.5 text-amber-400" />
                      M3 Mounting Hole
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedHole.id || selectedHoleId}</span>
                  </div>
                  <div className="text-slate-400 text-[10px]">
                    Plated Through Hole Chassis Ground / Mechanical Screw Mount.
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">X Position (mm):</label>
                    <input
                      type="number"
                      step="0.5"
                      min="3.0"
                      max={pcb.widthMm - 3}
                      value={selectedHole.xMm ?? selectedHole.x ?? 5.0}
                      onChange={(e) => {
                        if (!guardMutation('move mounting holes')) return;
                        const val = parseFloat(e.target.value) || 0;
                        if (!onUpdatePcb) return;
                        const baseHoles: PcbMountingHole[] = (pcb.mountingHoles && pcb.mountingHoles.length > 0)
                          ? pcb.mountingHoles
                          : [
                              { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                            ];
                        const nextHoles = baseHoles.map((h, idx) =>
                          (h.id || `m3_${idx}`) === selectedHoleId
                            ? { ...h, xMm: val, x: val, isCustomMoved: true }
                            : h
                        );
                        onUpdatePcb({ ...pcb, mountingHoles: nextHoles });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-emerald-400 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 text-[10px]">Y Position (mm):</label>
                    <input
                      type="number"
                      step="0.5"
                      min="3.0"
                      max={pcb.heightMm - 3}
                      value={selectedHole.yMm ?? selectedHole.y ?? 5.0}
                      onChange={(e) => {
                        if (!guardMutation('move mounting holes')) return;
                        const val = parseFloat(e.target.value) || 0;
                        if (!onUpdatePcb) return;
                        const baseHoles: PcbMountingHole[] = (pcb.mountingHoles && pcb.mountingHoles.length > 0)
                          ? pcb.mountingHoles
                          : [
                              { id: 'mount_tl', xMm: 5.0, yMm: 5.0, x: 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_tr', xMm: pcb.widthMm - 5.0, yMm: 5.0, x: pcb.widthMm - 5.0, y: 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_bl', xMm: 5.0, yMm: pcb.heightMm - 5.0, x: 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                              { id: 'mount_br', xMm: pcb.widthMm - 5.0, yMm: pcb.heightMm - 5.0, x: pcb.widthMm - 5.0, y: pcb.heightMm - 5.0, drillMm: 3.2, outerMm: 6.0, diameterMm: 3.2 },
                            ];
                        const nextHoles = baseHoles.map((h, idx) =>
                          (h.id || `m3_${idx}`) === selectedHoleId
                            ? { ...h, yMm: val, y: val, isCustomMoved: true }
                            : h
                        );
                        onUpdatePcb({ ...pcb, mountingHoles: nextHoles });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-emerald-400 font-mono"
                    />
                  </div>
                  <div className="flex justify-between text-slate-300 pt-1">
                    <span>Drill Diameter:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedHole.drillMm || selectedHole.diameterMm || 3.2} mm (M3)
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Annular Ring:</span>
                    <span className="font-mono text-cyan-400">
                      {selectedHole.outerMm || ((selectedHole.drillMm || 3.2) + 2.8)} mm (ENIG Gold)
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Connection:</span>
                    <span className="font-mono text-emerald-400">Chassis Ground</span>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleResetCornerHoles}
                      className="flex-1 py-1 bg-amber-950/60 hover:bg-amber-900 text-amber-300 border border-amber-800 rounded font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      title="Reset all 4 corner holes to standard 5mm insets"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Reset Corners</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelectedHole}
                      className="flex-1 py-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      title="Delete this mounting hole"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              )}

              {!selectedTrack && !selectedPad && !selectedComp && !selectedText && !selectedHole && (
                <div className="p-4 text-center text-slate-500 space-y-1">
                  <p>Click on any copper track, pad, via, mounting hole, footprint, or silkscreen text on the canvas to inspect and edit its parameters.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Board Outline Shape Studio & Component Staging */}
          {sidebarTab === 'studio' && (
            <div className="flex-1 p-2.5 overflow-y-auto space-y-3 text-[11px]">
              {/* Sub-tab toggle inside right inspector */}
              <div className="grid grid-cols-2 gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setStudioSection('shapes')}
                  className={`py-1.5 rounded font-bold text-[10px] transition-colors cursor-pointer ${
                    studioSection === 'shapes'
                      ? 'bg-cyan-950 border border-cyan-500 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Shapes &amp; Outline
                </button>
                <button
                  type="button"
                  onClick={() => setStudioSection('staging')}
                  className={`py-1.5 rounded font-bold text-[10px] transition-colors cursor-pointer ${
                    studioSection === 'staging'
                      ? 'bg-emerald-950 border border-emerald-500 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Staging ({stagingComponentsList.length})
                </button>
              </div>

              {studioSection === 'shapes' && (
                <div className="space-y-3">
                  {/* Overall Size & Aspect Ratio Lock */}
                  <div className="p-2 bg-slate-950 border border-slate-800 rounded space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Board Bounds (mm)</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardMutation('change PCB board lock settings')) return;
                          const next = !aspectLocked;
                          setAspectLocked(next);
                          if (onUpdatePcb && pcb.boardShape) {
                            onUpdatePcb({
                              ...pcb,
                              boardShape: {
                                ...pcb.boardShape,
                                aspectLocked: next,
                                aspectRatio: Math.round((boardWidth / Math.max(1, boardHeight)) * 100) / 100,
                              },
                            });
                          }
                        }}
                        className={`px-1.5 py-0.5 rounded border text-[9px] flex items-center gap-1 cursor-pointer ${
                          aspectLocked
                            ? 'bg-cyan-950/70 border-cyan-600 text-cyan-300'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                        title="Toggle Aspect Ratio Lock when resizing W or H"
                      >
                        {aspectLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                        <span>{aspectLocked ? 'Locked' : 'Free'}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="flex-1 flex items-center bg-slate-900 border border-slate-800 rounded px-1.5 py-1"
                        onMouseEnter={() => setHighlightedParamKey('widthMm')}
                        onMouseLeave={() => setHighlightedParamKey(null)}
                      >
                        <span className="text-slate-500 mr-1 text-[10px]">W:</span>
                        <input
                          type="number"
                          min={20}
                          max={300}
                          value={boardWidth}
                          onChange={(e) => handleApplyBoardDimensions(Number(e.target.value), boardHeight, 'w')}
                          className="w-full bg-transparent text-emerald-400 text-center focus:outline-hidden font-bold"
                        />
                      </div>
                      <span className="text-slate-600">×</span>
                      <div
                        className="flex-1 flex items-center bg-slate-900 border border-slate-800 rounded px-1.5 py-1"
                        onMouseEnter={() => setHighlightedParamKey('heightMm')}
                        onMouseLeave={() => setHighlightedParamKey(null)}
                      >
                        <span className="text-slate-500 mr-1 text-[10px]">H:</span>
                        <input
                          type="number"
                          min={20}
                          max={300}
                          value={boardHeight}
                          onChange={(e) => handleApplyBoardDimensions(boardWidth, Number(e.target.value), 'h')}
                          className="w-full bg-transparent text-emerald-400 text-center focus:outline-hidden font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Shape Catalog Grid */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Shape Catalog</span>
                      {pcb.boardShape && (
                        <button
                          type="button"
                          onClick={handleResetToDefaultRectangle}
                          className="text-[9px] text-amber-400 hover:text-amber-300 underline cursor-pointer"
                        >
                          Reset Default Rect
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {SHAPE_PRESET_CATALOG.map((item) => {
                        const isActive = (pcb.boardShape?.preset || 'rectangle') === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectShapePreset(item.id)}
                            className={`px-1.5 py-1.5 rounded border text-[10px] font-semibold truncate transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-cyan-950 border-cyan-500 text-cyan-200 shadow-xs'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                            }`}
                            title={item.label}
                          >
                            {item.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Shape Parameters (with live dimension hover highlights) */}
                  {(() => {
                    const activeMeta = SHAPE_PRESET_CATALOG.find((c) => c.id === pcb.boardShape?.preset);
                    if (!activeMeta || activeMeta.paramDefs.length === 0) return null;
                    return (
                      <div className="p-2 bg-slate-950 border border-slate-800 rounded space-y-2">
                        <div className="text-[10px] uppercase font-bold text-cyan-400">
                          {activeMeta.label} Dimensions
                        </div>
                        {activeMeta.id === 'polygon_ngon' && (
                          <div className="flex gap-1 pb-1">
                            {[
                              { label: 'Hex (6)', sides: 6 },
                              { label: 'Oct (8)', sides: 8 },
                            ].map((opt) => (
                              <button
                                key={opt.sides}
                                type="button"
                                onClick={() => handleUpdateShapeParam('sides', opt.sides)}
                                className={`flex-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                                  (pcb.boardShape?.params?.sides ?? 6) === opt.sides
                                    ? 'bg-cyan-950 border-cyan-500 text-cyan-300'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                        {activeMeta.paramDefs.map((def) => {
                          const rawVal = pcb.boardShape?.params?.[def.key] ?? activeMeta.defaultParams[def.key] ?? def.min;
                          return (
                            <div
                              key={def.key}
                              className="space-y-1"
                              onMouseEnter={() => setHighlightedParamKey(def.key)}
                              onMouseLeave={() => setHighlightedParamKey(null)}
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="text-slate-300">{def.label}</span>
                                <span className="text-amber-400 font-bold">
                                  {Number(rawVal).toFixed(def.step < 1 ? 2 : 0)}
                                  {def.unit ? ` ${def.unit}` : ''}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={def.min}
                                max={def.max}
                                step={def.step}
                                value={Number(rawVal)}
                                onFocus={() => setHighlightedParamKey(def.key)}
                                onBlur={() => setHighlightedParamKey(null)}
                                onChange={(e) => handleUpdateShapeParam(def.key, parseFloat(e.target.value))}
                                className="w-full accent-cyan-500 cursor-pointer"
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Custom Drawing & Boolean Cutout Tools */}
                  <div className="p-2 bg-slate-950 border border-slate-800 rounded space-y-2">
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      Draw, Boolean &amp; Node Tools
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => activateStudioTool('polygon')}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'polygon'
                            ? 'bg-cyan-700 border-cyan-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <PenTool className="w-3 h-3" />
                        <span>Polygon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => activateStudioTool('bezier')}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'bezier'
                            ? 'bg-cyan-700 border-cyan-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Spline className="w-3 h-3" />
                        <span>Curve/Arc</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => activateStudioTool('freehand')}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'freehand'
                            ? 'bg-purple-700 border-purple-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Freehand</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!guardMutation('edit PCB outline nodes')) return;
                          if (!pcb.boardShape) {
                            const rect = buildPresetBoardShape('rectangle', boardWidth, boardHeight, {}, aspectLocked);
                            onUpdatePcb?.({ ...pcb, boardShape: rect });
                          }
                          activateStudioTool('edit_nodes');
                        }}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'edit_nodes'
                            ? 'bg-amber-600 border-amber-400 text-slate-950'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Edit Nodes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => activateStudioTool('cutout_sub')}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'cutout_sub'
                            ? 'bg-rose-700 border-rose-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-rose-300 hover:bg-slate-800'
                        }`}
                      >
                        <Scissors className="w-3 h-3" />
                        <span>Cutout (-)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => activateStudioTool('cutout_add')}
                        className={`py-1.5 px-1.5 rounded border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          studioToolMode === 'cutout_add'
                            ? 'bg-emerald-700 border-emerald-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-emerald-300 hover:bg-slate-800'
                        }`}
                      >
                        <PlusSquare className="w-3 h-3" />
                        <span>Add (+)</span>
                      </button>
                    </div>

                    {(studioToolMode === 'cutout_sub' || studioToolMode === 'cutout_add') && (
                      <div className="space-y-1.5 pt-1 border-t border-slate-800 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Drag shape:</span>
                          <div className="flex gap-1">
                            {(['rect', 'circle'] as const).map((kind) => (
                              <button
                                key={kind}
                                type="button"
                                onClick={() => setBooleanCutterKind(kind)}
                                className={`px-2 py-0.5 rounded border uppercase font-bold cursor-pointer ${
                                  booleanCutterKind === kind
                                    ? 'bg-cyan-950 border-cyan-500 text-cyan-300'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                                }`}
                              >
                                {kind}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleCancelStudioTool}
                          className="w-full py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] cursor-pointer"
                        >
                          Done / Cancel (Esc)
                        </button>
                      </div>
                    )}

                    {studioToolMode === 'freehand' && (
                      <div className="pt-1 border-t border-slate-800 flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-purple-300">Hold &amp; drag on canvas</span>
                        <button
                          type="button"
                          onClick={handleCancelStudioTool}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {(studioToolMode === 'polygon' || studioToolMode === 'bezier') && (
                      <div className="pt-1 border-t border-slate-800 space-y-1.5">
                        <div className="text-[10px] text-cyan-300">
                          {studioToolMode === 'bezier'
                            ? `Click or drag anchors (${draftPoints.length} pts).`
                            : `Click vertices on canvas (${draftPoints.length} pts).`}
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={draftPoints.length === 0}
                            onClick={() => setDraftPoints((prev) => prev.slice(0, -1))}
                            className="px-2 py-1 bg-slate-800 disabled:opacity-40 hover:bg-slate-700 text-slate-200 rounded text-[10px] cursor-pointer"
                          >
                            Undo
                          </button>
                          <button
                            type="button"
                            disabled={draftPoints.length < 3}
                            onClick={() => handleCommitDraftOutline()}
                            className="flex-1 py-1 bg-emerald-600 disabled:opacity-40 hover:bg-emerald-500 text-white rounded font-bold text-[10px] cursor-pointer"
                          >
                            Close Outline
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelStudioTool}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {studioToolMode === 'edit_nodes' && pcb.boardShape && (
                      <div className="pt-1 border-t border-slate-800 space-y-2 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-amber-300">
                            Drag nodes, (+) edge, or cutout.
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelStudioTool}
                            className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded shrink-0 cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                        {selectedVertexIdx !== null && pcb.boardShape.outlinePoints[selectedVertexIdx] && (
                          <div className="bg-slate-900 p-1.5 rounded border border-slate-700 space-y-1.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-slate-200 font-bold">Node #{selectedVertexIdx + 1}</span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={handleToggleSelectedVertexCurve}
                                  className="px-1.5 py-0.5 bg-cyan-950 border border-cyan-700 text-cyan-300 rounded cursor-pointer"
                                >
                                  {pcb.boardShape.outlinePoints[selectedVertexIdx].cx !== undefined ? 'Straight' : 'Curve'}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleDeleteSelectedVertex}
                                  className="px-1.5 py-0.5 bg-rose-950 border border-rose-700 text-rose-300 rounded cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <label className="flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                <span className="text-slate-500">X:</span>
                                <input
                                  type="number"
                                  step={0.5}
                                  value={pcb.boardShape.outlinePoints[selectedVertexIdx].x}
                                  onChange={(e) => handleUpdateSelectedVertexCoord('x', parseFloat(e.target.value))}
                                  className="w-full bg-transparent text-emerald-400 font-bold focus:outline-hidden"
                                />
                              </label>
                              <label className="flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                <span className="text-slate-500">Y:</span>
                                <input
                                  type="number"
                                  step={0.5}
                                  value={pcb.boardShape.outlinePoints[selectedVertexIdx].y}
                                  onChange={(e) => handleUpdateSelectedVertexCoord('y', parseFloat(e.target.value))}
                                  className="w-full bg-transparent text-cyan-400 font-bold focus:outline-hidden"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                        {selectedSegmentIdx !== null && pcb.boardShape.outlinePoints.length >= 2 && (() => {
                          const pts = pcb.boardShape.outlinePoints;
                          const a = pts[selectedSegmentIdx % pts.length];
                          const b = pts[(selectedSegmentIdx + 1) % pts.length];
                          const segLen = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 10) / 10;
                          const segDeg = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
                          return (
                            <div className="space-y-1.5 bg-slate-900 p-1.5 rounded border border-amber-600/50">
                              <div className="flex items-center justify-between">
                                <span className="text-amber-400 font-bold">Segment #{selectedSegmentIdx + 1}</span>
                                <button
                                  type="button"
                                  onClick={() => handleInsertVertexOnSegment(selectedSegmentIdx)}
                                  className="px-1.5 py-0.5 bg-cyan-950 border border-cyan-700 text-cyan-300 rounded cursor-pointer"
                                >
                                  + Insert Node
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                <label className="flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                  <span className="text-slate-500">L:</span>
                                  <input
                                    type="number"
                                    step={0.5}
                                    min={0.5}
                                    value={segLen}
                                    onChange={(e) => handleUpdateSegmentGeometry(selectedSegmentIdx, parseFloat(e.target.value), undefined)}
                                    className="w-full bg-transparent text-emerald-400 font-bold focus:outline-hidden"
                                  />
                                </label>
                                <label className="flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                  <span className="text-slate-500">∠:</span>
                                  <input
                                    type="number"
                                    step={1}
                                    value={segDeg}
                                    onChange={(e) => handleUpdateSegmentGeometry(selectedSegmentIdx, undefined, parseFloat(e.target.value))}
                                    className="w-full bg-transparent text-cyan-400 font-bold focus:outline-hidden"
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {/* Cutouts List & Safe Delete */}
                    {pcb.boardShape?.holes && pcb.boardShape.holes.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800 space-y-1 text-[10px]">
                        <div className="flex items-center justify-between text-slate-400 font-bold">
                          <span>Cutouts / Holes ({pcb.boardShape.holes.length})</span>
                          {selectedHoleOutlineIdx !== null && (
                            <button
                              type="button"
                              onClick={handleDeleteSelectedHoleOutline}
                              className="px-1.5 py-0.5 bg-rose-950 border border-rose-700 text-rose-300 rounded cursor-pointer"
                            >
                              Delete Cutout
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {pcb.boardShape.holes.map((_, hIdx) => (
                            <button
                              key={`hole_chip_${hIdx}`}
                              type="button"
                              onClick={() => {
                                setSelectedHoleOutlineIdx((prev) => (prev === hIdx ? null : hIdx));
                                if (studioToolMode !== 'edit_nodes') setStudioToolMode('edit_nodes');
                              }}
                              className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                                selectedHoleOutlineIdx === hIdx
                                  ? 'bg-rose-950 border-rose-500 text-rose-200 font-bold'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Hole #{hIdx + 1}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {studioSection === 'staging' && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={stagingSearch}
                      onChange={(e) => setStagingSearch(e.target.value)}
                      placeholder="Search designator (U1, R5, D3)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded pl-7 pr-6 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-hidden"
                    />
                    {stagingSearch && (
                      <button
                        type="button"
                        onClick={() => setStagingSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAutoPlaceInsideShape(false)}
                      className="py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded text-[10px] flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                      title="Pack all physical components strictly inside the active PCB outline"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Auto-Place All</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAutoPlaceInsideShape(true)}
                      className="py-1.5 px-2 bg-slate-950 hover:bg-slate-800 border border-amber-700/70 text-amber-300 font-bold rounded text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      title="Only move components currently outside the active shape/cutouts"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Fit Outside Only</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-0.5">
                    {stagingComponentsList.length === 0 ? (
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded text-center text-slate-500 text-[10px]">
                        No matching components found.
                      </div>
                    ) : (
                      stagingComponentsList.map((item) => {
                        const isSel = stagingSelectedCompId === item.componentId;
                        const isPlacingThis = isSel && studioToolMode === 'place_component';
                        return (
                          <div
                            key={item.componentId}
                            onClick={() => {
                              setStagingSelectedCompId(item.componentId);
                              if (item.isPlaced) setSelectedCompId(item.componentId);
                            }}
                            className={`p-2 rounded border transition-colors cursor-pointer space-y-1.5 ${
                              isSel
                                ? 'bg-cyan-950/40 border-cyan-500/80'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-slate-100 truncate">
                                {item.designator}{' '}
                                <span className="text-cyan-400 font-normal">{item.value}</span>
                              </span>
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                                  !item.isPlaced
                                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                                    : item.isInside
                                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                    : 'bg-amber-950 text-amber-300 border border-amber-700'
                                }`}
                              >
                                {!item.isPlaced ? 'Staged' : item.isInside ? 'Inside' : 'Outside'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span className="truncate">{item.label}</span>
                              {item.x !== undefined && item.y !== undefined && (
                                <span className="font-mono shrink-0">
                                  ({item.x.toFixed(0)}, {item.y.toFixed(0)})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setStagingSelectedCompId(item.componentId);
                                setStudioToolMode(isPlacingThis ? 'none' : 'place_component');
                              }}
                              className={`w-full py-1 rounded font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                                isPlacingThis
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300'
                              }`}
                            >
                              <MapPin className="w-3 h-3" />
                              <span>{isPlacingThis ? 'Click Canvas to Place (Esc Cancel)' : 'Place on Board'}</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Page-Scoped PCB Layout Right-Click Context Menu */}
      {pcbContextMenu && (() => {
        const left = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerWidth - 205, pcbContextMenu.x)) : pcbContextMenu.x;
        const top = typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerHeight - 250, pcbContextMenu.y)) : pcbContextMenu.y;
        return (
          <div
            data-testid="pcb-context-menu"
            className="fixed z-50 w-48 bg-[#0B1528] border border-slate-700 rounded-lg shadow-2xl p-1.5 font-mono text-xs text-slate-200 flex flex-col gap-0.5"
            style={{ left: `${left}px`, top: `${top}px` }}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="px-2 py-1 text-[10px] text-cyan-400 font-bold uppercase tracking-wider border-b border-slate-800">
              {pcbContextMenu.type === 'comp'
                ? 'PCB Footprint Actions'
                : pcbContextMenu.type === 'track'
                ? 'PCB Track Actions'
                : 'PCB Layout Tools'}
            </div>

            {pcbContextMenu.type === 'comp' && selectedCompId && (
              <button
                type="button"
                onClick={() => {
                  handleRotateSelectedComponent();
                  setPcbContextMenu(null);
                }}
                className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
              >
                Rotate Footprint 90° (R)
              </button>
            )}

            {pcbContextMenu.type === 'track' && selectedTrackId && onUpdatePcb && (
              <button
                type="button"
                onClick={() => {
                  if (!guardMutation('delete copper traces')) return;
                  onUpdatePcb({ ...pcb, tracks: pcb.tracks.filter((t) => t.id !== selectedTrackId) });
                  setSelectedTrackId(null);
                  setPcbContextMenu(null);
                  toast.success('Copper track deleted');
                }}
                className="w-full text-left px-2 py-1.5 rounded hover:bg-red-950/60 text-red-400 cursor-pointer"
              >
                Delete Copper Track [Del]
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setToolMode('select');
                setRoutingStartPad(null);
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-cyan-300 flex items-center justify-between cursor-pointer"
            >
              <span>Select &amp; Move</span>
              <span className="text-[10px] text-slate-500">V</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToolMode('route');
                setRoutingStartPad(null);
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-cyan-300 flex items-center justify-between cursor-pointer"
            >
              <span>Route Copper Track</span>
              <span className="text-[10px] text-slate-500">X</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setToolMode('via');
                setRoutingStartPad(null);
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
            >
              Place Through-Hole Via
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveLayer((prev) => (prev === 'top_copper' ? 'bottom_copper' : 'top_copper'));
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-cyan-300 cursor-pointer"
            >
              Switch Layer ({activeLayer === 'top_copper' ? 'Bottom Cu' : 'Top Cu'})
            </button>
            <button
              type="button"
              onClick={() => {
                handleAutoRoute();
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 text-emerald-400 cursor-pointer"
            >
              Auto-Route PCB Traces
            </button>
            <button
              type="button"
              onClick={() => {
                const violations = DrcEngine.runChecks(pcb, { wires });
                setDrcViolations(violations);
                setSidebarTab('drc');
                setPcbContextMenu(null);
                toast.info(`DRC Check complete: ${violations.length} finding(s)`);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 text-amber-300 cursor-pointer"
            >
              Run DRC Check
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomLevel(1.0);
                setPanOffset({ x: 0, y: 0 });
                setPcbContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-800 hover:text-slate-100 border-t border-slate-800 mt-0.5 cursor-pointer"
            >
              Reset PCB Zoom (100%)
            </button>
          </div>
        );
      })()}
    </div>
  );
}
