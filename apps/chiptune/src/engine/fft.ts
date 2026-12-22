import type { DetectedKey, ScaleMode } from "./types";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

const MAJOR_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
] as const;
const MINOR_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
] as const;

const SCALE_INTERVALS: Record<Exclude<ScaleMode, "auto">, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export function getNoteName(pitchClass: number): string {
  return NOTE_NAMES[((pitchClass % 12) + 12) % 12] ?? "C";
}

export function getScaleIntervals(mode: Exclude<ScaleMode, "auto">): readonly number[] {
  return SCALE_INTERVALS[mode];
}

export function createHannWindow(size: number): Float32Array {
  const win = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
  }
  return win;
}

export function downsampleByTwo(samples: Float32Array): Float32Array {
  const outLen = Math.floor(samples.length / 2);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    out[i] = ((samples[i * 2] ?? 0) + (samples[i * 2 + 1] ?? 0)) * 0.5;
  }
  return out;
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
      let curRe = 1;
      let curIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j] ?? 0;
        const uIm = im[i + j] ?? 0;
        const kRe = re[i + j + half] ?? 0;
        const kIm = im[i + j + half] ?? 0;
        const vRe = kRe * curRe - kIm * curIm;
        const vIm = kRe * curIm + kIm * curRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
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
    mag[k] = Math.hypot(re[k] ?? 0, im[k] ?? 0);
  }
  return mag;
}

export function interpolateMagnitude(mag: Float64Array, bin: number): number {
  const i = Math.floor(bin);
  if (i < 1 || i >= mag.length - 2) return 0;
  const frac = bin - i;
  return (mag[i] ?? 0) * (1 - frac) + (mag[i + 1] ?? 0) * frac;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function snapMidiToScale(
  midi: number,
  root: number,
  mode: Exclude<ScaleMode, "auto">,
): number {
  if (mode === "chromatic") return Math.round(midi);
  const intervals = SCALE_INTERVALS[mode];
  const rounded = Math.round(midi);
  let best = rounded;
  let bestDist = 99;
  for (let d = -2; d <= 2; d++) {
    const candidate = rounded + d;
    const rel = (((candidate - root) % 12) + 12) % 12;
    if (intervals.includes(rel)) {
      const dist = Math.abs(candidate - midi);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
  }
  return best;
}

export function detectMusicalKey(chroma: Float64Array): DetectedKey {
  let bestRoot = 4;
  let bestMode: "major" | "minor" = "minor";
  let bestScore = -Infinity;

  for (let root = 0; root < 12; root++) {
    for (const [mode, profile] of [
      ["major", MAJOR_PROFILE],
      ["minor", MINOR_PROFILE],
    ] as const) {
      let dot = 0;
      let normC = 0;
      let normP = 0;
      for (let i = 0; i < 12; i++) {
        const c = chroma[(root + i) % 12] ?? 0;
        const p = profile[i] ?? 0;
        dot += c * p;
        normC += c * c;
        normP += p * p;
      }
      const score = dot / (Math.sqrt(normC * normP) + 1e-9);
      if (score > bestScore) {
        bestScore = score;
        bestRoot = root;
        bestMode = mode;
      }
    }
  }

  const rootName = getNoteName(bestRoot);
  return {
    root: bestRoot,
    rootName,
    mode: bestMode,
    label: `${rootName} ${bestMode === "major" ? "Maior" : "Menor"}`,
  };
}
