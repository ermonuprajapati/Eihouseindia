import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { syncBuzzerAudio } from '@/modules/engineering-lab/audio/buzzer-audio';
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

describe('Phase 7: Final 117 Non-MCU Electrical Entries (Sensors, Transistor Arrays, Actuators & Feedthrough Blocks)', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Evaluates OPTICAL_SENSOR (lux/reflectance analog + thresholded digital) and ENCODER_OPTICAL (quadrature A/B/Z pulses)', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });

    const optLogic = makeComp(
      'opt_s',
      'OPTICAL_SENSOR',
      [
        { id: '2', name: 'A' },
        { id: '3', name: 'K' },
        { id: '5', name: 'GND' },
        { id: '6', name: 'VO' },
        { id: '8', name: 'VCC' },
      ],
      { lux: 800, thresholdNormalized: 0.5 }
    );
    const rOptOut = makeComp('ropt', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    // ENCODER_OPTICAL: ppr=4 -> 1 cycle = 90 deg; at angleDeg=30 -> frac=0.333 -> A=1, B=1, Z=1
    const enc = makeComp(
      'enc1',
      'ENCODER_OPTICAL',
      [
        { id: 'vcc', name: 'VCC (+5-24V)' },
        { id: 'gnd', name: 'GND (0V)' },
        { id: 'a', name: 'Phase A' },
        { id: 'b', name: 'Phase B' },
        { id: 'z', name: 'Index Z' },
      ],
      { ppr: 4, angleDeg: 30 }
    );
    const rEncA = makeComp('rea', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rEncB = makeComp('reb', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rEncZ = makeComp('rez', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const wires: CircuitWire[] = [
      makeWire('p0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('o1', 'v5', '+', 'opt_s', '8'),
      makeWire('o2', 'opt_s', '5', 'gnd', 'gnd'),
      makeWire('o3', 'opt_s', '6', 'ropt', '1'),
      makeWire('o4', 'ropt', '2', 'gnd', 'gnd'),
      makeWire('e1', 'v5', '+', 'enc1', 'vcc'),
      makeWire('e2', 'enc1', 'gnd', 'gnd', 'gnd'),
      makeWire('e3', 'enc1', 'a', 'rea', '1'),
      makeWire('e4', 'rea', '2', 'gnd', 'gnd'),
      makeWire('e5', 'enc1', 'b', 'reb', '1'),
      makeWire('e6', 'reb', '2', 'gnd', 'gnd'),
      makeWire('e7', 'enc1', 'z', 'rez', '1'),
      makeWire('e8', 'rez', '2', 'gnd', 'gnd'),
    ];

    const resHi = solver.step([gnd, v5, optLogic, rOptOut, enc, rEncA, rEncB, rEncZ], wires, 0.001, 1.0);
    expect(resHi.componentStates['opt_s'].on).toBe(true);
    expect(resHi.componentStates['opt_s'].digitalOut).toBe(1);
    expect(resHi.componentStates['ropt'].voltage).toBeCloseTo(5.0, 1);

    expect(resHi.componentStates['enc1'].on).toBe(true);
    expect(resHi.componentStates['enc1'].encoderState).toEqual({
      a: 1,
      b: 1,
      z: 1,
      angleDeg: 30,
      ppr: 4,
    });
    expect(resHi.componentStates['rea'].voltage).toBeCloseTo(5.0, 1);
    expect(resHi.componentStates['reb'].voltage).toBeCloseTo(5.0, 1);
    expect(resHi.componentStates['rez'].voltage).toBeCloseTo(5.0, 1);

    // Lower lux below threshold (100 lux -> 0.1 reflectance < 0.5) & rotate encoder to 150 deg (frac=0.667 -> A=0, B=1, Z=0)
    optLogic.parameters.lux = 100;
    enc.parameters.angleDeg = 150;
    const resShift = new CircuitSolver().step([gnd, v5, optLogic, rOptOut, enc, rEncA, rEncB, rEncZ], wires, 0.001, 1.0);
    expect(resShift.componentStates['opt_s'].digitalOut).toBe(0);
    expect(resShift.componentStates['ropt'].voltage).toBeCloseTo(0.5, 1);
    expect(resShift.componentStates['enc1'].encoderState).toEqual({
      a: 0,
      b: 1,
      z: 0,
      angleDeg: 150,
      ppr: 4,
    });
    expect(resShift.componentStates['rea'].voltage).toBeCloseTo(0, 1);
    expect(resShift.componentStates['reb'].voltage).toBeCloseTo(5.0, 1);
    expect(resShift.componentStates['rez'].voltage).toBeCloseTo(0, 1);
  });

  it('2. Models TRANSISTOR_ARRAY multi-channel Darlington sink (I1->O1 active, I2->O2 off) and quad BJT array', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const v12 = makeComp('v12', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });

    const darl = makeComp('ta1', 'TRANSISTOR_ARRAY', [
      { id: '1', name: 'I1' },
      { id: '2', name: 'I2' },
      { id: '8', name: 'GND' },
      { id: '9', name: 'COM' },
      { id: '15', name: 'O2' },
      { id: '16', name: 'O1' },
    ]);
    const rLoad1 = makeComp('rl1', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100, powerRatingW: 5 });
    const rLoad2 = makeComp('rl2', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100, powerRatingW: 5 });

    // Quad BJT array channel 1 (B1/C1/E1): B1=5V -> C1 sinks rBjt (1k)
    const quadBjt = makeComp('ta_bjt', 'TRANSISTOR_ARRAY', [
      { id: '1', name: 'C1' },
      { id: '2', name: 'B1' },
      { id: '3', name: 'E1' },
      { id: '4', name: 'NC' },
    ]);
    const rBjt = makeComp('rbjt', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000, powerRatingW: 1 });

    const wires: CircuitWire[] = [
      makeWire('p0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('p1', 'v12', '-', 'gnd', 'gnd'),
      makeWire('t0', 'ta1', '8', 'gnd', 'gnd'),
      makeWire('t1', 'v12', '+', 'ta1', '9'),
      makeWire('t2', 'v5', '+', 'ta1', '1'),   // I1 = 5V (ON)
      makeWire('t3', 'ta1', '2', 'gnd', 'gnd'), // I2 = 0V (OFF)
      makeWire('t4', 'v12', '+', 'rl1', '1'),
      makeWire('t5', 'rl1', '2', 'ta1', '16'),  // O1 sinks rl1
      makeWire('t6', 'v12', '+', 'rl2', '1'),
      makeWire('t7', 'rl2', '2', 'ta1', '15'),  // O2 open
      makeWire('b0', 'v5', '+', 'ta_bjt', '2'),
      makeWire('b1', 'ta_bjt', '3', 'gnd', 'gnd'),
      makeWire('b2', 'v12', '+', 'rbjt', '1'),
      makeWire('b3', 'rbjt', '2', 'ta_bjt', '1'),
    ];

    const res = solver.step([gnd, v5, v12, darl, rLoad1, rLoad2, quadBjt, rBjt], wires, 0.001, 1.0);
    expect(res.componentStates['ta1'].on).toBe(true);
    expect(res.componentStates['ta1'].current).toBeGreaterThan(0.05);
    expect(res.componentStates['rl1'].current).toBeGreaterThan(0.08);
    expect(res.componentStates['rl2'].current).toBeLessThan(0.001);
    expect(res.componentStates['ta_bjt'].on).toBe(true);
    expect(res.componentStates['rbjt'].current).toBeGreaterThan(0.008);
  });

  it('3. Models ELECTROMAGNET_HOLDING force, ACTUATOR_HAPTIC_VIBRATION RPM/amplitude, and SPEAKER_DYNAMIC impedance/audio', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v24 = makeComp('v24', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });
    const v3 = makeComp('v3', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3 });

    const mag = makeComp(
      'mag1',
      'ELECTROMAGNET_HOLDING',
      [{ id: '1', name: '+' }, { id: '2', name: '-' }],
      { coilVoltageV: 24, coilResistanceOhm: 48, holdingForceN: 100 }
    );
    const haptic = makeComp(
      'hap1',
      'ACTUATOR_HAPTIC_VIBRATION',
      [{ id: '1', name: '+' }, { id: '2', name: '-' }],
      { operatingVoltageV: 3.0, ratedCurrentMa: 100, vibrationSpeedRpm: 12000 }
    );
    const spk = makeComp(
      'spk1',
      'SPEAKER_DYNAMIC',
      [{ id: '1', name: '+' }, { id: '2', name: '-' }],
      { impedanceOhm: 8, toneHz: 440 }
    );

    const wires: CircuitWire[] = [
      makeWire('p0', 'v24', '-', 'gnd', 'gnd'),
      makeWire('p1', 'v3', '-', 'gnd', 'gnd'),
      makeWire('m1', 'v24', '+', 'mag1', '1'),
      makeWire('m2', 'mag1', '2', 'gnd', 'gnd'),
      makeWire('h1', 'v3', '+', 'hap1', '1'),
      makeWire('h2', 'hap1', '2', 'gnd', 'gnd'),
      makeWire('s1', 'v3', '+', 'spk1', '1'),
      makeWire('s2', 'spk1', '2', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v24, v3, mag, haptic, spk], wires, 0.001, 1.0);

    expect(res.componentStates['mag1'].on).toBe(true);
    expect(res.componentStates['mag1'].current).toBeCloseTo(0.5, 2); // 24V / 48R
    expect(res.componentStates['mag1'].actuatorState?.holdingForceN).toBeCloseTo(100, 0);

    expect(res.componentStates['hap1'].on).toBe(true);
    expect(res.componentStates['hap1'].current).toBeCloseTo(0.1, 2); // 100mA
    expect(res.componentStates['hap1'].rpm).toBe(12000);
    expect(res.componentStates['hap1'].actuatorState?.vibrationAmplitude).toBe(1);

    expect(res.componentStates['spk1'].on).toBe(true);
    expect(res.componentStates['spk1'].current).toBeCloseTo(3 / 8, 2);
    expect(res.componentStates['spk1'].toneHz).toBe(440);
    expect(() =>
      syncBuzzerAudio([
        {
          id: 'spk1',
          type: 'SPEAKER_DYNAMIC',
          on: Boolean(res.componentStates['spk1'].on),
          vDiff: res.componentStates['spk1'].voltage,
          toneHz: res.componentStates['spk1'].toneHz,
        },
      ])
    ).not.toThrow();
  });

  it('4. Bridges TERMINAL_BLOCK_FEEDTHROUGH and TERMINAL_BLOCK_MULTITIER paired pins with low contact resistance in MNA', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v24 = makeComp('v24', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });

    const tbFeed = makeComp('tbf1', 'TERMINAL_BLOCK_FEEDTHROUGH', [
      { id: '1', name: '1/L1' },
      { id: '2', name: '2/T1' },
      { id: '3', name: '3/L2' },
      { id: '4', name: '4/T2' },
      { id: '5', name: '5/L3' },
      { id: '6', name: '6/T3' },
      { id: 'a1', name: 'A1' },
      { id: 'a2', name: 'A2' },
    ]);
    const tbMulti = makeComp('tbm1', 'TERMINAL_BLOCK_MULTITIER', [
      { id: '1', name: '1/L1' },
      { id: '2', name: '2/T1' },
      { id: '3', name: '3/L2' },
      { id: '4', name: '4/T2' },
      { id: 'a1', name: 'A1' },
      { id: 'a2', name: 'A2' },
    ]);

    const rCh1 = makeComp('r1', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 24, powerRatingW: 50 }); // 24V / 24R = 1A
    const rCh2 = makeComp('r2', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 48, powerRatingW: 25 }); // 24V / 48R = 0.5A

    const wires: CircuitWire[] = [
      makeWire('p0', 'v24', '-', 'gnd', 'gnd'),
      // Feedthrough pair 1<->2 and a1<->a2
      makeWire('f1', 'v24', '+', 'tbf1', '1'),
      makeWire('f2', 'tbf1', '2', 'r1', '1'),
      makeWire('f3', 'r1', '2', 'gnd', 'gnd'),
      // Multi-tier pair 3<->4
      makeWire('m1', 'v24', '+', 'tbm1', '3'),
      makeWire('m2', 'tbm1', '4', 'r2', '1'),
      makeWire('m3', 'r2', '2', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v24, tbFeed, tbMulti, rCh1, rCh2], wires, 0.001, 1.0);
    expect(res.componentStates['tbf1'].on).toBe(true);
    expect(res.componentStates['r1'].voltage).toBeCloseTo(24.0, 1);
    expect(res.componentStates['r1'].current).toBeCloseTo(1.0, 2);

    expect(res.componentStates['tbm1'].on).toBe(true);
    expect(res.componentStates['r2'].voltage).toBeCloseTo(24.0, 1);
    expect(res.componentStates['r2'].current).toBeCloseTo(0.5, 2);
  });
});
