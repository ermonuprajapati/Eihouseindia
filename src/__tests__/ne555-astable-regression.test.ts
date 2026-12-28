import { describe, expect, it } from 'vitest';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import {
  HOLE_BY_ID,
  areAllPinsInBreadboardHoles,
  isBreadboardMountableComponent,
  resolveComponentPinDescriptors3D,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import {
  autoSyncCircuitToBreadboard,
  getComponentPinHole,
  getHoleTieGroup,
} from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';

describe('NE555 Astable Default Template (TEMPLATE_555_ASTABLE) Regression', () => {
  it('oscillates NE555 Pin 3 OUT cleanly in CircuitSolver without iter=0 fixedNodes lockup, driving LED1 ON and OFF', () => {
    const solver = new CircuitSolver();
    const samples: Array<{
      t: number;
      vcc: number;
      icV: number;
      icI: number;
      icOn: boolean;
      rLedInV: number;
      ledAnodeV: number;
      ledOn: boolean;
      ledI: number;
      c1V: number;
    }> = [];

    for (let i = 0; i < 30; i++) {
      const step = solver.step(TEMPLATE_555_ASTABLE.components, TEMPLATE_555_ASTABLE.wires, 0.05, 1.0);
      expect(step.faults).toEqual([]);
      const ic = step.componentStates['ic1'];
      const led = step.componentStates['led1'];
      const c1 = step.componentStates['c1'];

      samples.push({
        t: +(i * 0.05).toFixed(2),
        vcc: step.nodeVoltages['r1:1'] ?? 0,
        icV: ic?.voltage ?? 0,
        icI: ic?.current ?? 0,
        icOn: Boolean(ic?.on),
        rLedInV: step.nodeVoltages['r_led:1'] ?? 0,
        ledAnodeV: step.nodeVoltages['led1:a'] ?? 0,
        ledOn: Boolean(led?.on),
        ledI: led?.current ?? 0,
        c1V: c1?.voltage ?? 0,
      });
    }

    // Supply rail stays at ~9V and NE555 Pin 3 NEVER sticks at 0V with a phantom 0.76A sink
    expect(samples.every((s) => s.vcc >= 8.5)).toBe(true);
    expect(samples.every((s) => s.icI < 0.1)).toBe(true);

    const highSamples = samples.filter((s) => s.ledOn);
    const lowSamples = samples.filter((s) => !s.ledOn);
    expect(highSamples.length).toBeGreaterThan(0);
    expect(lowSamples.length).toBeGreaterThan(0);

    // HIGH phase: NE555 OUT > 6.5V, LED anode >= Vf (~1.8V+), realistic mA current (5mA..25mA)
    for (const hs of highSamples) {
      expect(hs.icOn).toBe(true);
      expect(hs.icV).toBeGreaterThan(6.5);
      expect(hs.rLedInV).toBeGreaterThan(6.5);
      expect(hs.ledAnodeV).toBeGreaterThan(1.8);
      expect(hs.ledI).toBeGreaterThan(0.005);
      expect(hs.ledI).toBeLessThan(0.03);
    }

    // LOW phase: NE555 OUT < 0.5V, LED completely OFF
    for (const ls of lowSamples) {
      expect(ls.icOn).toBe(false);
      expect(ls.icV).toBeLessThan(0.5);
      expect(ls.rLedInV).toBeLessThan(0.5);
      expect(ls.ledI).toBe(0);
    }

    // Timing capacitor traverses the 1/3..2/3 Vcc hysteresis band (~3.0V..6.0V)
    expect(Math.max(...samples.map((s) => s.c1V))).toBeGreaterThan(5.5);
    expect(Math.min(...samples.slice(10).map((s) => s.c1V))).toBeLessThan(3.5);
  });

  it('routes TEMPLATE_555_ASTABLE onto unified + / - breadboard rails with zero hole collisions and clean same-side output path', () => {
    const res = autoSyncCircuitToBreadboard(TEMPLATE_555_ASTABLE.components, TEMPLATE_555_ASTABLE.wires, {
      breadboardCount: 1,
    });

    // All schematic wires (w1..w16) are represented in wireSourceMap without dropping any connection
    const coveredSourceIds = new Set<string>();
    for (const srcList of res.wireSourceMap.values()) {
      for (const sid of srcList) coveredSourceIds.add(sid);
    }
    for (const w of TEMPLATE_555_ASTABLE.wires) {
      expect(coveredSourceIds.has(w.id)).toBe(true);
    }

    // All breadboard-mountable components seat in valid unique holes with no collisions
    const occupiedPinHoles = new Set<string>();
    for (const c3d of res.components3d) {
      if (!isBreadboardMountableComponent(c3d)) continue;
      const rotRad = ((c3d.rotY || 0) * Math.PI) / 180;
      expect(areAllPinsInBreadboardHoles(c3d.type, c3d.x3d, c3d.z3d, rotRad, 1, c3d)).toBe(true);
      const table = res.pinTablesByCompId.get(c3d.id);
      expect(table).toBeDefined();
      for (const desc of resolveComponentPinDescriptors3D(c3d)) {
        const assign = table!.get(desc.id);
        expect(assign).toBeDefined();
        expect(occupiedPinHoles.has(assign!.holeId)).toBe(false);
        occupiedPinHoles.add(assign!.holeId);
        expect(getComponentPinHole(c3d, desc.id)).toBe(assign!.holeId);
      }
    }

    // No wire collides with any component pin hole or another wire hole
    const wireHoleIds = new Set<string>();
    for (const w3d of res.wires3d) {
      for (const end of [w3d.fromPin, w3d.toPin]) {
        if (end.compId === 'breadboard') {
          expect(HOLE_BY_ID.get(end.pinId)).toBeDefined();
          expect(occupiedPinHoles.has(end.pinId)).toBe(false);
          expect(wireHoleIds.has(end.pinId)).toBe(false);
          wireHoleIds.add(end.pinId);
        }
      }
    }

    // Single unified + rail tieGroup across battery feed and all positive drops (no split top vs bottom + rail!)
    const posRailWires = res.wires3d.filter(
      (w) =>
        (w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_pos')) ||
        (w.fromPin.compId === 'breadboard' && getHoleTieGroup(w.fromPin.pinId)?.includes('_pos'))
    );
    expect(posRailWires.length).toBeGreaterThanOrEqual(3); // bat+, w2 (ic1:8), w4 (r1:1)
    const posTieGroups = new Set(
      posRailWires.map((w) =>
        getHoleTieGroup(
          w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_pos')
            ? w.toPin.pinId
            : w.fromPin.pinId
        )
      )
    );
    expect(posTieGroups.size).toBe(1);

    // Single unified - rail tieGroup across battery - and all GND connections
    const negRailWires = res.wires3d.filter(
      (w) =>
        (w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_neg')) ||
        (w.fromPin.compId === 'breadboard' && getHoleTieGroup(w.fromPin.pinId)?.includes('_neg'))
    );
    expect(negRailWires.length).toBe(5); // bat-, w10 (c1), w11 (ic1:1), w14 (led1), w16 (c2)
    const negTieGroups = new Set(
      negRailWires.map((w) =>
        getHoleTieGroup(
          w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_neg')
            ? w.toPin.pinId
            : w.fromPin.pinId
        )
      )
    );
    expect(negTieGroups.size).toBe(1);

    // r_led and led1 remain on the same top strip as ic1:3 (OUT), cleanly to the +X side of ic1 with r_led:1 closer to ic1:3
    const ic3Hole = res.pinTablesByCompId.get('ic1')!.get('3')!;
    const rLed1Hole = res.pinTablesByCompId.get('r_led')!.get('1')!;
    const rLed2Hole = res.pinTablesByCompId.get('r_led')!.get('2')!;
    const ledAnodeHole = res.pinTablesByCompId.get('led1')!.get('a')!;
    const ic1Comp3d = res.components3d.find((c) => c.id === 'ic1')!;
    const rLedComp3d = res.components3d.find((c) => c.id === 'r_led')!;
    const led1Comp3d = res.components3d.find((c) => c.id === 'led1')!;
    expect(ic3Hole.tieGroup.endsWith('_top')).toBe(true);
    expect(rLed1Hole.tieGroup.endsWith('_top')).toBe(true);
    expect(ledAnodeHole.tieGroup.endsWith('_top')).toBe(true);
    expect(rLedComp3d.x3d).toBeGreaterThan(ic1Comp3d.x3d);
    expect(led1Comp3d.x3d).toBeGreaterThan(rLedComp3d.x3d);
    expect(Math.abs(rLed1Hole.col - ic3Hole.col)).toBeLessThan(Math.abs(rLed2Hole.col - ic3Hole.col));

    // Net-consistent colors across NE555 astable wires
    const wireColorBySrc = (srcId: string) =>
      res.wires3d.find((w) => res.wireSourceMap.get(w.id)?.includes(srcId))?.color;
    expect(wireColorBySrc('w2')).toBe('#EF4444');
    expect(wireColorBySrc('w3')).toBe('#EF4444');
    expect(wireColorBySrc('w4')).toBe('#EF4444');
    expect(wireColorBySrc('w5')).toBe('#3B82F6');
    expect(wireColorBySrc('w6')).toBe('#3B82F6');
    expect(wireColorBySrc('w7')).toBe('#EAB308');
    expect(wireColorBySrc('w8')).toBe('#EAB308');
    expect(wireColorBySrc('w9')).toBe('#EAB308');
    expect(wireColorBySrc('w10')).toBe('#1E293B');
    expect(wireColorBySrc('w11')).toBe('#1E293B');
    expect(wireColorBySrc('w12')).toBe('#10B981');
    expect(wireColorBySrc('w13')).toBe('#10B981');
    expect(wireColorBySrc('w14')).toBe('#1E293B');
    expect(wireColorBySrc('w15')).toBe('#F97316');
    expect(wireColorBySrc('w16')).toBe('#1E293B');

    // Clean Row I vs Row J separation on bottom strip (w5 on Row J, w6/w15 on Row I)
    const w5Wire = res.wires3d.find((w) => w.id === 'w5')!;
    const w6Wire = res.wires3d.find((w) => w.id === 'w6')!;
    const w15Wire = res.wires3d.find((w) => w.id === 'w15')!;
    expect(w5Wire.fromPin.pinId.endsWith('_J')).toBe(true);
    expect(w6Wire.fromPin.pinId.endsWith('_I')).toBe(true);
    expect(w15Wire.fromPin.pinId.endsWith('_I')).toBe(true);
  });
});
