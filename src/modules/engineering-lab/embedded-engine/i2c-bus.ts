/**
 * Virtual I2C Bus, SSD1306 128x64 OLED Framebuffer & MPU-6050 6-DoF Register Engine.
 * Shared cleanly across VirtualMcuRuntime, CircuitSolver, 3D DisplayOpto3D & 2D SchematicSymbols.
 */

export interface VirtualI2cDevice {
  compId: string;
  type: string;
  address: number;
  isPowered: boolean;
  isBusConnected: boolean;
  accelX?: number;
  accelY?: number;
  accelZ?: number;
  gyroX?: number;
  gyroY?: number;
  gyroZ?: number;
  temperatureC?: number;
}

// Standard 5x7 HD44780 / Adafruit GFX column-major ASCII bitmap glyphs (0x20..0x7E)
const FONT_5X7: Record<number, readonly number[]> = {
  0x20: [0x00, 0x00, 0x00, 0x00, 0x00], // space
  0x21: [0x00, 0x00, 0x5f, 0x00, 0x00], // !
  0x22: [0x00, 0x07, 0x00, 0x07, 0x00], // "
  0x23: [0x14, 0x7f, 0x14, 0x7f, 0x14], // #
  0x24: [0x24, 0x2a, 0x7f, 0x2a, 0x12], // $
  0x25: [0x23, 0x13, 0x08, 0x64, 0x62], // %
  0x26: [0x36, 0x49, 0x56, 0x20, 0x50], // &
  0x27: [0x00, 0x08, 0x07, 0x03, 0x00], // '
  0x28: [0x00, 0x1c, 0x22, 0x41, 0x00], // (
  0x29: [0x00, 0x41, 0x22, 0x1c, 0x00], // )
  0x2a: [0x2a, 0x1c, 0x7f, 0x1c, 0x2a], // *
  0x2b: [0x08, 0x08, 0x3e, 0x08, 0x08], // +
  0x2c: [0x00, 0x80, 0x70, 0x30, 0x00], // ,
  0x2d: [0x08, 0x08, 0x08, 0x08, 0x08], // -
  0x2e: [0x00, 0x00, 0x60, 0x60, 0x00], // .
  0x2f: [0x20, 0x10, 0x08, 0x04, 0x02], // /
  0x30: [0x3e, 0x51, 0x49, 0x45, 0x3e], // 0
  0x31: [0x00, 0x42, 0x7f, 0x40, 0x00], // 1
  0x32: [0x72, 0x49, 0x49, 0x49, 0x46], // 2
  0x33: [0x21, 0x41, 0x49, 0x4d, 0x33], // 3
  0x34: [0x18, 0x14, 0x12, 0x7f, 0x10], // 4
  0x35: [0x27, 0x45, 0x45, 0x45, 0x39], // 5
  0x36: [0x3c, 0x4a, 0x49, 0x49, 0x31], // 6
  0x37: [0x41, 0x21, 0x11, 0x09, 0x07], // 7
  0x38: [0x36, 0x49, 0x49, 0x49, 0x36], // 8
  0x39: [0x46, 0x49, 0x49, 0x29, 0x1e], // 9
  0x3a: [0x00, 0x00, 0x14, 0x00, 0x00], // :
  0x3b: [0x00, 0x40, 0x34, 0x00, 0x00], // ;
  0x3c: [0x00, 0x08, 0x14, 0x22, 0x41], // <
  0x3d: [0x14, 0x14, 0x14, 0x14, 0x14], // =
  0x3e: [0x00, 0x41, 0x22, 0x14, 0x08], // >
  0x3f: [0x02, 0x01, 0x59, 0x09, 0x06], // ?
  0x40: [0x3e, 0x41, 0x5d, 0x59, 0x4e], // @
  0x41: [0x7c, 0x12, 0x11, 0x12, 0x7c], // A
  0x42: [0x7f, 0x49, 0x49, 0x49, 0x36], // B
  0x43: [0x3e, 0x41, 0x41, 0x41, 0x22], // C
  0x44: [0x7f, 0x41, 0x41, 0x41, 0x3e], // D
  0x45: [0x7f, 0x49, 0x49, 0x49, 0x41], // E
  0x46: [0x7f, 0x09, 0x09, 0x09, 0x01], // F
  0x47: [0x3e, 0x41, 0x41, 0x51, 0x73], // G
  0x48: [0x7f, 0x08, 0x08, 0x08, 0x7f], // H
  0x49: [0x00, 0x41, 0x7f, 0x41, 0x00], // I
  0x4a: [0x20, 0x40, 0x41, 0x3f, 0x01], // J
  0x4b: [0x7f, 0x08, 0x14, 0x22, 0x41], // K
  0x4c: [0x7f, 0x40, 0x40, 0x40, 0x40], // L
  0x4d: [0x7f, 0x02, 0x1c, 0x02, 0x7f], // M
  0x4e: [0x7f, 0x04, 0x08, 0x10, 0x7f], // N
  0x4f: [0x3e, 0x41, 0x41, 0x41, 0x3e], // O
  0x50: [0x7f, 0x09, 0x09, 0x09, 0x06], // P
  0x51: [0x3e, 0x41, 0x51, 0x21, 0x5e], // Q
  0x52: [0x7f, 0x09, 0x19, 0x29, 0x46], // R
  0x53: [0x26, 0x49, 0x49, 0x49, 0x32], // S
  0x54: [0x03, 0x01, 0x7f, 0x01, 0x03], // T
  0x55: [0x3f, 0x40, 0x40, 0x40, 0x3f], // U
  0x56: [0x1f, 0x20, 0x40, 0x20, 0x1f], // V
  0x57: [0x3f, 0x40, 0x38, 0x40, 0x3f], // W
  0x58: [0x63, 0x14, 0x08, 0x14, 0x63], // X
  0x59: [0x03, 0x04, 0x78, 0x04, 0x03], // Y
  0x5a: [0x61, 0x59, 0x49, 0x4d, 0x43], // Z
  0x5b: [0x00, 0x7f, 0x41, 0x41, 0x41], // [
  0x5c: [0x02, 0x04, 0x08, 0x10, 0x20], // \
  0x5d: [0x00, 0x41, 0x41, 0x41, 0x7f], // ]
  0x5e: [0x04, 0x02, 0x01, 0x02, 0x04], // ^
  0x5f: [0x40, 0x40, 0x40, 0x40, 0x40], // _
  0x60: [0x00, 0x03, 0x07, 0x08, 0x00], // `
  0x61: [0x20, 0x54, 0x54, 0x78, 0x40], // a
  0x62: [0x7f, 0x28, 0x44, 0x44, 0x38], // b
  0x63: [0x38, 0x44, 0x44, 0x44, 0x28], // c
  0x64: [0x38, 0x44, 0x44, 0x28, 0x7f], // d
  0x65: [0x38, 0x54, 0x54, 0x54, 0x18], // e
  0x66: [0x00, 0x08, 0x7e, 0x09, 0x02], // f
  0x67: [0x18, 0xa4, 0xa4, 0x9c, 0x78], // g
  0x68: [0x7f, 0x08, 0x04, 0x04, 0x78], // h
  0x69: [0x00, 0x44, 0x7d, 0x40, 0x00], // i
  0x6a: [0x20, 0x40, 0x40, 0x3d, 0x00], // j
  0x6b: [0x7f, 0x10, 0x28, 0x44, 0x00], // k
  0x6c: [0x00, 0x41, 0x7f, 0x40, 0x00], // l
  0x6d: [0x7c, 0x04, 0x78, 0x04, 0x78], // m
  0x6e: [0x7c, 0x08, 0x04, 0x04, 0x78], // n
  0x6f: [0x38, 0x44, 0x44, 0x44, 0x38], // o
  0x70: [0xfc, 0x18, 0x24, 0x24, 0x18], // p
  0x71: [0x18, 0x24, 0x24, 0x18, 0xfc], // q
  0x72: [0x7c, 0x08, 0x04, 0x04, 0x08], // r
  0x73: [0x48, 0x54, 0x54, 0x54, 0x24], // s
  0x74: [0x04, 0x04, 0x3f, 0x44, 0x24], // t
  0x75: [0x3c, 0x40, 0x40, 0x20, 0x7c], // u
  0x76: [0x1c, 0x20, 0x40, 0x20, 0x1c], // v
  0x77: [0x3c, 0x40, 0x30, 0x40, 0x3c], // w
  0x78: [0x44, 0x28, 0x10, 0x28, 0x44], // x
  0x79: [0x4c, 0x90, 0x90, 0x90, 0x7c], // y
  0x7a: [0x44, 0x64, 0x54, 0x4c, 0x44], // z
  0x7b: [0x00, 0x08, 0x36, 0x41, 0x00], // {
  0x7c: [0x00, 0x00, 0x77, 0x00, 0x00], // |
  0x7d: [0x00, 0x41, 0x36, 0x08, 0x00], // }
  0x7e: [0x02, 0x01, 0x02, 0x04, 0x02], // ~
};

/**
 * 128x64 monochrome GDDRAM buffer matching real SSD1306 hardware memory organization (8 pages x 128 columns).
 */
export class Ssd1306Framebuffer {
  public readonly width = 128;
  public readonly height = 64;
  private staging = new Uint8Array(1024);
  private displayed = new Uint8Array(1024);
  public cursorX = 0;
  public cursorY = 0;
  public textSize = 1;
  public textColor = 1;
  public inverted = false;
  public revision = 0;
  private colPtr = 0;
  private pagePtr = 0;

  public reset() {
    this.staging.fill(0);
    this.displayed.fill(0);
    this.cursorX = 0;
    this.cursorY = 0;
    this.textSize = 1;
    this.textColor = 1;
    this.inverted = false;
    this.colPtr = 0;
    this.pagePtr = 0;
    this.revision = 0;
  }

  public clearDisplay() {
    this.staging.fill(0);
    this.cursorX = 0;
    this.cursorY = 0;
  }

  public display() {
    this.displayed.set(this.staging);
    this.revision++;
  }

  public getPixel(x: number, y: number, fromDisplayed = true): boolean {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= 128 || iy < 0 || iy >= 64) return false;
    const buf = fromDisplayed ? this.displayed : this.staging;
    const idx = Math.floor(iy / 8) * 128 + ix;
    return Boolean((buf[idx] >> (iy & 7)) & 1);
  }

  public drawPixel(x: number, y: number, color = 1) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= 128 || iy < 0 || iy >= 64) return;
    const idx = Math.floor(iy / 8) * 128 + ix;
    const bit = 1 << (iy & 7);
    if (color === 2) {
      this.staging[idx] ^= bit;
    } else if (color) {
      this.staging[idx] |= bit;
    } else {
      this.staging[idx] &= ~bit;
    }
  }

  public drawLine(x0: number, y0: number, x1: number, y1: number, color = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    let guard = 0;
    while (guard++ < 512) {
      this.drawPixel(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  public drawRect(x: number, y: number, w: number, h: number, color = 1) {
    this.drawLine(x, y, x + w - 1, y, color);
    this.drawLine(x, y + h - 1, x + w - 1, y + h - 1, color);
    this.drawLine(x, y, x, y + h - 1, color);
    this.drawLine(x + w - 1, y, x + w - 1, y + h - 1, color);
  }

  public fillRect(x: number, y: number, w: number, h: number, color = 1) {
    const xEnd = Math.min(128, Math.floor(x + w));
    const yEnd = Math.min(64, Math.floor(y + h));
    for (let px = Math.max(0, Math.floor(x)); px < xEnd; px++) {
      for (let py = Math.max(0, Math.floor(y)); py < yEnd; py++) {
        this.drawPixel(px, py, color);
      }
    }
  }

  public drawCircle(xm: number, ym: number, r: number, color = 1) {
    let f = 1 - r;
    let ddF_x = 1;
    let ddF_y = -2 * r;
    let x = 0;
    let y = Math.round(r);
    this.drawPixel(xm, ym + y, color);
    this.drawPixel(xm, ym - y, color);
    this.drawPixel(xm + y, ym, color);
    this.drawPixel(xm - y, ym, color);
    while (x < y) {
      if (f >= 0) {
        y--;
        ddF_y += 2;
        f += ddF_y;
      }
      x++;
      ddF_x += 2;
      f += ddF_x;
      this.drawPixel(xm + x, ym + y, color);
      this.drawPixel(xm - x, ym + y, color);
      this.drawPixel(xm + x, ym - y, color);
      this.drawPixel(xm - x, ym - y, color);
      this.drawPixel(xm + y, ym + x, color);
      this.drawPixel(xm - y, ym + x, color);
      this.drawPixel(xm + y, ym - x, color);
      this.drawPixel(xm - y, ym - x, color);
    }
  }

  public fillCircle(xm: number, ym: number, r: number, color = 1) {
    const ir = Math.round(r);
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        if (dx * dx + dy * dy <= ir * ir) {
          this.drawPixel(xm + dx, ym + dy, color);
        }
      }
    }
  }

  public drawArc(
    cx: number,
    cy: number,
    r: number,
    startAngleDeg: number,
    endAngleDeg: number,
    color = 1,
    innerR?: number
  ) {
    const outer = Math.max(0, Number(r) || 0);
    const inner = innerR !== undefined ? Math.max(0, Math.min(outer, Number(innerR) || 0)) : outer;
    const sDeg = Number(startAngleDeg) || 0;
    const eDeg = Number(endAngleDeg) || 0;
    const span = eDeg >= sDeg ? eDeg - sDeg : ((eDeg - sDeg) % 360 + 360) % 360 || 360;
    const steps = Math.max(12, Math.ceil(span * Math.max(1, outer / 12)));
    for (let step = 0; step <= steps; step++) {
      const deg = sDeg + (span * step) / steps;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      if (innerR !== undefined && inner < outer) {
        for (let rr = inner; rr <= outer; rr += 0.75) {
          this.drawPixel(Math.round(cx + rr * cos), Math.round(cy + rr * sin), color);
        }
      } else {
        this.drawPixel(Math.round(cx + outer * cos), Math.round(cy + outer * sin), color);
      }
    }
  }

  public fillArc(cx: number, cy: number, r: number, startAngleDeg: number, endAngleDeg: number, color = 1) {
    this.drawArc(cx, cy, r, startAngleDeg, endAngleDeg, color, 0);
  }

  public drawEllipse(cx: number, cy: number, rx: number, ry: number, color = 1) {
    const irx = Math.max(0, Number(rx) || 0);
    const iry = Math.max(0, Number(ry) || 0);
    const steps = Math.max(16, Math.ceil(Math.max(irx, iry) * 6));
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      this.drawPixel(Math.round(cx + irx * Math.cos(a)), Math.round(cy + iry * Math.sin(a)), color);
    }
  }

  public fillEllipse(cx: number, cy: number, rx: number, ry: number, color = 1) {
    const irx = Math.max(0, Math.ceil(Number(rx) || 0));
    const iry = Math.max(0, Math.ceil(Number(ry) || 0));
    if (irx === 0 || iry === 0) return;
    for (let dy = -iry; dy <= iry; dy++) {
      for (let dx = -irx; dx <= irx; dx++) {
        if ((dx * dx) / (irx * irx) + (dy * dy) / (iry * iry) <= 1) {
          this.drawPixel(cx + dx, cy + dy, color);
        }
      }
    }
  }

  public drawChar(x: number, y: number, ch: string, color = 1, size = 1) {
    const code = ch.charCodeAt(0);
    const glyph = FONT_5X7[code] || FONT_5X7[0x20];
    const s = Math.max(1, Math.min(4, Math.floor(size)));
    for (let i = 0; i < 5; i++) {
      const col = glyph[i];
      for (let j = 0; j < 7; j++) {
        if ((col >> j) & 1) {
          if (s === 1) {
            this.drawPixel(x + i, y + j, color);
          } else {
            this.fillRect(x + i * s, y + j * s, s, s, color);
          }
        }
      }
    }
  }

  public drawFastHLine(x: number, y: number, w: number, color = 1) {
    const iw = Math.floor(w);
    if (iw <= 0) return;
    this.drawLine(x, y, x + iw - 1, y, color);
  }

  public drawFastVLine(x: number, y: number, h: number, color = 1) {
    const ih = Math.floor(h);
    if (ih <= 0) return;
    this.drawLine(x, y, x, y + ih - 1, color);
  }

  public drawRoundRect(x: number, y: number, w: number, h: number, r: number, color = 1) {
    const maxCorner = Math.floor(Math.min(w, h) / 2);
    const radius = Math.max(0, Math.min(Math.floor(r), maxCorner));
    if (radius <= 0) {
      this.drawRect(x, y, w, h, color);
      return;
    }
    this.drawFastHLine(x + radius, y, w - 2 * radius, color);
    this.drawFastHLine(x + radius, y + h - 1, w - 2 * radius, color);
    this.drawFastVLine(x, y + radius, h - 2 * radius, color);
    this.drawFastVLine(x + w - 1, y + radius, h - 2 * radius, color);
    let f = 1 - radius;
    let ddF_x = 1;
    let ddF_y = -2 * radius;
    let px = 0;
    let py = radius;
    while (px < py) {
      if (f >= 0) {
        py--;
        ddF_y += 2;
        f += ddF_y;
      }
      px++;
      ddF_x += 2;
      f += ddF_x;
      this.drawPixel(x + radius - px, y + radius - py, color);
      this.drawPixel(x + radius - py, y + radius - px, color);
      this.drawPixel(x + w - radius - 1 + px, y + radius - py, color);
      this.drawPixel(x + w - radius - 1 + py, y + radius - px, color);
      this.drawPixel(x + radius - px, y + h - radius - 1 + py, color);
      this.drawPixel(x + radius - py, y + h - radius - 1 + px, color);
      this.drawPixel(x + w - radius - 1 + px, y + h - radius - 1 + py, color);
      this.drawPixel(x + w - radius - 1 + py, y + h - radius - 1 + px, color);
    }
  }

  public fillRoundRect(x: number, y: number, w: number, h: number, r: number, color = 1) {
    const maxCorner = Math.floor(Math.min(w, h) / 2);
    const radius = Math.max(0, Math.min(Math.floor(r), maxCorner));
    if (radius <= 0) {
      this.fillRect(x, y, w, h, color);
      return;
    }
    this.fillRect(x + radius, y, w - 2 * radius, h, color);
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iw = Math.floor(w);
    const ih = Math.floor(h);
    for (let dy = 0; dy < ih; dy++) {
      for (let dx = 0; dx < radius; dx++) {
        const cx = radius - dx;
        const cyTop = dy < radius ? radius - dy : 0;
        const cyBot = dy >= ih - radius ? dy - (ih - radius - 1) : 0;
        const cy = Math.max(cyTop, cyBot);
        if (cx * cx + cy * cy <= radius * radius) {
          this.drawPixel(ix + dx, iy + dy, color);
          this.drawPixel(ix + iw - 1 - dx, iy + dy, color);
        }
      }
    }
  }

  public drawTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color = 1) {
    this.drawLine(x0, y0, x1, y1, color);
    this.drawLine(x1, y1, x2, y2, color);
    this.drawLine(x2, y2, x0, y0, color);
  }

  public fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color = 1) {
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
    const maxX = Math.min(127, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
    const maxY = Math.min(63, Math.ceil(Math.max(y0, y1, y2)));
    const edge = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
      (px - ax) * (by - ay) - (py - ay) * (bx - ax);
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const w0 = edge(x0, y0, x1, y1, px, py);
        const w1 = edge(x1, y1, x2, y2, px, py);
        const w2 = edge(x2, y2, x0, y0, px, py);
        const hasNeg = w0 < 0 || w1 < 0 || w2 < 0;
        const hasPos = w0 > 0 || w1 > 0 || w2 > 0;
        if (!(hasNeg && hasPos)) {
          this.drawPixel(px, py, color);
        }
      }
    }
  }

  public drawBitmap(
    x: number,
    y: number,
    bitmap: ArrayLike<number>,
    w: number,
    h: number,
    color = 1,
    bg?: number
  ) {
    if (!bitmap || typeof bitmap.length !== 'number') return;
    const iw = Math.max(0, Math.floor(w));
    const ih = Math.max(0, Math.floor(h));
    const byteWidth = Math.ceil(iw / 8);
    let b = 0;
    for (let j = 0; j < ih; j++) {
      for (let i = 0; i < iw; i++) {
        if ((i & 7) !== 0) {
          b <<= 1;
        } else {
          const idx = j * byteWidth + Math.floor(i / 8);
          b = idx < bitmap.length ? (Number(bitmap[idx]) || 0) : 0;
        }
        if ((b & 0x80) !== 0) {
          this.drawPixel(x + i, y + j, color);
        } else if (bg !== undefined) {
          this.drawPixel(x + i, y + j, bg);
        }
      }
    }
  }

  public printText(text: string, newline = false) {
    const s = Math.max(1, Math.min(4, Math.floor(this.textSize)));
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\n') {
        this.cursorX = 0;
        this.cursorY += 8 * s;
        continue;
      }
      if (ch === '\r') continue;
      if (this.cursorX + 6 * s > 128) {
        this.cursorX = 0;
        this.cursorY += 8 * s;
      }
      if (this.cursorY + 7 * s <= 64) {
        this.drawChar(this.cursorX, this.cursorY, ch, this.textColor, s);
      }
      this.cursorX += 6 * s;
    }
    if (newline) {
      this.cursorX = 0;
      this.cursorY += 8 * s;
    }
  }

  public processI2cPayload(bytes: number[]) {
    if (bytes.length === 0) return;
    const ctrl = bytes[0];
    if (ctrl === 0x00 || ctrl === 0x80) {
      // Command stream
      for (let i = 1; i < bytes.length; i++) {
        const cmd = bytes[i];
        if (cmd >= 0xb0 && cmd <= 0xb7) {
          this.pagePtr = cmd & 0x07;
        } else if (cmd === 0xa7) {
          if (!this.inverted && this.revision > 0) this.revision++;
          this.inverted = true;
        } else if (cmd === 0xa6) {
          if (this.inverted && this.revision > 0) this.revision++;
          this.inverted = false;
        } else if (cmd >= 0x00 && cmd <= 0x0f) {
          this.colPtr = (this.colPtr & 0xf0) | (cmd & 0x0f);
        } else if (cmd >= 0x10 && cmd <= 0x1f) {
          this.colPtr = (this.colPtr & 0x0f) | ((cmd & 0x0f) << 4);
        }
      }
    } else if (ctrl === 0x40) {
      // GDDRAM data stream
      for (let i = 1; i < bytes.length; i++) {
        const idx = (this.pagePtr & 7) * 128 + (this.colPtr & 127);
        this.staging[idx] = bytes[i] & 0xff;
        this.colPtr++;
        if (this.colPtr >= 128) {
          this.colPtr = 0;
          this.pagePtr = (this.pagePtr + 1) & 7;
        }
      }
      this.displayed.set(this.staging);
      this.revision++;
    }
  }

  public exportBytes(): number[] {
    return Array.from(this.displayed);
  }
}

/**
 * Virtual Wire / I2C Bus Controller backing Wire + MPU-6050 registers + SSD1306 GDDRAM + PCF8574 LCD.
 */
export class VirtualI2cBus {
  private devices: VirtualI2cDevice[] = [];
  private txAddr = 0;
  private txBuffer: number[] = [];
  private rxBuffer: number[] = [];
  private mpuRegPtr = 0x3b;
  private mpuPwrMgmt1 = 0x40; // Starts in sleep (bit 6 set), cleared when sketch writes 0 to 0x6B
  private mpuRegs = new Uint8Array(128);
  public readonly oled = new Ssd1306Framebuffer();

  public reset() {
    this.txAddr = 0;
    this.txBuffer = [];
    this.rxBuffer = [];
    this.mpuRegPtr = 0x3b;
    this.mpuPwrMgmt1 = 0x40;
    this.mpuRegs.fill(0);
    this.mpuRegs[0x6b] = 0x40;
    this.mpuRegs[0x75] = 0x68; // WHO_AM_I
    this.oled.reset();
  }

  public setDevices(devs: VirtualI2cDevice[] | undefined) {
    this.devices = devs ? [...devs] : [];
  }

  private findDevice(addr: number, kind?: 'oled' | 'mpu' | 'lcd'): VirtualI2cDevice | undefined {
    const exact = this.devices.find((d) => d.address === addr);
    if (exact) return exact;
    // Allow 0x3C / 0x3D fallback when a single OLED device is wired on the virtual I2C bus
    if (kind === 'oled' || addr === 0x3c || addr === 0x3d) {
      const oledDevices = this.devices.filter(
        (d) =>
          d.type === 'DISPLAY_OLED_SSD1306' ||
          d.type === 'OLED_DISPLAY' ||
          d.type.toUpperCase().includes('OLED') ||
          d.address === 0x3c ||
          d.address === 0x3d
      );
      if (oledDevices.length === 1) return oledDevices[0];
      const readyOled = oledDevices.find((d) => d.isPowered && d.isBusConnected);
      if (readyOled) return readyOled;
    }
    // Standalone fallback when no circuit I2C bus descriptor was passed (e.g., direct firmware unit test)
    if (this.devices.length === 0) {
      if ((kind === 'oled' || addr === 0x3c || addr === 0x3d)) {
        return { compId: 'virtual-oled', type: 'DISPLAY_OLED_SSD1306', address: addr, isPowered: true, isBusConnected: true };
      }
      if ((kind === 'mpu' || addr === 0x68 || addr === 0x69)) {
        return {
          compId: 'virtual-mpu',
          type: 'SENSOR_MPU6050',
          address: addr,
          isPowered: true,
          isBusConnected: true,
          accelX: 0,
          accelY: 0,
          accelZ: 1.0,
          gyroX: 0,
          gyroY: 0,
          gyroZ: 0,
          temperatureC: 25,
        };
      }
      if ((kind === 'lcd' || addr === 0x27 || addr === 0x3f)) {
        return { compId: 'virtual-lcd', type: 'DISPLAY_LCD1602', address: addr, isPowered: true, isBusConnected: true };
      }
    }
    return undefined;
  }

  public isDeviceReady(addr: number, kind?: 'oled' | 'mpu' | 'lcd'): VirtualI2cDevice | undefined {
    const dev = this.findDevice(addr, kind);
    if (!dev || !dev.isPowered || !dev.isBusConnected) return undefined;
    return dev;
  }

  public getMpuReading(addr = 0x68): {
    ax: number;
    ay: number;
    az: number;
    gx: number;
    gy: number;
    gz: number;
    tempC: number;
  } | null {
    const dev = this.isDeviceReady(addr, 'mpu');
    if (!dev) return null;
    return {
      ax: Number(dev.accelX ?? 0),
      ay: Number(dev.accelY ?? 0),
      az: Number(dev.accelZ ?? 1.0),
      gx: Number(dev.gyroX ?? 0),
      gy: Number(dev.gyroY ?? 0),
      gz: Number(dev.gyroZ ?? 0),
      tempC: Number(dev.temperatureC ?? 25.0),
    };
  }

  public wakeMpu() {
    this.mpuPwrMgmt1 = 0x00;
    this.mpuRegs[0x6b] = 0x00;
  }

  public beginTransmission(addr: number) {
    this.txAddr = Number(addr) & 0x7f;
    this.txBuffer = [];
  }

  public write(val: number | string | number[]): number {
    if (Array.isArray(val)) {
      for (const b of val) this.txBuffer.push(Number(b) & 0xff);
      return val.length;
    }
    if (typeof val === 'string') {
      for (let i = 0; i < val.length; i++) this.txBuffer.push(val.charCodeAt(i) & 0xff);
      return val.length;
    }
    this.txBuffer.push(Number(val) & 0xff);
    return 1;
  }

  public endTransmission(): number {
    const dev = this.isDeviceReady(this.txAddr);
    if (!dev) {
      this.txBuffer = [];
      return 2; // NACK on address
    }

    if (dev.type === 'SENSOR_MPU6050' || this.txAddr === 0x68 || this.txAddr === 0x69) {
      if (this.txBuffer.length >= 1) {
        this.mpuRegPtr = this.txBuffer[0] & 0x7f;
        for (let i = 1; i < this.txBuffer.length; i++) {
          const r = (this.mpuRegPtr + i - 1) & 0x7f;
          const v = this.txBuffer[i] & 0xff;
          this.mpuRegs[r] = v;
          if (r === 0x6b) this.mpuPwrMgmt1 = v;
        }
      }
    } else if (
      dev.type === 'DISPLAY_OLED_SSD1306' ||
      dev.type === 'OLED_DISPLAY' ||
      dev.type.toUpperCase().includes('OLED') ||
      this.txAddr === 0x3c ||
      this.txAddr === 0x3d
    ) {
      this.oled.processI2cPayload(this.txBuffer);
    }

    this.txBuffer = [];
    return 0; // ACK
  }

  private packInt16BigEndian(val: number): [number, number] {
    const clamped = Math.max(-32768, Math.min(32767, Math.round(val)));
    const u16 = clamped < 0 ? 65536 + clamped : clamped;
    return [(u16 >> 8) & 0xff, u16 & 0xff];
  }

  public requestFrom(addr: number, quantity: number): number {
    this.rxBuffer = [];
    const targetAddr = Number(addr) & 0x7f;
    const count = Math.max(0, Math.min(64, Math.floor(Number(quantity) || 0)));
    const dev = this.isDeviceReady(targetAddr);
    if (!dev || count === 0) return 0;

    if (dev.type === 'SENSOR_MPU6050' || targetAddr === 0x68 || targetAddr === 0x69) {
      // Refresh sensor measurement registers (0x3B..0x48) if not in sleep mode
      const asleep = (this.mpuPwrMgmt1 & 0x40) !== 0;
      const axRaw = asleep ? 0 : Number(dev.accelX ?? 0) * 16384;
      const ayRaw = asleep ? 0 : Number(dev.accelY ?? 0) * 16384;
      const azRaw = asleep ? 0 : Number(dev.accelZ ?? 1.0) * 16384;
      const tempRaw = asleep ? 0 : (Number(dev.temperatureC ?? 25.0) - 36.53) * 340;
      const gxRaw = asleep ? 0 : Number(dev.gyroX ?? 0) * 131;
      const gyRaw = asleep ? 0 : Number(dev.gyroY ?? 0) * 131;
      const gzRaw = asleep ? 0 : Number(dev.gyroZ ?? 0) * 131;

      const pairs: [number, number][] = [
        this.packInt16BigEndian(axRaw),
        this.packInt16BigEndian(ayRaw),
        this.packInt16BigEndian(azRaw),
        this.packInt16BigEndian(tempRaw),
        this.packInt16BigEndian(gxRaw),
        this.packInt16BigEndian(gyRaw),
        this.packInt16BigEndian(gzRaw),
      ];
      for (let i = 0; i < pairs.length; i++) {
        this.mpuRegs[0x3b + i * 2] = pairs[i][0];
        this.mpuRegs[0x3b + i * 2 + 1] = pairs[i][1];
      }
      this.mpuRegs[0x75] = dev.address & 0xfe; // WHO_AM_I (0x68)

      for (let i = 0; i < count; i++) {
        const reg = (this.mpuRegPtr + i) & 0x7f;
        this.rxBuffer.push(this.mpuRegs[reg]);
      }
      this.mpuRegPtr = (this.mpuRegPtr + count) & 0x7f;
      return this.rxBuffer.length;
    }

    for (let i = 0; i < count; i++) this.rxBuffer.push(0);
    return count;
  }

  public available(): number {
    return this.rxBuffer.length;
  }

  public read(): number {
    return this.rxBuffer.length > 0 ? this.rxBuffer.shift()! : -1;
  }

  public peek(): number {
    return this.rxBuffer.length > 0 ? this.rxBuffer[0] : -1;
  }
}
