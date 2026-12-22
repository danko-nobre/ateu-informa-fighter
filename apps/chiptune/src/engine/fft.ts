import type { DetectedKey, ScaleMode } from "./types";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

const SCALE_INTERVALS: Record<Exclude<ScaleMode, "auto">, readonly number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export function createHannWindow(size: number): Float32Array {
  const win = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
  }
  return win;
}

function fftRadix2(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i] ?? 0;
      re[i] = re[j] ?? 0;
      re[j] = tr;
      const ti = im[i] ?? 0;
      im[i] = im[j] ?? 0;
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wRe = Math.cos(angle);
    const wIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let uRe = 1;
      let uIm = 0;
      for (let j = 0; j < half; j++) {
        const aRe = re[i + j] ?? 0;
        const aIm = im[i + j] ?? 0;
        const r2 = re[i + j + half] ?? 0;
        const i2 = im[i + j + half] ?? 0;
        const bRe = r2 * uRe - i2 * uIm;
        const bIm = r2 * uIm + i2 * uRe;
        re[i + j] = aRe + bRe;
        im[i + j] = aIm + bIm;
        re[i + j + half] = aRe - bRe;
        im[i + j + half] = aIm - bIm;
        const nextRe = uRe * wRe - uIm * wIm;
        uIm = uRe * wIm + uIm * wRe;
        uRe = nextRe;
      }
    }
  }
}

export function computeMagnitudeSpectrum(
  samples: Float32Array,
  offset: number,
  window: Float32Array,
): Float64Array {
  const n = window.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const idx = offset + i;
    const s = idx >= 0 && idx < samples.length ? (samples[idx] ?? 0) : 0;
    re[i] = s * (window[i] ?? 0);
  }
  fftRadix2(re, im);
  const half = n >> 1;
  const mag = new Float64Array(half);
  for (let k = 0; k < half; k++) {
    const r = re[k] ?? 0;
    const m = im[k] ?? 0;
    mag[k] = Math.hypot(r, m);
  }
  return mag;
}

export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function detectPitchHps(
  mag: Float64Array,
  sampleRate: number,
  minHz: number,
  maxHz: number,
): { readonly freq: number; readonly strength: number } | null {
  const n = mag.length * 2;
  const minBin = Math.max(2, Math.floor((minHz * n) / sampleRate));
  const maxBin = Math.min(Math.floor(mag.length / 3) - 1, Math.ceil((maxHz * n) / sampleRate));
  if (maxBin <= minBin) return null;

  let bestBin = -1;
  let bestScore = 0;
  let energySum = 0;

  for (let k = minBin; k <= maxBin; k++) {
    const m1 = mag[k] ?? 0;
    const m2 = mag[k * 2] ?? 0;
    const m3 = mag[k * 3] ?? 0;
    energySum += m1;
    const hps = m1 * (0.65 * m2 + 0.35 * m1) * (0.5 * m3 + 0.5 * m1);
    if (hps > bestScore) {
      bestScore = hps;
      bestBin = k;
    }
  }

  const avg = energySum / Math.max(1, maxBin - minBin + 1);
  if (bestBin < 0 || avg <= 0) return null;
  const peak = mag[bestBin] ?? 0;
  if (peak < avg * 2.1) return null;

  const prev = mag[bestBin - 1] ?? peak;
  const next = mag[bestBin + 1] ?? peak;
  const denom = prev - 2 * peak + next;
  const delta = Math.abs(denom) > 1e-6 ? 0.5 * ((prev - next) / denom) : 0;
  const refinedBin = bestBin + Math.max(-0.5, Math.min(0.5, delta));

  return {
    freq: (refinedBin * sampleRate) / n,
    strength: Math.min(1, peak / (avg * 12)),
  };
}

export function detectMusicalKey(chroma: Float64Array): DetectedKey {
  const modes: readonly Exclude<ScaleMode, "auto" | "chromatic">[] = ["minor", "major", "phrygian"];
  let bestRoot = 2;
  let bestMode: Exclude<ScaleMode, "auto"> = "minor";
  let bestScore = -1;

  for (let root = 0; root < 12; root++) {
    for (const mode of modes) {
      const intervals = SCALE_INTERVALS[mode];
      let inScale = 0;
      let outScale = 0;
      for (let pc = 0; pc < 12; pc++) {
        const rel = (pc - root + 12) % 12;
        const val = chroma[pc] ?? 0;
        if (intervals.includes(rel)) {
          inScale += rel === 0 ? val * 1.45 : rel === 7 ? val * 1.2 : val;
        } else {
          outScale += val;
        }
      }
      const score = inScale - outScale * 0.75;
      if (score > bestScore) {
        bestScore = score;
        bestRoot = root;
        bestMode = mode;
      }
    }
  }

  const rootName = NOTE_NAMES[bestRoot] ?? "D";
  const modeLabel = bestMode === "minor" ? "Menor" : bestMode === "major" ? "Maior" : "Frígio";

  return {
    root: bestRoot,
    rootName,
    mode: bestMode,
    label: `${rootName} ${modeLabel}`,
  };
}

export function snapMidiToScale(
  midi: number,
  root: number,
  mode: Exclude<ScaleMode, "auto">,
): number {
  const rounded = Math.round(midi);
  if (mode === "chromatic") return rounded;
  const intervals = SCALE_INTERVALS[mode];
  const pc = ((rounded % 12) + 12) % 12;
  const rel = (pc - root + 12) % 12;
  if (intervals.includes(rel)) return rounded;

  let bestOffset = 0;
  let bestDist = 99;
  for (let offset = -2; offset <= 2; offset++) {
    const candidateRel = (((rounded + offset - root) % 12) + 12) % 12;
    if (intervals.includes(candidateRel)) {
      const dist = Math.abs(midi - (rounded + offset));
      if (dist < bestDist) {
        bestDist = dist;
        bestOffset = offset;
      }
    }
  }
  return rounded + bestOffset;
}
