import {
  computeMagnitudeSpectrum,
  createHannWindow,
  detectMusicalKey,
  detectPitchHps,
  freqToMidi,
  snapMidiToScale,
} from "./fft";
import type { ChiptuneStep, ChiptuneTrack, ScaleMode } from "./types";

const FFT_SIZE = 2048;
const BAND_EDGES = [150, 400, 1200, 3500, 7000, 11025] as const;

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

function medianSmoothMidis(values: (number | null)[]): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = 0; i < values.length; i++) {
    const curr = values[i] ?? null;
    if (curr === null) continue;
    const prev = values[i - 1] ?? null;
    const next = values[i + 1] ?? null;
    if (prev !== null && next !== null) {
      const sorted = [prev, curr, next].sort((a, b) => a - b);
      out[i] = sorted[1] ?? curr;
    } else {
      out[i] = curr;
    }
  }
  return out;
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

export function analyzeAudioToChiptune(
  monoSamples: Float32Array,
  sampleRate: number,
  title: string,
  scaleOverride: ScaleMode = "auto",
): ChiptuneTrack {
  const durationSec = monoSamples.length / sampleRate;
  const bpm = estimateBpm(monoSamples, sampleRate);
  const stepDurationSec = 60 / bpm / 4;
  const stepCount = Math.max(1, Math.floor(durationSec / stepDurationSec));
  const window = createHannWindow(FFT_SIZE);

  const globalChroma = new Float64Array(12);
  const bands = [0, 0, 0, 0, 0, 0];

  const rawLead: (number | null)[] = [];
  const rawLeadVel: number[] = [];
  const rawBass: (number | null)[] = [];
  const rawBassVel: number[] = [];
  const rawArpChroma: Float64Array[] = [];
  const lowE: number[] = [];
  const midE: number[] = [];
  const highE: number[] = [];

  for (let s = 0; s < stepCount; s++) {
    const center = Math.floor((s + 0.5) * stepDurationSec * sampleRate);
    const offset = center - (FFT_SIZE >> 1);
    const mag = computeMagnitudeSpectrum(monoSamples, offset, window);

    const stepChroma = new Float64Array(12);
    for (let k = 1; k < mag.length; k++) {
      const m = mag[k] ?? 0;
      const m2 = m * m;
      const freq = (k * sampleRate) / FFT_SIZE;
      for (let b = 0; b < BAND_EDGES.length; b++) {
        if (freq < (BAND_EDGES[b] ?? 11025)) {
          bands[b] = (bands[b] ?? 0) + m2;
          break;
        }
      }
      if (freq >= 140 && freq <= 1800) {
        const midi = Math.round(freqToMidi(freq));
        const pc = ((midi % 12) + 12) % 12;
        stepChroma[pc] = (stepChroma[pc] ?? 0) + m2;
        globalChroma[pc] = (globalChroma[pc] ?? 0) + m2;
      }
    }

    rawArpChroma.push(stepChroma);

    const lead = detectPitchHps(mag, sampleRate, 260, 1750);
    rawLead.push(lead ? Math.round(freqToMidi(lead.freq)) : null);
    rawLeadVel.push(lead ? lead.strength : 0);

    const bass = detectPitchHps(mag, sampleRate, 52, 240);
    rawBass.push(bass ? Math.round(freqToMidi(bass.freq)) : null);
    rawBassVel.push(bass ? bass.strength : 0);

    lowE.push(bandEnergy(mag, sampleRate, 40, 145));
    midE.push(bandEnergy(mag, sampleRate, 1300, 4800));
    highE.push(bandEnergy(mag, sampleRate, 5400, 10500));
  }

  const detectedKey = detectMusicalKey(globalChroma);
  const activeMode = scaleOverride === "auto" ? detectedKey.mode : scaleOverride;

  const smoothedLead = medianSmoothMidis(rawLead);
  const smoothedBass = medianSmoothMidis(rawBass);

  const avgLow = lowE.reduce((a, b) => a + b, 0) / Math.max(1, lowE.length);
  const avgMid = midE.reduce((a, b) => a + b, 0) / Math.max(1, midE.length);
  const avgHigh = highE.reduce((a, b) => a + b, 0) / Math.max(1, highE.length);

  const steps: ChiptuneStep[] = [];

  for (let s = 0; s < stepCount; s++) {
    const lRaw = smoothedLead[s] ?? null;
    const bRaw = smoothedBass[s] ?? null;

    const leadMidi = lRaw !== null ? snapMidiToScale(lRaw, detectedKey.root, activeMode) : null;
    let bassMidi = bRaw !== null ? snapMidiToScale(bRaw, detectedKey.root, activeMode) : null;
    if (bassMidi !== null) {
      while (bassMidi > 55) bassMidi -= 12;
      while (bassMidi < 36) bassMidi += 12;
    }

    const sc = rawArpChroma[s];
    const ranked = sc
      ? Array.from(sc)
          .map((v, pc) => ({ pc, v }))
          .sort((a, b) => b.v - a.v)
      : [];
    const topEnergy = ranked[0]?.v ?? 0;
    const arpNotes: number[] = [];
    if (topEnergy > 0) {
      for (const item of ranked.slice(0, 3)) {
        if (item.v >= topEnergy * 0.28) {
          const snapped = snapMidiToScale(60 + item.pc, detectedKey.root, activeMode);
          if (!arpNotes.includes(snapped)) arpNotes.push(snapped);
        }
      }
    }

    const lFlux = Math.max(0, (lowE[s] ?? 0) - (lowE[s - 1] ?? 0));
    const mFlux = Math.max(0, (midE[s] ?? 0) - (midE[s - 1] ?? 0));
    const hFlux = Math.max(0, (highE[s] ?? 0) - (highE[s - 1] ?? 0));

    const kick =
      (lowE[s] ?? 0) > avgLow * 1.18 && lFlux > avgLow * 0.25
        ? Math.min(1, lFlux / (avgLow * 1.2 + 1e-6))
        : s % 8 === 0 && (lowE[s] ?? 0) > avgLow * 0.75
          ? 0.65
          : 0;
    const snare =
      (midE[s] ?? 0) > avgMid * 1.22 && mFlux > avgMid * 0.3
        ? Math.min(1, mFlux / (avgMid * 1.3 + 1e-6))
        : s % 8 === 4 && (midE[s] ?? 0) > avgMid * 0.7
          ? 0.6
          : 0;
    const hat =
      (highE[s] ?? 0) > avgHigh * 1.15 && hFlux > avgHigh * 0.2
        ? Math.min(1, hFlux / (avgHigh * 1.2 + 1e-6))
        : s % 2 === 0 && (highE[s] ?? 0) > avgHigh * 0.55
          ? 0.35
          : 0;

    steps.push({
      index: s,
      timeSec: s * stepDurationSec,
      leadMidi,
      leadVel: rawLeadVel[s] ?? 0,
      arpNotes,
      arpVel: arpNotes.length > 0 ? Math.min(1, Math.max(0.28, (rawLeadVel[s] ?? 0.3) * 0.75)) : 0,
      bassMidi,
      bassVel: rawBassVel[s] ?? 0,
      kick,
      snare,
      hat,
    });
  }

  const bandTotal = bands.reduce((a, b) => a + b, 0) || 1;
  return {
    title,
    durationSec,
    bpm,
    stepDurationSec,
    key: {
      ...detectedKey,
      mode: activeMode,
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
  const bassPattern: readonly number[] = [
    38, 38, 50, 38, 38, 38, 50, 38, 39, 39, 51, 39, 45, 45, 50, 45,
  ];
  const chords: readonly (readonly number[])[] = [
    [62, 65, 69],
    [62, 65, 69],
    [63, 67, 70],
    [61, 64, 69],
  ];

  const steps: ChiptuneStep[] = [];
  for (let i = 0; i < totalSteps; i++) {
    const leadMidi = leadPattern[i % leadPattern.length] ?? null;
    const bassMidi = bassPattern[i % bassPattern.length] ?? 38;
    const chord = chords[Math.floor(i / 4) % chords.length] ?? [62, 65, 69];
    steps.push({
      index: i,
      timeSec: i * stepDurationSec,
      leadMidi,
      leadVel: leadMidi !== null ? 0.85 : 0,
      arpNotes: chord,
      arpVel: 0.55,
      bassMidi,
      bassVel: 0.85,
      kick: i % 8 === 0 || i % 16 === 10 ? 0.95 : 0,
      snare: i % 8 === 4 ? 0.85 : 0,
      hat: i % 2 === 0 ? 0.5 : 0.2,
    });
  }

  return {
    title: "Demo — Tema Faraó 154 BPM (Frígio)",
    durationSec: totalSteps * stepDurationSec,
    bpm,
    stepDurationSec,
    key: { root: 2, rootName: "D", mode: "phrygian", label: "D Frígio" },
    steps,
    spectralBands: [35.9, 13.8, 30.2, 14.7, 3.9, 1.5],
  };
}
