import { createMemo, createSignal, For, onCleanup, onMount } from "solid-js";
import {
  getFighterDrawSize,
  getFighterFrameIndex,
} from "@ateu-informa-fighter/game/game/animation";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  GROUND_Y,
  MAX_METER,
  STEP_MS,
} from "@ateu-informa-fighter/game/game/constants";
import { createFighter } from "@ateu-informa-fighter/game/game/state";
import type {
  Afterimage,
  Fighter,
  FighterStateName,
  SheetKey,
} from "@ateu-informa-fighter/game/game/types";
import { createAssetStore, SPRITE_META } from "@ateu-informa-fighter/game/platform/assets";
import { AtlasInspector } from "./components/AtlasInspector";
import { StateControlsPanel } from "./components/StateControlsPanel";
import { TopBar } from "./components/TopBar";
import {
  ALL_STATES,
  BACKDROP_OPTIONS,
  LAB_CHARACTERS,
  resolveSequenceStep,
  SEQUENCE_PRESETS,
  ZOOM_OPTIONS,
  type LabBackdrop,
  type SequenceStep,
} from "./presets";
import { renderLabStage } from "./stage-view";

export function App() {
  const assets = createAssetStore();

  const [selectedChar, setSelectedChar] = createSignal<SheetKey>("pedro");
  const [manualState, setManualState] = createSignal<FighterStateName>("idle");
  const [playing, setPlaying] = createSignal(true);
  const [speed, setSpeed] = createSignal<number>(1);
  const [tick, setTick] = createSignal(0);
  const [sequenceEnabled, setSequenceEnabled] = createSignal(false);
  const [sequenceSteps, setSequenceSteps] = createSignal<SequenceStep[]>(
    SEQUENCE_PRESETS[0]?.steps.slice() ?? [],
  );
  const [facing, setFacing] = createSignal<1 | -1>(1);
  const [auraOn, setAuraOn] = createSignal(false);
  const [showGuides, setShowGuides] = createSignal(true);
  const [afterimagesOn, setAfterimagesOn] = createSignal(false);
  const [backdrop, setBackdrop] = createSignal<LabBackdrop>("grid");
  const [zoom, setZoom] = createSignal<number>(1.5);

  let canvasRef: HTMLCanvasElement | undefined;
  let afterimages: Afterimage[] = [];

  const charEntry = createMemo(
    () => LAB_CHARACTERS.find((c) => c.id === selectedChar()) ?? LAB_CHARACTERS[0],
  );

  const resolvedSequence = createMemo(() =>
    sequenceEnabled() ? resolveSequenceStep(sequenceSteps(), tick()) : null,
  );

  const activeState = createMemo<FighterStateName>(
    () => resolvedSequence()?.step.state ?? manualState(),
  );

  const baseFighter = createMemo<Fighter>(() => {
    const entry = charEntry();
    const playerId = entry?.id === "pedro_evil" ? "pedro_evil" : "pedro";
    const fighter = createFighter(entry?.isPlayer ?? true, "normal", entry?.opp ?? null, playerId);
    fighter.x = ARENA_WIDTH / 2;
    return fighter;
  });

  function syncFighter(stateOverride?: FighterStateName): Fighter {
    const fighter = baseFighter();
    const st = stateOverride ?? activeState();
    fighter.y = st === "jump" || st === "jump_kick" ? GROUND_Y - 76 : GROUND_Y;
    fighter.facing = facing();
    fighter.state = st;
    fighter.meter = auraOn() ? MAX_METER : 0;
    return fighter;
  }

  const activeFrameIdx = createMemo(() => getFighterFrameIndex(syncFighter(), tick()));

  const activeCoords = createMemo(() => {
    const meta = SPRITE_META[selectedChar()];
    const idx = activeFrameIdx();
    return {
      col: idx % meta.cols,
      row: Math.floor(idx / meta.cols),
    };
  });

  const drawSize = createMemo(() => getFighterDrawSize());

  function frameForState(stateName: FighterStateName): number {
    const fighter = baseFighter();
    const prev = fighter.state;
    fighter.state = stateName;
    const idx = getFighterFrameIndex(fighter, 0);
    fighter.state = prev;
    return idx;
  }

  function statesForFrame(frameIdx: number): readonly FighterStateName[] {
    return ALL_STATES.filter((st) => frameForState(st) === frameIdx);
  }

  function stepTick(delta: number): void {
    setPlaying(false);
    setTick((t) => Math.max(0, t + delta));
  }

  function loadPreset(presetId: string): void {
    const preset = SEQUENCE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSequenceSteps(preset.steps.slice());
    setSequenceEnabled(true);
    setTick(0);
    setPlaying(true);
  }

  onMount(() => {
    if (!canvasRef) return;
    const context = canvasRef.getContext("2d");
    if (!context) return;
    const ctx: CanvasRenderingContext2D = context;

    let rafId = 0;
    let lastTime: number | null = null;
    let accumulator = 0;

    function onKeyDown(e: KeyboardEvent): void {
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === ",") {
        stepTick(-1);
      } else if (e.key === ".") {
        stepTick(1);
      } else if (e.key.toLowerCase() === "f") {
        setFacing((f) => (f === 1 ? -1 : 1));
      } else if (e.key.toLowerCase() === "g") {
        setShowGuides((g) => !g);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    function frame(now: number): void {
      if (lastTime === null) lastTime = now;
      const dt = Math.min(100, now - lastTime);
      lastTime = now;

      if (playing()) {
        accumulator += dt * speed();
        while (accumulator >= STEP_MS) {
          const nextTick = tick() + 1;
          setTick(nextTick);
          accumulator -= STEP_MS;

          if (afterimagesOn() && nextTick % 4 === 0) {
            const snap = syncFighter();
            afterimages.push({
              sheetKey: selectedChar(),
              frameIdx: getFighterFrameIndex(snap, nextTick),
              x: snap.x - snap.facing * 26,
              y: snap.y,
              facing: snap.facing,
              life: 12,
              maxLife: 12,
            });
          }
          afterimages = afterimages
            .map((a) => ({ ...a, life: a.life - 1 }))
            .filter((a) => a.life > 0);
        }
      }

      const snap = syncFighter();
      renderLabStage(ctx, snap, tick(), assets, {
        backdrop: backdrop(),
        zoom: zoom(),
        showGuides: showGuides(),
        afterimages: afterimagesOn() ? afterimages : [],
      });

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    onCleanup(() => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
    });
  });

  return (
    <div class="min-h-screen flex flex-col">
      <TopBar
        playing={playing()}
        onTogglePlay={() => setPlaying((p) => !p)}
        onStepTick={stepTick}
        speed={speed()}
        onSelectSpeed={setSpeed}
        tick={tick()}
        frameIdx={activeFrameIdx()}
        col={activeCoords().col}
        row={activeCoords().row}
      />

      <main class="flex-1 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 max-w-[1680px] w-full mx-auto">
        <StateControlsPanel
          selectedChar={selectedChar()}
          onSelectChar={(id) => {
            setSelectedChar(id);
            afterimages = [];
          }}
          activeState={activeState()}
          frameForState={frameForState}
          onSelectManualState={(st) => {
            setSequenceEnabled(false);
            setManualState(st);
          }}
          sequenceEnabled={sequenceEnabled()}
          onToggleSequence={() => setSequenceEnabled((v) => !v)}
          sequenceSteps={sequenceSteps()}
          activeStepIndex={resolvedSequence()?.stepIndex ?? -1}
          onLoadPreset={loadPreset}
          onAddCurrentState={() =>
            setSequenceSteps((prev) => [...prev, { state: activeState(), durationTicks: 24 }])
          }
          onRemoveStep={(idx) => setSequenceSteps((prev) => prev.filter((_, i) => i !== idx))}
          onUpdateStepDuration={(idx, durationTicks) =>
            setSequenceSteps((prev) =>
              prev.map((step, i) => (i === idx ? { ...step, durationTicks } : step)),
            )
          }
        />

        <section class="lg:col-span-6 flex flex-col gap-2.5 min-w-0">
          <div class="relative bg-black rounded-xl overflow-hidden border border-white/10 shadow-2xl aspect-video w-full">
            <canvas
              ref={canvasRef}
              width={ARENA_WIDTH}
              height={ARENA_HEIGHT}
              class="w-full h-full block pixel-canvas"
            />
            <div class="absolute top-2.5 left-3 px-2 py-0.5 rounded bg-black/70 border border-white/10 font-mono text-[11px] text-amber-300">
              {charEntry()?.label} • {activeState()}
            </div>
          </div>

          <div class="bg-[#12151b] border border-white/10 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1 flex-wrap">
              <span class="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mr-1">
                Fundo
              </span>
              <For each={BACKDROP_OPTIONS}>
                {(bg) => (
                  <button
                    type="button"
                    onClick={() => setBackdrop(bg.id)}
                    class="px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer"
                    classList={{
                      "bg-amber-400/15 border-amber-400 text-amber-300": backdrop() === bg.id,
                      "bg-black/30 border-white/10 text-neutral-300 hover:border-white/25":
                        backdrop() !== bg.id,
                    }}
                  >
                    {bg.label}
                  </button>
                )}
              </For>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <div class="flex items-center gap-1 bg-black/30 border border-white/10 rounded-md p-0.5">
                <For each={ZOOM_OPTIONS}>
                  {(z) => (
                    <button
                      type="button"
                      onClick={() => setZoom(z)}
                      class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer"
                      classList={{
                        "bg-sky-400/25 text-sky-300": zoom() === z,
                        "text-neutral-400 hover:text-white": zoom() !== z,
                      }}
                    >
                      {z}x
                    </button>
                  )}
                </For>
              </div>

              <button
                type="button"
                onClick={() => setFacing((f) => (f === 1 ? -1 : 1))}
                class="px-2 py-1 rounded text-[11px] font-semibold border bg-black/30 border-white/10 text-neutral-200 hover:border-white/25 cursor-pointer"
              >
                Dir: {facing() === 1 ? "→" : "←"}
              </button>
              <button
                type="button"
                onClick={() => setAuraOn((v) => !v)}
                class="px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer"
                classList={{
                  "bg-amber-400/15 border-amber-400 text-amber-300": auraOn(),
                  "bg-black/30 border-white/10 text-neutral-300": !auraOn(),
                }}
              >
                Aura
              </button>
              <button
                type="button"
                onClick={() => setAfterimagesOn((v) => !v)}
                class="px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer"
                classList={{
                  "bg-sky-400/15 border-sky-400 text-sky-300": afterimagesOn(),
                  "bg-black/30 border-white/10 text-neutral-300": !afterimagesOn(),
                }}
              >
                Rastro
              </button>
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                class="px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer"
                classList={{
                  "bg-emerald-500/15 border-emerald-400 text-emerald-300": showGuides(),
                  "bg-black/30 border-white/10 text-neutral-300": !showGuides(),
                }}
              >
                Guias
              </button>
            </div>
          </div>
        </section>

        <AtlasInspector
          sheetKey={selectedChar()}
          activeFrameIdx={activeFrameIdx()}
          activeState={activeState()}
          facing={facing()}
          drawSize={drawSize()}
          statesForFrame={statesForFrame}
          onPickState={(st) => {
            setSequenceEnabled(false);
            setManualState(st);
          }}
        />
      </main>
    </div>
  );
}
