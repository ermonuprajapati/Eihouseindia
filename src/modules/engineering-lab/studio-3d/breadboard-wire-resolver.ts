import { CircuitComponent, CircuitWire, Component3D, Wire3D } from '@/modules/engineering-lab/types';
import {
  BB830_DEPTH,
  BB830_WIDTH,
  BREADBOARD_SPACING_Z,
  BreadboardHole3D,
  BreadboardOccupancyMap,
  HOLE_BY_ID,
  PITCH_X,
  ROW_Z_MAP,
  ResolvedBreadboardPin,
  START_X,
  areAllPinsInBreadboardHoles,
  computeComponentGroundElevation,
  getBreadboardPinAssignment,
  getComponentPinOffsets,
  getTieGroupForHole as getTieGroupFromTopology,
  isBreadboardMountableComponent,
  resolveBreadboardPinTable,
  resolveComp3DMeta,
  snapComponentToSurface,
} from './breadboard-topology';
import { getDynamicTaxonomyPins3D, isSmdComponent, resolve3DModelType } from './resolve-3d-model';
import {
  getCanonicalPinWorldPos,
  resolveShortestNetWire,
} from '@/components/engineering-lab/Panels/schematic-editor/canonical-geometry';

export interface ResolvedSchematicWire {
  fromCompId: string;
  fromPinId: string;
  toCompId: string;
  toPinId: string;
  color?: string;
  tappedWireId?: string;
  junctionPoint?: { x: number; y: number };
}

/**
 * Returns the electrical tieGroup string for any breadboard hole ID.
 * Respects real solderless breadboard electrical rules:
 * - Rows A-E of column N on board B -> `${B}_tie_col_${N}_top` (isolated from F-J across center ravine)
 * - Rows F-J of column N on board B -> `${B}_tie_col_${N}_bottom`
 * - Power rails -> `${B}_tie_${rail}`
 */
export function getHoleTieGroup(holeId: string): string | null {
  if (!holeId || typeof holeId !== 'string') return null;

  // 1. Check existing topology helper
  const topTg = getTieGroupFromTopology(holeId);
  if (topTg) {
    // Normalize bottom rail tie group names
    if (topTg.includes('rail_bot_') || topTg.includes('rail_bottom_')) {
      const isPos = topTg.includes('pos');
      const prefix = topTg.startsWith('bb3_') ? 'bb3_' : topTg.startsWith('bb2_') ? 'bb2_' : 'bb_';
      return `${prefix}tie_rail_bottom_${isPos ? 'pos' : 'neg'}`;
    }
    return topTg;
  }

  // 2. Determine breadboard prefix (bb_, bb2_, bb3_)
  let prefix = 'bb_';
  let cleanId = holeId;
  if (holeId.startsWith('bb3_')) {
    prefix = 'bb3_';
    cleanId = holeId.slice(4);
  } else if (holeId.startsWith('bb2_')) {
    prefix = 'bb2_';
    cleanId = holeId.slice(4);
  } else if (holeId.startsWith('bb_')) {
    prefix = 'bb_';
    cleanId = holeId.slice(3);
  }

  // 3. Pattern match terminal columns: col_{N}_{Row} or hole_bb{N}_{Row}{Col}
  const colOnlyMatch = cleanId.match(/^col_(\d+)_(top|bottom)$/i);
  if (colOnlyMatch) {
    const col = parseInt(colOnlyMatch[1], 10);
    const isTop = colOnlyMatch[2].toLowerCase() === 'top';
    return `${prefix}tie_col_${col}_${isTop ? 'top' : 'bottom'}`;
  }

  const colRowMatch = cleanId.match(/col_(\d+)_(?:(top|bottom)_)?([A-Ja-j])(?:$|_)/i);
  if (colRowMatch) {
    const col = parseInt(colRowMatch[1], 10);
    const row = colRowMatch[3].toUpperCase();
    const isTop = colRowMatch[2]
      ? colRowMatch[2].toLowerCase() === 'top'
      : ['A', 'B', 'C', 'D', 'E'].includes(row);
    return `${prefix}tie_col_${col}_${isTop ? 'top' : 'bottom'}`;
  }

  const legacyMatch = cleanId.match(/([a-ja-j])(\d+)/i);
  if (legacyMatch) {
    const row = legacyMatch[1].toUpperCase();
    const col = parseInt(legacyMatch[2], 10);
    const isTop = ['A', 'B', 'C', 'D', 'E'].includes(row);
    return `${prefix}tie_col_${col}_${isTop ? 'top' : 'bottom'}`;
  }

  // 4. Pattern match power rails
  if (cleanId.includes('rail')) {
    const isTop = cleanId.includes('top');
    const isPos = cleanId.includes('pos') || cleanId.includes('+');
    const railName = `${isTop ? 'top' : 'bottom'}_${isPos ? 'pos' : 'neg'}`;
    return `${prefix}tie_rail_${railName}`;
  }

  return null;
}

interface ComponentWithPinHoles extends Component3D {
  pinHoles?: Record<string, string>;
}

interface WireWithHoles extends Wire3D {
  fromHole?: string;
  toHole?: string;
}

/**
 * Resolves the breadboard hole for a component's lead pin based on its 3D position and footprint.
 * Delegates strictly to the Single Source of Truth in breadboard-topology.ts.
 */
export function getComponentPinHole(comp: Component3D, pinId: string): string | null {
  if (!comp || !pinId) return null;
  return getBreadboardPinAssignment(comp, pinId, 3)?.holeId || null;
}

// Disjoint Set / Union-Find for electrical nets
class NetUnionFind {
  private parent = new Map<string, string>();

  find(i: string): string {
    if (!this.parent.has(i)) this.parent.set(i, i);
    if (this.parent.get(i) !== i) {
      this.parent.set(i, this.find(this.parent.get(i)!));
    }
    return this.parent.get(i)!;
  }

  union(i: string, j: string) {
    const rootI = this.find(i);
    const rootJ = this.find(j);
    if (rootI !== rootJ) {
      this.parent.set(rootI, rootJ);
    }
  }

  connected(i: string, j: string): boolean {
    return this.find(i) === this.find(j);
  }
}

// Project a point onto a line segment
function projectPointToSegment(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number }
): { x: number; y: number; dist: number } | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return null;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  if (t < 0.05 || t > 0.95) return null; // strictly interior, avoid right on corners
  const projX = Math.round(a.x + t * dx);
  const projY = Math.round(a.y + t * dy);
  const dist = Math.hypot(p.x - projX, p.y - projY);
  return { x: projX, y: projY, dist };
}

/**
 * Canonicalizes a raw 3D pin identifier to match the exact CircuitPin.id on the schematic component.
 */
export function canonicalizePinIdForSchematic(comp: CircuitComponent | undefined, rawPinId: string): string {
  if (!comp || !comp.pins || comp.pins.length === 0) return rawPinId;
  const raw = String(rawPinId).trim();
  const rawLower = raw.toLowerCase();

  // 1. Exact match first
  const exact = comp.pins.find((p) => p.id === raw);
  if (exact) return exact.id;

  // 2. Case-insensitive ID or name match
  const caseMatch = comp.pins.find(
    (p) => p.id.toLowerCase() === rawLower || p.name?.toLowerCase() === rawLower
  );
  if (caseMatch) return caseMatch.id;

  // 3. Anode / Pin 1 / Pos aliases
  const posAliases = ['a', 'anode', '1', '+', 'pos', 'p', 'in'];
  if (posAliases.includes(rawLower)) {
    const found = comp.pins.find((p) => {
      const pid = p.id.toLowerCase();
      const pname = (p.name || '').toLowerCase();
      return posAliases.includes(pid) || posAliases.includes(pname);
    });
    if (found) return found.id;
  }

  // 4. Cathode / Pin 2 / Neg aliases
  const negAliases = ['k', 'cathode', '2', '-', 'neg', 'n', 'out'];
  if (negAliases.includes(rawLower)) {
    const found = comp.pins.find((p) => {
      const pid = p.id.toLowerCase();
      const pname = (p.name || '').toLowerCase();
      return negAliases.includes(pid) || negAliases.includes(pname);
    });
    if (found) return found.id;
  }

  // 5. GND aliases
  const gndAliases = ['gnd', 'gnd1', 'gnd2', 'gnd3', 'ground', '0v'];
  if (gndAliases.includes(rawLower)) {
    const found = comp.pins.find((p) => {
      const pid = p.id.toLowerCase();
      const pname = (p.name || '').toLowerCase();
      return gndAliases.includes(pid) || gndAliases.includes(pname);
    });
    if (found) return found.id;
  }

  // 6. Power aliases
  const pwrAliases = ['vcc', '5v', '3v3', '3.3v', 'vin', 'vdd', 'p', '+'];
  if (pwrAliases.includes(rawLower)) {
    const found = comp.pins.find((p) => {
      const pid = p.id.toLowerCase();
      const pname = (p.name || '').toLowerCase();
      return pwrAliases.includes(pid) || pwrAliases.includes(pname);
    });
    if (found) return found.id;
  }

  // 7. Digital/Analog MCU pins: strip or add 'd'/'a' prefix
  const strippedD = rawLower.replace(/^d/, '');
  const foundD = comp.pins.find(
    (p) => p.id.toLowerCase() === strippedD || p.id.toLowerCase() === `d${strippedD}`
  );
  if (foundD) return foundD.id;

  const strippedA = rawLower.replace(/^a/, '');
  const foundA = comp.pins.find(
    (p) => p.id.toLowerCase() === strippedA || p.id.toLowerCase() === `a${strippedA}`
  );
  if (foundA) return foundA.id;

  // 8. RF/LoRa SPI & control aliases matched only against existing component pins
  const rfAliasGroups = [
    ['reset', 'rst', 'res'],
    ['nss', 'cs', 'csn', 'ss'],
    ['dio0', 'irq', 'g0', 'dio'],
    ['scl', 'sck', 'scl0'],
  ];
  for (const grp of rfAliasGroups) {
    if (grp.includes(rawLower)) {
      const foundRf = comp.pins.find(
        (p) => grp.includes(p.id.toLowerCase()) || grp.includes((p.name || '').toLowerCase())
      );
      if (foundRf) return foundRf.id;
    }
  }

  return rawPinId;
}

/**
 * Resolves a 3D jumper wire to its real component-to-component electrical connections.
 * Enforces strict 1-edge shortest-path / MST net resolution:
 * 1. Resolves candidate pins with priority to exact clicked breadboard column.
 * 2. Skips wire creation if endpoints are already in the same electrical net (0 redundant parallel wires).
 * 3. Chooses exactly 1 shortest Euclidean pair.
 * 4. Auto-taps the closest existing wire segment of that net if closer by >= 15px.
 * 5. Returns at most 1 wire, preserving clean default schematic wire color.
 */
export function resolve3DWireToSchematicConnections(
  w3d: Wire3D,
  allWires3d: Wire3D[],
  components3d: Component3D[],
  schematicComponents: CircuitComponent[],
  schematicWires: CircuitWire[] = []
): ResolvedSchematicWire[] {
  const parseEndpoint = (raw: unknown): { compId: string; pinId: string } | null => {
    if (!raw) return null;
    if (typeof raw === 'object' && raw !== null && 'compId' in raw && 'pinId' in raw) {
      const obj = raw as { compId: unknown; pinId: unknown };
      return { compId: String(obj.compId), pinId: String(obj.pinId) };
    }
    if (typeof raw === 'string') {
      if (raw.includes(':')) {
        const [c, p] = raw.split(':');
        return { compId: c, pinId: p };
      }
      return { compId: 'breadboard', pinId: raw };
    }
    return null;
  };

  const parsedFrom = parseEndpoint(w3d?.fromPin || (w3d as WireWithHoles)?.fromHole);
  const parsedTo = parseEndpoint(w3d?.toPin || (w3d as WireWithHoles)?.toHole);
  if (!parsedFrom || !parsedTo) return [];
  if (
    (parsedFrom.compId === 'breadboard' || parsedFrom.compId.startsWith('breadboard')) &&
    (parsedTo.compId === 'breadboard' || parsedTo.compId.startsWith('breadboard'))
  ) {
    const exactFromTg = getHoleTieGroup(parsedFrom.pinId);
    const exactToTg = getHoleTieGroup(parsedTo.pinId);
    if (exactFromTg && exactToTg && exactFromTg === exactToTg) return [];
  }

  // Build a set of valid schematic component IDs
  const validCompIds = new Set(
    schematicComponents && schematicComponents.length > 0
      ? schematicComponents.map((c) => c.id)
      : components3d.map((c) => c.id)
  );

  // 1. Map every component pin to its breadboard tieGroup
  const pinsByTieGroup = new Map<string, Array<{ compId: string; pinId: string }>>();
  for (const comp3d of components3d) {
    if (!validCompIds.has(comp3d.id)) continue;

    // Check possible pin IDs
    const schComp = schematicComponents?.find((c) => c.id === comp3d.id);
    const pinsToCheck: string[] = [];
    if (schComp?.pins && schComp.pins.length > 0) {
      pinsToCheck.push(...schComp.pins.map((sp) => sp.id));
    }
    const customComp = comp3d as ComponentWithPinHoles & { parameters?: { pinHoles?: Record<string, string> } };
    const ph = customComp.pinHoles || customComp.parameters?.pinHoles;
    if (ph) {
      for (const k of Object.keys(ph)) {
        pinsToCheck.push(k);
      }
    }
    if (comp3d.type === 'LED' || comp3d.type === 'led') pinsToCheck.push('a', 'k', '1', '2', 'anode', 'cathode');
    else if (comp3d.type === 'TIMER_555' || comp3d.type.includes('DIP') || comp3d.type.startsWith('MCU_') || comp3d.type.startsWith('IC_') || comp3d.type.startsWith('LOGIC_')) {
      const dipLimit = (schComp?.pins?.length && schComp.pins.length > 16) ? schComp.pins.length : ((comp3d.footprint || '').includes('40') || (comp3d.value || '').toUpperCase().includes('AT89')) ? 40 : 28;
      for (let i = 1; i <= dipLimit; i++) pinsToCheck.push(String(i));
    } else if (
      `${comp3d.type} ${String(customComp.parameters?.originalType || '')} ${comp3d.footprint || ''} ${comp3d.value || ''} ${comp3d.label || ''}`.toUpperCase().includes('LORA') ||
      `${comp3d.type} ${String(customComp.parameters?.originalType || '')}`.toUpperCase().includes('SX127')
    ) {
      pinsToCheck.push('gnd', 'vcc', '3.3v', 'miso', 'mosi', 'sck', 'nss', 'reset', 'dio0', '1', '2', '3', '4', '5', '6', '7', '8');
    } else {
      pinsToCheck.push('1', '2', 'a', 'b', 'c', 'd', 'r', 'g', 'cc');
    }

    const seenPins = new Set<string>();
    for (const p of pinsToCheck) {
      const hole = getComponentPinHole(comp3d, p);
      if (!hole) continue;
      const tg = getHoleTieGroup(hole);
      if (!tg) continue;

      // Canonicalize pinId if component is in schematicComponents
      const canonicalPinId = canonicalizePinIdForSchematic(schComp, p);
      if (schComp?.pins && schComp.pins.length > 0 && !schComp.pins.some((sp) => sp.id === canonicalPinId)) continue;

      if (seenPins.has(canonicalPinId)) continue;
      seenPins.add(canonicalPinId);

      const list = pinsByTieGroup.get(tg) || [];
      list.push({ compId: comp3d.id, pinId: canonicalPinId });
      pinsByTieGroup.set(tg, list);
    }
  }

  // 1b. Seed Power Rails (+ / -)
  const gndComp = schematicComponents?.find((c) => c.type === 'GROUND' || c.id.toLowerCase().startsWith('gnd'));
  const batComp = schematicComponents?.find((c) => c.type === 'BATTERY' || c.type === 'BATTERY_9V' || c.id.toLowerCase().startsWith('bat'));
  const prefixes = ['bb_', 'bb2_', 'bb3_'];
  for (const prefix of prefixes) {
    if (batComp) {
      const posPin = batComp.pins?.find((p) => ['p', '+', 'pos'].includes(p.id.toLowerCase()))?.id || 'p';
      for (const rail of [`${prefix}tie_rail_top_pos`, `${prefix}tie_rail_bottom_pos`]) {
        const list = pinsByTieGroup.get(rail) || [];
        if (!list.some((item) => item.compId === batComp.id && item.pinId === posPin)) {
          list.push({ compId: batComp.id, pinId: posPin });
          pinsByTieGroup.set(rail, list);
        }
      }
    }
    const negComp = gndComp || batComp;
    if (negComp) {
      const negPin = gndComp
        ? (gndComp.pins?.[0]?.id || '1')
        : (batComp?.pins?.find((p) => ['n', '-', 'neg'].includes(p.id.toLowerCase()))?.id || 'n');
      for (const rail of [`${prefix}tie_rail_top_neg`, `${prefix}tie_rail_bottom_neg`]) {
        const list = pinsByTieGroup.get(rail) || [];
        if (!list.some((item) => item.compId === negComp.id && item.pinId === negPin)) {
          list.push({ compId: negComp.id, pinId: negPin });
          pinsByTieGroup.set(rail, list);
        }
      }
    }
  }

  // 1c. Seed Existing Bridged Off-Board Pins (Arduino / Battery / Modules already plugged into breadboard holes)
  const allWires = allWires3d || [w3d];
  for (const wire of allWires) {
    if (wire === w3d || (wire.id && w3d.id && wire.id === w3d.id)) continue;
    const wFrom = parseEndpoint(wire?.fromPin || (wire as WireWithHoles)?.fromHole);
    const wTo = parseEndpoint(wire?.toPin || (wire as WireWithHoles)?.toHole);
    if (!wFrom || !wTo) continue;

    const fromIsBb = wFrom.compId === 'breadboard' || wFrom.compId.startsWith('breadboard');
    const toIsBb = wTo.compId === 'breadboard' || wTo.compId.startsWith('breadboard');

    let compEnd: { compId: string; pinId: string } | null = null;
    let holeEnd: { compId: string; pinId: string } | null = null;
    if (!fromIsBb && validCompIds.has(wFrom.compId) && toIsBb) {
      compEnd = wFrom;
      holeEnd = wTo;
    } else if (!toIsBb && validCompIds.has(wTo.compId) && fromIsBb) {
      compEnd = wTo;
      holeEnd = wFrom;
    }

    if (compEnd && holeEnd) {
      const tg = getHoleTieGroup(holeEnd.pinId);
      if (tg) {
        const schComp = schematicComponents?.find((c) => c.id === compEnd!.compId);
        const canonicalPinId = canonicalizePinIdForSchematic(schComp, compEnd.pinId);
        const list = pinsByTieGroup.get(tg) || [];
        if (!list.some((item) => item.compId === compEnd!.compId && item.pinId === canonicalPinId)) {
          list.push({ compId: compEnd!.compId, pinId: canonicalPinId });
          pinsByTieGroup.set(tg, list);
        }
      }
    }
  }

  // 2. Build tieGroup adjacency graph using breadboard-to-breadboard jumper wires
  const tieGroupGraph = new Map<string, Set<string>>();
  const addEdge = (a: string, b: string) => {
    if (a === b) return;
    if (!tieGroupGraph.has(a)) tieGroupGraph.set(a, new Set());
    if (!tieGroupGraph.has(b)) tieGroupGraph.set(b, new Set());
    tieGroupGraph.get(a)!.add(b);
    tieGroupGraph.get(b)!.add(a);
  };

  for (const wire of allWires) {
    if (wire === w3d || (wire.id && w3d.id && wire.id === w3d.id)) continue;
    const wFrom = parseEndpoint(wire?.fromPin || (wire as WireWithHoles)?.fromHole);
    const wTo = parseEndpoint(wire?.toPin || (wire as WireWithHoles)?.toHole);
    if (!wFrom || !wTo) continue;
    const isFromBb = wFrom.compId === 'breadboard' || wFrom.compId.startsWith('breadboard');
    const isToBb = wTo.compId === 'breadboard' || wTo.compId.startsWith('breadboard');
    if (isFromBb && isToBb) {
      const tgA = getHoleTieGroup(wFrom.pinId);
      const tgB = getHoleTieGroup(wTo.pinId);
      if (tgA && tgB) addEdge(tgA, tgB);
    }
  }

  // Helper to find all tieGroups in the same connected component
  const getConnectedTieGroups = (startTg: string): Set<string> => {
    const visited = new Set<string>();
    const queue = [startTg];
    visited.add(startTg);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const neighbors = tieGroupGraph.get(curr);
      if (neighbors) {
        for (const n of neighbors) {
          if (!visited.has(n)) {
            visited.add(n);
            queue.push(n);
          }
        }
      }
    }
    return visited;
  };

  // 3. Build Union-Find of ALL existing electrical nets from schematicWires
  const uf = new NetUnionFind();
  for (const sw of schematicWires) {
    const k1 = `${sw.fromCompId}:${sw.fromPinId}`;
    const k2 = `${sw.toCompId}:${sw.toPinId}`;
    uf.union(k1, k2);
    if (sw.tappedWireId) {
      const parentWire = schematicWires.find((w) => w.id === sw.tappedWireId);
      if (parentWire) {
        uf.union(k1, `${parentWire.fromCompId}:${parentWire.fromPinId}`);
      }
    }
  }

  // 4. Resolve endpoint candidate pins, prioritizing exact clicked column
  interface CandidatePin {
    compId: string;
    pinId: string;
    isDirectHole: boolean;
  }

  const resolveEndpoint = (endpoint: { compId: string; pinId: string }): CandidatePin[] => {
    const isBb = endpoint.compId === 'breadboard' || endpoint.compId.startsWith('breadboard');
    if (!isBb) {
      const schComp = schematicComponents?.find((c) => c.id === endpoint.compId);
      const canonPin = canonicalizePinIdForSchematic(schComp, endpoint.pinId);
      return [{ compId: endpoint.compId, pinId: canonPin, isDirectHole: true }];
    }

    const exactTg = getHoleTieGroup(endpoint.pinId);
    if (!exactTg) return [];

    const directPins: CandidatePin[] = (pinsByTieGroup.get(exactTg) || []).map((p) => ({
      ...p,
      isDirectHole: true,
    }));

    const connectedTgs = getConnectedTieGroups(exactTg);
    const bridgedPins: CandidatePin[] = [];
    for (const group of connectedTgs) {
      if (group === exactTg) continue;
      const pins = pinsByTieGroup.get(group);
      if (pins) {
        bridgedPins.push(...pins.map((p) => ({ ...p, isDirectHole: false })));
      }
    }

    // Merge direct and bridged pins (deduped), preserving isDirectHole score priority in bestPair
    const seenCandKeys = new Set<string>();
    const merged: CandidatePin[] = [];
    for (const cand of [...directPins, ...bridgedPins]) {
      const ck = `${cand.compId}:${cand.pinId}`;
      if (!seenCandKeys.has(ck)) {
        seenCandKeys.add(ck);
        merged.push(cand);
      }
    }
    return merged;
  };

  const fromCandidates = resolveEndpoint(parsedFrom);
  const toCandidates = resolveEndpoint(parsedTo);

  if (fromCandidates.length === 0 || toCandidates.length === 0) {
    return [];
  }

  // Check if ANY pin on Side A is ALREADY in the same net as ANY pin on Side B
  for (const f of fromCandidates) {
    const fKey = `${f.compId}:${f.pinId}`;
    for (const t of toCandidates) {
      const tKey = `${t.compId}:${t.pinId}`;
      if (f.compId === t.compId && f.pinId === t.pinId) return [];
      if (uf.connected(fKey, tKey)) {
        return []; // Already electrically joined -> ZERO redundant parallel wires!
      }
    }
  }

  // Helper to get 2D schematic coordinates of a pin
  const getPinPos = (compId: string, pinId: string): { x: number; y: number } => {
    const schComp = schematicComponents?.find((c) => c.id === compId);
    if (schComp) {
      return getCanonicalPinWorldPos(schComp, pinId);
    }
    const c3d = components3d.find((c) => c.id === compId);
    return { x: c3d?.x3d ?? 0, y: c3d?.z3d ?? 0 };
  };

  // 5. Pick EXACTLY ONE best pair (bestA, bestB)
  let bestPair: { a: CandidatePin; b: CandidatePin; dist: number } | null = null;

  for (const f of fromCandidates) {
    const posA = getPinPos(f.compId, f.pinId);
    for (const t of toCandidates) {
      if (f.compId === t.compId && f.pinId === t.pinId) continue;
      const posB = getPinPos(t.compId, t.pinId);
      const dist = Math.hypot(posA.x - posB.x, posA.y - posB.y);

      if (!bestPair) {
        bestPair = { a: f, b: t, dist };
        continue;
      }

      const curScore = (bestPair.a.isDirectHole ? 2 : 0) + (bestPair.b.isDirectHole ? 2 : 0);
      const newScore = (f.isDirectHole ? 2 : 0) + (t.isDirectHole ? 2 : 0);

      if (newScore > curScore) {
        bestPair = { a: f, b: t, dist };
      } else if (newScore === curScore && dist < bestPair.dist) {
        bestPair = { a: f, b: t, dist };
      }
    }
  }

  if (!bestPair) return [];

  const { a: bestA, b: bestB } = bestPair;

  // 6. Auto-Tap Nearest Existing Wire of That Net (Shortest Path Junction!) via unified resolver
  const resolved = resolveShortestNetWire(
    bestA.compId,
    bestA.pinId,
    bestB.compId,
    bestB.pinId,
    schematicComponents,
    schematicWires,
    undefined,
    10
  );

  if (resolved.skipDuplicate) {
    return [];
  }

  // Preserve clean default schematic wire color (never force jarring red on normal signal wires)
  let resolvedColor: string | undefined = undefined;
  if (w3d.color && w3d.color !== '#EF4444' && w3d.color.toLowerCase() !== '#ff0000') {
    resolvedColor = w3d.color;
  }

  const fromComp = schematicComponents?.find((c) => c.id === resolved.fromCompId);
  const toComp = schematicComponents?.find((c) => c.id === resolved.toCompId);
  const finalFromPin = canonicalizePinIdForSchematic(fromComp, resolved.fromPinId);
  const finalToPin = canonicalizePinIdForSchematic(toComp, resolved.toPinId);

  return [
    {
      fromCompId: resolved.fromCompId,
      fromPinId: finalFromPin,
      toCompId: resolved.toCompId,
      toPinId: finalToPin,
      color: resolvedColor,
      tappedWireId: resolved.tappedWireId,
      junctionPoint: resolved.junctionPoint,
    },
  ];
}

export function mapCircuitCompTo3DTypeCanonical(comp: CircuitComponent): string {
  const type = comp.type || '';
  const model3d = comp.model3d || '';
  const tmplId = comp.templateId || '';

  if (type === 'GROUND' || type === 'EARTH_PE') return type;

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
    if (
      type === 'CAPACITOR' &&
      !type.includes('ELECTROLYTIC') &&
      !type.includes('TANTALUM') &&
      !model3d.includes('can') &&
      !model3d.includes('radial') &&
      !comp.parameters?.polarized
    ) {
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

export interface AutoSyncCircuitResult {
  components3d: Component3D[];
  wires3d: Wire3D[];
  pinTablesByCompId: Map<string, Map<string, ResolvedBreadboardPin>>;
  wireSourceMap: Map<string, string[]>;
}

/**
 * Shared Circuit-to-3D Breadboard Auto-Sync & 1:1 Wire Routing Engine.
 * Used identically by Virtual3dStudio and Vitest verification suites.
 */
export function autoSyncCircuitToBreadboard(
  components: CircuitComponent[],
  wires: CircuitWire[],
  options: { breadboardCount?: number; forceAutoLayout?: boolean } = {}
): AutoSyncCircuitResult {
  const rawBbCount = options.breadboardCount !== undefined ? options.breadboardCount : 1;
  const breadboardCount = Math.max(0, Math.min(3, rawBbCount));
  const hasBreadboard = breadboardCount > 0;
  const physicalComponents = components.filter(
    (c) =>
      c.type !== 'GROUND' &&
      c.type !== 'EARTH_PE' &&
      c.type !== 'VCC' &&
      c.type !== 'POWER_VCC' &&
      !c.id.toLowerCase().startsWith('gnd')
  );

  const cleanParams = (comp: CircuitComponent): Record<string, string | number | boolean> => {
    const res: Record<string, string | number | boolean> = { ...(comp.parameters || {}) };
    if (comp.model3d) res.model3d = comp.model3d;
    if (comp.footprint) res.footprint = comp.footprint;
    if (comp.packageType) res.packageType = comp.packageType;
    if (comp.mirrored !== undefined) res.mirrored = comp.mirrored;
    if (!res.originalType) res.originalType = comp.type;
    return res;
  };

  const getPriority = (mappedType: string, comp: CircuitComponent): number => {
    const t = String(comp.parameters?.originalType || comp.type || mappedType).toUpperCase();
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
    if (!isBreadboardMountableComponent({ ...comp, type: mappedType, parameters: { ...comp.parameters, originalType: comp.type } })) {
      return 3;
    }
    if (t.includes('OLED') || t.includes('MPU6050') || t.includes('NANO') || t.includes('ESP32') || t.includes('PICO') || t === 'HC_SR04' || t === 'SENSOR_ULTRASONIC' || t.includes('BLUETOOTH') || t.includes('HC05')) {
      return 2;
    }
    return 1;
  };

  const isRavineStraddler = (t: string, comp: CircuitComponent): boolean => {
    const upper = t.toUpperCase();
    if (upper === 'SMD_CHIP_IC') return false;
    const fp = (comp.footprint || '').toUpperCase();
    const origU = (comp.type || '').toUpperCase();
    const dipHint = `${upper} ${origU} ${fp} ${comp.templateId || ''} ${comp.value || ''} ${comp.label || ''}`.toUpperCase();
    if (fp.includes('SOP') || fp.includes('SOIC') || fp.includes('QFP') || fp.includes('QFN') || fp.includes('BGA') || fp.includes('TSSOP')) {
      return false;
    }
    return (
      dipHint.includes('555') ||
      dipHint.includes('358') ||
      dipHint.includes('324') ||
      dipHint.includes('741') ||
      dipHint.includes('393') ||
      dipHint.includes('74HC') ||
      dipHint.includes('CD40') ||
      dipHint.includes('2003') ||
      dipHint.includes('293') ||
      dipHint.includes('ATMEGA') ||
      dipHint.includes('AT89') ||
      dipHint.includes('89S52') ||
      dipHint.includes('DIP') ||
      upper === 'DIP_IC' ||
      upper === 'DIP_PACKAGE' ||
      upper === 'ARDUINO_NANO' ||
      upper === 'ESP32_DEVKIT' ||
      upper === 'ESP32_S3' ||
      upper === 'ESP32_C3' ||
      upper === 'ESP8266_NODEMCU' ||
      upper.includes('NODEMCU') ||
      upper.includes('BLUEPILL') ||
      upper.includes('PICO') ||
      upper.includes('LORA')
    );
  };

  const getStraddlerSpan = (t: string, comp: CircuitComponent): number => {
    const offs = getComponentPinOffsets(t, comp as unknown as Component3D);
    if (offs.length >= 2) {
      const spanMm = Math.max(...offs.map((o) => o.x)) - Math.min(...offs.map((o) => o.x));
      return Math.max(4, Math.round(spanMm / PITCH_X) + 1);
    }
    return 4;
  };

  const sortedComps = [...physicalComponents].sort((a, b) => {
    const tA = mapCircuitCompTo3DTypeCanonical(a);
    const tB = mapCircuitCompTo3DTypeCanonical(b);
    const pA = getPriority(tA, a);
    const pB = getPriority(tB, b);
    const effPA = pA === 1 && !isRavineStraddler(tA, a) ? 1.5 : pA;
    const effPB = pB === 1 && !isRavineStraddler(tB, b) ? 1.5 : pB;
    return effPA - effPB;
  });

  const boardBlockedCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
  const boardTopCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
  const boardBottomCols: Array<Set<number>> = Array.from({ length: 3 }, () => new Set<number>());
  const occupiedHoleIds = new Set<string>();
  const posMap = new Map<string, { x3d: number; y3d: number; z3d: number; rotY: number; rotX: number; rotZ: number }>();

  let mcuIdx = 0;
  let batteryIdx = 0;
  let offboardIdx = 0;

  // Pass 1: Preserve valid existing 3D coordinates stored on EngineeringLabApp components
  if (!options.forceAutoLayout) {
    for (const comp of sortedComps) {
      if (typeof comp.x3d !== 'number' || typeof comp.z3d !== 'number') continue;
      const mappedType = mapCircuitCompTo3DTypeCanonical(comp);
      const prio = getPriority(mappedType, comp);
      const baseTemp: Component3D = {
        id: comp.id,
        type: mappedType,
        templateId: comp.templateId,
        footprint: comp.footprint,
        label: comp.label,
        value: comp.value,
        pins: comp.pins,
        parameters: cleanParams(comp),
        x3d: comp.x3d,
        y3d: comp.y3d ?? (hasBreadboard ? 8.5 : 0),
        z3d: comp.z3d,
        rotY: 0,
      };
      const offs = getComponentPinOffsets(mappedType, baseTemp);
      const isInlineHeader = offs.length >= 3 && offs.every((o) => Math.abs(o.z) < 0.3);
      let rotY = comp.rot3d !== undefined ? comp.rot3d : (comp.rotation ?? 0);
      if (comp.rot3d === undefined && isInlineHeader && Math.abs(Math.sin((rotY * Math.PI) / 180)) > 0.1) {
        rotY = 0;
      }
      const rotX = typeof comp.parameters?.rotX === 'number' ? comp.parameters.rotX : 0;
      const rotZ = typeof comp.parameters?.rotZ === 'number' ? comp.parameters.rotZ : 0;
      const rotRad = (rotY * Math.PI) / 180;

      if (prio >= 3 || !hasBreadboard) {
        if (prio === 5) mcuIdx++;
        else if (prio === 4) batteryIdx++;
        else if (prio === 3) offboardIdx++;
        const computedY =
          comp.parameters?.manualElevation && typeof comp.y3d === 'number'
            ? comp.y3d
            : computeComponentGroundElevation(mappedType, comp.x3d, comp.z3d, hasBreadboard, rotRad, breadboardCount, baseTemp);
        posMap.set(comp.id, { x3d: comp.x3d, y3d: computedY, z3d: comp.z3d, rotY, rotX, rotZ });
        continue;
      }

      const isSeatedValid =
        Math.abs(comp.x3d) <= 82.5 &&
        areAllPinsInBreadboardHoles(mappedType, comp.x3d, comp.z3d, rotRad, breadboardCount, { ...baseTemp, rotY });
      if (!isSeatedValid) continue;

      const candComp3d: Component3D = { ...baseTemp, rotY, rotX, rotZ };
      const table = resolveBreadboardPinTable(candComp3d, breadboardCount);
      const holes = Array.from(table.values());
      if (holes.length === 0 || holes.some((h) => occupiedHoleIds.has(h.holeId))) continue;

      const isStraddler = isRavineStraddler(mappedType, comp);
      holes.forEach((h) => {
        occupiedHoleIds.add(h.holeId);
        const bIdx = h.holeId.startsWith('bb3_') ? 2 : h.holeId.startsWith('bb2_') ? 1 : 0;
        if (isStraddler) {
          boardBlockedCols[bIdx].add(h.col);
        } else if (h.tieGroup.endsWith('_top')) {
          boardTopCols[bIdx].add(h.col);
        } else {
          boardBottomCols[bIdx].add(h.col);
        }
      });
      const computedY =
        comp.parameters?.manualElevation && typeof comp.y3d === 'number'
          ? comp.y3d
          : computeComponentGroundElevation(mappedType, comp.x3d, comp.z3d, true, rotRad, breadboardCount, candComp3d);
      posMap.set(comp.id, { x3d: comp.x3d, y3d: computedY, z3d: comp.z3d, rotY, rotX, rotZ });
    }
  }

  // Pass 2: Priority-based collision-free placement for unplaced or invalid/stale components
  for (const comp of sortedComps) {
    if (posMap.has(comp.id)) continue;
    const mappedType = mapCircuitCompTo3DTypeCanonical(comp);
    const prio = getPriority(mappedType, comp);

    if (prio === 5) {
      const x3d = mcuIdx * 105;
      const z3d = 65;
      mcuIdx++;
      posMap.set(comp.id, {
        x3d,
        y3d: computeComponentGroundElevation(mappedType, x3d, z3d, hasBreadboard, 0, breadboardCount, comp as unknown as Component3D),
        z3d,
        rotY: 0,
        rotX: 0,
        rotZ: 0,
      });
      continue;
    }

    if (prio === 4) {
      const x3d = -110 - batteryIdx * 35;
      const z3d = 0;
      batteryIdx++;
      posMap.set(comp.id, {
        x3d,
        y3d: computeComponentGroundElevation(mappedType, x3d, z3d, hasBreadboard, 0, breadboardCount, comp as unknown as Component3D),
        z3d,
        rotY: 0,
        rotX: 0,
        rotZ: 0,
      });
      continue;
    }

    if (prio === 3 || !hasBreadboard) {
      const col = offboardIdx % 2;
      const row = Math.floor(offboardIdx / 2);
      const x3d = hasBreadboard ? 122 + col * 65 : -60 + col * 55;
      const z3d = hasBreadboard ? -15 + row * 55 : -25 + row * 40;
      offboardIdx++;
      posMap.set(comp.id, {
        x3d,
        y3d: computeComponentGroundElevation(mappedType, x3d, z3d, hasBreadboard, 0, breadboardCount, comp as unknown as Component3D),
        z3d,
        rotY: 0,
        rotX: 0,
        rotZ: 0,
      });
      continue;
    }

    const tempComp: Component3D = {
      id: comp.id,
      type: mappedType,
      templateId: comp.templateId,
      footprint: comp.footprint,
      label: comp.label,
      value: comp.value,
      pins: comp.pins,
      parameters: cleanParams(comp),
      x3d: 0,
      y3d: 8.5,
      z3d: 0,
      rotY: 0,
    };
    const offsets = getComponentPinOffsets(mappedType, tempComp);
    const isStraddler = isRavineStraddler(mappedType, comp);

    let placed = false;
    if (isStraddler) {
      const span = getStraddlerSpan(mappedType, comp);
      const halfSpan = Math.ceil(span / 2);
      const candidateCols =
        span <= 6 && boardBlockedCols[0].size === 0
          ? [31, 24, 16, 30, 44, 8, 22, 36, 50, ...Array.from({ length: 57 }, (_, i) => i + 4)]
          : [16, 30, 44, 8, 22, 36, 50, ...Array.from({ length: 57 }, (_, i) => i + 4)];
      for (let b = 0; b < breadboardCount && !placed; b++) {
        for (const col of candidateCols) {
          if (col - halfSpan < 2 || col + halfSpan > 62) continue;
          let conflict = false;
          for (let oc = col - halfSpan - 1; oc <= col + halfSpan + 1; oc++) {
            if (boardBlockedCols[b].has(oc) || boardTopCols[b].has(oc) || boardBottomCols[b].has(oc)) {
              conflict = true;
              break;
            }
          }
          if (conflict) continue;
          const snapped = snapComponentToSurface(
            { ...tempComp, x3d: START_X + (col - 1) * PITCH_X, z3d: -b * BREADBOARD_SPACING_Z, rotY: 0 },
            true,
            breadboardCount,
            true
          );
          const table = resolveBreadboardPinTable(snapped, breadboardCount);
          const holes = Array.from(table.values());
          if (holes.length === 0 || holes.some((h) => occupiedHoleIds.has(h.holeId))) continue;
          holes.forEach((h) => {
            occupiedHoleIds.add(h.holeId);
            boardBlockedCols[b].add(h.col);
          });
          posMap.set(comp.id, { x3d: snapped.x3d, y3d: snapped.y3d, z3d: snapped.z3d, rotY: snapped.rotY ?? 0, rotX: 0, rotZ: 0 });
          placed = true;
          break;
        }
      }
    } else {
      const maxAbsX = offsets.length > 0 ? Math.max(...offsets.map((o) => Math.abs(o.x))) : 5.08;
      const halfSpanCols = Math.max(1, Math.ceil(maxAbsX / PITCH_X));
      const baseCandidateCols = [8, 16, 24, 32, 40, 48, 56, ...Array.from({ length: 59 }, (_, i) => i + 3)];
      for (let b = 0; b < breadboardCount && !placed; b++) {
        const compU = `${mappedType} ${comp.type} ${comp.footprint || ''} ${comp.model3d || ''}`.toUpperCase();
        const isFrontHeaderNegZ =
          compU.includes('OLED') ||
          compU.includes('SSD1306') ||
          compU.includes('MPU6050') ||
          compU.includes('GY521') ||
          compU.includes('TFT');

        let tryTopFirst = isFrontHeaderNegZ
          ? false
          : boardTopCols[b].size <= boardBottomCols[b].size;
        let candidateCols = baseCandidateCols;

        // For plain 2-pin passives wired to an already-placed straddler DIP IC (e.g. NE555),
        // align strip half (top vs bottom) & column proximity to avoid cross-ravine X-tangles.
        if (!isFrontHeaderNegZ && prio === 1 && boardBlockedCols[b].size > 0) {
          let topVotes = 0;
          let bottomVotes = 0;
          const neighborCols: number[] = [];
          for (const w of wires) {
            if (w.fromCompId !== comp.id && w.toCompId !== comp.id) continue;
            const otherId = w.fromCompId === comp.id ? w.toCompId : w.fromCompId;
            const otherPin = w.fromCompId === comp.id ? w.toPinId : w.fromPinId;
            const otherPos = posMap.get(otherId);
            if (!otherPos) continue;
            const otherComp = sortedComps.find((c) => c.id === otherId);
            if (!otherComp) continue;
            const otherMapped = mapCircuitCompTo3DTypeCanonical(otherComp);
            const otherTemp: Component3D = {
              id: otherComp.id,
              type: otherMapped,
              templateId: otherComp.templateId,
              footprint: otherComp.footprint,
              label: otherComp.label,
              value: otherComp.value,
              pins: otherComp.pins,
              parameters: cleanParams(otherComp),
              x3d: otherPos.x3d,
              y3d: otherPos.y3d,
              z3d: otherPos.z3d,
              rotY: otherPos.rotY,
            };
            const assign = getBreadboardPinAssignment(otherTemp, otherPin, breadboardCount);
            if (assign) {
              if (assign.tieGroup.endsWith('_top')) topVotes++;
              else bottomVotes++;
              neighborCols.push(assign.col);
            } else if (Math.abs(otherPos.z3d) <= BB830_DEPTH / 2 + 1) {
              if (otherPos.z3d < -0.5) topVotes++;
              else if (otherPos.z3d > 0.5) bottomVotes++;
              neighborCols.push(Math.round((otherPos.x3d - START_X) / PITCH_X) + 1);
            }
          }
          if (topVotes !== bottomVotes) {
            tryTopFirst = topVotes > bottomVotes;
          }
          if (neighborCols.length > 0) {
            const targetCol = neighborCols.reduce((a, v) => a + v, 0) / neighborCols.length;
            const dipMinCol = Math.min(...boardBlockedCols[b]);
            const dipMaxCol = Math.max(...boardBlockedCols[b]);

            const isDipOutputPin = (cId: string, pId: string): boolean => {
              const target = sortedComps.find((c) => c.id === cId);
              if (!target || !isRavineStraddler(mapCircuitCompTo3DTypeCanonical(target), target)) return false;
              const pObj = target.pins?.find((p) => p.id === pId);
              const pNameU = (pObj?.name || '').toUpperCase();
              return pObj?.pinType === 'output' || pNameU === 'OUT' || pNameU.startsWith('OUT');
            };
            const isDirectOutput = wires.some(
              (w) =>
                (w.fromCompId === comp.id && isDipOutputPin(w.toCompId, w.toPinId)) ||
                (w.toCompId === comp.id && isDipOutputPin(w.fromCompId, w.fromPinId))
            );
            const isDownstreamOutput =
              !isDirectOutput &&
              wires.some((w) => {
                const otherId = w.fromCompId === comp.id ? w.toCompId : w.toCompId === comp.id ? w.fromCompId : null;
                if (!otherId) return false;
                return wires.some(
                  (w2) =>
                    (w2.fromCompId === otherId && isDipOutputPin(w2.toCompId, w2.toPinId)) ||
                    (w2.toCompId === otherId && isDipOutputPin(w2.fromCompId, w2.fromPinId))
                );
              });

            const allCols = Array.from({ length: 59 }, (_, i) => i + 3).sort(
              (c1, c2) => Math.abs(c1 - targetCol) - Math.abs(c2 - targetCol)
            );
            if (isDirectOutput || isDownstreamOutput) {
              const rightCols = allCols.filter((c) => c >= dipMaxCol + 2);
              const otherCols = allCols.filter((c) => c < dipMaxCol + 2);
              candidateCols = [...rightCols, ...otherCols];
            } else {
              const leftCols = allCols.filter((c) => c <= dipMinCol - 2);
              const otherCols = allCols.filter((c) => c > dipMinCol - 2);
              candidateCols = [...leftCols, ...otherCols];
            }
          }
        }
        for (const isTopHalf of (tryTopFirst ? [true, false] : [false, true])) {
          const halfCols = isTopHalf ? boardTopCols[b] : boardBottomCols[b];
          for (const col of candidateCols) {
            if (col - halfSpanCols < 1 || col + halfSpanCols > 63) continue;
            let conflict = false;
            for (let oc = col - halfSpanCols - 1; oc <= col + halfSpanCols + 1; oc++) {
              if (boardBlockedCols[b].has(oc) || halfCols.has(oc)) {
                conflict = true;
                break;
              }
            }
            if (conflict) continue;
            const rawZ = -b * BREADBOARD_SPACING_Z + (isTopHalf ? ROW_Z_MAP.C : ROW_Z_MAP.H);
            const snapped = snapComponentToSurface(
              { ...tempComp, x3d: START_X + (col - 1) * PITCH_X, z3d: rawZ, rotY: 0 },
              true,
              breadboardCount,
              true
            );
            const table = resolveBreadboardPinTable(snapped, breadboardCount);
            const holes = Array.from(table.values());
            if (holes.length === 0 || holes.some((h) => occupiedHoleIds.has(h.holeId))) continue;
            holes.forEach((h) => {
              occupiedHoleIds.add(h.holeId);
              halfCols.add(h.col);
            });
            posMap.set(comp.id, { x3d: snapped.x3d, y3d: snapped.y3d, z3d: snapped.z3d, rotY: snapped.rotY ?? 0, rotX: 0, rotZ: 0 });
            placed = true;
            break;
          }
          if (placed) break;
        }
      }
    }
  }

  const components3d: Component3D[] = physicalComponents.map((comp) => {
    const mappedType = mapCircuitCompTo3DTypeCanonical(comp);
    const pos = posMap.get(comp.id) || { x3d: 0, y3d: 8.5, z3d: 0, rotY: 0, rotX: 0, rotZ: 0 };
    return {
      id: comp.id,
      type: mappedType,
      templateId: comp.templateId,
      footprint: comp.footprint,
      label: comp.label,
      value: comp.value,
      pins: comp.pins,
      parameters: cleanParams(comp),
      ...pos,
    };
  });

  const pinTablesByCompId = new Map<string, Map<string, ResolvedBreadboardPin>>();
  const occupancy = new BreadboardOccupancyMap();
  const frontHeaderInnerTgs = new Set<string>();
  for (const c3d of components3d) {
    const tbl = resolveBreadboardPinTable(c3d, breadboardCount);
    pinTablesByCompId.set(c3d.id, tbl);
    const effU = `${String(c3d.parameters?.originalType || '')} ${c3d.type} ${c3d.footprint || ''}`.toUpperCase();
    const isFrontNegZ = effU.includes('OLED') || effU.includes('SSD1306') || effU.includes('MPU6050') || effU.includes('GY521') || effU.includes('TFT');
    const isMirrored180 = Math.cos(((c3d.rotY || 0) * Math.PI) / 180) < -0.5;
    tbl.forEach((assigned) => {
      occupancy.occupy(assigned.holeId, { type: 'component_pin', ownerId: c3d.id, pinId: assigned.pinId });
      if (isFrontNegZ) {
        const onTop = assigned.tieGroup.endsWith('_top');
        if ((onTop && !isMirrored180) || (!onTop && isMirrored180)) {
          frontHeaderInnerTgs.add(assigned.tieGroup);
        }
      }
    });
  }

  const compMap3d = new Map(components3d.map((c) => [c.id, c]));
  const gndIds = new Set(
    components
      .filter((c) => c.type === 'GROUND' || c.type === 'EARTH_PE' || c.id.toLowerCase().startsWith('gnd'))
      .map((c) => c.id)
  );
  const vccIds = new Set(
    components
      .filter((c) => c.type === 'VCC' || c.type === 'POWER_VCC')
      .map((c) => c.id)
  );

  const resolvePinAssignment = (compId: string, pinId: string): ResolvedBreadboardPin | null => {
    if (!hasBreadboard) return null;
    const c3d = compMap3d.get(compId);
    if (!c3d) return null;
    if (!isBreadboardMountableComponent(c3d)) return null;
    const rotRad = ((c3d.rotY || 0) * Math.PI) / 180;
    if (!areAllPinsInBreadboardHoles(c3d.type, c3d.x3d, c3d.z3d, rotRad, breadboardCount, c3d)) {
      return null;
    }
    return getBreadboardPinAssignment(c3d, pinId, breadboardCount);
  };

  const outWires: Wire3D[] = [];
  const wireSourceMap = new Map<string, string[]>();
  const usedWireIds = new Set<string>();
  const makeUniqueWireId = (baseId: string): string => {
    if (!usedWireIds.has(baseId)) {
      usedWireIds.add(baseId);
      return baseId;
    }
    let suffix = 2;
    while (usedWireIds.has(`${baseId}_${suffix}`)) {
      suffix++;
    }
    const nextId = `${baseId}_${suffix}`;
    usedWireIds.add(nextId);
    return nextId;
  };

  // Precompute unified rail polarity side ('top' vs 'bottom') per virtual GROUND / VCC net
  // so an off-board MCU (z3d > 0) and breadboard-mounted pins share the SAME rail without cross-chip jumps.
  const pickSharedRailSideForVirtual = (isGndNet: boolean): 'top' | 'bottom' => {
    let bottomVotes = 0;
    let topVotes = 0;
    for (const w of wires) {
      const fVirt = isGndNet ? gndIds.has(w.fromCompId) : vccIds.has(w.fromCompId);
      const tVirt = isGndNet ? gndIds.has(w.toCompId) : vccIds.has(w.toCompId);
      if (fVirt === tVirt) continue;
      const physEnd = fVirt
        ? { compId: w.toCompId, pinId: w.toPinId }
        : { compId: w.fromCompId, pinId: w.fromPinId };
      const physComp = compMap3d.get(physEnd.compId);
      if (!physComp) continue;
      const assign = resolvePinAssignment(physEnd.compId, physEnd.pinId);
      if (assign) {
        if (assign.tieGroup.includes('_top')) topVotes++;
        else bottomVotes++;
      } else if ((physComp.z3d ?? 0) > 0.5) {
        bottomVotes++;
      } else if ((physComp.z3d ?? 0) < -0.5) {
        topVotes++;
      }
    }
    return topVotes > bottomVotes ? 'top' : 'bottom';
  };
  const sharedGndRailSide = pickSharedRailSideForVirtual(true);
  const sharedVccRailSide = pickSharedRailSideForVirtual(false);
  const noBbAnchor: {
    gnd: { compId: string; pinId: string } | null;
    vcc: { compId: string; pinId: string } | null;
  } = { gnd: null, vcc: null };

  const SIGNAL_COLORS = ['#3B82F6', '#10B981', '#EAB308', '#F97316'];
  let sigIdx = 0;

  const lookupHoleById = (holeId?: string): BreadboardHole3D | null => {
    if (!holeId || !hasBreadboard) return null;
    const norm = holeId.replace('rail_bot_', 'rail_bottom_');
    const isB3 = norm.startsWith('bb3_');
    const isB2 = norm.startsWith('bb2_');
    if (isB3 && breadboardCount < 3) return null;
    if (isB2 && breadboardCount < 2) return null;
    const base = HOLE_BY_ID.get(isB2 || isB3 ? `bb_${norm.slice(4)}` : norm);
    if (!base) return null;
    const offsetZ = isB3 ? -120.0 : isB2 ? -60.0 : 0.0;
    const tgPrefix = isB3 ? 'bb3_' : isB2 ? 'bb2_' : 'bb_';
    return isB2 || isB3
      ? {
          ...base,
          id: norm,
          z: base.z + offsetZ,
          tieGroup: base.tieGroup.replace(/^bb_/, tgPrefix),
        }
      : base;
  };

  const pickFreeHoleForAssign = (assign: ResolvedBreadboardPin, preferredHoleId?: string): BreadboardHole3D | null => {
    if (preferredHoleId && !occupancy.isOccupied(preferredHoleId)) {
      const pref = lookupHoleById(preferredHoleId);
      if (pref && pref.tieGroup === assign.tieGroup) return pref;
    }
    return occupancy.findFreeHoleInTieGroup(assign.tieGroup, frontHeaderInnerTgs.has(assign.tieGroup));
  };

  const netSignalColorMap = new Map<string, string>();
  const hasDipStraddler = components3d.some((c) => {
    const orig = components.find((sc) => sc.id === c.id);
    return orig ? isRavineStraddler(c.type, orig) : false;
  });
  if (hasDipStraddler) {
    const ufParent = new Map<string, string>();
    const findNet = (k: string): string => {
      if (!ufParent.has(k)) ufParent.set(k, k);
      if (ufParent.get(k) !== k) ufParent.set(k, findNet(ufParent.get(k)!));
      return ufParent.get(k)!;
    };
    const unionNet = (a: string, b: string) => {
      const ra = findNet(a);
      const rb = findNet(b);
      if (ra !== rb) ufParent.set(ra, rb);
    };
    for (const w of wires) {
      unionNet(`${w.fromCompId}:${w.fromPinId}`, `${w.toCompId}:${w.toPinId}`);
    }
    const netDescriptors = new Map<string, { tokens: Set<string>; hasLed: boolean }>();
    for (const w of wires) {
      const root = findNet(`${w.fromCompId}:${w.fromPinId}`);
      if (!netDescriptors.has(root)) {
        netDescriptors.set(root, { tokens: new Set<string>(), hasLed: false });
      }
      const entry = netDescriptors.get(root)!;
      for (const [cid, pid] of [[w.fromCompId, w.fromPinId], [w.toCompId, w.toPinId]] as const) {
        const compObj = components.find((c) => c.id === cid);
        if (!compObj) continue;
        if ((compObj.type || '').toUpperCase().includes('LED')) entry.hasLed = true;
        const pinObj = compObj.pins?.find((p) => p.id === pid);
        if (pinObj?.name) entry.tokens.add(pinObj.name.toUpperCase());
        if (pinObj?.pinType === 'output') entry.tokens.add('__OUTPUT__');
      }
    }
    let dipSigIdx = 0;
    for (const w of wires) {
      const root = findNet(`${w.fromCompId}:${w.fromPinId}`);
      if (!netSignalColorMap.has(root)) {
        const desc = netDescriptors.get(root);
        const toks = desc?.tokens;
        let semanticColor: string | null = null;
        if (toks?.has('DISCH') || toks?.has('DIS') || toks?.has('DISCHARGE')) {
          semanticColor = '#3B82F6';
        } else if (toks?.has('TRIG') || toks?.has('TRIGGER') || toks?.has('THRESH') || toks?.has('THRES') || toks?.has('THRESHOLD')) {
          semanticColor = '#EAB308';
        } else if (toks?.has('CTRL') || toks?.has('CONTROL') || toks?.has('CV')) {
          semanticColor = '#F97316';
        } else if (toks?.has('OUT') || toks?.has('__OUTPUT__') || desc?.hasLed) {
          semanticColor = '#10B981';
        }
        netSignalColorMap.set(root, semanticColor || SIGNAL_COLORS[dipSigIdx++ % SIGNAL_COLORS.length]);
      }
    }
    const wireColors = new Map<string, string>();
    for (const w of wires) {
      const root = findNet(`${w.fromCompId}:${w.fromPinId}`);
      wireColors.set(w.id, netSignalColorMap.get(root)!);
    }
    netSignalColorMap.clear();
    wireColors.forEach((col, id) => netSignalColorMap.set(id, col));
  }

  const resolveWireColor = (w: CircuitWire): string => {
    if (w.color) return w.color;
    const fromComp = components.find((c) => c.id === w.fromCompId);
    const toComp = components.find((c) => c.id === w.toCompId);
    const fromPinName = fromComp?.pins?.find((p) => p.id === w.fromPinId)?.name;
    const toPinName = toComp?.pins?.find((p) => p.id === w.toPinId)?.name;
    const isSupplyComp = (c?: CircuitComponent) => {
      const t = (c?.type || '').toUpperCase();
      return t.includes('BATTERY') || t === 'DC_VOLTAGE' || t.includes('SUPPLY') || t.includes('POWER');
    };
    const pinsLow = [w.fromPinId, w.toPinId, fromPinName || '', toPinName || ''].map((p) => (p || '').trim().toLowerCase());
    const isGndPin = pinsLow.some((p) => ['gnd', 'gnd_1', 'gnd_2', 'gnd_3', 'ground', 'vss', '0v'].includes(p)) ||
      (pinsLow.includes('-') && (isSupplyComp(fromComp) || isSupplyComp(toComp))) ||
      gndIds.has(w.fromCompId) || gndIds.has(w.toCompId);
    const isPosPin = pinsLow.some((p) => ['vcc', 'vdd', '5v', '+5v', '3v3', '3.3v', 'vin'].includes(p)) ||
      (pinsLow.includes('+') && (isSupplyComp(fromComp) || isSupplyComp(toComp))) ||
      vccIds.has(w.fromCompId) || vccIds.has(w.toCompId);
    if (isGndPin && !isPosPin) return '#1E293B';
    if (isPosPin && !isGndPin) return '#EF4444';
    if (hasDipStraddler && w.id && netSignalColorMap.has(w.id)) {
      return netSignalColorMap.get(w.id)!;
    }
    return SIGNAL_COLORS[sigIdx++ % SIGNAL_COLORS.length];
  };

  const battery = physicalComponents.find((c) => {
    const t = (c.type || '').toUpperCase();
    return t === 'BATTERY' || t === 'BATTERY_9V';
  });
  const isBatPosPin = (pid: string) => ['p', '+', 'pos', '1', 'v_pos'].includes((pid || '').trim().toLowerCase());
  const isBatNegPin = (pid: string) => ['n', '-', 'neg', '2', 'v_neg'].includes((pid || '').trim().toLowerCase());

  const batPosWires = battery && hasBreadboard
    ? wires.filter((w) => (w.fromCompId === battery.id && isBatPosPin(w.fromPinId)) || (w.toCompId === battery.id && isBatPosPin(w.toPinId)))
    : [];
  const batNegWires = battery && hasBreadboard
    ? wires.filter((w) => (w.fromCompId === battery.id && isBatNegPin(w.fromPinId)) || (w.toCompId === battery.id && isBatNegPin(w.toPinId)))
    : [];

  const pickDirectBatRailSide = (batWires: CircuitWire[], fallbackSide: 'top' | 'bottom'): 'top' | 'bottom' => {
    let topVotes = 0;
    let bottomVotes = 0;
    for (const bw of batWires) {
      const other = bw.fromCompId === battery?.id
        ? { compId: bw.toCompId, pinId: bw.toPinId }
        : { compId: bw.fromCompId, pinId: bw.fromPinId };
      if (gndIds.has(other.compId) || vccIds.has(other.compId)) continue;
      const assign = resolvePinAssignment(other.compId, other.pinId);
      if (assign) {
        if (assign.tieGroup.includes('_top')) topVotes++;
        else bottomVotes++;
      }
    }
    if (topVotes === 0 && bottomVotes === 0) return fallbackSide;
    return bottomVotes >= topVotes ? 'bottom' : 'top';
  };

  const hasVirtVccWire = batPosWires.some((bw) => vccIds.has(bw.fromCompId) || vccIds.has(bw.toCompId));
  const hasVirtGndWire = batNegWires.some((bw) => gndIds.has(bw.fromCompId) || gndIds.has(bw.toCompId));
  const unifiedBatPosSide: 'top' | 'bottom' = hasVirtVccWire
    ? sharedVccRailSide
    : pickDirectBatRailSide(batPosWires, 'top');
  const unifiedBatNegSide: 'top' | 'bottom' = hasVirtGndWire
    ? sharedGndRailSide
    : pickDirectBatRailSide(batNegWires, 'top');

  if (battery && batPosWires.length > 0) {
    const hole = `bb_rail_${unifiedBatPosSide}_pos_1`;
    const wid = makeUniqueWireId(`wire_bat_pos_${battery.id}`);
    occupancy.occupy(hole, { type: 'wire_end', ownerId: wid });
    outWires.push({
      id: wid,
      fromPin: { compId: battery.id, pinId: '+' },
      toPin: { compId: 'breadboard', pinId: hole },
      color: '#EF4444',
    });
    wireSourceMap.set(wid, batPosWires.map((w) => w.id));
  }
  if (battery && batNegWires.length > 0) {
    const hole = `bb_rail_${unifiedBatNegSide}_neg_1`;
    const wid = makeUniqueWireId(`wire_bat_neg_${battery.id}`);
    occupancy.occupy(hole, { type: 'wire_end', ownerId: wid });
    outWires.push({
      id: wid,
      fromPin: { compId: battery.id, pinId: '-' },
      toPin: { compId: 'breadboard', pinId: hole },
      color: '#1E293B',
    });
    wireSourceMap.set(wid, batNegWires.map((w) => w.id));
  }

  // Strict 1:1 Wire Parity: every schematic CircuitWire produces its own dedicated Wire3D segment
  for (const w of wires) {
    const fromIsBat = Boolean(battery && hasBreadboard && w.fromCompId === battery.id);
    const toIsBat = Boolean(battery && hasBreadboard && w.toCompId === battery.id);
    if (fromIsBat || toIsBat) {
      const batPin = fromIsBat ? w.fromPinId : w.toPinId;
      const otherEnd = fromIsBat
        ? { compId: w.toCompId, pinId: w.toPinId, prefHole: w.toHole3d }
        : { compId: w.fromCompId, pinId: w.fromPinId, prefHole: w.fromHole3d };
      if (gndIds.has(otherEnd.compId) || vccIds.has(otherEnd.compId)) continue;
      const isPos = isBatPosPin(batPin);
      const isNeg = isBatNegPin(batPin);
      const otherAssign = resolvePinAssignment(otherEnd.compId, otherEnd.pinId);
      if (otherAssign && (isPos || isNeg)) {
        const prefix = otherAssign.tieGroup.startsWith('bb3_') ? 'bb3_' : otherAssign.tieGroup.startsWith('bb2_') ? 'bb2_' : 'bb_';
        const isTop = prefix === 'bb_'
          ? (isPos ? unifiedBatPosSide === 'top' : unifiedBatNegSide === 'top')
          : otherAssign.tieGroup.includes('_top');
        const railType = isPos ? (isTop ? 'rail_top_pos' : 'rail_bottom_pos') : (isTop ? 'rail_top_neg' : 'rail_bottom_neg');
        const railHole = occupancy.findFreeRailHole(otherAssign.col, railType, prefix);
        const compHole = pickFreeHoleForAssign(otherAssign, otherEnd.prefHole);
        if (railHole && compHole) {
          const wid = `wire_drop_${isPos ? 'pos' : 'gnd'}_${w.id}`;
          occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wid });
          occupancy.occupy(compHole.id, { type: 'wire_end', ownerId: wid });
          outWires.push({
            id: wid,
            fromPin: { compId: 'breadboard', pinId: railHole.id },
            toPin: { compId: 'breadboard', pinId: compHole.id },
            color: isPos ? '#EF4444' : '#1E293B',
            current: w.current,
          });
          wireSourceMap.set(wid, [w.id]);
          continue;
        }
      }
      if (compMap3d.has(otherEnd.compId)) {
        const otherComp = compMap3d.get(otherEnd.compId)!;
        const col = Math.max(1, Math.min(63, Math.round(((otherComp.x3d ?? 0) - START_X) / PITCH_X) + 1));
        const railHole = occupancy.findFreeRailHole(col, isPos ? 'rail_top_pos' : 'rail_top_neg', 'bb_');
        if (railHole) {
          const wid = `wire_drop_${isPos ? 'pos' : 'gnd'}_${w.id}`;
          occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wid });
          outWires.push({
            id: wid,
            fromPin: { compId: 'breadboard', pinId: railHole.id },
            toPin: { compId: otherEnd.compId, pinId: otherEnd.pinId },
            color: isPos ? '#EF4444' : '#1E293B',
            current: w.current,
          });
          wireSourceMap.set(wid, [w.id]);
          continue;
        }
      }
      outWires.push({
        id: w.id,
        fromPin: { compId: w.fromCompId, pinId: w.fromPinId },
        toPin: { compId: w.toCompId, pinId: w.toPinId },
        color: resolveWireColor(w),
        current: w.current,
      });
      wireSourceMap.set(w.id, [w.id]);
      continue;
    }

    const fromIsVirt = gndIds.has(w.fromCompId) || vccIds.has(w.fromCompId);
    const toIsVirt = gndIds.has(w.toCompId) || vccIds.has(w.toCompId);
    if (fromIsVirt && toIsVirt) continue;

    if (fromIsVirt || toIsVirt) {
      const isGndVirt = gndIds.has(w.fromCompId) || gndIds.has(w.toCompId);
      const phys = fromIsVirt
        ? { compId: w.toCompId, pinId: w.toPinId, prefHole: w.toHole3d }
        : { compId: w.fromCompId, pinId: w.fromPinId, prefHole: w.fromHole3d };
      const physComp = compMap3d.get(phys.compId);
      if (!physComp) continue;
      const baseWid = w.id ? `wire_rail_${w.id}` : `wire_rail_idx_${outWires.length}`;
      const sharedSide = isGndVirt ? sharedGndRailSide : sharedVccRailSide;
      const assign = resolvePinAssignment(phys.compId, phys.pinId);
      if (assign) {
        const prefix = assign.tieGroup.startsWith('bb3_') ? 'bb3_' : assign.tieGroup.startsWith('bb2_') ? 'bb2_' : 'bb_';
        const isTop = prefix === 'bb_' ? sharedSide === 'top' : assign.tieGroup.includes('_top');
        const railType = isGndVirt ? (isTop ? 'rail_top_neg' : 'rail_bottom_neg') : (isTop ? 'rail_top_pos' : 'rail_bottom_pos');
        const railHole = occupancy.findFreeRailHole(assign.col, railType, prefix);
        const compHole = pickFreeHoleForAssign(assign, phys.prefHole);
        if (railHole && compHole) {
          const wid = makeUniqueWireId(baseWid);
          occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wid });
          occupancy.occupy(compHole.id, { type: 'wire_end', ownerId: wid });
          outWires.push({
            id: wid,
            fromPin: { compId: 'breadboard', pinId: compHole.id },
            toPin: { compId: 'breadboard', pinId: railHole.id },
            color: isGndVirt ? '#1E293B' : '#EF4444',
            current: w.current,
          });
          wireSourceMap.set(wid, [w.id]);
          continue;
        }
        if (railHole) {
          const wid = makeUniqueWireId(baseWid);
          occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wid });
          outWires.push({
            id: wid,
            fromPin: { compId: phys.compId, pinId: phys.pinId },
            toPin: { compId: 'breadboard', pinId: railHole.id },
            color: isGndVirt ? '#1E293B' : '#EF4444',
            current: w.current,
          });
          wireSourceMap.set(wid, [w.id]);
          continue;
        }
      }
      if (hasBreadboard) {
        const col = Math.max(1, Math.min(63, Math.round(((physComp.x3d ?? 0) - START_X) / PITCH_X) + 1));
        const isTop = sharedSide === 'top';
        const railType = isGndVirt ? (isTop ? 'rail_top_neg' : 'rail_bottom_neg') : (isTop ? 'rail_top_pos' : 'rail_bottom_pos');
        const railHole = occupancy.findFreeRailHole(col, railType, 'bb_');
        if (railHole) {
          const wid = makeUniqueWireId(baseWid);
          occupancy.occupy(railHole.id, { type: 'wire_end', ownerId: wid });
          outWires.push({
            id: wid,
            fromPin: { compId: phys.compId, pinId: phys.pinId },
            toPin: { compId: 'breadboard', pinId: railHole.id },
            color: isGndVirt ? '#1E293B' : '#EF4444',
            current: w.current,
          });
          wireSourceMap.set(wid, [w.id]);
          continue;
        }
      }
      // No-breadboard fallback: tie physical pins on the same virtual GROUND/VCC net directly together
      const prevAnchor = isGndVirt ? noBbAnchor.gnd : noBbAnchor.vcc;
      if (prevAnchor && (prevAnchor.compId !== phys.compId || prevAnchor.pinId !== phys.pinId)) {
        const wid = makeUniqueWireId(baseWid);
        outWires.push({
          id: wid,
          fromPin: prevAnchor,
          toPin: { compId: phys.compId, pinId: phys.pinId },
          color: isGndVirt ? '#1E293B' : '#EF4444',
          current: w.current,
        });
        wireSourceMap.set(wid, [w.id]);
      }
      if (isGndVirt) noBbAnchor.gnd = { compId: phys.compId, pinId: phys.pinId };
      else noBbAnchor.vcc = { compId: phys.compId, pinId: phys.pinId };
      continue;
    }

    if (!compMap3d.has(w.fromCompId) || !compMap3d.has(w.toCompId)) continue;

    const color = resolveWireColor(w);
    const fromAssign = resolvePinAssignment(w.fromCompId, w.fromPinId);
    const toAssign = resolvePinAssignment(w.toCompId, w.toPinId);

    let fromPin: Wire3D['fromPin'] = { compId: w.fromCompId, pinId: w.fromPinId };
    let toPin: Wire3D['toPin'] = { compId: w.toCompId, pinId: w.toPinId };

    const getPinNameU = (cId: string, pId: string) =>
      (components.find((c) => c.id === cId)?.pins?.find((p) => p.id === pId)?.name || '').toUpperCase();
    const fromPinNameU = getPinNameU(w.fromCompId, w.fromPinId);
    const toPinNameU = getPinNameU(w.toCompId, w.toPinId);
    const isFromDip = (() => {
      const sc = components.find((c) => c.id === w.fromCompId);
      const c3 = compMap3d.get(w.fromCompId);
      return Boolean(sc && c3 && isRavineStraddler(c3.type, sc));
    })();
    const isToDip = (() => {
      const sc = components.find((c) => c.id === w.toCompId);
      const c3 = compMap3d.get(w.toCompId);
      return Boolean(sc && c3 && isRavineStraddler(c3.type, sc));
    })();

    const pickDipLaneHole = (
      assign: ResolvedBreadboardPin,
      explicitPref: string | undefined,
      preferInnerRow: boolean
    ): BreadboardHole3D | null => {
      if (explicitPref) return pickFreeHoleForAssign(assign, explicitPref);
      if (hasDipStraddler && preferInnerRow && assign.tieGroup.startsWith('bb_tie_col_')) {
        const innerRow = assign.tieGroup.endsWith('_bottom') ? 'I' : 'B';
        const candId = `bb_col_${assign.col}_${innerRow}`;
        if (!occupancy.isOccupied(candId)) {
          return pickFreeHoleForAssign(assign, candId);
        }
      }
      return pickFreeHoleForAssign(assign, undefined);
    };

    const isSecondaryInnerLane =
      hasDipStraddler &&
      ((isFromDip && (fromPinNameU === 'DISCH' || fromPinNameU === 'CTRL' || fromPinNameU === 'THRESH')) ||
        (isToDip && toPinNameU === 'CTRL'));
    const preferInnerTop =
      hasDipStraddler && isFromDip && isToDip && (fromPinNameU === 'THRESH' || toPinNameU === 'TRIG');

    const wid = makeUniqueWireId(w.id || `wire_auto_${outWires.length}`);
    if (fromAssign) {
      const holeA = pickDipLaneHole(
        fromAssign,
        w.fromHole3d,
        fromAssign.tieGroup.endsWith('_bottom') ? isSecondaryInnerLane : preferInnerTop
      );
      if (holeA) {
        occupancy.occupy(holeA.id, { type: 'wire_end', ownerId: wid });
        fromPin = { compId: 'breadboard', pinId: holeA.id };
      }
    }
    if (toAssign) {
      const holeB = pickDipLaneHole(
        toAssign,
        w.toHole3d,
        toAssign.tieGroup.endsWith('_bottom') ? isSecondaryInnerLane : preferInnerTop
      );
      if (holeB) {
        occupancy.occupy(holeB.id, { type: 'wire_end', ownerId: wid });
        toPin = { compId: 'breadboard', pinId: holeB.id };
      }
    }

    outWires.push({
      id: wid,
      fromPin,
      toPin,
      color,
      current: w.current,
    });
    wireSourceMap.set(wid, [w.id]);
  }

  return {
    components3d,
    wires3d: outWires,
    pinTablesByCompId,
    wireSourceMap,
  };
}
