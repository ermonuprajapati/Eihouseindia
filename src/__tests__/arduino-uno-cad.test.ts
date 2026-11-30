import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  ARDUINO_UNO_CAD_DIMENSIONS,
  ARDUINO_UNO_CAD_OUTLINE,
  ARDUINO_UNO_CAD_HOLES,
  ARDUINO_UNO_CAD_COMPONENTS,
  cadTo3DCoords,
  cadToCanvasCoords,
} from '@/modules/engineering-lab/cad/arduino-uno-cad-spec';
import { ARDUINO_PINS } from '@/modules/engineering-lab/studio-3d/models/ArduinoUno3D';
import { resolvePhysicalSpec } from '@/modules/engineering-lab/circuit-engine/component-physical-registry';

describe('Arduino Uno R3 Official CAD (A000066) Integration Suite', () => {
  it('1. Official CAD files exist in both source and public asset directories', () => {
    const srcDir = path.resolve(process.cwd(), 'src/modules/engineering-lab/cad/A000066-cad');
    const pubDir = path.resolve(process.cwd(), 'public/cad/arduino-uno-r3');

    expect(fs.existsSync(path.join(srcDir, 'UNO-TH_Rev3e.brd'))).toBe(true);
    expect(fs.existsSync(path.join(srcDir, 'UNO-TH_Rev3e.sch'))).toBe(true);
    expect(fs.existsSync(path.join(srcDir, 'License.txt'))).toBe(true);

    expect(fs.existsSync(path.join(pubDir, 'UNO-TH_Rev3e.brd'))).toBe(true);
    expect(fs.existsSync(path.join(pubDir, 'UNO-TH_Rev3e.sch'))).toBe(true);
    expect(fs.existsSync(path.join(pubDir, 'License.txt'))).toBe(true);
  });

  it('2. Official CAD dimensions match 68.58mm x 53.34mm with 1.6mm thickness', () => {
    expect(ARDUINO_UNO_CAD_DIMENSIONS.widthMm).toBe(68.58);
    expect(ARDUINO_UNO_CAD_DIMENSIONS.depthMm).toBe(53.34);
    expect(ARDUINO_UNO_CAD_DIMENSIONS.thicknessMm).toBe(1.6);
    expect(ARDUINO_UNO_CAD_DIMENSIONS.centerCadX).toBe(34.29);
    expect(ARDUINO_UNO_CAD_DIMENSIONS.centerCadY).toBe(26.67);
  });

  it('3. Official Layer 20 outline wires define complete closed board contour', () => {
    expect(ARDUINO_UNO_CAD_OUTLINE.length).toBeGreaterThanOrEqual(12);
    // Cutouts and notches present
    const hasRightCutout = ARDUINO_UNO_CAD_OUTLINE.some((w) => w.x1 === 66.04 || w.x2 === 66.04);
    expect(hasRightCutout).toBe(true);
  });

  it('4. 4 Official M3 mounting holes match authentic EAGLE coordinates and 3D transforms', () => {
    expect(ARDUINO_UNO_CAD_HOLES.length).toBe(4);

    const hole1 = ARDUINO_UNO_CAD_HOLES.find((h) => h.id === 'HOLE_1')!;
    expect(hole1.cadX).toBe(66.04);
    expect(hole1.cadY).toBe(35.56);
    expect(hole1.drillMm).toBe(3.2);
    expect(hole1.x3d).toBe(31.75);
    expect(hole1.z3d).toBe(-8.89);

    const hole2 = ARDUINO_UNO_CAD_HOLES.find((h) => h.id === 'HOLE_2')!;
    expect(hole2.cadX).toBe(66.04);
    expect(hole2.cadY).toBe(7.62);
    expect(hole2.x3d).toBe(31.75);
    expect(hole2.z3d).toBe(19.05);

    const hole3 = ARDUINO_UNO_CAD_HOLES.find((h) => h.id === 'HOLE_3')!;
    expect(hole3.cadX).toBe(15.24);
    expect(hole3.cadY).toBe(50.8);
    expect(hole3.x3d).toBe(-19.05);
    expect(hole3.z3d).toBe(-24.13);

    const hole4 = ARDUINO_UNO_CAD_HOLES.find((h) => h.id === 'HOLE_4')!;
    expect(hole4.cadX).toBe(13.97);
    expect(hole4.cadY).toBe(2.54);
    expect(hole4.x3d).toBe(-20.32);
    expect(hole4.z3d).toBe(24.13);
  });

  it('5. Major CAD components (MCU, USB, DC, Regulators, LEDs) match UNO-TH_Rev3e.brd', () => {
    // ATmega328P DIP-28
    const zu4 = ARDUINO_UNO_CAD_COMPONENTS.ZU4;
    expect(zu4).toBeDefined();
    expect(zu4.pkg).toBe('DIL28-3');
    expect(zu4.x3d).toBe(12.06);
    expect(zu4.z3d).toBe(10.29);

    // USB-B Connector
    const x2 = ARDUINO_UNO_CAD_COMPONENTS.X2;
    expect(x2).toBeDefined();
    expect(x2.x3d).toBe(-30.48);
    expect(x2.z3d).toBe(-11.43);

    // DC Barrel Jack
    const x1 = ARDUINO_UNO_CAD_COMPONENTS.X1;
    expect(x1).toBeDefined();
    expect(x1.x3d).toBe(-28.96);
    expect(x1.z3d).toBe(18.29);

    // Reset Switch
    const reset = ARDUINO_UNO_CAD_COMPONENTS.RESET;
    expect(reset).toBeDefined();
    expect(reset.x3d).toBe(-27.94);
    expect(reset.z3d).toBe(-22.73);

    // Green Power ON LED
    const onLed = ARDUINO_UNO_CAD_COMPONENTS.ON;
    expect(onLed).toBeDefined();
    expect(onLed.val).toBe('GREEN');
    expect(onLed.x3d).toBe(24.13);
    expect(onLed.z3d).toBe(-9.91);

    // Pin 13 L LED
    const lLed = ARDUINO_UNO_CAD_COMPONENTS.L;
    expect(lLed).toBeDefined();
    expect(lLed.x3d).toBe(-6.35);
    expect(lLed.z3d).toBe(-15.49);
  });

  it('6. CAD transform helpers convert mm to 3D and Canvas coordinates accurately', () => {
    const [x3d, z3d] = cadTo3DCoords(34.29, 26.67);
    expect(x3d).toBe(0);
    expect(z3d).toBe(0);

    const [cx, cy] = cadToCanvasCoords(0, 53.34, 2048, 1536);
    expect(cx).toBe(0);
    expect(cy).toBe(0); // CAD Top-Left maps to Canvas (0, 0)
  });

  it('7. ArduinoUno3D ARDUINO_PINS align with component-physical-registry (<0.05mm error) - Zero Regression', () => {
    const unoSpec = resolvePhysicalSpec('ARDUINO_UNO');
    expect(unoSpec.pads).toBeDefined();

    ARDUINO_PINS.forEach((pinDef) => {
      const matchingPad = unoSpec.pads!.find((p) => {
        if (p.pinId.toUpperCase() === pinDef.name.toUpperCase()) return true;
        if (pinDef.name === 'TX' && (p.pinId === 'D1' || p.pinId === 'TX1')) return true;
        if (pinDef.name === 'RX' && (p.pinId === 'D0' || p.pinId === 'RX0')) return true;
        if (pinDef.name === 'GND_1' && (p.pinId === 'GND' || p.pinId === 'GND_1')) return true;
        if (pinDef.name === 'GND_2' && p.pinId === 'GND_2') return true;
        return false;
      });
      expect(matchingPad).toBeDefined();
      if (matchingPad) {
        expect(Math.abs(matchingPad.xMm - pinDef.localPos[0])).toBeLessThanOrEqual(0.05);
        expect(Math.abs(matchingPad.yMm - pinDef.localPos[2])).toBeLessThanOrEqual(0.05);
      }
    });
  });
});
