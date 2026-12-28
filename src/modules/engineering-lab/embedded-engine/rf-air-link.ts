import { CircuitComponent } from '../types';
import { VirtualSpiDevice } from './spi-bus';

export type RfProtocol = 'HC05_UART' | 'NRF24_SPI' | 'LORA_SPI' | 'WIFI_AT';

export interface RfNodeConfig {
  nodeId: string;
  protocol: RfProtocol;
  /** Shared channel (nRF24), frequencyMhz (LoRa), or pairing key/baud (HC-05) */
  channelKey: string | number;
  powered?: boolean;
}

export interface RfPacket {
  id: string;
  fromNodeId: string;
  protocol: RfProtocol;
  channelKey: string;
  payload: number[];
  text: string;
  timestamp: number;
}

function normalizeChannel(protocol: RfProtocol, raw: string | number): string {
  if (protocol === 'LORA_SPI') {
    const f = Number(raw);
    return Number.isFinite(f) ? f.toFixed(1) : String(raw).trim().toLowerCase();
  }
  return String(raw).trim().toLowerCase();
}

function toBytes(payload: string | number[]): { bytes: number[]; text: string } {
  if (typeof payload === 'string') {
    const bytes = Array.from(payload, (ch) => ch.charCodeAt(0) & 0xff);
    return { bytes, text: payload };
  }
  const bytes = payload.map((b) => Number(b) & 0xff);
  const text = bytes.map((b) => String.fromCharCode(b)).join('');
  return { bytes, text };
}

/**
 * Lightweight virtual RF & Bluetooth SPP air-link bus allowing paired
 * MODULE_BLUETOOTH_HC05 (UART), MODULE_NRF24L01 (SPI), and MODULE_LORA_SX1278 (SPI)
 * instances tuned to the same channel/frequency to exchange packets cleanly.
 */
export class VirtualRfAirLink {
  private nodes: Map<string, RfNodeConfig & { normChannel: string }> = new Map();
  private inboxes: Map<string, RfPacket[]> = new Map();
  private packetSeq = 0;

  public reset(): void {
    this.nodes.clear();
    this.inboxes.clear();
    this.esp01Sessions.clear();
    this.packetSeq = 0;
  }

  private esp01Sessions: Map<string, { cwMode: number; ssid?: string; connected: boolean; socketHost?: string }> = new Map();

  /**
   * Process an AT command for a powered MODULE_WIFI_ESP01 registered on this air-link.
   * Returns null/empty if the module is unpowered or disabled.
   */
  public sendEsp01AtCommand(nodeId: string, rawCommand: string, channelKey: string | number = 'wifi-default'): string | null {
    const node = this.nodes.get(nodeId);
    if (!node || node.powered === false) {
      return null;
    }
    const cmd = rawCommand.trim();
    const upper = cmd.toUpperCase();
    let sess = this.esp01Sessions.get(nodeId);
    if (!sess) {
      sess = { cwMode: 1, connected: false };
      this.esp01Sessions.set(nodeId, sess);
    }

    if (upper === 'AT') {
      return 'OK\r\n';
    }
    if (upper === 'AT+GMR') {
      return 'AT version:1.7.4.0\r\nSDK version:3.0.4\r\nOK\r\n';
    }
    if (upper.startsWith('AT+CWMODE=')) {
      const m = parseInt(cmd.split('=')[1] || '1', 10);
      if (Number.isFinite(m) && m >= 1 && m <= 3) {
        sess.cwMode = m;
        return 'OK\r\n';
      }
      return 'ERROR\r\n';
    }
    if (upper === 'AT+CWMODE?') {
      return `+CWMODE:${sess.cwMode}\r\nOK\r\n`;
    }
    if (upper.startsWith('AT+CWJAP=')) {
      const ssidMatch = cmd.match(/AT\+CWJAP="([^"]*)"/i);
      sess.ssid = ssidMatch?.[1] || 'EIHOUSE_LAB';
      sess.connected = true;
      this.registerNode({ nodeId, protocol: 'WIFI_AT', channelKey: sess.ssid, powered: true });
      return 'WIFI CONNECTED\r\nWIFI GOT IP\r\nOK\r\n';
    }
    if (upper.startsWith('AT+CIPSTART=')) {
      const hostMatch = cmd.match(/AT\+CIPSTART="[^"]*","([^"]*)"/i);
      sess.socketHost = hostMatch?.[1] || '192.168.1.1';
      return 'CONNECT\r\nOK\r\n';
    }
    if (upper.startsWith('AT+CIPSEND=') || upper.startsWith('AT+SEND=')) {
      const payload = cmd.includes(':') ? cmd.split(':').slice(1).join(':') : cmd.split('=').slice(1).join('=');
      const ch = sess.ssid || channelKey;
      this.transmitPacket(nodeId, 'WIFI_AT', ch, payload);
      return 'SEND OK\r\n';
    }
    if (upper === 'AT+CIFSR') {
      return sess.connected
        ? '+CIFSR:STAIP,"192.168.4.2"\r\nOK\r\n'
        : '+CIFSR:STAIP,"0.0.0.0"\r\nOK\r\n';
    }
    return 'ERROR\r\n';
  }

  public registerNode(config: RfNodeConfig): void {
    const normChannel = normalizeChannel(config.protocol, config.channelKey);
    this.nodes.set(config.nodeId, {
      ...config,
      powered: config.powered !== false,
      normChannel,
    });
    if (!this.inboxes.has(config.nodeId)) {
      this.inboxes.set(config.nodeId, []);
    }
  }

  public unregisterNode(nodeId: string): void {
    this.nodes.delete(nodeId);
    this.inboxes.delete(nodeId);
  }

  public setNodePowered(nodeId: string, powered: boolean): void {
    const node = this.nodes.get(nodeId);
    if (node) node.powered = powered;
  }

  /**
   * Transmit a packet from `fromNodeId` onto the virtual RF medium.
   * Delivers only to powered peers matching both `protocol` and `channelKey`.
   */
  public transmitPacket(
    fromNodeId: string,
    protocol: RfProtocol,
    channelKey: string | number,
    payload: string | number[]
  ): string[] {
    const sender = this.nodes.get(fromNodeId);
    if (sender && sender.powered === false) {
      return [];
    }

    const normChannel = normalizeChannel(protocol, channelKey);
    const { bytes, text } = toBytes(payload);
    const pkt: RfPacket = {
      id: `rf_${++this.packetSeq}`,
      fromNodeId,
      protocol,
      channelKey: normChannel,
      payload: bytes,
      text,
      timestamp: Date.now(),
    };

    const recipients: string[] = [];
    for (const [peerId, peer] of this.nodes.entries()) {
      if (peerId === fromNodeId) continue;
      if (peer.powered === false) continue;
      if (peer.protocol !== protocol) continue;
      if (peer.normChannel !== normChannel) continue;

      let inbox = this.inboxes.get(peerId);
      if (!inbox) {
        inbox = [];
        this.inboxes.set(peerId, inbox);
      }
      inbox.push({ ...pkt, payload: [...pkt.payload] });
      if (inbox.length > 64) {
        inbox.shift();
      }
      recipients.push(peerId);
    }

    return recipients;
  }

  public availableCount(nodeId: string): number {
    return this.inboxes.get(nodeId)?.length ?? 0;
  }

  public peekPackets(nodeId: string): RfPacket[] {
    return [...(this.inboxes.get(nodeId) ?? [])];
  }

  public popNextPacket(nodeId: string): RfPacket | null {
    const inbox = this.inboxes.get(nodeId);
    if (!inbox || inbox.length === 0) return null;
    return inbox.shift() ?? null;
  }

  public popNextText(nodeId: string): string | null {
    return this.popNextPacket(nodeId)?.text ?? null;
  }

  /**
   * Build a VirtualSpiDevice adapter for MODULE_NRF24L01 over SPI:
   * - Command 0xA0 (W_TX_PAYLOAD): remaining bytes in CS-LOW frame transmit onto `channel`
   * - Command 0x61 (R_RX_PAYLOAD): shifts queued incoming packet bytes onto MISO
   * - Command 0x07 / NOP (0xFF): returns STATUS byte (0x40 RX_DR set when packet queued)
   */
  public createNrf24SpiDevice(
    nodeId: string,
    csPin: string | number,
    channel: number = 76
  ): VirtualSpiDevice {
    this.registerNode({ nodeId, protocol: 'NRF24_SPI', channelKey: channel, powered: true });
    let activeCmd = 0xff;
    let expectedLen = 0;
    let txBuffer: number[] = [];
    let rxBuffer: number[] = [];
    let rxIdx = 0;

    return {
      csPin,
      type: 'MODULE_NRF24L01',
      onTransfer: (txByte, { txIndex }) => {
        if (txIndex === 0) {
          const hadData = this.availableCount(nodeId) > 0;
          activeCmd = txByte & 0xff;
          expectedLen = 0;
          if (activeCmd === 0xa1 && txBuffer.length > 0) {
            this.transmitPacket(nodeId, 'NRF24_SPI', channel, txBuffer);
            txBuffer = [];
          } else if (activeCmd === 0x61) {
            const nextPkt = this.popNextPacket(nodeId);
            rxBuffer = nextPkt ? [nextPkt.payload.length, ...nextPkt.payload] : [0];
            rxIdx = 0;
          } else if (activeCmd === 0xa0) {
            txBuffer = [];
          }
          return hadData ? 0x40 : 0x0e;
        }

        if (activeCmd === 0xa0) {
          if (txIndex === 1) {
            expectedLen = Math.max(0, Math.min(32, txByte & 0xff));
          } else {
            txBuffer.push(txByte & 0xff);
            if (expectedLen > 0 && txBuffer.length >= expectedLen) {
              this.transmitPacket(nodeId, 'NRF24_SPI', channel, txBuffer);
              txBuffer = [];
              expectedLen = 0;
            }
          }
          return 0x0e;
        }

        if (activeCmd === 0x61) {
          const val = rxIdx < rxBuffer.length ? rxBuffer[rxIdx++] : 0x00;
          return val;
        }

        return 0x00;
      },
      registers: undefined,
    };
  }

  /**
   * Build a VirtualSpiDevice adapter for MODULE_NRF24L01 / MODULE_LORA_SX1278 packet FIFO:
   * Protocol:
   * - Frame starting with `0x80` writes FIFO payload and transmits packet upon trailing `0x00` or via fixed-len header `[0x80, len, ...bytes]`
   * - Frame starting with `0x00` reads next incoming packet length (byte 1) and payload bytes (byte 2+)
   * - Command `0x42` reads Semtech SX1278 silicon version `0x12`
   */
  public createLoraSpiDevice(
    nodeId: string,
    csPin: string | number,
    frequencyMhz: number = 433.0
  ): VirtualSpiDevice {
    this.registerNode({ nodeId, protocol: 'LORA_SPI', channelKey: frequencyMhz, powered: true });
    let cmd = 0;
    let expectedLen = 0;
    let txBuf: number[] = [];
    let rxPacket: number[] = [];

    return {
      csPin,
      type: 'MODULE_LORA_SX1278',
      onTransfer: (txByte, { txIndex }) => {
        if (txIndex === 0) {
          const hadData = this.availableCount(nodeId) > 0;
          cmd = txByte & 0xff;
          expectedLen = 0;
          txBuf = [];
          if (cmd === 0x00) {
            const pkt = this.popNextPacket(nodeId);
            rxPacket = pkt ? [pkt.payload.length, ...pkt.payload] : [0];
          }
          return hadData ? 0x40 : 0x00;
        }

        if (cmd === 0x42) {
          return 0x12; // SX1278 version register
        }

        if (cmd === 0x80) {
          if (txIndex === 1) {
            expectedLen = Math.max(0, Math.min(64, txByte & 0xff));
            if (expectedLen === 0) {
              return 0x00;
            }
          } else {
            txBuf.push(txByte & 0xff);
            if (expectedLen > 0 && txBuf.length >= expectedLen) {
              this.transmitPacket(nodeId, 'LORA_SPI', frequencyMhz, txBuf);
              txBuf = [];
              expectedLen = 0;
            }
          }
          return 0x00;
        }

        if (cmd === 0x00) {
          const idx = txIndex - 1;
          return idx < rxPacket.length ? rxPacket[idx] : 0x00;
        }

        return 0x00;
      },
    };
  }
}

export const sharedRfAirLink = new VirtualRfAirLink();

export interface LiveRfPeripheralSyncResult {
  spiDevices: VirtualSpiDevice[];
  hc05Nodes: Array<{ compId: string; channelKey: string | number; isConnected: boolean }>;
  wifiEsp01Nodes: Array<{ compId: string; channelKey: string | number; isConnected: boolean }>;
}

/**
 * Resolve wired RF & SPI peripherals (`MODULE_NRF24L01`, `MODULE_LORA_SX1278`,
 * `MODULE_BLUETOOTH_HC05`) in the live schematic against the active MCU netlist,
 * registering them on `rfLink` and returning stateful `spiDevices` for `VirtualMcuRuntime`.
 */
export function syncLiveRfAndSpiPeripherals(params: {
  components: CircuitComponent[];
  getNetForPin: (compId: string, pinId: string) => string | undefined;
  mcuCompId?: string;
  mcuPinIds?: string[];
  compStates: Record<string, { on?: boolean } | undefined>;
  adapterCache: Map<string, VirtualSpiDevice>;
  rfLink?: VirtualRfAirLink;
}): LiveRfPeripheralSyncResult {
  const {
    components,
    getNetForPin,
    mcuCompId,
    mcuPinIds = [],
    compStates,
    adapterCache,
    rfLink = sharedRfAirLink,
  } = params;

  const netToMcuPin = new Map<string, string>();
  if (mcuCompId) {
    for (const pId of mcuPinIds) {
      const net = getNetForPin(mcuCompId, pId);
      if (net && !netToMcuPin.has(net)) {
        netToMcuPin.set(net, pId);
      }
    }
  }

  const findWiredMcuPin = (comp: CircuitComponent, regex: RegExp): string | undefined => {
    for (const p of comp.pins || []) {
      const tokens = `${p.id} ${p.name || ''}`.trim().split(/[\/()\s,]+/);
      if (tokens.some((tok) => regex.test(tok))) {
        const net = getNetForPin(comp.id, p.id);
        if (net && netToMcuPin.has(net)) return netToMcuPin.get(net);
      }
    }
    return undefined;
  };

  const spiDevices: VirtualSpiDevice[] = [];
  const hc05Nodes: LiveRfPeripheralSyncResult['hc05Nodes'] = [];
  const wifiEsp01Nodes: LiveRfPeripheralSyncResult['wifiEsp01Nodes'] = [];
  const activeCacheKeys = new Set<string>();

  for (const comp of components) {
    const t = comp.type || '';
    const isPowered = Boolean(compStates[comp.id]?.on ?? true);

    if (t === 'MODULE_NRF24L01') {
      const csPin = findWiredMcuPin(comp, /^(csn|cs|ss)$/i) ?? '10';
      const channel = Number(comp.parameters?.channel ?? 76);
      const cacheKey = `${comp.id}:NRF:${csPin}:${channel}`;
      activeCacheKeys.add(cacheKey);
      let adapter = adapterCache.get(cacheKey);
      if (!adapter) {
        adapter = rfLink.createNrf24SpiDevice(comp.id, csPin, channel);
        adapterCache.set(cacheKey, adapter);
      }
      rfLink.setNodePowered(comp.id, isPowered);
      spiDevices.push(adapter);
    } else if (t === 'MODULE_LORA_SX1278') {
      const csPin = findWiredMcuPin(comp, /^(nss|cs|ss)$/i) ?? '10';
      const freqMhz = Number(comp.parameters?.frequencyMhz ?? 433.0);
      const cacheKey = `${comp.id}:LORA:${csPin}:${freqMhz}`;
      activeCacheKeys.add(cacheKey);
      let adapter = adapterCache.get(cacheKey);
      if (!adapter) {
        adapter = rfLink.createLoraSpiDevice(comp.id, csPin, freqMhz);
        adapterCache.set(cacheKey, adapter);
      }
      rfLink.setNodePowered(comp.id, isPowered);
      spiDevices.push(adapter);
    } else if (t === 'MODULE_BLUETOOTH_HC05' || t === 'HC05' || t === 'HC06') {
      const channelKey = String(comp.parameters?.pairKey ?? comp.parameters?.channel ?? comp.parameters?.baudRate ?? 9600);
      rfLink.registerNode({ nodeId: comp.id, protocol: 'HC05_UART', channelKey, powered: isPowered });
      const uartConnected = Boolean(findWiredMcuPin(comp, /^(txd|rxd|tx|rx)$/i));
      hc05Nodes.push({ compId: comp.id, channelKey, isConnected: isPowered && uartConnected });
    } else if (t === 'MODULE_WIFI_ESP01' || t === 'MODULE_ESP01') {
      const channelKey = String(comp.parameters?.ssid ?? comp.parameters?.channel ?? comp.parameters?.baudRate ?? 'wifi-default');
      rfLink.registerNode({ nodeId: comp.id, protocol: 'WIFI_AT', channelKey, powered: isPowered });
      const uartConnected = Boolean(findWiredMcuPin(comp, /^(txd|rxd|tx|rx)$/i));
      wifiEsp01Nodes.push({ compId: comp.id, channelKey, isConnected: isPowered && uartConnected });
    }
  }

  for (const key of Array.from(adapterCache.keys())) {
    if (!activeCacheKeys.has(key)) {
      adapterCache.delete(key);
    }
  }

  return { spiDevices, hc05Nodes, wifiEsp01Nodes };
}
