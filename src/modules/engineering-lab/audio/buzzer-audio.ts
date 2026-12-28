'use client';

export interface ActiveBuzzerSample {
  id: string;
  type: string;
  on: boolean;
  vDiff: number;
  toneHz?: number;
}

interface BuzzerVoice {
  osc: OscillatorNode;
  gain: GainNode;
  lastFreq: number;
  lastVol: number;
}

let sharedAudioCtx: AudioContext | null = null;
let audioUnlocked = false;
const activeVoices = new Map<string, BuzzerVoice>();

function getAudioContextCtor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * Unlock/resume the browser Web AudioContext from an explicit user gesture
 * (such as pressing Play/Simulate). Safely no-ops in Node/SSR/Vitest.
 */
export function unlockBuzzerAudio(): boolean {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return false;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    audioUnlocked = true;
    return true;
  } catch {
    return false;
  }
}

export function isBuzzerAudioUnlocked(): boolean {
  return Boolean(audioUnlocked && sharedAudioCtx && sharedAudioCtx.state !== 'closed');
}

function stopVoice(id: string) {
  const voice = activeVoices.get(id);
  if (!voice) return;
  activeVoices.delete(id);
  try {
    const now = sharedAudioCtx?.currentTime ?? 0;
    voice.gain.gain.setTargetAtTime(0, now, 0.015);
    voice.osc.stop(now + 0.06);
  } catch {
    // Ignore stopped oscillator errors during teardown
  }
}

/** Immediately mute and dispose all active synthesized buzzer oscillators. */
export function stopAllBuzzerAudio(): void {
  for (const id of Array.from(activeVoices.keys())) {
    stopVoice(id);
  }
}

/**
 * Synchronize active Web Audio oscillators with solved MNA buzzer/speaker telemetry.
 * Remains silent unless user gesture unlocked AudioContext AND device is powered/driven.
 */
export function syncBuzzerAudio(buzzers: ActiveBuzzerSample[]): void {
  if (!audioUnlocked || !sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    return;
  }
  const ctx = sharedAudioCtx;
  const now = ctx.currentTime;
  const seen = new Set<string>();

  for (const b of buzzers) {
    const absV = Math.abs(Number(b.vDiff) || 0);
    const toneHz = Number(b.toneHz || 0);
    const isActiveBuzzer = b.type.includes('ACTIVE');
    const isAudible =
      Boolean(b.on) &&
      (toneHz >= 31 || (isActiveBuzzer && absV > 1.5));

    if (!isAudible) {
      stopVoice(b.id);
      continue;
    }

    seen.add(b.id);
    const targetFreq = toneHz >= 31 ? Math.min(16000, toneHz) : 2400;
    const driveLevel = toneHz >= 31 ? Math.max(0.4, Math.min(1, absV / 5.0)) : Math.min(1, absV / 5.0);
    const targetGain = Math.max(0.005, Math.min(0.08, driveLevel * 0.07));

    let voice = activeVoices.get(b.id);
    if (!voice) {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = b.type.includes('SPEAKER') ? 'sine' : 'square';
        osc.frequency.setValueAtTime(targetFreq, now);
        gain.gain.setValueAtTime(0, now);
        gain.gain.setTargetAtTime(targetGain, now, 0.015);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        voice = { osc, gain, lastFreq: targetFreq, lastVol: targetGain };
        activeVoices.set(b.id, voice);
      } catch {
        // Safe fallback if browser blocks audio node creation
      }
    } else {
      if (Math.abs(voice.lastFreq - targetFreq) > 0.5) {
        voice.osc.frequency.setTargetAtTime(targetFreq, now, 0.01);
        voice.lastFreq = targetFreq;
      }
      if (Math.abs(voice.lastVol - targetGain) > 0.002) {
        voice.gain.gain.setTargetAtTime(targetGain, now, 0.015);
        voice.lastVol = targetGain;
      }
    }
  }

  for (const id of Array.from(activeVoices.keys())) {
    if (!seen.has(id)) {
      stopVoice(id);
    }
  }
}
