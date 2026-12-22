import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { createValeDoNiloDemoTrack } from "../engine/analyzer";
import { createStudioPlayer } from "../engine/player";
import { CHIPTUNE_PRESETS, createParamsFromPreset } from "../engine/presets";
import type {
  BassWaveMode,
  ChannelMutes,
  ChannelVolumes,
  ChiptuneParams,
  ChiptunePresetId,
  ChiptuneTrack,
  DutyCycle,
  ScaleMode,
  SynthStyle,
} from "../engine/types";
import { audioBufferToWavBlob } from "../engine/wav-encoder";
import { createChiptuneWorkerClient } from "../engine/worker-client";
import { VisualizerCanvas } from "./VisualizerCanvas";

const BAND_LABELS = ["<150Hz", "150-400", "400-1.2k", "1.2-3.5k", "3.5-7k", "7k+"] as const;
const DUTY_OPTIONS: readonly { readonly value: DutyCycle; readonly label: string }[] = [
  { value: 0.125, label: "12.5%" },
  { value: 0.25, label: "25%" },
  { value: 0.5, label: "50%" },
];
const STYLE_OPTIONS: readonly { readonly value: SynthStyle; readonly label: string }[] = [
  { value: "fm16", label: "16-Bit FM" },
  { value: "pulse8", label: "8-Bit Pulse" },
];
const BASS_OPTIONS: readonly { readonly value: BassWaveMode; readonly label: string }[] = [
  { value: "fm", label: "FM Slap" },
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

const PIPELINE_STAGES = ["1. Decodificar", "2. BPM & Tom", "3. 4 Canais", "4. Sintetizar"] as const;

interface LoadJob {
  readonly title: string;
  readonly stageIndex: number;
  readonly stageLabel: string;
  readonly percent: number;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function copyStereoChannels(buffer: AudioBuffer): {
  left: Float32Array;
  right: Float32Array | null;
} {
  const left = new Float32Array(buffer.getChannelData(0));
  const right = buffer.numberOfChannels > 1 ? new Float32Array(buffer.getChannelData(1)) : null;
  return { left, right };
}

export function App() {
  const player = createStudioPlayer();
  const worker = createChiptuneWorkerClient();
  let fileInputRef: HTMLInputElement | undefined;
  let originalBuffer: AudioBuffer | null = null;
  let chiptuneBuffer: AudioBuffer | null = null;
  let analyzedScaleMode: ScaleMode = "auto";
  let jobSeq = 0;

  const [track, setTrack] = createSignal<ChiptuneTrack | null>(null);
  const [params, setParams] = createSignal<ChiptuneParams>(createParamsFromPreset("arcade16", 30));
  const [sourceMode, setSourceMode] = createSignal<"chiptune" | "original">("chiptune");
  const [playing, setPlaying] = createSignal(false);
  const [loopEnabled, setLoopEnabled] = createSignal(true);
  const [busy, setBusy] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  const [hasUserTrack, setHasUserTrack] = createSignal(false);
  const [hasOriginal, setHasOriginal] = createSignal(false);
  const [hasRendered, setHasRendered] = createSignal(false);
  const [loadJob, setLoadJob] = createSignal<LoadJob | null>(null);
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
      worker.dispose();
      player.dispose();
    });
    void loadDemoRiff();
  });

  async function renderCurrent(
    nextTrack: ChiptuneTrack,
    nextParams: ChiptuneParams,
    autoPlay = false,
    seq = ++jobSeq,
  ): Promise<void> {
    setBusy(true);
    setLoadJob({
      title: nextTrack.title,
      stageIndex: 3,
      stageLabel: "Sintetizando 4 canais chiptune no Web Worker...",
      percent: 82,
    });
    setStatus("Sintetizando 4 canais chiptune (Lead • Arp • Bass • Drums)...");
    try {
      const pcm = await worker.renderTrack(nextTrack, nextParams, hasOriginal(), (ratio) => {
        if (seq !== jobSeq) return;
        const pct = Math.round(82 + ratio * 17);
        const sPct = Math.round(ratio * 100);
        setLoadJob({
          title: nextTrack.title,
          stageIndex: 3,
          stageLabel: `Sintetizando 4 canais e equalizando (${sPct}%)...`,
          percent: pct,
        });
      });
      if (seq !== jobSeq) return;
      const rendered = player.createAudioBuffer(pcm.left, pcm.right, pcm.sampleRate);
      chiptuneBuffer = rendered;
      setHasRendered(true);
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
      if (seq !== jobSeq) return;
      setStatus(`Erro na síntese: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (seq === jobSeq) {
        setLoadJob(null);
        setBusy(false);
      }
    }
  }

  async function loadDemoRiff(): Promise<void> {
    const seq = ++jobSeq;
    player.pause();
    player.setBuffer(null, true);
    originalBuffer = null;
    chiptuneBuffer = null;
    await worker.clearSource();
    if (seq !== jobSeq) return;
    setHasOriginal(false);
    setHasRendered(false);
    setHasUserTrack(false);
    setSourceMode("chiptune");
    const demo = createValeDoNiloDemoTrack();
    const nextParams = createParamsFromPreset("arcade16", demo.durationSec);
    setTrack(demo);
    setParams(nextParams);
    await renderCurrent(demo, nextParams, false, seq);
  }

  async function handleFile(file: File): Promise<void> {
    const seq = ++jobSeq;
    const cleanTitle = file.name.replace(/\.[^.]+$/, "");

    player.pause();
    player.setBuffer(null, true);
    originalBuffer = null;
    chiptuneBuffer = null;

    setHasUserTrack(true);
    setHasOriginal(false);
    setHasRendered(false);
    setTrack(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setDirty(false);
    setSourceMode("chiptune");
    setBusy(true);
    setLoadJob({
      title: cleanTitle,
      stageIndex: 0,
      stageLabel: "Lendo e decodificando o arquivo de áudio...",
      percent: 8,
    });
    setStatus(`Lendo "${file.name}"...`);

    await nextFrame();

    try {
      const raw = await file.arrayBuffer();
      if (seq !== jobSeq) return;

      setLoadJob({
        title: cleanTitle,
        stageIndex: 0,
        stageLabel: "Decodificando PCM e enviando para o Web Worker...",
        percent: 18,
      });
      await nextFrame();

      const decoded = await player.decodeAudio(raw);
      if (seq !== jobSeq) return;

      originalBuffer = decoded;
      const { left, right } = copyStereoChannels(decoded);
      await worker.setSource(left, right, decoded.sampleRate);
      if (seq !== jobSeq) return;
      setHasOriginal(true);

      const requestedScale = params().scaleMode;
      const analyzed = await worker.analyzeSource(cleanTitle, requestedScale, (progress) => {
        if (seq !== jobSeq) return;
        if (progress.phase === "bpm") {
          setLoadJob({
            title: cleanTitle,
            stageIndex: 1,
            stageLabel: "Detectando BPM e estrutura rítmica...",
            percent: 28,
          });
          setStatus("Detectando BPM e estrutura rítmica...");
        } else if (progress.phase === "channels") {
          const pct = Math.round(32 + progress.ratio * 46);
          const chPct = Math.round(progress.ratio * 100);
          setLoadJob({
            title: cleanTitle,
            stageIndex: 2,
            stageLabel: `Extraindo melodia, arpejo, baixo e bateria (${chPct}%)...`,
            percent: pct,
          });
          setStatus(`Extraindo 4 canais chiptune (${chPct}%)...`);
        } else if (progress.phase === "quantize") {
          setLoadJob({
            title: cleanTitle,
            stageIndex: 2,
            stageLabel: "Quantizando notas na tonalidade detectada...",
            percent: 80,
          });
          setStatus("Quantizando notas na tonalidade detectada...");
        }
      });
      if (seq !== jobSeq) return;
      analyzedScaleMode = requestedScale;

      const nextParams: ChiptuneParams = {
        ...params(),
        loopStartSec: 0,
        loopEndSec: Math.round(analyzed.durationSec * 10) / 10,
      };
      setTrack(analyzed);
      setParams(nextParams);
      await renderCurrent(analyzed, nextParams, true, seq);
    } catch (err) {
      if (seq !== jobSeq) return;
      setStatus(
        `Não foi possível ler o áudio: ${err instanceof Error ? err.message : String(err)}`,
      );
      setLoadJob(null);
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
    const seq = ++jobSeq;
    let activeTrack = t;
    if (hasOriginal() && params().scaleMode !== analyzedScaleMode) {
      setBusy(true);
      const requestedScale = params().scaleMode;
      activeTrack = await worker.analyzeSource(t.title, requestedScale, (progress) => {
        if (seq !== jobSeq) return;
        if (progress.phase === "channels") {
          const pct = Math.round(20 + progress.ratio * 58);
          const chPct = Math.round(progress.ratio * 100);
          setLoadJob({
            title: t.title,
            stageIndex: 2,
            stageLabel: `Recalculando espectro com nova escala (${chPct}%)...`,
            percent: pct,
          });
        } else if (progress.phase === "quantize") {
          setLoadJob({
            title: t.title,
            stageIndex: 2,
            stageLabel: "Quantizando vozes na escala selecionada...",
            percent: 80,
          });
        }
      });
      if (seq !== jobSeq) return;
      analyzedScaleMode = requestedScale;
      setTrack(activeTrack);
    }
    await renderCurrent(activeTrack, params(), false, seq);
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
    const summary = {
      title: t.title,
      durationSec: t.durationSec,
      bpm: t.bpm,
      stepDurationSec: t.stepDurationSec,
      key: t.key,
      spectralBands: t.spectralBands,
      steps: t.steps,
    };
    const blob = new Blob([JSON.stringify({ track: summary, params: params() }, null, 2)], {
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
    { key: "lead", label: "CH1 • LEAD (MELODIA)", color: "#facc15" },
    { key: "arp", label: "CH2 • HARMONIA / RIFFS", color: "#22d3ee" },
    { key: "bass", label: "CH3 • BAIXO", color: "#c084fc" },
    { key: "drums", label: "CH4 • BATERIA", color: "#ef4444" },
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
            <Show when={!hasUserTrack()}>
              <button
                type="button"
                disabled={busy()}
                onClick={() => void loadDemoRiff()}
                class="arcade-btn-frame px-3.5 py-2 text-xs"
              >
                RIFF DEMO (154 BPM)
              </button>
            </Show>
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
                    {track()?.title ?? loadJob()?.title ?? "Nenhuma faixa"}
                  </div>
                  <div class="text-[11px] font-mono text-slate-400">
                    {loadJob()?.stageLabel ?? status()}
                  </div>
                </div>
                <Show
                  when={track()}
                  fallback={
                    <Show when={loadJob()}>
                      <div class="flex items-center gap-2">
                        <div class="arcade-skeleton h-5 w-16 border border-slate-700/80" />
                        <div class="arcade-skeleton h-5 w-20 border border-slate-700/80" />
                      </div>
                    </Show>
                  }
                >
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

              <div class="relative">
                <Show
                  when={track() !== null || !loadJob()}
                  fallback={
                    <div class="w-full h-[220px] sm:h-[260px] border border-slate-700/80 bg-[#080b12] p-4 flex flex-col justify-between gap-3">
                      <div class="space-y-2">
                        <div class="arcade-skeleton h-2.5 w-40" />
                        <div class="arcade-skeleton h-12 w-full opacity-70" />
                      </div>
                      <div class="border-t border-amber-400/25 pt-3 space-y-2">
                        <div class="arcade-skeleton h-2.5 w-52" />
                        <div class="grid grid-cols-12 gap-1.5">
                          <div class="arcade-skeleton h-3 col-span-3" />
                          <div class="arcade-skeleton h-3 col-span-2" />
                          <div class="arcade-skeleton h-3 col-span-4" />
                          <div class="arcade-skeleton h-3 col-span-3" />
                        </div>
                        <div class="grid grid-cols-12 gap-1.5">
                          <div class="arcade-skeleton h-2.5 col-span-4" />
                          <div class="arcade-skeleton h-2.5 col-span-3" />
                          <div class="arcade-skeleton h-2.5 col-span-2" />
                          <div class="arcade-skeleton h-2.5 col-span-3" />
                        </div>
                        <div class="grid grid-cols-12 gap-1.5">
                          <div class="arcade-skeleton h-2.5 col-span-2" />
                          <div class="arcade-skeleton h-2.5 col-span-5" />
                          <div class="arcade-skeleton h-2.5 col-span-5" />
                        </div>
                      </div>
                    </div>
                  }
                >
                  <VisualizerCanvas
                    player={player}
                    track={track()}
                    loopStartSec={params().loopStartSec}
                    tempoScale={params().tempoScale}
                    sourceMode={sourceMode()}
                  />
                </Show>

                <Show when={loadJob()}>
                  {(job) => (
                    <div class="absolute inset-0 bg-[#080b12]/82 backdrop-blur-[2px] flex items-center justify-center p-4">
                      <div class="w-full max-w-md bg-[#0e1320] border border-amber-400/60 p-4 space-y-3 shadow-2xl">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-display text-xs font-black uppercase tracking-[0.14em] text-amber-300 truncate">
                            CONVERTENDO PARA CHIPTUNE
                          </span>
                          <span class="font-mono text-xs font-bold text-cyan-300">
                            {job().percent}%
                          </span>
                        </div>
                        <div class="w-full h-2.5 bg-[#070a10] border border-slate-700 overflow-hidden">
                          <div
                            class="arcade-progress-fill h-full"
                            style={{ width: `${Math.max(4, Math.min(100, job().percent))}%` }}
                          />
                        </div>
                        <div class="font-mono text-[11px] text-slate-200 truncate">
                          {job().stageLabel}
                        </div>
                        <div class="grid grid-cols-4 gap-1 pt-0.5">
                          <For each={PIPELINE_STAGES}>
                            {(label, idx) => (
                              <div
                                class="px-1.5 py-1 text-center font-mono text-[9px] border truncate"
                                classList={{
                                  "bg-amber-400/20 border-amber-400 text-amber-200 font-bold":
                                    idx() === job().stageIndex,
                                  "bg-cyan-500/15 border-cyan-400/60 text-cyan-300":
                                    idx() < job().stageIndex,
                                  "bg-[#090c14] border-slate-700/80 text-slate-500":
                                    idx() > job().stageIndex,
                                }}
                              >
                                {label}
                              </div>
                            )}
                          </For>
                        </div>
                      </div>
                    </div>
                  )}
                </Show>
              </div>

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
                      disabled={busy() || !hasRendered()}
                      onClick={togglePlay}
                      class="arcade-btn-frame is-active px-4 py-1.5 text-xs"
                    >
                      {playing() ? "PAUSAR" : "TOCAR"}
                    </button>
                    <button
                      type="button"
                      disabled={busy() || !hasRendered()}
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
                      disabled={busy() || !hasRendered()}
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
                      disabled={busy() || !hasRendered()}
                      onClick={() => switchSource("chiptune")}
                      class="arcade-btn-frame px-3 py-1.5 text-[11px]"
                      classList={{ "is-cyan": sourceMode() === "chiptune" }}
                    >
                      CHIPTUNE
                    </button>
                    <button
                      type="button"
                      disabled={busy() || !hasOriginal()}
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

              <Show
                when={track()}
                fallback={
                  <div class="grid grid-cols-6 gap-1.5">
                    <For each={BAND_LABELS}>
                      {(label) => (
                        <div class="bg-[#0b0e16] border border-slate-700/80 p-2 text-center space-y-1.5">
                          <div class="h-12 flex items-end justify-center">
                            <div class="arcade-skeleton w-full h-7" />
                          </div>
                          <div class="arcade-skeleton h-3 w-8 mx-auto" />
                          <div class="font-mono text-[9px] text-slate-500">{label}</div>
                        </div>
                      )}
                    </For>
                  </div>
                }
              >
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
                    disabled={busy() || !hasRendered()}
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
                  <span class="text-slate-300 font-semibold">Motor de Síntese</span>
                  <div class="flex gap-1">
                    <For each={STYLE_OPTIONS}>
                      {(opt) => (
                        <button
                          type="button"
                          onClick={() => patchParams({ synthStyle: opt.value })}
                          class="px-2 py-0.5 text-[11px] font-mono border cursor-pointer"
                          classList={{
                            "bg-amber-400 text-black border-amber-200 font-bold":
                              params().synthStyle === opt.value,
                            "bg-[#0b0e16] text-slate-300 border-slate-700":
                              params().synthStyle !== opt.value,
                          }}
                        >
                          {opt.label}
                        </button>
                      )}
                    </For>
                  </div>
                </div>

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
                  <span class="text-slate-300 font-semibold">Polifonia Máxima</span>
                  <input
                    type="range"
                    min={3}
                    max={6}
                    step={1}
                    value={params().maxVoices}
                    onInput={(e) => patchParams({ maxVoices: Number(e.currentTarget.value) })}
                    class="arcade-range w-32"
                  />
                  <span class="font-mono text-[11px] text-amber-300 w-12 text-right">
                    {params().maxVoices} vozes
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

                <Show
                  when={track()}
                  fallback={
                    <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-700/70">
                      <div class="space-y-1">
                        <span class="text-[10px] font-mono text-slate-500">INÍCIO DO LOOP (s)</span>
                        <div class="arcade-skeleton h-7 w-full border border-slate-700/80" />
                      </div>
                      <div class="space-y-1">
                        <span class="text-[10px] font-mono text-slate-500">FIM DO LOOP (s)</span>
                        <div class="arcade-skeleton h-7 w-full border border-slate-700/80" />
                      </div>
                    </div>
                  }
                >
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
