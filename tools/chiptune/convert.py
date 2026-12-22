from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

import librosa
import mido
import numpy as np
import soundfile as sf
from scipy.signal import butter, medfilt, sosfilt

ANALYSIS_SR = 22050
ANALYSIS_HOP = 256
HOP_SEC = ANALYSIS_HOP / ANALYSIS_SR
RENDER_SR = 44100

MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NOTE_NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
NES_TRIANGLE = (
    np.array(
        [
            15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0,
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
        ],
        dtype=np.float64,
    )
    / 7.5
    - 1.0
)


@dataclass(frozen=True)
class NoteEvent:
    start: float
    end: float
    midi: int
    velocity: float


@dataclass(frozen=True)
class ChordEvent:
    start: float
    end: float
    notes: tuple[int, int, int]
    velocity: float


@dataclass(frozen=True)
class DrumHit:
    time: float
    velocity: float


@dataclass(frozen=True)
class SimplifiedScore:
    bpm: float
    duration: float
    key_root: int
    key_mode: str
    lead: list[NoteEvent]
    chords: list[ChordEvent]
    bass: list[NoteEvent]
    kicks: list[DrumHit]
    snares: list[DrumHit]
    hats: list[DrumHit]


def detect_key(chroma_mean: np.ndarray) -> tuple[int, str, tuple[int, ...]]:
    best_root = 0
    best_mode = "minor"
    best_score = -1e9
    for root in range(12):
        rolled = np.roll(chroma_mean, -root)
        norm_r = float(np.linalg.norm(rolled))
        for mode, profile in (("major", MAJOR_PROFILE), ("minor", MINOR_PROFILE)):
            denom = norm_r * float(np.linalg.norm(profile)) + 1e-9
            score = float(np.dot(rolled, profile)) / denom
            if score > best_score:
                best_score = score
                best_root = root
                best_mode = mode
    intervals = (0, 2, 4, 5, 7, 9, 11) if best_mode == "major" else (0, 2, 3, 5, 7, 8, 10)
    return best_root, best_mode, intervals


def snap_midi_to_scale(midi_val: float, key_root: int, intervals: tuple[int, ...]) -> int:
    rounded = int(round(midi_val))
    best = rounded
    best_dist = 99.0
    for delta in (-1, 0, 1):
        candidate = rounded + delta
        if ((candidate - key_root) % 12) in intervals:
            dist = abs(candidate - midi_val)
            if dist < best_dist:
                best_dist = dist
                best = candidate
    return best


def extract_monophonic_notes(
    signal: np.ndarray,
    fmin_note: str,
    fmax_note: str,
    min_dur_sec: float,
    rms_percentile_scale: float,
    key_root: int,
    intervals: tuple[int, ...],
    retrigger_onsets: bool = True,
) -> list[NoteEvent]:
    f0, _, voiced_prob = librosa.pyin(
        signal,
        fmin=librosa.note_to_hz(fmin_note),
        fmax=librosa.note_to_hz(fmax_note),
        sr=ANALYSIS_SR,
        hop_length=ANALYSIS_HOP,
        fill_na=np.nan,
    )
    rms = librosa.feature.rms(y=signal, hop_length=ANALYSIS_HOP)[0]
    n_frames = min(len(f0), len(rms))
    f0 = f0[:n_frames]
    voiced_prob = voiced_prob[:n_frames]
    rms = rms[:n_frames]

    active_rms = rms[rms > 1e-5]
    rms_thresh = float(np.percentile(active_rms, 30)) * rms_percentile_scale if active_rms.size > 0 else 0.01
    valid = (~np.isnan(f0)) & (voiced_prob > 0.25) & (rms > rms_thresh)

    raw_midi = np.zeros(n_frames, dtype=np.float64)
    raw_midi[valid] = librosa.hz_to_midi(f0[valid])
    midi_frames = np.full(n_frames, -1, dtype=np.int32)

    idx = 0
    while idx < n_frames:
        if not valid[idx]:
            idx += 1
            continue
        end = idx
        while end < n_frames and valid[end]:
            end += 1
        segment = raw_midi[idx:end]
        kernel = min(9, len(segment) if len(segment) % 2 == 1 else max(1, len(segment) - 1))
        if kernel >= 3:
            segment = medfilt(segment, kernel_size=kernel)
        for pos in range(idx, end):
            midi_frames[pos] = snap_midi_to_scale(float(segment[pos - idx]), key_root, intervals)
        idx = end

    for pos in range(1, n_frames - 3):
        if midi_frames[pos] == -1 and midi_frames[pos - 1] != -1:
            for gap in range(1, 4):
                if pos + gap < n_frames and midi_frames[pos + gap] == midi_frames[pos - 1]:
                    midi_frames[pos : pos + gap] = midi_frames[pos - 1]
                    break

    onset_frames: set[int] = set()
    if retrigger_onsets:
        detected = librosa.onset.onset_detect(
            y=signal, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP, backtrack=False, delta=0.14, wait=10
        )
        onset_frames = {int(x) for x in detected}

    events: list[NoteEvent] = []
    max_rms = float(np.max(rms)) + 1e-6
    pos = 0
    while pos < n_frames:
        midi_note = int(midi_frames[pos])
        if midi_note < 0:
            pos += 1
            continue
        end = pos + 1
        while end < n_frames and int(midi_frames[end]) == midi_note:
            if retrigger_onsets and end in onset_frames and (end - pos) * HOP_SEC >= 0.12:
                break
            end += 1
        dur = (end - pos) * HOP_SEC
        if dur >= min_dur_sec:
            vel = float(np.clip(np.mean(rms[pos:end]) / (max_rms * 0.55), 0.35, 1.0))
            events.append(NoteEvent(pos * HOP_SEC, end * HOP_SEC, midi_note, vel))
        pos = end
    return events


def extract_simplified_chords(
    other: np.ndarray,
    bpm: float,
    duration: float,
    key_root: int,
    intervals: tuple[int, ...],
) -> list[ChordEvent]:
    catalog: list[tuple[int, int, int]] = []
    for root in range(12):
        catalog.append((root, (root + 4) % 12, (root + 7) % 12))
        catalog.append((root, (root + 3) % 12, (root + 7) % 12))

    chroma = librosa.feature.chroma_cqt(y=other, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP)
    rms = librosa.feature.rms(y=other, hop_length=ANALYSIS_HOP)[0]
    avg_rms = float(np.mean(rms)) + 1e-6
    half_bar = (60.0 / bpm) * 2.0

    chords: list[ChordEvent] = []
    cur_t = 0.0
    while cur_t < duration - 0.1:
        end_t = min(duration, cur_t + half_bar)
        f0 = int(cur_t / HOP_SEC)
        f1 = min(chroma.shape[1], int(end_t / HOP_SEC))
        if f1 <= f0:
            break
        seg_rms = float(np.mean(rms[f0:f1]))
        if seg_rms > avg_rms * 0.25:
            vec = chroma[:, f0:f1].mean(axis=1)
            total = float(vec.sum()) + 1e-9
            best_triad = catalog[0]
            best_score = -1e9
            for triad in catalog:
                fit = (vec[triad[0]] * 1.35 + vec[triad[1]] + vec[triad[2]] * 1.1) / total
                diatonic = sum(1 for n in triad if ((n - key_root) % 12) in intervals)
                bonus = 0.16 if diatonic == 3 else (0.0 if diatonic == 2 else -0.18)
                if fit + bonus > best_score:
                    best_score = fit + bonus
                    best_triad = triad
            voiced = (48 + best_triad[0], 48 + best_triad[1], 48 + best_triad[2])
            vel = float(np.clip(seg_rms / (avg_rms * 1.6), 0.3, 0.9))
            chords.append(ChordEvent(cur_t, end_t - 0.03, voiced, vel))
        cur_t = end_t
    return chords


def detect_drum_hits(signal: np.ndarray, delta: float, wait_frames: int) -> list[DrumHit]:
    env = librosa.onset.onset_strength(y=signal, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP)
    frames = librosa.onset.onset_detect(
        onset_envelope=env, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP, delta=delta, wait=wait_frames
    )
    max_e = float(np.max(env)) + 1e-6
    return [
        DrumHit(float(f * HOP_SEC), float(np.clip(env[f] / (max_e * 0.65), 0.3, 1.0)))
        for f in frames
    ]


def separate_stems(input_audio: Path, work_dir: Path, model: str) -> Path:
    wav_44k = work_dir / "source_44k.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(input_audio), "-ar", "44100", "-ac", "2", str(wav_44k)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    demucs_out = work_dir / "demucs_out"
    subprocess.run(
        [sys.executable, "-m", "demucs", "-n", model, "-o", str(demucs_out), str(wav_44k)],
        check=True,
    )
    return demucs_out / model / "source_44k"


def analyze_stems(stem_dir: Path) -> SimplifiedScore:
    vocals, _ = librosa.load(stem_dir / "vocals.wav", sr=ANALYSIS_SR, mono=True)
    bass, _ = librosa.load(stem_dir / "bass.wav", sr=ANALYSIS_SR, mono=True)
    other, _ = librosa.load(stem_dir / "other.wav", sr=ANALYSIS_SR, mono=True)
    drums, _ = librosa.load(stem_dir / "drums.wav", sr=ANALYSIS_SR, mono=True)
    duration = len(vocals) / ANALYSIS_SR

    tempo_arr, _ = librosa.beat.beat_track(y=drums, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP)
    bpm = float(np.atleast_1d(tempo_arr)[0])
    if bpm < 95:
        bpm *= 2.0
    elif bpm > 185:
        bpm /= 2.0

    chroma_harm = librosa.feature.chroma_cqt(y=other + bass, sr=ANALYSIS_SR, hop_length=ANALYSIS_HOP)
    key_root, key_mode, intervals = detect_key(chroma_harm.mean(axis=1))

    vocal_notes = extract_monophonic_notes(vocals, "C3", "C6", 0.085, 0.75, key_root, intervals)
    solo_candidates = extract_monophonic_notes(other, "C4", "E6", 0.09, 0.65, key_root, intervals)

    lead_notes = list(vocal_notes)
    for ev in solo_candidates:
        overlaps_vocal = any(
            not (ev.end < v.start - 0.15 or ev.start > v.end + 0.15) for v in vocal_notes
        )
        if not overlaps_vocal:
            lead_notes.append(NoteEvent(ev.start, ev.end, ev.midi, ev.velocity * 0.9))
    lead_notes.sort(key=lambda n: n.start)

    bass_notes = extract_monophonic_notes(bass, "E1", "G3", 0.09, 0.60, key_root, intervals)
    chords = extract_simplified_chords(other, bpm, duration, key_root, intervals)

    d_kick = sosfilt(butter(4, [35, 130], btype="bandpass", fs=ANALYSIS_SR, output="sos"), drums)
    d_snare = sosfilt(butter(4, [1200, 4200], btype="bandpass", fs=ANALYSIS_SR, output="sos"), drums)
    d_hat = sosfilt(butter(4, 6500, btype="highpass", fs=ANALYSIS_SR, output="sos"), drums)

    kicks = detect_drum_hits(d_kick, 0.12, 10)
    snares = detect_drum_hits(d_snare, 0.15, 12)
    hats = detect_drum_hits(d_hat, 0.14, 6)

    return SimplifiedScore(
        bpm=bpm,
        duration=duration,
        key_root=key_root,
        key_mode=key_mode,
        lead=lead_notes,
        chords=chords,
        bass=bass_notes,
        kicks=kicks,
        snares=snares,
        hats=hats,
    )


def write_midi(score: SimplifiedScore, out_path: Path) -> None:
    midi_file = mido.MidiFile(ticks_per_beat=480)
    tempo_us = mido.bpm2tempo(score.bpm)

    def sec_to_ticks(sec: float) -> int:
        return max(0, int(round((sec / (60.0 / score.bpm)) * 480)))

    def append_track(name: str, channel: int, program: int, notes: list[NoteEvent]) -> None:
        track = mido.MidiTrack()
        track.append(mido.MetaMessage("track_name", name=name, time=0))
        if channel == 0:
            track.append(mido.MetaMessage("set_tempo", tempo=tempo_us, time=0))
        if channel != 9:
            track.append(mido.Message("program_change", channel=channel, program=program, time=0))
        raw: list[tuple[int, int, mido.Message]] = []
        for ev in notes:
            vel = max(1, min(127, int(round(ev.velocity * 115))))
            raw.append((sec_to_ticks(ev.start), 1, mido.Message("note_on", channel=channel, note=ev.midi, velocity=vel)))
            raw.append((sec_to_ticks(ev.end), 0, mido.Message("note_off", channel=channel, note=ev.midi, velocity=0)))
        raw.sort(key=lambda item: (item[0], item[1]))
        cursor = 0
        for tick, _, msg in raw:
            track.append(msg.copy(time=max(0, tick - cursor)))
            cursor = tick
        track.append(mido.MetaMessage("end_of_track", time=0))
        midi_file.tracks.append(track)

    append_track("Lead (Vocals + Solo)", 0, 80, score.lead)
    chord_notes = [NoteEvent(c.start, c.end, m, c.velocity) for c in score.chords for m in c.notes]
    append_track("Harmony (Chords)", 1, 81, chord_notes)
    append_track("Bass", 2, 38, score.bass)
    drum_notes = (
        [NoteEvent(h.time, h.time + 0.08, 36, h.velocity) for h in score.kicks]
        + [NoteEvent(h.time, h.time + 0.08, 38, h.velocity) for h in score.snares]
        + [NoteEvent(h.time, h.time + 0.04, 42, h.velocity) for h in score.hats]
    )
    append_track("Drums", 9, 0, drum_notes)
    midi_file.save(out_path)


def render_score(score: SimplifiedScore, style: str, start_sec: float, end_sec: float) -> np.ndarray:
    start = max(0.0, start_sec)
    end = min(score.duration, end_sec) if end_sec > start else score.duration
    n = max(1, int((end - start) * RENDER_SR))
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)
    is_16bit = style == "16bit"

    for ev in score.lead:
        if ev.end < start or ev.start > end:
            continue
        i0 = max(0, int((ev.start - start) * RENDER_SR))
        i1 = min(n, int((ev.end - start) * RENDER_SR))
        if i1 <= i0 + 8:
            continue
        t = np.arange(i1 - i0) / RENDER_SR
        f0 = 440.0 * (2.0 ** ((ev.midi - 69) / 12.0))
        vib = np.where(
            t > 0.12,
            np.sin(2.0 * np.pi * 5.6 * t) * 0.007 * np.minimum(1.0, (t - 0.12) * 6.0),
            0.0,
        )
        phase = np.cumsum((f0 * (1.0 + vib)) / RENDER_SR)
        pw = np.where((phase % 1.0) < 0.25, 1.0, -1.0)
        if is_16bit:
            fm_idx = 2.8 * np.exp(-t * 10.0) + 0.9
            fm = np.sin(2.0 * np.pi * phase + np.sin(2.0 * np.pi * phase * 2.0) * fm_idx)
            wave = fm * 0.58 + pw * 0.42
        else:
            wave = pw
        env = np.minimum(1.0, t / 0.010) * (0.78 + 0.22 * np.exp(-t * 7.0))
        rel = int(min(len(t) // 2, 0.028 * RENDER_SR))
        if rel > 0:
            env[-rel:] *= np.linspace(1.0, 0.0, rel)
        sig = wave * env * ev.velocity * 0.34
        left[i0:i1] += sig * 0.95
        right[i0:i1] += sig * 0.90

    chord_l = np.zeros(n, dtype=np.float64)
    chord_r = np.zeros(n, dtype=np.float64)
    for ch in score.chords:
        if ch.end < start or ch.start > end:
            continue
        i0 = max(0, int((ch.start - start) * RENDER_SR))
        i1 = min(n, int((ch.end - start) * RENDER_SR))
        if i1 <= i0 + 8:
            continue
        t = np.arange(i1 - i0) / RENDER_SR
        env = np.minimum(1.0, t / 0.015) * (0.55 + 0.45 * np.exp(-t * 3.0))
        rel = int(min(len(t) // 2, 0.03 * RENDER_SR))
        if rel > 0:
            env[-rel:] *= np.linspace(1.0, 0.0, rel)
        if is_16bit:
            for midi_n in ch.notes:
                f0 = 440.0 * (2.0 ** ((midi_n - 69) / 12.0))
                saw1 = 2.0 * ((f0 * t) % 1.0) - 1.0
                saw2 = 2.0 * ((f0 * 1.005 * t) % 1.0) - 1.0
                chord_l[i0:i1] += (saw1 * 0.6 + saw2 * 0.4) * env * ch.velocity * 0.09
                chord_r[i0:i1] += (saw2 * 0.6 + saw1 * 0.4) * env * ch.velocity * 0.09
        else:
            arp_idx = (np.floor(t * 24.0).astype(np.int64)) % len(ch.notes)
            note_frequencies = np.array([440.0 * (2.0 ** ((m + 12 - 69) / 12.0)) for m in ch.notes])
            phase = np.cumsum(note_frequencies[arp_idx] / RENDER_SR)
            arp = np.where((phase % 1.0) < 0.125, 1.0, -1.0) * env * ch.velocity * 0.16
            chord_l[i0:i1] += arp * 0.7
            chord_r[i0:i1] += arp * 0.95
    sos_clp = butter(2, 2200 if is_16bit else 3600, btype="lowpass", fs=RENDER_SR, output="sos")
    left += sosfilt(sos_clp, chord_l)
    right += sosfilt(sos_clp, chord_r)

    bass_buf = np.zeros(n, dtype=np.float64)
    for ev in score.bass:
        if ev.end < start or ev.start > end:
            continue
        i0 = max(0, int((ev.start - start) * RENDER_SR))
        i1 = min(n, int((ev.end - start) * RENDER_SR))
        if i1 <= i0 + 8:
            continue
        t = np.arange(i1 - i0) / RENDER_SR
        f0 = 440.0 * (2.0 ** ((ev.midi - 69) / 12.0))
        phase = f0 * t
        if is_16bit:
            fm_idx = 3.2 * np.exp(-t * 22.0) + 0.6
            wave = np.sin(2.0 * np.pi * phase + np.sin(2.0 * np.pi * phase * 2.0) * fm_idx)
        else:
            wave = NES_TRIANGLE[(np.floor((phase % 1.0) * 32.0).astype(np.int64)) & 31]
        env = np.minimum(1.0, t / 0.005) * (0.65 + 0.35 * np.exp(-t * 5.0))
        rel = int(min(len(t) // 2, 0.02 * RENDER_SR))
        if rel > 0:
            env[-rel:] *= np.linspace(1.0, 0.0, rel)
        bass_buf[i0:i1] += wave * env * ev.velocity * (0.38 if is_16bit else 0.46)
    sos_blp = butter(2, 1100 if is_16bit else 560, btype="lowpass", fs=RENDER_SR, output="sos")
    bass_filtered = sosfilt(sos_blp, bass_buf)
    left += bass_filtered
    right += bass_filtered

    rng = np.random.default_rng(42)
    sos_sn = butter(2, [1300, 3200], btype="bandpass", fs=RENDER_SR, output="sos")
    sos_hh = butter(2, 7000, btype="highpass", fs=RENDER_SR, output="sos")

    for hit in score.kicks:
        if hit.time < start or hit.time >= end:
            continue
        i0 = int((hit.time - start) * RENDER_SR)
        ln = min(n - i0, int(0.12 * RENDER_SR))
        t = np.arange(ln) / RENDER_SR
        ph = np.cumsum((44.0 + 140.0 * np.exp(-t * 48.0)) / RENDER_SR)
        sig = np.sin(2.0 * np.pi * ph) * np.exp(-t * 28.0) * hit.velocity * 0.42
        left[i0 : i0 + ln] += sig
        right[i0 : i0 + ln] += sig

    for hit in score.snares:
        if hit.time < start or hit.time >= end:
            continue
        i0 = int((hit.time - start) * RENDER_SR)
        ln = min(n - i0, int(0.13 * RENDER_SR))
        t = np.arange(ln) / RENDER_SR
        noise = sosfilt(sos_sn, rng.choice([-1.0, 1.0], size=ln))
        body = np.sin(2.0 * np.pi * 200.0 * t) * np.exp(-t * 35.0) * 0.45
        sig = (body + noise * np.exp(-t * 19.0) * 0.85) * hit.velocity * 0.34
        left[i0 : i0 + ln] += sig
        right[i0 : i0 + ln] += sig

    for hit in score.hats:
        if hit.time < start or hit.time >= end:
            continue
        i0 = int((hit.time - start) * RENDER_SR)
        ln = min(n - i0, int(0.032 * RENDER_SR))
        t = np.arange(ln) / RENDER_SR
        noise = sosfilt(sos_hh, rng.choice([-1.0, 1.0], size=ln))
        sig = noise * np.exp(-t * 100.0) * hit.velocity * 0.14
        left[i0 : i0 + ln] += sig
        right[i0 : i0 + ln] += sig

    if is_16bit:
        d_l = int(0.12 * RENDER_SR)
        d_r = int(0.165 * RENDER_SR)
        if n > max(d_l, d_r):
            left[d_l:] += right[:-d_l] * 0.13
            right[d_r:] += left[:-d_r] * 0.13

    sos_lp = butter(2, 6200, btype="lowpass", fs=RENDER_SR, output="sos")
    left = np.tanh(sosfilt(sos_lp, left) * 1.15) * 0.94
    right = np.tanh(sosfilt(sos_lp, right) * 1.15) * 0.94

    fade = min(int(0.015 * RENDER_SR), n // 4)
    if fade > 0:
        ramp = np.linspace(0.0, 1.0, fade)
        left[:fade] *= ramp
        right[:fade] *= ramp
        left[-fade:] *= ramp[::-1]
        right[-fade:] *= ramp[::-1]

    return np.stack([left, right], axis=1)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Separa stems com Demucs, converte voz isolada em notas e gera MIDI + trilha 16-bit/8-bit."
    )
    parser.add_argument("input", type=Path, help="Arquivo de áudio (.mp3, .m4a, .wav, .ogg)")
    parser.add_argument("-o", "--out-dir", type=Path, default=Path("out"), help="Pasta de saída")
    parser.add_argument("--style", choices=("16bit", "8bit"), default="16bit", help="Estilo do sintetizador")
    parser.add_argument("--model", default="htdemucs", help="Modelo Demucs (padrão: htdemucs)")
    parser.add_argument("--start", type=float, default=0.0, help="Início do recorte em segundos")
    parser.add_argument("--end", type=float, default=0.0, help="Fim do recorte em segundos (0 = música inteira)")
    parser.add_argument("--keep-stems", action="store_true", help="Salva os 4 stems WAV do Demucs na saída")
    parser.add_argument("--stems-dir", type=Path, default=None, help="Reusa stems já separados pelo Demucs")
    args = parser.parse_args()

    input_path: Path = args.input.resolve()
    if not input_path.exists():
        raise SystemExit(f"Arquivo não encontrado: {input_path}")

    args.out_dir.mkdir(parents=True, exist_ok=True)
    stem_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in input_path.stem).strip("_").lower()

    with tempfile.TemporaryDirectory(prefix="aif_chiptune_") as tmp:
        work_dir = Path(tmp)
        if args.stems_dir:
            stem_dir = args.stems_dir.resolve()
        else:
            print(f"[1/4] Separando stems com Demucs ({args.model})...")
            stem_dir = separate_stems(input_path, work_dir, args.model)
            if args.keep_stems:
                target_stems = args.out_dir / f"{stem_name}_stems"
                if target_stems.exists():
                    shutil.rmtree(target_stems)
                shutil.copytree(stem_dir, target_stems)

        print("[2/4] Extraindo melodia da voz isolada, baixo, acordes e bateria...")
        score = analyze_stems(stem_dir)
        key_label = f"{NOTE_NAMES[score.key_root]} {'Maior' if score.key_mode == 'major' else 'Menor'}"
        print(
            f"      BPM={score.bpm:.1f} | Tom={key_label} | "
            f"Lead={len(score.lead)} notas | Acordes={len(score.chords)} | "
            f"Baixo={len(score.bass)} notas | Bateria={len(score.kicks)}/{len(score.snares)}/{len(score.hats)}"
        )

        midi_out = args.out_dir / f"{stem_name}_simplified.mid"
        print(f"[3/4] Salvando MIDI multi-trilha simplificado em {midi_out}...")
        write_midi(score, midi_out)

        print(f"[4/4] Renderizando áudio {args.style}...")
        stereo = render_score(score, args.style, args.start, args.end)
        wav_out = args.out_dir / f"{stem_name}_{args.style}.wav"
        mp3_out = args.out_dir / f"{stem_name}_{args.style}.mp3"
        sf.write(wav_out, stereo, RENDER_SR, subtype="PCM_16")
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(wav_out), "-b:a", "192k", str(mp3_out)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        os.remove(wav_out)
        print(f"Pronto!\n  MIDI: {midi_out}\n  MP3:  {mp3_out}")


if __name__ == "__main__":
    main()
