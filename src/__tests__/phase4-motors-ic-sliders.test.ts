import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import {
  TAXONOMY_SENSOR_TYPES,
  getTaxonomySensorControlSpec,
} from '@/modules/engineering-lab/circuit-engine/taxonomy-solver-dispatch';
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
  return { id, fromCompId, fromPinId, toCompId, toPinId };
}

describe('Phase 4: Motor Back-EMF/Inertia, Stepper Angles, Digital/Mixed IC & Sensor Controls', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Models winding back-EMF, rotor inertia smoothing, gear ratios, and 1.8-deg stepper angles on taxonomy motors', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const vDc = makeComp('vdc', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });
    const motDc = makeComp(
      'mdc1',
      'MOTOR_DC',
      [
        { id: 'pos', name: '+ / Armature +' },
        { id: 'neg', name: '- / Armature -' },
        { id: 'pe', name: 'PE' },
      ],
      {
        rated_voltage: '24 V',
        rated_current: '2.0 A',
        rated_speed: '1500 RPM',
        rotorTauS: 0.05,
      }
    );

    const dcWires = [
      makeWire('w0', 'vdc', '-', 'gnd', 'gnd'),
      makeWire('w1', 'vdc', '+', 'mdc1', 'pos'),
      makeWire('w2', 'mdc1', 'neg', 'gnd', 'gnd'),
    ];

    const step1 = solver.step([gnd, vDc, motDc], dcWires, 0.02, 1.0);
    const stallCurrent = step1.componentStates['mdc1'].current;
    const earlyRpm = step1.componentStates['mdc1'].rpm ?? 0;

    let latest = step1;
    for (let i = 0; i < 12; i++) {
      latest = solver.step([gnd, vDc, motDc], dcWires, 0.02, 1.0);
    }
    const steadyRpm = latest.componentStates['mdc1'].rpm ?? 0;
    const steadyCurrent = latest.componentStates['mdc1'].current;

    expect(latest.componentStates['mdc1'].on).toBe(true);
    expect(earlyRpm).toBeGreaterThan(0);
    expect(steadyRpm).toBeGreaterThan(earlyRpm * 2);
    // Back-EMF opposes applied voltage as speed rises, reducing current below initial stall draw
    expect(steadyCurrent).toBeLessThan(stallCurrent);

    // Gear motor (5:1 ratio) & Linear 3-phase motor
    const gearMot = makeComp(
      'gm1',
      'GEAR_MOTOR',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }],
      { rated_voltage: '24 V', rated_speed: '1500 RPM', gear_ratio: '5:1', rotorTauS: 0.02 }
    );
    const linMot = makeComp(
      'lm1',
      'MOTOR_LINEAR',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }],
      { rated_voltage: '24 V', rated_speed: '1500 RPM', rotorTauS: 0.02 }
    );
    const m3Solver = new CircuitSolver();
    let m3Res = m3Solver.step(
      [gnd, vDc, gearMot, linMot],
      [
        makeWire('g0', 'vdc', '-', 'gnd', 'gnd'),
        makeWire('g1', 'vdc', '+', 'gm1', 'u'),
        makeWire('g2', 'gm1', 'v', 'gnd', 'gnd'),
        makeWire('g3', 'vdc', '+', 'lm1', 'u'),
        makeWire('g4', 'lm1', 'v', 'gnd', 'gnd'),
      ],
      0.05,
      1.0
    );
    for (let i = 0; i < 8; i++) {
      m3Res = m3Solver.step(
        [gnd, vDc, gearMot, linMot],
        [
          makeWire('g0', 'vdc', '-', 'gnd', 'gnd'),
          makeWire('g1', 'vdc', '+', 'gm1', 'u'),
          makeWire('g2', 'gm1', 'v', 'gnd', 'gnd'),
          makeWire('g3', 'vdc', '+', 'lm1', 'u'),
          makeWire('g4', 'lm1', 'v', 'gnd', 'gnd'),
        ],
        0.05,
        1.0
      );
    }
    expect(m3Res.componentStates['gm1'].on).toBe(true);
    expect(m3Res.componentStates['lm1'].on).toBe(true);
    expect(m3Res.componentStates['gm1'].rpm).toBeCloseTo(300, -1);
    expect(m3Res.componentStates['lm1'].rpm).toBeCloseTo(1500, -1);

    // 4-phase STEPPER_MOTOR (steps_per_rev = 200 -> 90 deg electrical shift = 1.8 deg mechanical step)
    const vA = makeComp('va', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });
    const vB = makeComp('vb', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 0 });
    const stepper = makeComp(
      'stp1',
      'STEPPER_MOTOR',
      [{ id: 'a_pos' }, { id: 'a_neg' }, { id: 'b_pos' }, { id: 'b_neg' }],
      { steps_per_rev: 200, coilResistance: 8 }
    );
    const stpComps = [gnd, vA, vB, stepper];
    const stpWires = [
      makeWire('s0', 'va', '-', 'gnd', 'gnd'),
      makeWire('s1', 'vb', '-', 'gnd', 'gnd'),
      makeWire('s2', 'va', '+', 'stp1', 'a_pos'),
      makeWire('s3', 'stp1', 'a_neg', 'gnd', 'gnd'),
      makeWire('s4', 'vb', '+', 'stp1', 'b_pos'),
      makeWire('s5', 'stp1', 'b_neg', 'gnd', 'gnd'),
    ];
    const stpSolver = new CircuitSolver();
    const sStep0 = stpSolver.step(stpComps, stpWires, 0.01, 1.0);
    expect(sStep0.componentStates['stp1'].on).toBe(true);
    expect(sStep0.componentStates['stp1'].motorAngleDeg).toBe(0);

    vA.parameters.voltage = 0;
    vB.parameters.voltage = 12;
    const sStep1 = stpSolver.step(stpComps, stpWires, 0.01, 1.0);
    expect(sStep1.componentStates['stp1'].motorAngleDeg).toBeCloseTo(1.8, 1);

    vA.parameters.voltage = -12;
    vB.parameters.voltage = 0;
    const sStep2 = stpSolver.step(stpComps, stpWires, 0.01, 1.0);
    expect(sStep2.componentStates['stp1'].motorAngleDeg).toBeCloseTo(3.6, 1);
  });

  it('2. Evaluates taxonomy LOGIC_IC DIP gates, ADC_IC quantization, and DAC_IC reconstruction from real MNA voltages', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const vcc = makeComp('vcc', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const vAin = makeComp('vain', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.75 });

    // Taxonomy LOGIC_IC (DIP-14 Quad NAND variant, pins labeled 1(1A), 2(1B), 3(1Y), 7(GND), 14(VCC))
    const nandIc = makeComp(
      'ic_nand',
      'LOGIC_IC',
      [
        { id: '1', name: '1A' },
        { id: '2', name: '1B' },
        { id: '3', name: '1Y' },
        { id: '7', name: 'GND' },
        { id: '14', name: 'VCC' },
      ],
      {},
      { subType: 'Quad 2-Input NAND Gate (74HC00-style)' }
    );
    // Taxonomy LOGIC_IC XOR gate with generic pins 1A, 1B, 1Y -> active when inputs differ
    const xorIc = makeComp(
      'ic_xor',
      'LOGIC_IC',
      [
        { id: '1', name: '1Y' },
        { id: '2', name: '1A' },
        { id: '3', name: '1B' },
        { id: '7', name: 'GND' },
        { id: '14', name: 'VCC' },
      ],
      { logicOp: 'XOR' }
    );
    // Taxonomy ADC_IC
    const adcIc = makeComp(
      'ic_adc',
      'ADC_IC',
      [
        { id: '1', name: 'IN1' },
        { id: '2', name: 'IO2' },
        { id: '4', name: 'GND' },
        { id: '7', name: 'OUT' },
        { id: '8', name: 'VCC' },
      ],
      { resolutionBits: 8 }
    );
    // Taxonomy DAC_IC with 2 wired inputs (bit0=HIGH, bit1=LOW => 1/3 * 5V ~ 1.67V; bit0=HIGH, bit1=HIGH => 5.0V)
    const dacIc = makeComp('ic_dac', 'DAC_IC', [
      { id: '1', name: 'IN1' },
      { id: '2', name: 'IO2' },
      { id: '4', name: 'GND' },
      { id: '7', name: 'OUT' },
      { id: '8', name: 'VCC' },
    ]);

    const rNandOut = makeComp('r_nand', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rXorOut = makeComp('r_xor', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rAdcOut = makeComp('r_adc', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rDacOut = makeComp('r_dac', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const res = solver.step(
      [gnd, vcc, vAin, nandIc, xorIc, adcIc, dacIc, rNandOut, rXorOut, rAdcOut, rDacOut],
      [
        makeWire('p0', 'vcc', '-', 'gnd', 'gnd'),
        makeWire('p1', 'vain', '-', 'gnd', 'gnd'),
        // NAND: 1A=5V, 1B=5V => 1Y = 0V
        makeWire('n0', 'vcc', '+', 'ic_nand', '14'),
        makeWire('n1', 'ic_nand', '7', 'gnd', 'gnd'),
        makeWire('n2', 'vcc', '+', 'ic_nand', '1'),
        makeWire('n3', 'vcc', '+', 'ic_nand', '2'),
        makeWire('n4', 'ic_nand', '3', 'r_nand', '1'),
        makeWire('n5', 'r_nand', '2', 'gnd', 'gnd'),
        // XOR: 1A=5V, 1B=0V => 1Y = 5V
        makeWire('x0', 'vcc', '+', 'ic_xor', '14'),
        makeWire('x1', 'ic_xor', '7', 'gnd', 'gnd'),
        makeWire('x2', 'vcc', '+', 'ic_xor', '2'),
        makeWire('x3', 'ic_xor', '3', 'gnd', 'gnd'),
        makeWire('x4', 'ic_xor', '1', 'r_xor', '1'),
        makeWire('x5', 'r_xor', '2', 'gnd', 'gnd'),
        // ADC: IN1 = 3.75V of 5V => OUT ~ 3.75V
        makeWire('a0', 'vcc', '+', 'ic_adc', '8'),
        makeWire('a1', 'ic_adc', '4', 'gnd', 'gnd'),
        makeWire('a2', 'vain', '+', 'ic_adc', '1'),
        makeWire('a3', 'ic_adc', '7', 'r_adc', '1'),
        makeWire('a4', 'r_adc', '2', 'gnd', 'gnd'),
        // DAC: IN1=5V, IO2=0V => 1/3 * 5V = 1.667V
        makeWire('d0', 'vcc', '+', 'ic_dac', '8'),
        makeWire('d1', 'ic_dac', '4', 'gnd', 'gnd'),
        makeWire('d2', 'vcc', '+', 'ic_dac', '1'),
        makeWire('d3', 'ic_dac', '2', 'gnd', 'gnd'),
        makeWire('d4', 'ic_dac', '7', 'r_dac', '1'),
        makeWire('d5', 'r_dac', '2', 'gnd', 'gnd'),
      ],
      0.001,
      1.0
    );

    expect(res.componentStates['ic_nand'].on).toBe(true);
    expect(res.componentStates['r_nand'].voltage).toBeCloseTo(0, 1);
    expect(res.componentStates['ic_xor'].on).toBe(true);
    expect(res.componentStates['r_xor'].voltage).toBeCloseTo(5.0, 1);
    expect(res.componentStates['ic_adc'].on).toBe(true);
    expect(res.componentStates['r_adc'].voltage).toBeCloseTo(3.75, 1);
    expect(res.componentStates['ic_dac'].on).toBe(true);
    expect(res.componentStates['r_dac'].voltage).toBeCloseTo(5 / 3, 1);
  });

  it('3. Exposes valid live control slider specs across all 17 taxonomy SENSOR_* types that shift live OUT voltage', () => {
    for (const sType of Array.from(TAXONOMY_SENSOR_TYPES)) {
      const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
      const vcc = makeComp('vcc', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
      const sensor = makeComp('s1', sType, [
        { id: '1', name: 'VCC' },
        { id: '2', name: 'OUT' },
        { id: '3', name: 'GND' },
      ]);
      const spec = getTaxonomySensorControlSpec(sensor);
      expect(spec.max).toBeGreaterThan(spec.min);

      const load = makeComp('rload', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });
      const wires = [
        makeWire('w0', 'vcc', '-', 'gnd', 'gnd'),
        makeWire('w1', 'vcc', '+', 's1', '1'),
        makeWire('w2', 's1', '3', 'gnd', 'gnd'),
        makeWire('w3', 's1', '2', 'rload', '1'),
        makeWire('w4', 'rload', '2', 'gnd', 'gnd'),
      ];

      sensor.parameters[spec.paramKey] = spec.min;
      const resLo = new CircuitSolver().step([gnd, vcc, sensor, load], wires, 0.001, 1.0);

      sensor.parameters[spec.paramKey] = spec.max;
      const resHi = new CircuitSolver().step([gnd, vcc, sensor, load], wires, 0.001, 1.0);

      expect(resHi.componentStates['rload'].voltage).toBeGreaterThan(resLo.componentStates['rload'].voltage + 3.5);
    }
  });
});
