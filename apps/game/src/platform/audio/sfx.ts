import type { SfxId } from "../../game/types";

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export interface SfxPlayer {
  readonly muted: boolean;
  toggleMute(): boolean;
  setVolume(volume: number): void;
  play(id: SfxId): void;
}

export function createSfxPlayer(getGainScale: () => number): SfxPlayer {
  let ctx: AudioContext | null = null;
  let muted = false;
  let localVolume = 1;

  function effectiveGain(): number {
    if (muted) return 0;
    return Math.max(0, Math.min(1, localVolume * getGainScale()));
  }

  function ensureContext(): AudioContext | null {
    if (effectiveGain() <= 0) return null;
    if (!ctx) {
      const AC = window.AudioContext ?? (window as WebkitAudioWindow).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
    return ctx;
  }

  function tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType = "square",
    vol = 0.13,
    delaySec = 0,
  ): void {
    const c = ensureContext();
    const scale = effectiveGain();
    if (!c || scale <= 0) return;
    const startAt = c.currentTime + delaySec;
    const stopAt = startAt + dur;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), stopAt);
    gain.gain.setValueAtTime(Math.max(0.001, vol * scale), startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, stopAt);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(startAt);
    osc.stop(stopAt);
  }

  function noise(dur = 0.1, vol = 0.16, delaySec = 0): void {
    const c = ensureContext();
    const scale = effectiveGain();
    if (!c || scale <= 0) return;
    const startAt = c.currentTime + delaySec;
    const stopAt = startAt + dur;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, vol * scale), startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, stopAt);
    src.connect(gain);
    gain.connect(c.destination);
    src.start(startAt);
  }

  const handlers: Record<SfxId, () => void> = {
    whiff: () => tone(260, 110, 0.08, "triangle", 0.08),
    hitLight: () => {
      noise(0.07, 0.18);
      tone(210, 65, 0.09, "square", 0.14);
    },
    hitHeavy: () => {
      noise(0.14, 0.25);
      tone(160, 42, 0.16, "sawtooth", 0.18);
    },
    block: () => tone(780, 460, 0.07, "square", 0.12),
    bleep: () => tone(1000, 1000, 0.15, "sine", 0.13),
    special: () => {
      tone(320, 680, 0.18, "sawtooth", 0.12);
      tone(1000, 980, 0.12, "sine", 0.11, 0.07);
    },
    superFlash: () => {
      tone(200, 880, 0.28, "sawtooth", 0.16);
      tone(440, 1320, 0.3, "square", 0.14, 0.1);
      noise(0.25, 0.22, 0.18);
    },
    thunder: () => {
      noise(0.5, 0.3);
      tone(140, 32, 0.55, "sawtooth", 0.22);
    },
    flex: () => {
      tone(330, 523, 0.12, "triangle", 0.12);
      tone(523, 784, 0.18, "square", 0.12, 0.11);
    },
    jet: () => {
      noise(0.35, 0.16);
      tone(600, 140, 0.35, "sawtooth", 0.1);
    },
    jump: () => tone(180, 420, 0.11, "triangle", 0.09),
    ko: () => {
      noise(0.45, 0.28);
      tone(220, 40, 0.55, "sawtooth", 0.2);
      tone(160, 35, 0.5, "square", 0.18, 0.16);
    },
    roundStart: () => {
      tone(440, 440, 0.1, "square", 0.1, 0);
      tone(554, 554, 0.1, "square", 0.1, 0.13);
      tone(659, 880, 0.22, "square", 0.13, 0.26);
    },
    towerStep: () => {
      tone(180, 140, 0.12, "sawtooth", 0.12);
      tone(240, 320, 0.15, "square", 0.1, 0.09);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.16, "square", 0.11, i * 0.11));
    },
    hyperCutin: () => {
      [523, 659, 784, 1046, 1318].forEach((f, i) =>
        tone(f, f * 1.15, 0.12, "sawtooth", 0.14, i * 0.045),
      );
      noise(0.28, 0.22, 0.18);
    },
    squawk: () => {
      tone(980, 1480, 0.12, "sawtooth", 0.16);
      tone(1420, 620, 0.22, "square", 0.15, 0.11);
    },
    crack: () => {
      noise(0.35, 0.3);
      tone(190, 38, 0.4, "sawtooth", 0.22);
    },
  };

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    setVolume(volume: number) {
      localVolume = Math.max(0, Math.min(1, volume));
    },
    play(id: SfxId) {
      handlers[id]();
    },
  };
}
