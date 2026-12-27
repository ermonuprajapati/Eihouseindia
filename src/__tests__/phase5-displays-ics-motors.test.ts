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

describe('Phase 5: Display Adapters, Specialized ICs & Remaining Industrial Motor Variants', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Evaluates powered vs unpowered LCD_DISPLAY (parallel), TFT_DISPLAY (SPI), OLED_DISPLAY (I2C), and EPAPER_DISPLAY (SPI)', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const v33 = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });

    const lcd = makeComp('lcd1', 'LCD_DISPLAY', [
      { id: '1', name: 'VSS' },
      { id: '2', name: 'VDD' },
      { id: '4', name: 'RS' },
      { id: '6', name: 'E' },
      { id: '11', name: 'D4' },
      { id: '15', name: 'A' },
      { id: '16', name: 'K' },
    ]);

    const tft = makeComp('tft1', 'TFT_DISPLAY', [
      { id: '1', name: 'GND' },
      { id: '2', name: 'VCC' },
      { id: '3', name: 'SCK' },
      { id: '4', name: 'MOSI' },
      { id: '5', name: 'RES' },
      { id: '7', name: 'CS' },
      { id: '8', name: 'BL' },
    ]);

    const oled = makeComp('oled1', 'OLED_DISPLAY', [
      { id: '1', name: 'GND' },
      { id: '2', name: 'VDD' },
      { id: '3', name: 'SCK' },
      { id: '4', name: 'SDA' },
    ]);

    const epaper = makeComp('epd1', 'EPAPER_DISPLAY', [
      { id: '1', name: 'GND' },
      { id: '2', name: 'VCC' },
      { id: '3', name: 'SCK' },
      { id: '4', name: 'MOSI' },
      { id: '7', name: 'CS' },
    ]);

    const poweredWires = [
      makeWire('p0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('p1', 'v33', '-', 'gnd', 'gnd'),
      // LCD_DISPLAY: 5V parallel + A/K backlight
      makeWire('l1', 'v5', '+', 'lcd1', '2'),
      makeWire('l2', 'lcd1', '1', 'gnd', 'gnd'),
      makeWire('l3', 'v5', '+', 'lcd1', '4'),
      makeWire('l4', 'v5', '+', 'lcd1', '6'),
      makeWire('l5', 'v5', '+', 'lcd1', '11'),
      makeWire('l6', 'v5', '+', 'lcd1', '15'),
      makeWire('l7', 'lcd1', '16', 'gnd', 'gnd'),
      // TFT_DISPLAY: 3.3V SPI + CS low + RES high + BL high
      makeWire('t1', 'v33', '+', 'tft1', '2'),
      makeWire('t2', 'tft1', '1', 'gnd', 'gnd'),
      makeWire('t3', 'v33', '+', 'tft1', '3'),
      makeWire('t4', 'v33', '+', 'tft1', '4'),
      makeWire('t5', 'v33', '+', 'tft1', '5'),
      makeWire('t6', 'tft1', '7', 'gnd', 'gnd'),
      makeWire('t7', 'v33', '+', 'tft1', '8'),
      // OLED_DISPLAY (non-SSD1306): 3.3V I2C
      makeWire('o1', 'v33', '+', 'oled1', '2'),
      makeWire('o2', 'oled1', '1', 'gnd', 'gnd'),
      makeWire('o3', 'v33', '+', 'oled1', '3'),
      makeWire('o4', 'v33', '+', 'oled1', '4'),
      // EPAPER_DISPLAY: 3.3V SPI + CS low
      makeWire('e1', 'v33', '+', 'epd1', '2'),
      makeWire('e2', 'epd1', '1', 'gnd', 'gnd'),
      makeWire('e3', 'v33', '+', 'epd1', '3'),
      makeWire('e4', 'v33', '+', 'epd1', '4'),
      makeWire('e5', 'epd1', '7', 'gnd', 'gnd'),
    ];

    const resOn = solver.step([gnd, v5, v33, lcd, tft, oled, epaper], poweredWires, 0.005, 1.0);

    expect(resOn.componentStates['lcd1'].on).toBe(true);
    expect(resOn.componentStates['lcd1'].lcdBacklight).toBe(true);
    expect(resOn.componentStates['lcd1'].displayState?.busProtocol).toBe('PARALLEL');
    expect(resOn.componentStates['lcd1'].displayState?.busConnected).toBe(true);
    expect(resOn.componentStates['lcd1'].displayState?.framebufferPowered).toBe(true);
    expect(resOn.componentStates['lcd1'].displayState?.backlightPowerMw).toBeGreaterThan(100);

    expect(resOn.componentStates['tft1'].on).toBe(true);
    expect(resOn.componentStates['tft1'].displayState?.busProtocol).toBe('SPI');
    expect(resOn.componentStates['tft1'].displayState?.busConnected).toBe(true);
    expect(resOn.componentStates['tft1'].displayState?.chipSelected).toBe(true);
    expect(resOn.componentStates['tft1'].displayState?.backlightOn).toBe(true);
    expect(resOn.componentStates['tft1'].displayState?.active).toBe(true);

    expect(resOn.componentStates['oled1'].on).toBe(true);
    expect(resOn.componentStates['oled1'].displayState?.busProtocol).toBe('I2C');
    expect(resOn.componentStates['oled1'].displayState?.busConnected).toBe(true);
    expect(resOn.componentStates['oled1'].displayState?.framebufferPowered).toBe(true);
    expect(resOn.componentStates['oled1'].displayState?.backlightOn).toBe(false);

    expect(resOn.componentStates['epd1'].on).toBe(true);
    expect(resOn.componentStates['epd1'].displayState?.busProtocol).toBe('SPI');
    expect(resOn.componentStates['epd1'].displayState?.active).toBe(true);
    expect(resOn.componentStates['epd1'].displayState?.backlightOn).toBe(false);

    // Unpowered displays (disconnect VCC/VDD) stay blank/off
    const unpoweredWires = poweredWires.filter(
      (w) => !['l1', 't1', 'o1', 'e1'].includes(w.id)
    );
    const resOff = new CircuitSolver().step([gnd, v5, v33, lcd, tft, oled, epaper], unpoweredWires, 0.005, 1.0);
    for (const id of ['lcd1', 'tft1', 'oled1', 'epd1']) {
      expect(resOff.componentStates[id].on).toBe(false);
      expect(resOff.componentStates[id].brightness).toBe(0);
      expect(resOff.componentStates[id].displayState?.active).toBe(false);
      expect(resOff.componentStates[id].displayState?.framebufferPowered).toBe(false);
      expect(resOff.componentStates[id].displayState?.backlightOn).toBe(false);
    }
  });

  it('2. Evaluates MEMORY_IC (CS/WE/OE), INTERFACE_IC (level shifter EN/DIR/VCCA/VCCB), and RF_IC (EN/SHDN/bias) from MNA voltages', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const v33 = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });

    // MEMORY_IC: CS=0 (selected), OE=0 (read enabled), WE=5V (not writing) -> READ mode, OUT=5V
    const mem = makeComp(
      'mem1',
      'MEMORY_IC',
      [
        { id: '1', name: 'A0' },
        { id: '2', name: 'CS' },
        { id: '3', name: 'OE' },
        { id: '4', name: 'GND' },
        { id: '5', name: 'WE' },
        { id: '7', name: 'OUT' },
        { id: '8', name: 'VCC' },
      ],
      { storedByte: 0xa5 }
    );
    const rMem = makeComp('rmem', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    // INTERFACE_IC: Dual-rail level shifter VCCA=3.3V, VCCB=5V, OE=3.3V, DIR=3.3V (A->B)
    const intf = makeComp('intf1', 'INTERFACE_IC', [
      { id: '1', name: 'VCCA' },
      { id: '2', name: 'A1' },
      { id: '3', name: 'DIR' },
      { id: '4', name: 'GND' },
      { id: '5', name: 'OE' },
      { id: '7', name: 'B1' },
      { id: '8', name: 'VCCB' },
    ]);
    const rIntf = makeComp('rintf', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    // RF_IC: VCC=3.3V, EN=3.3V, SHDN=0V, VBIAS + RFOUT
    const rf = makeComp('rf1', 'RF_IC', [
      { id: '1', name: 'RF_IN' },
      { id: '2', name: 'EN' },
      { id: '3', name: 'SHDN' },
      { id: '4', name: 'GND' },
      { id: '5', name: 'VBIAS' },
      { id: '7', name: 'RF_OUT' },
      { id: '8', name: 'VCC' },
    ]);
    const rRf = makeComp('rrf', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const wires: CircuitWire[] = [
      makeWire('w0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('w1', 'v33', '-', 'gnd', 'gnd'),
      // MEMORY_IC READ
      makeWire('m1', 'v5', '+', 'mem1', '8'),
      makeWire('m2', 'mem1', '4', 'gnd', 'gnd'),
      makeWire('m3', 'v5', '+', 'mem1', '1'),
      makeWire('m4', 'mem1', '2', 'gnd', 'gnd'), // CS=0V active
      makeWire('m5', 'mem1', '3', 'gnd', 'gnd'), // OE=0V active
      makeWire('m6', 'v5', '+', 'mem1', '5'),   // WE=5V inactive
      makeWire('m7', 'mem1', '7', 'rmem', '1'),
      makeWire('m8', 'rmem', '2', 'gnd', 'gnd'),
      // INTERFACE_IC A->B 3.3V to 5V translation
      makeWire('i1', 'v33', '+', 'intf1', '1'),
      makeWire('i2', 'v5', '+', 'intf1', '8'),
      makeWire('i3', 'intf1', '4', 'gnd', 'gnd'),
      makeWire('i4', 'v33', '+', 'intf1', '2'), // A1=3.3V HIGH
      makeWire('i5', 'v33', '+', 'intf1', '3'), // DIR=HIGH (A->B)
      makeWire('i6', 'v33', '+', 'intf1', '5'), // OE=HIGH
      makeWire('i7', 'intf1', '7', 'rintf', '1'),
      makeWire('i8', 'rintf', '2', 'gnd', 'gnd'),
      // RF_IC enabled
      makeWire('r1', 'v33', '+', 'rf1', '8'),
      makeWire('r2', 'rf1', '4', 'gnd', 'gnd'),
      makeWire('r3', 'v33', '+', 'rf1', '2'), // EN=HIGH
      makeWire('r4', 'rf1', '3', 'gnd', 'gnd'), // SHDN=LOW
      makeWire('r5', 'rf1', '7', 'rrf', '1'),
      makeWire('r6', 'rrf', '2', 'gnd', 'gnd'),
    ];

    const resActive = solver.step([gnd, v5, v33, mem, rMem, intf, rIntf, rf, rRf], wires, 0.001, 1.0);

    expect(resActive.componentStates['mem1'].on).toBe(true);
    expect(resActive.componentStates['mem1'].icState?.mode).toBe('READ');
    expect(resActive.componentStates['mem1'].icState?.chipSelected).toBe(true);
    expect(resActive.componentStates['mem1'].icState?.addressDataReady).toBe(true);
    expect(resActive.componentStates['rmem'].voltage).toBeCloseTo(5.0, 1);

    expect(resActive.componentStates['intf1'].on).toBe(true);
    expect(resActive.componentStates['intf1'].icState?.mode).toBe('TRANSLATE_A_TO_B');
    expect(resActive.componentStates['rintf'].voltage).toBeCloseTo(5.0, 1);

    expect(resActive.componentStates['rf1'].on).toBe(true);
    expect(resActive.componentStates['rf1'].icState?.mode).toBe('ACTIVE_BIAS');
    expect(resActive.componentStates['rrf'].voltage).toBeCloseTo(1.65, 1);

    // Disable CS=5V on MEMORY_IC, OE=0V on INTERFACE_IC, SHDN=3.3V on RF_IC
    const disabledWires = wires.map((w) => {
      if (w.id === 'm4') return makeWire('m4', 'v5', '+', 'mem1', '2');   // CS=5V deselected
      if (w.id === 'i6') return makeWire('i6', 'intf1', '5', 'gnd', 'gnd'); // OE=0V disabled
      if (w.id === 'r4') return makeWire('r4', 'v33', '+', 'rf1', '3');   // SHDN=3.3V shutdown
      return w;
    });
    const resDisabled = new CircuitSolver().step([gnd, v5, v33, mem, rMem, intf, rIntf, rf, rRf], disabledWires, 0.001, 1.0);

    expect(resDisabled.componentStates['mem1'].on).toBe(false);
    expect(resDisabled.componentStates['mem1'].icState?.mode).toBe('STANDBY');
    expect(resDisabled.componentStates['rmem'].voltage).toBeCloseTo(0, 1);

    expect(resDisabled.componentStates['intf1'].on).toBe(false);
    expect(resDisabled.componentStates['intf1'].icState?.mode).toBe('DISABLED');
    expect(resDisabled.componentStates['rintf'].voltage).toBeCloseTo(0, 1);

    expect(resDisabled.componentStates['rf1'].on).toBe(false);
    expect(resDisabled.componentStates['rf1'].icState?.mode).toBe('SHUTDOWN');
    expect(resDisabled.componentStates['rrf'].voltage).toBeCloseTo(0, 1);
  });

  it('3. Evaluates MOTOR_SYNCHRONOUS (zero slip), induction slip motors, BRAKE_MOTOR release interlock, and DRIVE_ASSEMBLY inertia smoothing', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v400 = makeComp('v400', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 400 });
    const v230 = makeComp('v230', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 230 });
    const v24 = makeComp('v24', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });

    const syncMot = makeComp(
      'sync1',
      'MOTOR_SYNCHRONOUS',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }],
      { voltageV: 400, speedRpm: 1500, rotorTauS: 0.02 },
      { datasheetRatings: { rated_voltage: '400 V', rated_speed: '1500 RPM', frequency: '50 Hz', pole_count: 4 } }
    );

    const ind3Mot = makeComp(
      'ind3',
      'MOTOR_THREE_PHASE_INDUCTION_MO',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }],
      { voltageV: 230, speedRpm: 1500, rotorTauS: 0.02 },
      { datasheetRatings: { rated_voltage: '230 V', rated_speed: '1500 RPM', frequency: '50 Hz', pole_count: 4 } }
    );

    const ind1Mot = makeComp(
      'ind1',
      'MOTOR_SINGLE_PHASE_INDUCTION_M',
      [{ id: 'l' }, { id: 'n' }, { id: 'pe' }],
      { voltageV: 230, speedRpm: 1500, rotorTauS: 0.02 },
      { datasheetRatings: { rated_voltage: '230 V', rated_speed: '1500 RPM', frequency: '50 Hz', pole_count: 4 } }
    );

    const brakeMot = makeComp(
      'brk1',
      'BRAKE_MOTOR',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'brk_p' }, { id: 'brk_n' }, { id: 'pe' }],
      { voltageV: 400, speedRpm: 1500, brakeVoltageV: 24, rotorTauS: 0.02 }
    );

    const driveAsm = makeComp(
      'drv1',
      'DRIVE_ASSEMBLY',
      [{ id: 'u' }, { id: 'v' }, { id: 'w' }, { id: 'pe' }],
      { voltageV: 400, speedRpm: 1500, rotorTauS: 0.12 }
    );

    const comps = [gnd, v400, v230, v24, syncMot, ind3Mot, ind1Mot, brakeMot, driveAsm];
    const baseWires: CircuitWire[] = [
      makeWire('p0', 'v400', '-', 'gnd', 'gnd'),
      makeWire('p1', 'v230', '-', 'gnd', 'gnd'),
      makeWire('p2', 'v24', '-', 'gnd', 'gnd'),
      // Synchronous motor
      makeWire('s1', 'v400', '+', 'sync1', 'u'),
      makeWire('s2', 'sync1', 'v', 'gnd', 'gnd'),
      // 3-phase induction motor
      makeWire('i3a', 'v230', '+', 'ind3', 'u'),
      makeWire('i3b', 'ind3', 'v', 'gnd', 'gnd'),
      // 1-phase induction motor
      makeWire('i1a', 'v230', '+', 'ind1', 'l'),
      makeWire('i1b', 'ind1', 'n', 'gnd', 'gnd'),
      // Brake motor (stator energized, brake coil initially unpowered/locked)
      makeWire('b1', 'v400', '+', 'brk1', 'u'),
      makeWire('b2', 'brk1', 'v', 'gnd', 'gnd'),
      // Drive assembly
      makeWire('d1', 'v400', '+', 'drv1', 'u'),
      makeWire('d2', 'drv1', 'v', 'gnd', 'gnd'),
    ];

    // Step 1: check early inertia ramp on drive assembly and locked brake motor
    let res = solver.step(comps, baseWires, 0.02, 1.0);
    const earlyDriveRpm = res.componentStates['drv1'].rpm ?? 0;
    expect(res.componentStates['brk1'].brakeReleased).toBe(false);
    expect(res.componentStates['brk1'].on).toBe(false);
    expect(res.componentStates['brk1'].rpm).toBe(0);
    expect(res.componentStates['brk1'].current).toBeGreaterThan(0.5); // stator stall draw

    for (let i = 0; i < 20; i++) {
      res = solver.step(comps, baseWires, 0.05, 1.0);
    }

    expect(res.componentStates['sync1'].on).toBe(true);
    expect(res.componentStates['sync1'].rpm).toBeCloseTo(1500, -1); // zero slip
    expect(res.componentStates['ind3'].on).toBe(true);
    expect(res.componentStates['ind3'].rpm).toBeCloseTo(1455, -1); // ~3% slip
    expect(res.componentStates['ind1'].on).toBe(true);
    expect(res.componentStates['ind1'].rpm).toBeCloseTo(1455, -1);
    expect(res.componentStates['drv1'].on).toBe(true);
    expect(res.componentStates['drv1'].rpm).toBeGreaterThan(earlyDriveRpm * 2);
    expect(res.componentStates['drv1'].rpm).toBeCloseTo(1500, -1);
    // Brake motor still locked at 0 RPM until brk_p/brk_n is energized
    expect(res.componentStates['brk1'].rpm).toBe(0);

    // Energize brake release coil (24V) -> brake releases and rotor accelerates
    const releasedWires = [
      ...baseWires,
      makeWire('b3', 'v24', '+', 'brk1', 'brk_p'),
      makeWire('b4', 'brk1', 'brk_n', 'gnd', 'gnd'),
    ];
    let relRes = solver.step(comps, releasedWires, 0.05, 1.0);
    for (let i = 0; i < 10; i++) {
      relRes = solver.step(comps, releasedWires, 0.05, 1.0);
    }
    expect(relRes.componentStates['brk1'].brakeReleased).toBe(true);
    expect(relRes.componentStates['brk1'].on).toBe(true);
    expect(relRes.componentStates['brk1'].rpm).toBeGreaterThan(1300);
    expect(relRes.componentStates['brk1'].motorAngleDeg).toBeGreaterThan(0);
  });
});
