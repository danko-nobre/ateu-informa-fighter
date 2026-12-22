import { midiToFreq } from "./fft";
import type { ChiptuneParams, ChiptuneTrack } from "./types";

const RENDER_SAMPLE_RATE = 44100;
const PROGRESS_STEP_STRIDE = 48;

const NES_TRIANGLE_TABLE = new Float32Array([
  15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  13, 14, 15,
]).map((v) => v / 7.5 - 1);

export interface RenderedPcm {
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly sampleRate: number;
}

interface BiquadState {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
  z1: number;
  z2: number;
}

function normalizeBiquad(
  b0: number,
  b1: number,
  b2: number,
  a0: number,
  a1: number,
  a2: number,
): BiquadState {
  return {
    b0: b0 / a0,
    b1: b1 / a0,
    b2: b2 / a0,
    a1: a1 / a0,
    a2: a2 / a0,
    z1: 0,
    z2: 0,
  };
}

function createBiquad(
  type: "lowpass" | "highpass" | "bandpass" | "peaking",
  freq: number,
  q: number,
  sampleRate: number,
  gainDb = 0,
): BiquadState {
  const w0 = (2 * Math.PI * Math.max(10, Math.min(sampleRate * 0.45, freq))) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * Math.max(0.1, q));

  if (type === "lowpass") {
    return normalizeBiquad(
      (1 - cosW0) * 0.5,
      1 - cosW0,
      (1 - cosW0) * 0.5,
      1 + alpha,
      -2 * cosW0,
      1 - alpha,
    );
  }
  if (type === "highpass") {
    return normalizeBiquad(
      (1 + cosW0) * 0.5,
      -(1 + cosW0),
      (1 + cosW0) * 0.5,
      1 + alpha,
      -2 * cosW0,
      1 - alpha,
    );
  }
  if (type === "bandpass") {
    return normalizeBiquad(alpha, 0, -alpha, 1 + alpha, -2 * cosW0, 1 - alpha);
  }
  const amp = Math.pow(10, gainDb / 40);
  return normalizeBiquad(
    1 + alpha * amp,
    -2 * cosW0,
    1 - alpha * amp,
    1 + alpha / amp,
    -2 * cosW0,
    1 - alpha / amp,
  );
}

function stepBiquad(f: BiquadState, x: number): number {
  const y = f.b0 * x + f.z1;
  f.z1 = f.b1 * x - f.a1 * y + f.z2;
  f.z2 = f.b2 * x - f.a2 * y;
  return y;
}

function polyBlep(phase: number, dt: number): number {
  if (phase < dt) {
    const t = phase / dt;
    return t + t - t * t - 1;
  }
  if (phase > 1 - dt) {
    const t = (phase - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

function samplePulse(phase: number, dt: number, duty: number): number {
  const raw = phase < duty ? 1 : -1;
  const shifted = phase >= duty ? phase - duty : phase + 1 - duty;
  return raw + polyBlep(phase, dt) - polyBlep(shifted, dt);
}

function sampleSaw(phase: number, dt: number): number {
  return 2 * phase - 1 - polyBlep(phase, dt);
}

function sampleNesTriangle(phase: number): number {
  const idx = Math.floor(phase * 32) & 31;
  return NES_TRIANGLE_TABLE[idx] ?? 0;
}

function softLimit(x: number): number {
  const drive = x * 1.15;
  return Math.tanh(drive) * 0.94;
}

export function renderChiptunePcm(
  track: Readonly<ChiptuneTrack>,
  params: Readonly<ChiptuneParams>,
  originalMono: Float32Array | null,
  originalSampleRate: number,
  onProgress?: (ratio: number) => void,
): RenderedPcm {
  const sr = RENDER_SAMPLE_RATE;
  const invSr = 1 / sr;
  const startSec = Math.max(0, Math.min(params.loopStartSec, track.durationSec - 0.5));
  const endSec = Math.max(startSec + 0.5, Math.min(params.loopEndSec, track.durationSec));
  const tempoScale = Math.max(0.75, Math.min(1.35, params.tempoScale));
  const outDuration = Math.max(0.5, (endSec - startSec) / tempoScale);
  const frameCount = Math.ceil(outDuration * sr);

  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);

  const leadVol = params.mutes.lead ? 0 : params.volumes.lead * 0.27;
  const arpVol = params.mutes.arp ? 0 : params.volumes.arp * 0.17;
  const bassVol = params.mutes.bass ? 0 : params.volumes.bass * 0.34;
  const drumVol = params.mutes.drums ? 0 : params.volumes.drums * 0.42;

  const leadL = leadVol * 0.82;
  const leadR = leadVol * 0.62;
  const arpL = arpVol * 0.56;
  const arpR = arpVol * 0.88;

  const bassLp = createBiquad("lowpass", params.bassWave === "triangle4bit" ? 520 : 900, 0.707, sr);
  const snareBp = createBiquad("bandpass", 1850, 0.85, sr);
  const hatHp = createBiquad("highpass", 6500, 0.707, sr);

  const stepDurSec = track.stepDurationSec / tempoScale;
  const arpStepSamples = Math.max(
    64,
    Math.floor(sr / Math.max(10, Math.min(48, params.arpRateHz))),
  );
  const filteredSteps = track.steps.filter((s) => s.timeSec >= startSec && s.timeSec < endSec);

  let leadPhase = 0;
  let arpPhase = 0;
  let bassPhase = 0;
  let kickPhase = 0;
  let kickLeft = 0;
  let kickLen = 1;
  let kickAmp = 0;
  let snareLeft = 0;
  let snareLen = 1;
  let snareAmp = 0;
  let hatLeft = 0;
  let hatLen = 1;
  let hatAmp = 0;
  let lfsr = 0x7fff;
  let noiseHold = 0;
  let noiseTick = 0;

  const kickSamplesTotal = Math.floor(0.11 * sr);
  const snareSamplesTotal = Math.floor(0.11 * sr);
  const hatSamplesTotal = Math.floor(0.036 * sr);
  const attackSamples = Math.max(1, Math.floor(0.005 * sr));

  onProgress?.(0);

  for (let i = 0; i < filteredSteps.length; i++) {
    const step = filteredSteps[i];
    if (!step) continue;

    const sStart = Math.max(0, Math.floor(((step.timeSec - startSec) / tempoScale) * sr));
    const sEnd = Math.min(frameCount, Math.floor(sStart + stepDurSec * sr));
    const sLen = Math.max(1, sEnd - sStart);

    const hasLead = leadVol > 0 && step.leadMidi !== null && step.leadVel > 0.05;
    const leadDt = hasLead && step.leadMidi !== null ? midiToFreq(step.leadMidi) * invSr : 0;
    const leadPeak = hasLead ? Math.max(0.25, step.leadVel) : 0;
    const leadActiveLen = Math.floor(sLen * 0.94);

    const hasArp = arpVol > 0 && step.arpNotes.length > 0 && step.arpVel > 0.05;
    const arpCount = step.arpNotes.length;
    const arpActiveLen = Math.floor(sLen * 0.9);
    const arpDts = hasArp ? step.arpNotes.map((m) => midiToFreq(m) * invSr) : [];

    const hasBass = bassVol > 0 && step.bassMidi !== null && step.bassVel > 0.05;
    const bassDt = hasBass && step.bassMidi !== null ? midiToFreq(step.bassMidi) * invSr : 0;
    const bassPeak = hasBass ? Math.max(0.35, step.bassVel) : 0;
    const bassActiveLen = Math.floor(sLen * 0.92);

    if (drumVol > 0) {
      if (step.kick > 0.1) {
        kickLeft = kickSamplesTotal;
        kickLen = kickSamplesTotal;
        kickAmp = step.kick * 1.15;
        kickPhase = 0;
      }
      if (step.snare > 0.1) {
        snareLeft = snareSamplesTotal;
        snareLen = snareSamplesTotal;
        snareAmp = step.snare * 0.72;
      }
      if (step.hat > 0.1) {
        hatLeft = hatSamplesTotal;
        hatLen = hatSamplesTotal;
        hatAmp = step.hat * 0.36;
      }
    }

    for (let j = 0; j < sLen; j++) {
      const idx = sStart + j;
      let mixL = left[idx] ?? 0;
      let mixR = right[idx] ?? 0;

      if (hasLead && j < leadActiveLen) {
        leadPhase += leadDt;
        if (leadPhase >= 1) leadPhase -= 1;
        let env = leadPeak;
        if (j < attackSamples) {
          env *= j / attackSamples;
        } else {
          const prog = (j - attackSamples) / Math.max(1, leadActiveLen - attackSamples);
          env *= prog < 0.72 ? 1 - prog * 0.44 : Math.max(0, 0.68 * (1 - (prog - 0.72) / 0.28));
        }
        const sample = samplePulse(leadPhase, leadDt, params.dutyCycle) * env;
        mixL += sample * leadL;
        mixR += sample * leadR;
      }

      if (hasArp && j < arpActiveLen) {
        const arpIdx = Math.floor(j / arpStepSamples) % arpCount;
        const dt = arpDts[arpIdx] ?? 0;
        arpPhase += dt;
        if (arpPhase >= 1) arpPhase -= 1;
        const env =
          j < attackSamples
            ? step.arpVel * (j / attackSamples)
            : step.arpVel * (1 - (j - attackSamples) / Math.max(1, arpActiveLen - attackSamples));
        const sample = samplePulse(arpPhase, dt, 0.125) * env;
        mixL += sample * arpL;
        mixR += sample * arpR;
      }

      let bassRaw = 0;
      if (hasBass && j < bassActiveLen) {
        bassPhase += bassDt;
        if (bassPhase >= 1) bassPhase -= 1;
        const env =
          j < attackSamples
            ? bassPeak * (j / attackSamples)
            : bassPeak *
              (1 - 0.5 * ((j - attackSamples) / Math.max(1, bassActiveLen - attackSamples)));
        if (params.bassWave === "triangle4bit") {
          bassRaw = sampleNesTriangle(bassPhase) * env;
        } else if (params.bassWave === "saw") {
          bassRaw = sampleSaw(bassPhase, bassDt) * env;
        } else {
          bassRaw = samplePulse(bassPhase, bassDt, 0.5) * env;
        }
      }
      if (bassVol > 0) {
        const bassOut = stepBiquad(bassLp, bassRaw) * bassVol;
        mixL += bassOut;
        mixR += bassOut;
      }

      if (drumVol > 0) {
        let drumSample = 0;
        if (kickLeft > 0) {
          const kProg = 1 - kickLeft / kickLen;
          const kFreq = 42 + 123 * Math.exp(-kProg * 5.2);
          kickPhase += kFreq * invSr;
          if (kickPhase >= 1) kickPhase -= 1;
          const tri = 1 - 4 * Math.abs(kickPhase - 0.5);
          drumSample += tri * kickAmp * Math.exp(-kProg * 6.5);
          kickLeft--;
        }

        if (snareLeft > 0 || hatLeft > 0) {
          if ((noiseTick & 3) === 0) {
            const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
            lfsr = (lfsr >> 1) | (bit << 14);
            noiseHold = (lfsr & 1) === 1 ? 0.9 : -0.9;
          }
          noiseTick++;

          if (snareLeft > 0) {
            const sProg = 1 - snareLeft / snareLen;
            drumSample += stepBiquad(snareBp, noiseHold) * snareAmp * Math.exp(-sProg * 6.2);
            snareLeft--;
          }
          if (hatLeft > 0) {
            const hProg = 1 - hatLeft / hatLen;
            drumSample += stepBiquad(hatHp, noiseHold) * hatAmp * Math.exp(-hProg * 7.5);
            hatLeft--;
          }
        }

        const dOut = drumSample * drumVol;
        mixL += dOut;
        mixR += dOut;
      }

      left[idx] = mixL;
      right[idx] = mixR;
    }

    if ((i + 1) % PROGRESS_STEP_STRIDE === 0 || i === filteredSteps.length - 1) {
      onProgress?.(((i + 1) / Math.max(1, filteredSteps.length)) * 0.78);
    }
  }

  if (originalMono && originalSampleRate > 0 && params.originalBlend > 0.01) {
    const srcStart = Math.max(0, Math.floor(startSec * originalSampleRate));
    const srcEnd = Math.min(originalMono.length, Math.floor(endSec * originalSampleRate));
    const span = Math.max(1, srcEnd - srcStart);
    const levels = Math.pow(2, Math.max(3, Math.min(12, params.bitDepth))) - 1;
    const holdStep = Math.max(2, Math.round(sr / 11025));
    const ghostBp = createBiquad("bandpass", 1350, 0.65, sr);
    const ghostGain = params.originalBlend * 0.55;
    let held = 0;

    for (let i = 0; i < frameCount; i++) {
      if (i % holdStep === 0) {
        const srcIdx = Math.min(srcEnd - 1, srcStart + Math.floor((i / frameCount) * span));
        const raw = originalMono[srcIdx] ?? 0;
        held = Math.round(raw * levels) / levels;
      }
      const filtered = stepBiquad(ghostBp, held) * ghostGain;
      left[i] = (left[i] ?? 0) + filtered;
      right[i] = (right[i] ?? 0) + filtered;
    }
  }
  onProgress?.(0.88);

  const hpL = createBiquad("highpass", 55, 0.707, sr);
  const hpR = createBiquad("highpass", 55, 0.707, sr);
  const eqL = createBiquad("peaking", 1900, 0.85, sr, params.presenceBoostDb);
  const eqR = createBiquad("peaking", 1900, 0.85, sr, params.presenceBoostDb);

  const fadeSamples = Math.min(Math.floor(sr * 0.012), Math.floor(frameCount / 4));
  for (let i = 0; i < frameCount; i++) {
    let l = softLimit(stepBiquad(eqL, stepBiquad(hpL, (left[i] ?? 0) * 0.92)));
    let r = softLimit(stepBiquad(eqR, stepBiquad(hpR, (right[i] ?? 0) * 0.92)));
    if (i < fadeSamples) {
      const k = i / fadeSamples;
      l *= k;
      r *= k;
    } else if (i >= frameCount - fadeSamples) {
      const k = (frameCount - 1 - i) / fadeSamples;
      l *= k;
      r *= k;
    }
    left[i] = l;
    right[i] = r;
  }

  onProgress?.(1);
  return { left, right, sampleRate: sr };
}
