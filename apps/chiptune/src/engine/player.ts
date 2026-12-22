export interface StudioPlayer {
  setBuffer(buffer: AudioBuffer | null, resetPos?: boolean): void;
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  setLoop(enabled: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  isPlaying(): boolean;
  readWaveform(target: Uint8Array<ArrayBuffer>): void;
  decodeAudio(data: ArrayBuffer): Promise<AudioBuffer>;
  createAudioBuffer(left: Float32Array, right: Float32Array, sampleRate: number): AudioBuffer;
  dispose(): void;
}

export function createStudioPlayer(): StudioPlayer {
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let buffer: AudioBuffer | null = null;
  let source: AudioBufferSourceNode | null = null;
  let playing = false;
  let loop = true;
  let startedAt = 0;
  let offsetSec = 0;

  function ensureContext(): AudioContext {
    if (!ctx) {
      ctx = new AudioContext();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.72;
      analyser.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }
    return ctx;
  }

  function stopSource(): void {
    if (!source) return;
    source.onended = null;
    try {
      source.stop();
    } catch {
      return;
    }
    source.disconnect();
    source = null;
  }

  function startFrom(posSec: number): void {
    if (!buffer) return;
    const ac = ensureContext();
    stopSource();
    const clamped = Math.max(0, Math.min(posSec, Math.max(0, buffer.duration - 0.01)));
    const next = ac.createBufferSource();
    next.buffer = buffer;
    next.loop = loop;
    if (analyser) next.connect(analyser);
    else next.connect(ac.destination);

    next.onended = () => {
      if (source === next && !loop) {
        playing = false;
        offsetSec = 0;
        source = null;
      }
    };

    next.start(0, clamped);
    source = next;
    startedAt = ac.currentTime;
    offsetSec = clamped;
    playing = true;
  }

  function getCurrentTime(): number {
    if (!buffer || buffer.duration <= 0) return 0;
    if (!playing || !ctx) return offsetSec;
    const elapsed = offsetSec + (ctx.currentTime - startedAt);
    return loop ? elapsed % buffer.duration : Math.min(elapsed, buffer.duration);
  }

  return {
    setBuffer(nextBuffer, resetPos = false) {
      const wasPlaying = playing;
      const prevTime = resetPos ? 0 : getCurrentTime();
      stopSource();
      playing = false;
      buffer = nextBuffer;
      offsetSec = nextBuffer ? Math.min(prevTime, Math.max(0, nextBuffer.duration - 0.05)) : 0;
      if (wasPlaying && nextBuffer) {
        startFrom(offsetSec);
      }
    },
    play() {
      if (!buffer || playing) return;
      startFrom(offsetSec);
    },
    pause() {
      if (!playing) return;
      offsetSec = getCurrentTime();
      stopSource();
      playing = false;
    },
    seek(seconds) {
      if (!buffer) return;
      const clamped = Math.max(0, Math.min(seconds, buffer.duration));
      offsetSec = clamped;
      if (playing) {
        startFrom(clamped);
      }
    },
    setLoop(enabled) {
      loop = enabled;
      if (source) source.loop = enabled;
    },
    getCurrentTime,
    getDuration() {
      return buffer?.duration ?? 0;
    },
    isPlaying() {
      return playing;
    },
    readWaveform(target) {
      if (analyser && playing) {
        analyser.getByteTimeDomainData(target);
      } else {
        target.fill(128);
      }
    },
    async decodeAudio(data) {
      const ac = ensureContext();
      return ac.decodeAudioData(data.slice(0));
    },
    createAudioBuffer(left, right, sampleRate) {
      const ac = ensureContext();
      const buf = ac.createBuffer(2, left.length, sampleRate);
      buf.getChannelData(0).set(left);
      buf.getChannelData(1).set(right);
      return buf;
    },
    dispose() {
      stopSource();
      if (ctx) {
        void ctx.close();
        ctx = null;
        analyser = null;
      }
    },
  };
}
