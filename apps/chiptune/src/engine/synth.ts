import { midiToFreq } from "./fft";
import type { ChiptuneParams, ChiptuneTrack, DutyCycle } from "./types";

const RENDER_SAMPLE_RATE = 44100;
const HARMONIC_COUNT = 32;

function createPulseWave(ctx: BaseAudioContext, duty: DutyCycle): PeriodicWave {
  const real = new Float32Array(HARMONIC_COUNT + 1);
  const imag = new Float32Array(HARMONIC_COUNT + 1);
  for (let n = 1; n <= HARMONIC_COUNT; n++) {
    imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function createSteppedTriangleWave(ctx: BaseAudioContext): PeriodicWave {
  const real = new Float32Array(HARMONIC_COUNT + 1);
  const imag = new Float32Array(HARMONIC_COUNT + 1);
  for (let n = 1; n <= HARMONIC_COUNT; n += 2) {
    const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
    imag[n] = (sign * 8) / (Math.PI * Math.PI * n * n);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function createLfsrNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lfsr = 0x7fff;
  let hold = 0;
  for (let i = 0; i < length; i++) {
    if (i % 4 === 0) {
      const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
      lfsr = (lfsr >> 1) | (bit << 14);
      hold = (lfsr & 1) === 1 ? 0.9 : -0.9;
    }
    data[i] = hold;
  }
  return buffer;
}

function buildBitcrushedGhost(
  ctx: BaseAudioContext,
  source: AudioBuffer,
  startSec: number,
  endSec: number,
  tempoScale: number,
  bitDepth: number,
): AudioBuffer {
  const srcRate = source.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * srcRate));
  const endSample = Math.min(source.length, Math.floor(endSec * srcRate));
  const span = Math.max(1, endSample - startSample);
  const outLen = Math.max(1, Math.floor((span / tempoScale / srcRate) * ctx.sampleRate));
  const out = ctx.createBuffer(1, outLen, ctx.sampleRate);
  const dst = out.getChannelData(0);
  const ch0 = source.getChannelData(0);
  const ch1 = source.numberOfChannels > 1 ? source.getChannelData(1) : ch0;

  const levels = Math.pow(2, Math.max(3, Math.min(12, bitDepth))) - 1;
  const holdStep = Math.max(2, Math.round(ctx.sampleRate / 11025));
  let held = 0;

  for (let i = 0; i < outLen; i++) {
    if (i % holdStep === 0) {
      const srcIdx = Math.min(endSample - 1, startSample + Math.floor((i / outLen) * span));
      const mono = 0.5 * ((ch0[srcIdx] ?? 0) + (ch1[srcIdx] ?? 0));
      held = Math.round(mono * levels) / levels;
    }
    dst[i] = held;
  }

  return out;
}

export async function renderChiptuneBuffer(
  track: Readonly<ChiptuneTrack>,
  params: Readonly<ChiptuneParams>,
  originalBuffer: AudioBuffer | null,
): Promise<AudioBuffer> {
  const startSec = Math.max(0, Math.min(params.loopStartSec, track.durationSec - 0.5));
  const endSec = Math.max(startSec + 0.5, Math.min(params.loopEndSec, track.durationSec));
  const tempoScale = Math.max(0.75, Math.min(1.35, params.tempoScale));
  const outDuration = Math.max(0.5, (endSec - startSec) / tempoScale);
  const frameCount = Math.ceil(outDuration * RENDER_SAMPLE_RATE);

  const ctx = new OfflineAudioContext(2, frameCount, RENDER_SAMPLE_RATE);

  const master = ctx.createGain();
  master.gain.value = 0.85;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 55;

  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.value = 1900;
  presence.Q.value = 0.85;
  presence.gain.value = params.presenceBoostDb;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 8;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.1;

  master.connect(hp);
  hp.connect(presence);
  presence.connect(comp);
  comp.connect(ctx.destination);

  const leadGain = ctx.createGain();
  leadGain.gain.value = params.mutes.lead ? 0 : params.volumes.lead * 0.28;
  const leadPan = ctx.createStereoPanner();
  leadPan.pan.value = -0.14;
  leadGain.connect(leadPan);
  leadPan.connect(master);

  const arpGain = ctx.createGain();
  arpGain.gain.value = params.mutes.arp ? 0 : params.volumes.arp * 0.18;
  const arpPan = ctx.createStereoPanner();
  arpPan.pan.value = 0.22;
  arpGain.connect(arpPan);
  arpPan.connect(master);

  const bassGain = ctx.createGain();
  bassGain.gain.value = params.mutes.bass ? 0 : params.volumes.bass * 0.34;
  const bassLp = ctx.createBiquadFilter();
  bassLp.type = "lowpass";
  bassLp.frequency.value = params.bassWave === "triangle4bit" ? 520 : 900;
  bassGain.connect(bassLp);
  bassLp.connect(master);

  const drumGain = ctx.createGain();
  drumGain.gain.value = params.mutes.drums ? 0 : params.volumes.drums * 0.38;
  drumGain.connect(master);

  const leadWave = createPulseWave(ctx, params.dutyCycle);
  const arpWave = createPulseWave(ctx, 0.125);
  const triWave = createSteppedTriangleWave(ctx);
  const noiseBuf = createLfsrNoiseBuffer(ctx, 0.22);

  const stepDur = track.stepDurationSec / tempoScale;
  const filteredSteps = track.steps.filter((s) => s.timeSec >= startSec && s.timeSec < endSec);

  for (let i = 0; i < filteredSteps.length; i++) {
    const step = filteredSteps[i];
    if (!step) continue;
    const t = (step.timeSec - startSec) / tempoScale;

    if (!params.mutes.lead && step.leadMidi !== null && step.leadVel > 0.05) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.setPeriodicWave(leadWave);
      osc.frequency.setValueAtTime(midiToFreq(step.leadMidi), t);

      const dur = stepDur * 0.94;
      const peak = Math.max(0.25, step.leadVel);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.006);
      env.gain.exponentialRampToValueAtTime(peak * 0.68, t + dur * 0.72);
      env.gain.linearRampToValueAtTime(0.0001, t + dur);

      osc.connect(env);
      env.connect(leadGain);
      osc.start(t);
      osc.stop(t + dur + 0.005);
    }

    if (!params.mutes.arp && step.arpNotes.length > 0 && step.arpVel > 0.05) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.setPeriodicWave(arpWave);

      const arpInterval = 1 / Math.max(10, Math.min(48, params.arpRateHz));
      const subSteps = Math.max(1, Math.floor(stepDur / arpInterval));
      for (let sub = 0; sub < subSteps; sub++) {
        const midi = step.arpNotes[sub % step.arpNotes.length] ?? 62;
        osc.frequency.setValueAtTime(midiToFreq(midi), t + sub * arpInterval);
      }

      const dur = stepDur * 0.9;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(step.arpVel, t + 0.005);
      env.gain.linearRampToValueAtTime(0.0001, t + dur);

      osc.connect(env);
      env.connect(arpGain);
      osc.start(t);
      osc.stop(t + dur + 0.005);
    }

    if (!params.mutes.bass && step.bassMidi !== null && step.bassVel > 0.05) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      if (params.bassWave === "triangle4bit") {
        osc.setPeriodicWave(triWave);
      } else {
        osc.type = params.bassWave === "saw" ? "sawtooth" : "square";
      }
      osc.frequency.setValueAtTime(midiToFreq(step.bassMidi), t);

      const dur = stepDur * 0.92;
      const peak = Math.max(0.35, step.bassVel);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.005);
      env.gain.exponentialRampToValueAtTime(peak * 0.5, t + dur);

      osc.connect(env);
      env.connect(bassGain);
      osc.start(t);
      osc.stop(t + dur + 0.005);
    }

    if (!params.mutes.drums) {
      if (step.kick > 0.1) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(165, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.085);
        env.gain.setValueAtTime(step.kick * 1.15, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(env);
        env.connect(drumGain);
        osc.start(t);
        osc.stop(t + 0.12);
      }

      if (step.snare > 0.1) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1850;
        bp.Q.value = 0.8;
        const env = ctx.createGain();
        env.gain.setValueAtTime(step.snare * 0.72, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        src.connect(bp);
        bp.connect(env);
        env.connect(drumGain);
        src.start(t);
        src.stop(t + 0.12);
      }

      if (step.hat > 0.1) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hatHp = ctx.createBiquadFilter();
        hatHp.type = "highpass";
        hatHp.frequency.value = 6500;
        const env = ctx.createGain();
        env.gain.setValueAtTime(step.hat * 0.36, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        src.connect(hatHp);
        hatHp.connect(env);
        env.connect(drumGain);
        src.start(t);
        src.stop(t + 0.04);
      }
    }
  }

  if (originalBuffer && params.originalBlend > 0.01) {
    const ghost = buildBitcrushedGhost(
      ctx,
      originalBuffer,
      startSec,
      endSec,
      tempoScale,
      params.bitDepth,
    );
    const src = ctx.createBufferSource();
    src.buffer = ghost;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1350;
    bp.Q.value = 0.65;
    const g = ctx.createGain();
    g.gain.value = params.originalBlend * 0.6;
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(0);
  }

  const rendered = await ctx.startRendering();
  const fadeSamples = Math.min(
    Math.floor(RENDER_SAMPLE_RATE * 0.012),
    Math.floor(rendered.length / 4),
  );
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch);
    for (let i = 0; i < fadeSamples; i++) {
      const k = i / fadeSamples;
      data[i] = (data[i] ?? 0) * k;
      const tail = rendered.length - 1 - i;
      data[tail] = (data[tail] ?? 0) * k;
    }
  }

  return rendered;
}
