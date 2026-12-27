import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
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

describe('Phase 9: Connectors, Touch Panels, Display Accessories & Passive Metadata', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Conducts low-resistance continuity on paired/feedthrough connectors, enforces rated-current checks, and avoids dead-shorting bus headers', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5.0 });

    // Multi-level feedthrough screw terminal (5V -> load via paired contacts 1<->2, return via 3<->4)
    const connBlock = makeComp(
      'conn_multi',
      'CONN_SCREW_MULTILEVEL',
      [
        { id: '1', name: '1' },
        { id: '2', name: '2' },
        { id: '3', name: '3' },
        { id: '4', name: '4' },
      ],
      { contactResistanceMOhm: 50, currentRatingA: 1.0, voltageRatingV: 250 },
      { category25Id: 'connectors_wiring' }
    );
    const loadR = makeComp('r_load', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 50, powerRatingW: 5 });

    // Non-feedthrough 4-pin header with 5V on pin 1 and GND on pin 2 -> MUST stay isolated!
    const header = makeComp(
      'hdr4',
      'CONNECTOR_HEADER_4P',
      [
        { id: '1', name: '1 (VCC)' },
        { id: '2', name: '2 (GND)' },
        { id: '3', name: '3 (SDA)' },
        { id: '4', name: '4 (SCL)' },
      ],
      { pitchMm: 2.54, currentRatingA: 3 },
      { category25Id: 'connectors_wiring' }
    );

    const wires: CircuitWire[] = [
      makeWire('w0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('w1', 'v5', '+', 'conn_multi', '1'),
      makeWire('w2', 'conn_multi', '2', 'r_load', '1'),
      makeWire('w3', 'r_load', '2', 'conn_multi', '3'),
      makeWire('w4', 'conn_multi', '4', 'gnd', 'gnd'),
      // Isolated bus header wired across VCC/GND
      makeWire('w5', 'v5', '+', 'hdr4', '1'),
      makeWire('w6', 'hdr4', '2', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v5, connBlock, loadR, header], wires, 0.016);

    // 5V / (50 + 0.05 + 0.05) ~= 0.0998A, load resistor sees almost full 5V
    expect(res.componentStates['r_load'].voltage).toBeCloseTo(4.99, 1);
    expect(res.componentStates['conn_multi'].on).toBe(true);
    expect(res.componentStates['conn_multi'].connectorState?.bridgedPairs).toBe(2);
    expect(res.componentStates['conn_multi'].connectorState?.contactResistanceOhm).toBeCloseTo(0.05, 3);
    expect(res.componentStates['conn_multi'].connectorState?.overcurrent).toBe(false);
    expect(res.componentStates['conn_multi'].status).toBe('NORMAL');

    // Header MUST NOT bridge pins 1 & 2 together (5V across pin 1 & pin 2, 0 bridged pairs)
    expect(res.componentStates['hdr4'].connectorState?.bridgedPairs).toBe(0);
    expect(res.componentStates['hdr4'].connectorState?.activePins).toBe(2);
    expect(res.componentStates['hdr4'].voltage).toBeCloseTo(5.0, 2);

    // Overcurrent check: lower rating below ~0.1A load current -> flags WARNING
    const overloadedBlock = makeComp(
      'conn_multi',
      'CONN_SCREW_MULTILEVEL',
      connBlock.pins,
      { contactResistanceMOhm: 50, currentRatingA: 0.05, voltageRatingV: 250 },
      { category25Id: 'connectors_wiring' }
    );
    const resOver = solver.step([gnd, v5, overloadedBlock, loadR], wires.slice(0, 5), 0.016);
    expect(resOver.componentStates['conn_multi'].connectorState?.overcurrent).toBe(true);
    expect(resOver.componentStates['conn_multi'].status).toBe('WARNING');
    expect(resOver.componentStates['conn_multi'].fault).toContain('exceeded');

    // Barrel jack: RING <-> SW closed until plugInserted === true
    const barrel = makeComp('jack', 'CONNECTOR_BARREL_JACK', [
      { id: 'tip', name: 'TIP (+ Center)' },
      { id: 'ring', name: 'RING (- Outer)' },
      { id: 'sw', name: 'SWITCH' },
    ]);
    const rPull = makeComp('rp', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const jackWires: CircuitWire[] = [
      makeWire('jw0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('jw1', 'v5', '+', 'rp', '1'),
      makeWire('jw2', 'rp', '2', 'jack', 'sw'),
      makeWire('jw3', 'jack', 'ring', 'gnd', 'gnd'),
    ];
    const jackClosed = solver.step([gnd, v5, barrel, rPull], jackWires, 0.016);
    expect(jackClosed.componentStates['rp'].voltage).toBeCloseTo(5.0, 1);
    expect(jackClosed.componentStates['jack'].connectorState?.kind).toBe('BARREL_JACK');
    expect(jackClosed.componentStates['jack'].connectorState?.bridgedPairs).toBe(1);

    const barrelPlugged = makeComp('jack', 'CONNECTOR_BARREL_JACK', barrel.pins, { plugInserted: true });
    const jackOpen = solver.step([gnd, v5, barrelPlugged, rPull], jackWires, 0.016);
    expect(jackOpen.componentStates['jack'].connectorState?.bridgedPairs).toBe(0);
    expect(jackOpen.componentStates['rp'].current).toBeCloseTo(0, 4);
  });

  it('2. Evaluates powered vs unpowered TOUCH_PANEL touch coordinates and DISPLAY_ACCESSORY variants without faking optical sheets', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v33 = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });
    const pull = makeComp('rsda', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });

    const touchPressed = makeComp(
      'tp1',
      'TOUCH_PANEL',
      [
        { id: '1', name: 'GND' },
        { id: '2', name: 'VDD' },
        { id: '3', name: 'SCK' },
        { id: '4', name: 'SDA' },
      ],
      { type: '4-Wire Resistive', pressed: true, touchX: 312, touchY: 184 }
    );

    const poweredWires: CircuitWire[] = [
      makeWire('tw0', 'v33', '-', 'gnd', 'gnd'),
      makeWire('tw1', 'v33', '+', 'tp1', '2'),
      makeWire('tw2', 'tp1', '1', 'gnd', 'gnd'),
      makeWire('tw3', 'v33', '+', 'rsda', '1'),
      makeWire('tw4', 'rsda', '2', 'tp1', '4'),
    ];
    const tpOn = solver.step([gnd, v33, touchPressed, pull], poweredWires, 0.016);
    expect(tpOn.componentStates['tp1'].on).toBe(true);
    expect(tpOn.componentStates['tp1'].digitalOut).toBe(1);
    expect(tpOn.componentStates['tp1'].touchState).toEqual({
      powered: true,
      x: 312,
      y: 184,
      pressed: true,
      protocol: 'RESISTIVE',
      busConnected: true,
    });

    // Unpowered touch panel must report powered=false, pressed=false, x=0, y=0
    const tpOff = solver.step([gnd, touchPressed], [], 0.016);
    expect(tpOff.componentStates['tp1'].on).toBe(false);
    expect(tpOff.componentStates['tp1'].touchState?.powered).toBe(false);
    expect(tpOff.componentStates['tp1'].touchState?.pressed).toBe(false);
    expect(tpOff.componentStates['tp1'].touchState?.x).toBe(0);
    expect(tpOff.componentStates['tp1'].touchState?.y).toBe(0);

    // DISPLAY_ACCESSORY trimpot vs mechanical acrylic bezel
    const trimpot = makeComp(
      'trim1',
      'DISPLAY_ACCESSORY',
      [
        { id: '1', name: 'A' },
        { id: '2', name: 'K' },
      ],
      { id: 'acc_contrast_trimpot_10k_thumbwheel', rOhm: 10000 }
    );
    const bezel = makeComp(
      'bezel1',
      'DISPLAY_ACCESSORY',
      [
        { id: '1', name: 'VSS' },
        { id: '2', name: 'VDD' },
      ],
      { id: 'acc_bezel_acrylic_frame_1602', pins: 0 }
    );
    const accRes = solver.step(
      [gnd, v33, trimpot, bezel],
      [
        makeWire('aw0', 'v33', '-', 'gnd', 'gnd'),
        makeWire('aw1', 'v33', '+', 'trim1', '1'),
        makeWire('aw2', 'trim1', '2', 'gnd', 'gnd'),
        makeWire('aw3', 'v33', '+', 'bezel1', '2'),
        makeWire('aw4', 'bezel1', '1', 'gnd', 'gnd'),
      ],
      0.016
    );
    expect(accRes.componentStates['trim1'].on).toBe(true);
    expect(accRes.componentStates['trim1'].current).toBeCloseTo(0.00033, 5);
    expect(accRes.componentStates['bezel1'].on).toBe(false);
    expect(accRes.componentStates['bezel1'].current).toBe(0);
    expect(accRes.componentStates['bezel1'].passiveMetaState).toEqual({
      kind: 'MECHANICAL_SPEC',
      isMechanicalOnly: true,
    });
  });

  it('3. Computes THERMAL_HEATSINK, ANTENNA_24GHZ, CRYSTAL, THERMAL_FUSE, and mechanical motor spec metadata cleanly', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5.0 });

    const hs = makeComp(
      'hs1',
      'THERMAL_HEATSINK',
      [{ id: '1', name: 'TAB' }],
      { thermalResistanceCw: 21, powerDissipatedW: 2.0, ambientTempC: 25 }
    );
    const ant = makeComp(
      'ant1',
      'ANTENNA_24GHZ',
      [
        { id: 'sig', name: 'RF IN' },
        { id: 'gnd', name: 'GND' },
      ],
      { impedanceOhm: 50, gainDbi: 3, vswr: 1.5 }
    );
    const xtal = makeComp(
      'x1',
      'CRYSTAL',
      [
        { id: '1', name: 'XTAL1' },
        { id: '2', name: 'XTAL2' },
      ],
      { frequencyHz: 16000000 }
    );
    const motorSpec = makeComp(
      'mspec1',
      'MOTOR_COOLING_METHOD',
      [
        { id: 'u', name: 'U1 / L1' },
        { id: 'v', name: 'V1 / L2' },
        { id: 'w', name: 'W1 / L3' },
        { id: 'pe', name: 'PE / Ground' },
      ],
      { motor_type: 'Cooling Method' }
    );
    const rfPull = makeComp('rrf', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const tFuseLoad = makeComp('rfuse_load', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10, powerRatingW: 5 });
    const tFuseOk = makeComp('tfuse', 'THERMAL_FUSE', [{ id: '1' }, { id: '2' }], {
      cutoffTempC: 133,
      currentRatingA: 10,
      tempC: 60,
      blown: false,
    });

    const wires: CircuitWire[] = [
      makeWire('mw0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('mw1', 'v5', '+', 'rrf', '1'),
      makeWire('mw2', 'rrf', '2', 'ant1', 'sig'),
      makeWire('mw3', 'ant1', 'gnd', 'gnd', 'gnd'),
      makeWire('mw4', 'v5', '+', 'x1', '1'),
      makeWire('mw5', 'x1', '2', 'gnd', 'gnd'),
      makeWire('mw6', 'v5', '+', 'motorSpec1', 'u'),
      makeWire('mw7', 'motorSpec1', 'v', 'gnd', 'gnd'),
      makeWire('mw8', 'v5', '+', 'tfuse', '1'),
      makeWire('mw9', 'tfuse', '2', 'rfuse_load', '1'),
      makeWire('mw10', 'rfuse_load', '2', 'gnd', 'gnd'),
    ];
    // Fix wire id referencing motorSpec id 'mspec1'
    wires[6].toCompId = 'mspec1';
    wires[7].fromCompId = 'mspec1';

    const res = solver.step([gnd, v5, hs, ant, xtal, motorSpec, rfPull, tFuseOk, tFuseLoad], wires, 0.016);

    // Heatsink: 2W * 21 C/W = 42 C rise -> 67 C sink
    expect(res.componentStates['hs1'].on).toBe(false);
    expect(res.componentStates['hs1'].current).toBe(0);
    expect(res.componentStates['hs1'].passiveMetaState).toEqual({
      kind: 'HEATSINK',
      isMechanicalOnly: false,
      thermalResistanceCw: 21,
      powerDissipatedW: 2,
      tempRiseC: 42,
      sinkTempC: 67,
    });

    // Antenna: VSWR 1.5 -> RL ~= 13.98 dB, connected RF feed, no DC short
    expect(res.componentStates['ant1'].passiveMetaState?.kind).toBe('ANTENNA');
    expect(res.componentStates['ant1'].passiveMetaState?.impedanceOhm).toBe(50);
    expect(res.componentStates['ant1'].passiveMetaState?.returnLossDb).toBeCloseTo(13.98, 1);
    expect(res.componentStates['ant1'].passiveMetaState?.rfFeedConnected).toBe(true);

    // Crystal: 16 MHz passive metadata, micro-leakage only
    expect(res.componentStates['x1'].passiveMetaState).toEqual({
      kind: 'CRYSTAL',
      isMechanicalOnly: false,
      frequencyHz: 16000000,
    });
    expect(res.componentStates['x1'].current).toBeLessThan(1e-6);

    // Mechanical motor metadata: no fake motor RPM / active draw
    expect(res.componentStates['mspec1'].on).toBe(false);
    expect(res.componentStates['mspec1'].current).toBe(0);
    expect(res.componentStates['mspec1'].rpm).toBeUndefined();
    expect(res.componentStates['mspec1'].passiveMetaState).toEqual({
      kind: 'MECHANICAL_SPEC',
      isMechanicalOnly: true,
    });

    // Thermal fuse: conducts at 60 C (< 133 C), opens above cutoff (140 C)
    expect(res.componentStates['tfuse'].on).toBe(true);
    expect(res.componentStates['rfuse_load'].voltage).toBeCloseTo(4.97, 1);

    const tFuseHot = makeComp('tfuse', 'THERMAL_FUSE', tFuseOk.pins, {
      cutoffTempC: 133,
      currentRatingA: 10,
      tempC: 140,
      blown: false,
    });
    const resHot = solver.step([gnd, v5, tFuseHot, tFuseLoad], wires.slice(0, 1).concat(wires.slice(8)), 0.016);
    expect(resHot.componentStates['tfuse'].on).toBe(false);
    expect(resHot.componentStates['rfuse_load'].voltage).toBeCloseTo(0, 3);
  });
});
