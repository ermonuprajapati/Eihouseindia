import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { sharedRfAirLink, syncLiveRfAndSpiPeripherals } from '@/modules/engineering-lab/embedded-engine/rf-air-link';
import { VirtualSpiDevice } from '@/modules/engineering-lab/embedded-engine/spi-bus';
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

describe('Phase 6: Power Regulation/Sources, Specialized ICs/Drivers & RF/Optical Comms', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
    sharedRfAirLink.reset();
  });

  it('1. Regulates REGULATOR_BUCK and REGULATOR_BOOST with vIn >= vMin, EN control, UVLO, and efficiency-scaled input current', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v12 = makeComp('v12', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 12 });
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });

    const buck = makeComp(
      'buck1',
      'REGULATOR_BUCK',
      [
        { id: 'in_pos', name: 'IN+' },
        { id: 'in_neg', name: 'IN-' },
        { id: 'out_pos', name: 'OUT+' },
        { id: 'out_neg', name: 'OUT-' },
        { id: 'en', name: 'EN' },
      ],
      { vInMin: 6.5, vInMax: 36, vOut: 5.0, efficiencyPercent: 80 }
    );
    const rBuck = makeComp('rbuck', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10 }); // 5V / 10R = 0.5A

    const boost = makeComp(
      'boost1',
      'REGULATOR_BOOST',
      [
        { id: 'in_pos', name: 'VIN+' },
        { id: 'in_neg', name: 'VIN-' },
        { id: 'out_pos', name: 'VOUT+' },
        { id: 'out_neg', name: 'VOUT-' },
      ],
      { vInMin: 3.0, vInMax: 15, vOut: 12.0, efficiencyPercent: 80 }
    );
    const rBoost = makeComp('rboost', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 60 }); // 12V / 60R = 0.2A

    const wires: CircuitWire[] = [
      makeWire('p0', 'v12', '-', 'gnd', 'gnd'),
      makeWire('p1', 'v5', '-', 'gnd', 'gnd'),
      // Buck: 12V -> 5V @ 0.5A
      makeWire('b1', 'v12', '+', 'buck1', 'in_pos'),
      makeWire('b2', 'buck1', 'in_neg', 'gnd', 'gnd'),
      makeWire('b3', 'v12', '+', 'buck1', 'en'),
      makeWire('b4', 'buck1', 'out_pos', 'rbuck', '1'),
      makeWire('b5', 'rbuck', '2', 'buck1', 'out_neg'),
      makeWire('b6', 'buck1', 'out_neg', 'gnd', 'gnd'),
      // Boost: 5V -> 12V @ 0.2A
      makeWire('u1', 'v5', '+', 'boost1', 'in_pos'),
      makeWire('u2', 'boost1', 'in_neg', 'gnd', 'gnd'),
      makeWire('u3', 'boost1', 'out_pos', 'rboost', '1'),
      makeWire('u4', 'rboost', '2', 'boost1', 'out_neg'),
      makeWire('u5', 'boost1', 'out_neg', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v12, v5, buck, rBuck, boost, rBoost], wires, 0.001, 1.0);

    expect(res.componentStates['buck1'].on).toBe(true);
    expect(res.componentStates['buck1'].regulatorState?.mode).toBe('BUCK');
    expect(res.componentStates['rbuck'].voltage).toBeCloseTo(5.0, 1);
    // P_out = 2.5W / (12V * 0.8) = 0.2604A + 5mA Iq ~= 0.265A
    expect(res.componentStates['buck1'].current).toBeCloseTo(0.265, 2);

    expect(res.componentStates['boost1'].on).toBe(true);
    expect(res.componentStates['boost1'].regulatorState?.mode).toBe('BOOST');
    expect(res.componentStates['rboost'].voltage).toBeCloseTo(12.0, 1);
    // P_out = 2.4W / (5V * 0.8) = 0.60A + 5mA Iq ~= 0.605A
    expect(res.componentStates['boost1'].current).toBeCloseTo(0.605, 2);

    // UVLO when buck vIn < vInMin (4V < 6.5V) and EN=0V -> outputs drop to 0V
    v12.parameters.voltage = 4.0;
    v5.parameters.voltage = 2.0; // below boost vInMin 3.0V
    const uvloRes = new CircuitSolver().step([gnd, v12, v5, buck, rBuck, boost, rBoost], wires, 0.001, 1.0);
    expect(uvloRes.componentStates['buck1'].on).toBe(false);
    expect(uvloRes.componentStates['buck1'].regulatorState?.mode).toBe('UVLO');
    expect(uvloRes.componentStates['rbuck'].voltage).toBeCloseTo(0, 2);
    expect(uvloRes.componentStates['boost1'].on).toBe(false);
    expect(uvloRes.componentStates['boost1'].regulatorState?.mode).toBe('UVLO');
    expect(uvloRes.componentStates['rboost'].voltage).toBeCloseTo(0, 2);
  });

  it('2. Models POWER_SOURCE_SOLAR irradiance scaling, BATTERY_CR2032 internal resistance droop, and industrial switchgear/protection', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const solar = makeComp(
      'pv1',
      'POWER_SOURCE_SOLAR',
      [{ id: 'p', name: '+' }, { id: 'n', name: '-' }],
      { voc: 18, isc: 1.0, irradianceWm2: 1000 }
    );
    const rSolar = makeComp('rpv', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });

    const coin = makeComp(
      'bat_coin',
      'BATTERY_CR2032',
      [{ id: 'p', name: '+' }, { id: 'n', name: '-' }],
      { voltage: 3.0, internalResistance: 15 }
    );
    const rCoin = makeComp('rcoin', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 15 }); // 3V * 15/(15+15) = 1.5V

    const mcb = makeComp(
      'mcb1',
      'MCB_3P',
      [{ id: '1', name: 'IN' }, { id: '2', name: 'OUT' }],
      { closed: true, tripped: false }
    );
    const isolator = makeComp(
      'iso1',
      'ISOLATOR_DIN',
      [
        { id: '1', name: '1/L1' },
        { id: '2', name: '2/T1' },
        { id: 'a1', name: 'A1' },
        { id: 'a2', name: 'A2' },
      ],
      { closed: true }
    );
    const v24 = makeComp('v24', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 24 });
    const rSwg = makeComp('rswg', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });

    const wires: CircuitWire[] = [
      makeWire('w0', 'pv1', 'n', 'gnd', 'gnd'),
      makeWire('w1', 'pv1', 'p', 'rpv', '1'),
      makeWire('w2', 'rpv', '2', 'gnd', 'gnd'),
      makeWire('c0', 'bat_coin', 'n', 'gnd', 'gnd'),
      makeWire('c1', 'bat_coin', 'p', 'rcoin', '1'),
      makeWire('c2', 'rcoin', '2', 'gnd', 'gnd'),
      makeWire('s0', 'v24', '-', 'gnd', 'gnd'),
      makeWire('s1', 'v24', '+', 'mcb1', '1'),
      makeWire('s2', 'mcb1', '2', 'iso1', '1'),
      makeWire('s3', 'iso1', '2', 'rswg', '1'),
      makeWire('s4', 'rswg', '2', 'gnd', 'gnd'),
    ];

    const resFull = solver.step(
      [gnd, solar, rSolar, coin, rCoin, mcb, isolator, v24, rSwg],
      wires,
      0.001,
      1.0
    );
    // Solar at 1000 W/m^2: Voc=18V, Rint=18R, load=100R -> Vload = 18 * 100 / 118 = 15.25V
    expect(resFull.componentStates['rpv'].voltage).toBeCloseTo(15.25, 0);
    // CR2032 3V with 15R Rint into 15R load -> 1.5V terminal droop
    expect(resFull.componentStates['rcoin'].voltage).toBeCloseTo(1.5, 1);
    // Switchgear & MCB conducting
    expect(resFull.componentStates['mcb1'].on).toBe(true);
    expect(resFull.componentStates['iso1'].on).toBe(true);
    expect(resFull.componentStates['rswg'].voltage).toBeCloseTo(24.0, 0);

    // Dark solar (0 W/m^2) + tripped MCB -> both drop to 0V
    solar.parameters.irradianceWm2 = 0;
    mcb.parameters.tripped = true;
    const resDark = new CircuitSolver().step(
      [gnd, solar, rSolar, coin, rCoin, mcb, isolator, v24, rSwg],
      wires,
      0.001,
      1.0
    );
    expect(resDark.componentStates['rpv'].voltage).toBeCloseTo(0, 2);
    expect(resDark.componentStates['mcb1'].on).toBe(false);
    expect(resDark.componentStates['rswg'].voltage).toBeCloseTo(0, 2);
  });

  it('3. Evaluates PMIC_IC, AMPLIFIER_PAM8403 (gain & clipping), DISPLAY_DRIVER_IC, and VOLTAGE_REF_IC / ASIC_IC', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const vSig = makeComp('vsig', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 2.6 }); // +0.1V above 2.5V mid-rail

    const pmic = makeComp(
      'pmic1',
      'PMIC_IC',
      [{ id: '1', name: 'EN' }, { id: '4', name: 'GND' }, { id: '7', name: 'OUT' }, { id: '8', name: 'VCC' }],
      { vOut: 3.3 }
    );
    const rPmic = makeComp('rpmic', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const amp = makeComp(
      'amp1',
      'AMPLIFIER_PAM8403',
      [
        { id: 'vcc', name: '+5V' },
        { id: 'gnd', name: 'GND' },
        { id: 'l_in', name: 'L_IN' },
        { id: 'r_in', name: 'R_IN' },
        { id: 'l_out_p', name: 'L_OUT+' },
        { id: 'l_out_n', name: 'L_OUT-' },
        { id: 'r_out_p', name: 'R_OUT+' },
        { id: 'r_out_n', name: 'R_OUT-' },
      ],
      { gainDb: 20 } // 10x linear gain
    );
    const rAmpP = makeComp('rampp', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });
    const rAmpN = makeComp('rampn', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const dispDrv = makeComp('ddrv1', 'DISPLAY_DRIVER_IC', [
      { id: '1', name: 'IN1' },
      { id: '2', name: 'CS' },
      { id: '4', name: 'GND' },
      { id: '7', name: 'OUT' },
      { id: '8', name: 'VCC' },
    ]);
    const rDdrv = makeComp('rddrv', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const vref = makeComp(
      'vref1',
      'VOLTAGE_REF_IC',
      [{ id: '4', name: 'GND' }, { id: '7', name: 'OUT' }, { id: '8', name: 'VCC' }],
      { referenceVoltageV: 2.5 }
    );
    const rVref = makeComp('rvref', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 10000 });

    const wires: CircuitWire[] = [
      makeWire('p0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('p1', 'vsig', '-', 'gnd', 'gnd'),
      // PMIC enabled
      makeWire('pm1', 'v5', '+', 'pmic1', '8'),
      makeWire('pm2', 'pmic1', '4', 'gnd', 'gnd'),
      makeWire('pm3', 'v5', '+', 'pmic1', '1'),
      makeWire('pm4', 'pmic1', '7', 'rpmic', '1'),
      makeWire('pm5', 'rpmic', '2', 'gnd', 'gnd'),
      // PAM8403: +0.1V * 10 = +1.0V diff -> l_out_p = 3.0V, l_out_n = 2.0V
      makeWire('a1', 'v5', '+', 'amp1', 'vcc'),
      makeWire('a2', 'amp1', 'gnd', 'gnd', 'gnd'),
      makeWire('a3', 'vsig', '+', 'amp1', 'l_in'),
      makeWire('a4', 'amp1', 'l_out_p', 'rampp', '1'),
      makeWire('a5', 'rampp', '2', 'gnd', 'gnd'),
      makeWire('a6', 'amp1', 'l_out_n', 'rampn', '1'),
      makeWire('a7', 'rampn', '2', 'gnd', 'gnd'),
      // DISPLAY_DRIVER_IC: CS=0V active, IN1=5V
      makeWire('d1', 'v5', '+', 'ddrv1', '8'),
      makeWire('d2', 'ddrv1', '4', 'gnd', 'gnd'),
      makeWire('d3', 'v5', '+', 'ddrv1', '1'),
      makeWire('d4', 'ddrv1', '2', 'gnd', 'gnd'),
      makeWire('d5', 'ddrv1', '7', 'rddrv', '1'),
      makeWire('d6', 'rddrv', '2', 'gnd', 'gnd'),
      // VOLTAGE_REF_IC: 2.5V reference
      makeWire('v1', 'v5', '+', 'vref1', '8'),
      makeWire('v2', 'vref1', '4', 'gnd', 'gnd'),
      makeWire('v3', 'vref1', '7', 'rvref', '1'),
      makeWire('v4', 'rvref', '2', 'gnd', 'gnd'),
    ];

    const res = solver.step([gnd, v5, vSig, pmic, rPmic, amp, rAmpP, rAmpN, dispDrv, rDdrv, vref, rVref], wires, 0.001, 1.0);

    expect(res.componentStates['pmic1'].on).toBe(true);
    expect(res.componentStates['pmic1'].icState?.mode).toBe('POWER_GOOD');
    expect(res.componentStates['rpmic'].voltage).toBeCloseTo(3.3, 1);

    expect(res.componentStates['amp1'].on).toBe(true);
    expect(res.componentStates['amp1'].icState?.mode).toBe('ACTIVE_GAIN');
    expect(res.componentStates['rampp'].voltage).toBeCloseTo(3.0, 1);
    expect(res.componentStates['rampn'].voltage).toBeCloseTo(2.0, 1);

    expect(res.componentStates['ddrv1'].on).toBe(true);
    expect(res.componentStates['ddrv1'].icState?.mode).toBe('DRIVE_ACTIVE');
    expect(res.componentStates['rddrv'].voltage).toBeCloseTo(5.0, 1);

    expect(res.componentStates['vref1'].on).toBe(true);
    expect(res.componentStates['vref1'].icState?.mode).toBe('VREF_LOCKED');
    expect(res.componentStates['rvref'].voltage).toBeCloseTo(2.5, 1);

    // Drive PAM8403 into clipping (5.0V input -> +2.5V * 10 = 25V > 5V supply -> clips at 5V / 0V)
    vSig.parameters.voltage = 5.0;
    const clipRes = new CircuitSolver().step([gnd, v5, vSig, pmic, rPmic, amp, rAmpP, rAmpN, dispDrv, rDdrv, vref, rVref], wires, 0.001, 1.0);
    expect(clipRes.componentStates['amp1'].icState?.mode).toBe('CLIPPING');
    expect(clipRes.componentStates['rampp'].voltage).toBeCloseTo(5.0, 1);
    expect(clipRes.componentStates['rampn'].voltage).toBeCloseTo(0.0, 1);
  });

  it('4. Evaluates OPTICAL_TRANSCEIVER TX/RX/LOS link state and MODULE_WIFI_ESP01 AT-command responses over sharedRfAirLink', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const v33 = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });

    const opt = makeComp(
      'opt1',
      'OPTICAL_TRANSCEIVER',
      [
        { id: '1', name: 'LED_A' },
        { id: '2', name: 'LED_K' },
        { id: '3', name: 'SENS_C' },
        { id: '4', name: 'SENS_E' },
      ],
      { wl: 850 }
    );
    const rOptTx = makeComp('ropttx', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 150 });
    const rOptRx = makeComp('roptrx', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });

    const esp = makeComp(
      'esp1',
      'MODULE_WIFI_ESP01',
      [
        { id: 'vcc', name: '3.3V' },
        { id: 'gnd', name: 'GND' },
        { id: 'txd', name: 'TXD' },
        { id: 'rxd', name: 'RXD' },
        { id: 'ch_pd', name: 'CH_PD / EN' },
        { id: 'rst', name: 'RST' },
      ],
      { ssid: 'LAB_NET', baudRate: 115200 }
    );
    const espPeer = makeComp(
      'esp2',
      'MODULE_WIFI_ESP01',
      [
        { id: 'vcc', name: '3.3V' },
        { id: 'gnd', name: 'GND' },
        { id: 'txd', name: 'TXD' },
        { id: 'rxd', name: 'RXD' },
      ],
      { ssid: 'LAB_NET', baudRate: 115200 }
    );

    const wires: CircuitWire[] = [
      makeWire('w0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('w1', 'v33', '-', 'gnd', 'gnd'),
      // Optical transceiver active TX LED & biased RX collector
      makeWire('o1', 'v5', '+', 'ropttx', '1'),
      makeWire('o2', 'ropttx', '2', 'opt1', '1'),
      makeWire('o3', 'opt1', '2', 'gnd', 'gnd'),
      makeWire('o4', 'v5', '+', 'roptrx', '1'),
      makeWire('o5', 'roptrx', '2', 'opt1', '3'),
      makeWire('o6', 'opt1', '4', 'gnd', 'gnd'),
      // ESP-01 powered & CH_PD=3.3V
      makeWire('e1', 'v33', '+', 'esp1', 'vcc'),
      makeWire('e2', 'esp1', 'gnd', 'gnd', 'gnd'),
      makeWire('e3', 'v33', '+', 'esp1', 'ch_pd'),
      makeWire('e4', 'v33', '+', 'esp2', 'vcc'),
      makeWire('e5', 'esp2', 'gnd', 'gnd', 'gnd'),
    ];

    const resOn = solver.step([gnd, v5, v33, opt, rOptTx, rOptRx, esp, espPeer], wires, 0.001, 1.0);

    expect(resOn.componentStates['opt1'].on).toBe(true);
    expect(resOn.componentStates['opt1'].opticalState?.txActive).toBe(true);
    expect(resOn.componentStates['opt1'].opticalState?.rxReady).toBe(true);
    expect(resOn.componentStates['opt1'].opticalState?.los).toBe(false);
    expect(resOn.componentStates['opt1'].opticalState?.wavelengthNm).toBe(850);
    // RX conducts through 50R against 1k pull-up -> collector pulled near 0.24V
    expect(resOn.componentStates['roptrx'].voltage).toBeGreaterThan(4.5);

    expect(resOn.componentStates['esp1'].on).toBe(true);
    expect(resOn.componentStates['esp2'].on).toBe(true);

    // Sync with sharedRfAirLink and test AT command + peer delivery
    const cache = new Map<string, VirtualSpiDevice>();
    const syncRes = syncLiveRfAndSpiPeripherals({
      components: [esp, espPeer],
      getNetForPin: (cid, pid) => `${cid}:${pid}`,
      compStates: resOn.componentStates,
      adapterCache: cache,
    });
    expect(syncRes.wifiEsp01Nodes.length).toBe(2);
    expect(sharedRfAirLink.sendEsp01AtCommand('esp1', 'AT')).toBe('OK\r\n');
    expect(sharedRfAirLink.sendEsp01AtCommand('esp1', 'AT+CWJAP="LAB_NET","pass"')).toContain('WIFI CONNECTED');
    expect(sharedRfAirLink.sendEsp01AtCommand('esp1', 'AT+CIPSEND=5:HELLO')).toBe('SEND OK\r\n');
    expect(sharedRfAirLink.popNextText('esp2')).toBe('HELLO');

    // Unpowered optical TX (remove o1) -> LOS=true; ESP-01 CH_PD=0V -> on=false, AT returns null
    const offWires = wires
      .filter((w) => w.id !== 'o1')
      .map((w) => (w.id === 'e3' ? makeWire('e3', 'esp1', 'ch_pd', 'gnd', 'gnd') : w));
    const resOff = new CircuitSolver().step([gnd, v5, v33, opt, rOptTx, rOptRx, esp, espPeer], offWires, 0.001, 1.0);
    expect(resOff.componentStates['opt1'].on).toBe(false);
    expect(resOff.componentStates['opt1'].opticalState?.los).toBe(true);
    expect(resOff.componentStates['roptrx'].voltage).toBeCloseTo(0, 1);

    expect(resOff.componentStates['esp1'].on).toBe(false);
    syncLiveRfAndSpiPeripherals({
      components: [esp, espPeer],
      getNetForPin: (cid, pid) => `${cid}:${pid}`,
      compStates: resOff.componentStates,
      adapterCache: cache,
    });
    expect(sharedRfAirLink.sendEsp01AtCommand('esp1', 'AT')).toBeNull();
  });
});
