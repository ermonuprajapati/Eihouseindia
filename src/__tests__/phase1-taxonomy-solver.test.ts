import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { TAXONOMY_SENSOR_TYPES, resolveSolverFamily } from '@/modules/engineering-lab/circuit-engine/taxonomy-solver-dispatch';
import { CircuitComponent, CircuitWire } from '@/modules/engineering-lab/types';

function makeComp(
  id: string,
  type: string,
  pins: Array<{ id: string; name?: string }>,
  parameters: Record<string, any> = {},
  extra: Partial<CircuitComponent> = {}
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
    ...extra,
  };
}

function makeWire(
  id: string,
  fromCompId: string,
  fromPinId: string,
  toCompId: string,
  toPinId: string
): CircuitWire {
  return {
    id,
    fromCompId,
    fromPinId,
    toCompId,
    toPinId,
  };
}

function runSteps(solver: CircuitSolver, comps: CircuitComponent[], wires: CircuitWire[], steps = 10) {
  let res = solver.step(comps, wires, 0.001, 1.0);
  for (let i = 1; i < steps; i++) {
    res = solver.step(comps, wires, 0.001, 1.0);
  }
  return res;
}

describe('Phase 1 Taxonomy Solver Upgrades', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('dispatches taxonomy component families uniformly via resolveSolverFamily', () => {
    expect(resolveSolverFamily(makeComp('s1', 'SERVO_MOTOR', [{ id: 'u' }, { id: 'v' }, { id: 'w' }]))).toBe('SERVO_3PHASE');
    expect(resolveSolverFamily(makeComp('s2', 'SERVO_MOTOR', [{ id: 'vcc' }, { id: 'gnd' }, { id: 'pwm' }]))).toBe('SERVO_PWM');
    expect(resolveSolverFamily(makeComp('d1', 'ZENER_DIODE', [{ id: 'a' }, { id: 'k' }]))).toBe('DIODE');
    expect(resolveSolverFamily(makeComp('d2', 'SCHOTTKY_DIODE', [{ id: 'a' }, { id: 'k' }]))).toBe('DIODE');
    expect(resolveSolverFamily(makeComp('d3', 'TVS_DIODE', [{ id: '1' }, { id: '2' }]))).toBe('DIODE');
    expect(resolveSolverFamily(makeComp('t1', 'THYRISTOR_SCR', [{ id: 'a' }, { id: 'k' }, { id: 'g' }]))).toBe('THYRISTOR_SCR');
    expect(resolveSolverFamily(makeComp('t2', 'THYRISTOR_TRIAC', [{ id: 'mt1' }, { id: 'mt2' }, { id: 'g' }]))).toBe('THYRISTOR_TRIAC');
    expect(resolveSolverFamily(makeComp('t3', 'THYRISTOR_DIAC', [{ id: '1' }, { id: '2' }]))).toBe('THYRISTOR_DIAC');
    expect(resolveSolverFamily(makeComp('p1', 'POTENTIOMETER', [{ id: 'A' }, { id: 'Wiper' }, { id: 'B' }]))).toBe('POTENTIOMETER');
    expect(resolveSolverFamily(makeComp('x1', 'TRANSFORMER', [{ id: 'p1' }, { id: 'p2' }, { id: 's1' }, { id: 's2' }]))).toBe('TRANSFORMER');
    expect(resolveSolverFamily(makeComp('c1', 'CONTACTOR_AC3_3P', [{ id: 'a1' }, { id: 'a2' }, { id: '1' }, { id: '2' }]))).toBe('RELAY_DYNAMIC');
    expect(resolveSolverFamily(makeComp('r1', 'RELAY_SIGNAL', [{ id: 'coil+' }, { id: 'coil-' }, { id: 'com1' }, { id: 'no1' }]))).toBe('RELAY_DYNAMIC');
    expect(resolveSolverFamily(makeComp('o1', 'OVERLOAD_THERMAL', [{ id: 'a1' }, { id: 'a2' }, { id: '1' }, { id: '2' }]))).toBe('RELAY_DYNAMIC');
    expect(resolveSolverFamily(makeComp('v1', 'VFD_COMPACT', [{ id: '1' }, { id: '2' }, { id: 'a1' }, { id: 'a2' }]))).toBe('RELAY_DYNAMIC');
  });

  it('solves Potentiometer divider with wiper/position aliases and Transformer with ratio param', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const src = makeComp('src', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 10 });
    const pot = makeComp('pot', 'POTENTIOMETER', [{ id: 'A' }, { id: 'Wiper' }, { id: 'B' }], {
      resistance: 10000,
      wiper: 25,
    });
    const probe = makeComp('probe', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1_000_000 });
    const xfmr = makeComp('xfmr', 'TRANSFORMER', [{ id: 'p1' }, { id: 'p2' }, { id: 's1' }, { id: 's2' }], {
      ratio: 5,
    });
    const secLoad = makeComp('load', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });

    const comps = [gnd, src, pot, probe, xfmr, secLoad];
    const wires = [
      makeWire('w1', 'src', '-', 'gnd', 'gnd'),
      makeWire('w2', 'src', '+', 'pot', 'B'),
      makeWire('w3', 'pot', 'A', 'gnd', 'gnd'),
      makeWire('w4', 'pot', 'Wiper', 'probe', '1'),
      makeWire('w5', 'probe', '2', 'gnd', 'gnd'),
      makeWire('w6', 'src', '+', 'xfmr', 'p1'),
      makeWire('w7', 'xfmr', 'p2', 'gnd', 'gnd'),
      makeWire('w8', 'xfmr', 's1', 'load', '1'),
      makeWire('w9', 'xfmr', 's2', 'gnd', 'gnd'),
      makeWire('w10', 'load', '2', 'gnd', 'gnd'),
    ];

    const res = runSteps(solver, comps, wires, 10);
    // alpha = 0.25 from A (0V) to B (10V) => Wiper ~ 2.5V
    expect(res.componentStates['pot'].voltage).toBeCloseTo(2.5, 1);
    expect(res.componentStates['pot'].on).toBe(true);
    // Primary 10V / ratio 5 => secondary ~ 2.0V
    expect(res.componentStates['xfmr'].on).toBe(true);
    expect(res.componentStates['load'].voltage).toBeCloseTo(2.0, 1);
  });

  it('solves ZENER_DIODE breakdown, SCHOTTKY_DIODE drop, TVS_DIODE clamping, THYRISTOR_SCR latching, and SERVO_MOTOR', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const src12 = makeComp('src12', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });

    // Reverse-biased Zener 5.1V with 1k series resistor
    const rZ = makeComp('rz', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });
    const zener = makeComp('z1', 'ZENER_DIODE', [{ id: 'a' }, { id: 'k' }], { zenerVoltageV: 5.1 });

    // Reverse-biased TVS 6.8V with 1k series resistor
    const rT = makeComp('rt', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });
    const tvs = makeComp('tvs1', 'TVS_DIODE', [{ id: '1' }, { id: '2' }], { breakdownVoltageV: 6.8, maxCurrentA: 5 });

    // Forward Schottky with forwardDropV: 0.3V and 1k load
    const schottky = makeComp('sch1', 'SCHOTTKY_DIODE', [{ id: 'a' }, { id: 'k' }], { forwardDropV: 0.3 });
    const rS = makeComp('rs', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });

    // THYRISTOR_SCR triggered by 5V gate drive through 1k load
    const gateSrc = makeComp('gsrc', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const scr = makeComp('scr1', 'THYRISTOR_SCR', [{ id: 'a' }, { id: 'k' }, { id: 'g' }], { vGt: 0.8 });
    const rScr = makeComp('rscr', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 150, powerRatingW: 5 });

    // 3-phase industrial SERVO_MOTOR (u-v powered across 12V)
    const servo = makeComp('srv1', 'SERVO_MOTOR', [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }], {
      rated_voltage: 24,
      rated_current: 4,
      rated_speed: 3000,
    });

    const comps = [gnd, src12, rZ, zener, rT, tvs, schottky, rS, gateSrc, scr, rScr, servo];
    const wires = [
      makeWire('wg1', 'src12', '-', 'gnd', 'gnd'),
      makeWire('wg2', 'gsrc', '-', 'gnd', 'gnd'),
      // Zener
      makeWire('wz1', 'src12', '+', 'rz', '1'),
      makeWire('wz2', 'rz', '2', 'z1', 'k'),
      makeWire('wz3', 'z1', 'a', 'gnd', 'gnd'),
      // TVS
      makeWire('wt1', 'src12', '+', 'rt', '1'),
      makeWire('wt2', 'rt', '2', 'tvs1', '2'),
      makeWire('wt3', 'tvs1', '1', 'gnd', 'gnd'),
      // Schottky
      makeWire('ws1', 'src12', '+', 'sch1', 'a'),
      makeWire('ws2', 'sch1', 'k', 'rs', '1'),
      makeWire('ws3', 'rs', '2', 'gnd', 'gnd'),
      // SCR
      makeWire('wsc1', 'src12', '+', 'rscr', '1'),
      makeWire('wsc2', 'rscr', '2', 'scr1', 'a'),
      makeWire('wsc3', 'scr1', 'k', 'gnd', 'gnd'),
      makeWire('wsc4', 'gsrc', '+', 'scr1', 'g'),
      // 3-phase servo motor
      makeWire('wmv1', 'src12', '+', 'srv1', 'u'),
      makeWire('wmv2', 'srv1', 'v', 'gnd', 'gnd'),
    ];

    const res = runSteps(solver, comps, wires, 10);
    expect(res.componentStates['z1'].on).toBe(true);
    expect(res.componentStates['z1'].voltage).toBeLessThan(-5.0);
    expect(res.componentStates['tvs1'].on).toBe(true);
    expect(res.componentStates['sch1'].on).toBe(true);
    expect(res.componentStates['scr1'].on).toBe(true);
    expect(res.componentStates['scr1'].current).toBeGreaterThan(0.05);
    expect(res.componentStates['srv1'].on).toBe(true);
    expect(res.componentStates['srv1'].rpm).toBeGreaterThan(1000);
  });

  it('drives realistic analog and thresholded digital outputs across all 17 taxonomy SENSOR_* families and outputs 0V when unpowered', () => {
    const families = Array.from(TAXONOMY_SENSOR_TYPES);
    expect(families).toHaveLength(17);

    for (const family of families) {
      const localSolver = new CircuitSolver();
      const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
      const vcc = makeComp('vcc', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
      const sensor = makeComp(
        `sen_${family}`,
        family,
        [
          { id: '1', name: 'VCC' },
          { id: '2', name: 'OUT' },
          { id: '3', name: 'DO' },
          { id: '4', name: 'GND' },
        ],
        {
          value: 80,
          measurementRange: '0 to 100',
          temperatureC: 75,
          ph: 10.5,
          heartRateBpm: 150,
          triggered: true,
        }
      );
      const rAna = makeComp('ra', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });
      const rDig = makeComp('rd', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });

      // 1. Powered sensor
      const resPowered = runSteps(
        localSolver,
        [gnd, vcc, sensor, rAna, rDig],
        [
          makeWire('w1', 'vcc', '-', 'gnd', 'gnd'),
          makeWire('w2', 'vcc', '+', sensor.id, '1'),
          makeWire('w3', sensor.id, '4', 'gnd', 'gnd'),
          makeWire('w4', sensor.id, '2', 'ra', '1'),
          makeWire('w5', 'ra', '2', 'gnd', 'gnd'),
          makeWire('w6', sensor.id, '3', 'rd', '1'),
          makeWire('w7', 'rd', '2', 'gnd', 'gnd'),
        ],
        6
      );
      expect(resPowered.componentStates[sensor.id].on).toBe(true);
      expect(resPowered.componentStates['ra'].voltage).toBeGreaterThan(0.2);
      expect(resPowered.componentStates['ra'].voltage).toBeLessThanOrEqual(5.0);
      expect(resPowered.componentStates['rd'].voltage).toBeGreaterThan(4.0);
      expect(resPowered.componentStates[sensor.id].digitalOut).toBe(1);

      // 2. Unpowered sensor (VCC disconnected) -> 0V, no phantom output
      const unpwrSolver = new CircuitSolver();
      const resUnpowered = runSteps(
        unpwrSolver,
        [gnd, sensor, rAna, rDig],
        [
          makeWire('u1', sensor.id, '4', 'gnd', 'gnd'),
          makeWire('u2', sensor.id, '2', 'ra', '1'),
          makeWire('u3', 'ra', '2', 'gnd', 'gnd'),
          makeWire('u4', sensor.id, '3', 'rd', '1'),
          makeWire('u5', 'rd', '2', 'gnd', 'gnd'),
        ],
        4
      );
      expect(resUnpowered.componentStates[sensor.id].on).toBe(false);
      expect(resUnpowered.componentStates['ra'].voltage).toBe(0);
      expect(resUnpowered.componentStates['rd'].voltage).toBe(0);
      expect(resUnpowered.componentStates[sensor.id].digitalOut).toBeUndefined();
    }
  });

  it('dynamically switches RELAY_SIGNAL, SSR_AC_PANEL, CONTACTOR_AC3_3P, and OVERLOAD_THERMAL contacts from energized coils', () => {
    // 1. RELAY_SIGNAL: coil+/coil- switches com1<->no1 and com1<->nc1
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const coilSrc = makeComp('vcoil', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const loadSrc = makeComp('vload', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });
    const relay = makeComp(
      'rel1',
      'RELAY_SIGNAL',
      [
        { id: 'coil+', name: 'COIL+' },
        { id: 'coil-', name: 'COIL-' },
        { id: 'com1', name: 'COM1' },
        { id: 'no1', name: 'NO1' },
        { id: 'nc1', name: 'NC1' },
      ],
      { coilVoltageV: 5 }
    );
    const rNo = makeComp('r_no', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const rNc = makeComp('r_nc', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });

    const offRes = runSteps(
      solver,
      [gnd, loadSrc, relay, rNo, rNc],
      [
        makeWire('wl0', 'vload', '-', 'gnd', 'gnd'),
        makeWire('wl1', 'vload', '+', 'rel1', 'com1'),
        makeWire('wl2', 'rel1', 'no1', 'r_no', '1'),
        makeWire('wl3', 'r_no', '2', 'gnd', 'gnd'),
        makeWire('wl4', 'rel1', 'nc1', 'r_nc', '1'),
        makeWire('wl5', 'r_nc', '2', 'gnd', 'gnd'),
      ],
      6
    );
    expect(offRes.componentStates['rel1'].on).toBe(false);
    expect(offRes.componentStates['r_no'].voltage).toBeCloseTo(0, 2);
    expect(offRes.componentStates['r_nc'].voltage).toBeCloseTo(12, 1);

    const onRes = runSteps(
      new CircuitSolver(),
      [gnd, coilSrc, loadSrc, relay, rNo, rNc],
      [
        makeWire('wc0', 'vcoil', '-', 'gnd', 'gnd'),
        makeWire('wc1', 'vcoil', '+', 'rel1', 'coil+'),
        makeWire('wc2', 'rel1', 'coil-', 'gnd', 'gnd'),
        makeWire('wl0', 'vload', '-', 'gnd', 'gnd'),
        makeWire('wl1', 'vload', '+', 'rel1', 'com1'),
        makeWire('wl2', 'rel1', 'no1', 'r_no', '1'),
        makeWire('wl3', 'r_no', '2', 'gnd', 'gnd'),
        makeWire('wl4', 'rel1', 'nc1', 'r_nc', '1'),
        makeWire('wl5', 'r_nc', '2', 'gnd', 'gnd'),
      ],
      8
    );
    expect(onRes.componentStates['rel1'].on).toBe(true);
    expect(onRes.componentStates['r_no'].voltage).toBeCloseTo(12, 1);
    expect(onRes.componentStates['r_nc'].voltage).toBeCloseTo(0, 2);

    // 2. SSR_AC_PANEL: 1(IN+)/2(IN-) switches 3(OUT1)<->4(OUT2)
    const ssr = makeComp('ssr1', 'SSR_AC_PANEL', [
      { id: '1', name: 'IN+' },
      { id: '2', name: 'IN-' },
      { id: '3', name: 'OUT1' },
      { id: '4', name: 'OUT2' },
    ]);
    const rSsr = makeComp('rssr', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const ssrOn = runSteps(
      new CircuitSolver(),
      [gnd, coilSrc, loadSrc, ssr, rSsr],
      [
        makeWire('s0', 'vcoil', '-', 'gnd', 'gnd'),
        makeWire('s1', 'vcoil', '+', 'ssr1', '1'),
        makeWire('s2', 'ssr1', '2', 'gnd', 'gnd'),
        makeWire('s3', 'vload', '-', 'gnd', 'gnd'),
        makeWire('s4', 'vload', '+', 'ssr1', '3'),
        makeWire('s5', 'ssr1', '4', 'rssr', '1'),
        makeWire('s6', 'rssr', '2', 'gnd', 'gnd'),
      ],
      8
    );
    expect(ssrOn.componentStates['ssr1'].on).toBe(true);
    expect(ssrOn.componentStates['rssr'].voltage).toBeCloseTo(12, 1);

    // 3. CONTACTOR_AC3_3P (A1/A2 closes L1/T1) & OVERLOAD_THERMAL (1/L1-2/T1 opens when tripped/energized)
    const hvSrc = makeComp('vhv', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });
    const contactor = makeComp('km1', 'CONTACTOR_AC3_3P', [
      { id: '1', name: '1/L1' },
      { id: '2', name: '2/T1' },
      { id: 'a1', name: 'A1' },
      { id: 'a2', name: 'A2' },
    ]);
    const overload = makeComp('ol1', 'OVERLOAD_THERMAL', [
      { id: '1', name: '1/L1' },
      { id: '2', name: '2/T1' },
      { id: 'a1', name: 'A1' },
      { id: 'a2', name: 'A2' },
    ]);
    const rMotor = makeComp('rmot', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });

    const kmClosedOlNormal = runSteps(
      new CircuitSolver(),
      [gnd, hvSrc, loadSrc, contactor, overload, rMotor],
      [
        makeWire('k0', 'vhv', '-', 'gnd', 'gnd'),
        makeWire('k1', 'vhv', '+', 'km1', 'a1'),
        makeWire('k2', 'km1', 'a2', 'gnd', 'gnd'),
        makeWire('k3', 'vload', '-', 'gnd', 'gnd'),
        makeWire('k4', 'vload', '+', 'km1', '1'),
        makeWire('k5', 'km1', '2', 'ol1', '1'),
        makeWire('k6', 'ol1', '2', 'rmot', '1'),
        makeWire('k7', 'rmot', '2', 'gnd', 'gnd'),
      ],
      8
    );
    expect(kmClosedOlNormal.componentStates['km1'].on).toBe(true);
    expect(kmClosedOlNormal.componentStates['ol1'].on).toBe(false);
    expect(kmClosedOlNormal.componentStates['rmot'].voltage).toBeCloseTo(12, 1);

    const olTripped = runSteps(
      new CircuitSolver(),
      [gnd, hvSrc, loadSrc, contactor, overload, rMotor],
      [
        makeWire('k0', 'vhv', '-', 'gnd', 'gnd'),
        makeWire('k1', 'vhv', '+', 'km1', 'a1'),
        makeWire('k2', 'km1', 'a2', 'gnd', 'gnd'),
        makeWire('k1t', 'vhv', '+', 'ol1', 'a1'),
        makeWire('k2t', 'ol1', 'a2', 'gnd', 'gnd'),
        makeWire('k3', 'vload', '-', 'gnd', 'gnd'),
        makeWire('k4', 'vload', '+', 'km1', '1'),
        makeWire('k5', 'km1', '2', 'ol1', '1'),
        makeWire('k6', 'ol1', '2', 'rmot', '1'),
        makeWire('k7', 'rmot', '2', 'gnd', 'gnd'),
      ],
      8
    );
    expect(olTripped.componentStates['ol1'].on).toBe(true);
    expect(olTripped.componentStates['rmot'].voltage).toBeCloseTo(0, 2);
  });
});
