export interface VirtualSpiPins {
  sck: string;
  miso: string;
  mosi: string;
  ss: string;
}

export interface VirtualSpiSettings {
  clockHz: number;
  bitOrder: number;
  dataMode: number;
}

export interface VirtualSpiDevice {
  csPin: string | number;
  type: string;
  temperatureC?: number;
  adcChannels?: number[];
  registers?: Record<number, number>;
  rxBytes?: number[];
  onTransfer?: (
    txByte: number,
    ctx: { csPin: string; txIndex: number; history: number[] }
  ) => number;
}

export interface VirtualSpiTransferRecord {
  tx: number;
  rx: number;
  csPin: string | null;
}

export interface VirtualSpiStateSnapshot {
  initialized: boolean;
  inTransaction: boolean;
  pins: VirtualSpiPins;
  settings: VirtualSpiSettings;
  transferCount: number;
  lastTxByte: number | null;
  lastRxByte: number | null;
  activeCsPin: string | null;
  history: VirtualSpiTransferRecord[];
}

export const SPI_MSBFIRST = 1;
export const SPI_LSBFIRST = 0;
export const SPI_MODE0 = 0x00;
export const SPI_MODE1 = 0x04;
export const SPI_MODE2 = 0x08;
export const SPI_MODE3 = 0x0c;

/** Return default hardware SPI pin identifiers for a supported target board. */
export function getBoardSpiPins(boardId?: string): VirtualSpiPins {
  switch ((boardId || 'arduino-uno').toLowerCase()) {
    case 'arduino-mega':
      return { sck: '52', miso: '50', mosi: '51', ss: '53' };
    case 'esp32':
    case 'esp32-s3':
      return { sck: '18', miso: '19', mosi: '23', ss: '5' };
    case 'esp32-c3':
      return { sck: '4', miso: '5', mosi: '6', ss: '7' };
    case 'esp8266':
      return { sck: '14', miso: '12', mosi: '13', ss: '15' };
    case 'stm32f103':
    case 'stm32-nucleo-f401':
      return { sck: 'PA5', miso: 'PA6', mosi: 'PA7', ss: 'PA4' };
    case 'rp2040-pico':
    case 'rp2350':
      return { sck: 'GP18', miso: 'GP16', mosi: 'GP19', ss: 'GP17' };
    case 'at89s52':
      return { sck: 'P1.7', miso: 'P1.6', mosi: 'P1.5', ss: 'P1.4' };
    default:
      return { sck: '13', miso: '12', mosi: '11', ss: '10' };
  }
}

interface DeviceSessionState {
  txIndex: number;
  history: number[];
  rxCursor: number;
  pendingMcpChannel?: number;
}

/**
 * Virtual SPI controller tracking active bus lines (SCK/MISO/MOSI/CS),
 * transaction settings, and peripheral byte exchanges during MCU firmware runs.
 */
export class VirtualSpiBus {
  private initialized = false;
  private inTransaction = false;
  private pins: VirtualSpiPins = getBoardSpiPins('arduino-uno');
  private settings: VirtualSpiSettings = {
    clockHz: 4_000_000,
    bitOrder: SPI_MSBFIRST,
    dataMode: SPI_MODE0,
  };
  private devices: VirtualSpiDevice[] = [];
  private sessions: Map<string, DeviceSessionState> = new Map();
  private transferCount = 0;
  private lastTxByte: number | null = null;
  private lastRxByte: number | null = null;
  private activeCsPin: string | null = null;
  private history: VirtualSpiTransferRecord[] = [];
  private prevLowCsKeys: Set<string> = new Set();

  public reset(boardId?: string) {
    this.initialized = false;
    this.inTransaction = false;
    this.pins = getBoardSpiPins(boardId);
    this.settings = {
      clockHz: 4_000_000,
      bitOrder: SPI_MSBFIRST,
      dataMode: SPI_MODE0,
    };
    this.sessions.clear();
    this.transferCount = 0;
    this.lastTxByte = null;
    this.lastRxByte = null;
    this.activeCsPin = null;
    this.history = [];
    this.prevLowCsKeys.clear();
  }

  public setDevices(devices?: VirtualSpiDevice[]) {
    this.devices = devices ? [...devices] : [];
  }

  public begin(
    boardId: string,
    normalizePin: (pin: number | string) => string,
    sckOrSs?: number | string,
    miso?: number | string,
    mosi?: number | string,
    ss?: number | string
  ): VirtualSpiPins {
    const defaults = getBoardSpiPins(boardId);
    if (sckOrSs !== undefined && miso !== undefined && mosi !== undefined) {
      this.pins = {
        sck: normalizePin(sckOrSs),
        miso: normalizePin(miso),
        mosi: normalizePin(mosi),
        ss: ss !== undefined ? normalizePin(ss) : defaults.ss,
      };
    } else if (sckOrSs !== undefined && miso === undefined) {
      this.pins = {
        ...defaults,
        ss: normalizePin(sckOrSs),
      };
    } else {
      this.pins = defaults;
    }
    this.initialized = true;
    return { ...this.pins };
  }

  public end() {
    this.initialized = false;
    this.inTransaction = false;
    this.activeCsPin = null;
  }

  public beginTransaction(settings?: Partial<VirtualSpiSettings>) {
    this.inTransaction = true;
    if (settings) {
      this.settings = {
        clockHz: Number(settings.clockHz) > 0 ? Number(settings.clockHz) : this.settings.clockHz,
        bitOrder: settings.bitOrder !== undefined ? Number(settings.bitOrder) : this.settings.bitOrder,
        dataMode: settings.dataMode !== undefined ? Number(settings.dataMode) : this.settings.dataMode,
      };
    }
  }

  public endTransaction() {
    this.inTransaction = false;
  }

  public setBitOrder(bitOrder: number) {
    this.settings.bitOrder = Number(bitOrder);
  }

  public setDataMode(dataMode: number) {
    this.settings.dataMode = Number(dataMode);
  }

  public setClockDivider(div: number) {
    const d = Math.max(2, Number(div) || 4);
    this.settings.clockHz = Math.round(16_000_000 / d);
  }

  private resolveSelectedDevice(
    gpioSnapshot: Record<string | number, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1 }>,
    normalizePin: (pin: number | string) => string
  ): { device: VirtualSpiDevice; csKey: string } | null {
    const isPinDrivenLow = (rawPin: string | number): boolean => {
      const k = normalizePin(rawPin);
      const st = gpioSnapshot[k] ?? gpioSnapshot[String(rawPin)];
      return Boolean(st && st.mode === 'OUTPUT' && st.value === 0);
    };

    for (let i = 0; i < this.devices.length; i++) {
      const dev = this.devices[i];
      const rawCs = String(dev.csPin);
      if (rawCs.toUpperCase() === 'ANY') {
        if (isPinDrivenLow(this.pins.ss)) {
          return { device: dev, csKey: `${this.pins.ss}:${i}` };
        }
        continue;
      }
      const normCs = normalizePin(dev.csPin);
      if (isPinDrivenLow(normCs)) {
        return { device: dev, csKey: `${normCs}:${i}` };
      }
    }

    // Clear frame state for CS lines that returned HIGH (transaction boundary)
    for (const key of Array.from(this.prevLowCsKeys)) {
      const pinOnly = key.split(':')[0];
      if (!isPinDrivenLow(pinOnly)) {
        this.sessions.delete(key);
        this.prevLowCsKeys.delete(key);
      }
    }

    return null;
  }

  private dispatchDeviceByte(
    dev: VirtualSpiDevice,
    csKey: string,
    txByte: number
  ): number {
    const csPin = csKey.split(':')[0];
    let sess = this.sessions.get(csKey);
    if (!sess) {
      sess = { txIndex: 0, history: [], rxCursor: 0 };
      this.sessions.set(csKey, sess);
    }
    this.prevLowCsKeys.add(csKey);

    let rxByte = 0xff;
    if (dev.onTransfer) {
      rxByte = dev.onTransfer(txByte, {
        csPin,
        txIndex: sess.txIndex,
        history: [...sess.history],
      }) & 0xff;
    } else if (dev.rxBytes && dev.rxBytes.length > 0) {
      rxByte = dev.rxBytes[sess.rxCursor % dev.rxBytes.length] & 0xff;
      sess.rxCursor++;
    } else if (dev.type.toUpperCase().includes('MAX6675')) {
      const tempC = Math.max(0, Math.min(1023.75, Number(dev.temperatureC ?? 25)));
      const raw12 = Math.round(tempC * 4) & 0x0fff;
      const frame16 = raw12 << 3;
      rxByte = sess.txIndex % 2 === 0 ? (frame16 >> 8) & 0xff : frame16 & 0xff;
    } else if (dev.type.toUpperCase().includes('MCP3008')) {
      if (sess.txIndex === 0) {
        rxByte = 0x00;
      } else if (sess.txIndex === 1) {
        const ch = (txByte >> 4) & 0x07;
        sess.pendingMcpChannel = ch;
        const adc = Math.max(0, Math.min(1023, Math.round(dev.adcChannels?.[ch] ?? 512)));
        rxByte = (adc >> 8) & 0x03;
      } else {
        const ch = sess.pendingMcpChannel ?? 0;
        const adc = Math.max(0, Math.min(1023, Math.round(dev.adcChannels?.[ch] ?? 512)));
        rxByte = adc & 0xff;
      }
    } else if (dev.registers) {
      if (sess.txIndex === 0) {
        rxByte = 0x00;
      } else {
        const addr = sess.history[0] & 0x7f;
        rxByte = (dev.registers[addr] ?? 0x00) & 0xff;
      }
    } else if (dev.type.toUpperCase().includes('LOOPBACK')) {
      rxByte = txByte & 0xff;
    } else {
      rxByte = 0x00;
    }

    sess.txIndex++;
    sess.history.push(txByte);
    return rxByte;
  }

  public transferByte(
    txVal: number,
    gpioSnapshot: Record<string | number, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1 }>,
    normalizePin: (pin: number | string) => string
  ): number {
    const txByte = (Number(txVal) || 0) & 0xff;
    const selected = this.resolveSelectedDevice(gpioSnapshot, normalizePin);
    const rxByte = selected
      ? this.dispatchDeviceByte(selected.device, selected.csKey, txByte)
      : 0xff;

    this.transferCount++;
    this.lastTxByte = txByte;
    this.lastRxByte = rxByte;
    this.activeCsPin = selected ? selected.csKey.split(':')[0] : null;
    this.history.push({ tx: txByte, rx: rxByte, csPin: this.activeCsPin });
    if (this.history.length > 128) {
      this.history.shift();
    }
    return rxByte;
  }

  public transfer16(
    txVal: number,
    gpioSnapshot: Record<string | number, { mode: 'INPUT' | 'OUTPUT'; value: 0 | 1 }>,
    normalizePin: (pin: number | string) => string
  ): number {
    const v = (Number(txVal) || 0) & 0xffff;
    if (this.settings.bitOrder === SPI_LSBFIRST) {
      const lo = this.transferByte(v & 0xff, gpioSnapshot, normalizePin);
      const hi = this.transferByte((v >> 8) & 0xff, gpioSnapshot, normalizePin);
      return ((hi << 8) | lo) & 0xffff;
    }
    const hi = this.transferByte((v >> 8) & 0xff, gpioSnapshot, normalizePin);
    const lo = this.transferByte(v & 0xff, gpioSnapshot, normalizePin);
    return ((hi << 8) | lo) & 0xffff;
  }

  public getState(): VirtualSpiStateSnapshot {
    return {
      initialized: this.initialized,
      inTransaction: this.inTransaction,
      pins: { ...this.pins },
      settings: { ...this.settings },
      transferCount: this.transferCount,
      lastTxByte: this.lastTxByte,
      lastRxByte: this.lastRxByte,
      activeCsPin: this.activeCsPin,
      history: [...this.history],
    };
  }
}
