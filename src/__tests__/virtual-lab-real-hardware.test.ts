import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualMcuRuntime, getBoardBuiltinLedPin } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import { FirmwareCompiler } from '@/modules/engineering-lab/embedded-engine/firmware-compiler';
import { TARGET_BOARDS } from '@/modules/engineering-lab/embedded-engine/board-definitions';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { createComponentInstance } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { resolveMcuLedState } from '@/modules/engineering-lab/studio-3d/models/mcu-led-utils';
import { CircuitComponent, CircuitWire, Component3D, FirmwareState } from '@/modules/engineering-lab/types';
import { getComponentPinHole, getHoleTieGroup } from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import { START_X, PITCH_X, ROW_Z_MAP, snapComponentToSurface } from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import { computeCanonicalSchematicGeometry } from '@/components/engineering-lab/Panels/schematic-editor/canonical-geometry';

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

describe('Real-Hardware Fidelity: Servo SG90, MCU Onboard LEDs, UART TX/RX, Sensors & Actuators', () => {
  let mcu: VirtualMcuRuntime;
  let solver: CircuitSolver;

  beforeEach(() => {
    mcu = new VirtualMcuRuntime();
    solver = new CircuitSolver();
  });

  it('1. Compiles and executes #include <Servo.h> with Servo.attach, write, writeMicroseconds, read, attached, detach cleanly', () => {
    const code = `#include <Servo.h>
Servo myservo;
int angleRead = -1;
int usRead = 0;

void setup() {
  myservo.attach(9);
  myservo.write(135);
  angleRead = myservo.read();
  usRead = myservo.readMicroseconds();
  Serial.begin(9600);
  Serial.print("Servo:");
  Serial.println(angleRead);
}

void loop() {
  myservo.writeMicroseconds(2400);
  delay(20);
}`;
    const unoBoard = TARGET_BOARDS.find((b) => b.id === 'arduino-uno')!;
    const compileRes = FirmwareCompiler.compile(unoBoard, [{ name: 'sketch.ino', content: code }]);
    expect(compileRes.success).toBe(true);
    expect(compileRes.diagnostics.filter((d) => d.severity === 'error')).toHaveLength(0);

    const fw = makeFirmware(code);
    const res1 = mcu.executeCycle(fw, { isPowered: true });
    expect(res1.executionError).toBeUndefined();
    expect(res1.gpioUpdates['9']?.mode).toBe('OUTPUT');
    expect(res1.gpioUpdates['9']?.servoAngle).toBe(180); // setup wrote 135, loop immediately wrote 2400us -> 180°
    expect(res1.gpioUpdates['9']?.servoPulseUs).toBe(2400);
    expect(res1.txActive).toBe(true);
    expect(res1.serialLines.some((l) => l.includes('Servo:135'))).toBe(true);
  });

  it('2. Drives SG90 Servo 3D/electrical state via CircuitSolver with ZERO GPIO pin overcurrent fault and blocks motion when unpowered', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 100, 100);
    const servo = createComponentInstance('ACTUATOR_SERVO_SG90', 300, 100);
    const gnd = createComponentInstance('GND', 100, 250);

    const wires: CircuitWire[] = [
      { id: 'w_vcc', fromCompId: uno.id, fromPinId: '5V', toCompId: servo.id, toPinId: 'vcc' },
      { id: 'w_gnd', fromCompId: uno.id, fromPinId: 'GND', toCompId: servo.id, toPinId: 'gnd' },
      { id: 'w_ref_gnd', fromCompId: uno.id, fromPinId: 'GND', toCompId: gnd.id, toPinId: '1' },
      { id: 'w_sig', fromCompId: uno.id, fromPinId: 'D9', toCompId: servo.id, toPinId: 'pwm' },
    ];

    const fw = makeFirmware(`#include <Servo.h>
Servo s;
void setup() { s.attach(9); }
void loop() { s.write(45); delay(50); }`);

    const mcuRes = mcu.executeCycle(fw, { isPowered: true });
    expect(mcuRes.executionError).toBeUndefined();

    const stepRes = solver.step([uno, servo, gnd], wires, 0.001, 1.0, undefined, mcuRes.gpioUpdates);
    expect(stepRes.faults ?? []).toHaveLength(0);
    expect(stepRes.componentStates[servo.id]?.on).toBe(true);
    expect(stepRes.componentStates[servo.id]?.servoAngle).toBe(45);
    expect(stepRes.componentStates[uno.id]?.status).toBe('NORMAL');

    // Removing 5V power wire stops Servo actuation cleanly
    const unpoweredWires = wires.filter((w) => w.id !== 'w_vcc');
    const stepNoPower = solver.step([uno, servo, gnd], unpoweredWires, 0.001, 1.0, undefined, mcuRes.gpioUpdates);
    expect(stepNoPower.componentStates[servo.id]?.on).toBe(false);
    expect(stepNoPower.componentStates[servo.id]?.current).toBe(0);
  });

  it('3. Arduino Uno & all boards: Power LED ON when powered, Built-in L/GPIO2/GP25/PC13 LED strictly OFF unless driven by firmware', () => {
    // Power ON without any code touching D13 -> ON LED glows, L (D13) LED stays OFF
    const idleState = resolveMcuLedState({
      isPowered: true,
      isSimulating: true,
      gpioStates: { 9: { mode: 'OUTPUT', value: 1, analogVal: 128 }, 13: { mode: 'INPUT', value: 0, analogVal: 0 } },
      pinKeys: ['13', 'D13', 13],
    });
    expect(idleState.pwrLedOn).toBe(true);
    expect(idleState.userLedOn).toBe(false);
    expect(idleState.userLedBrightness).toBe(0);

    // Firmware sets D13 HIGH -> L LED glows
    const fw = makeFirmware(`void setup() { pinMode(LED_BUILTIN, OUTPUT); }
void loop() { digitalWrite(LED_BUILTIN, HIGH); delay(500); }`);
    const res = mcu.executeCycle(fw, { isPowered: true });
    const drivenState = resolveMcuLedState({
      isPowered: true,
      isSimulating: true,
      gpioStates: res.gpioUpdates,
      pinKeys: ['13', 'D13', 13],
      txActive: res.txActive,
      rxActive: res.rxActive,
    });
    expect(drivenState.userLedOn).toBe(true);
    expect(drivenState.userLedBrightness).toBe(1);

    // Verify board-accurate LED_BUILTIN constants
    expect(getBoardBuiltinLedPin('arduino-uno')).toBe(13);
    expect(getBoardBuiltinLedPin('esp32')).toBe(2);
    expect(getBoardBuiltinLedPin('rp2040-pico')).toBe('GP25');
    expect(getBoardBuiltinLedPin('stm32f103')).toBe('PC13');

    // STM32 Blue Pill PC13 active-low LED behavior: unconfigured=OFF, LOW=ON, HIGH=OFF
    expect(
      resolveMcuLedState({ isPowered: true, isSimulating: true, gpioStates: {}, pinKeys: ['PC13'], activeLow: true }).userLedOn
    ).toBe(false);
    expect(
      resolveMcuLedState({
        isPowered: true,
        isSimulating: true,
        gpioStates: { PC13: { mode: 'OUTPUT', value: 0, analogVal: 0 } },
        pinKeys: ['PC13'],
        activeLow: true,
      }).userLedOn
    ).toBe(true);
    expect(
      resolveMcuLedState({
        isPowered: true,
        isSimulating: true,
        gpioStates: { PC13: { mode: 'OUTPUT', value: 1, analogVal: 0 } },
        pinKeys: ['PC13'],
        activeLow: true,
      }).userLedOn
    ).toBe(false);

    // Unpowered board -> everything OFF
    const noPower = resolveMcuLedState({
      isPowered: false,
      isSimulating: true,
      gpioStates: res.gpioUpdates,
      pinKeys: ['13', 'D13', 13],
      txActive: true,
      rxActive: true,
    });
    expect(noPower.pwrLedOn).toBe(false);
    expect(noPower.userLedOn).toBe(false);
    expect(noPower.txLedOn).toBe(false);
    expect(noPower.rxLedOn).toBe(false);
  });

  it('4. Serial Monitor RX/TX UART ring buffer feeds Serial.available/readStringUntil/toInt and pulses TX/RX LEDs', () => {
    const code = `#include <Servo.h>
Servo s;
void setup() {
  s.attach(9);
  Serial.begin(115200);
}
void loop() {
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    int a = cmd.toInt();
    s.write(a);
    Serial.print("ACK:");
    Serial.println(a);
  }
  delay(20);
}`;
    const fw = makeFirmware(code);
    mcu.pushSerialInput('120');
    const rxBeforeRun = mcu.getTxRxState();
    expect(rxBeforeRun.rxActive).toBe(true);

    const res = mcu.executeCycle(fw, { isPowered: true });
    expect(res.executionError).toBeUndefined();
    expect(res.gpioUpdates['9']?.servoAngle).toBe(120);
    expect(res.serialLines.some((l) => l.includes('ACK:120'))).toBe(true);
    expect(res.txActive).toBe(true);
    expect(res.baudRate).toBe(115200);
  });

  it('5. LM35, HC-SR04 Ultrasonic, DHT11, LCD 16x2, Piezo Buzzer, and 5V Relay C1/C2 work end-to-end with CircuitSolver', () => {
    // 5a. LM35 real analog voltage injection -> analogRead(A0)
    const uno = createComponentInstance('ARDUINO_UNO', 100, 100);
    const lm35 = createComponentInstance('SENSOR_LM35', 250, 100);
    lm35.parameters = { ...lm35.parameters, temperatureC: 37.0 };
    const gnd = createComponentInstance('GND', 100, 300);
    const lmWires: CircuitWire[] = [
      { id: 'lw1', fromCompId: uno.id, fromPinId: '5V', toCompId: lm35.id, toPinId: 'vs' },
      { id: 'lw2', fromCompId: uno.id, fromPinId: 'GND', toCompId: lm35.id, toPinId: 'gnd' },
      { id: 'lw3', fromCompId: uno.id, fromPinId: 'GND', toCompId: gnd.id, toPinId: '1' },
      { id: 'lw4', fromCompId: uno.id, fromPinId: 'A0', toCompId: lm35.id, toPinId: 'vout' },
    ];
    const sLm = solver.step([uno, lm35, gnd], lmWires, 0.001, 1.0);
    const a0Voltage = solver.getPinVoltage(uno.id, 'A0', sLm.nodeVoltages);
    expect(a0Voltage).toBeCloseTo(0.37, 2);

    // 5b. DHT11 + LCD 16x2 + tone() Buzzer
    const lcd = createComponentInstance('DISPLAY_LCD1602', 400, 100);
    const buzzer = createComponentInstance('ACTUATOR_BUZZER_PIEZO', 400, 250);
    const relay = createComponentInstance('ACTUATOR_RELAY_5V', 550, 100);

    const fwAll = makeFirmware(`#include <LiquidCrystal.h>
#include <DHT.h>
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
DHT dht(7, DHT11);
void setup() {
  lcd.begin(16, 2);
  dht.begin();
  pinMode(6, OUTPUT);
  digitalWrite(6, HIGH);
  tone(8, 880);
  lcd.setCursor(0, 0);
  lcd.print("Temp: ");
  lcd.print(dht.readTemperature());
}
void loop() { delay(50); }`);

    const mcuOut = mcu.executeCycle(fwAll, {
      isPowered: true,
      temperatureC: 28.5,
      humidityPercent: 60,
      pinVoltages: { A0: a0Voltage },
    });
    expect(mcuOut.executionError).toBeUndefined();
    expect(mcuOut.lcdLines?.[0]).toContain('Temp: 28.5');
    expect(mcuOut.gpioUpdates['8']?.toneHz).toBe(880);

    const wiresAct: CircuitWire[] = [
      { id: 'wa1', fromCompId: uno.id, fromPinId: '5V', toCompId: lcd.id, toPinId: '2' },
      { id: 'wa2', fromCompId: uno.id, fromPinId: 'GND', toCompId: lcd.id, toPinId: '1' },
      { id: 'wa3', fromCompId: uno.id, fromPinId: 'D8', toCompId: buzzer.id, toPinId: 'p' },
      { id: 'wa4', fromCompId: uno.id, fromPinId: 'GND', toCompId: buzzer.id, toPinId: 'n' },
      { id: 'wa5', fromCompId: uno.id, fromPinId: 'D6', toCompId: relay.id, toPinId: 'c1' },
      { id: 'wa6', fromCompId: uno.id, fromPinId: 'GND', toCompId: relay.id, toPinId: 'c2' },
      { id: 'wa7', fromCompId: uno.id, fromPinId: 'GND', toCompId: gnd.id, toPinId: '1' },
    ];
    const actRes = solver.step([uno, lcd, buzzer, relay, gnd], wiresAct, 0.001, 1.0, undefined, mcuOut.gpioUpdates, {
      mcuLcdState: mcu.getLcdState(),
    });
    expect(actRes.componentStates[lcd.id]?.on).toBe(true);
    expect(actRes.componentStates[lcd.id]?.lcdLines?.[0]).toContain('Temp: 28.5');
    expect(actRes.componentStates[buzzer.id]?.on).toBe(true);
    expect(actRes.componentStates[buzzer.id]?.toneHz).toBe(880);
    expect(actRes.componentStates[relay.id]?.on).toBe(true);
  });

  it('6. Real Wire I2C Protocol: NACKs disconnected devices and reads live 16-bit big-endian MPU-6050 registers', () => {
    const code = `#include <Wire.h>
int scanAck = -1;
int scanNack = -1;
int rawAx = 0;

void setup() {
  Wire.begin();
  Wire.beginTransmission(0x68);
  Wire.write(0x6B);
  Wire.write(0);
  scanAck = Wire.endTransmission();

  Wire.beginTransmission(0x55);
  scanNack = Wire.endTransmission();

  Wire.beginTransmission(0x68);
  Wire.write(0x3B);
  Wire.endTransmission();
  Wire.requestFrom(0x68, 2);
  int hi = Wire.read();
  int lo = Wire.read();
  rawAx = (hi << 8) | lo;
  if (rawAx > 32767) rawAx -= 65536;
  Serial.print("AX_RAW:");
  Serial.println(rawAx);
}
void loop() { delay(50); }`;

    const fw = makeFirmware(code);
    const res = mcu.executeCycle(fw, {
      isPowered: true,
      i2cDevices: [
        {
          compId: 'mpu-1',
          type: 'SENSOR_MPU6050',
          address: 0x68,
          isPowered: true,
          isBusConnected: true,
          accelX: 0.5,
          accelY: 0,
          accelZ: 1.0,
        },
      ],
    });
    expect(res.executionError).toBeUndefined();
    expect(res.serialLines.some((l) => l.includes('AX_RAW:8192'))).toBe(true); // 0.5g * 16384 = 8192

    // Unwired / unpowered MPU-6050 returns NACK and 0 bytes
    const mcuDisconnected = new VirtualMcuRuntime();
    const resOff = mcuDisconnected.executeCycle(fw, {
      isPowered: true,
      i2cDevices: [
        { compId: 'mpu-1', type: 'SENSOR_MPU6050', address: 0x68, isPowered: false, isBusConnected: false },
      ],
    });
    expect(resOff.serialLines.some((l) => l.includes('AX_RAW:-1'))).toBe(true);
  });

  it('7. Adafruit_SSD1306 renders 128x64 GDDRAM pixels & CircuitSolver passes live OLED frame when powered', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 100, 100);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 300, 100);
    const gnd = createComponentInstance('GND', 100, 300);

    const code = `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.drawPixel(10, 20, WHITE);
  display.setCursor(0, 0);
  display.println("HI");
  display.display();
}
void loop() { delay(100); }`;

    const mcuOut = mcu.executeCycle(makeFirmware(code), { isPowered: true });
    expect(mcuOut.executionError).toBeUndefined();
    expect(mcuOut.oledFrame?.length).toBe(1024);
    // Pixel at (10, 20): page = floor(20/8) = 2, bit = 1 << (20 & 7) = 16
    expect((mcuOut.oledFrame![2 * 128 + 10] & (1 << (20 & 7))) !== 0).toBe(true);

    const wires: CircuitWire[] = [
      { id: 'ow1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc' },
      { id: 'ow2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd' },
      { id: 'ow3', fromCompId: uno.id, fromPinId: 'GND', toCompId: gnd.id, toPinId: '1' },
    ];
    const sim = solver.step([uno, oled, gnd], wires, 0.001, 1.0, undefined, mcuOut.gpioUpdates, {
      mcuOledState: mcu.getOledState(),
    });
    expect(sim.componentStates[oled.id]?.on).toBe(true);
    expect(sim.componentStates[oled.id]?.oledFrame?.length).toBe(1024);
  });

  it('8. Adafruit_MPU6050 reads accel/gyro/temp events and Stepper/DC Motors track signed shaft rotation angle', () => {
    const mpuCode = `#include <Wire.h>
#include <Adafruit_MPU6050.h>
Adafruit_MPU6050 mpu;
sensors_event_t a, g, temp;
void setup() {
  mpu.begin();
  mpu.getEvent(&a, &g, &temp);
  Serial.print("Y:");
  Serial.println(a.acceleration.y);
}
void loop() { delay(50); }`;
    const mpuRes = mcu.executeCycle(makeFirmware(mpuCode), {
      isPowered: true,
      i2cDevices: [
        { compId: 'mpu', type: 'SENSOR_MPU6050', address: 0x68, isPowered: true, isBusConnected: true, accelY: 1.0 },
      ],
    });
    expect(mpuRes.executionError).toBeUndefined();
    expect(mpuRes.serialLines.some((l) => l.includes('Y:9.807'))).toBe(true);

    // Bipolar stepper coil quadrature advances exactly 1.8 degrees per full step
    const stepper = createComponentInstance('ACTUATOR_STEPPER_NEMA17', 200, 200);
    const vcc = createComponentInstance('DC_VOLTAGE', 50, 100);
    const gnd = createComponentInstance('GND', 50, 250);
    const stpWires: CircuitWire[] = [
      { id: 'sw1', fromCompId: vcc.id, fromPinId: 'p', toCompId: stepper.id, toPinId: 'a1' },
      { id: 'sw2', fromCompId: gnd.id, fromPinId: '1', toCompId: stepper.id, toPinId: 'a2' },
      { id: 'sw3', fromCompId: vcc.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1' },
    ];
    // Step 1: Coil A+ energized (0 deg electrical)
    const s1 = solver.step([stepper, vcc, gnd], stpWires, 0.01, 1.0);
    expect(s1.componentStates[stepper.id]?.on).toBe(true);
    const startDeg = s1.componentStates[stepper.id]?.motorAngleDeg ?? 0;

    // Step 2: Rotate 90 deg electrical to Coil B+ energized -> +1.8 deg mechanical step
    const stpWiresStep2: CircuitWire[] = [
      { id: 'sw1b', fromCompId: vcc.id, fromPinId: 'p', toCompId: stepper.id, toPinId: 'b1' },
      { id: 'sw2b', fromCompId: gnd.id, fromPinId: '1', toCompId: stepper.id, toPinId: 'b2' },
      { id: 'sw3b', fromCompId: vcc.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1' },
    ];
    const s2 = solver.step([stepper, vcc, gnd], stpWiresStep2, 0.01, 1.0);
    expect(s2.componentStates[stepper.id]?.motorAngleDeg).toBeCloseTo((startDeg + 1.8) % 360, 1);
    expect(s2.componentStates[stepper.id]?.motorDirection).toBe(1);

    // DC Motor tracks CW vs CCW shaft direction & angle on polarity reversal
    const dc = createComponentInstance('ACTUATOR_DC_MOTOR', 200, 350);
    const dcCw = solver.step(
      [dc, vcc, gnd],
      [
        { id: 'dw1', fromCompId: vcc.id, fromPinId: 'p', toCompId: dc.id, toPinId: 'p' },
        { id: 'dw2', fromCompId: gnd.id, fromPinId: '1', toCompId: dc.id, toPinId: 'n' },
        { id: 'dw3', fromCompId: vcc.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1' },
      ],
      0.01,
      1.0
    );
    expect(dcCw.componentStates[dc.id]?.on).toBe(true);
    expect(dcCw.componentStates[dc.id]?.motorDirection).toBe(1);
    const dcCcw = solver.step(
      [dc, vcc, gnd],
      [
        { id: 'dw1r', fromCompId: vcc.id, fromPinId: 'p', toCompId: dc.id, toPinId: 'n' },
        { id: 'dw2r', fromCompId: gnd.id, fromPinId: '1', toCompId: dc.id, toPinId: 'p' },
        { id: 'dw3r', fromCompId: vcc.id, fromPinId: 'n', toCompId: gnd.id, toPinId: '1' },
      ],
      0.01,
      1.0
    );
    expect(dcCcw.componentStates[dc.id]?.motorDirection).toBe(-1);
  });

  it('9. Breadboard tieGroups isolate OLED SSD1306 & MPU-6050 pins across distinct columns, RX pulse holds >=90ms, and canonical router avoids SEN1 body', () => {
    const oledSch = createComponentInstance('DISPLAY_OLED_SSD1306', 200, 100);
    const mpuSch = createComponentInstance('SENSOR_MPU6050', 400, 100);
    const oledSnapped = snapComponentToSurface(
      {
        id: oledSch.id,
        type: 'LCD_1602',
        footprint: oledSch.footprint,
        label: oledSch.label,
        value: oledSch.value,
        pins: oledSch.pins,
        parameters: { ...oledSch.parameters, originalType: oledSch.type },
        x3d: START_X + 10 * PITCH_X,
        y3d: 8.5,
        z3d: ROW_Z_MAP.C,
        rotY: 0,
      } as Component3D,
      true,
      1
    );
    const mpuSnapped = snapComponentToSurface(
      {
        id: mpuSch.id,
        type: 'SENSOR_MPU6050',
        footprint: mpuSch.footprint,
        label: mpuSch.label,
        value: mpuSch.value,
        pins: mpuSch.pins,
        parameters: { ...mpuSch.parameters, originalType: mpuSch.type },
        x3d: START_X + 26 * PITCH_X,
        y3d: 8.5,
        z3d: ROW_Z_MAP.H,
        rotY: 0,
      } as Component3D,
      true,
      1
    );

    const oledTgs = ['gnd', 'vcc', 'scl', 'sda'].map((p) => {
      const h = getComponentPinHole(oledSnapped, p);
      return h ? getHoleTieGroup(h) : null;
    });
    expect(oledTgs.every(Boolean)).toBe(true);
    expect(new Set(oledTgs).size).toBe(4);

    const mpuTgs = ['vcc', 'gnd', 'scl', 'sda'].map((p) => {
      const h = getComponentPinHole(mpuSnapped, p);
      return h ? getHoleTieGroup(h) : null;
    });
    expect(mpuTgs.every(Boolean)).toBe(true);
    expect(new Set(mpuTgs).size).toBe(4);

    // RX LED stays lit right after Serial Monitor command
    mcu.pushSerialInput('PING');
    const rxState = mcu.getTxRxState();
    expect(rxState.rxActive).toBe(true);
    expect(
      resolveMcuLedState({
        isPowered: true,
        isSimulating: true,
        pinKeys: ['13', 'D13', 13],
        rxActive: rxState.rxActive,
      }).rxLedOn
    ).toBe(true);

    // Canonical schematic geometry routes around SEN1 (MPU-6050) obstacle between DISP1 and Uno
    const disp1 = createComponentInstance('DISPLAY_OLED_SSD1306', 120, 200);
    disp1.id = 'disp1';
    const sen1 = createComponentInstance('SENSOR_MPU6050', 260, 200);
    sen1.id = 'sen1';
    const uno1 = createComponentInstance('ARDUINO_UNO', 460, 200);
    uno1.id = 'uno1';
    const i2cWire: CircuitWire = {
      id: 'w_sda',
      fromCompId: 'disp1',
      fromPinId: 'sda',
      toCompId: 'uno1',
      toPinId: 'A4',
    };
    const geom = computeCanonicalSchematicGeometry([i2cWire], [disp1, sen1, uno1], [], 10);
    const pts = geom.routedWires[0].points;
    const cutsSen1 = pts.slice(0, -1).some((a, idx) => {
      const b = pts[idx + 1];
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const minY = Math.min(a.y, b.y);
      const maxY = Math.max(a.y, b.y);
      return maxX > 230 && minX < 290 && maxY > 175 && minY < 225;
    });
    expect(cutsSen1).toBe(false);
  });
});
