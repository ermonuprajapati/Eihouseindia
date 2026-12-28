import { describe, it, expect, beforeEach } from 'vitest';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { VirtualMcuRuntime } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import { VirtualRfAirLink, syncLiveRfAndSpiPeripherals } from '@/modules/engineering-lab/embedded-engine/rf-air-link';
import { VirtualSpiDevice } from '@/modules/engineering-lab/embedded-engine/spi-bus';
import {
  isBuzzerAudioUnlocked,
  stopAllBuzzerAudio,
  syncBuzzerAudio,
  unlockBuzzerAudio,
} from '@/modules/engineering-lab/audio/buzzer-audio';
import { CircuitComponent, CircuitWire, FirmwareState } from '@/modules/engineering-lab/types';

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

function makeFirmware(code: string, boardId = 'arduino-uno'): FirmwareState {
  return {
    code,
    language: 'arduino',
    targetMcu: boardId,
    boardId,
    serialLog: [],
    isRunning: true,
    baudRate: 9600,
    gpioStates: {},
  };
}

describe('Phase 3: Pin-Level 7-Segment, Keypad 4x4, Buzzer Audio, Core Sensors & Virtual RF Link', () => {
  let solver: CircuitSolver;

  beforeEach(() => {
    solver = new CircuitSolver();
  });

  it('1. Illuminates DISPLAY_7SEG (CC) and 10-pin LED_DISPLAY (CA) segments strictly from forward-biased MNA pin voltages', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });

    // Common-Cathode DISPLAY_7SEG: A & B wired to +5V through resistors, C & D tied to GND
    const segCc = makeComp(
      'seg_cc',
      'DISPLAY_7SEG',
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
        { id: 'd', name: 'D' },
        { id: 'e', name: 'E' },
        { id: 'cc', name: 'COM' },
      ],
      { commonType: 'cathode' }
    );
    const rA = makeComp('ra', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 220 });
    const rB = makeComp('rb', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 220 });

    const ccRes = solver.step(
      [gnd, v5, segCc, rA, rB],
      [
        makeWire('w0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('w1', 'seg_cc', 'cc', 'gnd', 'gnd'),
        makeWire('w2', 'v5', '+', 'ra', '1'),
        makeWire('w3', 'ra', '2', 'seg_cc', 'a'),
        makeWire('w4', 'v5', '+', 'rb', '1'),
        makeWire('w5', 'rb', '2', 'seg_cc', 'b'),
        makeWire('w6', 'seg_cc', 'c', 'gnd', 'gnd'),
        makeWire('w7', 'seg_cc', 'd', 'gnd', 'gnd'),
      ],
      0.001,
      1.0
    );
    expect(ccRes.componentStates['seg_cc'].on).toBe(true);
    expect(ccRes.componentStates['seg_cc'].segments?.a).toBeGreaterThan(0.1);
    expect(ccRes.componentStates['seg_cc'].segments?.b).toBeGreaterThan(0.1);
    expect(ccRes.componentStates['seg_cc'].segments?.c).toBe(0);
    expect(ccRes.componentStates['seg_cc'].segments?.d).toBe(0);
    expect(ccRes.componentStates['seg_cc'].segments?.dp).toBe(0);

    // Common-Anode 10-pin LED_DISPLAY: COM=5V, only pin 7(A) pulled LOW via 220R to GND, pin 6(B) tied to 5V
    const segCa = makeComp(
      'seg_ca',
      'LED_DISPLAY',
      [
        { id: '1', name: 'E' },
        { id: '2', name: 'D' },
        { id: '3', name: 'COM' },
        { id: '4', name: 'C' },
        { id: '5', name: 'DP' },
        { id: '6', name: 'B' },
        { id: '7', name: 'A' },
        { id: '8', name: 'COM' },
        { id: '9', name: 'F' },
        { id: '10', name: 'G' },
      ],
      { polarity: 'CA' }
    );
    const rCaA = makeComp('rcaa', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 220 });
    const caRes = new CircuitSolver().step(
      [gnd, v5, segCa, rCaA],
      [
        makeWire('c0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('c1', 'v5', '+', 'seg_ca', '3'),
        makeWire('c2', 'seg_ca', '7', 'rcaa', '1'),
        makeWire('c3', 'rcaa', '2', 'gnd', 'gnd'),
        makeWire('c4', 'v5', '+', 'seg_ca', '6'),
      ],
      0.001,
      1.0
    );
    expect(caRes.componentStates['seg_ca'].on).toBe(true);
    expect(caRes.componentStates['seg_ca'].segments?.a).toBeGreaterThan(0.1);
    expect(caRes.componentStates['seg_ca'].segments?.b).toBe(0);
    expect(caRes.componentStates['seg_ca'].segments?.g).toBe(0);
  });

  it('2. Conducts KEYPAD_4X4 pressed cross-points and switches multi-throw SWITCH_DPDT COM->NO / COM->NC paths', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });
    const keypad = makeComp(
      'kp1',
      'KEYPAD_4X4',
      [
        { id: 'r1', name: 'R1' },
        { id: 'r2', name: 'R2' },
        { id: 'r3', name: 'R3' },
        { id: 'r4', name: 'R4' },
        { id: 'c1', name: 'C1' },
        { id: 'c2', name: 'C2' },
        { id: 'c3', name: 'C3' },
        { id: 'c4', name: 'C4' },
      ],
      { activeKey: '5' } // Key '5' bridges R2 <-> C2
    );
    const rCol2 = makeComp('rc2', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });
    const rCol1 = makeComp('rc1', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 1000 });

    const kpWires = [
      makeWire('k0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('k1', 'v5', '+', 'kp1', 'r2'),
      makeWire('k2', 'kp1', 'c2', 'rc2', '1'),
      makeWire('k3', 'rc2', '2', 'gnd', 'gnd'),
      makeWire('k4', 'kp1', 'c1', 'rc1', '1'),
      makeWire('k5', 'rc1', '2', 'gnd', 'gnd'),
    ];

    const pressed = solver.step([gnd, v5, keypad, rCol2, rCol1], kpWires, 0.001, 1.0);
    expect(pressed.componentStates['kp1'].on).toBe(true);
    expect(pressed.componentStates['rc2'].voltage).toBeCloseTo(5.0, 1);
    expect(pressed.componentStates['rc1'].voltage).toBeCloseTo(0, 2);

    keypad.parameters.activeKey = '';
    const released = new CircuitSolver().step([gnd, v5, keypad, rCol2, rCol1], kpWires, 0.001, 1.0);
    expect(released.componentStates['kp1'].on).toBe(false);
    expect(released.componentStates['rc2'].voltage).toBeCloseTo(0, 2);

    // Multi-throw SWITCH_DPDT position 1 (COM1->NO1) vs position 2 (COM1->NC1)
    const sw = makeComp(
      'sw1',
      'SWITCH_DPDT',
      [
        { id: 'com1' },
        { id: 'no1' },
        { id: 'nc1' },
        { id: 'com2' },
        { id: 'no2' },
        { id: 'nc2' },
      ],
      { position: 1 }
    );
    const rOutA = makeComp('roa', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const rOutB = makeComp('rob', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100 });
    const swWires = [
      makeWire('s0', 'v5', '-', 'gnd', 'gnd'),
      makeWire('s1', 'v5', '+', 'sw1', 'com1'),
      makeWire('s2', 'sw1', 'no1', 'roa', '1'),
      makeWire('s3', 'roa', '2', 'gnd', 'gnd'),
      makeWire('s4', 'sw1', 'nc1', 'rob', '1'),
      makeWire('s5', 'rob', '2', 'gnd', 'gnd'),
    ];
    const swA = new CircuitSolver().step([gnd, v5, sw, rOutA, rOutB], swWires, 0.001, 1.0);
    expect(swA.componentStates['roa'].voltage).toBeCloseTo(5.0, 1);
    expect(swA.componentStates['rob'].voltage).toBeCloseTo(0, 2);

    sw.parameters.position = 2;
    const swB = new CircuitSolver().step([gnd, v5, sw, rOutA, rOutB], swWires, 0.001, 1.0);
    expect(swB.componentStates['roa'].voltage).toBeCloseTo(0, 2);
    expect(swB.componentStates['rob'].voltage).toBeCloseTo(5.0, 1);
  });

  it('3. Evaluates SENSOR_DS18B20 DQ pull-up check, SENSOR_DHT11 power/data connectivity, and SENSOR_LOAD_CELL weight signal', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const v5 = makeComp('v5', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 5 });

    // DS18B20 with 4.7k pull-up resistor to 5V on DQ
    const ds = makeComp('ds1', 'SENSOR_DS18B20', [{ id: 'gnd' }, { id: 'dq' }, { id: 'vdd' }], { temperatureC: 32.5 });
    const rPull = makeComp('rpull', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 4700 });

    const dsWithPullup = solver.step(
      [gnd, v5, ds, rPull],
      [
        makeWire('d0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('d1', 'v5', '+', 'ds1', 'vdd'),
        makeWire('d2', 'ds1', 'gnd', 'gnd', 'gnd'),
        makeWire('d3', 'v5', '+', 'rpull', '1'),
        makeWire('d4', 'rpull', '2', 'ds1', 'dq'),
      ],
      0.001,
      1.0
    );
    expect(dsWithPullup.componentStates['ds1'].on).toBe(true);
    expect(dsWithPullup.componentStates['ds1'].digitalOut).toBe(1);

    // DS18B20 without pull-up (DQ shorted to GND) -> on: false
    const dsNoPullup = new CircuitSolver().step(
      [gnd, v5, ds],
      [
        makeWire('dn0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('dn1', 'v5', '+', 'ds1', 'vdd'),
        makeWire('dn2', 'ds1', 'gnd', 'gnd', 'gnd'),
        makeWire('dn3', 'ds1', 'dq', 'gnd', 'gnd'),
      ],
      0.001,
      1.0
    );
    expect(dsNoPullup.componentStates['ds1'].on).toBe(false);
    expect(dsNoPullup.componentStates['ds1'].digitalOut).toBe(0);

    // DHT11 power + data probe
    const dht = makeComp('dht1', 'SENSOR_DHT11', [{ id: 'vcc' }, { id: 'data' }, { id: 'gnd' }], {
      temperatureC: 27,
      humidityPercent: 60,
    });
    const rDht = makeComp('rdht', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });
    const dhtRes = new CircuitSolver().step(
      [gnd, v5, dht, rDht],
      [
        makeWire('h0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('h1', 'v5', '+', 'dht1', 'vcc'),
        makeWire('h2', 'dht1', 'gnd', 'gnd', 'gnd'),
        makeWire('h3', 'dht1', 'data', 'rdht', '1'),
        makeWire('h4', 'rdht', '2', 'gnd', 'gnd'),
      ],
      0.001,
      1.0
    );
    expect(dhtRes.componentStates['dht1'].on).toBe(true);
    expect(dhtRes.componentStates['dht1'].digitalOut).toBe(1);

    // Load Cell HX711 weightKg sensitivity on DT output
    const lcZero = makeComp('lc1', 'SENSOR_LOAD_CELL', [{ id: 'vcc' }, { id: 'gnd' }, { id: 'dt' }, { id: 'sck' }], {
      weightKg: 0,
      ratedCapacityKg: 5,
    });
    const lcLoaded = makeComp('lc2', 'SENSOR_LOAD_CELL', [{ id: 'vcc' }, { id: 'gnd' }, { id: 'dt' }, { id: 'sck' }], {
      weightKg: 4,
      ratedCapacityKg: 5,
    });
    const rDt0 = makeComp('rdt0', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });
    const rDt1 = makeComp('rdt1', 'RESISTOR', [{ id: '1' }, { id: '2' }], { resistance: 100_000 });
    const lcRes = new CircuitSolver().step(
      [gnd, v5, lcZero, lcLoaded, rDt0, rDt1],
      [
        makeWire('l0', 'v5', '-', 'gnd', 'gnd'),
        makeWire('l1', 'v5', '+', 'lc1', 'vcc'),
        makeWire('l2', 'lc1', 'gnd', 'gnd', 'gnd'),
        makeWire('l3', 'lc1', 'dt', 'rdt0', '1'),
        makeWire('l4', 'rdt0', '2', 'gnd', 'gnd'),
        makeWire('l5', 'v5', '+', 'lc2', 'vcc'),
        makeWire('l6', 'lc2', 'gnd', 'gnd', 'gnd'),
        makeWire('l7', 'lc2', 'dt', 'rdt1', '1'),
        makeWire('l8', 'rdt1', '2', 'gnd', 'gnd'),
      ],
      0.001,
      1.0
    );
    expect(lcRes.componentStates['lc1'].on).toBe(true);
    expect(lcRes.componentStates['lc2'].on).toBe(true);
    expect(lcRes.componentStates['lc2'].digitalOut).toBe(1);
    expect(lcRes.componentStates['rdt1'].voltage).toBeGreaterThan(lcRes.componentStates['rdt0'].voltage + 1.0);
  });

  it('4. Safely guards Web Audio buzzer synthesis in Node and exchanges packets over Virtual RF/UART Air-Link', () => {
    // Web Audio safe no-op in Node/Vitest (no window/AudioContext)
    expect(unlockBuzzerAudio()).toBe(false);
    expect(isBuzzerAudioUnlocked()).toBe(false);
    expect(() =>
      syncBuzzerAudio([{ id: 'bz1', type: 'ACTUATOR_BUZZER_ACTIVE', on: true, vDiff: 5, toneHz: 2400 }])
    ).not.toThrow();
    expect(() => stopAllBuzzerAudio()).not.toThrow();

    const rfLink = new VirtualRfAirLink();

    // 1. Paired HC-05 Bluetooth UART link on same channel
    rfLink.registerNode({ nodeId: 'hc05_tx', protocol: 'HC05_UART', channelKey: 'PAIR-1' });
    rfLink.registerNode({ nodeId: 'hc05_rx', protocol: 'HC05_UART', channelKey: 'PAIR-1' });
    rfLink.registerNode({ nodeId: 'hc05_other', protocol: 'HC05_UART', channelKey: 'PAIR-2' });

    const deliveredBt = rfLink.transmitPacket('hc05_tx', 'HC05_UART', 'PAIR-1', 'AT+TEMP=24.5');
    expect(deliveredBt).toEqual(['hc05_rx']);
    expect(rfLink.popNextText('hc05_rx')).toBe('AT+TEMP=24.5');
    expect(rfLink.availableCount('hc05_other')).toBe(0);

    // 2. Paired MODULE_NRF24L01 over SPI on channel 76 (and isolated channel 80)
    const txMcu = new VirtualMcuRuntime();
    const rxMcu = new VirtualMcuRuntime();
    const otherMcu = new VirtualMcuRuntime();

    const nrfTxDev = rfLink.createNrf24SpiDevice('nrf_tx', 10, 76);
    const nrfRxDev = rfLink.createNrf24SpiDevice('nrf_rx', 10, 76);
    const nrfOtherDev = rfLink.createNrf24SpiDevice('nrf_other', 10, 80);

    txMcu.executeCycle(
      makeFirmware(`#include <SPI.h>
void setup() {
  pinMode(10, OUTPUT);
  SPI.begin();
}
void loop() {
  digitalWrite(10, LOW);
  SPI.transfer(0xA0);
  SPI.transfer(3);
  SPI.transfer(0x48);
  SPI.transfer(0x49);
  SPI.transfer(0x21);
  digitalWrite(10, HIGH);
}`),
      { isPowered: true, spiDevices: [nrfTxDev] }
    );

    const rxRes = rxMcu.executeCycle(
      makeFirmware(`#include <SPI.h>
void setup() {
  pinMode(10, OUTPUT);
  Serial.begin(115200);
  SPI.begin();
}
void loop() {
  digitalWrite(10, LOW);
  int st = SPI.transfer(0x61);
  int len = SPI.transfer(0x00);
  int b0 = SPI.transfer(0x00);
  int b1 = SPI.transfer(0x00);
  int b2 = SPI.transfer(0x00);
  digitalWrite(10, HIGH);
  Serial.print("NRF=");
  Serial.print(st);
  Serial.print(":");
  Serial.print(len);
  Serial.print(":");
  Serial.print(b0);
  Serial.print(",");
  Serial.print(b1);
  Serial.print(",");
  Serial.println(b2);
}`),
      { isPowered: true, spiDevices: [nrfRxDev] }
    );
    expect(rxRes.executionError).toBeUndefined();
    expect(rxRes.serialLines.some((l) => l.includes('NRF=64:3:72,73,33'))).toBe(true);

    const otherRes = otherMcu.executeCycle(
      makeFirmware(`#include <SPI.h>
void setup() { pinMode(10, OUTPUT); Serial.begin(115200); SPI.begin(); }
void loop() {
  digitalWrite(10, LOW);
  int st = SPI.transfer(0x61);
  int len = SPI.transfer(0x00);
  digitalWrite(10, HIGH);
  Serial.print("CH80=");
  Serial.print(st);
  Serial.print(":");
  Serial.println(len);
}`),
      { isPowered: true, spiDevices: [nrfOtherDev] }
    );
    expect(otherRes.serialLines.some((l) => l.includes('CH80=14:0'))).toBe(true);

    // 3. Paired MODULE_LORA_SX1278 over SPI on 433.0 MHz
    const loraTxMcu = new VirtualMcuRuntime();
    const loraRxMcu = new VirtualMcuRuntime();
    const loraTxDev = rfLink.createLoraSpiDevice('lora_tx', 10, 433.0);
    const loraRxDev = rfLink.createLoraSpiDevice('lora_rx', 10, 433.0);

    loraTxMcu.executeCycle(
      makeFirmware(`#include <SPI.h>
void setup() { pinMode(10, OUTPUT); SPI.begin(); }
void loop() {
  digitalWrite(10, LOW);
  SPI.transfer(0x80);
  SPI.transfer(2);
  SPI.transfer(0xAA);
  SPI.transfer(0x55);
  digitalWrite(10, HIGH);
}`),
      { isPowered: true, spiDevices: [loraTxDev] }
    );

    const loraRxRes = loraRxMcu.executeCycle(
      makeFirmware(`#include <SPI.h>
void setup() { pinMode(10, OUTPUT); Serial.begin(115200); SPI.begin(); }
void loop() {
  digitalWrite(10, LOW);
  int st = SPI.transfer(0x00);
  int len = SPI.transfer(0x00);
  int b0 = SPI.transfer(0x00);
  int b1 = SPI.transfer(0x00);
  digitalWrite(10, HIGH);
  Serial.print("LORA=");
  Serial.print(st);
  Serial.print(":");
  Serial.print(len);
  Serial.print(":");
  Serial.print(b0);
  Serial.print(",");
  Serial.println(b1);
}`),
      { isPowered: true, spiDevices: [loraRxDev] }
    );
    expect(loraRxRes.executionError).toBeUndefined();
    expect(loraRxRes.serialLines.some((l) => l.includes('LORA=64:2:170,85'))).toBe(true);
  });

  it('5. Resolves wired MODULE_NRF24L01 CSN pin and HC05 UART from CircuitSolver netlist via syncLiveRfAndSpiPeripherals', () => {
    const gnd = makeComp('gnd', 'GND', [{ id: 'gnd' }]);
    const vcc = makeComp('v33', 'DC_VOLTAGE', [{ id: '+' }, { id: '-' }], { voltage: 3.3 });
    const uno = makeComp('uno1', 'ARDUINO_UNO', [
      { id: 'D9', name: 'D9' },
      { id: 'D0', name: 'RX0' },
      { id: 'D1', name: 'TX0' },
      { id: 'GND', name: 'GND' },
    ]);
    const nrf = makeComp(
      'nrf_net',
      'MODULE_NRF24L01',
      [
        { id: 'vcc', name: '3.3V' },
        { id: 'gnd', name: 'GND' },
        { id: 'csn', name: 'CSN' },
      ],
      { channel: 42 }
    );
    const bt = makeComp(
      'bt_net',
      'MODULE_BLUETOOTH_HC05',
      [
        { id: 'vcc', name: 'VCC' },
        { id: 'gnd', name: 'GND' },
        { id: 'txd', name: 'TXD' },
        { id: 'rxd', name: 'RXD' },
      ],
      { pairKey: 'NET-SPP' }
    );
    const wires = [
      makeWire('e0', 'v33', '-', 'gnd', 'gnd'),
      makeWire('e1', 'v33', '+', 'nrf_net', 'vcc'),
      makeWire('e2', 'nrf_net', 'gnd', 'gnd', 'gnd'),
      makeWire('e3', 'uno1', 'D9', 'nrf_net', 'csn'),
      makeWire('e4', 'v33', '+', 'bt_net', 'vcc'),
      makeWire('e5', 'bt_net', 'gnd', 'gnd', 'gnd'),
      makeWire('e6', 'uno1', 'D0', 'bt_net', 'txd'),
      makeWire('e7', 'uno1', 'D1', 'bt_net', 'rxd'),
    ];
    const stepRes = solver.step([gnd, vcc, uno, nrf, bt], wires, 0.001, 1.0);

    const rfLink = new VirtualRfAirLink();
    const cache = new Map<string, VirtualSpiDevice>();
    const sync = syncLiveRfAndSpiPeripherals({
      components: [gnd, vcc, uno, nrf, bt],
      getNetForPin: (cid, pid) => solver.getNetForPin(cid, pid),
      mcuCompId: uno.id,
      mcuPinIds: uno.pins.map((p) => p.id),
      compStates: stepRes.componentStates,
      adapterCache: cache,
      rfLink,
    });

    expect(sync.spiDevices).toHaveLength(1);
    expect(sync.spiDevices[0].csPin).toBe('D9');
    expect(sync.hc05Nodes).toEqual([{ compId: 'bt_net', channelKey: 'NET-SPP', isConnected: true }]);

    // Peer transmits on 'NET-SPP' and bt_net receives it live
    rfLink.registerNode({ nodeId: 'bt_peer', protocol: 'HC05_UART', channelKey: 'NET-SPP' });
    rfLink.transmitPacket('bt_peer', 'HC05_UART', 'NET-SPP', 'HELLO_UNO');
    expect(rfLink.popNextText('bt_net')).toBe('HELLO_UNO');
  });
});
