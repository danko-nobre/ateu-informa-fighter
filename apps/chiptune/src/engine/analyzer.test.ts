import { describe, expect, it } from "vitest";
import { analyzeAudioToChiptune, createValeDoNiloDemoTrack } from "./analyzer";
import { midiToFreq, snapMidiToScale } from "./fft";
import { createParamsFromPreset } from "./presets";
import { renderChiptunePcm } from "./synth";
import { encodePcm16Wav } from "./wav-encoder";

describe("chiptune analyzer, PCM synth, and WAV encoder", () => {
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

    const phases: string[] = [];
    const track = analyzeAudioToChiptune(samples, sr, "A4 Sine Test", "chromatic", (p) => {
      phases.push(p.phase);
    });
    const pitchedSteps = track.steps.filter((s) => s.leadMidi !== null);
    expect(pitchedSteps.length).toBeGreaterThan(4);
    expect(pitchedSteps.every((s) => s.leadMidi === 69)).toBe(true);
    expect(phases).toContain("bpm");
    expect(phases).toContain("channels");
    expect(phases).toContain("quantize");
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

  it("synthesizes bounded stereo PCM directly without Web Audio node overhead", () => {
    const demo = createValeDoNiloDemoTrack();
    const params = createParamsFromPreset("arcade16", demo.durationSec);
    const progressPoints: number[] = [];
    const pcm = renderChiptunePcm(demo, params, null, null, 44100, (ratio) => {
      progressPoints.push(ratio);
    });

    expect(pcm.sampleRate).toBe(44100);
    expect(pcm.left.length).toBeGreaterThan(44100 * 10);
    expect(pcm.right.length).toBe(pcm.left.length);
    expect(progressPoints[0]).toBe(0);
    expect(progressPoints[progressPoints.length - 1]).toBe(1);

    let peak = 0;
    for (let i = 0; i < pcm.left.length; i += 32) {
      peak = Math.max(peak, Math.abs(pcm.left[i] ?? 0), Math.abs(pcm.right[i] ?? 0));
    }
    expect(peak).toBeGreaterThan(0.15);
    expect(peak).toBeLessThanOrEqual(1);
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
});
