import { midiToFreq } from "./fft";
import type { ChiptuneParams, ChiptuneTrack } from "./types";

const RENDER_SAMPLE_RATE = 44100;
const PROGRESS_FRAME_STRIDE = 128;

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

export function renderChiptunePcm(
  track: Readonly<ChiptuneTrack>,
  params: Readonly<ChiptuneParams>,
  originalLeft: Float32Array | null,
  originalRight: Float32Array | null,
  originalSampleRate: number,
  onProgress?: (ratio: number) => void,
): RenderedPcm {
  const sr = RENDER_SAMPLE_RATE;
  const invSr = 1 / sr;
  const poly = track.poly;
  const tempoScale = Math.max(0.75, Math.min(1.35, params.tempoScale));

  const startSec = Math.max(0, Math.min(params.loopStartSec, track.durationSec - 0.5));
  const endSec = Math.max(startSec + 0.5, Math.min(params.loopEndSec, track.durationSec));
  const fStart = Math.max(0, Math.min(poly.frameCount - 1, Math.floor(startSec / poly.hopSec)));
  const fEnd = Math.max(fStart + 1, Math.min(poly.frameCount, Math.ceil(endSec / poly.hopSec)));
  const activeFrames = fEnd - fStart;

  const hopOut = Math.max(64, Math.round((poly.hopSec / tempoScale) * sr));
  const frameCount = activeFrames * hopOut;
  const outL = new Float32Array(frameCount);
  const outR = new Float32Array(frameCount);

  const isFm16 = params.synthStyle === "fm16";
  const leadVol = params.mutes.lead ? 0 : params.volumes.lead;
  const harmVol = params.mutes.arp ? 0 : params.volumes.arp;
  const bassVol = params.mutes.bass ? 0 : params.volumes.bass;
  const drumVol = params.mutes.drums ? 0 : params.volumes.drums;
  const maxUpperVoices = Math.max(2, Math.min(6, params.maxVoices)) - 1;

  const semiDts = new Float64Array(poly.midiCount);
  for (let i = 0; i < poly.midiCount; i++) {
    semiDts[i] = midiToFreq(poly.midiLo + i) * invSr;
  }

  const phases = new Float64Array(poly.midiCount);
  const modPhases = new Float64Array(poly.midiCount);
  const curL = new Float32Array(poly.midiCount);
  const curR = new Float32Array(poly.midiCount);
  const targetL = new Float32Array(poly.midiCount);
  const targetR = new Float32Array(poly.midiCount);
  const upperRanked: number[] = [];

  onProgress?.(0);

  for (let fi = 0; fi < activeFrames; fi++) {
    const f = fStart + fi;
    const row = f * poly.midiCount;
    const base = fi * hopOut;

    targetL.fill(0);
    targetR.fill(0);
    upperRanked.length = 0;

    let topLeadIdx = -1;
    for (let i = poly.midiCount - 1; i >= 0; i--) {
      const aL = (poly.ampsL[row + i] ?? 0) / 255;
      const aR = (poly.ampsR[row + i] ?? 0) / 255;
      const strength = aL + aR;
      if (strength < 0.015) continue;
      const midi = poly.midiLo + i;
      if (midi <= 52) {
        targetL[i] = aL * bassVol;
        targetR[i] = aR * bassVol;
      } else {
        if (topLeadIdx < 0 && strength > 0.25) {
          topLeadIdx = i;
        }
        upperRanked.push(i);
      }
    }

    if (upperRanked.length > maxUpperVoices) {
      upperRanked.sort((a, b) => {
        if (a === topLeadIdx) return -1;
        if (b === topLeadIdx) return 1;
        const sa = (poly.ampsL[row + a] ?? 0) + (poly.ampsR[row + a] ?? 0);
        const sb = (poly.ampsL[row + b] ?? 0) + (poly.ampsR[row + b] ?? 0);
        return sb - sa;
      });
      upperRanked.length = maxUpperVoices;
    }

    for (const i of upperRanked) {
      const aL = (poly.ampsL[row + i] ?? 0) / 255;
      const aR = (poly.ampsR[row + i] ?? 0) / 255;
      const gain = i === topLeadIdx ? leadVol : harmVol;
      targetL[i] = aL * gain;
      targetR[i] = aR * gain;
    }

    for (let idx = 0; idx < poly.midiCount; idx++) {
      const tL = targetL[idx] ?? 0;
      const tR = targetR[idx] ?? 0;
      let gL = curL[idx] ?? 0;
      let gR = curR[idx] ?? 0;
      if (tL < 0.008 && tR < 0.008 && gL < 0.008 && gR < 0.008) {
        curL[idx] = 0;
        curR[idx] = 0;
        continue;
      }

      const midi = poly.midiLo + idx;
      const dt = semiDts[idx] ?? 0.01;
      let ph = phases[idx] ?? 0;
      let mPh = modPhases[idx] ?? 0;
      const dGL = (tL - gL) / hopOut;
      const dGR = (tR - gR) / hopOut;
      const isTopLead = idx === topLeadIdx;

      for (let j = 0; j < hopOut; j++) {
        gL += dGL;
        gR += dGR;
        ph += dt;
        if (ph >= 1) ph -= 1;

        let sig: number;
        if (midi <= 52) {
          if (params.bassWave === "fm") {
            mPh += dt * 2;
            if (mPh >= 1) mPh -= 1;
            const fm = Math.sin(2 * Math.PI * ph + Math.sin(2 * Math.PI * mPh) * 1.9);
            const tri = sampleNesTriangle(ph);
            sig = (fm * 0.6 + tri * 0.4) * 0.55;
          } else if (params.bassWave === "triangle4bit") {
            sig = sampleNesTriangle(ph) * 0.62;
          } else if (params.bassWave === "saw") {
            sig = sampleSaw(ph, dt) * 0.44;
          } else {
            sig = samplePulse(ph, dt, 0.5) * 0.42;
          }
        } else if (isTopLead) {
          if (isFm16) {
            mPh += dt * 2;
            if (mPh >= 1) mPh -= 1;
            const fm = Math.sin(2 * Math.PI * ph + Math.sin(2 * Math.PI * mPh) * 1.8);
            sig = (fm * 0.55 + samplePulse(ph, dt, params.dutyCycle) * 0.45) * 0.36;
          } else {
            sig = samplePulse(ph, dt, params.dutyCycle) * 0.34;
          }
        } else if (isFm16) {
          sig = (sampleSaw(ph, dt) * 0.5 + samplePulse(ph, dt, 0.5) * 0.5) * 0.24;
        } else {
          sig = samplePulse(ph, dt, params.dutyCycle) * 0.22;
        }

        outL[base + j] = (outL[base + j] ?? 0) + sig * gL;
        outR[base + j] = (outR[base + j] ?? 0) + sig * gR;
      }

      phases[idx] = ph;
      modPhases[idx] = mPh;
      curL[idx] = tL;
      curR[idx] = tR;
    }

    if ((fi + 1) % PROGRESS_FRAME_STRIDE === 0 || fi === activeFrames - 1) {
      onProgress?.(((fi + 1) / Math.max(1, activeFrames)) * 0.76);
    }
  }

  if (drumVol > 0) {
    const snareBp = createBiquad("bandpass", 1900, 0.75, sr);
    const hatHp = createBiquad("highpass", 7200, 0.707, sr);
    const kickLen = Math.floor(0.115 * sr);
    const snareLen = Math.floor(0.13 * sr);
    const hatLen = Math.floor(0.03 * sr);
    let lfsr = 0x7fff;

    for (let fi = 0; fi < activeFrames; fi++) {
      const f = fStart + fi;
      const s0 = fi * hopOut;

      const kByte = poly.kick[f] ?? 0;
      if (kByte > 0) {
        const amp = (kByte / 255) * 0.48 * drumVol;
        let ph = 0;
        for (let j = 0; j < kickLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          ph += (44 + 145 * Math.exp(-t * 50)) * invSr;
          const sig = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 28) * amp;
          outL[s0 + j] = (outL[s0 + j] ?? 0) + sig;
          outR[s0 + j] = (outR[s0 + j] ?? 0) + sig;
        }
      }

      const sByte = poly.snare[f] ?? 0;
      if (sByte > 0) {
        const amp = (sByte / 255) * 0.38 * drumVol;
        let ph = 0;
        for (let j = 0; j < snareLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
          lfsr = (lfsr >> 1) | (bit << 14);
          const n = (lfsr & 1) === 1 ? 1 : -1;
          ph += 205 * invSr;
          const sig =
            (Math.sin(2 * Math.PI * ph) * Math.exp(-t * 35) * 0.48 +
              stepBiquad(snareBp, n) * Math.exp(-t * 19) * 0.85) *
            amp;
          outL[s0 + j] = (outL[s0 + j] ?? 0) + sig;
          outR[s0 + j] = (outR[s0 + j] ?? 0) + sig;
        }
      }

      const hByte = poly.hat[f] ?? 0;
      if (hByte > 0) {
        const amp = (hByte / 255) * 0.16 * drumVol;
        for (let j = 0; j < hatLen && s0 + j < frameCount; j++) {
          const t = j * invSr;
          const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
          lfsr = (lfsr >> 1) | (bit << 14);
          const n = (lfsr & 1) === 1 ? 1 : -1;
          const sig = stepBiquad(hatHp, n) * Math.exp(-t * 100) * amp;
          outL[s0 + j] = (outL[s0 + j] ?? 0) + sig;
          outR[s0 + j] = (outR[s0 + j] ?? 0) + sig;
        }
      }
    }
  }
  onProgress?.(0.84);

  if (originalLeft && originalSampleRate > 0 && params.originalBlend > 0.01) {
    const srcR = originalRight ?? originalLeft;
    const srcStart = Math.max(0, Math.floor(startSec * originalSampleRate));
    const srcEnd = Math.min(originalLeft.length, Math.floor(endSec * originalSampleRate));
    const span = Math.max(1, srcEnd - srcStart);
    const levels = Math.pow(2, Math.max(3, Math.min(12, params.bitDepth))) - 1;
    const holdStep = Math.max(2, Math.round(sr / 11025));
    const ghostBpL = createBiquad("bandpass", 1350, 0.65, sr);
    const ghostBpR = createBiquad("bandpass", 1350, 0.65, sr);
    const ghostGain = params.originalBlend * 0.55;
    let heldL = 0;
    let heldR = 0;

    for (let i = 0; i < frameCount; i++) {
      if (i % holdStep === 0) {
        const srcIdx = Math.min(srcEnd - 1, srcStart + Math.floor((i / frameCount) * span));
        heldL = Math.round((originalLeft[srcIdx] ?? 0) * levels) / levels;
        heldR = Math.round((srcR[srcIdx] ?? 0) * levels) / levels;
      }
      outL[i] = (outL[i] ?? 0) + stepBiquad(ghostBpL, heldL) * ghostGain;
      outR[i] = (outR[i] ?? 0) + stepBiquad(ghostBpR, heldR) * ghostGain;
    }
  }

  if (isFm16) {
    const dL = Math.floor(0.12 * sr);
    const dR = Math.floor(0.165 * sr);
    const startDelay = Math.max(dL, dR);
    for (let i = startDelay; i < frameCount; i++) {
      outL[i] = (outL[i] ?? 0) + (outR[i - dL] ?? 0) * 0.12;
      outR[i] = (outR[i] ?? 0) + (outL[i - dR] ?? 0) * 0.12;
    }
  }
  onProgress?.(0.92);

  const hpL = createBiquad("highpass", 48, 0.707, sr);
  const hpR = createBiquad("highpass", 48, 0.707, sr);
  const lpL = createBiquad("lowpass", isFm16 ? 5800 : 6600, 0.707, sr);
  const lpR = createBiquad("lowpass", isFm16 ? 5800 : 6600, 0.707, sr);
  const eqL = createBiquad("peaking", 2000, 0.85, sr, params.presenceBoostDb);
  const eqR = createBiquad("peaking", 2000, 0.85, sr, params.presenceBoostDb);
  const fadeSamples = Math.min(Math.floor(sr * 0.012), Math.floor(frameCount / 4));

  for (let i = 0; i < frameCount; i++) {
    let l =
      Math.tanh(stepBiquad(eqL, stepBiquad(lpL, stepBiquad(hpL, outL[i] ?? 0))) * 1.25) * 0.94;
    let r =
      Math.tanh(stepBiquad(eqR, stepBiquad(lpR, stepBiquad(hpR, outR[i] ?? 0))) * 1.25) * 0.94;
    if (i < fadeSamples) {
      const k = i / fadeSamples;
      l *= k;
      r *= k;
    } else if (i >= frameCount - fadeSamples) {
      const k = (frameCount - 1 - i) / fadeSamples;
      l *= k;
      r *= k;
    }
    outL[i] = l;
    outR[i] = r;
  }

  onProgress?.(1);
  return { left: outL, right: outR, sampleRate: sr };
}
