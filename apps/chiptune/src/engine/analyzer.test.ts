import { describe, expect, it } from "vitest";
import {
  analyzeAudioToChiptune,
  analyzeAudioToChiptuneAsync,
  createValeDoNiloDemoTrack,
} from "./analyzer";
import { midiToFreq, snapMidiToScale } from "./fft";
import { encodePcm16Wav } from "./wav-encoder";

describe("chiptune analyzer and WAV encoder", () => {
  it("extracts pitched lead notes from a synthetic 440 Hz A4 melody", () => {
    const sr = 22050;
    const durationSec = 2;
    const samples = new Float32Array(sr * durationSec);
    const freq = midiToFreq(69);
    for (let i = 0; i < samples.length; i++) {
      const t = i / sr;
      samples[i] =
        0.5 * Math.sin(2 * Math.PI * freq * t) +
        0.25 * Math.sin(2 * Math.PI * freq * 2 * t) +
        0.15 * Math.sin(2 * Math.PI * freq * 3 * t);
    }

    const track = analyzeAudioToChiptune(samples, sr, "A4 Sine Test", "chromatic");
    const pitchedSteps = track.steps.filter((s) => s.leadMidi !== null);
    expect(pitchedSteps.length).toBeGreaterThan(4);
    expect(pitchedSteps.every((s) => s.leadMidi === 69)).toBe(true);
  });

  it("snaps out-of-scale notes cleanly into D minor", () => {
    expect(snapMidiToScale(62, 2, "minor")).toBe(62);
    expect(snapMidiToScale(62.8, 2, "minor")).toBe(62);
    expect(snapMidiToScale(63.1, 2, "minor")).toBe(64);
    expect(snapMidiToScale(64, 2, "minor")).toBe(64);
  });

  it("generates a valid 154 BPM Vale do Nilo demo track", () => {
    const demo = createValeDoNiloDemoTrack();
    expect(demo.bpm).toBe(154);
    expect(demo.steps.length).toBe(128);
    expect(demo.key.mode).toBe("phrygian");
  });

  it("encodes a valid RIFF/WAVE 16-bit PCM header and payload", () => {
    const left = new Float32Array([0, 0.5, -0.5, 1]);
    const right = new Float32Array([0, -0.5, 0.5, -1]);
    const wav = encodePcm16Wav([left, right], 44100);
    expect(wav.byteLength).toBe(44 + 4 * 2 * 2);
    const header = String.fromCharCode(wav[0] ?? 0, wav[1] ?? 0, wav[2] ?? 0, wav[3] ?? 0);
    const waveTag = String.fromCharCode(wav[8] ?? 0, wav[9] ?? 0, wav[10] ?? 0, wav[11] ?? 0);
    expect(header).toBe("RIFF");
    expect(waveTag).toBe("WAVE");
  });

  it("reports progress phases and matches sync output in async analysis", async () => {
    const sr = 22050;
    const samples = new Float32Array(sr);
    const freq = midiToFreq(62);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = 0.5 * Math.sin((2 * Math.PI * freq * i) / sr);
    }

    const phases: string[] = [];
    const asyncTrack = await analyzeAudioToChiptuneAsync(samples, sr, "Async Test", "auto", (p) => {
      phases.push(p.phase);
    });
    const syncTrack = analyzeAudioToChiptune(samples, sr, "Async Test", "auto");

    expect(phases).toContain("bpm");
    expect(phases).toContain("channels");
    expect(phases).toContain("quantize");
    expect(asyncTrack).toEqual(syncTrack);
  });
});
