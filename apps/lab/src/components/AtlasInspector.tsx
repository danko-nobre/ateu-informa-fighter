import { For } from "solid-js";
import type { FighterStateName, SheetKey } from "@ateu-informa-fighter/game/game/types";
import { SPRITE_META } from "@ateu-informa-fighter/game/platform/assets";

interface AtlasInspectorProps {
  sheetKey: SheetKey;
  activeFrameIdx: number;
  activeState: FighterStateName;
  facing: 1 | -1;
  drawSize: number;
  statesForFrame: (frameIdx: number) => readonly FighterStateName[];
  onPickState: (state: FighterStateName) => void;
}

export function AtlasInspector(props: AtlasInspectorProps) {
  const meta = () => SPRITE_META[props.sheetKey];
  const cellIndices = () => Array.from({ length: meta().cols * meta().rows }, (_, i) => i);

  return (
    <aside class="lg:col-span-3 bg-[#12151b] border border-white/10 rounded-xl p-3 flex flex-col gap-3 overflow-y-auto">
      <div class="flex items-center justify-between">
        <h2 class="text-[11px] font-black uppercase tracking-widest text-neutral-400">
          Spritesheet Atlas
        </h2>
        <span class="text-[10px] font-mono text-amber-300">
          {meta().cols}×{meta().rows} ({meta().cell}px)
        </span>
      </div>

      <div
        class="grid gap-1.5"
        style={{ "grid-template-columns": `repeat(${meta().cols}, minmax(0, 1fr))` }}
      >
        <For each={cellIndices()}>
          {(cellIdx) => {
            const col = () => cellIdx % meta().cols;
            const row = () => Math.floor(cellIdx / meta().cols);
            const isActive = () => cellIdx === props.activeFrameIdx;
            const mapped = () => props.statesForFrame(cellIdx);
            return (
              <button
                type="button"
                title={mapped().length > 0 ? mapped().join(", ") : `Frame #${cellIdx}`}
                onClick={() => {
                  const first = mapped()[0];
                  if (first) props.onPickState(first);
                }}
                class="relative aspect-square rounded-md border bg-black/60 overflow-hidden cursor-pointer transition"
                classList={{
                  "border-amber-400 ring-2 ring-amber-400/60": isActive(),
                  "border-white/10 hover:border-white/30": !isActive(),
                }}
              >
                <div
                  class="w-full h-full pixel-art"
                  style={{
                    "background-image": `url('${meta().url}')`,
                    "background-size": `${meta().cols * 100}% ${meta().rows * 100}%`,
                    "background-position": `${meta().cols > 1 ? (col() / (meta().cols - 1)) * 100 : 0}% ${meta().rows > 1 ? (row() / (meta().rows - 1)) * 100 : 0}%`,
                  }}
                />
                <span
                  class="absolute top-0.5 left-0.5 px-1 rounded text-[9px] font-mono font-bold"
                  classList={{
                    "bg-amber-400 text-neutral-950": isActive(),
                    "bg-black/75 text-neutral-300": !isActive(),
                  }}
                >
                  {cellIdx}
                </span>
              </button>
            );
          }}
        </For>
      </div>

      <div class="bg-black/40 border border-white/10 rounded-lg p-2.5 space-y-1.5 text-[11px] font-mono">
        <div class="text-[10px] font-sans font-black uppercase tracking-wider text-neutral-400">
          Estados mapeados no Frame #{props.activeFrameIdx}
        </div>
        <div class="flex flex-wrap gap-1">
          <For each={props.statesForFrame(props.activeFrameIdx)}>
            {(st) => (
              <button
                type="button"
                onClick={() => props.onPickState(st)}
                class="px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                classList={{
                  "bg-amber-400/20 text-amber-300 border border-amber-400/40":
                    st === props.activeState,
                  "bg-neutral-800 text-neutral-300": st !== props.activeState,
                }}
              >
                {st}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class="bg-black/40 border border-white/10 rounded-lg p-2.5 space-y-1 text-[11px] font-mono text-neutral-300">
        <div class="text-[10px] font-sans font-black uppercase tracking-wider text-neutral-400 mb-1">
          Metadados do Frame
        </div>
        <div class="flex justify-between">
          <span class="text-neutral-500">sheetKey</span>
          <span>{props.sheetKey}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-neutral-500">estado</span>
          <span class="text-amber-300">{props.activeState}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-neutral-500">drawSize</span>
          <span>
            {props.drawSize}×{props.drawSize}px
          </span>
        </div>
        <div class="flex justify-between">
          <span class="text-neutral-500">facing</span>
          <span>{props.facing === 1 ? "→ (+1)" : "← (-1)"}</span>
        </div>
      </div>

      <div class="text-[10px] text-neutral-500 font-mono leading-relaxed">
        Atalhos: <kbd class="px-1 rounded bg-neutral-800 text-neutral-300">Espaço</kbd> Play/Pause •{" "}
        <kbd class="px-1 rounded bg-neutral-800 text-neutral-300">,</kbd>/
        <kbd class="px-1 rounded bg-neutral-800 text-neutral-300">.</kbd> ±1 tick •{" "}
        <kbd class="px-1 rounded bg-neutral-800 text-neutral-300">F</kbd> Inverter •{" "}
        <kbd class="px-1 rounded bg-neutral-800 text-neutral-300">G</kbd> Guias
      </div>
    </aside>
  );
}
