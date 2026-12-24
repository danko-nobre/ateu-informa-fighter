import { For, Show } from "solid-js";
import type { GameController } from "../../app/controller";

interface PerfProfilerOverlayProps {
  controller: GameController;
}

function fpsTone(fps: number): string {
  if (fps >= 52) return "text-emerald-400";
  if (fps >= 34) return "text-amber-300";
  return "text-red-400";
}

function barColor(ms: number): string {
  if (ms <= 17.5) return "#34d399";
  if (ms <= 28) return "#fbbf24";
  return "#f87171";
}

export function PerfProfilerOverlay(props: PerfProfilerOverlayProps) {
  const profiler = () => props.controller.profiler;
  const snap = () => profiler().snapshot();

  return (
    <div class="absolute top-1.5 right-1.5 z-40 pointer-events-none flex flex-col items-end gap-1 select-none">
      <Show
        when={profiler().enabled()}
        fallback={
          <button
            id="perfToggleCornerBtn"
            type="button"
            onClick={() => profiler().toggle()}
            title="Abrir profiler de FPS (F3)"
            class="pointer-events-auto px-1.5 py-0.5 text-[9px] font-mono font-black uppercase tracking-wider bg-[#070a10]/65 hover:bg-[#070a10]/95 text-slate-300 hover:text-amber-300 border border-slate-700/70 rounded cursor-pointer"
          >
            FPS
          </button>
        }
      >
        <div
          id="perfProfilerPanel"
          class="pointer-events-auto w-[228px] bg-[#060911]/92 border border-amber-400/70 rounded p-2 text-[10px] font-mono text-slate-200 shadow-xl space-y-1.5"
        >
          <div class="flex items-center justify-between gap-1 border-b border-slate-700/80 pb-1">
            <div class="flex items-baseline gap-1.5">
              <span class={`text-sm font-black leading-none ${fpsTone(snap().fps)}`}>
                {snap().fps} FPS
              </span>
              <span class="text-[9px] text-slate-400">
                min {snap().minFps} · {snap().frameMs}ms
              </span>
            </div>
            <button
              type="button"
              onClick={() => profiler().toggle()}
              aria-label="Fechar profiler"
              class="px-1.5 py-0.2 bg-slate-800 hover:bg-red-500/80 text-slate-200 border border-slate-600 rounded text-[10px] font-black cursor-pointer"
            >
              ×
            </button>
          </div>

          <div class="h-7 flex items-end gap-[2px] bg-black/60 border border-slate-800 px-1 py-0.5">
            <For each={snap().history}>
              {(ms) => {
                const pct = () => Math.min(100, Math.max(8, Math.round((ms / 50) * 100)));
                return (
                  <div
                    class="flex-1 min-w-[2px] rounded-t-[1px]"
                    style={{
                      height: `${pct()}%`,
                      background: barColor(ms),
                    }}
                  />
                );
              }}
            </For>
          </div>

          <div class="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px]">
            <div class="flex justify-between">
              <span class="text-slate-400">sim</span>
              <span class="text-white">{snap().simMs.toFixed(2)}ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">render</span>
              <span class="text-amber-300">{snap().renderMs.toFixed(2)}ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">stage</span>
              <span>{snap().stageMs.toFixed(2)}ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">fighters</span>
              <span>{snap().fightersMs.toFixed(2)}ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">entities</span>
              <span>{snap().entitiesMs.toFixed(2)}ms</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">hud</span>
              <span>{snap().hudMs.toFixed(2)}ms</span>
            </div>
          </div>

          <div class="border-t border-slate-800 pt-1 text-[9px] text-slate-400 flex flex-wrap justify-between gap-x-2">
            <span>
              {snap().canvasW}×{snap().canvasH} ({snap().dpr}x)
            </span>
            <span>smooth:{snap().smoothing}</span>
            <span>
              pt:{snap().particles} pr:{snap().projectiles} ai:{snap().afterimages}
            </span>
            <Show when={snap().skippedRender}>
              <span class="text-emerald-400 font-bold">canvas idle (mapa)</span>
            </Show>
          </div>

          <div class="grid grid-cols-2 gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => profiler().toggleDprMode()}
              class="px-1.5 py-1 text-[9px] font-black uppercase bg-[#131926] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 rounded cursor-pointer"
            >
              DPR: {profiler().dprMode().toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => profiler().toggleAmbientFx()}
              class="px-1.5 py-1 text-[9px] font-black uppercase bg-[#131926] hover:bg-amber-400 hover:text-black border border-slate-600 rounded cursor-pointer"
              classList={{
                "text-emerald-300": profiler().ambientFx(),
                "text-slate-400": !profiler().ambientFx(),
              }}
            >
              FX PALCO: {profiler().ambientFx() ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      </Show>
    </div>
  );
}
