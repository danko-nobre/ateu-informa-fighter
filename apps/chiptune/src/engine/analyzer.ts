import {
  computeStereoMagnitudeSpectra,
  createFftPlan,
  detectMusicalKey,
  downsampleByTwo,
  getScaleIntervals,
  midiToFreq,
} from "./fft";
import type { ChiptuneStep, ChiptuneTrack, PolyFrameData, ScaleMode } from "./types";

const FFT_SIZE = 4096;
const POLY_HOP_SEC = 0.03;
const MIDI_LO = 36;
const MIDI_HI = 81;
const MIDI_COUNT = MIDI_HI - MIDI_LO + 1;
const BAND_EDGES = [150, 400, 1200, 3500, 7000, 11025] as const;
const HARM_SEMITONES = [12, 19, 24, 28, 31] as const;
const HARM_DECAY = [0.75, 0.55, 0.4, 0.3, 0.22] as const;
const PROGRESS_FRAME_STRIDE = 96;

export interface AnalysisProgress {
  readonly phase: "bpm" | "channels" | "quantize";
  readonly ratio: number;
}

interface SemiBin {
  readonly lo: number;
  readonly hi: number;
  readonly midi: number;
}

function estimateBpm(left: Float32Array, right: Float32Array, sampleRate: number): number {
  const hop = Math.max(1, Math.floor(sampleRate * 0.02));
  const frameCount = Math.floor(left.length / hop);
  if (frameCount < 60) return 128;

  const env = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    const base = i * hop;
    for (let j = 0; j < hop; j++) {
      const v = ((left[base + j] ?? 0) + (right[base + j] ?? 0)) * 0.5;
      sum += v * v;
    }
    env[i] = Math.sqrt(sum / hop);
  }

  const flux = new Float32Array(frameCount - 1);
  for (let i = 1; i < frameCount; i++) {
    flux[i - 1] = Math.max(0, (env[i] ?? 0) - (env[i - 1] ?? 0));
  }

  let bestBpm = 128;
  let bestScore = -1;
  const framesPerMin = (sampleRate / hop) * 60;

  for (let bpm = 92; bpm <= 176; bpm++) {
    const lag = Math.round(framesPerMin / bpm);
    if (lag >= flux.length) continue;
    let corr = 0;
    const count = flux.length - lag;
    for (let i = 0; i < count; i++) {
      corr += (flux[i] ?? 0) * (flux[i + lag] ?? 0);
    }
    corr /= count;
    if (corr > bestScore) {
      bestScore = corr;
      bestBpm = bpm;
    }
  }

  return bestBpm;
}

function bandEnergy(mag: Float64Array, sampleRate: number, loHz: number, hiHz: number): number {
  const n = mag.length * 2;
  const lo = Math.max(1, Math.floor((loHz * n) / sampleRate));
  const hi = Math.min(mag.length - 1, Math.ceil((hiHz * n) / sampleRate));
  let sum = 0;
  for (let k = lo; k <= hi; k++) {
    const m = mag[k] ?? 0;
    sum += m * m;
  }
  return Math.sqrt(sum / Math.max(1, hi - lo + 1));
}

function buildStepsFromPoly(
  poly: PolyFrameData,
  durationSec: number,
  stepDurationSec: number,
): ChiptuneStep[] {
  const stepCount = Math.max(1, Math.floor(durationSec / stepDurationSec));
  const steps: ChiptuneStep[] = [];

  for (let s = 0; s < stepCount; s++) {
    const timeSec = s * stepDurationSec;
    const fIdx = Math.max(
      0,
      Math.min(poly.frameCount - 1, Math.floor((timeSec + stepDurationSec * 0.5) / poly.hopSec)),
    );
    const fStart = Math.max(0, Math.floor(timeSec / poly.hopSec));
    const fEnd = Math.min(
      poly.frameCount - 1,
      Math.floor((timeSec + stepDurationSec) / poly.hopSec),
    );
    const row = fIdx * poly.midiCount;

    let leadMidi: number | null = null;
    let leadVel = 0;
    let bassMidi: number | null = null;
    let bassVel = 0;
    const arpNotes: number[] = [];
    let arpMax = 0;

    for (let i = poly.midiCount - 1; i >= 0; i--) {
      const a = Math.max(poly.ampsL[row + i] ?? 0, poly.ampsR[row + i] ?? 0) / 255;
      if (a < 0.08) continue;
      const midi = poly.midiLo + i;
      if (midi <= 52) {
        if (a > bassVel) {
          bassMidi = midi;
          bassVel = a;
        }
      } else if (leadMidi === null && a >= 0.2) {
        leadMidi = midi;
        leadVel = a;
      } else if (arpNotes.length < 4) {
        arpNotes.push(midi);
        if (a > arpMax) arpMax = a;
      }
    }

    let kick = 0;
    let snare = 0;
    let hat = 0;
    for (let f = fStart; f <= fEnd; f++) {
      kick = Math.max(kick, (poly.kick[f] ?? 0) / 255);
      snare = Math.max(snare, (poly.snare[f] ?? 0) / 255);
      hat = Math.max(hat, (poly.hat[f] ?? 0) / 255);
    }

    steps.push({
      index: s,
      timeSec,
      leadMidi,
      leadVel,
      arpNotes,
      arpVel: arpMax,
      bassMidi,
      bassVel,
      kick,
      snare,
      hat,
    });
  }

  return steps;
}

export function analyzeAudioToChiptune(
  leftInput: Float32Array,
  sampleRate: number,
  title: string,
  scaleOverride: ScaleMode = "auto",
  onProgress?: (progress: AnalysisProgress) => void,
  rightInput: Float32Array | null = null,
): ChiptuneTrack {
  let workL = leftInput;
  let workR = rightInput ?? leftInput;
  let workRate = sampleRate;
  while (workRate > 32000 && workL.length >= 4096) {
    workL = downsampleByTwo(workL);
    workR = rightInput ? downsampleByTwo(workR) : workL;
    workRate /= 2;
  }

  onProgress?.({ phase: "bpm", ratio: 0 });
  const durationSec = workL.length / workRate;
  const bpm = estimateBpm(workL, workR, workRate);
  const stepDurationSec = 60 / bpm / 4;

  const plan = createFftPlan(FFT_SIZE);
  const halfFft = FFT_SIZE >> 1;
  const hopSamples = Math.max(1, Math.floor(POLY_HOP_SEC * workRate));
  const frameCount = Math.max(1, Math.floor(workL.length / hopSamples));

  const semiBins: SemiBin[] = [];
  for (let i = 0; i < MIDI_COUNT; i++) {
    const midi = MIDI_LO + i;
    const fLo = midiToFreq(midi - 0.42);
    const fHi = midiToFreq(midi + 0.42);
    semiBins.push({
      lo: Math.max(1, Math.floor((fLo * FFT_SIZE) / workRate)),
      hi: Math.min(halfFft - 2, Math.ceil((fHi * FFT_SIZE) / workRate)),
      midi,
    });
  }

  const magL = new Float64Array(halfFft);
  const magR = new Float64Array(halfFft);
  const magM = new Float64Array(halfFft);
  const sharpL = new Float64Array(halfFft);
  const sharpR = new Float64Array(halfFft);

  const rawPeaksL = new Float32Array(frameCount * MIDI_COUNT);
  const rawPeaksR = new Float32Array(frameCount * MIDI_COUNT);
  const globalChroma = new Float64Array(12);
  const bands = [0, 0, 0, 0, 0, 0];

  const kickFlux = new Float32Array(frameCount);
  const snareFlux = new Float32Array(frameCount);
  const hatFlux = new Float32Array(frameCount);
  let prevLow = 0;
  let prevMid = 0;
  let prevHigh = 0;

  onProgress?.({ phase: "channels", ratio: 0 });

  for (let f = 0; f < frameCount; f++) {
    const center = f * hopSamples + (hopSamples >> 1);
    computeStereoMagnitudeSpectra(plan, workL, workR, center - halfFft, magL, magR);

    for (let k = 0; k < halfFft; k++) {
      const m = ((magL[k] ?? 0) + (magR[k] ?? 0)) * 0.5;
      magM[k] = m;
      if (k > 0) {
        const freq = (k * workRate) / FFT_SIZE;
        const m2 = m * m;
        for (let b = 0; b < BAND_EDGES.length; b++) {
          if (freq < (BAND_EDGES[b] ?? 11025)) {
            bands[b] = (bands[b] ?? 0) + m2;
            break;
          }
        }
      }
    }

    sharpL.fill(0);
    sharpR.fill(0);
    let winSumL = 0;
    let winSumR = 0;
    for (let k = 0; k < 15 && k < halfFft; k++) {
      winSumL += magL[k] ?? 0;
      winSumR += magR[k] ?? 0;
    }
    for (let k = 7; k < halfFft - 7; k++) {
      sharpL[k] = Math.max(0, (magL[k] ?? 0) - (winSumL / 15) * 0.85);
      sharpR[k] = Math.max(0, (magR[k] ?? 0) - (winSumR / 15) * 0.85);
      winSumL += (magL[k + 8] ?? 0) - (magL[k - 7] ?? 0);
      winSumR += (magR[k + 8] ?? 0) - (magR[k - 7] ?? 0);
    }

    const rowOffset = f * MIDI_COUNT;
    for (let i = 0; i < MIDI_COUNT; i++) {
      const b = semiBins[i];
      if (!b) continue;
      let pkL = 0;
      let pkR = 0;
      for (let k = b.lo; k <= b.hi; k++) {
        const vl = sharpL[k] ?? 0;
        const vr = sharpR[k] ?? 0;
        if (vl > pkL) pkL = vl;
        if (vr > pkR) pkR = vr;
      }
      rawPeaksL[rowOffset + i] = pkL;
      rawPeaksR[rowOffset + i] = pkR;
      if (b.midi >= 43 && b.midi <= 76) {
        const avg = (pkL + pkR) * 0.5;
        const pc = b.midi % 12;
        globalChroma[pc] = (globalChroma[pc] ?? 0) + avg * avg;
      }
    }

    const low = bandEnergy(magM, workRate, 42, 130);
    const mid = bandEnergy(magM, workRate, 1500, 4500);
    const high = bandEnergy(magM, workRate, 6000, 10500);
    kickFlux[f] = Math.max(0, low - prevLow * 1.15);
    snareFlux[f] = Math.max(0, mid - prevMid * 1.22);
    hatFlux[f] = Math.max(0, high - prevHigh * 1.18);
    prevLow = low;
    prevMid = mid;
    prevHigh = high;

    if ((f + 1) % PROGRESS_FRAME_STRIDE === 0 || f === frameCount - 1) {
      onProgress?.({ phase: "channels", ratio: ((f + 1) / frameCount) * 0.82 });
    }
  }

  onProgress?.({ phase: "quantize", ratio: 0.85 });

  const detectedKey = detectMusicalKey(globalChroma);
  const activeMode = scaleOverride === "auto" ? detectedKey.mode : scaleOverride;
  const scaleIntervals = getScaleIntervals(activeMode);

  const keyWeight = new Float32Array(MIDI_COUNT);
  for (let i = 0; i < MIDI_COUNT; i++) {
    const midi = MIDI_LO + i;
    const rel = (((midi - detectedKey.root) % 12) + 12) % 12;
    keyWeight[i] = activeMode === "chromatic" ? 1 : scaleIntervals.includes(rel) ? 1.25 : 0.78;
  }

  const pickedL = new Float32Array(frameCount * MIDI_COUNT);
  const pickedR = new Float32Array(frameCount * MIDI_COUNT);
  const rem = new Float64Array(MIDI_COUNT);
  const eL = new Float64Array(MIDI_COUNT);
  const eR = new Float64Array(MIDI_COUNT);

  const pickRange = (
    rowOffset: number,
    loMidi: number,
    hiMidi: number,
    maxVoices: number,
    minRatio: number,
  ): void => {
    const i0 = loMidi - MIDI_LO;
    const i1 = hiMidi - MIDI_LO;
    let peakRef = 0;
    for (let v = 0; v < maxVoices; v++) {
      let bestIdx = -1;
      let bestSal = 0;
      for (let i = i0; i <= i1; i++) {
        const base = rem[i] ?? 0;
        if (base <= 4) continue;
        let sal = base;
        for (let h = 0; h < HARM_SEMITONES.length; h++) {
          const hi = i + (HARM_SEMITONES[h] ?? 12);
          if (hi < MIDI_COUNT) {
            sal += (rem[hi] ?? 0) * (HARM_DECAY[h] ?? 0.3) * 0.55;
          }
        }
        if (sal > bestSal) {
          bestSal = sal;
          bestIdx = i;
        }
      }
      if (bestIdx < 0) break;
      if (v === 0) peakRef = bestSal;
      if (bestSal < peakRef * minRatio || bestSal < 10) break;

      const baseVal = rem[bestIdx] ?? 0;
      const vL = eL[bestIdx] ?? 0;
      const vR = eR[bestIdx] ?? 0;
      const totalLR = vL + vR + 1e-6;
      const amp = Math.sqrt(bestSal);
      pickedL[rowOffset + bestIdx] = amp * (0.4 + (vL / totalLR) * 1.2);
      pickedR[rowOffset + bestIdx] = amp * (0.4 + (vR / totalLR) * 1.2);

      rem[bestIdx] = 0;
      if (bestIdx > 0) rem[bestIdx - 1] = (rem[bestIdx - 1] ?? 0) * 0.15;
      if (bestIdx + 1 < MIDI_COUNT) rem[bestIdx + 1] = (rem[bestIdx + 1] ?? 0) * 0.15;
      for (let h = 0; h < HARM_SEMITONES.length; h++) {
        const hi = bestIdx + (HARM_SEMITONES[h] ?? 12);
        if (hi < MIDI_COUNT) {
          rem[hi] = Math.max(0, (rem[hi] ?? 0) - baseVal * (HARM_DECAY[h] ?? 0.3));
        }
      }
    }
  };

  let globalMaxRms = 1;
  for (let f = 0; f < frameCount; f++) {
    const rowOffset = f * MIDI_COUNT;
    for (let i = 0; i < MIDI_COUNT; i++) {
      const kw = keyWeight[i] ?? 1;
      const vl = (rawPeaksL[rowOffset + i] ?? 0) * kw;
      const vr = (rawPeaksR[rowOffset + i] ?? 0) * kw;
      eL[i] = vl;
      eR[i] = vr;
      rem[i] = (vl + vr) * 0.5;
    }

    pickRange(rowOffset, 36, 52, 1, 0.5);
    pickRange(rowOffset, 53, 81, 5, 0.28);

    let sumSq = 0;
    for (let i = 0; i < MIDI_COUNT; i++) {
      const pl = pickedL[rowOffset + i] ?? 0;
      const pr = pickedR[rowOffset + i] ?? 0;
      sumSq += pl * pl + pr * pr;
    }
    const rms = Math.sqrt(sumSq);
    if (rms > globalMaxRms) globalMaxRms = rms;
  }

  const ampsL = new Uint8Array(frameCount * MIDI_COUNT);
  const ampsR = new Uint8Array(frameCount * MIDI_COUNT);
  const prevEL = new Float32Array(MIDI_COUNT);
  const prevER = new Float32Array(MIDI_COUNT);
  const normDiv = globalMaxRms * 0.45;

  for (let f = 0; f < frameCount; f++) {
    const rowOffset = f * MIDI_COUNT;
    for (let i = 0; i < MIDI_COUNT; i++) {
      const midi = MIDI_LO + i;
      const hasPrev =
        f > 0 &&
        (pickedL[(f - 1) * MIDI_COUNT + i] ?? 0) + (pickedR[(f - 1) * MIDI_COUNT + i] ?? 0) > 0;
      const hasNext =
        f + 1 < frameCount &&
        (pickedL[(f + 1) * MIDI_COUNT + i] ?? 0) + (pickedR[(f + 1) * MIDI_COUNT + i] ?? 0) > 0;
      const hasPrev2 =
        f > 1 &&
        (pickedL[(f - 2) * MIDI_COUNT + i] ?? 0) + (pickedR[(f - 2) * MIDI_COUNT + i] ?? 0) > 0;
      const hasNext2 =
        f + 2 < frameCount &&
        (pickedL[(f + 2) * MIDI_COUNT + i] ?? 0) + (pickedR[(f + 2) * MIDI_COUNT + i] ?? 0) > 0;
      const stable =
        midi > 72
          ? (hasPrev && hasNext) || (hasPrev && hasPrev2) || (hasNext && hasNext2)
          : hasPrev || hasNext;

      const tL = stable ? (pickedL[rowOffset + i] ?? 0) / normDiv : 0;
      const tR = stable ? (pickedR[rowOffset + i] ?? 0) / normDiv : 0;

      const nextL =
        tL > (prevEL[i] ?? 0)
          ? (prevEL[i] ?? 0) + (tL - (prevEL[i] ?? 0)) * 0.75
          : (prevEL[i] ?? 0) * 0.56;
      const nextR =
        tR > (prevER[i] ?? 0)
          ? (prevER[i] ?? 0) + (tR - (prevER[i] ?? 0)) * 0.75
          : (prevER[i] ?? 0) * 0.56;
      prevEL[i] = nextL;
      prevER[i] = nextR;
      ampsL[rowOffset + i] = Math.min(255, Math.round(Math.min(1, nextL) * 255));
      ampsR[rowOffset + i] = Math.min(255, Math.round(Math.min(1, nextR) * 255));
    }
  }

  const avgK = kickFlux.reduce((a, b) => a + b, 0) / Math.max(1, frameCount);
  const avgS = snareFlux.reduce((a, b) => a + b, 0) / Math.max(1, frameCount);
  const avgH = hatFlux.reduce((a, b) => a + b, 0) / Math.max(1, frameCount);
  const kick = new Uint8Array(frameCount);
  const snare = new Uint8Array(frameCount);
  const hat = new Uint8Array(frameCount);

  let lastK = -10;
  let lastS = -10;
  let lastH = -10;
  for (let f = 1; f < frameCount - 1; f++) {
    const kf = kickFlux[f] ?? 0;
    if (
      kf > avgK * 1.75 &&
      kf >= (kickFlux[f - 1] ?? 0) &&
      kf >= (kickFlux[f + 1] ?? 0) &&
      f - lastK >= 4
    ) {
      lastK = f;
      kick[f] = Math.min(255, Math.round(Math.min(1, kf / (avgK * 3.8 + 1e-6)) * 255));
    }

    const sf = snareFlux[f] ?? 0;
    if (
      sf > avgS * 1.95 &&
      sf >= (snareFlux[f - 1] ?? 0) &&
      sf >= (snareFlux[f + 1] ?? 0) &&
      f - lastS >= 5
    ) {
      lastS = f;
      snare[f] = Math.min(255, Math.round(Math.min(1, sf / (avgS * 4.2 + 1e-6)) * 255));
    }

    const hf = hatFlux[f] ?? 0;
    if (hf > avgH * 1.7 && f - lastH >= 2) {
      lastH = f;
      hat[f] = Math.min(255, Math.round(Math.min(1, hf / (avgH * 3.8 + 1e-6)) * 255));
    }
  }

  const poly: PolyFrameData = {
    hopSec: POLY_HOP_SEC,
    midiLo: MIDI_LO,
    midiCount: MIDI_COUNT,
    frameCount,
    ampsL,
    ampsR,
    kick,
    snare,
    hat,
  };

  const steps = buildStepsFromPoly(poly, durationSec, stepDurationSec);
  const bandTotal = bands.reduce((a, b) => a + b, 0) || 1;
  const modeLabel =
    activeMode === "major"
      ? "Maior"
      : activeMode === "minor"
        ? "Menor"
        : activeMode === "phrygian"
          ? "Frígio"
          : "Cromática";

  onProgress?.({ phase: "quantize", ratio: 1 });

  return {
    title,
    durationSec,
    bpm,
    stepDurationSec,
    key: {
      ...detectedKey,
      mode: activeMode,
      label: `${detectedKey.rootName} ${modeLabel}`,
    },
    steps,
    poly,
    spectralBands: bands.map((v) => Math.round((1000 * v) / bandTotal) / 10),
  };
}

export function createValeDoNiloDemoTrack(): ChiptuneTrack {
  const bpm = 154;
  const stepDurationSec = 60 / bpm / 4;
  const totalSteps = 128;
  const durationSec = totalSteps * stepDurationSec;
  const frameCount = Math.ceil(durationSec / POLY_HOP_SEC);

  const leadPattern: readonly (number | null)[] = [
    62,
    62,
    63,
    62,
    65,
    65,
    63,
    62,
    69,
    69,
    70,
    69,
    65,
    63,
    62,
    null,
    62,
    62,
    63,
    62,
    69,
    69,
    70,
    72,
    74,
    72,
    70,
    69,
    65,
    63,
    62,
    null,
  ];
  const chords: readonly (readonly [number, number, number])[] = [
    [50, 53, 57],
    [50, 53, 57],
    [51, 55, 58],
    [57, 61, 64],
  ];
  const bassRoots = [38, 38, 39, 45] as const;

  const ampsL = new Uint8Array(frameCount * MIDI_COUNT);
  const ampsR = new Uint8Array(frameCount * MIDI_COUNT);
  const kick = new Uint8Array(frameCount);
  const snare = new Uint8Array(frameCount);
  const hat = new Uint8Array(frameCount);

  let prevStep = -1;
  for (let f = 0; f < frameCount; f++) {
    const t = f * POLY_HOP_SEC;
    const step = Math.min(totalSteps - 1, Math.floor(t / stepDurationSec));
    const row = f * MIDI_COUNT;
    const leadMidi = leadPattern[step % leadPattern.length] ?? null;
    const chordIdx = Math.floor(step / 8) % chords.length;
    const chord = chords[chordIdx] ?? [50, 53, 57];
    const rootMidi = bassRoots[chordIdx] ?? 38;
    const bassMidi = step % 4 === 2 ? rootMidi + 12 : rootMidi;

    if (leadMidi !== null && leadMidi >= MIDI_LO && leadMidi <= MIDI_HI) {
      const idx = leadMidi - MIDI_LO;
      ampsL[row + idx] = 225;
      ampsR[row + idx] = 205;
    }
    for (const cm of chord) {
      if (cm >= MIDI_LO && cm <= MIDI_HI) {
        const idx = cm - MIDI_LO;
        ampsL[row + idx] = Math.max(ampsL[row + idx] ?? 0, 125);
        ampsR[row + idx] = Math.max(ampsR[row + idx] ?? 0, 145);
      }
    }
    if (bassMidi >= MIDI_LO && bassMidi <= MIDI_HI) {
      const idx = bassMidi - MIDI_LO;
      ampsL[row + idx] = 210;
      ampsR[row + idx] = 210;
    }

    if (step !== prevStep) {
      if (step % 8 === 0 || step % 16 === 10) kick[f] = 235;
      if (step % 8 === 4) snare[f] = 220;
      if (step % 2 === 0) hat[f] = step % 4 === 0 ? 180 : 110;
      prevStep = step;
    }
  }

  const poly: PolyFrameData = {
    hopSec: POLY_HOP_SEC,
    midiLo: MIDI_LO,
    midiCount: MIDI_COUNT,
    frameCount,
    ampsL,
    ampsR,
    kick,
    snare,
    hat,
  };

  return {
    title: "Demo — Tema Faraó 154 BPM (Frígio)",
    durationSec,
    bpm,
    stepDurationSec,
    key: { root: 2, rootName: "D", mode: "phrygian", label: "D Frígio" },
    steps: buildStepsFromPoly(poly, durationSec, stepDurationSec),
    poly,
    spectralBands: [35.9, 13.8, 30.2, 14.7, 3.9, 1.5],
  };
}
