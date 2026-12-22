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

export interface FftPlan {
  readonly size: number;
  readonly bitRev: Uint32Array;
  readonly cos: Float64Array;
  readonly sin: Float64Array;
  readonly re: Float64Array;
  readonly im: Float64Array;
  readonly window: Float32Array;
}

function getNoteName(pitchClass: number): string {
  return NOTE_NAMES[((pitchClass % 12) + 12) % 12] ?? "C";
}

export function getScaleIntervals(mode: Exclude<ScaleMode, "auto">): readonly number[] {
  return SCALE_INTERVALS[mode];
}

export function downsampleByTwo(samples: Float32Array): Float32Array {
  const outLen = Math.floor(samples.length / 2);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    out[i] = ((samples[i * 2] ?? 0) + (samples[i * 2 + 1] ?? 0)) * 0.5;
  }
  return out;
}

export function createFftPlan(size: number): FftPlan {
  const bitRev = new Uint32Array(size);
  const bits = Math.round(Math.log2(size));
  for (let i = 0; i < size; i++) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    bitRev[i] = r;
  }

  const half = size >> 1;
  const cos = new Float64Array(half);
  const sin = new Float64Array(half);
  for (let i = 0; i < half; i++) {
    const angle = (-2 * Math.PI * i) / size;
    cos[i] = Math.cos(angle);
    sin[i] = Math.sin(angle);
  }

  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    window[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
  }

  return {
    size,
    bitRev,
    cos,
    sin,
    re: new Float64Array(size),
    im: new Float64Array(size),
    window,
  };
}

function runFftInPlace(plan: FftPlan): void {
  const { size: n, bitRev, cos, sin, re, im } = plan;
  for (let i = 0; i < n; i++) {
    const j = bitRev[i] ?? i;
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
    const step = n / len;
    for (let i = 0; i < n; i += len) {
      for (let j = 0; j < half; j++) {
        const tw = j * step;
        const wRe = cos[tw] ?? 1;
        const wIm = sin[tw] ?? 0;
        const idxA = i + j;
        const idxB = idxA + half;
        const uRe = re[idxA] ?? 0;
        const uIm = im[idxA] ?? 0;
        const kRe = re[idxB] ?? 0;
        const kIm = im[idxB] ?? 0;
        const vRe = kRe * wRe - kIm * wIm;
        const vIm = kRe * wIm + kIm * wRe;
        re[idxA] = uRe + vRe;
        im[idxA] = uIm + vIm;
        re[idxB] = uRe - vRe;
        im[idxB] = uIm - vIm;
      }
    }
  }
}

export function computeStereoMagnitudeSpectra(
  plan: FftPlan,
  left: Float32Array,
  right: Float32Array,
  offset: number,
  magL: Float64Array,
  magR: Float64Array,
): void {
  const { size: n, re, im, window } = plan;
  const len = left.length;
  for (let i = 0; i < n; i++) {
    const idx = offset + i;
    const w = window[i] ?? 0;
    if (idx >= 0 && idx < len) {
      re[i] = (left[idx] ?? 0) * w;
      im[i] = (right[idx] ?? 0) * w;
    } else {
      re[i] = 0;
      im[i] = 0;
    }
  }

  runFftInPlace(plan);

  const half = n >> 1;
  magL[0] = Math.abs(re[0] ?? 0);
  magR[0] = Math.abs(im[0] ?? 0);
  for (let k = 1; k < half; k++) {
    const nk = n - k;
    const rk = re[k] ?? 0;
    const ik = im[k] ?? 0;
    const rnk = re[nk] ?? 0;
    const ink = im[nk] ?? 0;
    const lRe = 0.5 * (rk + rnk);
    const lIm = 0.5 * (ik - ink);
    const rRe = 0.5 * (ik + ink);
    const rIm = -0.5 * (rk - rnk);
    magL[k] = Math.hypot(lRe, lIm);
    magR[k] = Math.hypot(rRe, rIm);
  }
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
