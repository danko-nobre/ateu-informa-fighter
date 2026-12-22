import {
  computeMagnitudeSpectrum,
  createHannWindow,
  detectMusicalKey,
  downsampleByTwo,
  getNoteName,
  getScaleIntervals,
  interpolateMagnitude,
  midiToFreq,
  snapMidiToScale,
} from "./fft";
import type { ChiptuneStep, ChiptuneTrack, ScaleMode } from "./types";

const FFT_SIZE = 4096;
const BAND_EDGES = [150, 400, 1200, 3500, 7000, 11025] as const;
const PROGRESS_STEP_STRIDE = 48;
const MELODY_MIDI_LO = 60;
const MELODY_MIDI_HI = 83;
const MELODY_NOTE_COUNT = MELODY_MIDI_HI - MELODY_MIDI_LO + 1;
const HARMONIC_WEIGHTS = [1.0, 0.88, 0.72, 0.52, 0.36] as const;
const CHORD_BLOCK_STEPS = 8;

export interface AnalysisProgress {
  readonly phase: "bpm" | "channels" | "quantize";
  readonly ratio: number;
}

interface ChordDef {
  readonly root: number;
  readonly notes: readonly [number, number, number];
  readonly label: string;
}

const ALL_CHORDS: readonly ChordDef[] = Array.from({ length: 12 }, (_, r) => [
  {
    root: r,
    notes: [r, (r + 4) % 12, (r + 7) % 12] as const,
    label: getNoteName(r),
  },
  {
    root: r,
    notes: [r, (r + 3) % 12, (r + 7) % 12] as const,
    label: `${getNoteName(r)}m`,
  },
]).flat();

function estimateBpm(samples: Float32Array, sampleRate: number): number {
  const hop = Math.max(1, Math.floor(sampleRate * 0.02));
  const frameCount = Math.floor(samples.length / hop);
  if (frameCount < 60) return 128;

  const env = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    const base = i * hop;
    for (let j = 0; j < hop; j++) {
      const v = samples[base + j] ?? 0;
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

function detectBeatPhase(lowE: readonly number[]): number {
  let bestPhase = 0;
  let bestScore = -1;
  for (let p = 0; p < 8; p++) {
    let score = 0;
    for (let s = p; s < lowE.length; s += 8) {
      score += lowE[s] ?? 0;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPhase = p;
    }
  }
  return bestPhase;
}

function trackMelodyViterbi(
  salienceFrames: readonly Float64Array[],
  salienceEnergies: readonly number[],
  scaleRoot: number,
  scaleIntervals: readonly number[],
): (number | null)[] {
  const stepCount = salienceFrames.length;
  if (stepCount === 0) return [];

  const inScaleWeight = new Float64Array(MELODY_NOTE_COUNT);
  for (let idx = 0; idx < MELODY_NOTE_COUNT; idx++) {
    const midi = MELODY_MIDI_LO + idx;
    const rel = (((midi - scaleRoot) % 12) + 12) % 12;
    const scaleBoost = scaleIntervals.includes(rel) ? 1.3 : 0.94;
    const centerDist = Math.abs(midi - 71) / 14;
    inScaleWeight[idx] = scaleBoost * Math.max(0.55, 1.16 - centerDist * 0.3);
  }

  const dpPrev = new Float64Array(MELODY_NOTE_COUNT);
  const dpCurr = new Float64Array(MELODY_NOTE_COUNT);
  const backPtr = new Int16Array(stepCount * MELODY_NOTE_COUNT);

  const firstSal = salienceFrames[0];
  if (firstSal) {
    for (let j = 0; j < MELODY_NOTE_COUNT; j++) {
      dpPrev[j] = (firstSal[j] ?? 0) * (inScaleWeight[j] ?? 1);
    }
  }

  for (let s = 1; s < stepCount; s++) {
    const sal = salienceFrames[s];
    const rowOffset = s * MELODY_NOTE_COUNT;
    for (let j = 0; j < MELODY_NOTE_COUNT; j++) {
      let bestVal = -1e9;
      let bestP = j;
      for (let p = 0; p < MELODY_NOTE_COUNT; p++) {
        const diff = Math.abs(j - p);
        let trans: number;
        if (diff === 0) trans = 0.09;
        else if (diff <= 2) trans = -0.04;
        else if (diff <= 4) trans = -0.09;
        else if (diff <= 7) trans = -0.18;
        else if (diff === 12) trans = -0.55;
        else trans = -0.22 - diff * 0.05;
        const val = (dpPrev[p] ?? 0) + trans;
        if (val > bestVal) {
          bestVal = val;
          bestP = p;
        }
      }
      dpCurr[j] = bestVal + (sal?.[j] ?? 0) * (inScaleWeight[j] ?? 1);
      backPtr[rowOffset + j] = bestP;
    }
    dpPrev.set(dpCurr);
  }

  let cur = 0;
  for (let j = 1; j < MELODY_NOTE_COUNT; j++) {
    if ((dpPrev[j] ?? 0) > (dpPrev[cur] ?? 0)) cur = j;
  }

  const avgEnergy = salienceEnergies.reduce((a, b) => a + b, 0) / Math.max(1, stepCount);
  const raw: (number | null)[] = new Array(stepCount).fill(null);
  for (let s = stepCount - 1; s >= 0; s--) {
    raw[s] = (salienceEnergies[s] ?? 0) > avgEnergy * 0.24 ? MELODY_MIDI_LO + cur : null;
    cur = backPtr[s * MELODY_NOTE_COUNT + cur] ?? cur;
  }

  for (let s = 1; s < stepCount - 1; s++) {
    if (raw[s] !== raw[s - 1] && raw[s] !== raw[s + 1]) {
      raw[s] = raw[s - 1] ?? null;
    }
  }
  return raw;
}

function detectHalfBarChords(
  stepChromas: readonly Float64Array[],
  beatPhase: number,
  keyRoot: number,
  scaleIntervals: readonly number[],
  fallbackChord: ChordDef,
): ChordDef[] {
  const stepCount = stepChromas.length;
  const blockCount = Math.ceil((stepCount - beatPhase) / CHORD_BLOCK_STEPS) + 1;
  const chords: ChordDef[] = [];

  for (let b = 0; b < blockCount; b++) {
    const sA = Math.max(0, beatPhase + (b - 1) * CHORD_BLOCK_STEPS);
    const sB = Math.min(stepCount, beatPhase + b * CHORD_BLOCK_STEPS);
    if (sB <= sA) {
      chords.push(fallbackChord);
      continue;
    }
    const sum = new Float64Array(12);
    for (let s = sA; s < sB; s++) {
      const ch = stepChromas[s];
      if (!ch) continue;
      for (let k = 0; k < 12; k++) {
        sum[k] = (sum[k] ?? 0) + (ch[k] ?? 0);
      }
    }
    const total = sum.reduce((a, v) => a + v, 0) || 1;
    let best = fallbackChord;
    let bestScore = -1e9;
    for (const chord of ALL_CHORDS) {
      const [n0, n1, n2] = chord.notes;
      const fit = ((sum[n0] ?? 0) * 1.35 + (sum[n1] ?? 0) + (sum[n2] ?? 0) * 1.1) / total;
      const diatonicCount = chord.notes.filter((n) =>
        scaleIntervals.includes((((n - keyRoot) % 12) + 12) % 12),
      ).length;
      const diatonicBonus = diatonicCount === 3 ? 0.16 : diatonicCount === 2 ? 0 : -0.18;
      const score = fit + diatonicBonus;
      if (score > bestScore) {
        bestScore = score;
        best = chord;
      }
    }
    chords.push(best);
  }

  return chords;
}

export function analyzeAudioToChiptune(
  midSamples: Float32Array,
  sampleRate: number,
  title: string,
  scaleOverride: ScaleMode = "auto",
  onProgress?: (progress: AnalysisProgress) => void,
  sideSamples: Float32Array | null = null,
): ChiptuneTrack {
  let workMid = midSamples;
  let workSide = sideSamples;
  let workRate = sampleRate;
  while (workRate > 32000 && workMid.length >= 4096) {
    workMid = downsampleByTwo(workMid);
    workSide = workSide ? downsampleByTwo(workSide) : null;
    workRate /= 2;
  }

  onProgress?.({ phase: "bpm", ratio: 0 });
  const durationSec = workMid.length / workRate;
  const bpm = estimateBpm(workMid, workRate);
  const stepDurationSec = 60 / bpm / 4;
  const stepCount = Math.max(1, Math.floor(durationSec / stepDurationSec));
  const window = createHannWindow(FFT_SIZE);

  const globalChroma = new Float64Array(12);
  const bands = [0, 0, 0, 0, 0, 0];
  const salienceFrames: Float64Array[] = [];
  const salienceEnergies: number[] = [];
  const stepChromas: Float64Array[] = [];
  const vocalBandE: number[] = [];
  const lowE: number[] = [];
  const fullRms: number[] = [];

  onProgress?.({ phase: "channels", ratio: 0 });

  for (let s = 0; s < stepCount; s++) {
    const center = Math.floor((s + 0.5) * stepDurationSec * workRate);
    const offset = center - (FFT_SIZE >> 1);
    const midMag = computeMagnitudeSpectrum(workMid, offset, window);
    const sideMag = workSide ? computeMagnitudeSpectrum(workSide, offset, window) : null;

    for (let k = 1; k < midMag.length; k++) {
      const m = midMag[k] ?? 0;
      const m2 = m * m;
      const freq = (k * workRate) / FFT_SIZE;
      for (let b = 0; b < BAND_EDGES.length; b++) {
        if (freq < (BAND_EDGES[b] ?? 11025)) {
          bands[b] = (bands[b] ?? 0) + m2;
          break;
        }
      }
    }

    const vocalMag = new Float64Array(midMag.length);
    if (sideMag) {
      for (let k = 0; k < midMag.length; k++) {
        vocalMag[k] = Math.max(0, (midMag[k] ?? 0) - (sideMag[k] ?? 0) * 0.9);
      }
    } else {
      vocalMag.set(midMag);
    }

    const sharp = new Float64Array(vocalMag.length);
    for (let k = 8; k < vocalMag.length - 8; k++) {
      let localAvg = 0;
      for (let d = -8; d <= 8; d++) {
        localAvg += vocalMag[k + d] ?? 0;
      }
      sharp[k] = Math.max(0, (vocalMag[k] ?? 0) - (localAvg / 17) * 0.85);
    }

    const sal = new Float64Array(MELODY_NOTE_COUNT);
    let maxSal = 0;
    for (let idx = 0; idx < MELODY_NOTE_COUNT; idx++) {
      const midi = MELODY_MIDI_LO + idx;
      const f0 = midiToFreq(midi);
      let score = 0;
      for (let h = 0; h < HARMONIC_WEIGHTS.length; h++) {
        const bin = (f0 * (h + 1) * FFT_SIZE) / workRate;
        if (bin >= sharp.length - 2) break;
        score += (HARMONIC_WEIGHTS[h] ?? 0) * interpolateMagnitude(sharp, bin);
      }
      sal[idx] = score;
      if (score > maxSal) maxSal = score;
    }
    if (maxSal > 0) {
      for (let idx = 0; idx < MELODY_NOTE_COUNT; idx++) {
        sal[idx] = (sal[idx] ?? 0) / maxSal;
      }
    }
    salienceFrames.push(sal);
    salienceEnergies.push(maxSal);

    const ch = new Float64Array(12);
    for (let m = 43; m <= 76; m++) {
      const bin = (midiToFreq(m) * FFT_SIZE) / workRate;
      const v =
        interpolateMagnitude(midMag, bin) +
        (sideMag ? interpolateMagnitude(sideMag, bin) * 0.65 : 0);
      const pc = m % 12;
      const e = v * v;
      ch[pc] = (ch[pc] ?? 0) + e;
      globalChroma[pc] = (globalChroma[pc] ?? 0) + e;
    }
    stepChromas.push(ch);

    vocalBandE.push(bandEnergy(vocalMag, workRate, 300, 2200));
    lowE.push(bandEnergy(midMag, workRate, 45, 135));
    fullRms.push(bandEnergy(midMag, workRate, 60, 5000));

    if ((s + 1) % PROGRESS_STEP_STRIDE === 0 || s === stepCount - 1) {
      onProgress?.({ phase: "channels", ratio: (s + 1) / stepCount });
    }
  }

  onProgress?.({ phase: "quantize", ratio: 1 });

  const detectedKey = detectMusicalKey(globalChroma);
  const activeMode = scaleOverride === "auto" ? detectedKey.mode : scaleOverride;
  const scaleIntervals = getScaleIntervals(activeMode);
  const beatPhase = detectBeatPhase(lowE);

  const leadTrack = trackMelodyViterbi(
    salienceFrames,
    salienceEnergies,
    detectedKey.root,
    scaleIntervals,
  );
  const fallbackChord =
    ALL_CHORDS[detectedKey.root * 2 + (activeMode === "major" ? 0 : 1)] ?? ALL_CHORDS[0];
  if (!fallbackChord) {
    throw new Error("Missing chord catalog");
  }
  const blockChords = detectHalfBarChords(
    stepChromas,
    beatPhase,
    detectedKey.root,
    scaleIntervals,
    fallbackChord,
  );

  const avgVocalE = vocalBandE.reduce((a, b) => a + b, 0) / Math.max(1, stepCount);
  const avgRms = fullRms.reduce((a, b) => a + b, 0) / Math.max(1, stepCount);

  const steps: ChiptuneStep[] = [];
  let phraseRun = 0;

  for (let s = 0; s < stepCount; s++) {
    const rawLead = leadTrack[s] ?? null;
    const leadMidi =
      rawLead !== null ? snapMidiToScale(rawLead, detectedKey.root, activeMode) : null;
    const prevLead = steps[s - 1]?.leadMidi ?? null;
    const vocalFlux = (vocalBandE[s] ?? 0) - (vocalBandE[s - 1] ?? 0);
    const shouldRetrigger = phraseRun >= 2 && vocalFlux > avgVocalE * 0.38;
    const leadTie = leadMidi !== null && leadMidi === prevLead && phraseRun < 8 && !shouldRetrigger;
    phraseRun = leadMidi === null ? 0 : leadTie ? phraseRun + 1 : 1;

    const blockIdx = Math.floor((s - beatPhase) / CHORD_BLOCK_STEPS) + 1;
    const chord =
      blockChords[Math.max(0, Math.min(blockChords.length - 1, blockIdx))] ?? fallbackChord;
    const arpNotes = chord.notes.map((n) => (n < 7 ? 48 + n : 48 + n));

    const rel16 = (((s - beatPhase) % 16) + 16) % 16;
    const rel8 = rel16 % 8;

    let rootMidi = 36 + chord.root;
    if (rootMidi > 44) rootMidi -= 12;
    const bassMidi = rel8 === 2 || rel8 === 6 ? rootMidi + 12 : rootMidi;

    const dyn = Math.min(1.25, Math.max(0.18, (fullRms[s] ?? 0) / (avgRms + 1e-6)));
    const kick = rel8 === 0 || rel16 === 10 ? 0.95 * dyn : 0;
    const snare = rel8 === 4 ? 0.9 * dyn : 0;
    const hat = rel8 % 2 === 0 ? (rel8 % 4 === 0 ? 0.55 : 0.32) * dyn : 0;

    steps.push({
      index: s,
      timeSec: s * stepDurationSec,
      leadMidi,
      leadVel: leadMidi !== null ? Math.min(1, Math.max(0.55, dyn * 0.9)) : 0,
      leadTie,
      arpNotes,
      arpVel: Math.min(1, Math.max(0.35, dyn * 0.72)),
      chordLabel: chord.label,
      bassMidi,
      bassVel: Math.min(1, Math.max(0.45, dyn * 0.85)),
      kick,
      snare,
      hat,
      energy: dyn,
    });
  }

  const bandTotal = bands.reduce((a, b) => a + b, 0) || 1;
  const modeLabel =
    activeMode === "major"
      ? "Maior"
      : activeMode === "minor"
        ? "Menor"
        : activeMode === "phrygian"
          ? "Frígio"
          : "Cromática";

  return {
    title,
    durationSec,
    bpm,
    beatPhase,
    stepDurationSec,
    key: {
      ...detectedKey,
      mode: activeMode,
      label: `${detectedKey.rootName} ${modeLabel}`,
    },
    steps,
    spectralBands: bands.map((v) => Math.round((1000 * v) / bandTotal) / 10),
  };
}

export function createValeDoNiloDemoTrack(): ChiptuneTrack {
  const bpm = 154;
  const stepDurationSec = 60 / bpm / 4;
  const bars = 8;
  const totalSteps = bars * 16;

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
  const chordCycle: readonly {
    readonly label: string;
    readonly root: number;
    readonly notes: readonly number[];
  }[] = [
    { label: "Dm", root: 2, notes: [50, 53, 57] },
    { label: "Dm", root: 2, notes: [50, 53, 57] },
    { label: "D#", root: 3, notes: [51, 55, 58] },
    { label: "A", root: 9, notes: [57, 61, 64] },
  ];

  const steps: ChiptuneStep[] = [];
  for (let i = 0; i < totalSteps; i++) {
    const leadMidi = leadPattern[i % leadPattern.length] ?? null;
    const prevLead = steps[i - 1]?.leadMidi ?? null;
    const chord = chordCycle[Math.floor(i / 8) % chordCycle.length] ?? chordCycle[0];
    if (!chord) continue;
    const rootMidi = 36 + chord.root;
    const rel8 = i % 8;
    const bassMidi = rel8 === 2 || rel8 === 6 ? rootMidi + 12 : rootMidi;
    steps.push({
      index: i,
      timeSec: i * stepDurationSec,
      leadMidi,
      leadVel: leadMidi !== null ? 0.9 : 0,
      leadTie: leadMidi !== null && leadMidi === prevLead && i % 2 === 1,
      arpNotes: chord.notes,
      arpVel: 0.72,
      chordLabel: chord.label,
      bassMidi,
      bassVel: 0.88,
      kick: i % 8 === 0 || i % 16 === 10 ? 0.95 : 0,
      snare: i % 8 === 4 ? 0.88 : 0,
      hat: i % 2 === 0 ? (i % 4 === 0 ? 0.55 : 0.3) : 0,
      energy: 1,
    });
  }

  return {
    title: "Demo — Tema Faraó 154 BPM (Frígio)",
    durationSec: totalSteps * stepDurationSec,
    bpm,
    beatPhase: 0,
    stepDurationSec,
    key: { root: 2, rootName: "D", mode: "phrygian", label: "D Frígio" },
    steps,
    spectralBands: [35.9, 13.8, 30.2, 14.7, 3.9, 1.5],
  };
}
