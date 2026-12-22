import { midiToFreq } from "./fft";
import type { ChiptuneParams, ChiptuneStep, ChiptuneTrack } from "./types";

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

interface LeadPhrase {
  readonly midi: number;
  readonly startIdx: number;
  readonly lenSteps: number;
  readonly vel: number;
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

function buildLeadPhrases(steps: readonly ChiptuneStep[]): LeadPhrase[] {
  const phrases: LeadPhrase[] = [];
  for (let i = 0; i < steps.length;) {
    const s = steps[i];
    if (!s || s.leadMidi === null || s.leadVel <= 0.05) {
      i++;
      continue;
    }
    let end = i + 1;
    while (
      end < steps.length &&
      steps[end]?.leadMidi === s.leadMidi &&
      steps[end]?.leadTie === true &&
      end - i < 12
    ) {
      end++;
    }
    phrases.push({
      midi: s.leadMidi,
      startIdx: i,
      lenSteps: end - i,
      vel: s.leadVel,
    });
    i = end;
  }
  return phrases;
}

export function renderChiptunePcm(
  track: Readonly<ChiptuneTrack>,
  params: Readonly<ChiptuneParams>,
  originalMid: Float32Array | null,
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

  const stepDurSec = track.stepDurationSec / tempoScale;
  const filteredSteps = track.steps.filter((s) => s.timeSec >= startSec && s.timeSec < endSec);
  const isFm16 = params.synthStyle === "fm16";

  const leadVol = params.mutes.lead ? 0 : params.volumes.lead * 0.36;
  const arpVol = params.mutes.arp ? 0 : params.volumes.arp * (isFm16 ? 0.24 : 0.16);
  const bassVol = params.mutes.bass ? 0 : params.volumes.bass * 0.38;
  const drumVol = params.mutes.drums ? 0 : params.volumes.drums * 0.44;

  onProgress?.(0);

  if (leadVol > 0) {
    const phrases = buildLeadPhrases(filteredSteps);
    const leadL = new Float32Array(frameCount);
    const leadR = new Float32Array(frameCount);
    const leadLpL = createBiquad("lowpass", isFm16 ? 5600 : 6800, 0.707, sr);
    const leadLpR = createBiquad("lowpass", isFm16 ? 5600 : 6800, 0.707, sr);
    const attSamples = Math.floor((isFm16 ? 0.009 : 0.005) * sr);
    const relSamples = Math.floor((isFm16 ? 0.032 : 0.018) * sr);
    const glideSamples = Math.floor(0.018 * sr);

    let prevFreq = 0;
    let prevEndIdx = -1;

    for (const ev of phrases) {
      const firstStep = filteredSteps[ev.startIdx];
      if (!firstStep) continue;
      const targetFreq = midiToFreq(ev.midi);
      const startFreq = prevEndIdx === ev.startIdx && prevFreq > 0 ? prevFreq : targetFreq;
      const s0 = Math.max(0, Math.floor(((firstStep.timeSec - startSec) / tempoScale) * sr));
      const dur = Math.floor(ev.lenSteps * stepDurSec * 0.96 * sr);
      const s1 = Math.min(frameCount, s0 + dur);
      let p1 = 0;
      let p2 = 0;
      let pM = 0;

      for (let i = s0; i < s1; i++) {
        const t = i - s0;
        const tSec = t * invSr;
        const glide = t < glideSamples ? t / glideSamples : 1;
        const baseF = startFreq + (targetFreq - startFreq) * glide;
        const vib =
          tSec > 0.13
            ? Math.sin(2 * Math.PI * 5.6 * tSec) * 0.008 * Math.min(1, (tSec - 0.13) * 6)
            : 0;
        const f = baseF * (1 + vib);
        const dt = f * invSr;
        p1 = (p1 + dt) % 1;
        p2 = (p2 + dt * 1.004) % 1;
        pM = (pM + dt * 2) % 1;

        let sample: number;
        if (isFm16) {
          const fmIdx = 2.9 * Math.exp(-tSec * 11) + 0.95;
          const fm = Math.sin(2 * Math.PI * p1 + Math.sin(2 * Math.PI * pM) * fmIdx);
          const pw =
            samplePulse(p1, dt, params.dutyCycle) * 0.42 + samplePulse(p2, dt * 1.004, 0.5) * 0.24;
          sample = fm * 0.56 + pw * 0.44;
        } else {
          sample = samplePulse(p1, dt, params.dutyCycle);
        }

        let env = t < attSamples ? t / attSamples : 0.76 + 0.24 * Math.exp(-tSec * 8);
        if (t > dur - relSamples) {
          env *= Math.max(0, (dur - t) / Math.max(1, relSamples));
        }
        const sig = sample * env * ev.vel * leadVol;
        leadL[i] = (leadL[i] ?? 0) + sig * 0.96;
        leadR[i] = (leadR[i] ?? 0) + sig * 0.9;
      }

      prevFreq = targetFreq;
      prevEndIdx = ev.startIdx + ev.lenSteps;
    }

    for (let i = 0; i < frameCount; i++) {
      left[i] = (left[i] ?? 0) + stepBiquad(leadLpL, leadL[i] ?? 0);
      right[i] = (right[i] ?? 0) + stepBiquad(leadLpR, leadR[i] ?? 0);
    }
  }
  onProgress?.(0.26);

  if (arpVol > 0) {
    const chordL = new Float32Array(frameCount);
    const chordR = new Float32Array(frameCount);
    const chordLpL = createBiquad("lowpass", isFm16 ? 2400 : 3800, 0.707, sr);
    const chordLpR = createBiquad("lowpass", isFm16 ? 2400 : 3800, 0.707, sr);
    const arpStepSamples = Math.max(
      64,
      Math.floor(sr / Math.max(10, Math.min(48, params.arpRateHz))),
    );

    const stride = 2;
    for (let idx = 0; idx < filteredSteps.length; idx += stride) {
      const step = filteredSteps[idx];
      if (!step || step.arpNotes.length === 0) continue;
      const s0 = Math.max(0, Math.floor(((step.timeSec - startSec) / tempoScale) * sr));
      const dur = Math.floor(stride * stepDurSec * 0.9 * sr);
      const s1 = Math.min(frameCount, s0 + dur);
      const rel8 = (((step.index - track.beatPhase) % 8) + 8) % 8;
      const accent = rel8 === 0 || rel8 === 4 ? 1 : 0.62;

      if (isFm16) {
        const noteFrequencies = step.arpNotes.map((m) => midiToFreq(m));
        const pA = noteFrequencies.map(() => 0);
        const pB = noteFrequencies.map(() => 0);
        for (let i = s0; i < s1; i++) {
          const tSec = (i - s0) * invSr;
          const env =
            Math.min(1, tSec / 0.006) *
            (0.48 + 0.52 * Math.exp(-tSec * 8)) *
            accent *
            step.energy *
            arpVol;
          let vL = 0;
          let vR = 0;
          for (let k = 0; k < noteFrequencies.length; k++) {
            const dt = (noteFrequencies[k] ?? 220) * invSr;
            pA[k] = ((pA[k] ?? 0) + dt) % 1;
            pB[k] = ((pB[k] ?? 0) + dt * 1.006) % 1;
            const w1 = sampleSaw(pA[k] ?? 0, dt);
            const w2 = samplePulse(pB[k] ?? 0, dt * 1.006, 0.25);
            vL += w1 * 0.6 + w2 * 0.4;
            vR += w2 * 0.6 + w1 * 0.4;
          }
          const scale = env / Math.max(1, noteFrequencies.length);
          chordL[i] = (chordL[i] ?? 0) + vL * scale;
          chordR[i] = (chordR[i] ?? 0) + vR * scale;
        }
      } else {
        const dts = step.arpNotes.map((m) => midiToFreq(m + 12) * invSr);
        let p = 0;
        for (let i = s0; i < s1; i++) {
          const j = i - s0;
          const dt = dts[Math.floor(j / arpStepSamples) % dts.length] ?? 0;
          p = (p + dt) % 1;
          const tSec = j * invSr;
          const env =
            Math.min(1, tSec / 0.004) *
            Math.max(0, 1 - j / Math.max(1, dur)) *
            accent *
            step.energy *
            arpVol;
          const sig = samplePulse(p, dt, 0.125) * env;
          chordL[i] = (chordL[i] ?? 0) + sig * 0.65;
          chordR[i] = (chordR[i] ?? 0) + sig * 0.95;
        }
      }
    }

    for (let i = 0; i < frameCount; i++) {
      left[i] = (left[i] ?? 0) + stepBiquad(chordLpL, chordL[i] ?? 0);
      right[i] = (right[i] ?? 0) + stepBiquad(chordLpR, chordR[i] ?? 0);
    }
  }
  onProgress?.(0.52);

  if (bassVol > 0) {
    const bassBuf = new Float32Array(frameCount);
    const bassLp = createBiquad(
      "lowpass",
      params.bassWave === "triangle4bit" ? 540 : 1200,
      0.707,
      sr,
    );

    for (let idx = 0; idx < filteredSteps.length; idx += 2) {
      const step = filteredSteps[idx];
      if (!step || step.bassMidi === null || step.bassVel <= 0.05) continue;
      const f0 = midiToFreq(step.bassMidi);
      const dt = f0 * invSr;
      const s0 = Math.max(0, Math.floor(((step.timeSec - startSec) / tempoScale) * sr));
      const dur = Math.floor(2 * stepDurSec * 0.86 * sr);
      const s1 = Math.min(frameCount, s0 + dur);
      let pC = 0;
      let pM = 0;

      for (let i = s0; i < s1; i++) {
        const tSec = (i - s0) * invSr;
        pC = (pC + dt) % 1;
        pM = (pM + dt * 2) % 1;
        let sample: number;
        if (params.bassWave === "fm") {
          const fmIdx = 3.8 * Math.exp(-tSec * 24) + 0.55;
          sample = Math.sin(2 * Math.PI * pC + Math.sin(2 * Math.PI * pM) * fmIdx);
        } else if (params.bassWave === "triangle4bit") {
          sample = sampleNesTriangle(pC);
        } else if (params.bassWave === "saw") {
          sample = sampleSaw(pC, dt);
        } else {
          sample = samplePulse(pC, dt, 0.5);
        }
        const env = Math.min(1, tSec / 0.004) * Math.exp(-tSec * 5.2) * step.energy * bassVol;
        bassBuf[i] = (bassBuf[i] ?? 0) + sample * env;
      }
    }

    for (let i = 0; i < frameCount; i++) {
      const b = stepBiquad(bassLp, bassBuf[i] ?? 0);
      left[i] = (left[i] ?? 0) + b;
      right[i] = (right[i] ?? 0) + b;
    }
  }
  onProgress?.(0.7);

  if (drumVol > 0) {
    const snareBp = createBiquad("bandpass", 1950, 0.75, sr);
    const hatHp = createBiquad("highpass", 7200, 0.707, sr);
    const kickLen = Math.floor(0.12 * sr);
    const snareLen = Math.floor(0.14 * sr);
    const hatLen = Math.floor(0.032 * sr);
    let lfsr = 0x7fff;

    for (let idx = 0; idx < filteredSteps.length; idx++) {
      const step = filteredSteps[idx];
      if (!step) continue;
      const s0 = Math.max(0, Math.floor(((step.timeSec - startSec) / tempoScale) * sr));

      if (step.kick > 0.1) {
        let ph = 0;
        for (let j = 0; j < kickLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          ph += (44 + 145 * Math.exp(-t * 50)) * invSr;
          const sig = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 28) * step.kick * drumVol;
          left[s0 + j] = (left[s0 + j] ?? 0) + sig;
          right[s0 + j] = (right[s0 + j] ?? 0) + sig;
        }
      }

      if (step.snare > 0.1) {
        let ph = 0;
        for (let j = 0; j < snareLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
          lfsr = (lfsr >> 1) | (bit << 14);
          const n = (lfsr & 1) === 1 ? 1 : -1;
          ph += 205 * invSr;
          const body = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 36) * 0.45;
          const noise = stepBiquad(snareBp, n) * Math.exp(-t * 19) * 0.85;
          const sig = (body + noise) * step.snare * drumVol * 0.85;
          left[s0 + j] = (left[s0 + j] ?? 0) + sig;
          right[s0 + j] = (right[s0 + j] ?? 0) + sig;
        }
      }

      if (step.hat > 0.1) {
        for (let j = 0; j < hatLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
          lfsr = (lfsr >> 1) | (bit << 14);
          const n = (lfsr & 1) === 1 ? 1 : -1;
          const sig = stepBiquad(hatHp, n) * Math.exp(-t * 100) * step.hat * drumVol * 0.45;
          left[s0 + j] = (left[s0 + j] ?? 0) + sig;
          right[s0 + j] = (right[s0 + j] ?? 0) + sig;
        }
      }

      if ((idx + 1) % PROGRESS_STEP_STRIDE === 0) {
        onProgress?.(0.7 + ((idx + 1) / Math.max(1, filteredSteps.length)) * 0.14);
      }
    }
  }

  if (originalMid && originalSampleRate > 0 && params.originalBlend > 0.01) {
    const srcStart = Math.max(0, Math.floor(startSec * originalSampleRate));
    const srcEnd = Math.min(originalMid.length, Math.floor(endSec * originalSampleRate));
    const span = Math.max(1, srcEnd - srcStart);
    const levels = Math.pow(2, Math.max(3, Math.min(12, params.bitDepth))) - 1;
    const holdStep = Math.max(2, Math.round(sr / 11025));
    const ghostBp = createBiquad("bandpass", 1350, 0.65, sr);
    const ghostGain = params.originalBlend * 0.55;
    let held = 0;

    for (let i = 0; i < frameCount; i++) {
      if (i % holdStep === 0) {
        const srcIdx = Math.min(srcEnd - 1, srcStart + Math.floor((i / frameCount) * span));
        const raw = originalMid[srcIdx] ?? 0;
        held = Math.round(raw * levels) / levels;
      }
      const filtered = stepBiquad(ghostBp, held) * ghostGain;
      left[i] = (left[i] ?? 0) + filtered;
      right[i] = (right[i] ?? 0) + filtered;
    }
  }
  onProgress?.(0.88);

  if (isFm16) {
    const dL = Math.floor(0.13 * sr);
    const dR = Math.floor(0.175 * sr);
    const startDelay = Math.max(dL, dR);
    for (let i = startDelay; i < frameCount; i++) {
      left[i] = (left[i] ?? 0) + (right[i - dL] ?? 0) * 0.14;
      right[i] = (right[i] ?? 0) + (left[i - dR] ?? 0) * 0.14;
    }
  }

  const hpL = createBiquad("highpass", 48, 0.707, sr);
  const hpR = createBiquad("highpass", 48, 0.707, sr);
  const eqL = createBiquad("peaking", 2100, 0.85, sr, params.presenceBoostDb);
  const eqR = createBiquad("peaking", 2100, 0.85, sr, params.presenceBoostDb);
  const fadeSamples = Math.min(Math.floor(sr * 0.012), Math.floor(frameCount / 4));

  for (let i = 0; i < frameCount; i++) {
    let l = Math.tanh(stepBiquad(eqL, stepBiquad(hpL, left[i] ?? 0)) * 1.18) * 0.94;
    let r = Math.tanh(stepBiquad(eqR, stepBiquad(hpR, right[i] ?? 0)) * 1.18) * 0.94;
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
