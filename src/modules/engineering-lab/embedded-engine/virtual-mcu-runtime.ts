import { FirmwareState } from '../types';
import { TARGET_BOARDS } from './board-definitions';
import { VirtualI2cBus, VirtualI2cDevice } from './i2c-bus';
import {
  SPI_LSBFIRST,
  SPI_MODE0,
  SPI_MODE1,
  SPI_MODE2,
  SPI_MODE3,
  SPI_MSBFIRST,
  VirtualSpiBus,
  VirtualSpiDevice,
  VirtualSpiStateSnapshot,
} from './spi-bus';

export type { VirtualI2cDevice, VirtualSpiDevice, VirtualSpiStateSnapshot };

export interface GpioState {
  mode: 'INPUT' | 'OUTPUT';
  value: 0 | 1;
  analogVal: number;
  servoAngle?: number;
  servoPulseUs?: number;
  toneHz?: number;
}

export interface PinSensorReading {
  type: string;
  distanceCm?: number;
  temperatureC?: number;
  humidityPercent?: number;
  lightLux?: number;
  gasPpm?: number;
  moisturePercent?: number;
  motionDetected?: boolean;
  obstacleDetected?: boolean;
  isPowered?: boolean;
}

export interface McuExecutionResult {
  serialLines: string[];
  gpioUpdates: Record<string | number, GpioState>;
  executionError?: string;
  txActive?: boolean;
  rxActive?: boolean;
  baudRate?: number;
  lcdLines?: [string, string];
  lcdBacklight?: boolean;
  oledFrame?: number[];
  oledInverted?: boolean;
  oledRevision?: number;
  spiState?: VirtualSpiStateSnapshot;
}

export interface SensorContext {
  distanceCm?: number;
  temperatureC?: number;
  humidityPercent?: number;
  lightLux?: number;
  isPowered?: boolean;
  isFaultLocked?: boolean;
  pinVoltages?: Record<string, number>;
  pinSensors?: Record<string, PinSensorReading>;
  i2cDevices?: VirtualI2cDevice[];
  spiDevices?: VirtualSpiDevice[];
  baudRate?: number;
}

interface ServoChannelState {
  pin: string | null;
  minUs: number;
  maxUs: number;
  angle: number;
  pulseUs: number;
  attached: boolean;
}

export function getBoardBuiltinLedPin(boardId?: string): number | string {
  switch ((boardId || 'arduino-uno').toLowerCase()) {
    case 'esp32':
    case 'esp8266':
      return 2;
    case 'esp32-s3':
      return 48;
    case 'esp32-c3':
      return 8;
    case 'rp2040-pico':
    case 'rp2350':
      return 'GP25';
    case 'stm32f103':
      return 'PC13';
    case 'stm32-nucleo-f401':
      return 'PA5';
    case 'at89s52':
      return 'P1.0';
    default:
      return 13;
  }
}

export class VirtualMcuRuntime {
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private stepCount: number = 0;
  private setupExecuted: boolean = false;
  private serialBuffer: string[] = [];
  private serialPartialLine: string = '';
  private serialRxQueue: string[] = [];
  private gpio: Record<string | number, GpioState> = {};
  private millisClock: number = 0;
  private lastTickMs: number = Date.now();

  // UART telemetry & pulse indicators
  private activeBaudRate: number = 9600;
  private txLedUntilMs: number = 0;
  private rxLedUntilMs: number = 0;

  // LCD 16x2 screen buffer state (driven by LiquidCrystal / LiquidCrystal_I2C)
  private lcdLines: [string, string] = ['', ''];
  private lcdCursorCol: number = 0;
  private lcdCursorRow: number = 0;
  private lcdBacklight: boolean = true;

  // Active tone timers keyed by normalized pin
  private toneEndMsByPin: Map<string, number> = new Map();

  // Virtual I2C & SPI buses and external interrupt listeners
  private i2cBus: VirtualI2cBus = new VirtualI2cBus();
  private spiBus: VirtualSpiBus = new VirtualSpiBus();
  private attachedInterrupts: Map<string, { isr: () => void; mode: string }> = new Map();
  private prevInterruptPinHigh: Map<string, boolean> = new Map();
  private interruptsEnabled: boolean = true;

  // Generator Delay & Program Cache
  private pullupPins: Set<string> = new Set();
  private delayUntilMs: number = 0;
  private activeLoopGen: Generator<number, void, unknown> | null = null;
  private cachedCode: string = '';
  private cachedBoardId: string = '';
  private compiledProgram: {
    runSetup: () => void;
    runLoop: () => Generator<number, void, unknown>;
  } | null = null;

  // Active execution cycle context shared with sandbox delegates
  private activePendingGpio: Record<string | number, GpioState> = {};
  private activeSerialOut: string[] = [];
  private activeSensorContext?: SensorContext;
  private activeLogicV: number = 5.0;
  private activeAdcMax: number = 1023;
  private activeBoardId: string = 'arduino-uno';

  constructor() {
    this.resetGpio();
  }

  public resetGpio() {
    this.gpio = {};
    for (let p = 0; p <= 13; p++) {
      this.gpio[p] = { mode: 'INPUT', value: 0, analogVal: 0 };
    }
    for (let a = 0; a <= 7; a++) {
      this.gpio[`A${a}`] = { mode: 'INPUT', value: 0, analogVal: 0 };
    }
    this.serialBuffer = [];
    this.serialPartialLine = '';
    this.serialRxQueue = [];
    this.millisClock = 0;
    this.setupExecuted = false;
    this.stepCount = 0;
    this.pullupPins.clear();
    this.delayUntilMs = 0;
    this.activeLoopGen = null;
    this.cachedCode = '';
    this.cachedBoardId = '';
    this.compiledProgram = null;
    this.isPaused = false;
    this.lastTickMs = Date.now();
    this.txLedUntilMs = 0;
    this.rxLedUntilMs = 0;
    this.lcdLines = ['', ''];
    this.lcdCursorCol = 0;
    this.lcdCursorRow = 0;
    this.lcdBacklight = true;
    this.toneEndMsByPin.clear();
    this.i2cBus.reset();
    this.spiBus.reset(this.activeBoardId);
    this.attachedInterrupts.clear();
    this.prevInterruptPinHigh.clear();
    this.interruptsEnabled = true;
  }

  public stop() {
    this.isRunning = false;
    this.isPaused = false;
    this.activeLoopGen = null;
    this.delayUntilMs = 0;
    this.lastTickMs = Date.now();
    this.txLedUntilMs = 0;
    this.rxLedUntilMs = 0;
  }

  public pause() {
    this.isPaused = true;
  }

  public resume() {
    this.isPaused = false;
    this.lastTickMs = Date.now();
  }

  public getGpioState(): Record<string | number, GpioState> {
    return { ...this.gpio };
  }

  public getSerialBuffer(): string[] {
    return [...this.serialBuffer];
  }

  public getTxRxState(): { txActive: boolean; rxActive: boolean; baudRate: number } {
    const now = Date.now();
    return {
      txActive: now < this.txLedUntilMs,
      rxActive: now < this.rxLedUntilMs,
      baudRate: this.activeBaudRate,
    };
  }

  public getLcdState(): { lines: [string, string]; backlight: boolean } {
    return {
      lines: [this.lcdLines[0], this.lcdLines[1]],
      backlight: this.lcdBacklight,
    };
  }

  public getOledState(): { frame: number[]; inverted: boolean; revision: number } {
    return {
      frame: this.i2cBus.oled.exportBytes(),
      inverted: this.i2cBus.oled.inverted,
      revision: this.i2cBus.oled.revision,
    };
  }

  public getSpiState(): VirtualSpiStateSnapshot {
    return this.spiBus.getState();
  }

  private normalizePinKey(pin: number | string, boardId = this.activeBoardId): string {
    const s = String(pin).trim();
    if (boardId.toLowerCase() === 'esp8266') {
      const esp8266Map: Record<string, string> = {
        D0: '16',
        D1: '5',
        D2: '4',
        D3: '0',
        D4: '2',
        D5: '14',
        D6: '12',
        D7: '13',
        D8: '15',
      };
      const upper = s.toUpperCase();
      if (esp8266Map[upper] !== undefined) return esp8266Map[upper];
    }
    const m = s.match(/^P([0-3])[_.](\d)$/i);
    if (m) return `P${m[1]}.${m[2]}`;
    const dMatch = s.match(/^D(\d+)$/i);
    if (dMatch) return dMatch[1];
    const gpioMatch = s.match(/^GPIO(\d+)$/i);
    if (gpioMatch) return gpioMatch[1];
    return s;
  }

  private readExternalPinVoltage(
    pinVoltages: Record<string, number> | undefined,
    key: string
  ): number | undefined {
    if (!pinVoltages) return undefined;
    const stripped = key.replace(/^[D|GP|GPIO]/i, '');
    const candidates = [key, key.replace('.', '_'), `D${key}`, `GP${key}`, `GPIO${key}`, stripped];
    if (this.activeBoardId.toLowerCase() === 'esp8266') {
      const gpioToNodeMcu: Record<string, string> = {
        '16': 'D0',
        '5': 'D1',
        '4': 'D2',
        '0': 'D3',
        '2': 'D4',
        '14': 'D5',
        '12': 'D6',
        '13': 'D7',
        '15': 'D8',
      };
      if (gpioToNodeMcu[key]) candidates.push(gpioToNodeMcu[key]);
    }
    for (const c of candidates) {
      if (pinVoltages[c] !== undefined) return pinVoltages[c];
    }
    return undefined;
  }

  private resolveInterruptPinHigh(pinKey: string): boolean {
    const extV = this.readExternalPinVoltage(this.activeSensorContext?.pinVoltages, pinKey);
    if (extV !== undefined) {
      return extV >= this.activeLogicV * 0.5;
    }
    const st = this.activePendingGpio[pinKey] ?? this.gpio[pinKey];
    if (st) return st.value === 1;
    return this.pullupPins.has(pinKey);
  }

  private evaluateExternalInterrupts() {
    if (!this.interruptsEnabled || this.attachedInterrupts.size === 0) return;
    for (const [pinKey, entry] of this.attachedInterrupts.entries()) {
      const currHigh = this.resolveInterruptPinHigh(pinKey);
      const prevHigh = this.prevInterruptPinHigh.get(pinKey) ?? currHigh;
      if (currHigh === prevHigh) continue;
      this.prevInterruptPinHigh.set(pinKey, currHigh);
      const mode = entry.mode;
      const shouldFire =
        mode === 'CHANGE' ||
        (mode === 'RISING' && !prevHigh && currHigh) ||
        (mode === 'FALLING' && prevHigh && !currHigh);
      if (shouldFire) {
        entry.isr();
      }
    }
  }

  /**
   * Feeds incoming bytes from the Serial Monitor into the MCU hardware RX ring buffer
   * and pulses the RX indicator LED proportional to baud rate.
   */
  public pushSerialInput(input: string, appendNewline: boolean = true) {
    if (!input && !appendNewline) return;
    const payload = appendNewline && !input.endsWith('\n') ? `${input}\n` : input;
    for (let i = 0; i < payload.length; i++) {
      this.serialRxQueue.push(payload[i]);
    }
    if (this.serialRxQueue.length > 512) {
      this.serialRxQueue = this.serialRxQueue.slice(-512);
    }
    this.triggerRxPulse(payload.length);
  }

  private triggerTxPulse(byteCount: number) {
    const baud = Math.max(300, this.activeBaudRate || 9600);
    // 10 bits/byte in 8N1 UART; scale into human-perceptible blink window (45ms..260ms)
    const txTimeMs = (byteCount * 10 * 1000) / baud;
    const pulseMs = Math.max(55, Math.min(260, Math.round(txTimeMs * 6 + 45)));
    this.txLedUntilMs = Date.now() + pulseMs;
  }

  private triggerRxPulse(byteCount: number) {
    const baud = Math.max(300, this.activeBaudRate || 9600);
    const rxTimeMs = (byteCount * 10 * 1000) / baud;
    // Maintain ~80-120ms visible RX LED decay per received UART byte/command
    const pulseMs = Math.max(95, Math.min(120, Math.round(rxTimeMs * 4 + 95)));
    this.rxLedUntilMs = Math.max(this.rxLedUntilMs, Date.now() + pulseMs);
  }

  private stripCommentsAndStrings(code: string): string {
    return code
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''")
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/`(?:[^`\\]|\\.)*`/g, '``');
  }

  private extractVoidFunction(code: string, name: 'setup' | 'loop'): { body: string; start: number; end: number } | null {
    const headerRegex = new RegExp(`\\bvoid\\s+${name}\\s*\\(\\s*\\)\\s*\\{`, 'g');
    let match: RegExpExecArray | null = null;
    while ((match = headerRegex.exec(code)) !== null) {
      const braceStart = match.index + match[0].length - 1;
      let depth = 1;
      let i = braceStart + 1;
      let inLineComment = false;
      let inBlockComment = false;
      let inString: string | null = null;

      while (i < code.length && depth > 0) {
        const ch = code[i];
        const next = code[i + 1];

        if (inLineComment) {
          if (ch === '\n') inLineComment = false;
        } else if (inBlockComment) {
          if (ch === '*' && next === '/') {
            inBlockComment = false;
            i++;
          }
        } else if (inString) {
          if (ch === '\\') {
            i++;
          } else if (ch === inString) {
            inString = null;
          }
        } else {
          if (ch === '/' && next === '/') {
            inLineComment = true;
            i++;
          } else if (ch === '/' && next === '*') {
            inBlockComment = true;
            i++;
          } else if (ch === '"' || ch === "'" || ch === '`') {
            inString = ch;
          } else if (ch === '{') {
            depth++;
          } else if (ch === '}') {
            depth--;
            if (depth === 0) {
              return {
                body: code.slice(braceStart + 1, i),
                start: match.index,
                end: i + 1,
              };
            }
          }
        }
        i++;
      }
    }
    return null;
  }

  private transpileArduinoToJs(cCode: string): string {
    const cleanParams = (paramsStr: string) => {
      return paramsStr.replace(
        /\b(const\s+)?(unsigned\s+)?(void|int|float|double|char|bool|boolean|long|short|byte|word|size_t|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|String)\s*(\*|&)?\s*([A-Za-z0-9_]+)/g,
        '$5'
      );
    };

    let code = cCode
      .replace(/#define\s+([A-Za-z0-9_]+)\s+([^\n]+)/g, 'const $1 = $2;')
      .replace(/#include\s+[<"][^>"]+[>"]/g, '// include')
      .replace(/^\s*#\s*(?:ifdef|ifndef|if|elif|else|endif|pragma)\b[^\n]*/gm, '// preprocessor')
      .replace(/\bPROGMEM\b/g, '')
      .replace(/\bF\s*\(\s*("[^"]*")\s*\)/g, '$1')
      .replace(/\b(\d+(\.\d+)?)f\b/g, '$1');

    // Standard C++ Arduino Library Object Declarations
    // 1. Servo array: Servo servos[2];
    code = code.replace(
      /\b(?:Servo|ESP32Servo)\s+([A-Za-z_]\w*)\s*\[\s*(\d+)\s*\]\s*;/g,
      'var $1 = Array.from({ length: $2 }, function () { return __createServo(); });'
    );
    // 2. Servo object(s): Servo myservo; or Servo s1, s2;
    code = code.replace(
      /\b(?:Servo|ESP32Servo)\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*;/g,
      (_, names: string) =>
        'var ' +
        names
          .split(',')
          .map((n) => `${n.trim()} = __createServo()`)
          .join(', ') +
        ';'
    );
    // 3. LiquidCrystal / LiquidCrystal_I2C: LiquidCrystal lcd(12, 11, 5, 4, 3, 2);
    code = code.replace(
      /\b(?:LiquidCrystal_I2C|LiquidCrystal)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
      'var $1 = __createLcd($2);'
    );
    // 4. DHT sensor: DHT dht(2, DHT11);
    code = code.replace(
      /\b(?:DHT|DHT_Unified)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
      'var $1 = __createDht($2);'
    );
    // 5. OneWire / DallasTemperature sensors
    code = code.replace(
      /\bOneWire\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
      'var $1 = __createOneWire($2);'
    );
    code = code.replace(
      /\bDallasTemperature\s+([A-Za-z_]\w*)\s*\(\s*&?\s*([A-Za-z_]\w*)\s*\)\s*;/g,
      'var $1 = __createDallas($2);'
    );
    // 6. Adafruit_SSD1306 OLED display: Adafruit_SSD1306 display(128, 64, &Wire, -1); or Adafruit_SSD1306 display = Adafruit_SSD1306(...);
    code = code.replace(
      /\bAdafruit_SSD1306\s+([A-Za-z_]\w*)\s*(?:=\s*Adafruit_SSD1306\s*)?(?:\(([^)]*)\))?\s*;/g,
      (_, name: string, argsStr?: string) => {
        const cleanArgs = (argsStr || '128, 64').replace(/&\s*Wire/g, 'Wire');
        return `var ${name} = __createSsd1306(${cleanArgs});`;
      }
    );
    // 7. Adafruit_MPU6050 / MPU6050 6-DoF IMU + sensors_event_t structs
    code = code.replace(
      /\b(?:Adafruit_MPU6050|MPU6050)\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*;/g,
      (_, name: string, argsStr?: string) => `var ${name} = __createMpu6050(${argsStr || '0x68'});`
    );
    code = code.replace(
      /\bsensors_event_t\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*;/g,
      (_, names: string) =>
        'var ' +
        names
          .split(',')
          .map((n) => `${n.trim()} = { acceleration: { x: 0, y: 0, z: 0 }, gyro: { x: 0, y: 0, z: 0 }, temperature: 25 }`)
          .join(', ') +
        ';'
    );
    // 8. SPISettings variable declarations: SPISettings cfg(4000000, MSBFIRST, SPI_MODE0);
    code = code.replace(
      /\bSPISettings\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*;/g,
      'var $1 = SPISettings($2);'
    );
    // Strip C++ pointer-address '&' before variable names in calls like mpu.getEvent(&a, &g, &temp)
    code = code.replace(/([,(]\s*)&([A-Za-z_]\w*)/g, '$1$2');

    // Typed helper functions outside setup/loop: returnType fnName(params) { -> function fnName(params) {
    code = code.replace(
      /\b(void|unsigned\s+long|unsigned\s+int|int|float|double|char|bool|boolean|long|short|byte|word|size_t|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|String)\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)\s*\{/g,
      (_, _ret, fnName, params) => `function ${fnName}(${cleanParams(params)}) {`
    );

    // Initialized C++ arrays (supports static const PROGMEM, multi-line initializers, uint8_t, unsigned char, etc.)
    code = code.replace(
      /\b((?:(?:static|const|volatile|unsigned)\s+)*)(uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|String|long|int|short|char|byte|word|float|double|bool|boolean)\s+([A-Za-z0-9_]+)\s*\[\s*\d*\s*\]\s*=\s*\{([\s\S]*?)\};/g,
      (_, quals: string, _type: string, arrName: string, elements: string) =>
        `${/\bconst\b/.test(quals) ? 'const' : 'var'} ${arrName} = [${elements}];`
    );

    // Uninitialized C++ arrays: int buf[16]; -> var buf = new Array(16).fill(0);
    code = code.replace(
      /\b((?:(?:static|const|volatile|unsigned)\s+)*)(uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|String|long|int|short|char|byte|word|float|double|bool|boolean)\s+([A-Za-z0-9_]+)\s*\[\s*(\d+)\s*\]\s*;/g,
      (_, quals: string, _type: string, arrName: string, size: string) =>
        `${/\bconst\b/.test(quals) ? 'const' : 'var'} ${arrName} = new Array(${size}).fill(0);`
    );

    // C-style type casts: (int)x, (float)x, (unsigned long)x -> Number(x) or String(x)
    code = code
      .replace(/\(\s*(?:unsigned\s+)?(?:int|long|short|float|double|byte|word|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t)\s*\)/g, 'Number')
      .replace(/\(\s*(?:char|bool|boolean)\s*\)/g, '');

    // Arduino String convenience methods -> clean JS equivalents
    code = code
      .replace(/^(\s*)([A-Za-z_]\w*)\.trim\s*\(\s*\)\s*;/gm, '$1$2 = String($2).trim();')
      .replace(/([A-Za-z_]\w*)\.toInt\s*\(\s*\)/g, '(parseInt(String($1), 10) || 0)')
      .replace(/([A-Za-z_]\w*)\.toFloat\s*\(\s*\)/g, '(parseFloat(String($1)) || 0)')
      .replace(/([A-Za-z_]\w*)\.length\s*\(\s*\)/g, '(String($1).length)')
      .replace(/([A-Za-z_]\w*)\.equals\s*\(([^)]+)\)/g, '(String($1) === String($2))');

    // Variable declaration types (never leak C++ 'static' keyword into strict-mode JS)
    code = code.replace(
      /\b((?:(?:static|const|volatile|unsigned)\s+)*)(uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t|String|long|int|short|char|byte|word|float|double|bool|boolean)\s+/g,
      (_, quals: string) => (/\bconst\b/.test(quals) ? 'const ' : 'var ')
    );
    code = code.replace(/\b(?:static|inline)\s+(?=(?:const|let|var|function)\b)/g, '');

    // Loop watchdog guard injection
    const GUARD_STMT = ' if (++__ops > 50000) throw new Error("Execution halted: Infinite loop or excessive CPU cycles detected"); ';
    code = code
      .replace(/\bwhile\s*\(([^)]+)\)\s*\{/g, `while ($1) {${GUARD_STMT}`)
      .replace(/\bfor\s*\(([^)]+)\)\s*\{/g, `for ($1) {${GUARD_STMT}`)
      .replace(/\bdo\s*\{/g, `do {${GUARD_STMT}`);

    return code;
  }

  private createSandboxDelegates() {
    const port8051Consts: Record<string, string> = {};
    for (let port = 0; port <= 3; port++) {
      for (let bit = 0; bit <= 7; bit++) {
        port8051Consts[`P${port}_${bit}`] = `P${port}.${bit}`;
      }
    }
    const digitalPinConsts: Record<string, string> = {};
    for (let d = 0; d <= 53; d++) digitalPinConsts[`D${d}`] = String(d);
    if (this.activeBoardId.toLowerCase() === 'esp8266') {
      Object.assign(digitalPinConsts, {
        D0: '16',
        D1: '5',
        D2: '4',
        D3: '0',
        D4: '2',
        D5: '14',
        D6: '12',
        D7: '13',
        D8: '15',
      });
    }
    for (let gp = 0; gp <= 28; gp++) digitalPinConsts[`GP${gp}`] = `GP${gp}`;
    for (let g = 0; g <= 48; g++) digitalPinConsts[`GPIO${g}`] = String(g);
    for (let a = 0; a <= 15; a++) digitalPinConsts[`A${a}`] = `A${a}`;
    const stmConsts: Record<string, string> = {
      PC13: 'PC13', PC14: 'PC14', PC15: 'PC15',
      PA0: 'A0', PA1: 'A1', PA2: 'A2', PA3: 'A3', PA4: 'A4', PA5: 'PA5', PA6: 'A6', PA7: 'A7', PA8: 'A8', PA9: 'A9', PA10: 'A10',
      PA11: 'PA11', PA12: 'PA12', PA15: 'PA15',
      PB0: 'B0', PB1: 'B1', PB3: 'PB3', PB4: 'PB4', PB5: 'PB5', PB6: 'B6', PB7: 'B7', PB8: 'B8', PB9: 'B9', PB10: 'B10', PB11: 'B11', PB12: 'B12',
    };

    const ledcChannelPinMap = new Map<number, string>();
    const ledcChannelMaxDutyMap = new Map<number, number>();
    const ledcChannelFreqMap = new Map<number, number>();

    const normalizePinKey = (pin: number | string): string => this.normalizePinKey(pin);

    const setPinAnalog = (pin: number | string, val: number, maxDuty: number = 255, freqHz?: number) => {
      const key = normalizePinKey(pin);
      if (!this.activePendingGpio[key]) {
        this.activePendingGpio[key] = { mode: 'OUTPUT', value: 0, analogVal: 0 };
      } else {
        this.activePendingGpio[key].mode = 'OUTPUT';
      }
      const denom = Math.max(1, maxDuty);
      const raw = Math.max(0, Number(val) || 0);
      const scaled = denom === 255 ? Math.min(255, Math.round(raw)) : Math.max(0, Math.min(255, Math.round((raw / denom) * 255)));
      this.activePendingGpio[key].analogVal = scaled;
      this.activePendingGpio[key].value = scaled > 127 ? 1 : 0;

      // Support ESP32 LEDC 50Hz hardware servo driving directly
      if (freqHz && Math.abs(freqHz - 50) <= 10) {
        const periodUs = 1_000_000 / freqHz;
        const pulseUs = (raw / denom) * periodUs;
        if (pulseUs >= 400 && pulseUs <= 2600) {
          const angle = Math.max(0, Math.min(180, Math.round(((pulseUs - 544) / (2400 - 544)) * 180)));
          this.activePendingGpio[key].servoPulseUs = Math.round(pulseUs);
          this.activePendingGpio[key].servoAngle = angle;
        }
      }
    };

    const findPinSensor = (pin: number | string): PinSensorReading | undefined => {
      const key = normalizePinKey(pin);
      const map = this.activeSensorContext?.pinSensors;
      if (!map) return undefined;
      const stripped = key.replace(/^[D|GP|GPIO]/i, '');
      const candidates = [key, `D${stripped}`, `GP${stripped}`, `GPIO${stripped}`, stripped];
      for (const c of candidates) {
        if (map[c]) return map[c];
      }
      return undefined;
    };

    const __createServo = () => {
      const state: ServoChannelState = {
        pin: null,
        minUs: 544,
        maxUs: 2400,
        angle: 90,
        pulseUs: 1500,
        attached: false,
      };
      const syncToGpio = () => {
        if (!state.attached || !state.pin) return;
        const prev = this.activePendingGpio[state.pin];
        const pwmEquivalent = Math.max(1, Math.min(255, Math.round((state.pulseUs / 20000) * 255)));
        this.activePendingGpio[state.pin] = {
          ...(prev || {}),
          mode: 'OUTPUT',
          value: 1,
          analogVal: pwmEquivalent,
          servoAngle: state.angle,
          servoPulseUs: state.pulseUs,
        };
      };
      const api = {
        attach: (pin: number | string, minUs: number = 544, maxUs: number = 2400) => {
          state.pin = normalizePinKey(pin);
          state.minUs = Math.max(400, Number(minUs) || 544);
          state.maxUs = Math.max(state.minUs + 100, Number(maxUs) || 2400);
          state.attached = true;
          syncToGpio();
          return 1;
        },
        write: (value: number) => {
          if (!state.attached) return;
          const v = Number(value);
          if (Number.isNaN(v)) return;
          // Standard Arduino Servo library: values >= 544 are treated as microseconds
          if (v >= 544) {
            api.writeMicroseconds(v);
            return;
          }
          const deg = Math.max(0, Math.min(180, Math.round(v)));
          state.angle = deg;
          state.pulseUs = Math.round(state.minUs + (deg / 180) * (state.maxUs - state.minUs));
          syncToGpio();
        },
        writeMicroseconds: (us: number) => {
          if (!state.attached) return;
          const clampedUs = Math.max(400, Math.min(2600, Math.round(Number(us) || 1500)));
          state.pulseUs = clampedUs;
          const span = Math.max(1, state.maxUs - state.minUs);
          const ratio = Math.max(0, Math.min(1, (clampedUs - state.minUs) / span));
          state.angle = Math.round(ratio * 180);
          syncToGpio();
        },
        read: () => state.angle,
        readMicroseconds: () => state.pulseUs,
        attached: () => state.attached,
        detach: () => {
          if (state.pin && this.activePendingGpio[state.pin]) {
            delete this.activePendingGpio[state.pin].servoAngle;
            delete this.activePendingGpio[state.pin].servoPulseUs;
            this.activePendingGpio[state.pin].analogVal = 0;
            this.activePendingGpio[state.pin].value = 0;
          }
          state.attached = false;
        },
      };
      return api;
    };

    const writeLcdLineText = (text: string) => {
      const r = this.lcdCursorRow === 1 ? 1 : 0;
      const base = (this.lcdLines[r] || '').padEnd(16, ' ');
      const before = base.slice(0, this.lcdCursorCol);
      const after = base.slice(this.lcdCursorCol + text.length);
      this.lcdLines[r] = (before + text + after).slice(0, 16);
      this.lcdCursorCol = Math.min(16, this.lcdCursorCol + text.length);
    };

    const __createLcd = () => ({
      begin: () => {
        this.lcdLines = ['                ', '                '];
        this.lcdCursorCol = 0;
        this.lcdCursorRow = 0;
        this.lcdBacklight = true;
      },
      init: () => {
        this.lcdLines = ['                ', '                '];
        this.lcdCursorCol = 0;
        this.lcdCursorRow = 0;
        this.lcdBacklight = true;
      },
      backlight: () => {
        this.lcdBacklight = true;
      },
      noBacklight: () => {
        this.lcdBacklight = false;
      },
      clear: () => {
        this.lcdLines = ['                ', '                '];
        this.lcdCursorCol = 0;
        this.lcdCursorRow = 0;
      },
      home: () => {
        this.lcdCursorCol = 0;
        this.lcdCursorRow = 0;
      },
      setCursor: (col: number, row: number) => {
        this.lcdCursorCol = Math.max(0, Math.min(15, Math.floor(Number(col) || 0)));
        this.lcdCursorRow = Math.max(0, Math.min(1, Math.floor(Number(row) || 0)));
      },
      print: (val: unknown) => {
        writeLcdLineText(String(val ?? ''));
      },
      write: (ch: number | string) => {
        const s = typeof ch === 'number' ? String.fromCharCode(ch) : String(ch);
        writeLcdLineText(s);
        return 1;
      },
    });

    const __createDht = (pin: number | string) => {
      const pKey = normalizePinKey(pin);
      return {
        begin: () => {},
        readTemperature: (isFahrenheit: boolean = false) => {
          const sensor = findPinSensor(pKey);
          if (sensor && sensor.isPowered === false) return NaN;
          const tempC = sensor?.temperatureC ?? this.activeSensorContext?.temperatureC ?? 24.0;
          return isFahrenheit ? (tempC * 9) / 5 + 32 : tempC;
        },
        readHumidity: () => {
          const sensor = findPinSensor(pKey);
          if (sensor && sensor.isPowered === false) return NaN;
          return sensor?.humidityPercent ?? this.activeSensorContext?.humidityPercent ?? 45.0;
        },
        computeHeatIndex: (t: number, h: number, isFahrenheit: boolean = true) => {
          if (Number.isNaN(t) || Number.isNaN(h)) return NaN;
          const tf = isFahrenheit ? t : (t * 9) / 5 + 32;
          const hi = 0.5 * (tf + 61.0 + (tf - 68.0) * 1.2 + h * 0.094);
          return isFahrenheit ? hi : ((hi - 32) * 5) / 9;
        },
      };
    };

    const __createOneWire = (pin: number | string) => ({ pin: normalizePinKey(pin) });
    const __createDallas = (wireObj?: { pin?: string }) => ({
      begin: () => {},
      requestTemperatures: () => {},
      getTempCByIndex: () => {
        const sensor = wireObj?.pin ? findPinSensor(wireObj.pin) : undefined;
        if (sensor && sensor.isPowered === false) return -127.0;
        return sensor?.temperatureC ?? this.activeSensorContext?.temperatureC ?? 25.0;
      },
      getTempFByIndex: () => {
        const sensor = wireObj?.pin ? findPinSensor(wireObj.pin) : undefined;
        if (sensor && sensor.isPowered === false) return -196.6;
        const c = sensor?.temperatureC ?? this.activeSensorContext?.temperatureC ?? 25.0;
        return (c * 9) / 5 + 32;
      },
    });

    const formatSerialArg = (val: unknown, format?: number): string => {
      if (typeof val === 'number' && format) {
        if (format === 16) return Math.round(val).toString(16).toUpperCase();
        if (format === 2) return Math.round(val).toString(2);
        if (format === 8) return Math.round(val).toString(8);
        return val.toFixed(Math.max(0, Math.min(8, Math.floor(format))));
      }
      return String(val ?? '');
    };

    const createSerialApi = () => ({
      begin: (baud: number) => {
        const cleanBaud = Math.max(300, Math.round(Number(baud) || 9600));
        this.activeBaudRate = cleanBaud;
        this.activeSerialOut.push(`[UART] Initialized Serial at ${cleanBaud} baud`);
        this.triggerTxPulse(16);
      },
      end: () => {},
      flush: () => {
        if (this.serialPartialLine.length > 0) {
          this.activeSerialOut.push(`[${Math.floor(this.millisClock)}ms] ${this.serialPartialLine}`);
          this.serialPartialLine = '';
        }
      },
      println: (val?: unknown, fmt?: number) => {
        const seg = val === undefined ? '' : formatSerialArg(val, fmt);
        const fullLine = `${this.serialPartialLine}${seg}`;
        this.serialPartialLine = '';
        this.activeSerialOut.push(`[${Math.floor(this.millisClock)}ms] ${fullLine}`);
        this.triggerTxPulse(Math.max(1, fullLine.length + 2));
      },
      print: (val: unknown, fmt?: number) => {
        const seg = formatSerialArg(val, fmt);
        this.serialPartialLine += seg;
        this.triggerTxPulse(Math.max(1, seg.length));
      },
      write: (val: number | string) => {
        const s = typeof val === 'number' ? String.fromCharCode(val & 0xff) : String(val);
        this.serialPartialLine += s;
        this.triggerTxPulse(Math.max(1, s.length));
        return s.length;
      },
      available: () => this.serialRxQueue.length,
      peek: () => (this.serialRxQueue.length > 0 ? this.serialRxQueue[0].charCodeAt(0) : -1),
      read: () => {
        if (this.serialRxQueue.length === 0) return -1;
        const ch = this.serialRxQueue.shift()!;
        this.triggerRxPulse(1);
        return ch.charCodeAt(0);
      },
      readString: () => {
        if (this.serialRxQueue.length === 0) return '';
        const s = this.serialRxQueue.join('');
        this.serialRxQueue = [];
        this.triggerRxPulse(s.length);
        return s;
      },
      readStringUntil: (term: string = '\n') => {
        if (this.serialRxQueue.length === 0) return '';
        const tCh = term.length > 0 ? term[0] : '\n';
        const idx = this.serialRxQueue.indexOf(tCh);
        if (idx === -1) {
          const all = this.serialRxQueue.join('');
          this.serialRxQueue = [];
          this.triggerRxPulse(all.length);
          return all;
        }
        const slice = this.serialRxQueue.slice(0, idx).join('');
        this.serialRxQueue.splice(0, idx + 1);
        this.triggerRxPulse(slice.length + 1);
        return slice;
      },
      parseInt: () => {
        const joined = this.serialRxQueue.join('');
        const match = joined.match(/^[\s]*([+-]?\d+)/);
        if (!match) {
          this.serialRxQueue = [];
          return 0;
        }
        const consumed = match[0].length;
        this.serialRxQueue.splice(0, consumed);
        this.triggerRxPulse(consumed);
        return parseInt(match[1], 10) || 0;
      },
      parseFloat: () => {
        const joined = this.serialRxQueue.join('');
        const match = joined.match(/^[\s]*([+-]?(?:\d+\.?\d*|\.\d+))/);
        if (!match) {
          this.serialRxQueue = [];
          return 0;
        }
        const consumed = match[0].length;
        this.serialRxQueue.splice(0, consumed);
        this.triggerRxPulse(consumed);
        return parseFloat(match[1]) || 0;
      },
      setTimeout: () => {},
    });

    const serialPrimary = createSerialApi();

    return {
      ...port8051Consts,
      ...digitalPinConsts,
      ...stmConsts,
      HIGH: 1,
      LOW: 0,
      INPUT: 'INPUT' as const,
      OUTPUT: 'OUTPUT' as const,
      INPUT_PULLUP: 'INPUT_PULLUP' as const,
      INPUT_PULLDOWN: 'INPUT' as const,
      OUTPUT_OPEN_DRAIN: 'OUTPUT' as const,
      LED_BUILTIN: getBoardBuiltinLedPin(this.activeBoardId),
      DHT11: 11,
      DHT22: 22,
      HEX: 16,
      DEC: 10,
      BIN: 2,
      OCT: 8,
      PI: Math.PI,
      TWO_PI: Math.PI * 2,
      HALF_PI: Math.PI / 2,
      DEG_TO_RAD: Math.PI / 180,
      RAD_TO_DEG: 180 / Math.PI,
      millis: () => this.millisClock,
      micros: () => this.millisClock * 1000,
      delay: (ms: number) => {
        this.millisClock += Math.max(0, Number(ms) || 0);
      },
      delayMicroseconds: (us: number) => {
        this.millisClock += Math.max(0, (Number(us) || 0) / 1000);
      },
      pinMode: (pin: number | string, mode: 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP') => {
        const key = normalizePinKey(pin);
        const isPullup = mode === 'INPUT_PULLUP';
        if (isPullup) {
          this.pullupPins.add(key);
        } else {
          this.pullupPins.delete(key);
        }
        const effectiveMode: 'INPUT' | 'OUTPUT' = mode === 'OUTPUT' ? 'OUTPUT' : 'INPUT';
        if (!this.activePendingGpio[key]) {
          this.activePendingGpio[key] = { mode: effectiveMode, value: isPullup ? 1 : 0, analogVal: 0 };
        } else {
          this.activePendingGpio[key].mode = effectiveMode;
          if (isPullup) this.activePendingGpio[key].value = 1;
        }
      },
      digitalWrite: (pin: number | string, val: 0 | 1 | boolean | number) => {
        const key = normalizePinKey(pin);
        if (!this.activePendingGpio[key]) {
          this.activePendingGpio[key] = { mode: 'OUTPUT', value: 0, analogVal: 0 };
        } else {
          this.activePendingGpio[key].mode = 'OUTPUT';
        }
        this.activePendingGpio[key].value = val === 1 || Boolean(val) ? 1 : 0;
        this.activePendingGpio[key].analogVal = 0;
      },
      digitalRead: (pin: number | string): number => {
        const key = normalizePinKey(pin);
        if (this.activePendingGpio[key]?.mode !== 'OUTPUT') {
          const extV = this.readExternalPinVoltage(this.activeSensorContext?.pinVoltages, key);
          if (extV !== undefined) {
            return extV >= this.activeLogicV * 0.6 ? 1 : 0;
          }
          if (this.pullupPins.has(key) || this.pullupPins.has(key.replace(/^[D|GP|GPIO]/i, ''))) {
            return 1;
          }
        }
        return this.activePendingGpio[key] ? this.activePendingGpio[key].value : 0;
      },
      analogRead: (pin: number | string): number => {
        const key = normalizePinKey(pin);
        const pinVoltages = this.activeSensorContext?.pinVoltages;
        if (pinVoltages) {
          const stripped = key.replace(/^[A|pin_A|pin]/i, '');
          const candidates = [key, `A${key}`, `A${stripped}`, stripped, `pin_${key}`, `pin${key}`];
          for (const c of candidates) {
            if (pinVoltages[c] !== undefined) {
              const v = pinVoltages[c];
              return Math.round((Math.max(0, Math.min(this.activeLogicV, v)) / this.activeLogicV) * this.activeAdcMax);
            }
          }
        }
        return this.activePendingGpio[key] ? this.activePendingGpio[key].analogVal : 0;
      },
      analogWrite: (pin: number | string, val: number) => {
        setPinAnalog(pin, val);
      },
      tone: (pin: number | string, frequencyHz: number, durationMs?: number) => {
        const key = normalizePinKey(pin);
        const freq = Math.max(31, Math.min(20000, Math.round(Number(frequencyHz) || 440)));
        if (!this.activePendingGpio[key]) {
          this.activePendingGpio[key] = { mode: 'OUTPUT', value: 1, analogVal: 128, toneHz: freq };
        } else {
          this.activePendingGpio[key].mode = 'OUTPUT';
          this.activePendingGpio[key].value = 1;
          this.activePendingGpio[key].analogVal = 128;
          this.activePendingGpio[key].toneHz = freq;
        }
        if (durationMs && durationMs > 0) {
          this.toneEndMsByPin.set(key, this.millisClock + Number(durationMs));
        } else {
          this.toneEndMsByPin.delete(key);
        }
      },
      noTone: (pin: number | string) => {
        const key = normalizePinKey(pin);
        this.toneEndMsByPin.delete(key);
        if (this.activePendingGpio[key]) {
          this.activePendingGpio[key].value = 0;
          this.activePendingGpio[key].analogVal = 0;
          delete this.activePendingGpio[key].toneHz;
        }
      },
      ledcSetup: (ch: number, freq: number, res: number = 8) => {
        const chNum = Number(ch) || 0;
        const bits = Math.max(1, Math.min(16, Number(res) || 8));
        ledcChannelMaxDutyMap.set(chNum, (1 << bits) - 1);
        if (freq > 0) ledcChannelFreqMap.set(chNum, Number(freq));
      },
      ledcAttachPin: (pin: number | string, ch: number) => {
        ledcChannelPinMap.set(Number(ch) || 0, normalizePinKey(pin));
      },
      ledcAttach: (pin: number | string, freq: number, res: number = 8) => {
        const ch = ledcChannelPinMap.size;
        ledcChannelPinMap.set(ch, normalizePinKey(pin));
        const bits = Math.max(1, Math.min(16, Number(res) || 8));
        ledcChannelMaxDutyMap.set(ch, (1 << bits) - 1);
        if (freq > 0) ledcChannelFreqMap.set(ch, Number(freq));
        return ch;
      },
      ledcWrite: (chOrPin: number | string, duty: number) => {
        const isNum = typeof chOrPin === 'number' || /^\d+$/.test(String(chOrPin).trim());
        const chNum = Number(chOrPin);
        const mappedPin = isNum ? ledcChannelPinMap.get(chNum) : undefined;
        const maxDuty = isNum ? (ledcChannelMaxDutyMap.get(chNum) ?? 255) : 255;
        const freq = isNum ? ledcChannelFreqMap.get(chNum) : undefined;
        setPinAnalog(mappedPin ?? chOrPin, duty, maxDuty, freq);
      },
      pulseIn: (pin?: number | string) => {
        if (pin !== undefined) {
          const pinSensor = findPinSensor(pin);
          if (pinSensor) {
            if (pinSensor.isPowered === false) return 0;
            const d = pinSensor.distanceCm ?? this.activeSensorContext?.distanceCm ?? 45.0;
            return Math.round(d * 58.82);
          }
          // If wired sensor map exists and has ultrasonic sensors, verify pin actually connects or return 0 if wired elsewhere
          if (this.activeSensorContext?.pinSensors) {
            const hasAnyUltrasonic = Object.values(this.activeSensorContext.pinSensors).some(
              (s) => s.type === 'SENSOR_ULTRASONIC' || s.type === 'HC_SR04'
            );
            if (hasAnyUltrasonic) {
              // No ultrasonic connected to THIS pin
              return 0;
            }
          }
        }
        const currentDistance = this.activeSensorContext?.distanceCm ?? 45.0;
        return Math.round(currentDistance * 58.82);
      },
      map: (x: number, in_min: number, in_max: number, out_min: number, out_max: number) => {
        if (in_max === in_min) return out_min;
        return Math.round(((x - in_min) * (out_max - out_min)) / (in_max - in_min) + out_min);
      },
      constrain: (amt: number, low: number, high: number) => {
        return Math.max(low, Math.min(high, amt));
      },
      min: Math.min,
      max: Math.max,
      abs: Math.abs,
      pow: Math.pow,
      sqrt: Math.sqrt,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      random: (minOrMax: number, maxVal?: number) => {
        if (maxVal === undefined) return Math.floor(Math.random() * minOrMax);
        return Math.floor(Math.random() * (maxVal - minOrMax)) + minOrMax;
      },
      randomSeed: () => {},
      Serial: serialPrimary,
      Serial1: serialPrimary,
      Serial2: serialPrimary,
      Wire: {
        begin: () => {},
        setClock: () => {},
        beginTransmission: (addr: number) => this.i2cBus.beginTransmission(addr),
        write: (val: number | string | number[]) => this.i2cBus.write(val),
        endTransmission: () => this.i2cBus.endTransmission(),
        requestFrom: (addr: number, qty: number) => this.i2cBus.requestFrom(addr, qty),
        available: () => this.i2cBus.available(),
        read: () => this.i2cBus.read(),
        peek: () => this.i2cBus.peek(),
      },
      SPI: {
        begin: (sckOrSs?: number | string, miso?: number | string, mosi?: number | string, ss?: number | string) => {
          const pins = this.spiBus.begin(this.activeBoardId, normalizePinKey, sckOrSs, miso, mosi, ss);
          const initPin = (pKey: string, mode: 'INPUT' | 'OUTPUT', value: 0 | 1) => {
            if (!this.activePendingGpio[pKey]) {
              this.activePendingGpio[pKey] = { mode, value, analogVal: 0 };
            } else {
              this.activePendingGpio[pKey].mode = mode;
            }
          };
          initPin(pins.sck, 'OUTPUT', 0);
          initPin(pins.mosi, 'OUTPUT', 0);
          initPin(pins.miso, 'INPUT', 0);
          if (!this.activePendingGpio[pins.ss]) {
            this.activePendingGpio[pins.ss] = { mode: 'OUTPUT', value: 1, analogVal: 0 };
          }
        },
        end: () => this.spiBus.end(),
        beginTransaction: (settings?: { clockHz?: number; bitOrder?: number; dataMode?: number }) =>
          this.spiBus.beginTransaction(settings),
        endTransaction: () => this.spiBus.endTransaction(),
        setBitOrder: (order: number) => this.spiBus.setBitOrder(order),
        setDataMode: (mode: number) => this.spiBus.setDataMode(mode),
        setClockDivider: (div: number) => this.spiBus.setClockDivider(div),
        transfer: (valOrBuf: number | number[], count?: number) => {
          if (Array.isArray(valOrBuf)) {
            const len = count !== undefined ? Math.min(valOrBuf.length, Number(count) || 0) : valOrBuf.length;
            for (let i = 0; i < len; i++) {
              valOrBuf[i] = this.spiBus.transferByte(valOrBuf[i], this.activePendingGpio, normalizePinKey);
            }
            return valOrBuf;
          }
          return this.spiBus.transferByte(valOrBuf, this.activePendingGpio, normalizePinKey);
        },
        transfer16: (val: number) => this.spiBus.transfer16(val, this.activePendingGpio, normalizePinKey),
      },
      SPISettings: (clockHz = 4_000_000, bitOrder = SPI_MSBFIRST, dataMode = SPI_MODE0) => ({
        clockHz: Number(clockHz) || 4_000_000,
        bitOrder: Number(bitOrder),
        dataMode: Number(dataMode),
      }),
      MSBFIRST: SPI_MSBFIRST,
      LSBFIRST: SPI_LSBFIRST,
      SPI_MODE0,
      SPI_MODE1,
      SPI_MODE2,
      SPI_MODE3,
      RISING: 'RISING',
      FALLING: 'FALLING',
      CHANGE: 'CHANGE',
      digitalPinToInterrupt: (pin: number | string) => normalizePinKey(pin),
      attachInterrupt: (pinOrInt: number | string, isr: () => void, mode: string | number) => {
        if (typeof isr !== 'function') return;
        const pinKey = normalizePinKey(pinOrInt);
        const normMode =
          mode === 1 ? 'RISING' : mode === 0 ? 'FALLING' : String(mode || 'CHANGE').toUpperCase();
        this.attachedInterrupts.set(pinKey, { isr, mode: normMode });
        this.prevInterruptPinHigh.set(pinKey, this.resolveInterruptPinHigh(pinKey));
      },
      detachInterrupt: (pinOrInt: number | string) => {
        const pinKey = normalizePinKey(pinOrInt);
        this.attachedInterrupts.delete(pinKey);
        this.prevInterruptPinHigh.delete(pinKey);
      },
      interrupts: () => {
        this.interruptsEnabled = true;
      },
      noInterrupts: () => {
        this.interruptsEnabled = false;
      },
      SSD1306_SWITCHCAPVCC: 0x02,
      SSD1306_EXTERNALVCC: 0x01,
      WHITE: 1,
      SSD1306_WHITE: 1,
      BLACK: 0,
      SSD1306_BLACK: 0,
      INVERSE: 2,
      SSD1306_INVERSE: 2,
      pgm_read_byte: (val: unknown) => Number(val) || 0,
      pgm_read_word: (val: unknown) => Number(val) || 0,
      pgm_read_dword: (val: unknown) => Number(val) || 0,
      Math,
      __createServo,
      __createLcd,
      __createDht,
      __createOneWire,
      __createDallas,
      __createSsd1306: () => ({
        begin: (_vcc = 0x02, addr = 0x3c) => Boolean(this.i2cBus.isDeviceReady(Number(addr) || 0x3c, 'oled')),
        clearDisplay: () => this.i2cBus.oled.clearDisplay(),
        display: () => this.i2cBus.oled.display(),
        width: () => 128,
        height: () => 64,
        cp437: () => {},
        setTextSize: (s: number) => {
          this.i2cBus.oled.textSize = Math.max(1, Math.min(4, Math.floor(Number(s) || 1)));
        },
        setTextColor: (c: number) => {
          this.i2cBus.oled.textColor = Number(c) || 0;
        },
        setCursor: (x: number, y: number) => {
          this.i2cBus.oled.cursorX = Math.floor(Number(x) || 0);
          this.i2cBus.oled.cursorY = Math.floor(Number(y) || 0);
        },
        print: (v: unknown) => this.i2cBus.oled.printText(String(v ?? ''), false),
        println: (v?: unknown) => this.i2cBus.oled.printText(v === undefined ? '' : String(v), true),
        drawPixel: (x: number, y: number, c = 1) => this.i2cBus.oled.drawPixel(x, y, c),
        drawLine: (x0: number, y0: number, x1: number, y1: number, c = 1) => this.i2cBus.oled.drawLine(x0, y0, x1, y1, c),
        drawFastHLine: (x: number, y: number, w: number, c = 1) => this.i2cBus.oled.drawFastHLine(x, y, w, c),
        drawFastVLine: (x: number, y: number, h: number, c = 1) => this.i2cBus.oled.drawFastVLine(x, y, h, c),
        drawRect: (x: number, y: number, w: number, h: number, c = 1) => this.i2cBus.oled.drawRect(x, y, w, h, c),
        fillRect: (x: number, y: number, w: number, h: number, c = 1) => this.i2cBus.oled.fillRect(x, y, w, h, c),
        drawRoundRect: (x: number, y: number, w: number, h: number, r: number, c = 1) => this.i2cBus.oled.drawRoundRect(x, y, w, h, r, c),
        fillRoundRect: (x: number, y: number, w: number, h: number, r: number, c = 1) => this.i2cBus.oled.fillRoundRect(x, y, w, h, r, c),
        drawCircle: (x: number, y: number, r: number, c = 1) => this.i2cBus.oled.drawCircle(x, y, r, c),
        fillCircle: (x: number, y: number, r: number, c = 1) => this.i2cBus.oled.fillCircle(x, y, r, c),
        drawArc: (x: number, y: number, r: number, a1: number, a2: number, a3?: number, a4?: number) => {
          if (a4 !== undefined) {
            this.i2cBus.oled.drawArc(x, y, r, a2, a3 ?? 0, a4, a1);
          } else {
            this.i2cBus.oled.drawArc(x, y, r, a1, a2, a3 ?? 1);
          }
        },
        fillArc: (x: number, y: number, r: number, startAngle: number, endAngle: number, c = 1) =>
          this.i2cBus.oled.fillArc(x, y, r, startAngle, endAngle, c),
        drawEllipse: (x: number, y: number, rx: number, ry: number, c = 1) =>
          this.i2cBus.oled.drawEllipse(x, y, rx, ry, c),
        fillEllipse: (x: number, y: number, rx: number, ry: number, c = 1) =>
          this.i2cBus.oled.fillEllipse(x, y, rx, ry, c),
        drawChar: (x: number, y: number, ch: string | number, c = 1, _bg?: number, size = 1) => {
          const glyphChar = typeof ch === 'number' ? String.fromCharCode(ch) : String(ch ?? ' ');
          this.i2cBus.oled.drawChar(x, y, glyphChar, c, size);
        },
        drawTriangle: (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c = 1) =>
          this.i2cBus.oled.drawTriangle(x0, y0, x1, y1, x2, y2, c),
        fillTriangle: (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c = 1) =>
          this.i2cBus.oled.fillTriangle(x0, y0, x1, y1, x2, y2, c),
        drawBitmap: (x: number, y: number, bitmap: ArrayLike<number>, w: number, h: number, c = 1, bg?: number) =>
          this.i2cBus.oled.drawBitmap(x, y, bitmap, w, h, c, bg),
        invertDisplay: (inv: boolean) => {
          const nextInv = Boolean(inv);
          if (this.i2cBus.oled.inverted !== nextInv && this.i2cBus.oled.revision > 0) {
            this.i2cBus.oled.revision++;
          }
          this.i2cBus.oled.inverted = nextInv;
        },
        setTextWrap: () => {},
        setRotation: () => {},
        setFont: () => {},
        getCursorX: () => this.i2cBus.oled.cursorX,
        getCursorY: () => this.i2cBus.oled.cursorY,
        ssd1306_command: (cmd: number) => {
          this.i2cBus.oled.processI2cPayload([0x00, Number(cmd) & 0xff]);
        },
        startscrollright: () => {},
        startscrollleft: () => {},
        stopscroll: () => {},
        dim: () => {},
      }),
      __createMpu6050: (defaultAddr = 0x68) => {
        const addrNum = Number(defaultAddr) || 0x68;
        return {
          begin: (addr?: number) => {
            const target = Number(addr) || addrNum;
            const ok = Boolean(this.i2cBus.isDeviceReady(target, 'mpu'));
            if (ok) this.i2cBus.wakeMpu();
            return ok;
          },
          initialize: () => {
            this.i2cBus.wakeMpu();
          },
          testConnection: () => Boolean(this.i2cBus.isDeviceReady(addrNum, 'mpu')),
          getAccelX: () => this.i2cBus.getMpuReading(addrNum)?.ax ?? 0,
          getAccelY: () => this.i2cBus.getMpuReading(addrNum)?.ay ?? 0,
          getAccelZ: () => this.i2cBus.getMpuReading(addrNum)?.az ?? 0,
          getGyroX: () => this.i2cBus.getMpuReading(addrNum)?.gx ?? 0,
          getGyroY: () => this.i2cBus.getMpuReading(addrNum)?.gy ?? 0,
          getGyroZ: () => this.i2cBus.getMpuReading(addrNum)?.gz ?? 0,
          getTemperature: () => this.i2cBus.getMpuReading(addrNum)?.tempC ?? 0,
          getEvent: (
            a?: { acceleration?: { x: number; y: number; z: number } },
            g?: { gyro?: { x: number; y: number; z: number } },
            t?: { temperature?: number }
          ) => {
            const r = this.i2cBus.getMpuReading(addrNum);
            if (!r) return false;
            const G = 9.80665;
            const D2R = Math.PI / 180;
            if (a && a.acceleration) {
              a.acceleration.x = Number((r.ax * G).toFixed(3));
              a.acceleration.y = Number((r.ay * G).toFixed(3));
              a.acceleration.z = Number((r.az * G).toFixed(3));
            }
            if (g && g.gyro) {
              g.gyro.x = Number((r.gx * D2R).toFixed(4));
              g.gyro.y = Number((r.gy * D2R).toFixed(4));
              g.gyro.z = Number((r.gz * D2R).toFixed(4));
            }
            if (t) {
              t.temperature = Number(r.tempC.toFixed(2));
            }
            return true;
          },
        };
      },
    };
  }

  private compileProgram(code: string): {
    runSetup: () => void;
    runLoop: () => Generator<number, void, unknown>;
  } {
    const setupMatch = this.extractVoidFunction(code, 'setup');
    const loopMatch = this.extractVoidFunction(code, 'loop');

    let globalsCode = code;
    let setupBody = '';
    let loopBody = '';

    if (setupMatch || loopMatch) {
      const ranges: { start: number; end: number }[] = [];
      if (setupMatch) ranges.push({ start: setupMatch.start, end: setupMatch.end });
      if (loopMatch) ranges.push({ start: loopMatch.start, end: loopMatch.end });
      ranges.sort((a, b) => b.start - a.start);

      for (const r of ranges) {
        globalsCode = globalsCode.slice(0, r.start) + '\n' + globalsCode.slice(r.end);
      }

      setupBody = setupMatch ? this.transpileArduinoToJs(setupMatch.body) : '';
      loopBody = loopMatch
        ? this.transpileArduinoToJs(loopMatch.body)
            .replace(/\bdelay\s*\(([^)]+)\)\s*;?/g, 'yield (Number($1) || 0);')
            .replace(/\bdelayMicroseconds\s*\(([^)]+)\)\s*;?/g, 'yield Math.max(0, (Number($1) || 0) / 1000);')
        : '';
    } else {
      globalsCode = '';
      setupBody = '';
      loopBody = this.transpileArduinoToJs(code)
        .replace(/\bdelay\s*\(([^)]+)\)\s*;?/g, 'yield (Number($1) || 0);')
        .replace(/\bdelayMicroseconds\s*\(([^)]+)\)\s*;?/g, 'yield Math.max(0, (Number($1) || 0) / 1000);');
    }

    const transpiledGlobals = this.transpileArduinoToJs(globalsCode);

    const SHADOWED_GLOBALS = [
      'window', 'document', 'globalThis', 'self',
      'localStorage', 'sessionStorage', 'fetch',
      'XMLHttpRequest', 'WebSocket', 'Function',
    ];

    const PORT8051_PARAMS = [
      'P0_0', 'P0_1', 'P0_2', 'P0_3', 'P0_4', 'P0_5', 'P0_6', 'P0_7',
      'P1_0', 'P1_1', 'P1_2', 'P1_3', 'P1_4', 'P1_5', 'P1_6', 'P1_7',
      'P2_0', 'P2_1', 'P2_2', 'P2_3', 'P2_4', 'P2_5', 'P2_6', 'P2_7',
      'P3_0', 'P3_1', 'P3_2', 'P3_3', 'P3_4', 'P3_5', 'P3_6', 'P3_7',
    ] as const;

    const STM_PARAMS = [
      'PC13', 'PC14', 'PC15',
      'PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7', 'PA8', 'PA9', 'PA10', 'PA11', 'PA12', 'PA15',
      'PB0', 'PB1', 'PB3', 'PB4', 'PB5', 'PB6', 'PB7', 'PB8', 'PB9', 'PB10', 'PB11', 'PB12',
    ] as const;

    const GPIO_CONST_PARAMS = [
      ...Array.from({ length: 54 }, (_, i) => `D${i}`),
      ...Array.from({ length: 29 }, (_, i) => `GP${i}`),
      ...Array.from({ length: 49 }, (_, i) => `GPIO${i}`),
      ...Array.from({ length: 16 }, (_, i) => `A${i}`),
    ];

    const SANDBOX_PARAMS = [
      'pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'tone', 'noTone',
      'ledcSetup', 'ledcAttachPin', 'ledcAttach', 'ledcWrite', 'pulseIn', 'map', 'constrain',
      'min', 'max', 'abs', 'pow', 'sqrt', 'sin', 'cos', 'tan', 'random', 'randomSeed',
      'delay', 'delayMicroseconds', 'millis', 'micros',
      'Serial', 'Serial1', 'Serial2', 'Wire', 'SPI', 'SPISettings',
      'MSBFIRST', 'LSBFIRST', 'SPI_MODE0', 'SPI_MODE1', 'SPI_MODE2', 'SPI_MODE3',
      'RISING', 'FALLING', 'CHANGE', 'digitalPinToInterrupt', 'attachInterrupt', 'detachInterrupt', 'interrupts', 'noInterrupts',
      'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'INPUT_PULLDOWN', 'OUTPUT_OPEN_DRAIN',
      'LED_BUILTIN', 'DHT11', 'DHT22', 'HEX', 'DEC', 'BIN', 'OCT',
      'SSD1306_SWITCHCAPVCC', 'SSD1306_EXTERNALVCC', 'WHITE', 'SSD1306_WHITE', 'BLACK', 'SSD1306_BLACK', 'INVERSE', 'SSD1306_INVERSE',
      'pgm_read_byte', 'pgm_read_word', 'pgm_read_dword',
      'PI', 'TWO_PI', 'HALF_PI', 'DEG_TO_RAD', 'RAD_TO_DEG', 'Math',
      '__createServo', '__createLcd', '__createDht', '__createOneWire', '__createDallas', '__createSsd1306', '__createMpu6050',
      ...PORT8051_PARAMS,
      ...STM_PARAMS,
      ...GPIO_CONST_PARAMS,
    ];

    const factoryBody = `
      "use strict";
      let __ops = 0;
      ${transpiledGlobals}

      function __runSetup() {
        let __ops = 0;
        ${setupBody}
      }

      function* __runLoop() {
        let __ops = 0;
        ${loopBody}
      }

      return {
        runSetup: __runSetup,
        runLoop: __runLoop,
      };
    `;

    const sandbox = this.createSandboxDelegates();
    const factoryFn = new Function(...SANDBOX_PARAMS, ...SHADOWED_GLOBALS, factoryBody);
    const sAny = sandbox as unknown as Record<string, unknown>;
    const argValues = SANDBOX_PARAMS.map((k) => sAny[k]);
    const shadowedArgs = SHADOWED_GLOBALS.map(() => undefined);

    const program = factoryFn(...argValues, ...shadowedArgs);

    return program;
  }

  /**
   * Executes a single evaluation cycle of the firmware code.
   */
  public executeCycle(
    firmware: FirmwareState,
    sensorContext?: SensorContext
  ): McuExecutionResult {
    const boardId = firmware.boardId || 'arduino-uno';
    const boardSpec = TARGET_BOARDS.find((b) => b.id === boardId);
    this.activeBoardId = boardId;
    if (sensorContext?.baudRate || firmware.baudRate) {
      this.activeBaudRate = sensorContext?.baudRate || firmware.baudRate || this.activeBaudRate;
    }

    if (boardSpec && !boardSpec.isExecutable) {
      return {
        serialLines: [`[ERROR] Execution halted: ${boardSpec.name} is marked non-executable in browser.`],
        gpioUpdates: this.gpio,
        executionError: `Simulation is disabled for ${boardSpec.name}. Target does not have a verified in-browser cycle-accurate simulation engine. Use this board for code generation, syntax diagnostics, and downloadable ${boardSpec.buildFormat} firmware flashing.`,
        txActive: false,
        rxActive: false,
        baudRate: this.activeBaudRate,
      };
    }

    // Halt execution cleanly when locked by electrical fault or explicit pause
    if (this.isPaused || sensorContext?.isFaultLocked) {
      this.lastTickMs = Date.now();
      return {
        serialLines: [],
        gpioUpdates: this.gpio,
        txActive: false,
        rxActive: false,
        baudRate: this.activeBaudRate,
        lcdLines: [...this.lcdLines] as [string, string],
        lcdBacklight: this.lcdBacklight,
      };
    }

    // EI House Lab MCU power verification: drop GPIO to 0V and reset execution state if unpowered
    if (sensorContext?.isPowered === false) {
      for (const key of Object.keys(this.gpio)) {
        this.gpio[key] = { mode: 'INPUT', value: 0, analogVal: 0 };
      }
      this.setupExecuted = false;
      this.activeLoopGen = null;
      this.delayUntilMs = 0;
      this.lastTickMs = Date.now();
      this.txLedUntilMs = 0;
      this.rxLedUntilMs = 0;
      return {
        serialLines: ['[PWR] Board unpowered: Plug in USB Cable or DC Barrel Jack to start firmware execution.'],
        gpioUpdates: { ...this.gpio },
        txActive: false,
        rxActive: false,
        baudRate: this.activeBaudRate,
      };
    }

    // Hard Security Sandbox Seal
    const rawCode = firmware.code || '';
    const codeNoCommentsOrStrings = this.stripCommentsAndStrings(rawCode);
    const securityMatch = codeNoCommentsOrStrings.match(
      /\b(window|document|globalThis|self|localStorage|sessionStorage|indexedDB|cookie|fetch|XMLHttpRequest|WebSocket|EventSource|navigator|location|history|eval|Function|constructor|__proto__|prototype|import|require|process)\b/
    );
    if (securityMatch) {
      const token = securityMatch[0];
      const errMsg = `[SECURITY] Blocked disallowed browser/JS API in firmware code: ${token}`;
      return {
        serialLines: [errMsg],
        gpioUpdates: this.gpio,
        executionError: errMsg,
        txActive: false,
        rxActive: false,
        baudRate: this.activeBaudRate,
      };
    }

    const now = Date.now();
    const dt = Math.min(50, Math.max(1, now - this.lastTickMs));
    this.lastTickMs = now;
    this.millisClock += dt;
    this.stepCount++;

    // Expire finite-duration tone() calls accurately
    for (const [tPin, endMs] of Array.from(this.toneEndMsByPin.entries())) {
      if (this.millisClock >= endMs) {
        this.toneEndMsByPin.delete(tPin);
        if (this.gpio[tPin]) {
          this.gpio[tPin] = { ...this.gpio[tPin], value: 0, analogVal: 0 };
          delete this.gpio[tPin].toneHz;
        }
      }
    }

    const is3v3 = /esp32|esp8266|rp2040|rp2350|pico|stm32/i.test(boardId);
    const is10BitAdc = /arduino|at89|esp8266/i.test(boardId);
    this.activeLogicV = is3v3 ? 3.3 : 5.0;
    this.activeAdcMax = is10BitAdc ? 1023 : 4095;
    this.activePendingGpio = { ...this.gpio };
    this.activeSerialOut = [];
    this.activeSensorContext = sensorContext;
    this.i2cBus.setDevices(sensorContext?.i2cDevices);
    this.spiBus.setDevices(sensorContext?.spiDevices);

    try {
      // Evaluate external hardware interrupts even while a blocking delay timer is active
      if (this.setupExecuted) {
        this.evaluateExternalInterrupts();
      }

      // Non-blocking delay check: hold state while delay timer has not elapsed
      if (this.millisClock < this.delayUntilMs) {
        this.gpio = this.activePendingGpio;
        return {
          serialLines: this.activeSerialOut,
          gpioUpdates: this.gpio,
          txActive: now < this.txLedUntilMs,
          rxActive: now < this.rxLedUntilMs,
          baudRate: this.activeBaudRate,
          lcdLines: [...this.lcdLines] as [string, string],
          lcdBacklight: this.lcdBacklight,
          spiState: this.spiBus.getState(),
          ...(this.i2cBus.oled.revision > 0
            ? {
                oledFrame: this.i2cBus.oled.exportBytes(),
                oledInverted: this.i2cBus.oled.inverted,
                oledRevision: this.i2cBus.oled.revision,
              }
            : {}),
        };
      }

      // Compile/instantiate program if changed or board switched
      if (!this.compiledProgram || this.cachedCode !== firmware.code || this.cachedBoardId !== boardId) {
        this.cachedCode = firmware.code;
        this.cachedBoardId = boardId;
        this.compiledProgram = null;
        this.activeLoopGen = null;
        this.delayUntilMs = 0;
        this.setupExecuted = false;
        this.attachedInterrupts.clear();
        this.prevInterruptPinHigh.clear();
        this.interruptsEnabled = true;
        this.spiBus.reset(boardId);
        this.spiBus.setDevices(sensorContext?.spiDevices);
        this.compiledProgram = this.compileProgram(firmware.code);
      }

      if (!this.setupExecuted) {
        this.compiledProgram.runSetup();
        this.setupExecuted = true;
        this.evaluateExternalInterrupts();
      }

      // Real-time 1:1 delay cadence: allow short Arduino delays (e.g. delay(15) in Servo sweep) to step smoothly
      const maxSlicesPerFrame = 32;
      for (let slice = 0; slice < maxSlicesPerFrame && this.millisClock >= this.delayUntilMs; slice++) {
        if (!this.activeLoopGen) {
          this.activeLoopGen = this.compiledProgram.runLoop();
        }
        const step = this.activeLoopGen.next();
        if (step.done) {
          this.activeLoopGen = null;
          break;
        }
        if (typeof step.value === 'number' && step.value > 0) {
          const base =
            this.delayUntilMs > 0 && this.delayUntilMs <= this.millisClock && this.millisClock - this.delayUntilMs < dt
              ? this.delayUntilMs
              : this.millisClock;
          this.delayUntilMs = base + step.value;
        } else {
          break;
        }
      }

      // Flush any trailing print() output without println() if code expects partial lines visible
      if (this.serialPartialLine.length > 0 && !this.activeLoopGen) {
        this.activeSerialOut.push(`[${Math.floor(this.millisClock)}ms] ${this.serialPartialLine}`);
        this.serialPartialLine = '';
      }

      this.gpio = this.activePendingGpio;
      if (this.activeSerialOut.length > 0) {
        this.serialBuffer.push(...this.activeSerialOut);
        if (this.serialBuffer.length > 200) {
          this.serialBuffer = this.serialBuffer.slice(-200);
        }
      }

      const txRx = this.getTxRxState();
      return {
        serialLines: this.activeSerialOut,
        gpioUpdates: this.gpio,
        txActive: txRx.txActive,
        rxActive: txRx.rxActive,
        baudRate: txRx.baudRate,
        lcdLines: [...this.lcdLines] as [string, string],
        lcdBacklight: this.lcdBacklight,
        spiState: this.spiBus.getState(),
        ...(this.i2cBus.oled.revision > 0
          ? {
              oledFrame: this.i2cBus.oled.exportBytes(),
              oledInverted: this.i2cBus.oled.inverted,
              oledRevision: this.i2cBus.oled.revision,
            }
          : {}),
      };
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Firmware execution runtime fault';
      const serialErr = `[RUNTIME ERROR] ${errMsg}`;
      this.activeSerialOut.push(serialErr);
      this.serialBuffer.push(serialErr);
      this.activeLoopGen = null;
      return {
        serialLines: this.activeSerialOut,
        gpioUpdates: this.gpio,
        executionError: errMsg,
        txActive: true,
        rxActive: Date.now() < this.rxLedUntilMs,
        baudRate: this.activeBaudRate,
      };
    }
  }
}
