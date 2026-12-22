import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { analyzeAudioToChiptune, createValeDoNiloDemoTrack } from "../engine/analyzer";
import { createStudioPlayer } from "../engine/player";
import { CHIPTUNE_PRESETS, createParamsFromPreset } from "../engine/presets";
import { renderChiptuneBuffer } from "../engine/synth";
import type {
  BassWaveMode,
  ChannelMutes,
  ChannelVolumes,
  ChiptuneParams,
  ChiptunePresetId,
  ChiptuneTrack,
  DutyCycle,
  ScaleMode,
} from "../engine/types";
import { audioBufferToWavBlob } from "../engine/wav-encoder";
import { VisualizerCanvas } from "./VisualizerCanvas";

const BAND_LABELS = ["<150Hz", "150-400", "400-1.2k", "1.2-3.5k", "3.5-7k", "7k+"] as const;
const DUTY_OPTIONS: readonly { readonly value: DutyCycle; readonly label: string }[] = [
  { value: 0.125, label: "12.5%" },
  { value: 0.25, label: "25%" },
  { value: 0.5, label: "50%" },
];
const BASS_OPTIONS: readonly { readonly value: BassWaveMode; readonly label: string }[] = [
  { value: "triangle4bit", label: "Tri 4-bit" },
  { value: "saw", label: "Saw" },
  { value: "square", label: "Square" },
];
const SCALE_OPTIONS: readonly { readonly value: ScaleMode; readonly label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "minor", label: "Menor" },
  { value: "major", label: "Maior" },
  { value: "phrygian", label: "Frígio" },
  { value: "chromatic", label: "Cromática" },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function mixToMono(buffer: AudioBuffer): Float32Array {
  const len = buffer.length;
  const out = new Float32Array(len);
  const channels = buffer.numberOfChannels;
  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      out[i] = (out[i] ?? 0) + (data[i] ?? 0) / channels;
    }
  }
  return out;
}

export function App() {
  const player = createStudioPlayer();
  let fileInputRef: HTMLInputElement | undefined;
  let originalBuffer: AudioBuffer | null = null;
  let chiptuneBuffer: AudioBuffer | null = null;
  let originalMono: Float32Array | null = null;
  let originalSampleRate = 44100;

  const [track, setTrack] = createSignal<ChiptuneTrack | null>(null);
  const [params, setParams] = createSignal<ChiptuneParams>(createParamsFromPreset("arcade16", 30));
  const [sourceMode, setSourceMode] = createSignal<"chiptune" | "original">("chiptune");
  const [playing, setPlaying] = createSignal(false);
  const [loopEnabled, setLoopEnabled] = createSignal(true);
  const [busy, setBusy] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  const [status, setStatus] = createSignal(
    "Carregue uma música (.mp3, .m4a, .wav) ou rode o riff demo.",
  );
  const [currentTime, setCurrentTime] = createSignal(0);
  const [duration, setDuration] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);

  onMount(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(player.getCurrentTime());
      setDuration(player.getDuration());
      setPlaying(player.isPlaying());
    }, 80);
    onCleanup(() => {
      window.clearInterval(timer);
      player.dispose();
    });
    void loadDemoRiff();
  });

  async function renderCurrent(
    nextTrack: ChiptuneTrack,
    nextParams: ChiptuneParams,
    autoPlay = false,
  ): Promise<void> {
    setBusy(true);
    setStatus("Sintetizando 4 canais chiptune (Lead • Arp • Bass • Drums)...");
    try {
      const rendered = await renderChiptuneBuffer(nextTrack, nextParams, originalBuffer);
      chiptuneBuffer = rendered;
      setDirty(false);
      if (sourceMode() === "chiptune") {
        player.setBuffer(rendered, autoPlay);
      }
      setDuration(rendered.duration);
      setStatus(
        `Pronto! ${nextTrack.bpm} BPM • Tom ${nextTrack.key.label} • ${nextTrack.steps.length} steps sintetizados.`,
      );
      if (autoPlay) {
        player.play();
        setPlaying(true);
      }
    } catch (err) {
      setStatus(`Erro na síntese: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  async function loadDemoRiff(): Promise<void> {
    player.pause();
    originalBuffer = null;
    originalMono = null;
    setSourceMode("chiptune");
    const demo = createValeDoNiloDemoTrack();
    const nextParams = createParamsFromPreset("arcade16", demo.durationSec);
    setTrack(demo);
    setParams(nextParams);
    await renderCurrent(demo, nextParams, false);
  }

  async function handleFile(file: File): Promise<void> {
    player.pause();
    setBusy(true);
    setStatus(`Decodificando "${file.name}" e analisando BPM, escala e 4 canais...`);
    try {
      const raw = await file.arrayBuffer();
      const decoded = await player.decodeAudio(raw);
      originalBuffer = decoded;
      originalMono = mixToMono(decoded);
      originalSampleRate = decoded.sampleRate;

      const analyzed = analyzeAudioToChiptune(
        originalMono,
        originalSampleRate,
        file.name.replace(/\.[^.]+$/, ""),
        params().scaleMode,
      );
      const nextParams: ChiptuneParams = {
        ...params(),
        loopStartSec: 0,
        loopEndSec: Math.round(analyzed.durationSec * 10) / 10,
      };
      setTrack(analyzed);
      setParams(nextParams);
      setSourceMode("chiptune");
      await renderCurrent(analyzed, nextParams, true);
    } catch (err) {
      setStatus(
        `Não foi possível ler o áudio: ${err instanceof Error ? err.message : String(err)}`,
      );
      setBusy(false);
    }
  }

  function applyPreset(presetId: ChiptunePresetId): void {
    const t = track();
    const base = createParamsFromPreset(presetId, t?.durationSec ?? 30);
    const next: ChiptuneParams = {
      ...base,
      loopStartSec: params().loopStartSec,
      loopEndSec: Math.min(params().loopEndSec, t?.durationSec ?? base.loopEndSec),
    };
    setParams(next);
    setDirty(true);
    if (t) {
      void renderCurrent(t, next, false);
    }
  }

  function patchParams(patch: Partial<ChiptuneParams>): void {
    setParams((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  }

  function patchVolume(channel: keyof ChannelVolumes, value: number): void {
    setParams((prev) => ({
      ...prev,
      volumes: { ...prev.volumes, [channel]: value },
    }));
    setDirty(true);
  }

  function toggleMute(channel: keyof ChannelMutes): void {
    setParams((prev) => ({
      ...prev,
      mutes: { ...prev.mutes, [channel]: !prev.mutes[channel] },
    }));
    setDirty(true);
  }

  async function reRender(): Promise<void> {
    const t = track();
    if (!t) return;
    let activeTrack = t;
    if (originalMono) {
      activeTrack = analyzeAudioToChiptune(
        originalMono,
        originalSampleRate,
        t.title,
        params().scaleMode,
      );
      setTrack(activeTrack);
    }
    await renderCurrent(activeTrack, params(), false);
  }

  function switchSource(mode: "chiptune" | "original"): void {
    if (mode === "original" && !originalBuffer) return;
    setSourceMode(mode);
    player.setBuffer(mode === "chiptune" ? chiptuneBuffer : originalBuffer, false);
  }

  function togglePlay(): void {
    if (player.isPlaying()) {
      player.pause();
      setPlaying(false);
    } else {
      player.play();
      setPlaying(true);
    }
  }

  function toggleLoop(): void {
    const next = !loopEnabled();
    setLoopEnabled(next);
    player.setLoop(next);
  }

  function exportWav(): void {
    const t = track();
    if (!chiptuneBuffer || !t) return;
    const blob = audioBufferToWavBlob(chiptuneBuffer);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${t.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_chiptune.wav`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPatternJson(): void {
    const t = track();
    if (!t) return;
    const blob = new Blob([JSON.stringify({ track: t, params: params() }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${t.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_pattern.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const channelRows: readonly {
    readonly key: keyof ChannelVolumes;
    readonly label: string;
    readonly color: string;
  }[] = [
    { key: "lead", label: "CH1 • LEAD (PULSO)", color: "#facc15" },
    { key: "arp", label: "CH2 • ARPEJO", color: "#22d3ee" },
    { key: "bass", label: "CH3 • BAIXO", color: "#c084fc" },
    { key: "drums", label: "CH4 • BATERIA LFSR", color: "#ef4444" },
  ];

  return (
    <div class="min-h-screen bg-[#090b10] text-slate-100 p-3 sm:p-5">
      <div class="max-w-7xl mx-auto space-y-4">
        <header class="arcade-panel arcade-panel-accent px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-display text-[11px] font-black uppercase tracking-[0.22em] text-amber-400">
              ATEU INFORMA FIGHTER II • AUDIO TOOL
            </div>
            <h1 class="font-display text-xl sm:text-2xl font-black italic tracking-wide text-white">
              CHIPTUNE STUDIO 8-BIT / 16-BIT
            </h1>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.m4a,.mp3,.wav,.ogg"
              class="hidden"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                if (file) void handleFile(file);
                e.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef?.click()}
              class="arcade-btn-frame is-active px-4 py-2 text-xs"
            >
              CARREGAR MÚSICA
            </button>
            <button
              type="button"
              onClick={() => void loadDemoRiff()}
              class="arcade-btn-frame px-3.5 py-2 text-xs"
            >
              RIFF DEMO (154 BPM)
            </button>
            <a href="../" class="arcade-btn-frame px-3 py-2 text-xs">
              VOLTAR AO JOGO
            </a>
          </div>
        </header>

        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4 items-start">
          <div class="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) void handleFile(file);
              }}
              class="arcade-panel p-4 space-y-3"
              classList={{ "arcade-panel-accent": dragging() }}
            >
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-2">
                <div class="min-w-0">
                  <div class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
                    {track()?.title ?? "Nenhuma faixa"}
                  </div>
                  <div class="text-[11px] font-mono text-slate-400">{status()}</div>
                </div>
                <Show when={track()}>
                  {(t) => (
                    <div class="flex items-center gap-2 font-mono text-[11px]">
                      <span class="px-2 py-0.5 bg-[#0b0e16] border border-amber-400/50 text-amber-300">
                        {Math.round(t().bpm * params().tempoScale)} BPM
                      </span>
                      <span class="px-2 py-0.5 bg-[#0b0e16] border border-cyan-400/50 text-cyan-300">
                        {t().key.label}
                      </span>
                    </div>
                  )}
                </Show>
              </div>

              <VisualizerCanvas
                player={player}
                track={track()}
                loopStartSec={params().loopStartSec}
                tempoScale={params().tempoScale}
                sourceMode={sourceMode()}
              />

              <div class="space-y-2">
                <div class="flex items-center gap-2.5">
                  <span class="font-mono text-[11px] text-amber-300 w-10">
                    {formatTime(currentTime())}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, duration())}
                    step={0.1}
                    value={currentTime()}
                    onInput={(e) => player.seek(Number(e.currentTarget.value))}
                    class="arcade-range flex-1"
                  />
                  <span class="font-mono text-[11px] text-slate-400 w-10 text-right">
                    {formatTime(duration())}
                  </span>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      disabled={busy()}
                      onClick={togglePlay}
                      class="arcade-btn-frame is-active px-4 py-1.5 text-xs"
                    >
                      {playing() ? "PAUSAR" : "TOCAR"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        player.pause();
                        player.seek(0);
                        setPlaying(false);
                      }}
                      class="arcade-btn-frame px-3 py-1.5 text-xs"
                    >
                      PARAR
                    </button>
                    <button
                      type="button"
                      onClick={toggleLoop}
                      class="arcade-btn-frame px-3 py-1.5 text-xs"
                      classList={{ "is-cyan": loopEnabled() }}
                    >
                      LOOP: {loopEnabled() ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => switchSource("chiptune")}
                      class="arcade-btn-frame px-3 py-1.5 text-[11px]"
                      classList={{ "is-cyan": sourceMode() === "chiptune" }}
                    >
                      CHIPTUNE
                    </button>
                    <button
                      type="button"
                      disabled={!originalBuffer}
                      onClick={() => switchSource("original")}
                      class="arcade-btn-frame px-3 py-1.5 text-[11px]"
                      classList={{ "is-active": sourceMode() === "original" }}
                    >
                      ORIGINAL
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div class="arcade-panel p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5">
                <span class="font-display text-xs font-black uppercase tracking-[0.16em] text-amber-400">
                  ASSINATURA ESPECTRAL & EXPORTAÇÃO
                </span>
                <span class="text-[10px] font-mono text-slate-400">
                  PRONTO PARA apps/game/public/audio/music/
                </span>
              </div>

              <Show when={track()}>
                {(t) => (
                  <div class="grid grid-cols-6 gap-1.5">
                    <For each={t().spectralBands}>
                      {(pct, idx) => (
                        <div class="bg-[#0b0e16] border border-slate-700/80 p-2 text-center">
                          <div class="h-12 flex items-end justify-center mb-1">
                            <div
                              class="w-full bg-cyan-400/85"
                              style={{ height: `${Math.max(6, Math.min(100, pct * 1.5))}%` }}
                            />
                          </div>
                          <div class="font-mono text-[10px] text-amber-300 font-bold">{pct}%</div>
                          <div class="font-mono text-[9px] text-slate-400">
                            {BAND_LABELS[idx()]}
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                )}
              </Show>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div class="text-[11px] text-slate-400">
                  Arraste qualquer <strong>.mp3 / .m4a / .wav</strong> do canal sobre o painel
                  acima.
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy() || !track()}
                    onClick={exportPatternJson}
                    class="arcade-btn-frame px-3.5 py-2 text-xs"
                  >
                    EXPORTAR JSON
                  </button>
                  <button
                    type="button"
                    disabled={busy() || !chiptuneBuffer}
                    onClick={exportWav}
                    class="arcade-btn-frame is-cyan px-4 py-2 text-xs"
                  >
                    BAIXAR .WAV
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <div class="arcade-panel arcade-panel-accent p-4 space-y-3">
              <div class="font-display text-xs font-black uppercase tracking-[0.16em] text-amber-400 border-b border-slate-700/80 pb-1.5">
                PRESETS DE CONSOLE
              </div>
              <div class="grid grid-cols-2 gap-2">
                <For each={CHIPTUNE_PRESETS}>
                  {(preset) => (
                    <button
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      class="arcade-btn-frame p-2.5 flex-col items-start text-left"
                      classList={{ "is-active": params().presetId === preset.id }}
                    >
                      <span class="font-display text-xs font-black">{preset.name}</span>
                      <span class="font-mono text-[9px] opacity-80">{preset.chipLabel}</span>
                    </button>
                  )}
                </For>
              </div>
              <p class="text-[11px] text-slate-300 leading-snug">
                {CHIPTUNE_PRESETS.find((p) => p.id === params().presetId)?.description}
              </p>
            </div>

            <div class="arcade-panel p-4 space-y-2.5">
              <div class="font-display text-xs font-black uppercase tracking-[0.16em] text-amber-400 border-b border-slate-700/80 pb-1.5">
                MIXER DE 4 CANAIS
              </div>
              <For each={channelRows}>
                {(ch) => (
                  <div class="flex items-center gap-2 bg-[#0b0e16] border border-slate-700/80 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => toggleMute(ch.key)}
                      class="w-10 py-0.5 text-[10px] font-mono font-bold border cursor-pointer"
                      classList={{
                        "bg-red-600/80 border-red-400 text-white": params().mutes[ch.key],
                        "bg-[#151b28] border-slate-600 text-slate-200": !params().mutes[ch.key],
                      }}
                    >
                      {params().mutes[ch.key] ? "MUTE" : "ON"}
                    </button>
                    <span
                      class="font-display text-[11px] font-extrabold w-32 truncate"
                      style={{ color: ch.color }}
                    >
                      {ch.label}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={Math.round(params().volumes[ch.key] * 100)}
                      onInput={(e) => patchVolume(ch.key, Number(e.currentTarget.value) / 100)}
                      class="arcade-range flex-1"
                    />
                    <span class="font-mono text-[10px] text-amber-300 w-9 text-right">
                      {Math.round(params().volumes[ch.key] * 100)}%
                    </span>
                  </div>
                )}
              </For>
            </div>

            <div class="arcade-panel p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5">
                <span class="font-display text-xs font-black uppercase tracking-[0.16em] text-amber-400">
                  SÍNTESE & RECORTE DE LOOP
                </span>
                <button
                  type="button"
                  disabled={busy() || !track()}
                  onClick={() => void reRender()}
                  class="arcade-btn-frame px-3 py-1 text-[11px]"
                  classList={{ "is-active": dirty() }}
                >
                  {busy() ? "RENDERIZANDO..." : dirty() ? "APLICAR & RENDERIZAR" : "RENDERIZAR"}
                </button>
              </div>

              <div class="space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Pulso (Duty Cycle)</span>
                  <div class="flex gap-1">
                    <For each={DUTY_OPTIONS}>
                      {(opt) => (
                        <button
                          type="button"
                          onClick={() => patchParams({ dutyCycle: opt.value })}
                          class="px-2 py-0.5 text-[11px] font-mono border cursor-pointer"
                          classList={{
                            "bg-amber-400 text-black border-amber-200 font-bold":
                              params().dutyCycle === opt.value,
                            "bg-[#0b0e16] text-slate-300 border-slate-700":
                              params().dutyCycle !== opt.value,
                          }}
                        >
                          {opt.label}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Onda do Baixo</span>
                  <div class="flex gap-1">
                    <For each={BASS_OPTIONS}>
                      {(opt) => (
                        <button
                          type="button"
                          onClick={() => patchParams({ bassWave: opt.value })}
                          class="px-2 py-0.5 text-[11px] font-mono border cursor-pointer"
                          classList={{
                            "bg-amber-400 text-black border-amber-200 font-bold":
                              params().bassWave === opt.value,
                            "bg-[#0b0e16] text-slate-300 border-slate-700":
                              params().bassWave !== opt.value,
                          }}
                        >
                          {opt.label}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Trava de Escala</span>
                  <div class="flex gap-1 flex-wrap justify-end">
                    <For each={SCALE_OPTIONS}>
                      {(opt) => (
                        <button
                          type="button"
                          onClick={() => patchParams({ scaleMode: opt.value })}
                          class="px-2 py-0.5 text-[10px] font-mono border cursor-pointer"
                          classList={{
                            "bg-cyan-400 text-black border-cyan-200 font-bold":
                              params().scaleMode === opt.value,
                            "bg-[#0b0e16] text-slate-300 border-slate-700":
                              params().scaleMode !== opt.value,
                          }}
                        >
                          {opt.label}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Velocidade Arpejo</span>
                  <input
                    type="range"
                    min={12}
                    max={44}
                    step={2}
                    value={params().arpRateHz}
                    onInput={(e) => patchParams({ arpRateHz: Number(e.currentTarget.value) })}
                    class="arcade-range w-32"
                  />
                  <span class="font-mono text-[11px] text-amber-300 w-12 text-right">
                    {params().arpRateHz} Hz
                  </span>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Andamento</span>
                  <input
                    type="range"
                    min={85}
                    max={125}
                    step={1}
                    value={Math.round(params().tempoScale * 100)}
                    onInput={(e) =>
                      patchParams({ tempoScale: Number(e.currentTarget.value) / 100 })
                    }
                    class="arcade-range w-32"
                  />
                  <span class="font-mono text-[11px] text-amber-300 w-12 text-right">
                    {Math.round(params().tempoScale * 100)}%
                  </span>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Camada Original Lo-Fi</span>
                  <input
                    type="range"
                    min={0}
                    max={35}
                    step={1}
                    value={Math.round(params().originalBlend * 100)}
                    onInput={(e) =>
                      patchParams({ originalBlend: Number(e.currentTarget.value) / 100 })
                    }
                    class="arcade-range w-32"
                  />
                  <span class="font-mono text-[11px] text-amber-300 w-12 text-right">
                    {Math.round(params().originalBlend * 100)}%
                  </span>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-300 font-semibold">Presença (1.9 kHz)</span>
                  <input
                    type="range"
                    min={0}
                    max={9}
                    step={1}
                    value={params().presenceBoostDb}
                    onInput={(e) => patchParams({ presenceBoostDb: Number(e.currentTarget.value) })}
                    class="arcade-range w-32"
                  />
                  <span class="font-mono text-[11px] text-amber-300 w-12 text-right">
                    +{params().presenceBoostDb} dB
                  </span>
                </div>

                <Show when={track()}>
                  {(t) => (
                    <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-700/70">
                      <label class="flex flex-col gap-1">
                        <span class="text-[10px] font-mono text-slate-400">INÍCIO DO LOOP (s)</span>
                        <input
                          type="number"
                          min={0}
                          max={Math.max(0, t().durationSec - 1)}
                          step={0.5}
                          value={params().loopStartSec}
                          onInput={(e) =>
                            patchParams({
                              loopStartSec: Math.max(0, Number(e.currentTarget.value)),
                            })
                          }
                          class="bg-[#0b0e16] border border-slate-700 px-2 py-1 font-mono text-xs text-white"
                        />
                      </label>
                      <label class="flex flex-col gap-1">
                        <span class="text-[10px] font-mono text-slate-400">FIM DO LOOP (s)</span>
                        <input
                          type="number"
                          min={1}
                          max={Math.ceil(t().durationSec)}
                          step={0.5}
                          value={params().loopEndSec}
                          onInput={(e) =>
                            patchParams({ loopEndSec: Math.max(1, Number(e.currentTarget.value)) })
                          }
                          class="bg-[#0b0e16] border border-slate-700 px-2 py-1 font-mono text-xs text-white"
                        />
                      </label>
                    </div>
                  )}
                </Show>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
