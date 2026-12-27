'use client';

import React, { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { CircuitComponent, CircuitWire, Component3D, Wire3D, EngineeringProject } from '@/modules/engineering-lab/types';
import { UniversalExportMenu } from '../Shared/UniversalExportMenu';
import { UniversalExportFormat, runUniversalExport } from '@/modules/engineering-lab/export-engine/universal-exporter';
import { Studio3DCanvas } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import {
  BreadboardOccupancyMap,
  HOLE_BY_ID,
  BreadboardHole3D,
  getTieGroupForHole,
  START_X,
  PITCH_X,
  ROW_Z_MAP,
  computeComponentGroundElevation,
  areAllPinsInBreadboardHoles,
  flipComponent3D,
  getComponentPinOffsets,
  resolveComp3DMeta,
  snapComponentToSurface,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import { resolve3DWireToSchematicConnections, getComponentPinHole, getHoleTieGroup } from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import { isSmdComponent, resolve3DModelType, getDynamicTaxonomyPins3D } from '@/modules/engineering-lab/studio-3d/resolve-3d-model';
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

interface Studio3DHistoryState {
  components: Component3D[];
  wires: Wire3D[];
  wireSourceMap?: Record<string, string[]>;
}

function getSchematicFingerprint(comps: CircuitComponent[], wrs: CircuitWire[]): string {
  const cs = comps
    .map((c) => `${c.id}:${c.type}:${c.value || ''}:${c.footprint || ''}:${c.label || ''}:${c.rotation ?? 0}:${c.rot3d ?? ''}:${c.x3d ?? ''},${c.y3d ?? ''},${c.z3d ?? ''}`)
    .sort()
    .join(',');
  const ws = wrs
    .map((w) => `${w.id}:${w.fromCompId}.${w.fromPinId}->${w.toCompId}.${w.toPinId}:${w.netName || ''}:${w.tappedWireId || ''}`)
    .sort()
    .join(';');
  return `${cs}#${ws}`;
}

/**
 * Consolidated canonical 3D type mapping helper reused across 3D generation and 2-way sync
 */
export function mapCircuitCompTo3DType(comp: CircuitComponent): string {
  const type = comp.type || '';
  const model3d = comp.model3d || '';
  const tmplId = comp.templateId || '';

  if (type === 'GROUND' || type === 'EARTH_PE') return type;

  // Legacy Studio3DCanvas non-canonical type aliases (preserved only for non-taxonomy legacy components)
  if (!tmplId) {
    if (type === 'TIMER_555') return 'TIMER_555';
    if (type === 'BRIDGE_RECTIFIER') return 'BRIDGE_RECTIFIER';
    if (
      type.includes('BLUETOOTH') ||
      type.includes('HC05') ||
      type.includes('HC06') ||
      type.includes('RF_BLUETOOTH') ||
      model3d.includes('bluetooth') ||
      model3d.includes('hc05')
    ) {
      return 'MODULE_BLUETOOTH_HC05';
    }
    if (type === 'CAPACITOR' && !type.includes('ELECTROLYTIC') && !type.includes('TANTALUM') && !model3d.includes('can') && !model3d.includes('radial') && !comp.parameters?.polarized) {
      return 'CAPACITOR';
    }
    if (type === 'BJT_NPN' || type === 'TRANSISTOR_NPN') return 'BJT_NPN';
    if (type === 'BJT_PNP' || type === 'TRANSISTOR_PNP') return 'BJT_PNP';
    if (type === 'MOSFET_N') return 'MOSFET_N';
    if (type === 'MOSFET_P') return 'MOSFET_P';
    if (type === 'JFET_N') return 'JFET_N';
    if (type === 'JFET_P') return 'JFET_P';
    if (type === 'IGBT') return 'IGBT';
    if (type === 'PHOTOTRANSISTOR') return 'PHOTOTRANSISTOR';
    if (type === 'UJT' || type === 'PUT') return 'UJT';
    if (type === 'REGULATOR_7805' || type === 'REGULATOR_LM317') return type;
  }

  return resolve3DModelType(type, comp.footprint || '', {
    ...(comp.parameters || {}),
    ...(tmplId ? { templateId: tmplId } : {}),
    ...(model3d ? { model3d } : {}),
    ...(comp.packageType ? { packageType: comp.packageType } : {}),
    ...(comp.physicalSpec?.mountingType ? { mountingType: comp.physicalSpec.mountingType } : {}),
  });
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

export function Virtual3dStudio({
  components,
  wires,
  selectedCompId,
  selectedWireId = null,
  onSelectComponent = () => {},
  onSelectWire = () => {},
  onAddComponent,
  onUpdateComponent,
  onUpdateComponent3DPosition,
  onDeleteComponent = () => {},
  onAddWire,
  onDeleteWire = () => {},
  onSyncProjectSnapshot,
  onRecordHistory,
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
  const generatedWireSourceMapRef = useRef<Map<string, string[]>>(new Map());
  const userDrawnWire3dIdsRef = useRef<Set<string>>(new Set());
  // Independent 3D Studio document state (Decoupled from 2D Schematic)
  const [independentComponents, setIndependentComponents] = useState<Component3D[] | null>(null);
  const [independentWires, setIndependentWires] = useState<Wire3D[] | null>(null);
  const [undoStack3D, setUndoStack3D] = useState<Studio3DHistoryState[]>([]);
  const [redoStack3D, setRedoStack3D] = useState<Studio3DHistoryState[]>([]);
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


  // Helper: Strip undefined fields so parameters matches Record<string, string | number | boolean>
  const cleanParams = (
    params?: Record<string, string | number | boolean>,
    model3d?: string,
    footprint?: string,
    packageType?: string,
    mirrored?: boolean,
    originalType?: string
  ): Record<string, string | number | boolean> => {
    const res: Record<string, string | number | boolean> = { ...(params || {}) };
    if (model3d) res.model3d = model3d;
    if (footprint) res.footprint = footprint;
    if (packageType) res.packageType = packageType;
    if (mirrored !== undefined) res.mirrored = mirrored;
    if (originalType && !res.originalType) res.originalType = originalType;
    return res;
  };

  // Helper: Get placement priority for a component type:
  // Priority 1: DIP ICs and single passives/discretes (Resistors, Capacitors, LEDs, Diodes, Transistors, Switches)
  // Priority 2: Compact breadboard modules / dev boards (Nano, ESP32, Pico, HC-SR04, HC-05)
  // Priority 3: Large off-board modules & displays (Servos, LCD1602) -> Console right (x >= 95)
  // Priority 4: Batteries -> Console left (x <= -95, z = 0)
  // Priority 5: Large MCU boards (Uno, Mega) -> Console front (z = 65)
  const getComponentPriority = (type: string, comp?: CircuitComponent): number => {
    const t = String(comp?.parameters?.originalType || comp?.type || type || '').toUpperCase();
    const mappedU = (type || '').toUpperCase();
    if (t.includes('UNO') || t.includes('MEGA') || t.includes('STM32')) return 5;
    if (
      t.includes('BATTERY') ||
      t === 'DC_VOLTAGE' ||
      t.includes('SUPPLY') ||
      t.startsWith('AC_MAINS') ||
      t.startsWith('AC_SOURCE') ||
      t.startsWith('POWER_SOURCE') ||
      t.startsWith('SIM_')
    ) {
      return 4;
    }
    if (t.includes('OLED') || t.includes('MPU6050')) {
      return 2;
    }
    if (
      comp &&
      (isSmdComponent(comp.type, comp.footprint, { ...comp.parameters, packageType: comp.packageType, mountingType: comp.physicalSpec?.mountingType }) ||
        comp.packageType === 'Chassis' ||
        comp.physicalSpec?.mountingType === 'Chassis' ||
        comp.physicalSpec?.mountingType === 'PANEL_DIN')
    ) {
      return 3;
    }
    if (
      mappedU.includes('SERVO') ||
      (mappedU.includes('LCD') && !t.includes('OLED')) ||
      mappedU === 'TRANSFORMER' ||
      mappedU === 'ELECTRIC_MOTOR' ||
      mappedU === 'MEASURING_INSTRUMENT' ||
      mappedU === 'SWITCHGEAR_CONTACTOR' ||
      mappedU === 'PROTECTION_FUSE_BREAKER' ||
      mappedU === 'SOLAR_POWER_SOURCE' ||
      mappedU === 'SMD_CHIP_IC' ||
      t.startsWith('MOTOR_') ||
      t.startsWith('METER_') ||
      t.startsWith('CONTACTOR') ||
      t.startsWith('STARTER') ||
      t.startsWith('VFD') ||
      t.includes('MCB') ||
      t.includes('MCCB') ||
      t.includes('SOLAR')
    ) {
      return 3;
    }
    if (
      t.includes('NANO') || t.includes('ESP32') || t.includes('PICO') ||
      t === 'HC_SR04' || t === 'SENSOR_ULTRASONIC' || t.includes('BLUETOOTH') || t.includes('HC05')
    ) {
      return 2;
    }
    return 1;
  };

  // Convert 2D schematic components to 3D representation with Priority-Based Breadboard & Multi-Breadboard Auto-Layout
  const schematicTo3DComponents = useCallback((forceAutoLayout = false, compsList: CircuitComponent[] = components): Component3D[] => {
    // Filter out virtual schematic rails (GND / VCC) - they are physically routed via breadboard power rails
    const physicalComponents = compsList.filter(
      (c) => c.type !== 'GROUND' && c.type !== 'VCC' && !c.id.toLowerCase().startsWith('gnd')
    );

    // If not forcing auto-layout, check if all components already have saved valid & properly seated coordinates
    if (!forceAutoLayout) {
      const allHaveSavedPos = physicalComponents.length > 0 && physicalComponents.every(
        (c) => c.x3d !== undefined && c.y3d !== undefined && c.z3d !== undefined
      );
      if (allHaveSavedPos) {
        const occupiedPinHoles = new Set<string>();
        let hasCollisionOrBrokenSeating = false;
        const healedResults = physicalComponents.map((comp) => {
          const mappedType = mapCircuitCompTo3DType(comp);
          let rotY = typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0));
          let x3d = comp.x3d!;
          let y3d = comp.y3d!;
          let z3d = comp.z3d!;
          const isOverBreadboard = breadboardCount > 0 && Math.abs(x3d) <= 83 && z3d <= 28 && z3d >= -(breadboardCount - 1) * 60 - 28;
          if (isOverBreadboard) {
            const offsets = getComponentPinOffsets(mappedType, comp as unknown as Component3D);
            const isInlineMultiPinHeader = offsets.length >= 3 && offsets.every((o) => Math.abs(o.z) < 0.3);
            if (isInlineMultiPinHeader && Math.abs(Math.sin((rotY * Math.PI) / 180)) > 0.5) {
              rotY = 0;
            }
            const rotYRad = (rotY * Math.PI) / 180;
            const expectedY = computeComponentGroundElevation(mappedType, x3d, z3d, true, rotYRad, breadboardCount, comp as unknown as Component3D);
            const pinsSeated = areAllPinsInBreadboardHoles(mappedType, x3d, z3d, rotYRad, breadboardCount, comp as unknown as Component3D);
            if (!pinsSeated || Math.abs(y3d - expectedY) > 0.5 || rotY !== (typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0)))) {
              const healed = snapComponentToSurface(
                {
                  id: comp.id,
                  type: mappedType,
                  templateId: comp.templateId,
                  footprint: comp.footprint,
                  label: comp.label,
                  value: comp.value,
                  pins: comp.pins,
                  parameters: comp.parameters,
                  x3d,
                  y3d,
                  z3d,
                  rotY,
                },
                true,
                breadboardCount
              );
              x3d = healed.x3d;
              y3d = healed.y3d;
              z3d = healed.z3d;
              rotY = healed.rotY ?? rotY;
              const healedRotRad = (rotY * Math.PI) / 180;
              if (!areAllPinsInBreadboardHoles(mappedType, x3d, z3d, healedRotRad, breadboardCount, comp as unknown as Component3D)) {
                hasCollisionOrBrokenSeating = true;
              }
            }
            const comp3dPreview: Component3D = {
              id: comp.id,
              type: mappedType,
              templateId: comp.templateId,
              footprint: comp.footprint,
              label: comp.label,
              value: comp.value,
              pins: comp.pins,
              parameters: comp.parameters,
              x3d,
              y3d,
              z3d,
              rotY,
            };
            const pinIds = comp.pins?.map((p) => p.id) || ['1', '2'];
            for (const pid of pinIds) {
              const hId = getComponentPinHole(comp3dPreview, pid);
              if (hId) {
                if (occupiedPinHoles.has(hId)) {
                  hasCollisionOrBrokenSeating = true;
                }
                occupiedPinHoles.add(hId);
              }
            }
          }
          return {
            id: comp.id,
            type: mappedType,
            templateId: comp.templateId,
            footprint: comp.footprint,
            label: comp.label,
            value: comp.value,
            pins: comp.pins,
            parameters: cleanParams(comp.parameters, comp.model3d, comp.footprint, comp.packageType, comp.mirrored, comp.type),
            x3d,
            y3d,
            z3d,
            rotY,
            rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
            rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
          };
        });
        if (!hasCollisionOrBrokenSeating) {
          return healedResults;
        }
      }
    }

    const posMap = new Map<string, { x3d: number; y3d: number; z3d: number; rotY: number; rotX: number; rotZ: number }>();

    let mcuIdx = 0;
    let batteryIdx = 0;
    let offboardModuleIdx = 0;
    let consoleOverflowIdx = 0;

    // Track occupied columns per breadboard (0..breadboardCount-1)
    const boardBlockedCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
    const boardTopCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
    const boardBottomCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
    const boardStraddlerCount = [0, 0, 0];

    // Priority-based sorting
    const sortedComps = [...physicalComponents].sort((a, b) => {
      const pA = getComponentPriority(mapCircuitCompTo3DType(a), a);
      const pB = getComponentPriority(mapCircuitCompTo3DType(b), b);
      return pA - pB;
    });

    const isRavineStraddler = (t: string, comp?: CircuitComponent) => {
      const upper = t.toUpperCase();
      if (upper === 'SMD_CHIP_IC') return false;
      const fp = (comp?.footprint || '').toUpperCase();
      const isThtDipIc =
        comp?.packageType !== 'SMD' &&
        (fp.includes('DIP') ||
          upper.endsWith('_IC') ||
          upper === 'MCU_8BIT' ||
          upper === 'MCU_16BIT' ||
          upper === 'MCU_ATMEGA328P' ||
          upper === 'DRIVER_IR2104' ||
          upper.startsWith('LOGIC_') ||
          upper.startsWith('IC_'));
      const isDualRowLora =
        upper.includes('LORA') ||
        (upper === 'SENSOR_TRANSDUCER' &&
          `${comp?.type || ''} ${comp?.footprint || ''} ${comp?.value || ''} ${comp?.label || ''}`.toUpperCase().includes('LORA'));
      return (
        isThtDipIc ||
        isDualRowLora ||
        upper.includes('NANO') ||
        upper.includes('ESP32') ||
        upper.includes('NODEMCU') ||
        upper.includes('ESP8266') ||
        upper.includes('BLUEPILL') ||
        upper.includes('STM32') ||
        upper.includes('PICO') ||
        upper.includes('TIMER_555') ||
        upper.includes('555') ||
        upper.includes('74HC') ||
        upper.includes('DIP') ||
        upper.includes('358') ||
        upper.includes('324') ||
        upper.includes('595') ||
        upper.includes('4017') ||
        upper.includes('2003') ||
        upper.includes('293')
      );
    };

    const getStraddlerPinCount = (t: string, comp?: CircuitComponent): number => {
      if (comp?.pins?.length && comp.pins.length >= 6 && comp.pins.length % 2 === 0) {
        return comp.pins.length;
      }
      const hint = `${t} ${comp?.footprint || ''} ${comp?.templateId || ''} ${comp?.value || ''}`.toUpperCase();
      if (hint.includes('PICO') || hint.includes('BLUEPILL') || hint.includes('STM32')) return 40;
      if (hint.includes('NANO') || hint.includes('ESP32') || hint.includes('NODEMCU') || hint.includes('ESP8266')) return 30;
      const dipM = hint.match(/DIP[-_]?(\d+)/);
      if (dipM) return Number(dipM[1]);
      if (hint.includes('AT89') || hint.includes('8051')) return 40;
      if (hint.includes('ATMEGA328') || hint.includes('DIP_28')) return 28;
      if (hint.includes('595') || hint.includes('4017') || hint.includes('2003') || hint.includes('293')) return 16;
      if (hint.includes('74HC') || hint.includes('324')) return 14;
      return 8;
    };

    const getStraddlerSpan = (t: string, comp?: CircuitComponent): number => {
      return Math.max(4, Math.floor(getStraddlerPinCount(t, comp) / 2));
    };

    // Ideal centered ravine positions across 63 columns
    const STRADDLER_SLOTS = [
      [32],
      [20, 44],
      [14, 32, 50],
    ];

    const straddlerComps = sortedComps.filter((c) => isRavineStraddler(mapCircuitCompTo3DType(c), c));
    const totalStraddlers = straddlerComps.length;
    const straddlersPerBoard = Math.min(3, Math.ceil(totalStraddlers / Math.max(1, breadboardCount)));

    if (!forceAutoLayout) {
      for (const comp of sortedComps) {
        if (comp.x3d !== undefined && comp.y3d !== undefined && comp.z3d !== undefined) {
          const mappedType = mapCircuitCompTo3DType(comp);
          let rotY = typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0));
          let x3d = comp.x3d;
          let y3d = comp.y3d;
          let z3d = comp.z3d;

          if (breadboardCount > 0) {
            const col = Math.round((x3d - START_X) / PITCH_X) + 1;
            const targetBoard = Math.round(-z3d / 60.0);
            if (targetBoard >= 0 && targetBoard < breadboardCount && col >= 1 && col <= 63) {
              const savedOffsets = getComponentPinOffsets(mappedType, comp as unknown as Component3D);
              const isInlineHeaderSaved =
                savedOffsets.length >= 3 &&
                savedOffsets.every((o) => Math.abs(o.z) < 0.3);
              if (isInlineHeaderSaved && Math.abs(Math.sin((rotY * Math.PI) / 180)) > 0.5) {
                rotY = 0;
              }
              const rotYRad = (rotY * Math.PI) / 180;
              const expectedY = computeComponentGroundElevation(mappedType, x3d, z3d, true, rotYRad, breadboardCount, comp as unknown as Component3D);
              const pinsSeated = areAllPinsInBreadboardHoles(mappedType, x3d, z3d, rotYRad, breadboardCount, comp as unknown as Component3D);
              if (!pinsSeated || Math.abs(y3d - expectedY) > 0.5 || rotY !== (typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0)))) {
                const resnapped = snapComponentToSurface(
                  {
                    id: comp.id,
                    type: mappedType,
                    templateId: comp.templateId,
                    footprint: comp.footprint,
                    label: comp.label,
                    value: comp.value,
                    pins: comp.pins,
                    parameters: comp.parameters,
                    x3d,
                    y3d,
                    z3d,
                    rotY,
                  },
                  true,
                  breadboardCount
                );
                x3d = resnapped.x3d;
                y3d = resnapped.y3d;
                z3d = resnapped.z3d;
                rotY = resnapped.rotY ?? rotY;
              }
              const finalCol = Math.round((x3d - START_X) / PITCH_X) + 1;
              const finalBoard = Math.round(-z3d / 60.0);
              if (finalBoard >= 0 && finalBoard < breadboardCount && finalCol >= 1 && finalCol <= 63) {
                if (isRavineStraddler(mappedType, comp)) {
                  boardStraddlerCount[finalBoard]++;
                  const span = getStraddlerSpan(mappedType, comp);
                  const halfSpan = Math.ceil(span / 2);
                  for (let c = Math.max(1, finalCol - halfSpan - 3); c <= Math.min(63, finalCol + halfSpan + 3); c++) {
                    boardBlockedCols[finalBoard].add(c);
                  }
                } else {
                  const maxAbsXSaved = savedOffsets.length > 0 ? Math.max(...savedOffsets.map((o) => Math.abs(o.x))) : 5.08;
                  const halfMargin = Math.max(2, Math.ceil(maxAbsXSaved / PITCH_X) + 1);
                  const isTop = (z3d - (-finalBoard * 60.0)) < 0;
                  const targetCols = isTop ? boardTopCols[finalBoard] : boardBottomCols[finalBoard];
                  for (let oc = finalCol - halfMargin; oc <= finalCol + halfMargin; oc++) {
                    targetCols.add(oc);
                  }
                }
              }
            }
          }

          posMap.set(comp.id, {
            x3d,
            y3d,
            z3d,
            rotY,
            rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
            rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
          });
        }
      }
    }

    for (const comp of sortedComps) {
      if (posMap.has(comp.id)) {
        continue;
      }

      const mappedType = mapCircuitCompTo3DType(comp);
      const priority = getComponentPriority(mappedType, comp);

      // 1. Large Microcontrollers (Priority 5) -> In front of breadboard (z = 65, y = 0)
      if (['ARDUINO_UNO', 'ARDUINO_MEGA'].includes(mappedType) || priority === 5) {
        const x3d = (mcuIdx % 2 === 0 ? 1 : -1) * Math.floor((mcuIdx + 1) / 2) * 85;
        const z3d = 65;
        mcuIdx++;
        posMap.set(comp.id, {
          x3d,
          y3d: computeComponentGroundElevation(mappedType, x3d, z3d, breadboardCount > 0, 0, breadboardCount, comp as unknown as Component3D),
          z3d,
          rotY: 0,
          rotX: 0,
          rotZ: 0,
        });
        continue;
      }

      // 2. Batteries (Priority 4) -> Table surface to the left of breadboard (x <= -95, z = 0, y = 0)
      if (mappedType === 'BATTERY_9V' || priority === 4) {
        const x3d = -95 - batteryIdx * 40;
        const z3d = 0;
        batteryIdx++;
        posMap.set(comp.id, {
          x3d,
          y3d: computeComponentGroundElevation(mappedType, x3d, z3d, breadboardCount > 0, 0, breadboardCount, comp as unknown as Component3D),
          z3d,
          rotY: 0,
          rotX: 0,
          rotZ: 0,
        });
        continue;
      }

      // 3. Large Off-Board Modules / Displays / SMD / Chassis (Priority 3) -> Table surface to the right (x >= 95)
      const isOledComp = String(comp.type || '').toUpperCase().includes('OLED');
      if ((!isOledComp && ['SERVO_SG90', 'ACTUATOR_SERVO_SG90', 'LCD_1602', 'DISPLAY_LCD1602'].includes(mappedType)) || priority === 3) {
        const x3d = 95 + (offboardModuleIdx % 2) * 45;
        const z3d = -35 + Math.floor(offboardModuleIdx / 2) * 45;
        offboardModuleIdx++;
        posMap.set(comp.id, {
          x3d,
          y3d: computeComponentGroundElevation(mappedType, x3d, z3d, breadboardCount > 0, 0, breadboardCount, comp as unknown as Component3D),
          z3d,
          rotY: typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0)),
          rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
          rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
        });
        continue;
      }

      // 4. Breadboard Placement (Priority 1 and Priority 2)
      if (breadboardCount > 0) {
        const compOffsetsPre = getComponentPinOffsets(mappedType, comp as unknown as Component3D);
        if (isRavineStraddler(mappedType, comp)) {
          const span = getStraddlerSpan(mappedType, comp);
          const halfSpan = Math.ceil(span / 2);
          const isStraddlerColClear = (b: number, col: number): boolean => {
            if (col - halfSpan < 2 || col + halfSpan > 62) return false;
            for (let oc = col - halfSpan - 2; oc <= col + halfSpan + 2; oc++) {
              if (boardBlockedCols[b].has(oc) || boardTopCols[b].has(oc) || boardBottomCols[b].has(oc)) {
                return false;
              }
            }
            return true;
          };

          let targetBoard = -1;
          let assignedCol = -1;
          const pattern = STRADDLER_SLOTS[Math.min(2, Math.max(0, straddlersPerBoard - 1))];
          const fallbackCols = Array.from({ length: 57 }, (_, i) => i + 4);
          for (let b = 0; b < breadboardCount; b++) {
            const slotIdx = boardStraddlerCount[b];
            const preferredCols = [
              pattern[slotIdx % pattern.length],
              ...pattern,
              ...fallbackCols,
            ];
            const hitCol = preferredCols.find((col) => isStraddlerColClear(b, col));
            if (hitCol !== undefined) {
              targetBoard = b;
              assignedCol = hitCol;
              break;
            }
          }

          if (targetBoard !== -1 && assignedCol !== -1) {
            boardStraddlerCount[targetBoard]++;
            // Enforce real physical breadboard rules: single-row inline header modules (OLED, MPU6050, DHT, HC-SR04, HC-05, etc.)
            // must span horizontally across distinct vertical 5-hole columns (rotY = 0 or 180), NEVER 90/270 which would short pins in the same strip.
            let rawRotY = typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0));
            const isInlineMultiPinHeader =
              compOffsetsPre.length >= 3 &&
              compOffsetsPre.every((o) => Math.abs(o.z) < 0.3);
            if (isInlineMultiPinHeader && Math.abs(Math.sin((rawRotY * Math.PI) / 180)) > 0.5) {
              rawRotY = 0;
            }
            const rawColX = START_X + (assignedCol - 1) * PITCH_X;
            const rawZ = -targetBoard * 60.0;
            const snapped = snapComponentToSurface(
              {
                id: comp.id,
                type: mappedType,
                templateId: comp.templateId,
                footprint: comp.footprint,
                label: comp.label,
                value: comp.value,
                pins: comp.pins,
                parameters: comp.parameters,
                x3d: rawColX,
                y3d: 8.5,
                z3d: rawZ,
                rotY: rawRotY,
              },
              true,
              breadboardCount
            );

            // Block columns occupied by this IC + minimum 3 empty columns margin on each side
            const finalCenterCol = Math.round((snapped.x3d - START_X) / PITCH_X) + 1;
            const halfSpan = Math.ceil(span / 2);
            for (let c = Math.max(1, finalCenterCol - halfSpan - 3); c <= Math.min(63, finalCenterCol + halfSpan + 3); c++) {
              boardBlockedCols[targetBoard].add(c);
            }

            posMap.set(comp.id, {
              x3d: snapped.x3d,
              y3d: snapped.y3d,
              z3d: snapped.z3d,
              rotY: snapped.rotY ?? rawRotY,
              rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
              rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
            });
            continue;
          }
        } else {
          // Passives & Breadboard Modules: spacious allocation honoring full multi-pin width without overlapping DIPs
          let targetBoard = -1;
          let assignedCol = -1;
          let isTopHalf = true;

          const maxAbsXPre = compOffsetsPre.length > 0 ? Math.max(...compOffsetsPre.map((o) => Math.abs(o.x))) : 5.08;
          const halfColMargin = Math.max(2, Math.ceil(maxAbsXPre / PITCH_X) + 1);

          const CANDIDATE_COLS = [8, 14, 20, 26, 32, 38, 44, 50, 56];
          const ALL_COLS = [...CANDIDATE_COLS, ...Array.from({ length: 57 }, (_, i) => i + 4).filter((c) => !CANDIDATE_COLS.includes(c))];

          const isColClearForPart = (b: number, col: number, tryTop: boolean): boolean => {
            if (col - halfColMargin < 1 || col + halfColMargin > 63) return false;
            const targetCols = tryTop ? boardTopCols[b] : boardBottomCols[b];
            for (let oc = col - halfColMargin; oc <= col + halfColMargin; oc++) {
              if (boardBlockedCols[b].has(oc) || targetCols.has(oc)) {
                return false;
              }
            }
            return true;
          };

          for (let b = 0; b < breadboardCount; b++) {
            const topCount = boardTopCols[b].size;
            const botCount = boardBottomCols[b].size;
            const preferTop = topCount <= botCount;
            const halfOrder = preferTop ? [true, false] : [false, true];

            for (const tryTop of halfOrder) {
              for (const col of ALL_COLS) {
                if (isColClearForPart(b, col, tryTop)) {
                  targetBoard = b;
                  assignedCol = col;
                  isTopHalf = tryTop;
                  break;
                }
              }
              if (targetBoard !== -1) break;
            }
            if (targetBoard !== -1) break;
          }

          if (targetBoard !== -1) {
            const targetCols = isTopHalf ? boardTopCols[targetBoard] : boardBottomCols[targetBoard];
            for (let oc = assignedCol - halfColMargin; oc <= assignedCol + halfColMargin; oc++) {
              targetCols.add(oc);
            }

            // Enforce real physical breadboard rules: single-row inline header modules (OLED, MPU6050, DHT, HC-SR04, HC-05, etc.)
            // must span horizontally across distinct vertical 5-hole columns (rotY = 0 or 180), NEVER 90/270 which would short pins in the same strip.
            let rawRotY = typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0));
            const isInlineMultiPinHeader =
              compOffsetsPre.length >= 3 &&
              compOffsetsPre.every((o) => Math.abs(o.z) < 0.3);
            if (isInlineMultiPinHeader && Math.abs(Math.sin((rawRotY * Math.PI) / 180)) > 0.5) {
              rawRotY = 0;
            }
            const rawColX = START_X + (assignedCol - 1) * PITCH_X;
            const boardCenterZ = -targetBoard * 60.0;
            const rawZ = boardCenterZ + (isTopHalf ? ROW_Z_MAP.C : ROW_Z_MAP.H);
            const snapped = snapComponentToSurface(
              {
                id: comp.id,
                type: mappedType,
                templateId: comp.templateId,
                footprint: comp.footprint,
                label: comp.label,
                value: comp.value,
                pins: comp.pins,
                parameters: comp.parameters,
                x3d: rawColX,
                y3d: 8.5,
                z3d: rawZ,
                rotY: rawRotY,
              },
              true,
              breadboardCount
            );

            posMap.set(comp.id, {
              x3d: snapped.x3d,
              y3d: snapped.y3d,
              z3d: snapped.z3d,
              rotY: snapped.rotY ?? rawRotY,
              rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
              rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
            });
            continue;
          }
        }
      }

      // 5. Open Console Fallback (when all boards reach capacity or breadboardCount === 0)
      const row = Math.floor(consoleOverflowIdx / 3);
      const col = consoleOverflowIdx % 3;
      const x3d = 95 + col * 40;
      const z3d = -35 + row * 45;
      consoleOverflowIdx++;
      const y3d = computeComponentGroundElevation(mappedType, x3d, z3d, false, 0, breadboardCount, comp as unknown as Component3D);

      posMap.set(comp.id, {
        x3d,
        y3d,
        z3d,
        rotY: typeof comp.parameters?.rotY === 'number' ? comp.parameters.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation || 0)),
        rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
        rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
      });
    }

    // Return in original component order
    return physicalComponents.map((comp) => {
      const mappedType = mapCircuitCompTo3DType(comp);
      const pos = posMap.get(comp.id) || {
        x3d: 0,
        y3d: 0,
        z3d: 0,
        rotY: 0,
        rotX: 0,
        rotZ: 0,
      };
      return {
        id: comp.id,
        type: mappedType,
        templateId: comp.templateId,
        footprint: comp.footprint,
        label: comp.label,
        value: comp.value,
        pins: comp.pins,
        parameters: cleanParams(comp.parameters, comp.model3d, comp.footprint, comp.packageType, comp.mirrored, comp.type),
        x3d: pos.x3d,
        y3d: pos.y3d,
        z3d: pos.z3d,
        rotY: pos.rotY,
        rotX: pos.rotX,
        rotZ: pos.rotZ,
      };
    });
  }, [components, breadboardCount]);

  // Forensically synchronize changes made to components externally (e.g. Inspector MCU Physical Representation, Power switch, values, rotation, footprint)
  const prevParentCompsRef = useRef<Map<string, CircuitComponent> | null>(null);
  useEffect(() => {
    const prevParentMap = prevParentCompsRef.current;
    const nextParentMap = new Map(components.map((c) => [c.id, c]));
    prevParentCompsRef.current = nextParentMap;
    if (independentComponents === null) return;
    setIndependentComponents((prev) => {
      if (!prev) return prev;
      let changed = false;
      const next = prev
        .filter((c3d) => {
          const existsInParent = components.some((c) => c.id === c3d.id);
          if (!existsInParent) changed = true;
          return existsInParent;
        })
        .map((c3d) => {
          const matching = components.find((c) => c.id === c3d.id);
          if (!matching) return c3d;

        const prevParent = prevParentMap?.get(c3d.id);
        const parentPosChanged =
          prevParent !== undefined &&
          (matching.x3d !== prevParent.x3d ||
            matching.y3d !== prevParent.y3d ||
            matching.z3d !== prevParent.z3d);

        const mappedType = mapCircuitCompTo3DType(matching);
        const targetRot = matching.rot3d !== undefined ? matching.rot3d : (matching.rotation ?? 0);
        const rotChanged = (c3d.rotY ?? 0) !== targetRot;
        const rotXChanged = (c3d.rotX ?? 0) !== (matching.parameters?.rotX ?? 0);
        const rotZChanged = (c3d.rotZ ?? 0) !== (matching.parameters?.rotZ ?? 0);
        const paramsChanged = JSON.stringify(c3d.parameters || {}) !== JSON.stringify(matching.parameters || {});
        const model3dChanged = c3d.parameters?.model3d !== matching.model3d;
        const footprintChanged = c3d.parameters?.footprint !== matching.footprint;
        const packageChanged = c3d.parameters?.packageType !== matching.packageType;

        if (
          c3d.type !== mappedType ||
          c3d.templateId !== matching.templateId ||
          c3d.footprint !== matching.footprint ||
          c3d.value !== matching.value ||
          c3d.label !== matching.label ||
          paramsChanged ||
          rotChanged ||
          rotXChanged ||
          rotZChanged ||
          model3dChanged ||
          footprintChanged ||
          packageChanged ||
          parentPosChanged
        ) {
          changed = true;
          return {
            ...c3d,
            type: mappedType,
            templateId: matching.templateId,
            footprint: matching.footprint,
            value: matching.value,
            label: matching.label,
            pins: matching.pins,
            ...(parentPosChanged
              ? {
                  x3d: typeof matching.x3d === 'number' ? matching.x3d : c3d.x3d,
                  y3d: typeof matching.y3d === 'number' ? matching.y3d : c3d.y3d,
                  z3d: typeof matching.z3d === 'number' ? matching.z3d : c3d.z3d,
                }
              : {}),
            rotY: targetRot,
            rotX: typeof matching.parameters?.rotX === 'number' ? matching.parameters.rotX : (c3d.rotX || 0),
            rotZ: typeof matching.parameters?.rotZ === 'number' ? matching.parameters.rotZ : (c3d.rotZ || 0),
            parameters: {
              ...(matching.parameters || {}),
              ...(matching.model3d ? { model3d: matching.model3d } : {}),
              ...(matching.footprint ? { footprint: matching.footprint } : {}),
              ...(matching.packageType ? { packageType: matching.packageType } : {}),
              ...(matching.mirrored !== undefined ? { mirrored: matching.mirrored } : {}),
              originalType: matching.type,
            },
          };
        }
        return c3d;
      });

      // Synchronize newly added components from schematic library into active 3D view with spacious collision-free auto-layout
      // Merge existing 3D positions onto `components` first so new additions NEVER collide with user-placed parts on the breadboard
      const prevById = new Map(prev.map((c) => [c.id, c]));
      const newlyAddedRaw = components.filter(
        (c) => c.type !== 'GROUND' && c.type !== 'VCC' && !c.id.toLowerCase().startsWith('gnd') && !prevById.has(c.id)
      );

      if (newlyAddedRaw.length > 0) {
        const mergedInputComps = components.map((c) => {
          const ex = prevById.get(c.id);
          return ex
            ? {
                ...c,
                x3d: ex.x3d,
                y3d: ex.y3d,
                z3d: ex.z3d,
                rot3d: ex.rotY,
              }
            : c;
        });
        const autoAll = schematicTo3DComponents(false, mergedInputComps);
        const autoPosMap = new Map(autoAll.map((c) => [c.id, c]));

        const newlyAdded = newlyAddedRaw.map((comp) => {
          const mapped = mapCircuitCompTo3DType(comp);
          const autoPos = autoPosMap.get(comp.id);
          return {
            id: comp.id,
            type: mapped,
            templateId: comp.templateId,
            footprint: comp.footprint,
            label: comp.label,
            value: comp.value,
            pins: comp.pins,
            parameters: {
              ...(comp.parameters || {}),
              ...(comp.model3d ? { model3d: comp.model3d } : {}),
              ...(comp.footprint ? { footprint: comp.footprint } : {}),
              ...(comp.packageType ? { packageType: comp.packageType } : {}),
              ...(comp.mirrored !== undefined ? { mirrored: comp.mirrored } : {}),
              originalType: comp.type,
            },
            x3d: comp.x3d ?? autoPos?.x3d ?? 0,
            y3d: comp.y3d ?? autoPos?.y3d ?? 8.5,
            z3d: comp.z3d ?? autoPos?.z3d ?? ROW_Z_MAP.H,
            rotY: autoPos ? autoPos.rotY : (comp.rot3d !== undefined ? comp.rot3d : (comp.rotation ?? 0)),
            rotX: typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0,
            rotZ: typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0,
          };
        });

        return [...next, ...newlyAdded];
      }
      return changed ? next : prev;
    });
  }, [components, independentComponents, schematicTo3DComponents]);

  // (Wire reconciliation effect runs cleanly below schematicTo3DWires declaration)

  // Helper: Resolve exact breadboard hole for a component's lead pin (supporting multi-breadboard bb_, bb2_, bb3_)
  const getBreadboardHoleForComponentPin = useCallback((comp: Component3D | null | undefined, pinId: string): string | null => {
    if (!comp || !pinId) return null;
    const isBoard3 = comp.z3d !== undefined && comp.z3d < -90;
    const isBoard2 = comp.z3d !== undefined && comp.z3d < -30 && !isBoard3;
    const boardPrefix = isBoard3 ? 'bb3_' : isBoard2 ? 'bb2_' : 'bb_';
    const boardCenterZ = isBoard3 ? -120.0 : isBoard2 ? -60.0 : 0.0;

    const isDip =
      comp.type === 'TIMER_555' ||
      comp.type === 'DIP_IC' ||
      comp.type === 'DIP_PACKAGE' ||
      comp.type.includes('DIP') ||
      comp.type.includes('555') ||
      comp.type.includes('74HC') ||
      comp.type.includes('358') ||
      comp.type.includes('324') ||
      comp.type.includes('741') ||
      comp.type.includes('393') ||
      comp.type.includes('595') ||
      comp.type.includes('4017') ||
      comp.type.includes('2003') ||
      comp.type.includes('293') ||
      comp.type.includes('ATMEGA') ||
      comp.type.includes('IR2104') ||
      comp.type.startsWith('LOGIC_') ||
      comp.type.startsWith('IC_') ||
      comp.type.endsWith('_IC') ||
      ((comp.type === 'MCU_8BIT' || comp.type === 'MCU_16BIT') &&
        ((comp.footprint || '').toUpperCase().includes('DIP') ||
          (comp.value || '').toUpperCase().includes('AT89') ||
          (comp.label || '').toUpperCase().includes('AT89') ||
          (comp.templateId || '').includes('89s52')));

    if (isDip) {
      return getComponentPinHole(comp, pinId);
    }

    const centerCol = Math.round((comp.x3d - START_X) / PITCH_X) + 1;
    const isTop = (comp.z3d ?? 0) <= boardCenterZ;
    const row = isTop ? 'C' : 'H';
    const rotY = comp.rotY !== undefined ? (((Math.round(comp.rotY) % 360) + 360) % 360) : 0;

    if (comp.type === 'RESISTOR') {
      let colOffset = pinId === '1' ? -2 : 2;
      let rowLetter = row;
      if (rotY === 180) {
        colOffset = -colOffset;
      } else if (rotY === 90) {
        colOffset = 0;
        rowLetter = pinId === '1' ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = 0;
        rowLetter = pinId === '1' ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'CAPACITOR' || comp.type === 'CAPACITOR_ELECTROLYTIC') {
      const isPin1 = pinId === '1' || pinId === '+' || pinId.toLowerCase().includes('pos') || pinId.toLowerCase().includes('anode');
      let colOffset = isPin1 ? -1 : 1;
      let rowLetter = row;
      if (rotY === 180) {
        colOffset = -colOffset;
      } else if (rotY === 90) {
        colOffset = 0;
        rowLetter = isPin1 ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = 0;
        rowLetter = isPin1 ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'INDUCTOR') {
      const isPin1 = pinId === '1' || pinId === 'p1' || pinId.toLowerCase().includes('in');
      let colOffset = isPin1 ? -1 : 1;
      let rowLetter = row;
      if (rotY === 180) {
        colOffset = -colOffset;
      } else if (rotY === 90) {
        colOffset = 0;
        rowLetter = isPin1 ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = 0;
        rowLetter = isPin1 ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'TRANSFORMER') {
      const p = pinId.toLowerCase();
      const isP1 = p === 'p1' || p === '1' || p.includes('pri 1') || p === 'pri1';
      const isP2 = p === 'p2' || p === '2' || p.includes('pri 2') || p === 'pri2';
      const isS1 = p === 's1' || p === '3' || p.includes('sec 1') || p === 'sec1';
      let colOffset = isP1 || isP2 ? -2 : 2;
      let rowLetter = isP1 || isS1 ? 'E' : 'F';
      if (rotY === 180) {
        colOffset = -colOffset;
        rowLetter = rowLetter === 'E' ? 'F' : 'E';
      } else if (rotY === 90) {
        colOffset = rowLetter === 'E' ? -1 : 1;
        rowLetter = isP1 || isP2 ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = rowLetter === 'E' ? 1 : -1;
        rowLetter = isP1 || isP2 ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'CRYSTAL_RESONATOR' || comp.type.includes('CRYSTAL')) {
      const isPin1 = pinId === '1' || pinId.toLowerCase() === 'xtal1';
      let colOffset = isPin1 ? -1 : 1;
      let rowLetter = row;
      if (rotY === 180) colOffset = -colOffset;
      else if (rotY === 90) { colOffset = 0; rowLetter = isPin1 ? 'E' : 'F'; }
      else if (rotY === 270) { colOffset = 0; rowLetter = isPin1 ? 'F' : 'E'; }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'LED') {
      const p = pinId.toLowerCase();
      const isAnode = p === 'anode' || p === 'a' || p === '1' || p === '+';
      let colOffset = isAnode ? -1 : 1;
      let rowLetter = row;
      if (rotY === 180) {
        colOffset = -colOffset;
      } else if (rotY === 90) {
        colOffset = 0;
        rowLetter = isAnode ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = 0;
        rowLetter = isAnode ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'DIODE' || comp.type === 'DIODE_1N4007') {
      const isAnode = pinId === '1' || pinId === 'anode' || pinId === 'a';
      let colOffset = isAnode ? -2 : 2;
      let rowLetter = row;
      if (rotY === 180) {
        colOffset = -colOffset;
      } else if (rotY === 90) {
        colOffset = 0;
        rowLetter = isAnode ? 'E' : 'F';
      } else if (rotY === 270) {
        colOffset = 0;
        rowLetter = isAnode ? 'F' : 'E';
      }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'BRIDGE_RECTIFIER' || comp.type.includes('BRIDGE')) {
      let colOffset = 0;
      let rowLetter = 'E';
      if (pinId === '1' || pinId === '~1') { colOffset = -1; rowLetter = 'E'; }
      else if (pinId === '2' || pinId === '~2') { colOffset = 1; rowLetter = 'E'; }
      else if (pinId === '3' || pinId === '+') { colOffset = 1; rowLetter = 'F'; }
      else if (pinId === '4' || pinId === '-') { colOffset = -1; rowLetter = 'F'; }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'LED_RGB' || comp.type === 'ACTUATOR_RGB_LED' || comp.parameters?.model3d === 'led_rgb_5mm') {
      const p = (pinId || '').trim().toLowerCase();
      let colOffset = 0;
      if (p === 'r' || p === '1' || p === 'red') colOffset = -1;
      else if (p === 'c' || p === 'cc' || p === 'com' || p === 'gnd' || p === '-' || p === '2') colOffset = 0;
      else if (p === 'g' || p === '3' || p === 'green') colOffset = 1;
      else if (p === 'b' || p === '4' || p === 'blue') colOffset = 2;
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (
      comp.type === 'BUZZER_ACTIVE' ||
      comp.type === 'ACTUATOR_BUZZER_ACTIVE' ||
      comp.type === 'BUZZER' ||
      comp.type === 'ACTUATOR_BUZZER_PIEZO' ||
      comp.parameters?.model3d === 'buzzer_active_piezo'
    ) {
      const p = (pinId || '').trim().toLowerCase();
      const isPos = p === '+' || p === '1' || p === 'pos' || p === 'p' || p === 'anode';
      const col = isPos ? centerCol - 1 : centerCol + 1;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (comp.type === 'HC_SR04' || comp.type === 'SENSOR_ULTRASONIC') {
      const p = (pinId || '').trim().toLowerCase();
      let colOffset = 0;
      if (p === 'vcc' || p === '1' || p === '5v') colOffset = -1;
      else if (p === 'trig' || p === '2') colOffset = 0;
      else if (p === 'echo' || p === '3') colOffset = 1;
      else if (p === 'gnd' || p === '4' || p === '-') colOffset = 2;
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (
      comp.type === 'MODULE_BLUETOOTH_HC05' ||
      comp.type === 'BLUETOOTH' ||
      comp.type === 'HC05' ||
      comp.type === 'HC06' ||
      comp.type.includes('BLUETOOTH') ||
      comp.parameters?.model3d === 'module_bluetooth_hc05'
    ) {
      const p = (pinId || '').trim().toLowerCase();
      let colOffset = 0;
      if (p === 'state' || p === '1') colOffset = -2;
      else if (p === 'rxd' || p === 'rx' || p === '2') colOffset = -1;
      else if (p === 'txd' || p === 'tx' || p === '3') colOffset = 0;
      else if (p === 'gnd' || p === '4' || p === '-') colOffset = 1;
      else if (p === 'vcc' || p === '5v' || p === '5' || p === '+') colOffset = 2;
      else if (p === 'en' || p === 'key' || p === '6') colOffset = 3;
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (
      comp.type === 'BJT_NPN' ||
      comp.type === 'BJT_PNP' ||
      comp.type === 'TRANSISTOR_NPN' ||
      comp.type === 'TRANSISTOR_PNP' ||
      comp.type === 'MOSFET_N' ||
      comp.type === 'MOSFET_P' ||
      comp.type === 'JFET_N' ||
      comp.type === 'JFET_P' ||
      comp.type === 'IGBT' ||
      comp.type === 'UJT' ||
      comp.type === 'PUT' ||
      comp.type === 'PHOTOTRANSISTOR' ||
      comp.type === 'TRANSISTOR' ||
      comp.type === 'SCR' ||
      comp.type === 'TRIAC' ||
      comp.type.startsWith('THYRISTOR') ||
      comp.type.startsWith('REGULATOR_')
    ) {
      const p = (pinId || '').trim().toLowerCase();
      let colOffset = 0;
      if (p === 'e' || p === 'emitter' || p === 's' || p === 'source' || p === 'b1' || p === 'a' || p === 'mt1' || p === 'in' || p === '1') colOffset = -1;
      else if (p === 'b' || p === 'base' || p === 'g' || p === 'gate' || p === 'k' || p === 'mt2' || p === 'gnd' || p === '2') colOffset = 0;
      else if (p === 'c' || p === 'collector' || p === 'd' || p === 'drain' || p === 'b2' || p === 'out' || p === '3') colOffset = 1;
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (
      comp.type === 'ZENER_DIODE' ||
      comp.type === 'SCHOTTKY_DIODE' ||
      comp.type === 'DIAC' ||
      comp.type === 'SIDAC' ||
      comp.type === 'FUSIBLE_RESISTOR' ||
      comp.type.startsWith('DIODE_') ||
      comp.type.startsWith('FUSE') ||
      comp.type.startsWith('PPTC') ||
      comp.type.startsWith('MOV') ||
      comp.type.startsWith('TVS') ||
      comp.type.startsWith('ESD') ||
      comp.type.startsWith('INRUSH') ||
      comp.type === 'TCO' ||
      comp.type.startsWith('THERMAL_')
    ) {
      const p = (pinId || '').trim().toLowerCase();
      const isPin1 = p === '1' || p === 'a' || p === 'anode' || p === 'in' || p === 'line';
      let colOffset = isPin1 ? -1 : 1;
      let rowLetter = row;
      if (rotY === 180) colOffset = -colOffset;
      else if (rotY === 90) { colOffset = 0; rowLetter = isPin1 ? 'E' : 'F'; }
      else if (rotY === 270) { colOffset = 0; rowLetter = isPin1 ? 'F' : 'E'; }
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type === 'OPTOCOUPLER' || comp.type === 'SOLID_STATE_RELAY' || comp.type.startsWith('SSR_')) {
      const pNum = parseInt(pinId, 10) || 1;
      const isLeftSide = pNum <= 2 || pinId.toLowerCase().includes('in');
      const isTopRow = pNum === 1 || pNum === 4 || pinId.includes('+');
      const col = centerCol + (isLeftSide ? -1 : 1);
      const rowLetter = isTopRow ? 'E' : 'F';
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${rowLetter}`;
    }

    if (comp.type.startsWith('CONN_') || comp.type.startsWith('HEADER_') || comp.type.startsWith('TERMINAL_')) {
      const pNum = Math.max(1, parseInt(pinId, 10) || 1);
      const col = centerCol + (pNum - 1);
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    if (
      (comp.type.startsWith('SENSOR_') && comp.type !== 'SENSOR_ULTRASONIC' && comp.type !== 'SENSOR_LDR') ||
      String((comp.parameters as Record<string, unknown> | undefined)?.originalType || '').toUpperCase().includes('OLED') ||
      comp.type.includes('OLED') ||
      comp.type.includes('LORA') ||
      comp.type.includes('SX127') ||
      comp.type.startsWith('RF_') ||
      Boolean(comp.templateId)
    ) {
      const rawOrigType = String((comp.parameters as Record<string, unknown> | undefined)?.originalType || comp.type);
      const effType =
        !((comp.parameters as Record<string, unknown> | undefined)?.originalType) &&
        `${comp.type} ${comp.footprint || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase().includes('LORA')
          ? 'MODULE_LORA_SX1278'
          : rawOrigType;
      const meta = resolveComp3DMeta(effType, comp);
      const dynPins = meta ? getDynamicTaxonomyPins3D(effType, meta) : null;
      if (dynPins && dynPins.length > 0) {
        const pLow = pinId.trim().toLowerCase();
        const pinNum = parseInt(pinId, 10);
        const aliasGroup = (s: string): string => {
          if (s === '3.3v' || s === '3v3' || s === 'vdd' || s === '5v' || s === '+5v') return 'vcc';
          if (s === 'ground' || s === 'gnd_1' || s === 'gnd_2' || s === 'gnd_3' || s === '-') return 'gnd';
          if (s === 'sck' || s === 'scl0') return 'scl';
          if (s === 'sda0') return 'sda';
          if (s === 'rst' || s === 'res') return 'reset';
          if (s === 'cs' || s === 'csn' || s === 'ss') return 'nss';
          if (s === 'irq' || s === 'g0' || s === 'dio') return 'dio0';
          return s;
        };
        const pAlias = aliasGroup(pLow);
        const matched =
          dynPins.find((dp) => {
            const did = dp.id.toLowerCase();
            const dlbl = dp.label.toLowerCase();
            return did === pLow || dlbl === pLow || aliasGroup(did) === pAlias || aliasGroup(dlbl) === pAlias;
          }) ||
          (!isNaN(pinNum) && pinNum >= 1 && pinNum <= dynPins.length ? dynPins[pinNum - 1] : undefined);
        if (matched) {
          const rotRad = ((comp.rotY || 0) * Math.PI) / 180;
          const cos = Math.cos(rotRad);
          const sin = Math.sin(rotRad);
          const rx = matched.x * cos + matched.z * sin;
          const rz = -matched.x * sin + matched.z * cos;
          const col = Math.max(1, Math.min(63, Math.round((comp.x3d + rx - START_X) / PITCH_X) + 1));
          const wzRel = (comp.z3d ?? 0) + rz - boardCenterZ;
          const rowLetter =
            Math.abs(matched.z) < 0.25 && rotY % 180 === 0
              ? row
              : wzRel < -12.7
              ? 'A'
              : wzRel < -10.16
              ? 'B'
              : wzRel < -7.62
              ? 'C'
              : wzRel < -5.08
              ? 'D'
              : wzRel < 0
              ? 'E'
              : wzRel < 5.08
              ? 'F'
              : wzRel < 7.62
              ? 'G'
              : wzRel < 10.16
              ? 'H'
              : wzRel < 12.7
              ? 'I'
              : 'J';
          return `${boardPrefix}col_${col}_${rowLetter}`;
        }
      }
      const p = (pinId || '').trim().toLowerCase();
      let colOffset = 0;
      if (p === '1' || p === 'vcc' || p === '+') colOffset = -1;
      else if (p === '2' || p === 'gnd' || p === '-') colOffset = 0;
      else colOffset = 1;
      const col = centerCol + colOffset;
      return `${boardPrefix}col_${Math.max(1, Math.min(63, col))}_${row}`;
    }

    return `${boardPrefix}col_${Math.max(1, Math.min(63, centerCol))}_${row}`;
  }, []);

  // Authentic Breadboard Power Rail Routing & Strict Zero-Shared-Holes Allocation
  const schematicTo3DWires = useCallback((srcWires: CircuitWire[] = wires, srcComps: CircuitComponent[] = components, srcComps3d?: Component3D[]): Wire3D[] => {
    const comps3d = srcComps3d ?? (independentComponents !== null ? independentComponents : schematicTo3DComponents(false, srcComps));
    const lookupBoardHoleById = (holeId?: string): BreadboardHole3D | null => {
      if (!holeId) return null;
      const normHoleId = holeId.replace('rail_bot_', 'rail_bottom_');
      const isB3 = normHoleId.startsWith('bb3_');
      const isB2 = normHoleId.startsWith('bb2_');
      if (isB3 && breadboardCount < 3) return null;
      if (isB2 && breadboardCount < 2) return null;
      const baseId = (isB2 || isB3) ? `bb_${normHoleId.slice(4)}` : normHoleId;
      const base = HOLE_BY_ID.get(baseId);
      if (!base) return null;
      const offsetZ = isB3 ? -120.0 : isB2 ? -60.0 : 0.0;
      const tgPrefix = isB3 ? 'bb3_' : isB2 ? 'bb2_' : 'bb_';
      return (isB2 || isB3)
        ? {
            ...base,
            id: normHoleId,
            z: base.z + offsetZ,
            tieGroup: `${tgPrefix}${base.tieGroup.slice(3)}`,
          }
        : base;
    };
    const isComponentSeatedOnBreadboard = (comp?: Component3D): boolean => {
      if (!comp) return false;
      const customPinHoles = (comp as { pinHoles?: Record<string, string> }).pinHoles ||
        ((comp.parameters as Record<string, unknown> | undefined)?.pinHoles as Record<string, string> | undefined);
      if (customPinHoles && Object.keys(customPinHoles).length > 0) return true;
      const t = String((comp.parameters as Record<string, unknown> | undefined)?.originalType || comp.type || '').toUpperCase();
      if (
        t === 'ARDUINO_UNO' ||
        t === 'ARDUINO_MEGA' ||
        t === 'BATTERY_9V' ||
        t === 'BATTERY' ||
        t === 'SERVO_SG90' ||
        t === 'ACTUATOR_SERVO_SG90' ||
        t === 'LCD_1602' ||
        t === 'DISPLAY_LCD1602'
      ) {
        return false;
      }
      if (breadboardCount <= 0) return false;
      if (comp.y3d !== undefined && comp.y3d < 4.0) return false;
      const bx = comp.x3d ?? 0;
      const bz = comp.z3d ?? 0;
      if (Math.abs(bx) > 83) return false;
      const onB1 = Math.abs(bz) <= 27;
      const onB2 = breadboardCount >= 2 && Math.abs(bz + 60) <= 27;
      const onB3 = breadboardCount >= 3 && Math.abs(bz + 120) <= 27;
      return onB1 || onB2 || onB3;
    };
    if (srcWires.length === 0) {
      if (uncommittedWires3dCache.size === 0) return [];
      const attachedTgs = new Set<string>();
      for (const c3d of comps3d) {
        if (!isComponentSeatedOnBreadboard(c3d)) continue;
        const effType = String((c3d.parameters as Record<string, unknown> | undefined)?.originalType || c3d.type);
        const entry = c3d.templateId ? getTaxonomyEntryById(c3d.templateId) : undefined;
        const meta = resolveComp3DMeta(effType, c3d);
        const pinIds = Array.from(
          new Set([
            ...(c3d.pins?.map((p) => p.id) || []),
            ...(entry?.pins?.map((p) => p.id) || []),
            ...(meta?.pins?.map((p) => p.id) || []),
            '1', '2', '3', '4', 'a', 'k', 'r', 'g', 'b', 'c', 'cc', '+', '-',
          ])
        );
        for (const p of pinIds) {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId && lookupBoardHoleById(holeId)) {
            const tg = getHoleTieGroup(holeId);
            if (tg) attachedTgs.add(tg);
          }
        }
      }
      const staged: Wire3D[] = [];
      for (const [wId, cw] of Array.from(uncommittedWires3dCache.entries())) {
        const fromIsBb = cw.fromPin.compId === 'breadboard' || cw.fromPin.compId.startsWith('breadboard');
        const toIsBb = cw.toPin.compId === 'breadboard' || cw.toPin.compId.startsWith('breadboard');
        const fromValid = fromIsBb ? Boolean(lookupBoardHoleById(cw.fromPin.pinId)) : comps3d.some((c) => c.id === cw.fromPin.compId);
        const toValid = toIsBb ? Boolean(lookupBoardHoleById(cw.toPin.pinId)) : comps3d.some((c) => c.id === cw.toPin.compId);
        if (!fromValid || !toValid) {
          uncommittedWires3dCache.delete(wId);
          continue;
        }
        if (fromIsBb && toIsBb) {
          const tgA = getHoleTieGroup(cw.fromPin.pinId);
          const tgB = getHoleTieGroup(cw.toPin.pinId);
          if ((!tgA || !attachedTgs.has(tgA)) && (!tgB || !attachedTgs.has(tgB))) {
            uncommittedWires3dCache.delete(wId);
            continue;
          }
        }
        staged.push(cw);
      }
      return staged;
    }

    const battery = srcComps.find(
      (c) => c.type === 'BATTERY' || c.type === 'BATTERY_9V' || c.id.toLowerCase().startsWith('bat')
    );
    const gndCompIds = new Set(
      srcComps
        .filter((c) => c.type === 'GROUND' || c.id.toLowerCase().startsWith('gnd'))
        .map((c) => c.id)
    );

    const outWires: Wire3D[] = [];
    const seen3dPairs = new Set<string>();
    const occupancy = new BreadboardOccupancyMap();

    // PHASE 1: Reserve exact hole coordinates for ALL component leads actually seated on the breadboard
    for (const c3d of comps3d) {
      if (!isComponentSeatedOnBreadboard(c3d)) continue;

      if (c3d.type.includes('16') || c3d.type.includes('595') || c3d.type.includes('4017') || c3d.type.includes('2003') || c3d.type.includes('293')) {
        for (let p = 1; p <= 16; p++) {
          const holeId = getBreadboardHoleForComponentPin(c3d, String(p));
          if (holeId) {
            occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: String(p) });
          }
        }
      } else if (c3d.type.includes('74HC') || c3d.type.includes('DIP14') || c3d.type.includes('DIP_14') || c3d.type.includes('324')) {
        for (let p = 1; p <= 14; p++) {
          const holeId = getBreadboardHoleForComponentPin(c3d, String(p));
          if (holeId) {
            occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: String(p) });
          }
        }
      } else if (
        c3d.type === 'TIMER_555' ||
        c3d.type === 'DIP_IC' ||
        c3d.type === 'DIP_PACKAGE' ||
        c3d.type.includes('358') ||
        c3d.type.includes('DIP') ||
        ((c3d.type === 'MCU_8BIT' || c3d.type === 'MCU_16BIT') &&
          ((c3d.footprint || '').toUpperCase().includes('DIP') ||
            (c3d.value || '').toUpperCase().includes('AT89') ||
            (c3d.label || '').toUpperCase().includes('AT89') ||
            (c3d.templateId || '').includes('89s52')))
      ) {
        const effDipType = String((c3d.parameters as Record<string, unknown> | undefined)?.originalType || c3d.type);
        const dipMeta = resolveComp3DMeta(effDipType, c3d);
        const dipHint = `${c3d.type} ${c3d.footprint || ''} ${c3d.templateId || ''} ${c3d.value || ''}`.toUpperCase();
        const dipCount =
          c3d.pins?.length ||
          dipMeta?.pins?.length ||
          (/AT89|89S52|8051|DIP[-_]?40/.test(dipHint) ? 40 : /ATMEGA328|DIP[-_]?28/.test(dipHint) ? 28 : 8);
        for (let p = 1; p <= dipCount; p++) {
          const holeId = getBreadboardHoleForComponentPin(c3d, String(p));
          if (holeId) {
            occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: String(p) });
          }
        }
      } else if (c3d.type === 'RESISTOR') {
        ['1', '2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'CAPACITOR' || c3d.type === 'CAPACITOR_ELECTROLYTIC') {
        ['1', '2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'INDUCTOR') {
        ['1', '2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'TRANSFORMER') {
        const tTax = c3d.templateId ? getTaxonomyEntryById(c3d.templateId) : undefined;
        const pList = tTax?.pins?.map((p) => p.id) || ['1', '2', '3', '4'];
        pList.forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'LED') {
        ['anode', 'cathode'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'LED_RGB' || c3d.type === 'ACTUATOR_RGB_LED' || c3d.parameters?.model3d === 'led_rgb_5mm') {
        ['r', 'cc', 'g', 'b'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (
        c3d.type === 'BUZZER_ACTIVE' ||
        c3d.type === 'ACTUATOR_BUZZER_ACTIVE' ||
        c3d.type === 'BUZZER' ||
        c3d.type === 'ACTUATOR_BUZZER_PIEZO' ||
        c3d.parameters?.model3d === 'buzzer_active_piezo'
      ) {
        ['+', '-'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'HC_SR04' || c3d.type === 'SENSOR_ULTRASONIC') {
        ['vcc', 'trig', 'echo', 'gnd'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (
        c3d.type === 'MODULE_BLUETOOTH_HC05' ||
        c3d.type === 'BLUETOOTH' ||
        c3d.type === 'HC05' ||
        c3d.type.includes('BLUETOOTH') ||
        c3d.parameters?.model3d === 'module_bluetooth_hc05'
      ) {
        ['state', 'rxd', 'txd', 'gnd', 'vcc', 'en'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'DIODE' || c3d.type === 'DIODE_1N4007') {
        ['1', '2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (c3d.type === 'BRIDGE_RECTIFIER' || c3d.type.includes('BRIDGE')) {
        ['1', '2', '3', '4'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (
        c3d.type === 'BJT_NPN' ||
        c3d.type === 'BJT_PNP' ||
        c3d.type === 'TRANSISTOR_NPN' ||
        c3d.type === 'TRANSISTOR_PNP' ||
        c3d.type === 'MOSFET_N' ||
        c3d.type === 'MOSFET_P' ||
        c3d.type === 'JFET_N' ||
        c3d.type === 'JFET_P' ||
        c3d.type === 'IGBT' ||
        c3d.type === 'UJT' ||
        c3d.type === 'PUT' ||
        c3d.type === 'PHOTOTRANSISTOR' ||
        c3d.type === 'TRANSISTOR' ||
        c3d.type === 'SCR' ||
        c3d.type === 'TRIAC' ||
        c3d.type.startsWith('THYRISTOR') ||
        c3d.type.startsWith('REGULATOR_')
      ) {
        ['1', '2', '3', 'e', 'b', 'c', 's', 'g', 'd', 'a', 'k', 'mt1', 'mt2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (
        c3d.type === 'ZENER_DIODE' ||
        c3d.type === 'SCHOTTKY_DIODE' ||
        c3d.type === 'DIAC' ||
        c3d.type === 'SIDAC' ||
        c3d.type === 'FUSIBLE_RESISTOR' ||
        c3d.type.startsWith('DIODE_') ||
        c3d.type.startsWith('FUSE') ||
        c3d.type.startsWith('PPTC') ||
        c3d.type.startsWith('MOV') ||
        c3d.type.startsWith('TVS') ||
        c3d.type.startsWith('ESD') ||
        c3d.type.startsWith('INRUSH') ||
        c3d.type === 'TCO' ||
        c3d.type.startsWith('THERMAL_')
      ) {
        ['1', '2'].forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      } else if (
        c3d.type === 'OPTOCOUPLER' ||
        c3d.type === 'SOLID_STATE_RELAY' ||
        c3d.type.startsWith('SSR_') ||
        c3d.type.startsWith('CONN_') ||
        c3d.type.startsWith('HEADER_') ||
        c3d.type.startsWith('TERMINAL_') ||
        c3d.type.includes('LORA') ||
        c3d.type.includes('SX127') ||
        c3d.type.startsWith('RF_') ||
        String((c3d.parameters as Record<string, unknown> | undefined)?.originalType || '').toUpperCase().includes('OLED') ||
        c3d.type.includes('OLED') ||
        Boolean(c3d.templateId) ||
        (c3d.type.startsWith('SENSOR_') && c3d.type !== 'SENSOR_ULTRASONIC' && c3d.type !== 'SENSOR_LDR')
      ) {
        const effType = String((c3d.parameters as Record<string, unknown> | undefined)?.originalType || c3d.type);
        const entry = c3d.templateId ? getTaxonomyEntryById(c3d.templateId) : undefined;
        const meta = resolveComp3DMeta(effType, c3d);
        const pinIds =
          c3d.pins?.map((p) => p.id) ||
          entry?.pins?.map((p) => p.id) ||
          meta?.pins?.map((p) => p.id) ||
          ['1', '2', '3', '4'];
        pinIds.forEach((p) => {
          const holeId = getBreadboardHoleForComponentPin(c3d, p);
          if (holeId) occupancy.occupy(holeId, { type: 'component_pin', ownerId: c3d.id, pinId: p });
        });
      }
    }

    // Helper to determine if a component attaches wires directly to its pins rather than via breadboard spring clips
    const isDirectWireComponent = (comp?: Component3D) => {
      if (!comp) return false;
      return !isComponentSeatedOnBreadboard(comp);
    };

    const normalizePinIdForComponent = (comp: Component3D, pin: string) => {
      const t = (comp.type || '').toUpperCase();
      if (t === 'HC_SR04' || t === 'SENSOR_ULTRASONIC') {
        const p = (pin || '').trim().toUpperCase();
        if (p === '1' || p === 'VCC' || p === '5V') return 'VCC';
        if (p === '2' || p === 'TRIG' || p === 'TRIGGER') return 'TRIG';
        if (p === '3' || p === 'ECHO') return 'ECHO';
        if (p === '4' || p === 'GND' || p === 'GROUND' || p === '-') return 'GND';
        return p;
      }
      return pin;
    };

    class NetUnionFind {
      private parent = new Map<string, string>();
      find(x: string): string {
        if (!this.parent.has(x)) this.parent.set(x, x);
        if (this.parent.get(x) !== x) {
          this.parent.set(x, this.find(this.parent.get(x)!));
        }
        return this.parent.get(x)!;
      }
      union(x: string, y: string) {
        const rx = this.find(x);
        const ry = this.find(y);
        if (rx !== ry) this.parent.set(rx, ry);
      }
      connected(x: string, y: string): boolean {
        return this.find(x) === this.find(y);
      }
    }

    const uf = new NetUnionFind();

    const getPinKey = (compId: string, pinId: string): string => {
      if (gndCompIds.has(compId)) return '__GLOBAL_GND__';
      if (battery && compId === battery.id) {
        const p = (pinId || '').trim().toLowerCase();
        if (p === '-' || p === 'n') return '__GLOBAL_GND__';
        if (p === '+' || p === 'p') return '__GLOBAL_VCC__';
      }
      const comp = comps3d.find((c) => c.id === compId);
      const normPin = comp ? normalizePinIdForComponent(comp, pinId) : pinId;
      const pUpper = normPin.trim().toUpperCase();
      if (pUpper === 'GND' || pUpper === 'GROUND' || pUpper.startsWith('GND')) {
        return `${compId}:GND`;
      }
      return `${compId}:${normPin}`;
    };

    const connectedCompIds = new Set<string>();
    srcWires.forEach((w) => {
      connectedCompIds.add(w.fromCompId);
      connectedCompIds.add(w.toCompId);
    });
    const isBatPosPinId = (pid: string) => ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').toLowerCase());
    const isBatNegPinId = (pid: string) => ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').toLowerCase());
    const batPosWireIds = battery
      ? srcWires
          .filter(
            (w) =>
              (w.fromCompId === battery.id && isBatPosPinId(w.fromPinId)) ||
              (w.toCompId === battery.id && isBatPosPinId(w.toPinId))
          )
          .map((w) => w.id)
      : [];
    const batNegWireIds = battery
      ? srcWires
          .filter(
            (w) =>
              (w.fromCompId === battery.id && isBatNegPinId(w.fromPinId)) ||
              (w.toCompId === battery.id && isBatNegPinId(w.toPinId))
          )
          .map((w) => w.id)
      : [];
    const batPosConnected = batPosWireIds.length > 0;
    const batNegConnected = batNegWireIds.length > 0;
    const batteryIsConnected = Boolean(battery && connectedCompIds.has(battery.id));

    gndCompIds.forEach((gndId) => {
      uf.union('__GLOBAL_GND__', `${gndId}:1`);
    });

    if (battery && batNegConnected) {
      uf.union('__GLOBAL_GND__', `${battery.id}:-`);
    }
    if (battery && batPosConnected) {
      uf.union('__GLOBAL_VCC__', `${battery.id}:+`);
    }

    srcWires.forEach((w) => {
      const k1 = getPinKey(w.fromCompId, w.fromPinId);
      const k2 = getPinKey(w.toCompId, w.toPinId);
      uf.union(k1, k2);
      if (w.tappedWireId) {
        const parent = srcWires.find((sw) => sw.id === w.tappedWireId);
        if (parent) {
          const kp = getPinKey(parent.fromCompId, parent.fromPinId);
          uf.union(k1, kp);
        }
      }
    });

    const gndRoot = uf.find('__GLOBAL_GND__');
    const vccRoot = uf.find('__GLOBAL_VCC__');

    let needsPosRailBridge = false;
    let needsNegRailBridge = false;

    if (battery && (batPosConnected || batNegConnected)) {
      let hasTopPos = true;
      let hasBottomPos = false;
      let hasTopNeg = true;
      let hasBottomNeg = false;

      for (const comp of comps3d) {
        if (isDirectWireComponent(comp)) continue;
        const schComp = srcComps.find((sc) => sc.id === comp.id);
        const pinIds = schComp?.pins?.map((p) => p.id) || ['1', '2', 'a', 'k', 'anode', 'cathode'];
        for (const pid of pinIds) {
          const k = getPinKey(comp.id, pid);
          const root = uf.find(k);
          if (root === vccRoot || root === gndRoot) {
            const h = getBreadboardHoleForComponentPin(comp, pid);
            if (h) {
              const isTop = h.includes('_top_') || h.match(/_[A-Ea-e]$/) !== null || h.includes('_top');
              const isBot = h.includes('_bottom_') || h.match(/_[F-Jf-j]$/) !== null || h.includes('_bottom');
              if (root === vccRoot) {
                if (isTop) hasTopPos = true;
                if (isBot) hasBottomPos = true;
              }
              if (root === gndRoot) {
                if (isTop) hasTopNeg = true;
                if (isBot) hasBottomNeg = true;
              }
            }
          }
        }
      }

      needsPosRailBridge = batPosConnected && hasTopPos && hasBottomPos;
      needsNegRailBridge = batNegConnected && hasTopNeg && hasBottomNeg;
    }

    // PHASE 2: Route Power Rails & Zero-Collision Jumper Wires
    const SIGNAL_COLORS = ['#3B82F6', '#10B981', '#EAB308', '#F97316'];
    let sigColorIdx = 0;
    const nextSourceMap = new Map<string, string[]>();

    // 1. Battery Connections to Top Rails at Col 1 ONLY if specific battery terminal has wires in circuit
    if (battery && batPosConnected) {
      const batPosHole = 'bb_rail_top_pos_1';
      const batPosWireId = `wire_bat_pos_${battery.id}`;
      occupancy.occupy(batPosHole, { type: 'wire_end', ownerId: battery.id });

      outWires.push({
        id: batPosWireId,
        fromPin: { compId: battery.id, pinId: '+' },
        toPin: { compId: 'breadboard', pinId: batPosHole },
        color: '#EF4444',
      });
      nextSourceMap.set(batPosWireId, batPosWireIds);
    }

    if (battery && batNegConnected) {
      const batNegHole = 'bb_rail_top_neg_1';
      const batNegWireId = `wire_bat_neg_${battery.id}`;
      occupancy.occupy(batNegHole, { type: 'wire_end', ownerId: battery.id });

      outWires.push({
        id: batNegWireId,
        fromPin: { compId: battery.id, pinId: '-' },
        toPin: { compId: 'breadboard', pinId: batNegHole },
        color: '#1E293B',
      });
      nextSourceMap.set(batNegWireId, batNegWireIds);
    }

    // 2. Power Rail Bridges connecting Top <-> Bottom Rails ONLY if components on BOTH top and bottom rails connect
    if (needsPosRailBridge) {
      const bridgePosLeft = 'bb_rail_top_pos_2';
      const bridgePosLeftBot = 'bb_rail_bottom_pos_2';
      occupancy.occupy(bridgePosLeft, { type: 'wire_end', ownerId: 'rail_bridge_pos_l' });
      occupancy.occupy(bridgePosLeftBot, { type: 'wire_end', ownerId: 'rail_bridge_pos_l' });
      outWires.push({
        id: 'wire_rail_bridge_pos_left',
        fromPin: { compId: 'breadboard', pinId: bridgePosLeft },
        toPin: { compId: 'breadboard', pinId: bridgePosLeftBot },
        color: '#EF4444',
      });
    }

    if (needsNegRailBridge) {
      const bridgeNegLeft = 'bb_rail_top_neg_2';
      const bridgeNegLeftBot = 'bb_rail_bottom_neg_2';
      occupancy.occupy(bridgeNegLeft, { type: 'wire_end', ownerId: 'rail_bridge_neg_l' });
      occupancy.occupy(bridgeNegLeftBot, { type: 'wire_end', ownerId: 'rail_bridge_neg_l' });
      outWires.push({
        id: 'wire_rail_bridge_neg_left',
        fromPin: { compId: 'breadboard', pinId: bridgeNegLeft },
        toPin: { compId: 'breadboard', pinId: bridgeNegLeftBot },
        color: '#1E293B',
      });
    }

    // Inter-Breadboard Power Rail Bridges when breadboardCount >= 2 AND battery is connected
    if (breadboardCount >= 2 && batteryIsConnected) {
      let b2HasPos = false;
      let b2HasNeg = false;
      for (const comp of comps3d) {
        if (isDirectWireComponent(comp)) continue;
        const schComp = srcComps.find((sc) => sc.id === comp.id);
        const pinIds = schComp?.pins?.map((p) => p.id) || ['1', '2', 'a', 'k', 'anode', 'cathode'];
        for (const pid of pinIds) {
          const k = getPinKey(comp.id, pid);
          const root = uf.find(k);
          if (root === vccRoot || root === gndRoot) {
            const h = getBreadboardHoleForComponentPin(comp, pid);
            if (h && h.startsWith('bb2_')) {
              if (root === vccRoot) b2HasPos = true;
              if (root === gndRoot) b2HasNeg = true;
            }
          }
        }
      }

      if (b2HasPos && batPosConnected) {
        const b1PosLeft = 'bb_rail_top_pos_4';
        const b2PosLeft = 'bb2_rail_bottom_pos_4';
        occupancy.occupy(b1PosLeft, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_pos_l' });
        occupancy.occupy(b2PosLeft, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_pos_l' });
        outWires.push({
          id: 'wire_bb1_bb2_rail_pos_left',
          fromPin: { compId: 'breadboard', pinId: b1PosLeft },
          toPin: { compId: 'breadboard', pinId: b2PosLeft },
          color: '#EF4444',
        });

        const b1PosRight = 'bb_rail_top_pos_48';
        const b2PosRight = 'bb2_rail_bottom_pos_48';
        occupancy.occupy(b1PosRight, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_pos_r' });
        occupancy.occupy(b2PosRight, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_pos_r' });
        outWires.push({
          id: 'wire_bb1_bb2_rail_pos_right',
          fromPin: { compId: 'breadboard', pinId: b1PosRight },
          toPin: { compId: 'breadboard', pinId: b2PosRight },
          color: '#EF4444',
        });
      }

      if (b2HasNeg && batNegConnected) {
        const b1NegLeft = 'bb_rail_top_neg_4';
        const b2NegLeft = 'bb2_rail_bottom_neg_4';
        occupancy.occupy(b1NegLeft, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_neg_l' });
        occupancy.occupy(b2NegLeft, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_neg_l' });
        outWires.push({
          id: 'wire_bb1_bb2_rail_neg_left',
          fromPin: { compId: 'breadboard', pinId: b1NegLeft },
          toPin: { compId: 'breadboard', pinId: b2NegLeft },
          color: '#1E293B',
        });

        const b1NegRight = 'bb_rail_top_neg_48';
        const b2NegRight = 'bb2_rail_bottom_neg_48';
        occupancy.occupy(b1NegRight, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_neg_r' });
        occupancy.occupy(b2NegRight, { type: 'wire_end', ownerId: 'bb1_bb2_rail_bridge_neg_r' });
        outWires.push({
          id: 'wire_bb1_bb2_rail_neg_right',
          fromPin: { compId: 'breadboard', pinId: b1NegRight },
          toPin: { compId: 'breadboard', pinId: b2NegRight },
          color: '#1E293B',
        });
      }
    }

    if (breadboardCount >= 3 && batteryIsConnected) {
      let b3HasPos = false;
      let b3HasNeg = false;
      for (const comp of comps3d) {
        if (isDirectWireComponent(comp)) continue;
        const schComp = srcComps.find((sc) => sc.id === comp.id);
        const pinIds = schComp?.pins?.map((p) => p.id) || ['1', '2', 'a', 'k', 'anode', 'cathode'];
        for (const pid of pinIds) {
          const k = getPinKey(comp.id, pid);
          const root = uf.find(k);
          if (root === vccRoot || root === gndRoot) {
            const h = getBreadboardHoleForComponentPin(comp, pid);
            if (h && h.startsWith('bb3_')) {
              if (root === vccRoot) b3HasPos = true;
              if (root === gndRoot) b3HasNeg = true;
            }
          }
        }
      }

      if (b3HasPos && batPosConnected) {
        // Connect Board 2 Top Rails <-> Board 3 Bottom Rails
        const b2PosLeft = 'bb2_rail_top_pos_4';
        const b3PosLeft = 'bb3_rail_bottom_pos_4';
        occupancy.occupy(b2PosLeft, { type: 'wire_end', ownerId: 'bb2_bb3_rail_bridge_pos_l' });
        occupancy.occupy(b3PosLeft, { type: 'wire_end', ownerId: 'bb2_bb3_rail_bridge_pos_l' });
        outWires.push({
          id: 'wire_bb2_bb3_rail_pos_left',
          fromPin: { compId: 'breadboard', pinId: b2PosLeft },
          toPin: { compId: 'breadboard', pinId: b3PosLeft },
          color: '#EF4444',
        });
      }

      if (b3HasNeg && batNegConnected) {
        const b2NegLeft = 'bb2_rail_top_neg_4';
        const b3NegLeft = 'bb3_rail_bottom_neg_4';
        occupancy.occupy(b2NegLeft, { type: 'wire_end', ownerId: 'bb2_bb3_rail_bridge_neg_l' });
        occupancy.occupy(b3NegLeft, { type: 'wire_end', ownerId: 'bb2_bb3_rail_bridge_neg_l' });
        outWires.push({
          id: 'wire_bb2_bb3_rail_neg_left',
          fromPin: { compId: 'breadboard', pinId: b2NegLeft },
          toPin: { compId: 'breadboard', pinId: b3NegLeft },
          color: '#1E293B',
        });
      }
    }

    // 3. Circuit Jumper Wires & Power Drops via True Net-Based Minimum Spanning Tree (MST)

    interface CircuitPinRef {
      compId: string;
      pinId: string;
      rawPinId: string;
      netKey: string;
      comp: Component3D;
    }

    const pinRefs: CircuitPinRef[] = [];
    const seenPins = new Set<string>();

    const registerPin = (compId: string, pinId: string) => {
      if (gndCompIds.has(compId)) return;
      if (battery && compId === battery.id) return;
      const comp = comps3d.find((c) => c.id === compId);
      if (!comp) return;
      const normPin = normalizePinIdForComponent(comp, pinId);
      const key = `${compId}:${normPin}`;
      if (seenPins.has(key)) return;
      seenPins.add(key);
      pinRefs.push({
        compId,
        pinId: normPin,
        rawPinId: pinId,
        netKey: getPinKey(compId, pinId),
        comp,
      });
    };

    srcWires.forEach((w) => {
      registerPin(w.fromCompId, w.fromPinId);
      registerPin(w.toCompId, w.toPinId);
    });

    const netsByRoot = new Map<string, CircuitPinRef[]>();
    pinRefs.forEach((ref) => {
      const root = uf.find(ref.netKey);
      if (!netsByRoot.has(root)) netsByRoot.set(root, []);
      netsByRoot.get(root)!.push(ref);
    });

    const getTgCoord = (tg: string) => {
      let col = 25;
      const m = tg.match(/col_(\d+)/);
      if (m) col = parseInt(m[1], 10);
      const x = START_X + (Math.max(1, Math.min(63, col)) - 1) * PITCH_X;
      const isTop = tg.includes('top');
      let z = isTop ? -8.0 : 8.0;
      if (tg.startsWith('bb3_')) z -= 120.0;
      else if (tg.startsWith('bb2_')) z -= 60.0;
      return { x, z };
    };

    const pickPreferredOrFreeTgHole = (netWires: CircuitWire[], tg: string): BreadboardHole3D | null => {
      for (const sw of netWires) {
        for (const hId of [sw.fromHole3d, sw.toHole3d]) {
          if (!hId || occupancy.isOccupied(hId)) continue;
          const h = lookupBoardHoleById(hId);
          if (h && h.tieGroup === tg) return h;
        }
      }
      return occupancy.findFreeHoleInTieGroup(tg);
    };

    const pickPreferredOrFreeRailHole = (
      netWires: CircuitWire[],
      col: number,
      railType: 'rail_top_pos' | 'rail_top_neg' | 'rail_bottom_pos' | 'rail_bottom_neg',
      boardPrefix: string
    ): BreadboardHole3D | null => {
      const clampedCol = Math.max(1, Math.min(63, col));
      const targetColX = lookupBoardHoleById(`${boardPrefix}col_${clampedCol}_E`)?.x;
      for (const sw of netWires) {
        for (const hId of [sw.fromHole3d, sw.toHole3d]) {
          if (!hId || occupancy.isOccupied(hId)) continue;
          const h = lookupBoardHoleById(hId);
          const hPrefix = hId.startsWith('bb3_') ? 'bb3_' : hId.startsWith('bb2_') ? 'bb2_' : 'bb_';
          const hCol = typeof h?.column === 'number'
            ? h.column
            : (targetColX !== undefined && h ? clampedCol + Math.round((h.x - targetColX) / 2.54) : col);
          if (h && h.section === railType && hPrefix === boardPrefix && Math.abs(hCol - col) <= 8) return h;
        }
      }
      return occupancy.findFreeRailHole(col, railType, boardPrefix);
    };

    netsByRoot.forEach((netPins, root) => {
      const isGndNet = Boolean(battery && batNegConnected && root === gndRoot);
      const isPosNet = Boolean(battery && batPosConnected && root === vccRoot);
      const powerNetWires = (isGndNet || isPosNet)
        ? srcWires.filter((sw) => {
            const k1 = getPinKey(sw.fromCompId, sw.fromPinId);
            const k2 = getPinKey(sw.toCompId, sw.toPinId);
            return uf.find(k1) === root || uf.find(k2) === root;
          })
        : [];

      // Collect unique breadboard tieGroups and MCU leaves for this net
      const tieGroupSet = new Set<string>();
      const mcuLeaves: CircuitPinRef[] = [];

      netPins.forEach((ref) => {
        if (isDirectWireComponent(ref.comp)) {
          mcuLeaves.push(ref);
        } else {
          const compHole = getBreadboardHoleForComponentPin(ref.comp, ref.rawPinId);
          const tg = compHole ? getTieGroupForHole(compHole) : undefined;
          if (tg) {
            tieGroupSet.add(tg);
          }
        }
      });

      const uniqueTieGroups = Array.from(tieGroupSet);

      if (isGndNet || isPosNet) {
        // Power (+) / Ground (-) net: connect each unique tieGroup and each MCU pin to nearest (or user-anchored) rail hole
        uniqueTieGroups.forEach((tg) => {
          let col = 25;
          const m = tg.match(/col_(\d+)/);
          if (m) col = parseInt(m[1], 10);
          const boardPrefix = tg.startsWith('bb3_') ? 'bb3_' : tg.startsWith('bb2_') ? 'bb2_' : 'bb_';
          const isTop = tg.includes('top');
          const railType = isGndNet
            ? isTop
              ? 'rail_top_neg'
              : 'rail_bottom_neg'
            : isTop
            ? 'rail_top_pos'
            : 'rail_bottom_pos';
          const railHole = pickPreferredOrFreeRailHole(powerNetWires, col, railType, boardPrefix);
          const compHole = pickPreferredOrFreeTgHole(powerNetWires, tg);
          if (railHole && compHole) {
            const wireId = `wire_drop_${isGndNet ? 'gnd' : 'pos'}_${tg}`;
            occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wireId });
            occupancy.occupy(compHole.id, { type: 'wire_end', ownerId: wireId });
            outWires.push({
              id: wireId,
              fromPin: { compId: 'breadboard', pinId: railHole.id },
              toPin: { compId: 'breadboard', pinId: compHole.id },
              color: isGndNet ? '#1E293B' : '#EF4444',
            });
            const dropSrcIds: string[] = [];
            srcWires.forEach((sw) => {
              const k1 = getPinKey(sw.fromCompId, sw.fromPinId);
              const k2 = getPinKey(sw.toCompId, sw.toPinId);
              const inNet = uf.find(k1) === (isGndNet ? gndRoot : vccRoot) || uf.find(k2) === (isGndNet ? gndRoot : vccRoot);
              if (inNet) {
                const hFrom = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.fromCompId), sw.fromPinId);
                const hTo = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.toCompId), sw.toPinId);
                const tgFrom = hFrom ? getTieGroupForHole(hFrom) : undefined;
                const tgTo = hTo ? getTieGroupForHole(hTo) : undefined;
                if (tgFrom === tg || (!sw.tappedWireId && tgTo === tg)) {
                  dropSrcIds.push(sw.id);
                }
              }
            });
            if (dropSrcIds.length > 0) {
              nextSourceMap.set(wireId, dropSrcIds);
            }
          }
        });

        mcuLeaves.forEach((leaf) => {
          const col =
            leaf.comp.x3d !== undefined
              ? Math.max(1, Math.min(63, Math.round((leaf.comp.x3d - START_X) / PITCH_X) + 1))
              : 25;
          const boardPrefix =
            leaf.comp.z3d !== undefined && leaf.comp.z3d < -90
              ? 'bb3_'
              : leaf.comp.z3d !== undefined && leaf.comp.z3d < -30
              ? 'bb2_'
              : 'bb_';
          const boardCenterZ =
            leaf.comp.z3d !== undefined && leaf.comp.z3d < -90
              ? -120.0
              : leaf.comp.z3d !== undefined && leaf.comp.z3d < -30
              ? -60.0
              : 0.0;
          const isTop = (leaf.comp.z3d ?? -8) <= boardCenterZ;
          const railType = isGndNet
            ? isTop
              ? 'rail_top_neg'
              : 'rail_bottom_neg'
            : isTop
            ? 'rail_top_pos'
            : 'rail_bottom_pos';
          const railHole = pickPreferredOrFreeRailHole(powerNetWires, col, railType, boardPrefix);
          if (railHole) {
            const wireId = `wire_mcu_${isGndNet ? 'gnd' : 'pos'}_${leaf.compId}_${leaf.pinId}`;
            occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wireId });
            outWires.push({
              id: wireId,
              fromPin: { compId: 'breadboard', pinId: railHole.id },
              toPin: { compId: leaf.compId, pinId: leaf.pinId },
              color: isGndNet ? '#1E293B' : '#EF4444',
            });
            const mcuSrcIds = srcWires
              .filter((sw) => {
                const k1 = getPinKey(sw.fromCompId, sw.fromPinId);
                const k2 = getPinKey(sw.toCompId, sw.toPinId);
                const inNet = uf.find(k1) === root || uf.find(k2) === root;
                if (!inNet) return false;
                return k1 === leaf.netKey || (!sw.tappedWireId && k2 === leaf.netKey);
              })
              .map((sw) => sw.id);
            if (mcuSrcIds.length > 0) {
              nextSourceMap.set(wireId, mcuSrcIds);
            }
          }
        });
        return;
      }

      // Signal Net: Minimum Spanning Tree
      const totalPhysicalNodes = uniqueTieGroups.length + mcuLeaves.length;
      if (totalPhysicalNodes <= 1) {
        return; // 0 jumpers needed!
      }

      // Pick wire color
      let wireColor: string = SIGNAL_COLORS[sigColorIdx % SIGNAL_COLORS.length];
      const netWires = srcWires.filter((w) => {
        const k1 = getPinKey(w.fromCompId, w.fromPinId);
        const k2 = getPinKey(w.toCompId, w.toPinId);
        return uf.find(k1) === root || uf.find(k2) === root;
      });
      const customColorWire = netWires.find(
        (w) => w.color && w.color !== '#EF4444' && w.color !== '#1E293B'
      );
      if (customColorWire && customColorWire.color) {
        wireColor = customColorWire.color;
      } else {
        sigColorIdx++;
      }

      // 1. Connect all breadboard tieGroup nodes first via shortest column-to-column jumpers (MST)
      if (uniqueTieGroups.length >= 2) {
        interface TgEdge {
          tgA: string;
          tgB: string;
          dist: number;
        }
        const edges: TgEdge[] = [];
        for (let i = 0; i < uniqueTieGroups.length; i++) {
          const posA = getTgCoord(uniqueTieGroups[i]);
          for (let j = i + 1; j < uniqueTieGroups.length; j++) {
            const posB = getTgCoord(uniqueTieGroups[j]);
            edges.push({
              tgA: uniqueTieGroups[i],
              tgB: uniqueTieGroups[j],
              dist: Math.hypot(posA.x - posB.x, posA.z - posB.z),
            });
          }
        }
        edges.sort((a, b) => a.dist - b.dist);

        const tgUf = new NetUnionFind();
        let edgeIdx = 0;
        for (const e of edges) {
          if (!tgUf.connected(e.tgA, e.tgB)) {
            tgUf.union(e.tgA, e.tgB);
            const holeA = pickPreferredOrFreeTgHole(netWires, e.tgA);
            const holeB = pickPreferredOrFreeTgHole(netWires, e.tgB);
            if (holeA && holeB) {
              const wireId = `wire_jumper_mst_${e.tgA}_${e.tgB}_${edgeIdx++}`;
              occupancy.occupy(holeA.id, { type: 'wire_end', ownerId: wireId });
              occupancy.occupy(holeB.id, { type: 'wire_end', ownerId: wireId });
              outWires.push({
                id: wireId,
                fromPin: { compId: 'breadboard', pinId: holeA.id },
                toPin: { compId: 'breadboard', pinId: holeB.id },
                color: wireColor,
                current: netWires[0]?.current,
              });
              const directMstIds = netWires
                .filter((sw) => {
                  const hFrom = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.fromCompId), sw.fromPinId);
                  const hTo = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.toCompId), sw.toPinId);
                  const tgFrom = hFrom ? getTieGroupForHole(hFrom) : undefined;
                  const tgTo = hTo ? getTieGroupForHole(hTo) : undefined;
                  return (tgFrom === e.tgA && tgTo === e.tgB) || (tgFrom === e.tgB && tgTo === e.tgA);
                })
                .map((sw) => sw.id);
              if (directMstIds.length > 0) {
                nextSourceMap.set(wireId, directMstIds);
              } else {
                const touchingIds = netWires
                  .filter((sw) => {
                    const hFrom = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.fromCompId), sw.fromPinId);
                    const hTo = getBreadboardHoleForComponentPin(comps3d.find((c) => c.id === sw.toCompId), sw.toPinId);
                    const tgFrom = hFrom ? getTieGroupForHole(hFrom) : undefined;
                    const tgTo = hTo ? getTieGroupForHole(hTo) : undefined;
                    return tgFrom === e.tgA || tgTo === e.tgA || tgFrom === e.tgB || tgTo === e.tgB;
                  })
                  .map((sw) => sw.id);
                if (touchingIds.length > 0) {
                  nextSourceMap.set(wireId, [touchingIds[0]]);
                }
              }
            }
          }
        }
      }

      // 2. Attach EACH isMcuLeaf node with EXACTLY ONE single jumper wire
      for (const leaf of mcuLeaves) {
        const leafPos = {
          x: leaf.comp.x3d ?? 0,
          z: leaf.comp.z3d ?? 0,
        };

        if (uniqueTieGroups.length > 0) {
          // Connect to nearest breadboard tieGroup
          let bestTg = uniqueTieGroups[0];
          let bestDist = Math.hypot(
            leafPos.x - getTgCoord(bestTg).x,
            leafPos.z - getTgCoord(bestTg).z
          );
          for (let i = 1; i < uniqueTieGroups.length; i++) {
            const tg = uniqueTieGroups[i];
            const d = Math.hypot(
              leafPos.x - getTgCoord(tg).x,
              leafPos.z - getTgCoord(tg).z
            );
            if (d < bestDist) {
              bestDist = d;
              bestTg = tg;
            }
          }

          const freeHole = pickPreferredOrFreeTgHole(netWires, bestTg);
          if (freeHole) {
            const wireId = `wire_mcu_leaf_${leaf.compId}_${leaf.pinId}`;
            occupancy.occupy(freeHole.id, { type: 'wire_end', ownerId: wireId });
            outWires.push({
              id: wireId,
              fromPin: { compId: leaf.compId, pinId: leaf.pinId },
              toPin: { compId: 'breadboard', pinId: freeHole.id },
              color: wireColor,
              current: netWires[0]?.current,
            });
            const mcuLeafIds = netWires
              .filter(
                (sw) =>
                  getPinKey(sw.fromCompId, sw.fromPinId) === leaf.netKey ||
                  (!sw.tappedWireId && getPinKey(sw.toCompId, sw.toPinId) === leaf.netKey)
              )
              .map((sw) => sw.id);
            if (mcuLeafIds.length > 0) {
              nextSourceMap.set(wireId, mcuLeafIds);
            }
          }
        } else {
          // No breadboard tieGroup in this net; connect leaves directly
          let otherLeaf: CircuitPinRef | null = null;
          let bestDist = Infinity;
          for (const ol of mcuLeaves) {
            if (ol.compId === leaf.compId && ol.pinId === leaf.pinId) continue;
            const posOl = { x: ol.comp.x3d ?? 0, z: ol.comp.z3d ?? 0 };
            const d = Math.hypot(leafPos.x - posOl.x, leafPos.z - posOl.z);
            if (d < bestDist) {
              bestDist = d;
              otherLeaf = ol;
            }
          }
          if (otherLeaf) {
            const pairKey1 = `${leaf.compId}:${leaf.pinId}->${otherLeaf.compId}:${otherLeaf.pinId}`;
            const pairKey2 = `${otherLeaf.compId}:${otherLeaf.pinId}->${leaf.compId}:${leaf.pinId}`;
            if (!seen3dPairs.has(pairKey1) && !seen3dPairs.has(pairKey2)) {
              seen3dPairs.add(pairKey1);
              const wireId = `wire_leaf_leaf_${leaf.compId}_${otherLeaf.compId}`;
              outWires.push({
                id: wireId,
                fromPin: { compId: leaf.compId, pinId: leaf.pinId },
                toPin: { compId: otherLeaf.compId, pinId: otherLeaf.pinId },
                color: wireColor,
                current: netWires[0]?.current,
              });
              const leafLeafIds = netWires
                .filter(
                  (sw) =>
                    (sw.fromCompId === leaf.compId && sw.toCompId === otherLeaf.compId) ||
                    (sw.fromCompId === otherLeaf.compId && sw.toCompId === leaf.compId)
                )
                .map((sw) => sw.id);
              if (leafLeafIds.length > 0) {
                nextSourceMap.set(wireId, leafLeafIds);
              }
            }
          }
        }
      }
    });

    generatedWireSourceMapRef.current = nextSourceMap;

    // Collect valid component-anchored tie-groups to prevent 0-component orphan breadboard phantom wires
    const componentAttachedTgs = new Set<string>();
    occupancy.getOccupiedIds().forEach((hid) => {
      const occ = occupancy.get(hid);
      if (occ?.type === 'component_pin') {
        const tg = getTieGroupForHole(hid);
        if (tg) componentAttachedTgs.add(tg);
      }
    });
    if (battery && batPosConnected) {
      componentAttachedTgs.add('bb_tie_rail_top_pos');
      if (needsPosRailBridge) componentAttachedTgs.add('bb_tie_rail_bottom_pos');
    }
    if (battery && batNegConnected) {
      componentAttachedTgs.add('bb_tie_rail_top_neg');
      if (needsNegRailBridge) componentAttachedTgs.add('bb_tie_rail_bottom_neg');
    }

    const directWireTgs = new Set<string>();
    for (const cw of uncommittedWires3dCache.values()) {
      const fBb = cw.fromPin.compId === 'breadboard' || cw.fromPin.compId.startsWith('breadboard');
      const tBb = cw.toPin.compId === 'breadboard' || cw.toPin.compId.startsWith('breadboard');
      if (!fBb && tBb && comps3d.some((c) => c.id === cw.fromPin.compId)) {
        const tg = getHoleTieGroup(cw.toPin.pinId);
        if (tg) directWireTgs.add(tg);
      } else if (fBb && !tBb && comps3d.some((c) => c.id === cw.toPin.compId)) {
        const tg = getHoleTieGroup(cw.fromPin.pinId);
        if (tg) directWireTgs.add(tg);
      }
    }
    const isTgEndpointAnchored = (tg: string, ignoreWireId: string, allList: Wire3D[]): boolean => {
      if (componentAttachedTgs.has(tg) || directWireTgs.has(tg)) return true;
      if (batteryIsConnected && tg.includes('rail_')) return true;
      // Check if chained through another jumper to an anchored tie-group (handles 2-hop user bridges)
      const visited = new Set<string>([tg]);
      const queue = [tg];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const ow of allList) {
          if (ow.id === ignoreWireId) continue;
          const oFromBb = ow.fromPin.compId === 'breadboard' || ow.fromPin.compId.startsWith('breadboard');
          const oToBb = ow.toPin.compId === 'breadboard' || ow.toPin.compId.startsWith('breadboard');
          if (!oFromBb || !oToBb) continue;
          const oTgA = getHoleTieGroup(ow.fromPin.pinId);
          const oTgB = getHoleTieGroup(ow.toPin.pinId);
          const nextTg = oTgA === cur ? oTgB : oTgB === cur ? oTgA : null;
          if (!nextTg || visited.has(nextTg)) continue;
          if (componentAttachedTgs.has(nextTg) || directWireTgs.has(nextTg) || (batteryIsConnected && nextTg.includes('rail_'))) {
            return true;
          }
          visited.add(nextTg);
          queue.push(nextTg);
        }
      }
      return false;
    };

    const stagedAll = [...outWires, ...Array.from(uncommittedWires3dCache.values())];
    for (const [wId, cw] of Array.from(uncommittedWires3dCache.entries())) {
      const fromIsBb = cw.fromPin.compId === 'breadboard' || cw.fromPin.compId.startsWith('breadboard');
      const toIsBb = cw.toPin.compId === 'breadboard' || cw.toPin.compId.startsWith('breadboard');
      const fromValid = fromIsBb ? Boolean(lookupBoardHoleById(cw.fromPin.pinId)) : comps3d.some((c) => c.id === cw.fromPin.compId);
      const toValid = toIsBb ? Boolean(lookupBoardHoleById(cw.toPin.pinId)) : comps3d.some((c) => c.id === cw.toPin.compId);
      if (!fromValid || !toValid) {
        uncommittedWires3dCache.delete(wId);
        userDrawnWire3dIdsRef.current.delete(wId);
        continue;
      }
      if (fromIsBb && toIsBb) {
        const tgA = getHoleTieGroup(cw.fromPin.pinId);
        const tgB = getHoleTieGroup(cw.toPin.pinId);
        const aOk = Boolean(tgA && isTgEndpointAnchored(tgA, wId, stagedAll));
        const bOk = Boolean(tgB && isTgEndpointAnchored(tgB, wId, stagedAll));
        const isLiveUserStage = userDrawnWire3dIdsRef.current.has(wId) && (aOk || bOk);
        if (!(aOk && bOk) && !isLiveUserStage) {
          uncommittedWires3dCache.delete(wId);
          userDrawnWire3dIdsRef.current.delete(wId);
          continue;
        }
      }
      if (!fromIsBb && !toIsBb) {
        const k1 = getPinKey(cw.fromPin.compId, cw.fromPin.pinId);
        const k2 = getPinKey(cw.toPin.compId, cw.toPin.pinId);
        if (uf.connected(k1, k2)) {
          uncommittedWires3dCache.delete(wId);
          userDrawnWire3dIdsRef.current.delete(wId);
          continue;
        }
      }
      if (!outWires.some((w) => w.id === cw.id)) {
        outWires.push(cw);
      }
    }

    // Strict phantom wire filter: Any component with 0 connections in srcWires must have 0 wires attached
    return outWires.filter((w) => {
      if (w.id.startsWith('wire_bat_') || w.id.startsWith('wire_rail_bridge') || w.id.startsWith('wire_bb')) {
        return batteryIsConnected;
      }
      const fromIsBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
      const toIsBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
      if (fromIsBb && !lookupBoardHoleById(w.fromPin.pinId)) return false;
      if (toIsBb && !lookupBoardHoleById(w.toPin.pinId)) return false;
      if (uncommittedWires3dCache.has(w.id)) {
        if (fromIsBb && toIsBb) {
          const tgA = getHoleTieGroup(w.fromPin.pinId);
          const tgB = getHoleTieGroup(w.toPin.pinId);
          const aOk = Boolean(tgA && isTgEndpointAnchored(tgA, w.id, outWires));
          const bOk = Boolean(tgB && isTgEndpointAnchored(tgB, w.id, outWires));
          return (aOk && bOk) || (userDrawnWire3dIdsRef.current.has(w.id) && (aOk || bOk));
        }
        return true;
      }
      if (!fromIsBb && !connectedCompIds.has(w.fromPin.compId)) return false;
      if (!toIsBb && !connectedCompIds.has(w.toPin.compId)) return false;
      return true;
    });
  }, [wires, components, independentComponents, schematicTo3DComponents, getBreadboardHoleForComponentPin, breadboardCount]);

  // Active 3D components and wires in the workbench
  const activeComponents3d: Component3D[] = useMemo(() => {
    if (independentComponents !== null) return independentComponents;
    return schematicTo3DComponents();
  }, [independentComponents, schematicTo3DComponents]);

  const activeWires3d: Wire3D[] = useMemo(() => {
    if (independentWires !== null) return independentWires;
    return schematicTo3DWires();
  }, [independentWires, schematicTo3DWires]);

  const knownSchWiresRef = useRef<Map<string, CircuitWire>>(new Map());
  useEffect(() => {
    wires.forEach((w) => knownSchWiresRef.current.set(w.id, w));
  }, [wires]);

  // Reconcile independent 3D wires when schematic wires OR component breadboard positions change
  const prevParentWireSigsRef = useRef<Map<string, string> | null>(null);
  const prevParentCompPosSigsRef = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    const currWireSigs = new Map<string, string>(
      wires.map((w) => [
        w.id,
        `${w.fromCompId}:${w.fromPinId}-${w.toCompId}:${w.toPinId}|${w.tappedWireId || ''}|${w.netName || ''}`,
      ])
    );
    const prevWireSigs = prevParentWireSigsRef.current;
    prevParentWireSigsRef.current = currWireSigs;

    const currCompPosSigs = new Map<string, string>(
      components.map((c) => [
        c.id,
        `${c.x3d ?? ''}|${c.y3d ?? ''}|${c.z3d ?? ''}|${c.rot3d ?? ''}|${c.footprint || ''}`,
      ])
    );
    const prevCompPosSigs = prevParentCompPosSigsRef.current;
    prevParentCompPosSigsRef.current = currCompPosSigs;

    if (independentWires === null) return;

    let compsMovedOrRotated = false;
    if (prevCompPosSigs) {
      currCompPosSigs.forEach((sig, id) => {
        const old = prevCompPosSigs.get(id);
        if (old && old !== sig) compsMovedOrRotated = true;
      });
      prevCompPosSigs.forEach((_, id) => {
        if (!currCompPosSigs.has(id)) compsMovedOrRotated = true;
      });
    }

    const removedSchIds = new Set<string>();
    const addedSchIds = new Set<string>();
    if (prevWireSigs) {
      prevWireSigs.forEach((sig, id) => {
        const curSig = currWireSigs.get(id);
        if (!curSig) {
          removedSchIds.add(id);
        } else if (curSig !== sig) {
          removedSchIds.add(id);
          addedSchIds.add(id);
        }
      });
      currWireSigs.forEach((_, id) => {
        if (!prevWireSigs.has(id)) addedSchIds.add(id);
      });
    }
    const currWireIds = new Set(currWireSigs.keys());

    const validCompIds = new Set(components.map((c) => c.id));
    const prevSourceMap = generatedWireSourceMapRef.current;

    // Collect currently seated component tie-groups (merging newly synced/updated schematic positions so wires never read stale coordinates)
    const activeCompsList = schematicTo3DComponents(
      false,
      components.map((c) => {
        const ex = independentComponents?.find((c3d) => c3d.id === c.id);
        return ex
          ? {
              ...c,
              x3d: c.x3d ?? ex.x3d,
              y3d: c.y3d ?? ex.y3d,
              z3d: c.z3d ?? ex.z3d,
              rot3d: c.rot3d ?? ex.rotY,
            }
          : c;
      })
    );
    const synthesizedWires = (addedSchIds.size > 0 || compsMovedOrRotated) ? schematicTo3DWires(wires, components, activeCompsList) : null;
    const liveAttachedTgs = new Set<string>();
    for (const c3d of activeCompsList) {
      if (c3d.y3d !== undefined && c3d.y3d < 4.0 && !(c3d as { pinHoles?: Record<string, string> }).pinHoles) continue;
      if (Math.abs(c3d.x3d ?? 0) > 83) continue;
      const schC = components.find((sc) => sc.id === c3d.id);
      const pinIds = c3d.pins?.map((p) => p.id) || schC?.pins?.map((p) => p.id) || ['1', '2', '3', '4', 'a', 'k', 'r', 'g', 'b', 'c', 'cc', '+', '-'];
      for (const pid of pinIds) {
        const hid = getBreadboardHoleForComponentPin(c3d, pid);
        if (hid) {
          const tg = getHoleTieGroup(hid);
          if (tg) liveAttachedTgs.add(tg);
        }
      }
    }
    const hasConnectedBat = wires.some((sw) => {
      const cFrom = components.find((c) => c.id === sw.fromCompId);
      const cTo = components.find((c) => c.id === sw.toCompId);
      return cFrom?.type === 'BATTERY' || cFrom?.type === 'BATTERY_9V' || cTo?.type === 'BATTERY' || cTo?.type === 'BATTERY_9V';
    });

    setIndependentWires((prev) => {
      if (!prev) return prev;
      const isPosPin = (pid: string) => ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').toLowerCase());
      const isNegPin = (pid: string) => ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').toLowerCase());
      const valid = prev.filter((w) => {
        if (w.fromPin.compId !== 'breadboard' && !validCompIds.has(w.fromPin.compId)) return false;
        if (w.toPin.compId !== 'breadboard' && !validCompIds.has(w.toPin.compId)) return false;
        const fromBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
        const toBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
        // Refresh auto-generated breadboard drop/MST/bridge wires cleanly when components move/rotate columns
        if (
          compsMovedOrRotated &&
          !w.id.startsWith('wire3d_') &&
          !w.id.startsWith('wire_bat_') &&
          !w.id.startsWith('wire_rail_bridge_') &&
          !uncommittedWires3dCache.has(w.id)
        ) {
          return false;
        }
        if (fromBb && toBb && uncommittedWires3dCache.has(w.id)) {
          const tgA = getHoleTieGroup(w.fromPin.pinId);
          const tgB = getHoleTieGroup(w.toPin.pinId);
          const aOk = Boolean(tgA && (liveAttachedTgs.has(tgA) || (hasConnectedBat && tgA.includes('rail_'))));
          const bOk = Boolean(tgB && (liveAttachedTgs.has(tgB) || (hasConnectedBat && tgB.includes('rail_'))));
          if (compsMovedOrRotated) userDrawnWire3dIdsRef.current.delete(w.id);
          const keepLiveStage = userDrawnWire3dIdsRef.current.has(w.id) && (aOk || bOk);
          if (!(aOk && bOk) && !keepLiveStage) {
            uncommittedWires3dCache.delete(w.id);
            return false;
          }
        }
        if (w.id.startsWith('wire_bat_pos_')) {
          const batId = w.id.slice('wire_bat_pos_'.length);
          return wires.some((sw) => (sw.fromCompId === batId && isPosPin(sw.fromPinId)) || (sw.toCompId === batId && isPosPin(sw.toPinId)));
        }
        if (w.id.startsWith('wire_bat_neg_')) {
          const batId = w.id.slice('wire_bat_neg_'.length);
          return wires.some((sw) => (sw.fromCompId === batId && isNegPin(sw.fromPinId)) || (sw.toCompId === batId && isNegPin(sw.toPinId)));
        }
        if (w.id.startsWith('wire_rail_bridge_') || w.id.startsWith('wire_bb')) {
          if (wires.length === 0) return false;
        }
        if (removedSchIds.size > 0 && !uncommittedWires3dCache.has(w.id)) {
          if (removedSchIds.has(w.id)) return false;
          for (const remId of removedSchIds) {
            if (remId.startsWith(`${w.id}_sch_`)) return false;
          }
          const mappedSchIds = prevSourceMap.get(w.id);
          if (mappedSchIds && mappedSchIds.some((sid) => removedSchIds.has(sid))) {
            // Keep only if another active schematic wire still backs this 3D segment
            if (!mappedSchIds.some((sid) => currWireIds.has(sid))) return false;
          }
        }
        return true;
      });

      if (synthesizedWires && (addedSchIds.size > 0 || compsMovedOrRotated)) {
        const pairKey = (a: { compId: string; pinId: string }, b: { compId: string; pinId: string }) => {
          const k1 = `${a.compId}:${a.pinId.toLowerCase()}`;
          const k2 = `${b.compId}:${b.pinId.toLowerCase()}`;
          return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
        };
        const tgPairKey = (a: { compId: string; pinId: string }, b: { compId: string; pinId: string }) => {
          const epA = a.compId === 'breadboard' || a.compId.startsWith('breadboard') ? `tg:${getHoleTieGroup(a.pinId) || a.pinId.toLowerCase()}` : `${a.compId}:${a.pinId.toLowerCase()}`;
          const epB = b.compId === 'breadboard' || b.compId.startsWith('breadboard') ? `tg:${getHoleTieGroup(b.pinId) || b.pinId.toLowerCase()}` : `${b.compId}:${b.pinId.toLowerCase()}`;
          return epA < epB ? `${epA}|${epB}` : `${epB}|${epA}`;
        };
        const existingIds = new Set(valid.map((w) => w.id));
        const existingPairs = new Set(valid.map((w) => pairKey(w.fromPin, w.toPin)));
        const existingTgPairs = new Set(valid.map((w) => tgPairKey(w.fromPin, w.toPin)));
        const nextSourceMap = generatedWireSourceMapRef.current;

        const restored: Wire3D[] = [];
        for (const sw3d of synthesizedWires) {
          if (existingIds.has(sw3d.id)) continue;
          // Skip if an active user-drawn 3D wire or equivalent tie-group jumper already spawned these schematic wire(s)
          // Never treat component-to-power-rail wires sharing bat:p/bat:n in sourceMap as replacing battery terminal leads or rail bridges
          const srcIds = nextSourceMap.get(sw3d.id) || [];
          const isFixedPowerRailLead =
            sw3d.id.startsWith('wire_bat_') ||
            sw3d.id.startsWith('wire_rail_bridge_') ||
            sw3d.id.startsWith('wire_bb');
          const hasLocal3DOrigin =
            (!isFixedPowerRailLead && srcIds.some((sid) => existingIds.has(sid.split('_sch_')[0]))) ||
            existingPairs.has(pairKey(sw3d.fromPin, sw3d.toPin)) ||
            existingTgPairs.has(tgPairKey(sw3d.fromPin, sw3d.toPin));
          if (hasLocal3DOrigin) continue;
          const isFromAdded =
            compsMovedOrRotated ||
            sw3d.id.startsWith('wire_bat_') ||
            addedSchIds.has(sw3d.id) ||
            srcIds.some((sid) => addedSchIds.has(sid));
          if (isFromAdded) {
            existingIds.add(sw3d.id);
            existingPairs.add(pairKey(sw3d.fromPin, sw3d.toPin));
            existingTgPairs.add(tgPairKey(sw3d.fromPin, sw3d.toPin));
            restored.push(sw3d);
          }
        }
        if (restored.length > 0 || compsMovedOrRotated) {
          return [...valid, ...restored];
        }
      }

      return valid.length !== prev.length ? valid : prev;
    });
  }, [wires, components, independentWires, schematicTo3DWires]);

  const persist3DSnapshot = useCallback(
    (comps3d: Component3D[], wires3d: Wire3D[], schCompsList: CircuitComponent[] = components, schWiresList: CircuitWire[] = wires) => {
      if (!isAuthenticated) return;
      try {
        if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return;
        const sourceMapRecord: Record<string, string[]> = {};
        generatedWireSourceMapRef.current.forEach((vals, key) => {
          sourceMapRecord[key] = [...vals];
        });
        const payload = {
          version: '1.2',
          projectId: project?.id || 'default',
          schFingerprint: getSchematicFingerprint(schCompsList, schWiresList),
          timestamp: new Date().toISOString(),
          components3d: comps3d,
          wires3d,
          wireSourceMap: sourceMapRecord,
        };
        localStorage.setItem(VIRTUAL_3D_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
    },
    [isAuthenticated, project?.id, components, wires]
  );

  // Hydrate persisted 3D workspace snapshot on mount if matching active project & matching schematic netlist
  const hydratedStorageProjectRef = useRef<string | null>(null);
  useEffect(() => {
    const activePid = project?.id || 'default';
    if (components.length === 0 && wires.length === 0) {
      clearUncommittedWires3dCache();
    }
    if (hydratedStorageProjectRef.current === activePid) return;
    if (hydratedStorageProjectRef.current !== null) {
      clearUncommittedWires3dCache();
    }
    hydratedStorageProjectRef.current = activePid;
    try {
      if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return;
      const raw = localStorage.getItem(VIRTUAL_3D_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        version?: string;
        projectId?: string;
        schFingerprint?: string;
        components3d?: Component3D[];
        wires3d?: Wire3D[];
        wireSourceMap?: Record<string, string[]>;
      };
      const curFp = getSchematicFingerprint(components, wires);
      if (
        parsed &&
        parsed.version === '1.2' &&
        Array.isArray(parsed.components3d) &&
        Array.isArray(parsed.wires3d) &&
        (!parsed.projectId || parsed.projectId === activePid) &&
        parsed.components3d.length > 0
      ) {
        if (parsed.wireSourceMap) {
          Object.entries(parsed.wireSourceMap).forEach(([k, v]) => {
            if (Array.isArray(v)) generatedWireSourceMapRef.current.set(k, v);
          });
        }
        if (parsed.schFingerprint === curFp) {
          const sameFpTgs = new Set<string>();
          for (const mc of parsed.components3d) {
            if (mc.y3d !== undefined && mc.y3d < 4.0 && !(mc as { pinHoles?: Record<string, string> }).pinHoles) continue;
            if (Math.abs(mc.x3d ?? 0) > 83) continue;
            const schMc = components.find((sc) => sc.id === mc.id);
            const pIds = mc.pins?.map((p) => p.id) || schMc?.pins?.map((p) => p.id) || ['1', '2', '3', '4', 'a', 'k', 'r', 'g', 'b', 'c', 'cc', '+', '-'];
            for (const pid of pIds) {
              const hId = getBreadboardHoleForComponentPin(mc, pid);
              if (hId) {
                const tg = getHoleTieGroup(hId);
                if (tg) sameFpTgs.add(tg);
              }
            }
          }
          const sameFpFilteredWires = parsed.wires3d.filter((w3d) => {
            const fBb = w3d.fromPin.compId === 'breadboard' || w3d.fromPin.compId.startsWith('breadboard');
            const tBb = w3d.toPin.compId === 'breadboard' || w3d.toPin.compId.startsWith('breadboard');
            if (fBb && tBb && w3d.id.startsWith('wire3d_')) {
              const tgA = getHoleTieGroup(w3d.fromPin.pinId);
              const tgB = getHoleTieGroup(w3d.toPin.pinId);
              const aOk = Boolean(tgA && (sameFpTgs.has(tgA) || tgA.includes('rail_')));
              const bOk = Boolean(tgB && (sameFpTgs.has(tgB) || tgB.includes('rail_')));
              if (!aOk || !bOk) return false;
            }
            return true;
          });
          sameFpFilteredWires.forEach((w3d) => {
            if (w3d.id.startsWith('wire3d_') && (w3d.fromPin.compId === 'breadboard' || w3d.toPin.compId === 'breadboard')) {
              uncommittedWires3dCache.set(w3d.id, w3d);
            }
          });
          setIndependentComponents(parsed.components3d);
          setIndependentWires(sameFpFilteredWires);
        } else {
          // Reconcile persisted 3D positions and exact user hole anchors when returning from Schematic/PCB
          const parentIdSet = new Set(components.map((c) => c.id));
          const savedCompById = new Map(parsed.components3d.map((c) => [c.id, c]));
          const baseGenerated = schematicTo3DComponents();
          const mergedComps = baseGenerated.map((gen) => {
            const saved = savedCompById.get(gen.id);
            if (!saved) return gen;
            const candidate: Component3D = {
              ...saved,
              type: gen.type,
              templateId: gen.templateId,
              footprint: gen.footprint,
              label: gen.label,
              value: gen.value,
              pins: gen.pins,
              parameters: {
                ...gen.parameters,
                ...(saved.parameters?.rotX !== undefined ? { rotX: saved.parameters.rotX } : {}),
                ...(saved.parameters?.rotY !== undefined ? { rotY: saved.parameters.rotY } : {}),
                ...(saved.parameters?.rotZ !== undefined ? { rotZ: saved.parameters.rotZ } : {}),
              },
            };
            if (breadboardCount > 0 && Math.abs(candidate.x3d) <= 83 && candidate.z3d <= 28 && candidate.z3d >= -(breadboardCount - 1) * 60 - 28) {
              const offsets = getComponentPinOffsets(candidate.type, candidate);
              const isInlineHeader = offsets.length >= 3 && offsets.every((o) => Math.abs(o.z) < 0.3);
              if (isInlineHeader && Math.abs(Math.sin(((candidate.rotY || 0) * Math.PI) / 180)) > 0.5) {
                candidate.rotY = 0;
              }
              const rotRad = ((candidate.rotY || 0) * Math.PI) / 180;
              const expectedY = computeComponentGroundElevation(candidate.type, candidate.x3d, candidate.z3d, true, rotRad, breadboardCount, candidate);
              const pinsSeated = areAllPinsInBreadboardHoles(candidate.type, candidate.x3d, candidate.z3d, rotRad, breadboardCount, candidate);
              if (!pinsSeated || Math.abs(candidate.y3d - expectedY) > 0.5) {
                const healed = snapComponentToSurface(candidate, true, breadboardCount);
                const healedSeated = areAllPinsInBreadboardHoles(healed.type, healed.x3d, healed.z3d, ((healed.rotY || 0) * Math.PI) / 180, breadboardCount, healed);
                return healedSeated ? healed : gen;
              }
            }
            return candidate;
          });
          const mergedCompIdSet = new Set(mergedComps.map((c) => c.id));

          const synthesized = schematicTo3DWires();
          const curWireIds = new Set(wires.map((w) => w.id));
          const pairKey = (a: { compId: string; pinId: string }, b: { compId: string; pinId: string }) => {
            const k1 = `${a.compId}:${a.pinId.toLowerCase()}`;
            const k2 = `${b.compId}:${b.pinId.toLowerCase()}`;
            return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
          };

          const preservedWires: Wire3D[] = [];
          const seenPairs = new Set<string>();
          const coveredSchWireIds = new Set<string>();
          const isValidPinEnd = (ep: { compId: string; pinId: string }) =>
            ep.compId === 'breadboard' || ep.compId.startsWith('breadboard') || mergedCompIdSet.has(ep.compId);

          const savedSourceMap = parsed.wireSourceMap || {};
          const isPosBatPin = (pid: string) => ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').toLowerCase());
          const isNegBatPin = (pid: string) => ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').toLowerCase());
          const compAttachedTgs = new Set<string>();
          for (const mc of mergedComps) {
            const schMc = components.find((sc) => sc.id === mc.id);
            const pIds = mc.pins?.map((p) => p.id) || schMc?.pins?.map((p) => p.id) || ['1', '2', 'a', 'k', 'gnd', 'vcc', 'miso', 'mosi', 'sck', 'nss', 'reset', 'dio0'];
            for (const pid of pIds) {
              const hId = getBreadboardHoleForComponentPin(mc, pid);
              if (hId) {
                const tg = getHoleTieGroup(hId);
                if (tg) compAttachedTgs.add(tg);
              }
            }
          }
          const isHoleValidForBoard = (hid: string): boolean => {
            const norm = hid.replace('rail_bot_', 'rail_bottom_');
            if (norm.startsWith('bb3_') && breadboardCount < 3) return false;
            if (norm.startsWith('bb2_') && breadboardCount < 2) return false;
            const base = norm.startsWith('bb2_') || norm.startsWith('bb3_') ? `bb_${norm.slice(4)}` : norm;
            return HOLE_BY_ID.has(base);
          };
          const tgPairKey = (a: { compId: string; pinId: string }, b: { compId: string; pinId: string }) => {
            const epA = a.compId === 'breadboard' || a.compId.startsWith('breadboard') ? `tg:${getHoleTieGroup(a.pinId) || a.pinId.toLowerCase()}` : `${a.compId}:${a.pinId.toLowerCase()}`;
            const epB = b.compId === 'breadboard' || b.compId.startsWith('breadboard') ? `tg:${getHoleTieGroup(b.pinId) || b.pinId.toLowerCase()}` : `${b.compId}:${b.pinId.toLowerCase()}`;
            return epA < epB ? `${epA}|${epB}` : `${epB}|${epA}`;
          };
          const seenTgPairs = new Set<string>();

          for (const sw of parsed.wires3d) {
            if (!isValidPinEnd(sw.fromPin) || !isValidPinEnd(sw.toPin)) continue;
            const fromBb = sw.fromPin.compId === 'breadboard' || sw.fromPin.compId.startsWith('breadboard');
            const toBb = sw.toPin.compId === 'breadboard' || sw.toPin.compId.startsWith('breadboard');
            if (fromBb && !isHoleValidForBoard(sw.fromPin.pinId)) continue;
            if (toBb && !isHoleValidForBoard(sw.toPin.pinId)) continue;

            const mappedSchIds = savedSourceMap[sw.id] || [];
            const matchingPrefixSch = wires
              .filter((cw) => cw.id.startsWith(`${sw.id}_sch_`) || cw.wire3dId === sw.id || cw.id === sw.id)
              .map((cw) => cw.id);
            const candidateSchIds = Array.from(new Set([...mappedSchIds, ...matchingPrefixSch]));
            const survivingSchIds = candidateSchIds.filter((sid) => curWireIds.has(sid));

            let shouldKeep = false;
            if (survivingSchIds.length > 0) {
              shouldKeep = true;
              survivingSchIds.forEach((sid) => coveredSchWireIds.add(sid));
            } else if (sw.id.startsWith('wire_bat_pos_')) {
              const batId = sw.id.slice('wire_bat_pos_'.length);
              shouldKeep = wires.some((cw) => (cw.fromCompId === batId && isPosBatPin(cw.fromPinId)) || (cw.toCompId === batId && isPosBatPin(cw.toPinId)));
            } else if (sw.id.startsWith('wire_bat_neg_')) {
              const batId = sw.id.slice('wire_bat_neg_'.length);
              shouldKeep = wires.some((cw) => (cw.fromCompId === batId && isNegBatPin(cw.fromPinId)) || (cw.toCompId === batId && isNegBatPin(cw.toPinId)));
            } else if (candidateSchIds.length === 0 && sw.id.startsWith('wire3d_') && (fromBb || toBb)) {
              if (fromBb && toBb) {
                const tgA = getHoleTieGroup(sw.fromPin.pinId);
                const tgB = getHoleTieGroup(sw.toPin.pinId);
                const aOk = Boolean(tgA && (compAttachedTgs.has(tgA) || tgA.includes('rail_')));
                const bOk = Boolean(tgB && (compAttachedTgs.has(tgB) || tgB.includes('rail_')));
                shouldKeep = aOk && bOk;
              } else {
                shouldKeep = true;
              }
            } else if (!fromBb && !toBb) {
              shouldKeep = wires.some(
                (cw) =>
                  (cw.fromCompId === sw.fromPin.compId && cw.fromPinId.toLowerCase() === sw.fromPin.pinId.toLowerCase() && cw.toCompId === sw.toPin.compId && cw.toPinId.toLowerCase() === sw.toPin.pinId.toLowerCase()) ||
                  (cw.fromCompId === sw.toPin.compId && cw.fromPinId.toLowerCase() === sw.toPin.pinId.toLowerCase() && cw.toCompId === sw.fromPin.compId && cw.toPinId.toLowerCase() === sw.fromPin.pinId.toLowerCase())
              );
            }

            if (!shouldKeep) continue;
            const pk = pairKey(sw.fromPin, sw.toPin);
            const tpk = tgPairKey(sw.fromPin, sw.toPin);
            if (seenPairs.has(pk) || seenTgPairs.has(tpk)) continue;
            seenPairs.add(pk);
            seenTgPairs.add(tpk);
            preservedWires.push(sw);
            if (sw.id.startsWith('wire3d_') && (fromBb || toBb) && survivingSchIds.length === 0) {
              uncommittedWires3dCache.set(sw.id, sw);
            }
          }

          const synthSourceMap = generatedWireSourceMapRef.current;
          for (const genW of synthesized) {
            const pk = pairKey(genW.fromPin, genW.toPin);
            const tpk = tgPairKey(genW.fromPin, genW.toPin);
            if (seenPairs.has(pk) || seenTgPairs.has(tpk) || preservedWires.some((pw) => pw.id === genW.id)) continue;
            const genSrcIds = synthSourceMap.get(genW.id) || [];
            if (genSrcIds.length > 0 && genSrcIds.every((sid) => coveredSchWireIds.has(sid))) {
              continue;
            }
            seenPairs.add(pk);
            seenTgPairs.add(tpk);
            preservedWires.push(genW);
          }

          if (mergedComps.some((c) => parentIdSet.has(c.id)) || components.length === 0) {
            setIndependentComponents(mergedComps);
            setIndependentWires(preservedWires);
          }
        }
      }
    } catch {
      // Ignore malformed JSON in storage
    }
  }, [project?.id, components, wires]);

  // Apply an immutable 3D snapshot cleanly to BOTH 3D state and parent schematic state + persist localStorage
  const apply3DSnapshot = useCallback(
    (snapshot: Studio3DHistoryState) => {
      const normalizedComps = snapshot.components.map((c) => ({
        ...c,
        parameters: c.parameters || {},
      }));
      setIndependentComponents(normalizedComps);
      setIndependentWires(snapshot.wires);
      if (snapshot.wireSourceMap) {
        generatedWireSourceMapRef.current = new Map(Object.entries(snapshot.wireSourceMap));
      }

      // Re-seed uncommitted wires cache for single-ended/breadboard jumpers so reconciliation effect won't drop them
      snapshot.wires.forEach((w3d) => {
        if (w3d.id.startsWith('wire3d_')) {
          const isFromBb = w3d.fromPin.compId === 'breadboard' || w3d.fromPin.compId.startsWith('breadboard');
          const isToBb = w3d.toPin.compId === 'breadboard' || w3d.toPin.compId.startsWith('breadboard');
          if (isFromBb || isToBb) {
            uncommittedWires3dCache.set(w3d.id, w3d);
          }
        }
      });

      const diff = compute3DSnapshotDiff(
        snapshot.components,
        snapshot.wires,
        components,
        wires,
        Array.from(knownSchWiresRef.current.values()),
        snapshot.wireSourceMap
      );

      if (onSyncProjectSnapshot) {
        const delCompSet = new Set(diff.compIdsToDelete);
        const updCompMap = new Map(diff.compsToUpdate.map((c) => [c.id, c]));
        const nextSchComps = [
          ...components.filter((c) => !delCompSet.has(c.id)).map((c) => updCompMap.get(c.id) || c),
          ...diff.compsToAdd,
        ];
        const delWireSet = new Set(diff.wireIdsToDelete);
        const existingWireIds = new Set(wires.filter((w) => !delWireSet.has(w.id)).map((w) => w.id));
        const nextSchWires = [
          ...wires.filter((w) => !delWireSet.has(w.id)),
          ...diff.wiresToAdd.filter((w) => !existingWireIds.has(w.id)),
        ];
        // Sync 3D Undo/Redo back to schematic cleanly without pushing a bogus forward entry onto Header Undo stack
        onSyncProjectSnapshot(nextSchComps, nextSchWires, true);
        persist3DSnapshot(snapshot.components, snapshot.wires, nextSchComps, nextSchWires);
      } else {
        diff.wireIdsToDelete.forEach((wid) => onDeleteWire(wid));
        diff.compIdsToDelete.forEach((cid) => onDeleteComponent(cid));
        diff.compsToAdd.forEach((c) => onAddComponent(c));
        if (onUpdateComponent) {
          diff.compsToUpdate.forEach((c) => onUpdateComponent(c));
        }
        diff.wiresToAdd.forEach((w) => {
          if (onAddWire) onAddWire(w);
        });
        persist3DSnapshot(snapshot.components, snapshot.wires);
      }
    },
    [components, wires, onAddComponent, onAddWire, onDeleteComponent, onDeleteWire, onUpdateComponent, onSyncProjectSnapshot, persist3DSnapshot]
  );

  // Record an immutable snapshot to 3D undo history
  const record3DHistory = useCallback((currentComps: Component3D[], currentWires: Wire3D[]) => {
    if (generatedWireSourceMapRef.current.size === 0 && wires.length > 0) {
      schematicTo3DWires();
    }
    const sourceMapRecord: Record<string, string[]> = {};
    generatedWireSourceMapRef.current.forEach((vals, key) => {
      sourceMapRecord[key] = [...vals];
    });
    const cloned: Studio3DHistoryState = {
      components: currentComps.map((c) => ({ ...c, parameters: { ...(c.parameters || {}) } })),
      wires: currentWires.map((w) => ({ ...w, fromPin: { ...w.fromPin }, toPin: { ...w.toPin } })),
      wireSourceMap: sourceMapRecord,
    };
    setUndoStack3D((prev) => [...prev.slice(-25), cloned]);
    setRedoStack3D([]);
  }, [wires, schematicTo3DWires]);

  // 3D Undo Handler (persists across renders, tab switches, and localStorage)
  const handleUndo3D = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('undo 3D circuit edits');
      return;
    }
    if (undoStack3D.length === 0) return;
    const previous = undoStack3D[undoStack3D.length - 1];
    const sourceMapRecord: Record<string, string[]> = {};
    generatedWireSourceMapRef.current.forEach((vals, key) => {
      sourceMapRecord[key] = [...vals];
    });
    const currentSnapshot: Studio3DHistoryState = {
      components: activeComponents3d.map((c) => ({ ...c, parameters: { ...(c.parameters || {}) } })),
      wires: activeWires3d.map((w) => ({ ...w, fromPin: { ...w.fromPin }, toPin: { ...w.toPin } })),
      wireSourceMap: sourceMapRecord,
    };
    setUndoStack3D((prev) => prev.slice(0, -1));
    setRedoStack3D((prev) => [...prev, currentSnapshot]);
    apply3DSnapshot(previous);
    onSelectComponent(null);
    onSelectWire(null);
    toast.info('Undo 3D Action');
  }, [isAuthenticated, onRequireAuth, undoStack3D, activeComponents3d, activeWires3d, apply3DSnapshot, onSelectComponent, onSelectWire]);

  // 3D Redo Handler (persists across renders, tab switches, and localStorage)
  const handleRedo3D = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('redo 3D circuit edits');
      return;
    }
    if (redoStack3D.length === 0) return;
    const next = redoStack3D[redoStack3D.length - 1];
    const sourceMapRecord: Record<string, string[]> = {};
    generatedWireSourceMapRef.current.forEach((vals, key) => {
      sourceMapRecord[key] = [...vals];
    });
    const currentSnapshot: Studio3DHistoryState = {
      components: activeComponents3d.map((c) => ({ ...c, parameters: { ...(c.parameters || {}) } })),
      wires: activeWires3d.map((w) => ({ ...w, fromPin: { ...w.fromPin }, toPin: { ...w.toPin } })),
      wireSourceMap: sourceMapRecord,
    };
    setRedoStack3D((prev) => prev.slice(0, -1));
    setUndoStack3D((prev) => [...prev, currentSnapshot]);
    apply3DSnapshot(next);
    onSelectComponent(null);
    onSelectWire(null);
    toast.info('Redo 3D Action');
  }, [isAuthenticated, onRequireAuth, redoStack3D, activeComponents3d, activeWires3d, apply3DSnapshot, onSelectComponent, onSelectWire]);

  // Global Keyboard Shortcuts for 3D Studio Undo / Redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        handleUndo3D();
      } else if (
        ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'z' || e.key === 'Z'))
      ) {
        e.preventDefault();
        handleRedo3D();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo3D, handleRedo3D]);

  // Top Bar Action: New Blank 3D Workbench
  const handleNewBlank3D = () => {
    if (!isAuthenticated) {
      onRequireAuth?.('reset the 3D workbench');
      return;
    }
    record3DHistory(activeComponents3d, activeWires3d);
    clearUncommittedWires3dCache();
    setIndependentComponents([]);
    setIndependentWires([]);
    onSelectComponent(null);
    onSelectWire(null);
    toast.success('Initialized clean 3D Virtual Studio with empty 830-point breadboard.');
  };

  // Deterministic Force Re-Sync to Breadboard: resets stale saved x3d/y3d/z3d/rotY & re-seats every part cleanly
  const runDeterministicBreadboardSync = useCallback(
    (seedStarterIfEmpty: boolean, toastLabel: string) => {
      if (!isAuthenticated) {
        onRequireAuth?.('import schematic into 3D studio');
        return;
      }
      record3DHistory(activeComponents3d, activeWires3d);
      clearUncommittedWires3dCache();
      try {
        localStorage.removeItem(VIRTUAL_3D_STORAGE_KEY);
      } catch {}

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

      // Clear stale saved 3D coordinates before running deterministic priority breadboard auto-layout
      const strippedComps: CircuitComponent[] = srcComps.map((c) => {
        if (!c.parameters) {
          return {
            ...c,
            x3d: undefined,
            y3d: undefined,
            z3d: undefined,
            rot3d: undefined,
          };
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

      const comps = schematicTo3DComponents(true, strippedComps);
      const w = schematicTo3DWires(srcWires, strippedComps, comps);

      const syncedSchComps = srcComps.map((orig) => {
        const c3d = comps.find((item) => item.id === orig.id);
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
        onSyncProjectSnapshot(syncedSchComps, srcWires, true);
      } else if (onUpdateComponent) {
        syncedSchComps.forEach((updated) => onUpdateComponent(updated));
      }

      setIndependentComponents(comps);
      setIndependentWires(w);
      persist3DSnapshot(comps, w, syncedSchComps, srcWires);
      onSelectComponent(null);
      onSelectWire(null);
      toast.success(`${toastLabel}: ${comps.length} components seated and ${w.length} wires routed.`);
    },
    [
      isAuthenticated,
      onRequireAuth,
      activeComponents3d,
      activeWires3d,
      components,
      wires,
      onAddComponent,
      onAddWire,
      onSelectComponent,
      onSelectWire,
      onUpdateComponent,
      onSyncProjectSnapshot,
      persist3DSnapshot,
      record3DHistory,
      schematicTo3DComponents,
      schematicTo3DWires,
    ]
  );

  // Top Bar Action: Import from 2D Schematic
  const handleImportFromSchematic = useCallback(() => {
    runDeterministicBreadboardSync(true, 'Imported from Schematic');
  }, [runDeterministicBreadboardSync]);

  // Top Bar Action: Force Re-Sync to Breadboard (heals stale localStorage x3d/y3d/z3d/rotY & floating wires)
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
    try {
      localStorage.setItem('ei_house_virtual3d_project', JSON.stringify(projectPayload));
    } catch {
      // Ignore localStorage errors
    }

    // Download JSON backup
    const blob = new Blob([JSON.stringify(projectPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ei-house-3d-circuit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('3D Project saved to local storage & exported as JSON.');
  };

  // Toggle MCU USB Power Plug without resetting coordinates or component position
  const handleToggleMcuUsb = useCallback((compId: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('toggle MCU USB power');
      return;
    }
    // 1. Determine current state deterministically from activeComponents3d or components
    const targetComp = activeComponents3d.find((c) => c.id === compId) || components.find((c) => c.id === compId);
    const isCurrentlyPlugged = targetComp?.parameters?.usbPlugged !== false;
    const nextState = !isCurrentlyPlugged;

    setIndependentComponents((prev) => {
      const current = prev !== null ? prev : activeComponents3d;
      return current.map((c) => {
        if (c.id === compId) {
          return {
            ...c,
            parameters: { ...c.parameters, usbPlugged: nextState, dcJackPlugged: false },
          };
        }
        return c;
      });
    });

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
      for (const w of wiresToResolve) {
        const isFromBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
        const isToBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
        const resolved = resolve3DWireToSchematicConnections(w, allWires3d, comps3dList, schCompsList, runningWires);
        if (resolved.length > 0) {
          uncommittedWires3dCache.delete(w.id);
        } else if (w.id.startsWith('wire3d_') && (isFromBb || isToBb)) {
          uncommittedWires3dCache.set(w.id, w);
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
            const prevSrc = generatedWireSourceMapRef.current.get(w.id) || [];
            if (!prevSrc.includes(resolvedId)) {
              generatedWireSourceMapRef.current.set(w.id, [...prevSrc, resolvedId]);
            }
            runningWires.push(newWire);
            spawnedWires.push(newWire);
          }
        }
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
    record3DHistory(activeComponents3d, activeWires3d);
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

    const nextComps3d = [...(independentComponents !== null ? independentComponents : activeComponents3d), c3d];
    const nextSchComps = [...components, newComp];
    const curWires3d = independentWires !== null ? independentWires : activeWires3d;
    const stagedList = curWires3d.filter((w) => w.id.startsWith('wire3d_') || uncommittedWires3dCache.has(w.id));
    const { nextSchWires, spawnedWires } = resolveStaged3DWires(stagedList, curWires3d, nextComps3d, nextSchComps, wires);

    // Update local independent 3D state
    setIndependentComponents(nextComps3d);

    if (onSyncProjectSnapshot && spawnedWires.length > 0) {
      onSyncProjectSnapshot(nextSchComps, nextSchWires);
    } else {
      onAddComponent(newComp);
      spawnedWires.forEach((sw) => onAddWire(sw));
    }
    toast.success(`Spawned ${c3d.label} in 3D workbench.`);
  }, [isAuthenticated, onRequireAuth, components, wires, independentComponents, independentWires, activeComponents3d, activeWires3d, onAddComponent, onAddWire, onSyncProjectSnapshot, record3DHistory, resolveStaged3DWires]);

  // Update component position/rotation handler
  const handleUpdateComponent3D = useCallback((c3d: Component3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('move or rotate 3D components');
      return;
    }
    setIndependentComponents((prev) => {
      const current = prev !== null ? prev : activeComponents3d;
      return current.map((c) => (c.id === c3d.id ? { ...c, ...c3d } : c));
    });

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

      // When component moves on the breadboard, resolve newly completed connections with plugged-in wires
      const nextComps3d = (independentComponents !== null ? independentComponents : activeComponents3d).map((c) =>
        c.id === c3d.id ? { ...c, ...c3d } : c
      );
      const curWires3d = independentWires !== null ? independentWires : activeWires3d;
      const userWires3d = curWires3d.filter((w) => w.id.startsWith('wire3d_') || uncommittedWires3dCache.has(w.id));
      const { nextSchWires, spawnedWires } = resolveStaged3DWires(userWires3d, curWires3d, nextComps3d, components, wires);
      if (onSyncProjectSnapshot) {
        const nextParentComps = components.map((c) => (c.id === c3d.id ? updatedParentComp : c));
        // Skip duplicate per-frame undo pushes; drag-start already captures undo history once
        onSyncProjectSnapshot(nextParentComps, nextSchWires, true);
      } else {
        if (onUpdateComponent) onUpdateComponent(updatedParentComp);
        spawnedWires.forEach((nw) => onAddWire(nw));
      }
    } else if (onUpdateComponent3DPosition) {
      onUpdateComponent3DPosition(c3d.id, c3d.x3d, c3d.y3d, c3d.z3d);
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, independentComponents, independentWires, components, wires, onAddWire, onUpdateComponent, onUpdateComponent3DPosition, onSyncProjectSnapshot, resolveStaged3DWires]);

  // Persist 3D mutations when using independent 3D state so reloads preserve the 3D scene
  useEffect(() => {
    if (!isAuthenticated) return;
    if (independentComponents === null && independentWires === null) return;
    persist3DSnapshot(activeComponents3d, activeWires3d);
  }, [isAuthenticated, independentComponents, independentWires, activeComponents3d, activeWires3d, persist3DSnapshot]);

  const handleMirrorSelected = useCallback(() => {
    if (!isAuthenticated) {
      onRequireAuth?.('flip 3D components');
      return;
    }
    if (!selectedCompId) return;
    const comp = components.find((c) => c.id === selectedCompId);
    const c3d = activeComponents3d.find((c) => c.id === selectedCompId);
    if (!comp || !c3d) return;
    record3DHistory(activeComponents3d, activeWires3d);
    onRecordHistory?.();
    const flipped = flipComponent3D(c3d);
    handleUpdateComponent3D(flipped);
    toast.info(`Flipped ${comp.label} 180° (Yaw: ${flipped.rotY}°)`);
  }, [isAuthenticated, onRequireAuth, selectedCompId, components, activeComponents3d, activeWires3d, record3DHistory, onRecordHistory, handleUpdateComponent3D]);

  // Delete component from 3D studio
  const handleDeleteComponent3D = useCallback((id: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('delete 3D components');
      return;
    }
    record3DHistory(activeComponents3d, activeWires3d);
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
    const isOrphanAfterDelete = (w: Wire3D) => {
      if (w.fromPin.compId === id || w.toPin.compId === id) return true;
      const fromBb = w.fromPin.compId === 'breadboard' || w.fromPin.compId.startsWith('breadboard');
      const toBb = w.toPin.compId === 'breadboard' || w.toPin.compId.startsWith('breadboard');
      if (fromBb && toBb && uncommittedWires3dCache.has(w.id)) {
        const tgA = getHoleTieGroup(w.fromPin.pinId);
        const tgB = getHoleTieGroup(w.toPin.pinId);
        const aOk = Boolean(tgA && (validTieGroupsAfterDelete.has(tgA) || tgA.includes('rail_')));
        const bOk = Boolean(tgB && (validTieGroupsAfterDelete.has(tgB) || tgB.includes('rail_')));
        if (!aOk || !bOk) {
          userDrawnWire3dIdsRef.current.delete(w.id);
          return true;
        }
      }
      return false;
    };

    setIndependentComponents(remainingComps3d);
    setIndependentWires((prev) => {
      const current = prev !== null ? prev : activeWires3d;
      return current.filter((w) => !isOrphanAfterDelete(w));
    });
    for (const [wId, cw] of Array.from(uncommittedWires3dCache.entries())) {
      if (isOrphanAfterDelete(cw)) {
        uncommittedWires3dCache.delete(wId);
      }
    }
    onDeleteComponent(id);
    onSelectComponent(null);
    toast.info('Deleted 3D component and attached wires.');
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, components, getBreadboardHoleForComponentPin, onDeleteComponent, onSelectComponent, record3DHistory]);

  // Add 3D Wire handler
  const handleAddWire3D = useCallback((w3d: Wire3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('connect 3D jumper wires');
      return;
    }
    const curWires3d = independentWires !== null ? independentWires : activeWires3d;
    const isDup = curWires3d.some(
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

    record3DHistory(activeComponents3d, activeWires3d);
    userDrawnWire3dIdsRef.current.add(w3d.id);
    const nextWires3d = [...curWires3d, w3d];
    setIndependentWires(nextWires3d);

    // Resolve the new 3D wire PLUS any staged uncommitted breadboard/rail jumpers (e.g. LoRa SPI/power jumpers)
    const stagedAndNew = [w3d, ...Array.from(uncommittedWires3dCache.values()).filter((cw) => cw.id !== w3d.id)];
    const { nextSchWires, spawnedWires } = resolveStaged3DWires(stagedAndNew, nextWires3d, activeComponents3d, components, wires);

    if (spawnedWires.length > 0 && onSyncProjectSnapshot) {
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
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, independentWires, components, wires, onAddWire, onSyncProjectSnapshot, record3DHistory, resolveStaged3DWires]);

  // Delete 3D wire handler (propagates immediately to backing schematic CircuitWires so Solver drops power to 0)
  const handleDeleteWire3D = useCallback((wireId: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('delete 3D jumper wires');
      return;
    }
    if (generatedWireSourceMapRef.current.size === 0 && wires.length > 0) {
      schematicTo3DWires();
    }
    record3DHistory(activeComponents3d, activeWires3d);
    const targetWire = activeWires3d.find((w) => w.id === wireId);

    const idsToDelete = new Set<string>();
    if (wires.some((w) => w.id === wireId)) idsToDelete.add(wireId);
    wires.forEach((w) => {
      if (w.id.startsWith(`${wireId}_sch_`) || w.id.startsWith(`${wireId}_restored_`)) idsToDelete.add(w.id);
    });
    const mapped = generatedWireSourceMapRef.current.get(wireId);
    if (mapped) {
      mapped.forEach((id) => idsToDelete.add(id));
    }

    // Fallback for battery terminal leads & synthesized direct pin wires so disconnecting in 3D ALWAYS breaks the schematic net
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
              const pinIds = schC?.pins?.map((p) => p.id) || ['1', '2', '3', 'a', 'k', 'r', 'g', 'b', 'cc'];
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
      if (idsToDelete.size === 0) {
        const checkPin = (compId: string, pinId: string) => {
          if (!compId || compId === 'breadboard' || compId.startsWith('breadboard')) return;
          const pL = (pinId || '').toLowerCase();
          wires.forEach((w) => {
            if (
              (w.fromCompId === compId && (w.fromPinId || '').toLowerCase() === pL) ||
              (w.toCompId === compId && (w.toPinId || '').toLowerCase() === pL)
            ) {
              idsToDelete.add(w.id);
            }
          });
        };
        checkPin(targetWire.fromPin.compId, targetWire.fromPin.pinId);
        checkPin(targetWire.toPin.compId, targetWire.toPin.pinId);
      }
    }

    uncommittedWires3dCache.delete(wireId);
    if (independentWires !== null || idsToDelete.size === 0) {
      setIndependentWires((prev) => {
        const current = prev !== null ? prev : activeWires3d;
        return current.filter((w) => w.id !== wireId);
      });
    }

    if (onSyncProjectSnapshot && idsToDelete.size > 0) {
      const nextSchWires = wires.filter((w) => !idsToDelete.has(w.id));
      onSyncProjectSnapshot(components, nextSchWires);
    } else if (onDeleteWire) {
      idsToDelete.forEach((id) => onDeleteWire(id));
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, independentWires, components, wires, onDeleteWire, onSyncProjectSnapshot, record3DHistory, schematicTo3DWires, getBreadboardHoleForComponentPin]);

  // Update 3D Wire handler (e.g. color change)
  const handleUpdateWire3D = useCallback((w3d: Wire3D) => {
    if (!isAuthenticated) {
      onRequireAuth?.('modify 3D jumper wires');
      return;
    }
    record3DHistory(activeComponents3d, activeWires3d);
    const nextWires3d = (independentWires !== null ? independentWires : activeWires3d).map((w) =>
      w.id === w3d.id ? w3d : w
    );
    setIndependentWires(nextWires3d);

    const deletedIds = new Set<string>();
    if (wires.some((w) => w.id === w3d.id)) deletedIds.add(w3d.id);
    wires.forEach((w) => {
      if (w.id.startsWith(`${w3d.id}_sch_`)) deletedIds.add(w.id);
    });
    const mapped = generatedWireSourceMapRef.current.get(w3d.id);
    if (mapped) {
      mapped.forEach((id) => deletedIds.add(id));
    }
    if (onDeleteWire) {
      deletedIds.forEach((id) => onDeleteWire(id));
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
    } else {
      uncommittedWires3dCache.delete(w3d.id);
    }

    const fromIsBbAnchor = w3d.fromPin.compId === 'breadboard' || w3d.fromPin.compId.startsWith('breadboard');
    const toIsBbAnchor = w3d.toPin.compId === 'breadboard' || w3d.toPin.compId.startsWith('breadboard');
    const spawnedWires: CircuitWire[] = [];
    for (let idx = 0; idx < resolved.length; idx++) {
      const rw = resolved[idx];
      const resolvedId = `${w3d.id}_sch_${idx}`;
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
    if (spawnedWires.length > 0) {
      generatedWireSourceMapRef.current.set(w3d.id, spawnedWires.map((sw) => sw.id));
    }
    if (onSyncProjectSnapshot) {
      onSyncProjectSnapshot(components, [...remainingSchematicWires, ...spawnedWires]);
    } else {
      if (onDeleteWire) {
        deletedIds.forEach((id) => onDeleteWire(id));
      }
      spawnedWires.forEach((sw) => onAddWire(sw));
    }
  }, [isAuthenticated, onRequireAuth, activeComponents3d, activeWires3d, independentWires, components, wires, onDeleteWire, onAddWire, onSyncProjectSnapshot, record3DHistory]);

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
            disabled={undoStack3D.length === 0}
            onClick={() => {
              handleUndo3D();
              setStudioMenu(null);
            }}
            className={`w-full text-left px-2 py-1 rounded ${
              undoStack3D.length > 0 ? 'hover:bg-slate-800 cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            Undo 3D (Ctrl+Z)
          </button>
          <button
            type="button"
            disabled={redoStack3D.length === 0}
            onClick={() => {
              handleRedo3D();
              setStudioMenu(null);
            }}
            className={`w-full text-left px-2 py-1 rounded ${
              redoStack3D.length > 0 ? 'hover:bg-slate-800 cursor-pointer' : 'opacity-40 cursor-not-allowed'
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
              onClick={handleUndo3D}
              disabled={undoStack3D.length === 0}
              className={`p-1.5 rounded transition-colors ${
                undoStack3D.length > 0
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
              title="Undo 3D Action (Ctrl+Z)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo3D}
              disabled={redoStack3D.length === 0}
              className={`p-1.5 rounded transition-colors ${
                redoStack3D.length > 0
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
              title="Redo 3D Action (Ctrl+Y)"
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
            record3DHistory(activeComponents3d, activeWires3d);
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
