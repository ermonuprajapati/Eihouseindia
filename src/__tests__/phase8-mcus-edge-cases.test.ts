import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { TAXONOMY_PROGRAMMABLE_CORE_TYPES } from '@/modules/engineering-lab/circuit-engine/taxonomy-solver-dispatch';
import { CircuitComponent, CircuitWire } from '@/modules/engineering-lab/types';

function makeComp(
  id: string,
  type: string,
  pins: Array<{ id: string; name?: string }>,
  parameters: Record<string, any> = {}
): CircuitComponent {
  return {
    id,
    type: type as CircuitComponent['type'],
    category: 'passive',
    label: id,
    value: '',
    footprint: 'generic',
    x: 0,
    y: 0,
    rotation: 0,
    pins: pins.map((p) => ({ id: p.id, name: p.name ?? p.id, x: 0, y: 0, pinType: 'passive' })),
    parameters,
  };
}

function makeWire(
  id: string,
  fromCompId: string,
  fromPinId: string,
  toCompId: string,
  toPinId: string
): CircuitWire {
  return { id, fromCompId, fromPinId, toCompId, toPinId };
}

describe('Phase 8: Taxonomy Programmable Cores (528 entries), Peltier TEC1 & Edge Cases', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Evaluates powered vs held-in-reset vs unpowered taxonomy MCU/FPGA/DSP/MPU cores across all 12 families', () => {
    const families = Array.from(TAXONOMY_PROGRAMMABLE_CORE_TYPES);
    expect(families).toHaveLength(12);

    for (const family of families) {
      const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
      const v33 = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });

      const core = makeComp(
        `core_${family}`,
        family,
        [
          { id: '1', name: 'RESET' },
          { id: '2', name: 'VCC' },
          { id: '3', name: 'GND' },
          { id: '4', name: 'EN' },
        ],
        { clockMhz: 100, operatingVoltageV: 3.3 }
      );

      // Powered + RESET released (HIGH) + EN HIGH
      const activeWires: CircuitWire[] = [
        makeWire('p0', 'v33', '-', 'gnd', 'gnd'),
        makeWire('c1', 'v33', '+', core.id, '2'),
        makeWire('c2', core.id, '3', 'gnd', 'gnd'),
        makeWire('c3', 'v33', '+', core.id, '1'),
        makeWire('c4', 'v33', '+', core.id, '4'),
      ];
      const resActive = new CircuitSolver().step([gnd, v33, core], activeWires, 0.001, 1.0);
      const stActive = resActive.componentStates[core.id];
      expect(stActive.on).toBe(true);
      expect(stActive.coreState?.family).toBe(family);
      expect(stActive.coreState?.executionModel).toBe('behavioral_power_reset_clock');
      expect(stActive.coreState?.isPowered).toBe(true);
      expect(stActive.coreState?.inReset).toBe(false);
      expect(stActive.coreState?.enabled).toBe(true);
      expect(stActive.coreState?.clockReady).toBe(true);
      expect(stActive.coreState?.clockMhz).toBe(100);
      expect(stActive.coreState?.activeMa).toBeGreaterThan(10);

      // Held in active-low RESET (RESET=0V) -> powered, inReset=true, clockReady=false, lower quiescent current
      const resetWires = activeWires.map((w) =>
        w.id === 'c3' ? makeWire('c3', core.id, '1', 'gnd', 'gnd') : w
      );
      const resReset = new CircuitSolver().step([gnd, v33, core], resetWires, 0.001, 1.0);
      const stReset = resReset.componentStates[core.id];
      expect(stReset.on).toBe(false);
      expect(stReset.coreState?.isPowered).toBe(true);
      expect(stReset.coreState?.inReset).toBe(true);
      expect(stReset.coreState?.clockReady).toBe(false);
      expect(stReset.coreState?.clockMhz).toBe(0);
      expect(stReset.coreState?.activeMa).toBeLessThan(stActive.coreState!.activeMa * 0.2);

      // Unpowered (VCC disconnected) -> 0 mA, isPowered=false
      const unpoweredWires = activeWires.filter((w) => w.id !== 'c1');
      const resOff = new CircuitSolver().step([gnd, v33, core], unpoweredWires, 0.001, 1.0);
      const stOff = resOff.componentStates[core.id];
      expect(stOff.on).toBe(false);
      expect(stOff.current).toBe(0);
      expect(stOff.coreState?.isPowered).toBe(false);
      expect(stOff.coreState?.clockReady).toBe(false);
      expect(stOff.coreState?.activeMa).toBe(0);
    }
  });

  it('2. Models THERMAL_PELTIER_TEC1 bidirectional current, electrical power, and polarity-aware deltaTC', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v12 = makeComp('v12', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });
    const tec = makeComp(
      'tec1',
      'THERMAL_PELTIER_TEC1',
      [{ id: 'p', name: '+ (Red)' }, { id: 'n', name: '- (Black)' }],
      { vMax: 15.4, iMax: 6.0, qMaxW: 60.0, deltaTMaxC: 68 }
    );

    const fwdWires: CircuitWire[] = [
      makeWire('w0', 'v12', '-', 'gnd', 'gnd'),
      makeWire('w1', 'v12', '+', 'tec1', 'p'),
      makeWire('w2', 'tec1', 'n', 'gnd', 'gnd'),
    ];
    const resFwd = solver.step([gnd, v12, tec], fwdWires, 0.001, 1.0);
    expect(resFwd.componentStates['tec1'].on).toBe(true);
    expect(resFwd.componentStates['tec1'].voltage).toBeCloseTo(12.0, 1);
    expect(resFwd.componentStates['tec1'].current).toBeCloseTo(12 / (15.4 / 6.0), 1);
    expect(resFwd.componentStates['tec1'].peltierState?.polarity).toBe('FORWARD');
    expect(resFwd.componentStates['tec1'].peltierState?.powerW).toBeGreaterThan(50);
    expect(resFwd.componentStates['tec1'].peltierState?.deltaTC).toBeGreaterThan(45);

    const revWires: CircuitWire[] = [
      makeWire('w0', 'v12', '-', 'gnd', 'gnd'),
      makeWire('w1', 'v12', '+', 'tec1', 'n'),
      makeWire('w2', 'tec1', 'p', 'gnd', 'gnd'),
    ];
    const resRev = new CircuitSolver().step([gnd, v12, tec], revWires, 0.001, 1.0);
    expect(resRev.componentStates['tec1'].on).toBe(true);
    expect(resRev.componentStates['tec1'].voltage).toBeCloseTo(-12.0, 1);
    expect(resRev.componentStates['tec1'].current).toBeLessThan(-4.0);
    expect(resRev.componentStates['tec1'].peltierState?.polarity).toBe('REVERSE');
    expect(resRev.componentStates['tec1'].peltierState?.deltaTC).toBeLessThan(-45);
  });

  it('3. Resolves ESP8266_NODEMCU (3.3V board), SHOCKLEY_DIODE breakover latching, and FUNCTION_GENERATOR telemetry cleanly', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v15 = makeComp('v15', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 15 });

    const nodeMcu = makeComp(
      'esp8266',
      'ESP8266_NODEMCU',
      [
        { id: '3V3', name: '3V3' },
        { id: 'GND', name: 'GND' },
        { id: 'D4', name: 'D4 (GPIO2 / LED)' },
      ],
      { usbPlugged: true }
    );
    const rLed = makeComp('rled', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 220, powerRatingW: 1 });

    const shockley = makeComp(
      'shk1',
      'SHOCKLEY_DIODE',
      [{ id: 'a', name: 'A' }, { id: 'k', name: 'K' }],
      { vDrm: 10 }
    );
    const rShk = makeComp('rshk', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100, powerRatingW: 5 });

    const fgen = makeComp(
      'fg1',
      'FUNCTION_GENERATOR',
      [{ id: 'p', name: 'OUT' }, { id: 'n', name: 'COM' }],
      { frequency: 1000, amplitude: 5, offset: 5, waveform: 'dc' }
    );
    const rFg = makeComp('rfg', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100, powerRatingW: 1 });

    const wires: CircuitWire[] = [
      makeWire('p0', 'v15', '-', 'gnd', 'gnd'),
      // ESP8266_NODEMCU 3.3V rail -> resistor -> GND
      makeWire('n0', 'esp8266', 'GND', 'gnd', 'gnd'),
      makeWire('n1', 'esp8266', '3V3', 'rled', '1'),
      makeWire('n2', 'rled', '2', 'gnd', 'gnd'),
      // SHOCKLEY_DIODE: 15V > vDrm=10V through 100R -> breaks over and latches ON
      makeWire('s0', 'v15', '+', 'rshk', '1'),
      makeWire('s1', 'rshk', '2', 'shk1', 'a'),
      makeWire('s2', 'shk1', 'k', 'gnd', 'gnd'),
      // FUNCTION_GENERATOR driving 5V DC offset across 100R
      makeWire('f0', 'fg1', 'n', 'gnd', 'gnd'),
      makeWire('f1', 'fg1', 'p', 'rfg', '1'),
      makeWire('f2', 'rfg', '2', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v15, nodeMcu, rLed, shockley, rShk, fgen, rFg], wires, 0.001, 1.0);

    expect(res.componentStates['esp8266'].on).toBe(true);
    expect(res.componentStates['esp8266'].voltage).toBeCloseTo(3.3, 1);
    expect(res.componentStates['rled'].voltage).toBeCloseTo(3.3, 1);

    expect(res.componentStates['shk1'].on).toBe(true);
    expect(res.componentStates['shk1'].current).toBeGreaterThan(0.1);

    expect(res.componentStates['fg1'].on).toBe(true);
    expect(res.componentStates['fg1'].voltage).toBeCloseTo(5.0, 1);
    expect(res.componentStates['rfg'].voltage).toBeCloseTo(5.0, 1);
  });
});
