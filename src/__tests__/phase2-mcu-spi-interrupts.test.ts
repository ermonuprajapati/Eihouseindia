import { describe, it, expect, beforeEach } from 'vitest';
import { VirtualMcuRuntime, getBoardBuiltinLedPin } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import { TARGET_BOARDS } from '@/modules/engineering-lab/embedded-engine/board-definitions';
import { COMPONENT_CATALOG } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { resolveMcuLedState } from '@/modules/engineering-lab/studio-3d/models/mcu-led-utils';
import { resolve3DModelType } from '@/modules/engineering-lab/studio-3d/resolve-3d-model';
import { FirmwareState } from '@/modules/engineering-lab/types';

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

describe('Phase 2: All MCUs Executable + SPI Bus + External Interrupts', () => {
  let mcu: VirtualMcuRuntime;

  beforeEach(() => {
    mcu = new VirtualMcuRuntime();
  });

  it('executes SPI.begin / beginTransaction / transfer / endTransaction / end and dispatches only when CS is LOW', () => {
    const code = `#include <SPI.h>
void setup() {
  Serial.begin(115200);
  pinMode(10, OUTPUT);
  digitalWrite(10, HIGH);
  SPI.begin();
}
void loop() {
  SPI.beginTransaction(SPISettings(4000000, MSBFIRST, SPI_MODE0));
  int idleByte = SPI.transfer(0x00);
  digitalWrite(10, LOW);
  int hi = SPI.transfer(0x00);
  int lo = SPI.transfer(0x00);
  digitalWrite(10, HIGH);
  SPI.endTransaction();
  int raw12 = ((hi << 8) | lo) >> 3;
  Serial.print("IDLE=");
  Serial.print(idleByte);
  Serial.print(" TEMP=");
  Serial.println(raw12 * 0.25);
  SPI.end();
  delay(200);
}`;
    const fw = makeFirmware(code, 'arduino-uno');
    const res = mcu.executeCycle(fw, {
      isPowered: true,
      spiDevices: [
        {
          csPin: 10,
          type: 'MAX6675',
          temperatureC: 100.0,
        },
      ],
    });

    expect(res.executionError).toBeUndefined();
    expect(res.serialLines.some((l) => l.includes('IDLE=255 TEMP=100'))).toBe(true);
    expect(res.spiState?.initialized).toBe(false);
    expect(res.spiState?.inTransaction).toBe(false);
    expect(res.spiState?.pins).toEqual({ sck: '13', miso: '12', mosi: '11', ss: '10' });
    expect(res.spiState?.transferCount).toBe(3);
  });

  it('detects RISING, FALLING, and CHANGE external interrupts across voltage threshold transitions and supports detachInterrupt', () => {
    const code = `volatile int riseCount = 0;
volatile int fallCount = 0;
volatile int changeCount = 0;

void onRise() { riseCount++; }
void onFall() { fallCount++; }
void onChange() { changeCount++; }

void setup() {
  Serial.begin(115200);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(4, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), onRise, RISING);
  attachInterrupt(digitalPinToInterrupt(3), onFall, FALLING);
  attachInterrupt(digitalPinToInterrupt(4), onChange, CHANGE);
}

void loop() {
  Serial.print("R=");
  Serial.print(riseCount);
  Serial.print(" F=");
  Serial.print(fallCount);
  Serial.print(" C=");
  Serial.println(changeCount);
  if (riseCount >= 1) {
    detachInterrupt(digitalPinToInterrupt(2));
  }
}`;
    const fw = makeFirmware(code, 'arduino-uno');

    // Tick 1: initial baseline LOW
    const t1 = mcu.executeCycle(fw, {
      isPowered: true,
      pinVoltages: { '2': 0.1, '3': 4.9, '4': 0.0 },
    });
    expect(t1.executionError).toBeUndefined();
    expect(t1.serialLines.some((l) => l.includes('R=0 F=0 C=0'))).toBe(true);

    // Tick 2: pin 2 RISING (0.1->4.8), pin 3 stays HIGH, pin 4 RISING (0.0->5.0 => CHANGE #1)
    const t2 = mcu.executeCycle(fw, {
      isPowered: true,
      pinVoltages: { '2': 4.8, '3': 4.9, '4': 5.0 },
    });
    expect(t2.serialLines.some((l) => l.includes('R=1 F=0 C=1'))).toBe(true);

    // Tick 3: pin 2 falls back LOW, pin 3 FALLING (4.9->0.2), pin 4 FALLING (5.0->0.2 => CHANGE #2)
    const t3 = mcu.executeCycle(fw, {
      isPowered: true,
      pinVoltages: { '2': 0.2, '3': 0.2, '4': 0.2 },
    });
    expect(t3.serialLines.some((l) => l.includes('R=1 F=1 C=2'))).toBe(true);

    // Tick 4: pin 2 rises again, but was detached in loop -> R must stay 1
    const t4 = mcu.executeCycle(fw, {
      isPowered: true,
      pinVoltages: { '2': 4.9, '3': 0.2, '4': 0.2 },
    });
    expect(t4.serialLines.some((l) => l.includes('R=1 F=1 C=2'))).toBe(true);
  });

  it('enables esp32-s3, esp32-c3, stm32f103, stm32-nucleo-f401, rp2350, and esp8266 with accurate built-in LED states', () => {
    const cases: Array<{
      boardId: string;
      expectedBuiltin: string | number;
      ledVal: 0 | 1;
      pinKeys: (string | number)[];
      activeLow?: boolean;
      code?: string;
    }> = [
      {
        boardId: 'esp32-s3',
        expectedBuiltin: 48,
        ledVal: 1,
        pinKeys: ['48', 'GPIO48', 48],
      },
      {
        boardId: 'esp32-c3',
        expectedBuiltin: 8,
        ledVal: 1,
        pinKeys: ['8', 'GPIO8', 8],
      },
      {
        boardId: 'stm32f103',
        expectedBuiltin: 'PC13',
        ledVal: 0,
        pinKeys: ['PC13', 'C13'],
        activeLow: true,
      },
      {
        boardId: 'stm32-nucleo-f401',
        expectedBuiltin: 'PA5',
        ledVal: 1,
        pinKeys: ['PA5', 13],
      },
      {
        boardId: 'rp2350',
        expectedBuiltin: 'GP25',
        ledVal: 1,
        pinKeys: ['GP25', '25', 25],
      },
      {
        boardId: 'esp8266',
        expectedBuiltin: 2,
        ledVal: 0,
        pinKeys: ['2', 'D4', 'GPIO2', 2],
        activeLow: true,
        code: `void setup() { pinMode(D4, OUTPUT); }
void loop() { digitalWrite(D4, LOW); }`,
      },
    ];

    for (const c of cases) {
      const board = TARGET_BOARDS.find((b) => b.id === c.boardId);
      expect(board, `${c.boardId} missing from TARGET_BOARDS`).toBeDefined();
      expect(board!.isExecutable).toBe(true);
      expect(getBoardBuiltinLedPin(c.boardId)).toBe(c.expectedBuiltin);

      const boardMcu = new VirtualMcuRuntime();
      const sketch =
        c.code ??
        `void setup() { pinMode(LED_BUILTIN, OUTPUT); }
void loop() { digitalWrite(LED_BUILTIN, ${c.ledVal === 1 ? 'HIGH' : 'LOW'}); }`;
      const res = boardMcu.executeCycle(makeFirmware(sketch, c.boardId), { isPowered: true });
      expect(res.executionError).toBeUndefined();

      const leds = resolveMcuLedState({
        isPowered: true,
        isSimulating: true,
        gpioStates: res.gpioUpdates,
        pinKeys: c.pinKeys,
        activeLow: Boolean(c.activeLow),
      });
      expect(leds.pwrLedOn).toBe(true);
      expect(leds.userLedOn).toBe(true);
      expect(leds.userLedBrightness).toBe(1);
    }
  });

  it('fixes ESP8266_NODEMCU catalog model3d so it resolves to ESP8266_NODEMCU instead of esp32_wroom_32', () => {
    const nodemcu = COMPONENT_CATALOG.find((c) => c.type === 'ESP8266_NODEMCU');
    expect(nodemcu).toBeDefined();
    expect(nodemcu!.model3d).toBe('esp8266_nodemcu');
    expect(nodemcu!.model3d).not.toBe('esp32_wroom_32');
    expect(
      resolve3DModelType(nodemcu!.type, nodemcu!.footprint, { model3d: nodemcu!.model3d })
    ).toBe('ESP8266_NODEMCU');
  });
});
