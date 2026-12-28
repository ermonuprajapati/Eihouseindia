'use client';

import React, { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { CircuitComponent, CircuitWire, Component3D, Wire3D, EngineeringProject } from '@/modules/engineering-lab/types';
import { UniversalExportMenu } from '../Shared/UniversalExportMenu';
import { UniversalExportFormat, runUniversalExport } from '@/modules/engineering-lab/export-engine/universal-exporter';
import { Studio3DCanvas } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  HOLE_BY_ID,
  flipComponent3D,
  getBreadboardPinAssignment,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import {
  autoSyncCircuitToBreadboard,
  resolve3DWireToSchematicConnections,
  getComponentPinHole,
  getHoleTieGroup,
  mapCircuitCompTo3DTypeCanonical,
} from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import { createComponentInstance, COMPONENT_CATALOG } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { getTaxonomyEntryById } from '@/modules/engineering-lab/circuit-engine/taxonomy';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { Box, FilePlus, RefreshCw, Save, RotateCcw, RotateCw, Sliders, FlipHorizontal, Usb, Trash2 } from 'lucide-react';

export const VIRTUAL_3D_STORAGE_KEY = 'ei_house_virtual3d_project';

export interface Reconcile3DSnapshotResult {
  compsToAdd: CircuitComponent[];
  compsToUpdate: CircuitComponent[];
  compIdsToDelete: string[];
  wiresToAdd: CircuitWire[];
  wireIdsToDelete: string[];
}

/**
 * Computes exact schematic diffs needed to keep EngineeringLabApp synchronized with a 3D Undo/Redo snapshot.
 */
export function compute3DSnapshotDiff(
  targetComps: Component3D[],
  targetWires: Wire3D[],
  currentSchComps: CircuitComponent[],
  currentSchWires: CircuitWire[],
  allKnownSchWires: CircuitWire[] = currentSchWires,
  wireSourceMap?: Record<string, string[]>
): Reconcile3DSnapshotResult {
  const targetCompIds = new Set(targetComps.map((c) => c.id));
  const currentCompMap = new Map(currentSchComps.map((c) => [c.id, c]));

  const compIdsToDelete = currentSchComps
    .filter((c) => c.type !== 'GROUND' && c.type !== 'EARTH_PE' && c.type !== 'VCC' && !targetCompIds.has(c.id))
    .map((c) => c.id);

  const compsToAdd: CircuitComponent[] = [];
  const compsToUpdate: CircuitComponent[] = [];
  const nextSchComps: CircuitComponent[] = [...currentSchComps.filter((c) => !compIdsToDelete.includes(c.id))];

  for (const c3d of targetComps) {
    const existing = currentCompMap.get(c3d.id);
    if (existing) {
      const changed =
        existing.x3d !== c3d.x3d ||
        existing.y3d !== c3d.y3d ||
        existing.z3d !== c3d.z3d ||
        (existing.rot3d ?? 0) !== (c3d.rotY ?? 0) ||
        JSON.stringify(existing.parameters || {}) !== JSON.stringify(c3d.parameters || {});
      if (changed) {
        compsToUpdate.push({
          ...existing,
          x3d: c3d.x3d,
          y3d: c3d.y3d,
          z3d: c3d.z3d,
          rot3d: c3d.rotY,
          parameters: {
            ...existing.parameters,
            ...c3d.parameters,
            rotX: c3d.rotX ?? existing.parameters?.rotX ?? 0,
            rotY: c3d.rotY ?? existing.parameters?.rotY ?? 0,
            rotZ: c3d.rotZ ?? existing.parameters?.rotZ ?? 0,
          },
        });
      }
    } else {
      const tmpl =
        (c3d.templateId ? (getTaxonomyEntryById(c3d.templateId) || COMPONENT_CATALOG.find((t) => t.templateId === c3d.templateId)) : undefined) ||
        COMPONENT_CATALOG.find((t) => t.type === String((c3d.parameters as Record<string, unknown> | undefined)?.originalType || c3d.type)) ||
        COMPONENT_CATALOG.find((t) => t.type === c3d.type) ||
        COMPONENT_CATALOG[0];
      const slot = findFreeSchematicSlot(nextSchComps, c3d.pins ? { pins: c3d.pins } : undefined);
      const created = createComponentInstance(c3d.templateId || tmpl, slot.x, slot.y, nextSchComps);
      created.id = c3d.id;
      created.label = c3d.label;
      if (c3d.templateId) created.templateId = c3d.templateId;
      if (c3d.footprint) created.footprint = c3d.footprint;
      if (c3d.value) created.value = c3d.value;
      created.x3d = c3d.x3d;
      created.y3d = c3d.y3d;
      created.z3d = c3d.z3d;
      created.rot3d = c3d.rotY;
      if (c3d.parameters) created.parameters = { ...created.parameters, ...c3d.parameters };
      compsToAdd.push(created);
      nextSchComps.push(created);
    }
  }

  // Reconcile 3D user wires and restored schematic wires (handles wire3d_*, wire_bat_*, wire_bb_*, wire_leaf_leaf_*, and all mapped schematic wires)
  const activeWireIds3d = new Set(targetWires.map((w) => w.id));
  const targetBackedSchIds = new Set<string>();
  for (const w3d of targetWires) {
    const mappedIds = wireSourceMap?.[w3d.id];
    if (mappedIds) {
      mappedIds.forEach((id) => targetBackedSchIds.add(id));
    }
  }
  const knownAllIds = new Set<string>();
  if (wireSourceMap) {
    Object.values(wireSourceMap).forEach((arr) => arr.forEach((id) => knownAllIds.add(id)));
  }

  const wireIdsToDelete: string[] = [];
  for (const sw of currentSchWires) {
    if (compIdsToDelete.includes(sw.fromCompId) || compIdsToDelete.includes(sw.toCompId)) {
      wireIdsToDelete.push(sw.id);
      continue;
    }
    const schPrefixMatch = sw.id.match(/^(wire3d_[^_]+(?:_[^_]+)*)_sch_\d+$/);
    if (schPrefixMatch && !activeWireIds3d.has(schPrefixMatch[1])) {
      wireIdsToDelete.push(sw.id);
      continue;
    }
    if (knownAllIds.has(sw.id) && !targetBackedSchIds.has(sw.id)) {
      wireIdsToDelete.push(sw.id);
    }
  }

  const remainingWires = currentSchWires.filter((sw) => !wireIdsToDelete.includes(sw.id));
  const wiresToAdd: CircuitWire[] = [];
  const knownSchWireById = new Map<string, CircuitWire>();
  for (const kw of [...currentSchWires, ...allKnownSchWires]) {
    if (!knownSchWireById.has(kw.id)) knownSchWireById.set(kw.id, kw);
  }

  const hasWireEquivalent = (list: CircuitWire[], cand: CircuitWire) =>
    list.some(
      (sw) =>
        sw.id === cand.id ||
        (sw.fromCompId === cand.fromCompId &&
          sw.fromPinId.toLowerCase() === cand.fromPinId.toLowerCase() &&
          sw.toCompId === cand.toCompId &&
          sw.toPinId.toLowerCase() === cand.toPinId.toLowerCase()) ||
        (sw.fromCompId === cand.toCompId &&
          sw.fromPinId.toLowerCase() === cand.toPinId.toLowerCase() &&
          sw.toCompId === cand.fromCompId &&
          sw.toPinId.toLowerCase() === cand.fromPinId.toLowerCase())
    );

  for (const w3d of targetWires) {
    // 1. Restore mapped schematic wire(s) backed by this 3D wire (critical for NE555/LED/MCU wires on Console Undo)
    const mappedIds = wireSourceMap?.[w3d.id];
    if (mappedIds && mappedIds.length > 0) {
      let restoredMapped = false;
      for (const sid of mappedIds) {
        const origWire = knownSchWireById.get(sid);
        if (origWire && !hasWireEquivalent([...remainingWires, ...wiresToAdd], origWire)) {
          wiresToAdd.push(origWire);
          restoredMapped = true;
        }
      }
      if (restoredMapped) continue;
    }

    if (w3d.id.startsWith('wire_bat_pos_') || w3d.id.startsWith('wire_bat_neg_')) {
      const isPos = w3d.id.startsWith('wire_bat_pos_');
      const batId = w3d.id.slice(isPos ? 'wire_bat_pos_'.length : 'wire_bat_neg_'.length);
      const matchFn = (pid: string) =>
        isPos ? ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').toLowerCase()) : ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').toLowerCase());
      const alreadyExists = [...remainingWires, ...wiresToAdd].some(
        (sw) => (sw.fromCompId === batId && matchFn(sw.fromPinId)) || (sw.toCompId === batId && matchFn(sw.toPinId))
      );
      if (!alreadyExists) {
        const knownBatWire = allKnownSchWires.find(
          (sw) => (sw.fromCompId === batId && matchFn(sw.fromPinId)) || (sw.toCompId === batId && matchFn(sw.toPinId))
        );
        if (knownBatWire) {
          wiresToAdd.push(knownBatWire);
        }
      }
      continue;
    }

    const fromIsComp = w3d.fromPin.compId !== 'breadboard' && !w3d.fromPin.compId.startsWith('breadboard');
    const toIsComp = w3d.toPin.compId !== 'breadboard' && !w3d.toPin.compId.startsWith('breadboard');
    if (fromIsComp && toIsComp && !w3d.id.startsWith('wire3d_')) {
      const matchedKnown = allKnownSchWires.find(
        (sw) =>
          (sw.fromCompId === w3d.fromPin.compId &&
            sw.fromPinId.toLowerCase() === w3d.fromPin.pinId.toLowerCase() &&
            sw.toCompId === w3d.toPin.compId &&
            sw.toPinId.toLowerCase() === w3d.toPin.pinId.toLowerCase()) ||
          (sw.fromCompId === w3d.toPin.compId &&
            sw.fromPinId.toLowerCase() === w3d.toPin.pinId.toLowerCase() &&
            sw.toCompId === w3d.fromPin.compId &&
            sw.toPinId.toLowerCase() === w3d.fromPin.pinId.toLowerCase())
      );
      if (matchedKnown && !hasWireEquivalent([...remainingWires, ...wiresToAdd], matchedKnown)) {
        wiresToAdd.push(matchedKnown);
        continue;
      }
    }

    if (!w3d.id.startsWith('wire3d_') && !w3d.id.startsWith('wire_')) continue;
    const resolved = resolve3DWireToSchematicConnections(w3d, targetWires, targetComps, nextSchComps, [...remainingWires, ...wiresToAdd]);
    for (let idx = 0; idx < resolved.length; idx++) {
      const rw = resolved[idx];
      const resolvedId = w3d.id.startsWith('wire3d_') ? `${w3d.id}_sch_${idx}` : `${w3d.id}_restored_${idx}`;
      const fromIsBbAnchor = w3d.fromPin.compId === 'breadboard' || w3d.fromPin.compId.startsWith('breadboard');
      const toIsBbAnchor = w3d.toPin.compId === 'breadboard' || w3d.toPin.compId.startsWith('breadboard');
      const candWire: CircuitWire = {
        id: resolvedId,
        fromCompId: rw.fromCompId,
        fromPinId: rw.fromPinId,
        toCompId: rw.toCompId,
        toPinId: rw.toPinId,
        color: rw.color,
        tappedWireId: rw.tappedWireId,
        junctionPoint: rw.junctionPoint,
        fromHole3d: fromIsBbAnchor ? w3d.fromPin.pinId : undefined,
        toHole3d: toIsBbAnchor ? w3d.toPin.pinId : undefined,
        wire3dId: w3d.id,
      };
      if (!hasWireEquivalent([...remainingWires, ...wiresToAdd], candWire)) {
        wiresToAdd.push(candWire);
      }
    }
  }

  return { compsToAdd, compsToUpdate, compIdsToDelete, wiresToAdd, wireIdsToDelete };
}

interface Virtual3dStudioProps {
  components: CircuitComponent[];
  wires: CircuitWire[];
  selectedCompId: string | null;
  selectedWireId?: string | null;
  onSelectComponent?: (id: string | null) => void;
  onSelectWire?: (id: string | null) => void;
  onAddComponent: (comp: CircuitComponent) => void;
  onUpdateComponent?: (updated: CircuitComponent) => void;
  onUpdateComponentPosition?: (id: string, x: number, y: number) => void;
  onUpdateComponent3DPosition?: (id: string, x3d: number, y3d: number, z3d: number) => void;
  onDeleteComponent?: (id: string) => void;
  onAddWire: (wire: Omit<CircuitWire, 'id'> & { id?: string }) => void;
  onDeleteWire?: (wireId: string) => void;
  onDisconnectWire?: (wireId: string) => void;
  onSyncProjectSnapshot?: (nextComps: CircuitComponent[], nextWires: CircuitWire[], skipHistory?: boolean) => void;
  onRecordHistory?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  isSimulating: boolean;
  simulationStates: Record<
    string,
    {
      voltage: number;
      current: number;
      on?: boolean;
      brightness?: number;
      status?: 'NORMAL' | 'WARNING' | 'BURNED';
      faultState?: 'NORMAL' | 'WARNING' | 'BURNED';
      burned?: boolean;
      isBurnedOut?: boolean;
      thermalStress?: number;
      fault?: string;
      onRed?: boolean;
      onGreen?: boolean;
      onBlue?: boolean;
      servoAngle?: number;
      servoPulseUs?: number;
      toneHz?: number;
      lcdLines?: [string, string];
      lcdBacklight?: boolean;
      oledFrame?: number[];
      oledInverted?: boolean;
      oledRevision?: number;
      motorAngleDeg?: number;
      motorDirection?: 1 | -1 | 0;
    }
  >;
  wireCurrents?: Record<string, number>;
  gpioStates?: Record<number | string, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1; analogVal: number }>;
  txActive?: boolean;
  rxActive?: boolean;
  isInspectorOpen?: boolean;
  onToggleInspector?: () => void;
  onSaveWorkspace?: () => void;
  project?: EngineeringProject;
  onExportProject?: (format: UniversalExportFormat) => void;
  onTriggerImport?: () => void;
  isAuthenticated?: boolean;
  onRequireAuth?: (actionLabel?: string) => void;
}

/**
 * Consolidated canonical 3D type mapping helper reused across 3D generation and 2-way sync
 */
export function mapCircuitCompTo3DType(comp: CircuitComponent): string {
  return mapCircuitCompTo3DTypeCanonical(comp);
}

export const uncommittedWires3dCache = new Map<string, Wire3D>();
export function clearUncommittedWires3dCache() {
  uncommittedWires3dCache.clear();
}

export function findFreeSchematicSlot(
  existingComps: CircuitComponent[],
  candidateHint?: { pins?: Array<{ x: number; y: number }>; width?: number; height?: number }
): { x: number; y: number } {
  const snap20 = (v: number) => Math.round(v / 20) * 20;
  if (!existingComps || existingComps.length === 0) {
    return { x: 260, y: 200 };
  }

  const getCompExtent = (c: { pins?: Array<{ x: number; y: number }>; width?: number; height?: number; type?: string }) => {
    const typeU = (c.type || '').toUpperCase();
    let minX = -(c.width ? c.width / 2 : 45);
    let maxX = c.width ? c.width / 2 : 45;
    let minY = -(c.height ? c.height / 2 : 35);
    let maxY = c.height ? c.height / 2 : 35;
    if (c.pins && c.pins.length > 0) {
      for (const p of c.pins) {
        if (p.x - 16 < minX) minX = p.x - 16;
        if (p.x + 16 > maxX) maxX = p.x + 16;
        if (p.y - 16 < minY) minY = p.y - 16;
        if (p.y + 16 > maxY) maxY = p.y + 16;
      }
    }
    if (typeU.includes('ARDUINO') || typeU.includes('ESP32') || typeU.includes('PICO') || typeU.includes('MEGA')) {
      minX = Math.min(minX, -90);
      maxX = Math.max(maxX, 90);
      minY = Math.min(minY, -90);
      maxY = Math.max(maxY, 90);
    } else if (typeU.includes('LORA') || (c.pins?.length || 0) >= 8) {
      minX = Math.min(minX, -60);
      maxX = Math.max(maxX, 60);
      minY = Math.min(minY, -50);
      maxY = Math.max(maxY, 50);
    }
    return { minX: minX - 24, maxX: maxX + 24, minY: minY - 24, maxY: maxY + 24 };
  };

  const candExt = getCompExtent(candidateHint || {});
  const existingBoxes = existingComps.map((c) => {
    const ext = getCompExtent(c);
    return {
      minX: c.x + ext.minX,
      maxX: c.x + ext.maxX,
      minY: c.y + ext.minY,
      maxY: c.y + ext.maxY,
    };
  });

  const overlapsAny = (cx: number, cy: number) => {
    const cMinX = cx + candExt.minX;
    const cMaxX = cx + candExt.maxX;
    const cMinY = cy + candExt.minY;
    const cMaxY = cy + candExt.maxY;
    return existingBoxes.some((b) => !(cMaxX <= b.minX || cMinX >= b.maxX || cMaxY <= b.minY || cMinY >= b.maxY));
  };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of existingComps) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }
  if (!isFinite(minX)) {
    minX = 260;
    maxX = 260;
    minY = 200;
    maxY = 200;
  }

  // Prefer placing neatly to the right/below within a standard schematic sheet before extending horizontally
  const anchorRightX = Math.min(1120, snap20(maxX + Math.max(140, candExt.maxX - candExt.minX)));
  const startY = Math.max(120, Math.min(540, snap20(minY + 40)));
  for (let colIdx = 0; colIdx < 8; colIdx++) {
    const cx = anchorRightX + (colIdx < 4 ? colIdx * 160 : -(colIdx - 3) * 160);
    if (cx < 120) continue;
    for (let rowIdx = 0; rowIdx < 7; rowIdx++) {
      const cy = Math.max(120, startY + rowIdx * 120);
      if (cy > 820) continue;
      if (!overlapsAny(cx, cy)) {
        return { x: cx, y: cy };
      }
    }
  }

  const overflowX = snap20(maxX + Math.max(160, candExt.maxX - candExt.minX));
  for (let rowIdx = 0; rowIdx < 10; rowIdx++) {
    const cy = Math.max(120, snap20(minY) + rowIdx * 120);
    if (!overlapsAny(overflowX, cy)) {
      return { x: overflowX, y: cy };
    }
  }
  return { x: overflowX, y: Math.max(120, startY) };
}

const NOOP = () => {};

export function Virtual3dStudio({
  components,
  wires,
  selectedCompId,
  selectedWireId = null,
  onSelectComponent = NOOP,
  onSelectWire = NOOP,
  onAddComponent,
  onUpdateComponent,
  onUpdateComponent3DPosition,
  onDeleteComponent = NOOP,
  onAddWire,
  onDeleteWire,
  onSyncProjectSnapshot,
  onRecordHistory,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  isSimulating,
  simulationStates,
  wireCurrents,
  gpioStates,
  txActive = false,
  rxActive = false,
  isInspectorOpen,
  onToggleInspector,
  onSaveWorkspace,
  project,
  onExportProject,
  onTriggerImport,
  isAuthenticated = true,
  onRequireAuth,
}: Virtual3dStudioProps) {
  const [stagedRevision, setStagedRevision] = useState(0);
  const [breadboardCount, setBreadboardCount] = useState<number>(() => {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && localStorage) {
      try {
        const savedCount = localStorage.getItem('ei_house_virtual3d_breadboard_count');
        if (savedCount !== null) {
          const parsed = parseInt(savedCount, 10);
          if (!isNaN(parsed) && parsed >= 0 && parsed <= 3) return parsed;
        }
        const saved = localStorage.getItem('ei_house_virtual3d_has_breadboard');
        if (saved !== null) return saved === 'true' ? 1 : 0;
      } catch {}
    }
    return 1;
  });

  const hasBreadboard = breadboardCount > 0;

  // Purge legacy stale 3D localStorage key on mount so old tmpl_555_astable snapshots never linger
  useEffect(() => {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return;
    try {
      if (localStorage.getItem(VIRTUAL_3D_STORAGE_KEY) !== null) {
        localStorage.removeItem(VIRTUAL_3D_STORAGE_KEY);
      }
    } catch {}
  }, []);

  const handleToggleBreadboard = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('modify the 3D breadboard workspace');
      return;
    }
    setBreadboardCount((prev) => {
      const next = prev >= 3 ? 0 : prev + 1;
      try {
        localStorage.setItem('ei_house_virtual3d_breadboard_count', String(next));
        localStorage.setItem('ei_house_virtual3d_has_breadboard', String(next > 0));
      } catch {}
      if (next === 0) toast.info('Removed Solderless Breadboards from workbench.');
      else if (next === 1) toast.success('Active: 1 Solderless Breadboard (830 tie-points).');
      else toast.success(`Expanded to ${next} Interlocking Solderless Breadboards with rail jumper bridges.`);
      return next;
    });
  }, [isAuthenticated, onRequireAuth]);


  // Helper: Resolve exact breadboard hole for a component's lead pin (delegating strictly to breadboard-topology.ts)
  const getBreadboardHoleForComponentPin = useCallback((comp: Component3D | null | undefined, pinId: string): string | null => {
    return getBreadboardPinAssignment(comp, pinId, breadboardCount)?.holeId || null;
  }, [breadboardCount]);

  // Single Source of Truth: deterministically project canonical project.components + project.wires into 3D
  const syncResult = useMemo(() => {
    const res = autoSyncCircuitToBreadboard(components, wires, { breadboardCount });
    const compSet = new Set(res.components3d.map((c) => c.id));
    const mergedWires: Wire3D[] = [...res.wires3d];

    for (const [wId, cw] of Array.from(uncommittedWires3dCache.entries())) {
      const fBb = cw.fromPin.compId === 'breadboard' || cw.fromPin.compId.startsWith('breadboard');
      const tBb = cw.toPin.compId === 'breadboard' || cw.toPin.compId.startsWith('breadboard');
      const normHole = (pid: string) => pid.replace('rail_bot_', 'rail_bottom_').replace(/^bb[23]_/, 'bb_');
      const fValid = fBb ? Boolean(HOLE_BY_ID.get(normHole(cw.fromPin.pinId))) : compSet.has(cw.fromPin.compId);
      const tValid = tBb ? Boolean(HOLE_BY_ID.get(normHole(cw.toPin.pinId))) : compSet.has(cw.toPin.compId);
      if (!fValid || !tValid) {
        uncommittedWires3dCache.delete(wId);
        continue;
      }
      if (!mergedWires.some((w) => w.id === cw.id)) {
        mergedWires.push(cw);
      }
    }

    return {
      components3d: res.components3d,
      wires3d: mergedWires,
      pinTablesByCompId: res.pinTablesByCompId,
      wireSourceMap: res.wireSourceMap,
    };
  }, [components, wires, breadboardCount, stagedRevision]);

  const activeComponents3d: Component3D[] = syncResult.components3d;
  const activeWires3d: Wire3D[] = syncResult.wires3d;

  const handleUndoAction = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('undo 3D circuit edits');
      return;
    }
    if (onUndo) {
      onUndo();
      onSelectComponent(null);
      onSelectWire(null);
    }
  }, [isAuthenticated, onRequireAuth, onUndo, onSelectComponent, onSelectWire]);

  const handleRedoAction = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('redo 3D circuit edits');
      return;
    }
    if (onRedo) {
      onRedo();
      onSelectComponent(null);
      onSelectWire(null);
    }
  }, [isAuthenticated, onRequireAuth, onRedo, onSelectComponent, onSelectWire]);

  // Global Keyboard Shortcuts for unified Undo / Redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        if (onUndo) {
          e.preventDefault();
          handleUndoAction();
        }
      } else if (
        ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z'))
      ) {
        if (onRedo) {
          e.preventDefault();
          handleRedoAction();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndoAction, handleRedoAction, onUndo, onRedo]);

  // Top Bar Action: New Blank 3D Workbench
  const handleNewBlank3D = () => {
    if (!isAuthenticated) {
      onRequireAuth?.('reset the 3D workbench');
      return;
    }
    clearUncommittedWires3dCache();
    setStagedRevision((r) => r + 1);
    if (onSyncProjectSnapshot) {
      onSyncProjectSnapshot([], []);
    } else {
      wires.forEach((w) => onDeleteWire?.(w.id));
      components.forEach((c) => onDeleteComponent(c.id));
    }
    onSelectComponent(null);
    onSelectWire(null);
    toast.success('Initialized clean 3D Virtual Studio with empty 830-point breadboard.');
  };

  // Deterministic Force Re-Sync to Breadboard: clears stale saved x3d/y3d/z3d/rotY & re-seats every part cleanly
  const runDeterministicBreadboardSync = useCallback(
    (seedStarterIfEmpty: boolean, toastLabel: string) => {
      if (!isAuthenticated) {
        onRequireAuth?.('import schematic into 3D studio');
        return;
      }
      clearUncommittedWires3dCache();
      setStagedRevision((r) => r + 1);

      const hasPhysicalComps = components.some(
        (c) => c.type !== 'GROUND' && c.type !== 'VCC' && !c.id.toLowerCase().startsWith('gnd')
      );

      let srcComps = components;
      let srcWires = wires;

      if (seedStarterIfEmpty && !hasPhysicalComps) {
        TEMPLATE_555_ASTABLE.components.forEach((c) => onAddComponent(c));
        TEMPLATE_555_ASTABLE.wires.forEach((w) => onAddWire(w));
        srcComps = TEMPLATE_555_ASTABLE.components;
        srcWires = TEMPLATE_555_ASTABLE.wires;
      }

      const strippedComps: CircuitComponent[] = srcComps.map((c) => {
        if (!c.parameters) {
          return { ...c, x3d: undefined, y3d: undefined, z3d: undefined, rot3d: undefined };
        }
        const { rotY: _ry, rotX: _rx, rotZ: _rz, ...restParams } = c.parameters;
        return {
          ...c,
          x3d: undefined,
          y3d: undefined,
          z3d: undefined,
          rot3d: undefined,
          parameters: restParams,
        };
      });

      const autoRes = autoSyncCircuitToBreadboard(strippedComps, srcWires, {
        breadboardCount,
        forceAutoLayout: true,
      });

      const syncedSchComps = srcComps.map((orig) => {
        const c3d = autoRes.components3d.find((item) => item.id === orig.id);
        if (!c3d) return orig;
        return {
          ...orig,
          x3d: c3d.x3d,
          y3d: c3d.y3d,
          z3d: c3d.z3d,
          rot3d: c3d.rotY,
          parameters: {
            ...(orig.parameters || {}),
            rotY: c3d.rotY ?? 0,
          },
        };
      });

      if (onSyncProjectSnapshot) {
        onSyncProjectSnapshot(syncedSchComps, srcWires);
      } else if (onUpdateComponent) {
        syncedSchComps.forEach((updated) => onUpdateComponent(updated));
      }

      onSelectComponent(null);
      onSelectWire(null);
      toast.success(`${toastLabel}: ${autoRes.components3d.length} components seated and ${autoRes.wires3d.length} wires routed.`);
    },
    [
      isAuthenticated,
      onRequireAuth,
      components,
      wires,
      breadboardCount,
      onAddComponent,
      onAddWire,
      onSelectComponent,
      onSelectWire,
      onUpdateComponent,
      onSyncProjectSnapshot,
    ]
  );

  // Top Bar Action: Import from 2D Schematic
  const handleImportFromSchematic = useCallback(() => {
    runDeterministicBreadboardSync(true, 'Imported from Schematic');
  }, [runDeterministicBreadboardSync]);

  // Top Bar Action: Force Re-Sync to Breadboard
  const handleForceResyncToBreadboard = useCallback(() => {
    runDeterministicBreadboardSync(false, 'Force Re-Synced to Breadboard');
  }, [runDeterministicBreadboardSync]);

  // Top Bar Action: Save 3D Project / Export JSON
  const handleSave3DProject = () => {
    if (!isAuthenticated) {
      onRequireAuth?.('save your 3D project');
      return;
    }
    if (onSaveWorkspace) {
      onSaveWorkspace();
      return;
    }

    const projectPayload = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      components3d: activeComponents3d,
      wires3d: activeWires3d,
    };
    const blob = new Blob([JSON.stringify(projectPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ei-house-3d-circuit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('3D Circuit exported as JSON.');
  };

  // Toggle MCU USB Power Plug without resetting coordinates or component position
  const handleToggleMcuUsb = useCallback((compId: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('toggle MCU USB power');
      return;
    }
    const targetComp = activeComponents3d.find((c) => c.id === compId) || components.find((c) => c.id === compId);
    const isCurrentlyPlugged = targetComp?.parameters?.usbPlugged !== false;
    const nextState = !isCurrentlyPlugged;

    const comp = components.find((c) => c.id === compId);
    const active = activeComponents3d.find((c) => c.id === compId);
    const label = comp?.label || targetComp?.label || 'MCU';

    toast.success(
      nextState
        ? `🔌 Connected USB Power to ${label} (5.0V Active)`
        : `⚡ Unplugged USB Cable from ${label} (0V)`
    );

    const compToUpdate: CircuitComponent | null = comp || (targetComp ? {
      id: targetComp.id,
      type: targetComp.type,
      label: targetComp.label,
      value: ('value' in targetComp && targetComp.value) ? targetComp.value : '5V',
      x: 0,
      y: 0,
      rotation: 0,
      pins: [],
      category: 'microcontrollers' as const,
      footprint: '',
      parameters: targetComp.parameters || {},
      x3d: targetComp.x3d,
      y3d: targetComp.y3d,
      z3d: targetComp.z3d,
      rot3d: 'rotY' in targetComp ? (targetComp.rotY ?? 0) : ((targetComp as CircuitComponent).rot3d ?? (targetComp as CircuitComponent).rotation ?? 0),
    } : null);

    if (compToUpdate && onUpdateComponent) {
      onUpdateComponent({
        ...compToUpdate,
        x3d: active?.x3d ?? compToUpdate.x3d,
        y3d: active?.y3d ?? compToUpdate.y3d,
        z3d: active?.z3d ?? compToUpdate.z3d,
        rot3d: active?.rotY ?? compToUpdate.rot3d,
        parameters: { ...compToUpdate.parameters, usbPlugged: nextState, dcJackPlugged: false },
      });
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, components, onUpdateComponent]);

  // Shared helper: resolve newly completed schematic wires from 3D wires (including any previously staged uncommitted jumpers)
  const resolveStaged3DWires = useCallback(
    (
      wiresToResolve: Wire3D[],
      allWires3d: Wire3D[],
      comps3dList: Component3D[],
      schCompsList: CircuitComponent[],
      baseSchWires: CircuitWire[]
    ): { nextSchWires: CircuitWire[]; spawnedWires: CircuitWire[] } => {
      const runningWires = [...baseSchWires];
      const spawnedWires: CircuitWire[] = [];
      let stagedMutated = false;
      for (const w of wiresToResolve) {
        const isFromBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
        const isToBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
        const resolved = resolve3DWireToSchematicConnections(w, allWires3d, comps3dList, schCompsList, runningWires);
        if (resolved.length > 0) {
          if (uncommittedWires3dCache.delete(w.id)) stagedMutated = true;
        } else if (w.id.startsWith('wire3d_') && (isFromBb || isToBb)) {
          uncommittedWires3dCache.set(w.id, w);
          stagedMutated = true;
        }
        for (let idx = 0; idx < resolved.length; idx++) {
          const rw = resolved[idx];
          const resolvedId = `${w.id}_sch_${idx}`;
          const exists = runningWires.some(
            (sw) =>
              sw.id === resolvedId ||
              (sw.fromCompId === rw.fromCompId &&
                sw.fromPinId.toLowerCase() === rw.fromPinId.toLowerCase() &&
                sw.toCompId === rw.toCompId &&
                sw.toPinId.toLowerCase() === rw.toPinId.toLowerCase()) ||
              (sw.fromCompId === rw.toCompId &&
                sw.fromPinId.toLowerCase() === rw.toPinId.toLowerCase() &&
                sw.toCompId === rw.fromCompId &&
                sw.toPinId.toLowerCase() === rw.fromPinId.toLowerCase())
          );
          if (!exists) {
            const newWire: CircuitWire = {
              id: resolvedId,
              fromCompId: rw.fromCompId,
              fromPinId: rw.fromPinId,
              toCompId: rw.toCompId,
              toPinId: rw.toPinId,
              color: rw.color,
              tappedWireId: rw.tappedWireId,
              junctionPoint: rw.junctionPoint,
              fromHole3d: isFromBb ? w.fromPin.pinId : undefined,
              toHole3d: isToBb ? w.toPin.pinId : undefined,
              wire3dId: w.id,
            };
            runningWires.push(newWire);
            spawnedWires.push(newWire);
          }
        }
      }
      if (stagedMutated) {
        setStagedRevision((r) => r + 1);
      }
      return { nextSchWires: runningWires, spawnedWires };
    },
    []
  );

  // Add component handler from 3D Add Drawer
  const handleAddComponent3D = useCallback((c3d: Component3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('place 3D components on the breadboard');
      return;
    }
    // Correctly map 3D component types to catalog templates without falling back to Resistor
    let catalogType = c3d.type;
    if (c3d.type === 'ARDUINO_MEGA') catalogType = 'ARDUINO_MEGA';
    else if (c3d.type === 'ARDUINO_UNO') catalogType = 'ARDUINO_UNO';
    else if (c3d.type === 'ARDUINO_NANO') catalogType = 'ARDUINO_NANO';
    else if (c3d.type === 'ESP32_DEVKIT') catalogType = 'ESP32_DEVKIT';
    else if (c3d.type === 'RASPBERRY_PI_PICO') catalogType = 'RASPBERRY_PI_PICO';
    else if (c3d.type === 'LED') catalogType = 'LED';
    else if (c3d.type === 'LED_RGB') catalogType = 'ACTUATOR_RGB_LED';
    else if (c3d.type === 'RESISTOR') catalogType = 'RESISTOR';
    else if (c3d.type === 'POTENTIOMETER') catalogType = 'POTENTIOMETER';
    else if (c3d.type === 'CAPACITOR') catalogType = 'CAPACITOR';
    else if (c3d.type === 'CAPACITOR_ELECTROLYTIC') catalogType = 'CAPACITOR';
    else if (c3d.type === 'TIMER_555') catalogType = 'TIMER_555';
    else if (c3d.type === 'BATTERY_9V') catalogType = 'BATTERY';
    else if (c3d.type === 'PUSHBUTTON') catalogType = 'PUSHBUTTON_NO';
    else if (c3d.type === 'HC_SR04') catalogType = 'SENSOR_ULTRASONIC';
    else if (c3d.type === 'SERVO_SG90') catalogType = 'ACTUATOR_SERVO_SG90';
    else if (c3d.type === 'LCD_1602') catalogType = 'DISPLAY_LCD1602';
    else if (c3d.type === 'BUZZER_ACTIVE') catalogType = 'ACTUATOR_BUZZER_ACTIVE';
    else if (c3d.type === 'DIODE') catalogType = 'DIODE';
    else if (c3d.type === 'BRIDGE_RECTIFIER') catalogType = 'BRIDGE_RECTIFIER';
    else if (c3d.type === 'SENSOR_LDR') catalogType = 'SENSOR_LDR';
    else if (c3d.type === 'SLIDE_SWITCH') catalogType = 'SWITCH_SPST';
    else if (c3d.type === 'INDUCTOR') catalogType = 'INDUCTOR';
    else if (c3d.type === 'TRANSFORMER') catalogType = 'TRANSFORMER';
    else if (c3d.type === 'BJT_NPN') catalogType = 'BJT_NPN';
    else if (c3d.type === 'BJT_PNP') catalogType = 'BJT_PNP';
    else if (c3d.type === 'MOSFET_N') catalogType = 'MOSFET_N';
    else if (c3d.type === 'MOSFET_P') catalogType = 'MOSFET_P';
    else if (c3d.type === 'JFET_N') catalogType = 'JFET_N';
    else if (c3d.type === 'JFET_P') catalogType = 'JFET_P';
    else if (c3d.type === 'IGBT') catalogType = 'IGBT';
    else if (c3d.type === 'PHOTOTRANSISTOR') catalogType = 'PHOTOTRANSISTOR';
    else if (c3d.type === 'UJT' || c3d.type === 'PUT') catalogType = 'UJT';
    else if (c3d.type === 'TRANSISTOR_ARRAY') catalogType = 'TRANSISTOR_ARRAY';
    else if (c3d.type === 'SCR') catalogType = 'SCR';
    else if (c3d.type === 'TRIAC') catalogType = 'TRIAC';
    else if (c3d.type === 'DIAC') catalogType = 'DIAC';
    else if (c3d.type === 'SIDAC') catalogType = 'SIDAC';
    else if (c3d.type === 'QUADRAC') catalogType = 'QUADRAC';
    else if (c3d.type === 'GTO') catalogType = 'GTO';
    else if (c3d.type === 'IGCT') catalogType = 'IGCT';
    else if (c3d.type === 'ETO') catalogType = 'ETO';
    else if (c3d.type === 'MCT') catalogType = 'MCT';
    else if (c3d.type === 'SITH') catalogType = 'SITH';
    else if (c3d.type === 'LASCR') catalogType = 'LASCR';
    else if (c3d.type === 'SCS') catalogType = 'SCS';
    else if (c3d.type === 'SHOCKLEY_DIODE') catalogType = 'SHOCKLEY_DIODE';
    else if (c3d.type === 'SBS') catalogType = 'SBS';
    else if (c3d.type === 'AC_SWITCH') catalogType = 'AC_SWITCH';
    else if (c3d.type === 'THYRISTOR_MODULE') catalogType = 'THYRISTOR_MODULE';
    else if (c3d.type.includes('_IC') || c3d.type === 'OPAMP_IC' || c3d.type === 'COMPARATOR_IC' || c3d.type === 'TIMER_IC' || c3d.type === 'LOGIC_IC' || c3d.type === 'REGULATOR_IC') catalogType = c3d.type;
    else if (c3d.type.startsWith('MCU_') || c3d.type.startsWith('MPU_') || c3d.type === 'WIRELESS_MCU' || c3d.type === 'DSC' || c3d.type === 'DSP' || c3d.type === 'GPU_NPU' || c3d.type === 'CPLD' || c3d.type === 'FPGA' || c3d.type === 'SOC_FPGA') catalogType = c3d.type;
    else if (c3d.type === 'LED' || c3d.type === 'IR_EMITTER' || c3d.type === 'LASER_DIODE' || c3d.type === 'OPTOCOUPLER' || c3d.type === 'SOLID_STATE_RELAY' || c3d.type === 'OPTICAL_SENSOR' || c3d.type === 'OPTICAL_TRANSCEIVER' || c3d.type === 'LED_DISPLAY' || c3d.type === 'LCD_DISPLAY' || c3d.type === 'TFT_DISPLAY' || c3d.type === 'OLED_DISPLAY' || c3d.type === 'MICROLED_DISPLAY' || c3d.type === 'EPAPER_DISPLAY' || c3d.type === 'SPECIALTY_DISPLAY' || c3d.type === 'TOUCH_PANEL' || c3d.type === 'DISPLAY_ACCESSORY') catalogType = c3d.type;
    else if (c3d.type.startsWith('SENSOR_') || c3d.type === 'SENSOR') catalogType = c3d.type;
    else if (c3d.type.startsWith('SWITCH_') || c3d.type.startsWith('RELAY_') || c3d.type.startsWith('SSR_') || c3d.type.startsWith('SOLENOID_') || c3d.type.startsWith('ELECTROMAGNET_') || c3d.type.startsWith('BUZZER_') || c3d.type.startsWith('SPEAKER_') || c3d.type.includes('HAPTIC') || (c3d.templateId && c3d.templateId.startsWith('switch_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('CONN_') || c3d.type.startsWith('HEADER_') || c3d.type.startsWith('TERMINAL_') || c3d.type.includes('CONNECTOR') || c3d.type.includes('SOCKET') || (c3d.templateId && c3d.templateId.startsWith('conn_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('BATTERY') || c3d.type.startsWith('POWER_SOURCE') || c3d.type.startsWith('POWER_SUPPLY') || c3d.type.startsWith('DCDC_') || c3d.type.startsWith('BENCH_SUPPLY') || c3d.type.startsWith('SUPERCAPACITOR_') || c3d.type.startsWith('SUPERCAP_') || c3d.type.startsWith('SOLAR_') || c3d.type.startsWith('FUEL_CELL_') || c3d.type.startsWith('HARVESTER_') || c3d.type.startsWith('SIM_') || c3d.type.startsWith('TEST_EQUIP_') || (c3d.templateId && c3d.templateId.startsWith('batt_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('FUSE') || c3d.type.startsWith('PPTC') || c3d.type.startsWith('TVS') || c3d.type.startsWith('MOV') || c3d.type.startsWith('GDT') || c3d.type.startsWith('ESD') || c3d.type.startsWith('TCO') || c3d.type.startsWith('INRUSH') || c3d.type.startsWith('EFUSE') || c3d.type.startsWith('CROWBAR') || c3d.type.startsWith('SPD') || (c3d.templateId && c3d.templateId.startsWith('prot_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('CONTACTOR') || c3d.type.startsWith('STARTER') || c3d.type.startsWith('SOFTSTARTER') || c3d.type.startsWith('VFD') || c3d.type.startsWith('ISOLATOR') || c3d.type.startsWith('CHANGEOVER') || c3d.type.startsWith('ATS') || c3d.type.startsWith('STS') || c3d.type.startsWith('CAM_SWITCH') || c3d.type.startsWith('SAFETY_') || c3d.type.startsWith('SWITCHGEAR_') || (c3d.templateId && c3d.templateId.startsWith('swg_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('METER_') || (c3d.templateId && c3d.templateId.startsWith('meas_'))) catalogType = c3d.type;
    else if (c3d.type.startsWith('MOTOR_') || c3d.type.startsWith('STEPPER_') || c3d.type.startsWith('SERVO_') || c3d.type.startsWith('GEAR_MOTOR') || c3d.type.startsWith('BRAKE_MOTOR') || c3d.type.startsWith('DRIVE_') || (c3d.templateId && c3d.templateId.startsWith('mot_'))) catalogType = c3d.type;

    const tmpl =
      (c3d.templateId ? (getTaxonomyEntryById(c3d.templateId) || COMPONENT_CATALOG.find((t) => t.templateId === c3d.templateId)) : undefined) ||
      COMPONENT_CATALOG.find((t) => t.type === c3d.type) ||
      COMPONENT_CATALOG.find((t) => t.type === catalogType) ||
      (catalogType === 'RASPBERRY_PI_PICO' ? COMPONENT_CATALOG.find((t) => t.type === 'ARDUINO_UNO') : undefined) ||
      COMPONENT_CATALOG.find((t) => t.type === 'RESISTOR') ||
      COMPONENT_CATALOG[0];

    const slot = findFreeSchematicSlot(components, { pins: c3d.pins as Array<{ x: number; y: number }> | undefined });
    const newComp = createComponentInstance(c3d.templateId || tmpl, slot.x, slot.y, components);
    newComp.id = c3d.id;
    newComp.label = c3d.label;
    if (c3d.templateId) newComp.templateId = c3d.templateId;
    if (c3d.footprint) newComp.footprint = c3d.footprint;
    if (c3d.value) newComp.value = c3d.value;
    newComp.x3d = c3d.x3d;
    newComp.y3d = c3d.y3d;
    newComp.z3d = c3d.z3d;
    newComp.rot3d = c3d.rotY;
    if (c3d.parameters) newComp.parameters = { ...newComp.parameters, ...c3d.parameters };

    const nextComps3d = [...activeComponents3d, c3d];
    const nextSchComps = [...components, newComp];
    const stagedList = activeWires3d.filter((w) => w.id.startsWith('wire3d_') || uncommittedWires3dCache.has(w.id));
    const { nextSchWires, spawnedWires } = resolveStaged3DWires(stagedList, activeWires3d, nextComps3d, nextSchComps, wires);

    if (onSyncProjectSnapshot && spawnedWires.length > 0) {
      onSyncProjectSnapshot(nextSchComps, nextSchWires);
    } else {
      onAddComponent(newComp);
      spawnedWires.forEach((sw) => onAddWire(sw));
    }
    toast.success(`Spawned ${c3d.label} in 3D workbench.`);
  }, [isAuthenticated, onRequireAuth, components, wires, activeComponents3d, activeWires3d, onAddComponent, onAddWire, onSyncProjectSnapshot, resolveStaged3DWires]);

  // Update component position/rotation handler (writes straight to canonical parent EngineeringProject)
  const handleUpdateComponent3D = useCallback((c3d: Component3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('move or rotate 3D components');
      return;
    }

    const comp = components.find((c) => c.id === c3d.id);
    if (comp) {
      const updatedParentComp: CircuitComponent = {
        ...comp,
        x3d: c3d.x3d,
        y3d: c3d.y3d,
        z3d: c3d.z3d,
        rot3d: c3d.rotY,
        mirrored: c3d.parameters?.mirrored !== undefined ? Boolean(c3d.parameters.mirrored) : comp.mirrored,
        parameters: {
          ...comp.parameters,
          ...c3d.parameters,
          rotX: c3d.rotX ?? comp.parameters?.rotX ?? 0,
          rotY: c3d.rotY ?? comp.parameters?.rotY ?? 0,
          rotZ: c3d.rotZ ?? comp.parameters?.rotZ ?? 0,
        },
      };

      const comp3dById = new Map(activeComponents3d.map((item) => [item.id, item]));
      const nextComps3d = activeComponents3d.map((c) => (c.id === c3d.id ? { ...c, ...c3d } : c));
      const userWires3d = activeWires3d.filter((w) => w.id.startsWith('wire3d_') || uncommittedWires3dCache.has(w.id));
      const { nextSchWires, spawnedWires } = resolveStaged3DWires(userWires3d, activeWires3d, nextComps3d, components, wires);
      if (onSyncProjectSnapshot) {
        const nextParentComps = components.map((c) => {
          if (c.id === c3d.id) return updatedParentComp;
          if (c.x3d === undefined || c.z3d === undefined) {
            const autoC = comp3dById.get(c.id);
            if (autoC) {
              return { ...c, x3d: autoC.x3d, y3d: autoC.y3d, z3d: autoC.z3d, rot3d: autoC.rotY };
            }
          }
          return c;
        });
        // Skip duplicate per-frame undo pushes; drag-start already captures undo history once
        onSyncProjectSnapshot(nextParentComps, nextSchWires, true);
      } else {
        if (onUpdateComponent) onUpdateComponent(updatedParentComp);
        spawnedWires.forEach((nw) => onAddWire(nw));
      }
    } else if (onUpdateComponent3DPosition) {
      onUpdateComponent3DPosition(c3d.id, c3d.x3d, c3d.y3d, c3d.z3d);
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, components, wires, onAddWire, onUpdateComponent, onUpdateComponent3DPosition, onSyncProjectSnapshot, resolveStaged3DWires]);

  const handleMirrorSelected = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('flip 3D components');
      return;
    }
    if (!selectedCompId) return;
    const comp = components.find((c) => c.id === selectedCompId);
    const c3d = activeComponents3d.find((c) => c.id === selectedCompId);
    if (!comp || !c3d) return;
    onRecordHistory?.();
    const flipped = flipComponent3D(c3d);
    handleUpdateComponent3D(flipped);
    toast.info(`Flipped ${comp.label} 180° (Yaw: ${flipped.rotY}°)`);
  }, [isAuthenticated, onRequireAuth, selectedCompId, components, activeComponents3d, onRecordHistory, handleUpdateComponent3D]);

  // Delete component from 3D studio
  const handleDeleteComponent3D = useCallback((id: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('delete 3D components');
      return;
    }
    const remainingComps3d = activeComponents3d.filter((c) => c.id !== id);
    const validTieGroupsAfterDelete = new Set<string>();
    for (const mc of remainingComps3d) {
      const schMc = components.find((sc) => sc.id === mc.id);
      const pIds = mc.pins?.map((p) => p.id) || schMc?.pins?.map((p) => p.id) || ['1', '2', 'a', 'k', 'gnd', 'vcc'];
      for (const pid of pIds) {
        const hid = getBreadboardHoleForComponentPin(mc, pid);
        if (hid) {
          const tg = getHoleTieGroup(hid);
          if (tg) validTieGroupsAfterDelete.add(tg);
        }
      }
    }
    let cacheMutated = false;
    for (const [wId, w] of Array.from(uncommittedWires3dCache.entries())) {
      if (w.fromPin.compId === id || w.toPin.compId === id) {
        uncommittedWires3dCache.delete(wId);
        cacheMutated = true;
        continue;
      }
      const fromBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
      const toBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
      if (fromBb && toBb) {
        const tgA = getHoleTieGroup(w.fromPin.pinId);
        const tgB = getHoleTieGroup(w.toPin.pinId);
        const aOk = Boolean(tgA && (validTieGroupsAfterDelete.has(tgA) || tgA.includes('rail_')));
        const bOk = Boolean(tgB && (validTieGroupsAfterDelete.has(tgB) || tgB.includes('rail_')));
        if (!aOk || !bOk) {
          uncommittedWires3dCache.delete(wId);
          cacheMutated = true;
        }
      }
    }
    if (cacheMutated) setStagedRevision((r) => r + 1);
    onDeleteComponent(id);
    onSelectComponent(null);
    toast.info('Deleted 3D component and attached wires.');
  }, [isAuthenticated, onRequireAuth, activeComponents3d, components, getBreadboardHoleForComponentPin, onDeleteComponent, onSelectComponent]);

  // Add 3D Wire handler
  const handleAddWire3D = useCallback((w3d: Wire3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('connect 3D jumper wires');
      return;
    }
    const isDup = activeWires3d.some(
      (w) =>
        (w.fromPin.compId === w3d.fromPin.compId &&
          w.fromPin.pinId === w3d.fromPin.pinId &&
          w.toPin.compId === w3d.toPin.compId &&
          w.toPin.pinId === w3d.toPin.pinId) ||
        (w.fromPin.compId === w3d.toPin.compId &&
          w.fromPin.pinId === w3d.toPin.pinId &&
          w.toPin.compId === w3d.fromPin.compId &&
          w.toPin.pinId === w3d.fromPin.pinId)
    );
    if (isDup) {
      toast.info('Wire already connected between these points.');
      return;
    }

    const nextWires3d = [...activeWires3d, w3d];
    const stagedAndNew = [w3d, ...Array.from(uncommittedWires3dCache.values()).filter((cw) => cw.id !== w3d.id)];
    const { nextSchWires, spawnedWires } = resolveStaged3DWires(stagedAndNew, nextWires3d, activeComponents3d, components, wires);

    if (spawnedWires.length === 0) {
      uncommittedWires3dCache.set(w3d.id, w3d);
      setStagedRevision((r) => r + 1);
    } else if (onSyncProjectSnapshot) {
      const comp3dById = new Map(activeComponents3d.map((c) => [c.id, c]));
      const syncedComps = components.map((sc) => {
        const c3d = comp3dById.get(sc.id);
        return c3d && (sc.x3d === undefined || sc.y3d === undefined || sc.z3d === undefined)
          ? { ...sc, x3d: c3d.x3d, y3d: c3d.y3d, z3d: c3d.z3d, rot3d: c3d.rotY }
          : sc;
      });
      onSyncProjectSnapshot(syncedComps, nextSchWires);
    } else {
      spawnedWires.forEach((sw) => onAddWire(sw));
    }
    toast.success('Connected 3D Dupont jumper wire.');
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, components, wires, onAddWire, onSyncProjectSnapshot, resolveStaged3DWires]);

  // Delete 3D wire handler: calls parent onDeleteWire(wire.id) directly so Schematic & Schematic Editor update immediately
  const handleDeleteWire3D = useCallback((wireId: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('delete 3D jumper wires');
      return;
    }
    if (uncommittedWires3dCache.delete(wireId)) {
      setStagedRevision((r) => r + 1);
    }
    const targetWire = activeWires3d.find((w) => w.id === wireId);

    const idsToDelete = new Set<string>();
    if (wires.some((w) => w.id === wireId)) idsToDelete.add(wireId);
    wires.forEach((w) => {
      if (w.id.startsWith(`${wireId}_sch_`) || w.id.startsWith(`${wireId}_restored_`) || w.wire3dId === wireId) {
        idsToDelete.add(w.id);
      }
    });
    const mapped = syncResult.wireSourceMap.get(wireId);
    if (mapped) {
      mapped.forEach((id) => idsToDelete.add(id));
    }

    if (wireId.startsWith('wire_bat_pos_')) {
      const batId = wireId.slice('wire_bat_pos_'.length);
      const isPos = (pid: string) => ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').toLowerCase());
      wires.forEach((w) => {
        if ((w.fromCompId === batId && isPos(w.fromPinId)) || (w.toCompId === batId && isPos(w.toPinId))) {
          idsToDelete.add(w.id);
        }
      });
    } else if (wireId.startsWith('wire_bat_neg_')) {
      const batId = wireId.slice('wire_bat_neg_'.length);
      const isNeg = (pid: string) => ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').toLowerCase());
      wires.forEach((w) => {
        if ((w.fromCompId === batId && isNeg(w.fromPinId)) || (w.toCompId === batId && isNeg(w.toPinId))) {
          idsToDelete.add(w.id);
        }
      });
    } else if (idsToDelete.size === 0 && targetWire) {
      const resolvePinsAtEnd = (end: { compId: string; pinId: string }) => {
        const out: Array<{ compId: string; pinId: string }> = [];
        if (!end.compId) return out;
        if (end.compId !== 'breadboard' && !end.compId.startsWith('breadboard')) {
          out.push(end);
        } else {
          const tg = getHoleTieGroup(end.pinId);
          if (tg) {
            for (const c of activeComponents3d) {
              const schC = components.find((sc) => sc.id === c.id);
              const pinIds = schC?.pins?.map((p) => p.id) || ['1', '2', '3', 'a', 'k', 'r', 'g', 'b', 'cc', 'gnd', 'vcc', 'scl', 'sda'];
              for (const pid of pinIds) {
                const h = getBreadboardHoleForComponentPin(c, pid);
                if (h && getHoleTieGroup(h) === tg) {
                  out.push({ compId: c.id, pinId: pid });
                }
              }
            }
          }
        }
        return out;
      };
      const fromMatches = resolvePinsAtEnd(targetWire.fromPin);
      const toMatches = resolvePinsAtEnd(targetWire.toPin);
      for (const fm of fromMatches) {
        for (const tm of toMatches) {
          wires.forEach((w) => {
            if (
              (w.fromCompId === fm.compId && w.fromPinId.toLowerCase() === fm.pinId.toLowerCase() && w.toCompId === tm.compId && w.toPinId.toLowerCase() === tm.pinId.toLowerCase()) ||
              (w.toCompId === fm.compId && w.toPinId.toLowerCase() === fm.pinId.toLowerCase() && w.fromCompId === tm.compId && w.fromPinId.toLowerCase() === tm.pinId.toLowerCase())
            ) {
              idsToDelete.add(w.id);
            }
          });
        }
      }
    }

    if (idsToDelete.size === 1) {
      const [onlyId] = Array.from(idsToDelete);
      if (onDeleteWire) {
        onDeleteWire(onlyId);
      } else if (onSyncProjectSnapshot) {
        onSyncProjectSnapshot(components, wires.filter((w) => w.id !== onlyId));
      }
    } else if (idsToDelete.size > 1) {
      if (onSyncProjectSnapshot) {
        onSyncProjectSnapshot(components, wires.filter((w) => !idsToDelete.has(w.id)));
      } else if (onDeleteWire) {
        idsToDelete.forEach((id) => onDeleteWire(id));
      }
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, syncResult.wireSourceMap, components, wires, onDeleteWire, onSyncProjectSnapshot, getBreadboardHoleForComponentPin]);

  // Update 3D Wire handler (e.g. color change)
  const handleUpdateWire3D = useCallback((w3d: Wire3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('modify 3D jumper wires');
      return;
    }
    const nextWires3d = activeWires3d.map((w) => (w.id === w3d.id ? w3d : w));

    const deletedIds = new Set<string>();
    if (wires.some((w) => w.id === w3d.id)) deletedIds.add(w3d.id);
    wires.forEach((w) => {
      if (w.id.startsWith(`${w3d.id}_sch_`) || w.wire3dId === w3d.id) deletedIds.add(w.id);
    });
    const mapped = syncResult.wireSourceMap.get(w3d.id);
    if (mapped) {
      mapped.forEach((id) => deletedIds.add(id));
    }

    const remainingSchematicWires = wires.filter((sw) => !deletedIds.has(sw.id));
    const resolved = resolve3DWireToSchematicConnections(
      w3d,
      nextWires3d,
      activeComponents3d,
      components,
      remainingSchematicWires
    );

    if (resolved.length === 0) {
      uncommittedWires3dCache.set(w3d.id, w3d);
      setStagedRevision((r) => r + 1);
    } else {
      uncommittedWires3dCache.delete(w3d.id);
      setStagedRevision((r) => r + 1);
    }

    const fromIsBbAnchor = w3d.fromPin.compId === 'breadboard' || w3d.fromPin.compId.startsWith('breadboard');
    const toIsBbAnchor = w3d.toPin.compId === 'breadboard' || w3d.toPin.compId.startsWith('breadboard');
    const spawnedWires: CircuitWire[] = [];
    for (let idx = 0; idx < resolved.length; idx++) {
      const rw = resolved[idx];
      const resolvedId = wires.some((sw) => sw.id === w3d.id) && idx === 0 ? w3d.id : `${w3d.id}_sch_${idx}`;
      spawnedWires.push({
        id: resolvedId,
        fromCompId: rw.fromCompId,
        fromPinId: rw.fromPinId,
        toCompId: rw.toCompId,
        toPinId: rw.toPinId,
        color: rw.color,
        tappedWireId: rw.tappedWireId,
        junctionPoint: rw.junctionPoint,
        fromHole3d: fromIsBbAnchor ? w3d.fromPin.pinId : undefined,
        toHole3d: toIsBbAnchor ? w3d.toPin.pinId : undefined,
        wire3dId: w3d.id,
      });
    }
    if (onSyncProjectSnapshot) {
      onSyncProjectSnapshot(components, [...remainingSchematicWires, ...spawnedWires]);
    } else {
      if (onDeleteWire) {
        deletedIds.forEach((id) => onDeleteWire(id));
      }
      spawnedWires.forEach((sw) => onAddWire(sw));
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, syncResult.wireSourceMap, components, wires, onDeleteWire, onAddWire, onSyncProjectSnapshot]);

  const [studioMenu, setStudioMenu] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      className="relative w-full h-full flex flex-col bg-[#070D18] select-none overflow-hidden"
      onClick={() => {
        if (studioMenu) setStudioMenu(null);
      }}
      onContextMenu={(e) => {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('input, textarea, select')) return;
        // Let Studio3DCanvas handle context menus inside the 3D workbench area
        if (targetEl?.closest('#virtual-3d-webgl-canvas')) return;
        e.preventDefault();
        setStudioMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      {studioMenu && (
        <div
          data-testid="virtual3d-console-context-menu"
          className="fixed z-50 w-44 bg-[#0B1528] border border-slate-700 rounded-lg shadow-2xl p-1.5 font-mono text-xs text-slate-200 flex flex-col gap-0.5"
          style={{
            left: `${typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerWidth - 190, studioMenu.x)) : studioMenu.x}px`,
            top: `${typeof window !== 'undefined' ? Math.max(8, Math.min(window.innerHeight - 170, studioMenu.y)) : studioMenu.y}px`,
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="px-2 py-1 text-[10px] text-cyan-400 font-bold uppercase tracking-wider border-b border-slate-800">
            3D Studio Console
          </div>
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              handleUndoAction();
              setStudioMenu(null);
            }}
            className={`w-full text-left px-2 py-1 rounded ${
              canUndo ? 'hover:bg-slate-800 cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            Undo 3D (Ctrl+Z)
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => {
              handleRedoAction();
              setStudioMenu(null);
            }}
            className={`w-full text-left px-2 py-1 rounded ${
              canRedo ? 'hover:bg-slate-800 cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            Redo 3D (Ctrl+Y)
          </button>
          <button
            type="button"
            onClick={() => {
              handleToggleBreadboard();
              setStudioMenu(null);
            }}
            className="w-full text-left px-2 py-1 rounded hover:bg-slate-800 text-emerald-400 cursor-pointer"
          >
            Cycle Breadboards
          </button>
        </div>
      )}
      {/* Top 3D Studio Toolbar */}
      <div className="h-11 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-2 sm:px-4 z-10 shrink-0 overflow-x-auto overflow-y-hidden min-w-0 max-w-full no-scrollbar touch-scroll gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <Box className="w-4 h-4 text-cyan-400" />
          <span className="font-mono text-xs font-bold text-slate-200 uppercase tracking-wider hidden sm:inline">
            3D Virtual Studio
          </span>
          <button
            type="button"
            onClick={handleToggleBreadboard}
            className={`text-[10px] px-2 py-0.5 rounded border font-mono transition-colors cursor-pointer flex items-center gap-1 ${
              hasBreadboard
                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-400 hover:bg-emerald-900/80'
                : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title={hasBreadboard ? 'Click to expand / cycle solderless breadboards (1 -> 2 -> 3 -> 0)' : 'Click to Add 830-Point Breadboard to Workbench'}
          >
            <span>
              {breadboardCount === 0
                ? '+ Breadboard'
                : breadboardCount === 1
                ? '✓ 1 Board (+ Board 2)'
                : breadboardCount === 2
                ? '✓ 2 Boards (+ Board 3)'
                : '✓ 3 Boards (Reset)'}
            </span>
          </button>
        </div>

        {/* Independent 3D Studio Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-xs shrink-0">
          {/* Undo / Redo */}
          <div className="flex items-center gap-0.5 border-r border-slate-700/60 pr-1.5">
            <button
              type="button"
              onClick={handleUndoAction}
              disabled={!canUndo}
              className={`p-1.5 rounded transition-colors ${
                canUndo
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
              title="Undo Action (Ctrl+Z)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedoAction}
              disabled={!canRedo}
              className={`p-1.5 rounded transition-colors ${
                canRedo
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
              title="Redo Action (Ctrl+Y)"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Flip / Invert Component in 3D */}
          {selectedCompId && (
            <div className="flex items-center gap-1 border-r border-slate-700/60 pr-1.5">
              <button
                type="button"
                onClick={handleMirrorSelected}
                className="flex items-center gap-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold rounded text-xs transition-colors cursor-pointer"
                title="Flip / Mirror 3D Component (F key)"
              >
                <FlipHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Flip (F)</span>
              </button>
            </div>
          )}

          {/* 1-Click Delete Selected Component or Wire */}
          {(selectedCompId || selectedWireId) && (
            <div className="flex items-center gap-1 border-r border-slate-700/60 pr-1.5">
              <button
                type="button"
                data-testid="3d-delete-selected-btn"
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (selectedWireId) {
                    handleDeleteWire3D(selectedWireId);
                    onSelectWire(null);
                  } else if (selectedCompId) {
                    handleDeleteComponent3D(selectedCompId);
                  }
                }}
                className="flex items-center gap-1 px-2 py-1 bg-rose-950/70 hover:bg-rose-900 border border-rose-700/70 text-rose-300 hover:text-white font-semibold rounded text-xs transition-colors cursor-pointer"
                title={selectedWireId ? 'Delete selected 3D wire [Del]' : 'Delete selected 3D component [Del]'}
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          )}

          {/* Active MCU USB Power Cable Toggle Button */}
          {(() => {
            const selectedComp = activeComponents3d.find((c) => c.id === selectedCompId);
            const isSelectedMcu = selectedComp && (
              selectedComp.type.startsWith('ARDUINO') ||
              selectedComp.type.startsWith('ESP32') ||
              selectedComp.type.startsWith('RASPBERRY_PI') ||
              selectedComp.type.startsWith('STM32') ||
              selectedComp.type.includes('MCU')
            );
            const targetMcu = isSelectedMcu
              ? selectedComp
              : activeComponents3d.find((c) =>
                  c.type.startsWith('ARDUINO') ||
                  c.type.startsWith('ESP32') ||
                  c.type.startsWith('RASPBERRY_PI') ||
                  c.type.startsWith('STM32') ||
                  c.type.includes('MCU')
                );
            if (!targetMcu) return null;
            const isConnected = targetMcu.parameters?.usbPlugged !== false;
            return (
              <div className="flex items-center gap-1 border-r border-slate-700/60 pr-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleMcuUsb(targetMcu.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 border rounded text-xs font-bold transition-all cursor-pointer ${
                    isConnected
                      ? 'bg-cyan-950/80 hover:bg-cyan-900 border-cyan-500/80 text-cyan-300 shadow-sm'
                      : 'bg-amber-950/90 hover:bg-amber-900 border-amber-400 text-amber-300 animate-pulse shadow-lg ring-1 ring-amber-400/50'
                  }`}
                  title={
                    isConnected
                      ? `Click to Unplug USB Cable from ${targetMcu.label} (Power drops to 0V)`
                      : `Click to Connect USB Cable to ${targetMcu.label} (5.0V Active)`
                  }
                >
                  <Usb className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden sm:inline">{isConnected ? 'USB (5V)' : 'Connect USB'}</span>
                  <span className="sm:hidden">{isConnected ? '5V' : 'USB'}</span>
                </button>
              </div>
            );
          })()}

          <button
            type="button"
            onClick={handleNewBlank3D}
            className="flex items-center gap-1.5 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded transition-colors cursor-pointer shrink-0"
            title="Start a fresh blank 3D circuit on breadboard"
          >
            <FilePlus className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">New Blank 3D</span>
          </button>

          <button
            type="button"
            onClick={handleImportFromSchematic}
            className="flex items-center gap-1.5 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded transition-colors cursor-pointer shrink-0"
            title="Import all components and connections from 2D Schematic"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Import from Schematic</span>
            <span className="md:hidden hidden sm:inline">Import</span>
          </button>

          <button
            type="button"
            onClick={handleForceResyncToBreadboard}
            data-testid="3d-force-resync-breadboard"
            className="flex items-center gap-1.5 px-2 py-1 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/70 text-cyan-200 hover:text-white rounded transition-colors cursor-pointer shrink-0"
            title="Force Re-Sync to Breadboard: clear stale 3D positions and re-seat all parts & jumpers onto real breadboard holes"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Force Re-Sync</span>
          </button>

          <button
            type="button"
            onClick={handleSave3DProject}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow transition-colors cursor-pointer shrink-0"
            title="Save 3D circuit locally and export as JSON"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save 3D</span>
            <span className="sm:hidden">Save</span>
          </button>

          <UniversalExportMenu
            activeMode="virtual3d"
            onExport={(fmt) => {
              if (onExportProject) {
                onExportProject(fmt);
              } else {
                const exportProject: EngineeringProject = (project || {
                  title: '3D Studio Circuit',
                  components,
                  wires,
                  pcb: undefined,
                }) as unknown as EngineeringProject;
                runUniversalExport(fmt, { activeMode: 'virtual3d', project: exportProject });
              }
            }}
            onSaveProject={onSaveWorkspace || handleSave3DProject}
            onTriggerImport={onTriggerImport}
            testIdPrefix="3d-studio-"
          />

          {onToggleInspector && (
            <button
              type="button"
              onClick={onToggleInspector}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors cursor-pointer shrink-0 border ${
                isInspectorOpen
                  ? 'bg-cyan-950/80 border-cyan-500 text-cyan-300 font-bold'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
              title="Toggle Right Property Inspector"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">Inspector</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3D Canvas Viewport */}
      <div className="flex-1 relative w-full h-full overflow-hidden">
        <Studio3DCanvas
          hasBreadboard={hasBreadboard}
          breadboardCount={breadboardCount}
          onToggleBreadboard={handleToggleBreadboard}
          onToggleMcuUsb={handleToggleMcuUsb}
          components3d={activeComponents3d}
          wires3d={activeWires3d}
          selectedCompId={selectedCompId}
          selectedWireId={selectedWireId}
          onSelectComponent={onSelectComponent}
          onSelectWire={onSelectWire}
          onAddComponent3D={handleAddComponent3D}
          onUpdateComponent3D={handleUpdateComponent3D}
          onDeleteComponent3D={handleDeleteComponent3D}
          onAddWire3D={handleAddWire3D}
          onDeleteWire3D={handleDeleteWire3D}
          onUpdateWire3D={handleUpdateWire3D}
          onMirrorComponent={handleMirrorSelected}
          onDragStart3D={() => {
            onRecordHistory?.();
          }}
          isSimulating={isSimulating}
          simulationStates={simulationStates}
          wireCurrents={wireCurrents}
          gpioStates={gpioStates}
          txActive={txActive}
          rxActive={rxActive}
          circuitWires={wires}
          circuitComponents={components}
        />
      </div>
    </div>
  );
}
