import { createSignal, type Accessor } from "solid-js";
import type { RenderPhaseTimings } from "../render/assets-types";

type DprCapMode = "auto" | "1x";

interface PerfSnapshot {
  readonly fps: number;
  readonly minFps: number;
  readonly frameMs: number;
  readonly simMs: number;
  readonly stageMs: number;
  readonly fightersMs: number;
  readonly entitiesMs: number;
  readonly hudMs: number;
  readonly renderMs: number;
  readonly canvasW: number;
  readonly canvasH: number;
  readonly dpr: number;
  readonly smoothing: ImageSmoothingQuality;
  readonly particles: number;
  readonly projectiles: number;
  readonly afterimages: number;
  readonly chatCount: number;
  readonly skippedRender: boolean;
  readonly history: readonly number[];
}

interface FrameSample {
  readonly frameMs: number;
  readonly simMs: number;
  readonly renderMs: number;
  readonly timings: Readonly<RenderPhaseTimings>;
  readonly canvasW: number;
  readonly canvasH: number;
  readonly dpr: number;
  readonly smoothing: ImageSmoothingQuality;
  readonly particles: number;
  readonly projectiles: number;
  readonly afterimages: number;
  readonly chatCount: number;
  readonly skippedRender: boolean;
}

export interface PerfProfiler {
  readonly enabled: Accessor<boolean>;
  readonly dprMode: Accessor<DprCapMode>;
  readonly ambientFx: Accessor<boolean>;
  readonly snapshot: Accessor<PerfSnapshot>;
  isEnabled(): boolean;
  getDprMode(): DprCapMode;
  isAmbientFxEnabled(): boolean;
  toggle(): void;
  setEnabled(next: boolean): void;
  toggleDprMode(): void;
  toggleAmbientFx(): void;
  recordFrame(now: number, sample: FrameSample): void;
}

const HISTORY_LEN = 40;
const PUBLISH_INTERVAL_MS = 250;
const SMOOTH_ALPHA = 0.15;

const EMPTY_SNAPSHOT: PerfSnapshot = {
  fps: 60,
  minFps: 60,
  frameMs: 16.7,
  simMs: 0,
  stageMs: 0,
  fightersMs: 0,
  entitiesMs: 0,
  hudMs: 0,
  renderMs: 0,
  canvasW: 960,
  canvasH: 540,
  dpr: 1,
  smoothing: "low",
  particles: 0,
  projectiles: 0,
  afterimages: 0,
  chatCount: 0,
  skippedRender: false,
  history: [],
};

function hasPerfQueryFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("perf") === "1";
  } catch {
    return false;
  }
}

export function createPerfProfiler(isMobileDefault: boolean): PerfProfiler {
  let enabledRaw = hasPerfQueryFlag();
  let dprModeRaw: DprCapMode = isMobileDefault ? "1x" : "auto";
  let ambientFxRaw = !isMobileDefault;

  const [enabled, setEnabledSignal] = createSignal(enabledRaw);
  const [dprMode, setDprModeSignal] = createSignal<DprCapMode>(dprModeRaw);
  const [ambientFx, setAmbientFxSignal] = createSignal(ambientFxRaw);
  const [snapshot, setSnapshot] = createSignal<PerfSnapshot>(EMPTY_SNAPSHOT);

  let emaFrame = 16.7;
  let emaSim = 0;
  let emaStage = 0;
  let emaFighters = 0;
  let emaEntities = 0;
  let emaHud = 0;
  let emaRender = 0;
  let worstFrameMs = 16.7;
  let lastPublishTime = 0;
  const history: number[] = [];

  function setEnabled(next: boolean): void {
    enabledRaw = next;
    setEnabledSignal(next);
    if (next) {
      worstFrameMs = 16.7;
      lastPublishTime = 0;
    }
  }

  return {
    enabled,
    dprMode,
    ambientFx,
    snapshot,
    isEnabled: () => enabledRaw,
    getDprMode: () => dprModeRaw,
    isAmbientFxEnabled: () => ambientFxRaw,
    toggle: () => setEnabled(!enabledRaw),
    setEnabled,
    toggleDprMode: () => {
      dprModeRaw = dprModeRaw === "1x" ? "auto" : "1x";
      setDprModeSignal(dprModeRaw);
    },
    toggleAmbientFx: () => {
      ambientFxRaw = !ambientFxRaw;
      setAmbientFxSignal(ambientFxRaw);
    },
    recordFrame(now: number, sample: FrameSample): void {
      if (!enabledRaw) return;
      const clampedFrame = Math.min(200, Math.max(1, sample.frameMs));
      emaFrame = emaFrame * (1 - SMOOTH_ALPHA) + clampedFrame * SMOOTH_ALPHA;
      emaSim = emaSim * (1 - SMOOTH_ALPHA) + sample.simMs * SMOOTH_ALPHA;
      emaStage = emaStage * (1 - SMOOTH_ALPHA) + sample.timings.stageMs * SMOOTH_ALPHA;
      emaFighters = emaFighters * (1 - SMOOTH_ALPHA) + sample.timings.fightersMs * SMOOTH_ALPHA;
      emaEntities = emaEntities * (1 - SMOOTH_ALPHA) + sample.timings.entitiesMs * SMOOTH_ALPHA;
      emaHud = emaHud * (1 - SMOOTH_ALPHA) + sample.timings.hudMs * SMOOTH_ALPHA;
      emaRender = emaRender * (1 - SMOOTH_ALPHA) + sample.renderMs * SMOOTH_ALPHA;
      if (clampedFrame > worstFrameMs) worstFrameMs = clampedFrame;

      history.push(Math.round(clampedFrame * 10) / 10);
      if (history.length > HISTORY_LEN) history.shift();

      if (now - lastPublishTime < PUBLISH_INTERVAL_MS) return;
      lastPublishTime = now;

      const fps = Math.min(240, Math.round(1000 / Math.max(1, emaFrame)));
      const minFps = Math.min(fps, Math.round(1000 / Math.max(1, worstFrameMs)));
      worstFrameMs = emaFrame;

      setSnapshot({
        fps,
        minFps,
        frameMs: Math.round(emaFrame * 10) / 10,
        simMs: Math.round(emaSim * 100) / 100,
        stageMs: Math.round(emaStage * 100) / 100,
        fightersMs: Math.round(emaFighters * 100) / 100,
        entitiesMs: Math.round(emaEntities * 100) / 100,
        hudMs: Math.round(emaHud * 100) / 100,
        renderMs: Math.round(emaRender * 100) / 100,
        canvasW: sample.canvasW,
        canvasH: sample.canvasH,
        dpr: Math.round(sample.dpr * 100) / 100,
        smoothing: sample.smoothing,
        particles: sample.particles,
        projectiles: sample.projectiles,
        afterimages: sample.afterimages,
        chatCount: sample.chatCount,
        skippedRender: sample.skippedRender,
        history: [...history],
      });
    },
  };
}
