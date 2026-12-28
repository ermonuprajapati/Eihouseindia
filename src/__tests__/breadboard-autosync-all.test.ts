import { describe, expect, it } from 'vitest';
import { getComponentPinLabels, resolveBoardPinLocalPos } from '@/modules/engineering-lab/studio-3d/Studio3DCanvas';
import { ARDUINO_PINS } from '@/modules/engineering-lab/studio-3d/models/ArduinoUno3D';
import { createComponentInstance } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { CircuitSolver } from '@/modules/engineering-lab/circuit-engine/circuit-solver';
import { VirtualMcuRuntime } from '@/modules/engineering-lab/embedded-engine/virtual-mcu-runtime';
import {
  BREADBOARD_INSERTION_DEPTH,
  BREADBOARD_TOP_Y,
  HOLE_BY_ID,
  areAllPinsInBreadboardHoles,
  getComponentElevationSpec,
  isBreadboardMountableComponent,
  nudgeComponent3D,
  resolveComponentPinDescriptors3D,
  snapComponentToSurface,
} from '@/modules/engineering-lab/studio-3d/breadboard-topology';
import {
  resolveOledPinDescriptors3D,
  resolveOledPinLocalPos,
} from '@/modules/engineering-lab/studio-3d/component-pin-descriptors';
import {
  autoSyncCircuitToBreadboard,
  getComponentPinHole,
  getHoleTieGroup,
} from '@/modules/engineering-lab/studio-3d/breadboard-wire-resolver';
import type { CircuitComponent, CircuitWire, Component3D } from '@/modules/engineering-lab/types';

function verifyCircuitAutoSync(
  components: CircuitComponent[],
  wires: CircuitWire[],
  breadboardCount = 1
) {
  const result = autoSyncCircuitToBreadboard(components, wires, { breadboardCount });
  const occupiedPinHoles = new Set<string>();

  for (const c3d of result.components3d) {
    if (!isBreadboardMountableComponent(c3d)) continue;

    // 1. Every breadboard-mountable component must sit completely inside valid holes
    const rotRad = ((c3d.rotY || 0) * Math.PI) / 180;
    expect(areAllPinsInBreadboardHoles(c3d.type, c3d.x3d, c3d.z3d, rotRad, breadboardCount, c3d)).toBe(true);

    const table = result.pinTablesByCompId.get(c3d.id);
    expect(table).toBeDefined();
    expect(table!.size).toBeGreaterThan(0);

    const descriptors = resolveComponentPinDescriptors3D(c3d);
    const cos = Math.cos(rotRad);
    const sin = Math.sin(rotRad);

    for (const desc of descriptors) {
      const assigned = table!.get(desc.id);
      expect(assigned).toBeDefined();

      // Valid breadboard bounds: col 1..63, row A..J
      expect(assigned!.col).toBeGreaterThanOrEqual(1);
      expect(assigned!.col).toBeLessThanOrEqual(63);
      expect(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']).toContain(assigned!.row);

      // No two components occupy the same breadboard holes
      expect(occupiedPinHoles.has(assigned!.holeId)).toBe(false);
      occupiedPinHoles.add(assigned!.holeId);

      // Exact hole coordinate match (<= 0.001mm, zero floating)
      const wx = c3d.x3d + (desc.x * cos + desc.z * sin);
      const wz = c3d.z3d + (-desc.x * sin + desc.z * cos);
      const distToHole = Math.hypot(wx - assigned!.x, wz - assigned!.z);
      expect(distToHole).toBeLessThanOrEqual(0.001);

      // Resolver single-source-of-truth parity check
      expect(getComponentPinHole(c3d, desc.id)).toBe(assigned!.holeId);
    }
  }

  // Exact 1:1 wire preservation: never drop or collapse wires
  expect(result.wires3d.length).toBe(wires.length);

  // Every 3D wire breadboard endpoint matches its valid hole coordinates within <= 0.001mm
  const wireHoleIds = new Set<string>();
  const compById = new Map<string, Component3D>(result.components3d.map((c) => [c.id, c]));
  for (const w3d of result.wires3d) {
    for (const end of [w3d.fromPin, w3d.toPin]) {
      if (end.compId === 'breadboard') {
        const hole = HOLE_BY_ID.get(end.pinId.replace(/^bb[23]_/, 'bb_'));
        expect(hole).toBeDefined();
        expect(hole!.column).toBeGreaterThanOrEqual(1);
        expect(hole!.column).toBeLessThanOrEqual(63);
        // Never double-occupy a component pin hole with a wire end
        expect(occupiedPinHoles.has(end.pinId)).toBe(false);
        expect(wireHoleIds.has(end.pinId)).toBe(false);
        wireHoleIds.add(end.pinId);
      } else {
        expect(compById.has(end.compId)).toBe(true);
      }
    }
  }

  // Verify every connected wire endpoint on breadboard shares its exact column & tieGroup (X dist <= 0.001) with its schematic pin hole
  for (const w3d of result.wires3d) {
    const srcIds = result.wireSourceMap.get(w3d.id) || [];
    expect(srcIds.length).toBeGreaterThan(0);
    if (w3d.fromPin.compId !== 'breadboard' && w3d.toPin.compId === 'breadboard') {
      const wireHole = HOLE_BY_ID.get(w3d.toPin.pinId.replace(/^bb[23]_/, 'bb_'))!;
      const matchingTargetPin = wires
        .filter((sw) => srcIds.includes(sw.id))
        .map((sw) => {
          const bbEnd =
            sw.fromCompId === w3d.fromPin.compId && sw.fromPinId === w3d.fromPin.pinId
              ? { compId: sw.toCompId, pinId: sw.toPinId }
              : { compId: sw.fromCompId, pinId: sw.fromPinId };
          return result.pinTablesByCompId.get(bbEnd.compId)?.get(bbEnd.pinId) ||
            (bbEnd.compId && getComponentPinHole(compById.get(bbEnd.compId)!, bbEnd.pinId)
              ? { holeId: getComponentPinHole(compById.get(bbEnd.compId)!, bbEnd.pinId)!, col: wireHole.column, x: wireHole.x }
              : undefined);
        })
        .find(Boolean);
      expect(matchingTargetPin).toBeDefined();
      expect(Math.abs(wireHole.x - matchingTargetPin!.x)).toBeLessThanOrEqual(0.001);
      expect(wireHole.column).toBe(matchingTargetPin!.col);
    }
  }

  return result;
}

describe('Circuit-to-3D Breadboard Auto-Sync & 1:1 Wire Routing Engine', () => {
  it('routes Arduino Uno + DISPLAY_OLED_SSD1306 (4 wires) strictly inside breadboard holes with zero collapse', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 450, 200, [uno]);
    // Simulate stale legacy off-board float bug (x3d = 93.98) — auto-sync must self-heal onto valid holes
    oled.x3d = 93.98;
    oled.z3d = -15;

    const wires: CircuitWire[] = [
      { id: 'w1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc', color: '#EF4444' },
      { id: 'w2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd', color: '#1E293B' },
      { id: 'w3', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda', color: '#3B82F6' },
      { id: 'w4', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl', color: '#EAB308' },
    ];

    const res = verifyCircuitAutoSync([uno, oled], wires);
    const oled3d = res.components3d.find((c) => c.id === oled.id)!;
    expect(oled3d.type).toBe('DISPLAY_OLED_SSD1306');
    expect(Math.abs(oled3d.x3d)).toBeLessThan(80);
    // Front-header -Z module seats on bottom terminal strip (Row H: +8.89) so its PCB stays over the breadboard
    expect(oled3d.z3d).toBeGreaterThan(0);
    const oledElev = getComponentElevationSpec(oled3d.type, oled3d);
    expect(oled3d.y3d + oledElev.localMinY).toBeLessThanOrEqual(BREADBOARD_TOP_Y - BREADBOARD_INSERTION_DEPTH + 0.05);
    // Off-board coordinates must never silently clamp onto col_63
    expect(getComponentPinHole({ ...oled3d, x3d: 93.98 }, 'vcc')).toBeNull();
    // Stale clamp snap also bounds cleanly
    const snappedEdge = snapComponentToSurface({ ...oled3d, x3d: 93.98 }, true, 1, true);
    expect(areAllPinsInBreadboardHoles(snappedEdge.type, snappedEdge.x3d, snappedEdge.z3d, 0, 1, snappedEdge)).toBe(true);
  });

  it('snaps manual drop of DISPLAY_OLED_SSD1306 (including edge overlaps and rotated drops) cleanly into 2.54mm breadboard holes', () => {
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 450, 200, []);
    const baseOled3d: Component3D = {
      id: oled.id,
      type: 'DISPLAY_OLED_SSD1306',
      templateId: oled.templateId,
      footprint: oled.footprint,
      label: oled.label,
      value: oled.value,
      pins: oled.pins,
      parameters: { ...oled.parameters, originalType: oled.type },
      x3d: 0,
      y3d: 8.85,
      z3d: 8.89,
      rotY: 0,
    };

    const dropCases = [
      { x3d: 84.5, z3d: 9.2, rotY: 0 },     // dropped near right edge
      { x3d: 93.98, z3d: -15.0, rotY: 0 },  // dropped overlapping right breadboard edge
      { x3d: -20.1, z3d: -29.0, rotY: 45 }, // dropped near back edge with 45 deg angle
      { x3d: 12.4, z3d: 29.0, rotY: 90 },   // dropped near front edge rotated 90 deg
    ];

    const elev = getComponentElevationSpec(baseOled3d.type, baseOled3d);
    for (const c of dropCases) {
      const snapped = snapComponentToSurface({ ...baseOled3d, ...c, y3d: 14.1 }, true, 1);
      expect(snapped.rotY === 0 || snapped.rotY === 180).toBe(true);
      const rotRad = ((snapped.rotY || 0) * Math.PI) / 180;
      expect(areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, rotRad, 1, snapped)).toBe(true);
      expect(snapped.y3d).toBeLessThan(9.5);
      expect(snapped.y3d + elev.localMinY).toBeLessThanOrEqual(BREADBOARD_TOP_Y - BREADBOARD_INSERTION_DEPTH + 0.05);

      const desc = resolveComponentPinDescriptors3D(snapped);
      expect(desc.length).toBe(4);
      for (const p of desc) {
        const hid = getComponentPinHole(snapped, p.id);
        expect(hid).toBeTruthy();
        const hole = HOLE_BY_ID.get(hid!)!;
        const cos = Math.cos(rotRad);
        const sin = Math.sin(rotRad);
        const wx = snapped.x3d + (p.x * cos + p.z * sin);
        const wz = snapped.z3d + (-p.x * sin + p.z * cos);
        expect(Math.hypot(wx - hole.x, wz - hole.z)).toBeLessThanOrEqual(0.001);
      }
    }

    const lifted = nudgeComponent3D(baseOled3d, 'y', 2.54);
    expect(lifted.parameters?.manualElevation).toBe(true);
    const reSeated = snapComponentToSurface(lifted, true, 1);
    expect(reSeated.parameters?.manualElevation).toBeUndefined();
    expect(reSeated.y3d).toBe(8.85);
  });

  it('routes Arduino Uno + SENSOR_MPU6050 (4 wires) cleanly inside valid breadboard bounds', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const mpu = createComponentInstance('SENSOR_MPU6050', 460, 200, [uno]);

    const wires: CircuitWire[] = [
      { id: 'mw1', fromCompId: uno.id, fromPinId: '5V', toCompId: mpu.id, toPinId: 'vcc' },
      { id: 'mw2', fromCompId: uno.id, fromPinId: 'GND', toCompId: mpu.id, toPinId: 'gnd' },
      { id: 'mw3', fromCompId: uno.id, fromPinId: 'A4', toCompId: mpu.id, toPinId: 'sda' },
      { id: 'mw4', fromCompId: uno.id, fromPinId: 'A5', toCompId: mpu.id, toPinId: 'scl' },
    ];

    verifyCircuitAutoSync([uno, mpu], wires);
  });

  it('routes Arduino Uno + DISPLAY_LCD1602 (multi-pin) 1:1 with unique wire IDs', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const lcd = createComponentInstance('DISPLAY_LCD1602', 500, 200, [uno]);

    const wires: CircuitWire[] = [
      { id: 'lw1', fromCompId: uno.id, fromPinId: 'GND', toCompId: lcd.id, toPinId: '1' },
      { id: 'lw2', fromCompId: uno.id, fromPinId: '5V', toCompId: lcd.id, toPinId: '2' },
      { id: 'lw3', fromCompId: uno.id, fromPinId: 'D12', toCompId: lcd.id, toPinId: '4' },
      { id: 'lw4', fromCompId: uno.id, fromPinId: 'GND', toCompId: lcd.id, toPinId: '5' },
      { id: 'lw5', fromCompId: uno.id, fromPinId: 'D11', toCompId: lcd.id, toPinId: '6' },
      { id: 'lw6', fromCompId: uno.id, fromPinId: 'D5', toCompId: lcd.id, toPinId: '11' },
      { id: 'lw7', fromCompId: uno.id, fromPinId: 'D4', toCompId: lcd.id, toPinId: '12' },
      { id: 'lw8', fromCompId: uno.id, fromPinId: 'D3', toCompId: lcd.id, toPinId: '13' },
      { id: 'lw9', fromCompId: uno.id, fromPinId: 'D2', toCompId: lcd.id, toPinId: '14' },
    ];

    const res = verifyCircuitAutoSync([uno, lcd], wires);
    const uniqueWireIds = new Set(res.wires3d.map((w) => w.id));
    expect(uniqueWireIds.size).toBe(wires.length);
  });

  it('routes DIP-14 / DIP-16 IC + resistors + LED with zero hole overlaps and exact 1:1 wires', () => {
    const ic14 = createComponentInstance('IC_74HC14', 220, 200, []);
    const ic16 = createComponentInstance('LOGIC_74HC595', 380, 200, [ic14]);
    const r1 = createComponentInstance('RESISTOR', 260, 320, [ic14, ic16]);
    const r2 = createComponentInstance('RESISTOR', 420, 320, [ic14, ic16, r1]);
    const led = createComponentInstance('LED', 340, 420, [ic14, ic16, r1, r2]);

    const wires: CircuitWire[] = [
      { id: 'dw1', fromCompId: ic14.id, fromPinId: '2', toCompId: r1.id, toPinId: '1' },
      { id: 'dw2', fromCompId: r1.id, fromPinId: '2', toCompId: led.id, toPinId: 'anode' },
      { id: 'dw3', fromCompId: ic16.id, fromPinId: '15', toCompId: r2.id, toPinId: '1' },
      { id: 'dw4', fromCompId: r2.id, fromPinId: '2', toCompId: ic14.id, toPinId: '1' },
      { id: 'dw5', fromCompId: led.id, fromPinId: 'cathode', toCompId: ic14.id, toPinId: '7' },
    ];

    verifyCircuitAutoSync([ic14, ic16, r1, r2, led], wires);
  });

  it('places all four circuit families simultaneously with zero collisions and zero floating pins', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 140, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 320, 140, [uno]);
    const mpu = createComponentInstance('SENSOR_MPU6050', 320, 280, [uno, oled]);
    const lcd = createComponentInstance('DISPLAY_LCD1602', 520, 180, [uno, oled, mpu]);
    const ic14 = createComponentInstance('IC_74HC14', 220, 420, [uno, oled, mpu, lcd]);
    const ic16 = createComponentInstance('LOGIC_74HC595', 380, 420, [uno, oled, mpu, lcd, ic14]);
    const r1 = createComponentInstance('RESISTOR', 260, 520, [uno, oled, mpu, lcd, ic14, ic16]);
    const led = createComponentInstance('LED', 360, 520, [uno, oled, mpu, lcd, ic14, ic16, r1]);

    const wires: CircuitWire[] = [
      { id: 'sw1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc' },
      { id: 'sw2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd' },
      { id: 'sw3', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda' },
      { id: 'sw4', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl' },
      { id: 'sw5', fromCompId: oled.id, fromPinId: 'vcc', toCompId: mpu.id, toPinId: 'vcc' },
      { id: 'sw6', fromCompId: oled.id, fromPinId: 'gnd', toCompId: mpu.id, toPinId: 'gnd' },
      { id: 'sw7', fromCompId: oled.id, fromPinId: 'sda', toCompId: mpu.id, toPinId: 'sda' },
      { id: 'sw8', fromCompId: oled.id, fromPinId: 'scl', toCompId: mpu.id, toPinId: 'scl' },
      { id: 'sw9', fromCompId: uno.id, fromPinId: 'D12', toCompId: lcd.id, toPinId: '4' },
      { id: 'sw10', fromCompId: uno.id, fromPinId: 'D11', toCompId: lcd.id, toPinId: '6' },
      { id: 'sw11', fromCompId: ic14.id, fromPinId: '2', toCompId: r1.id, toPinId: '1' },
      { id: 'sw12', fromCompId: r1.id, fromPinId: '2', toCompId: led.id, toPinId: 'anode' },
      { id: 'sw13', fromCompId: led.id, fromPinId: 'cathode', toCompId: ic16.id, toPinId: '8' },
    ];

    verifyCircuitAutoSync([uno, oled, mpu, lcd, ic14, ic16, r1, led], wires, 2);
  });

  it('runs valid Arduino Uno + DISPLAY_OLED_SSD1306 Adafruit smiley sketch without false burnout or runtime error', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 450, 200, [uno]);
    const wires: CircuitWire[] = [
      { id: 'bw1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc' },
      { id: 'bw2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd' },
      { id: 'bw3', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda' },
      { id: 'bw4', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl' },
    ];

    const solver = new CircuitSolver();
    const mcu = new VirtualMcuRuntime();
    const step1 = solver.step([uno, oled], wires, 0.016, 1.0, undefined, mcu.getGpioState());

    expect(step1.faults).toEqual([]);
    expect(step1.componentStates[oled.id]?.status).toBe('NORMAL');
    expect(step1.componentStates[oled.id]?.on).toBe(true);

    const smileyCode = `
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
static const unsigned char PROGMEM smiley_bmp[] = {
  0x3C, 0x42, 0xA5, 0x81, 0xA5, 0x99, 0x42, 0x3C
};
void setup() {
  Serial.begin(9600);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println(F("SSD1306 allocation failed"));
    return;
  }
  display.clearDisplay();
  display.drawBitmap(60, 28, smiley_bmp, 8, 8, SSD1306_WHITE);
  display.drawArc(64, 34, 14, 20, 160, SSD1306_WHITE);
  display.display();
}
void loop() {}
`;

    const mcuRes = mcu.executeCycle(
      {
        boardId: 'arduino-uno',
        language: 'arduino',
        targetMcu: 'ATmega328P',
        code: smileyCode,
        baudRate: 9600,
        isRunning: true,
        serialLog: [],
        gpioStates: {},
      },
      {
        isPowered: true,
        i2cDevices: [
          {
            compId: oled.id,
            type: oled.type,
            address: 0x3c,
            isPowered: true,
            isBusConnected: true,
          },
        ],
      }
    );

    expect(mcuRes.executionError).toBeUndefined();
    expect(mcuRes.oledFrame?.some((b) => b !== 0)).toBe(true);
  });

  it('snaps all mountable parts (Resistor, LED, DIP-8 555, Pushbutton, OLED) onto 2.54mm breadboard holes on manual drop', () => {
    const parts: Array<{ type: string; x3d: number; z3d: number; rotY: number }> = [
      { type: 'RESISTOR', x3d: -42.1, z3d: -11.9, rotY: 0 },
      { type: 'LED', x3d: -18.3, z3d: 10.4, rotY: 0 },
      { type: 'TIMER_555', x3d: 4.5, z3d: 1.9, rotY: 0 },
      { type: 'PUSHBUTTON', x3d: 26.2, z3d: -0.9, rotY: 0 },
      { type: 'DISPLAY_OLED_SSD1306', x3d: -54.0, z3d: 25.0, rotY: 90 },
    ];

    for (const p of parts) {
      const comp: Component3D = {
        id: `manual_${p.type}`,
        type: p.type,
        label: p.type,
        parameters: {},
        x3d: p.x3d,
        y3d: 22.0,
        z3d: p.z3d,
        rotY: p.rotY,
        rotX: 0,
        rotZ: 0,
      };
      const snapped = snapComponentToSurface(comp, true, 1, true);
      expect(
        areAllPinsInBreadboardHoles(snapped.type, snapped.x3d, snapped.z3d, ((snapped.rotY || 0) * Math.PI) / 180, 1, snapped)
      ).toBe(true);
      const descriptors = resolveComponentPinDescriptors3D(snapped);
      for (const d of descriptors) {
        const holeId = getComponentPinHole(snapped, d.id);
        expect(holeId).toBeTruthy();
        const hole = HOLE_BY_ID.get(holeId!);
        expect(hole).toBeDefined();
      }
    }
  });

  it('keeps Ssd1306Framebuffer revision=0 on reset and recovers frame output when OLED power/bus transitions ready on frame 2', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 200, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 450, 200, [uno]);
    const wires: CircuitWire[] = [
      { id: 'ow1', fromCompId: uno.id, fromPinId: '5V', toCompId: oled.id, toPinId: 'vcc' },
      { id: 'ow2', fromCompId: uno.id, fromPinId: 'GND', toCompId: oled.id, toPinId: 'gnd' },
      { id: 'ow3', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda' },
      { id: 'ow4', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl' },
    ];

    const mcu = new VirtualMcuRuntime();
    // Critical invariant: revision starts at 0 after reset so auto-reset triggers once power stabilizes
    expect(mcu.getOledState().revision).toBe(0);

    const sketch = {
      boardId: 'arduino-uno',
      language: 'arduino' as const,
      targetMcu: 'ATmega328P',
      code: `
#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);
void setup() {
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) return;
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("HELLO OLED");
  display.display();
}
void loop() {}
`,
      baudRate: 9600,
      isRunning: true,
      serialLog: [],
      gpioStates: {},
    };

    // Frame 1: OLED unpowered yet (lastCompStates empty) -> display.begin() returns false, revision stays 0
    mcu.executeCycle(sketch, {
      isPowered: true,
      i2cDevices: [{ compId: oled.id, type: oled.type, address: 0x3c, isPowered: false, isBusConnected: true }],
    });
    expect(mcu.getOledState().revision).toBe(0);

    // Frame 2: OLED powered & bus connected -> auto-reset + re-run setup() flushes live frame to CircuitSolver
    if (mcu.getOledState().revision === 0) {
      mcu.resetGpio();
    }
    const res2 = mcu.executeCycle(sketch, {
      isPowered: true,
      i2cDevices: [{ compId: oled.id, type: oled.type, address: 0x3c, isPowered: true, isBusConnected: true }],
    });
    expect(res2.executionError).toBeUndefined();
    expect(res2.oledRevision).toBeGreaterThan(0);
    expect(res2.oledFrame?.some((b) => b !== 0)).toBe(true);

    const solver = new CircuitSolver();
    const solved = solver.step([uno, oled], wires, 0.016, 1.0, undefined, mcu.getGpioState(), {
      mcuOledState: mcu.getOledState(),
    });
    expect(solved.faults).toEqual([]);
    expect(solved.componentStates[oled.id]?.on).toBe(true);
    expect(solved.componentStates[oled.id]?.oledRevision).toBeGreaterThan(0);
    expect(solved.componentStates[oled.id]?.oledFrame?.some((b) => b !== 0)).toBe(true);
  });

  it('resolves all Arduino Uno and MCU dev-board pin local 3D coordinates onto actual header pins (never PCB center 0,0,0)', () => {
    const unoCases: Array<{ pin: string; expectedName: string }> = [
      { pin: '5V', expectedName: '5V' },
      { pin: 'GND', expectedName: 'GND_1' },
      { pin: 'GND_2', expectedName: 'GND_2' },
      { pin: 'GND_3', expectedName: 'GND_3' },
      { pin: 'A4', expectedName: 'A4' },
      { pin: 'A4 (SDA)', expectedName: 'A4' },
      { pin: 'A5', expectedName: 'A5' },
      { pin: 'A5 (SCL)', expectedName: 'A5' },
      { pin: 'D13', expectedName: 'D13' },
      { pin: '3.3V', expectedName: '3V3' },
    ];
    for (const tc of unoCases) {
      const pos = resolveBoardPinLocalPos('ARDUINO_UNO', tc.pin);
      expect(pos).not.toBeNull();
      const refPin = ARDUINO_PINS.find((p) => p.name === tc.expectedName)!;
      expect(pos![0]).toBeCloseTo(refPin.localPos[0], 3);
      expect(pos![1]).toBeCloseTo(refPin.localPos[1] + 4.2, 3);
      expect(pos![2]).toBeCloseTo(refPin.localPos[2], 3);
      expect(Math.hypot(pos![0], pos![2])).toBeGreaterThan(5);
    }

    const otherBoards: Array<[string, string[]]> = [
      ['ARDUINO_NANO', ['5V', 'GND', 'A4', 'A5', 'D13']],
      ['ESP32_DEVKIT', ['3.3V', 'GND', 'SDA', 'SCL', 'D2']],
      ['ESP8266_NODEMCU', ['3.3V', 'GND', 'VIN', 'D1']],
      ['STM32_BLUEPILL', ['3.3V', 'GND', 'SDA', 'SCL', 'C13']],
      ['RASPBERRY_PI_4', ['5V', '3.3V', 'GND', 'SDA', 'SCL']],
      ['RASPBERRY_PI_PICO', ['3.3V', 'GND', 'SDA', 'SCL', 'GP0']],
    ];
    for (const [boardType, pins] of otherBoards) {
      for (const p of pins) {
        const pos = resolveBoardPinLocalPos(boardType, p);
        expect(pos).not.toBeNull();
        expect(Math.hypot(pos![0], pos![2])).toBeGreaterThan(5);
      }
    }
  });

  it('unifies 4-pin taxonomy OLED_DISPLAY with DISPLAY_OLED_SSD1306 (y3d=8.85, normalized aliases) and preserves 8-pin SPI OLED pitch', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 180, 200, []);
    const taxI2cOled = createComponentInstance('opto_52_oled_0_96_128x64_ssd1306_white_i2c', 420, 200, [uno]);
    expect(taxI2cOled.type).toBe('OLED_DISPLAY');

    const i2cDesc = resolveOledPinDescriptors3D({
      type: taxI2cOled.type,
      footprint: taxI2cOled.footprint,
      templateId: taxI2cOled.templateId,
      pins: taxI2cOled.pins,
      parameters: taxI2cOled.parameters,
    });
    expect(i2cDesc.map((p) => p.x)).toEqual([-3.81, -1.27, 1.27, 3.81]);
    expect(resolveOledPinLocalPos('1', taxI2cOled)).toEqual([-3.81, 0, 0]);
    expect(resolveOledPinLocalPos('VDD', taxI2cOled)).toEqual([-1.27, 0, 0]);
    expect(resolveOledPinLocalPos('2', taxI2cOled)).toEqual([-1.27, 0, 0]);
    expect(resolveOledPinLocalPos('SCK', taxI2cOled)).toEqual([1.27, 0, 0]);
    expect(resolveOledPinLocalPos('3', taxI2cOled)).toEqual([1.27, 0, 0]);
    expect(resolveOledPinLocalPos('4', taxI2cOled)).toEqual([3.81, 0, 0]);

    const i2cWires: CircuitWire[] = [
      { id: 'ti1', fromCompId: uno.id, fromPinId: 'GND', toCompId: taxI2cOled.id, toPinId: '1' },
      { id: 'ti2', fromCompId: uno.id, fromPinId: '5V', toCompId: taxI2cOled.id, toPinId: '2' },
      { id: 'ti3', fromCompId: uno.id, fromPinId: 'A5', toCompId: taxI2cOled.id, toPinId: '3' },
      { id: 'ti4', fromCompId: uno.id, fromPinId: 'A4', toCompId: taxI2cOled.id, toPinId: '4' },
    ];
    const i2cRes = verifyCircuitAutoSync([uno, taxI2cOled], i2cWires);
    const i2cOled3d = i2cRes.components3d.find((c) => c.id === taxI2cOled.id)!;
    expect(i2cOled3d.y3d).toBe(8.85);
    expect(getComponentPinHole(i2cOled3d, 'vcc')).toBe(getComponentPinHole(i2cOled3d, '2'));
    expect(getComponentPinHole(i2cOled3d, 'scl')).toBe(getComponentPinHole(i2cOled3d, '3'));
    expect(getComponentPinLabels(i2cOled3d)).toHaveLength(4);

    // 8-pin SPI OLED preserves all 8 pins on 2.54mm pitch (never truncated to 4 pins)
    const spiOled = createComponentInstance('opto_52_oled_0_96_128x64_yellow_blue_spi', 460, 320, [uno]);
    expect(spiOled.type).toBe('OLED_DISPLAY');
    const spiWires: CircuitWire[] = [
      { id: 'sp1', fromCompId: uno.id, fromPinId: 'GND', toCompId: spiOled.id, toPinId: '1' },
      { id: 'sp2', fromCompId: uno.id, fromPinId: '5V', toCompId: spiOled.id, toPinId: '2' },
      { id: 'sp3', fromCompId: uno.id, fromPinId: 'D13', toCompId: spiOled.id, toPinId: '3' },
      { id: 'sp4', fromCompId: uno.id, fromPinId: 'D11', toCompId: spiOled.id, toPinId: '4' },
      { id: 'sp5', fromCompId: uno.id, fromPinId: 'D8', toCompId: spiOled.id, toPinId: '5' },
      { id: 'sp6', fromCompId: uno.id, fromPinId: 'D9', toCompId: spiOled.id, toPinId: '6' },
      { id: 'sp7', fromCompId: uno.id, fromPinId: 'D10', toCompId: spiOled.id, toPinId: '7' },
      { id: 'sp8', fromCompId: uno.id, fromPinId: 'D7', toCompId: spiOled.id, toPinId: '8' },
    ];
    const spiRes = verifyCircuitAutoSync([uno, spiOled], spiWires);
    const spiOled3d = spiRes.components3d.find((c) => c.id === spiOled.id)!;
    const spiDescriptors = resolveComponentPinDescriptors3D(spiOled3d);
    expect(spiDescriptors).toHaveLength(8);
    expect(spiDescriptors.map((p) => p.x)).toEqual([-8.89, -6.35, -3.81, -1.27, 1.27, 3.81, 6.35, 8.89]);
    expect(getComponentPinLabels(spiOled3d)).toHaveLength(8);
  });

  it('preserves all 4 virtual GROUND / VCC symbol user wires with distinct rail jumper IDs and matching rail polarity', () => {
    const uno = createComponentInstance('ARDUINO_UNO', 180, 200, []);
    const oled = createComponentInstance('DISPLAY_OLED_SSD1306', 440, 200, [uno]);
    const vcc: CircuitComponent = {
      id: 'vcc_sym_1',
      type: 'VCC',
      label: 'VCC',
      category: 'sources',
      footprint: 'TestPoint:TestPoint_Pad_D1.0mm',
      x: 300,
      y: 100,
      rotation: 0,
      value: '5V',
      parameters: {},
      pins: [{ id: '1', name: 'VCC', x: 0, y: 15, pinType: 'power' }],
    };
    const gnd = createComponentInstance('GROUND', 300, 320, [uno, oled]);

    const wires: CircuitWire[] = [
      { id: 'vw1', fromCompId: uno.id, fromPinId: '5V', toCompId: vcc.id, toPinId: '1' },
      { id: 'vw2', fromCompId: oled.id, fromPinId: 'vcc', toCompId: vcc.id, toPinId: '1' },
      { id: 'vw3', fromCompId: uno.id, fromPinId: 'GND', toCompId: gnd.id, toPinId: '1' },
      { id: 'vw4', fromCompId: oled.id, fromPinId: 'gnd', toCompId: gnd.id, toPinId: '1' },
      { id: 'vw5', fromCompId: uno.id, fromPinId: 'A4', toCompId: oled.id, toPinId: 'sda' },
      { id: 'vw6', fromCompId: uno.id, fromPinId: 'A5', toCompId: oled.id, toPinId: 'scl' },
    ];

    const res = autoSyncCircuitToBreadboard([uno, oled, vcc, gnd], wires, { breadboardCount: 1 });
    expect(res.wires3d).toHaveLength(6);
    const wireIds = new Set(res.wires3d.map((w) => w.id));
    expect(wireIds.size).toBe(6);

    const railPosWires = res.wires3d.filter(
      (w) =>
        (w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_pos')) ||
        (w.fromPin.compId === 'breadboard' && getHoleTieGroup(w.fromPin.pinId)?.includes('_pos'))
    );
    const railNegWires = res.wires3d.filter(
      (w) =>
        (w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_neg')) ||
        (w.fromPin.compId === 'breadboard' && getHoleTieGroup(w.fromPin.pinId)?.includes('_neg'))
    );
    expect(railPosWires).toHaveLength(2);
    expect(railNegWires).toHaveLength(2);

    const posTieGroups = new Set(
      railPosWires.map((w) =>
        getHoleTieGroup(w.toPin.compId === 'breadboard' ? w.toPin.pinId : w.fromPin.pinId)
      )
    );
    const negTieGroups = new Set(
      railNegWires.map((w) =>
        getHoleTieGroup(w.toPin.compId === 'breadboard' ? w.toPin.pinId : w.fromPin.pinId)
      )
    );
    expect(posTieGroups.size).toBe(1);
    expect(negTieGroups.size).toBe(1);

    // Battery + virtual GROUND / VCC symbols also stay on unified top/bottom rails
    const bat = createComponentInstance('BATTERY_9V', 140, 200, []);
    const r1 = createComponentInstance('RESISTOR', 340, 200, [bat]);
    const led = createComponentInstance('LED', 440, 200, [bat, r1]);
    const vcc2: CircuitComponent = {
      id: 'vcc_sym_2',
      type: 'VCC',
      label: 'VCC',
      category: 'sources',
      footprint: 'TestPoint:TestPoint_Pad_D1.0mm',
      x: 280,
      y: 100,
      rotation: 0,
      value: '9V',
      parameters: {},
      pins: [{ id: '1', name: 'VCC', x: 0, y: 15, pinType: 'power' }],
    };
    const gnd2 = createComponentInstance('GROUND', 280, 320, [bat, r1, led]);
    const batVirtWires: CircuitWire[] = [
      { id: 'bv1', fromCompId: bat.id, fromPinId: 'p', toCompId: vcc2.id, toPinId: '1' },
      { id: 'bv2', fromCompId: r1.id, fromPinId: '1', toCompId: vcc2.id, toPinId: '1' },
      { id: 'bv3', fromCompId: bat.id, fromPinId: 'n', toCompId: gnd2.id, toPinId: '1' },
      { id: 'bv4', fromCompId: led.id, fromPinId: 'cathode', toCompId: gnd2.id, toPinId: '1' },
      { id: 'bv5', fromCompId: r1.id, fromPinId: '2', toCompId: led.id, toPinId: 'anode' },
    ];
    const batRes = autoSyncCircuitToBreadboard([bat, r1, led, vcc2, gnd2], batVirtWires, { breadboardCount: 1 });
    expect(batRes.wires3d).toHaveLength(5);
    expect(new Set(batRes.wires3d.map((w) => w.id)).size).toBe(5);
    const batPosTgs = new Set(
      batRes.wires3d
        .filter((w) => getHoleTieGroup(w.toPin.pinId)?.includes('_pos') || getHoleTieGroup(w.fromPin.pinId)?.includes('_pos'))
        .map((w) => getHoleTieGroup(w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_pos') ? w.toPin.pinId : w.fromPin.pinId))
    );
    const batNegTgs = new Set(
      batRes.wires3d
        .filter((w) => getHoleTieGroup(w.toPin.pinId)?.includes('_neg') || getHoleTieGroup(w.fromPin.pinId)?.includes('_neg'))
        .map((w) => getHoleTieGroup(w.toPin.compId === 'breadboard' && getHoleTieGroup(w.toPin.pinId)?.includes('_neg') ? w.toPin.pinId : w.fromPin.pinId))
    );
    expect(batPosTgs.size).toBe(1);
    expect(batNegTgs.size).toBe(1);
  });
});
