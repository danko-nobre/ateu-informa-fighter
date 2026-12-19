import { For } from "solid-js";
import { SPEED_OPTIONS } from "../presets";

interface TopBarProps {
  playing: boolean;
  onTogglePlay: () => void;
  onStepTick: (delta: number) => void;
  speed: number;
  onSelectSpeed: (speed: number) => void;
  tick: number;
  frameIdx: number;
  col: number;
  row: number;
}

export function TopBar(props: TopBarProps) {
  return (
    <header class="bg-[#12151b] border-b border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="px-1.5 py-0.5 rounded bg-amber-400 text-neutral-950 font-black text-[10px] tracking-wider">
          LAB
        </span>
        <span class="text-xs font-bold tracking-wide text-neutral-200">
          SPRITES &amp; TRANSIÇÕES
        </span>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <div class="flex items-center gap-1 bg-black/40 border border-white/10 rounded-lg p-1">
          <button
            type="button"
            title="Voltar 1 tick (,)"
            onClick={() => props.onStepTick(-1)}
            class="px-2 py-1 rounded text-[11px] font-mono font-bold text-neutral-300 hover:bg-white/10 cursor-pointer"
          >
            -1
          </button>
          <button
            type="button"
            title="Play / Pause (Espaço)"
            onClick={() => props.onTogglePlay()}
            class="px-3 py-1 rounded text-[11px] font-black cursor-pointer"
            classList={{
              "bg-amber-400 text-neutral-950": props.playing,
              "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40": !props.playing,
            }}
          >
            {props.playing ? "PAUSAR" : "PLAY"}
          </button>
          <button
            type="button"
            title="Avançar 1 tick (.)"
            onClick={() => props.onStepTick(1)}
            class="px-2 py-1 rounded text-[11px] font-mono font-bold text-neutral-300 hover:bg-white/10 cursor-pointer"
          >
            +1
          </button>
        </div>

        <div class="flex items-center gap-1 bg-black/40 border border-white/10 rounded-lg p-1">
          <For each={SPEED_OPTIONS}>
            {(spd) => (
              <button
                type="button"
                onClick={() => props.onSelectSpeed(spd)}
                class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer"
                classList={{
                  "bg-sky-400/25 text-sky-300 border border-sky-400/40": props.speed === spd,
                  "text-neutral-400 hover:text-white": props.speed !== spd,
                }}
              >
                {spd}x
              </button>
            )}
          </For>
        </div>

        <div class="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 font-mono text-[11px] text-neutral-300">
          T:<span class="text-amber-300 font-bold">{String(props.tick).padStart(4, "0")}</span> • F:
          <span class="text-sky-300 font-bold">#{props.frameIdx}</span> ({props.col},{props.row})
        </div>
      </div>
    </header>
  );
}
