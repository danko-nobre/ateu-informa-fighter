import { For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { isInMatchPhase } from "../../app/store";
import { getControlHints } from "../controls-data";
import { ControlHintPill } from "./Keycap";

interface ControlsHudBarProps {
  controller: GameController;
}

export function ControlsHudBar(props: ControlsHudBarProps) {
  const ui = () => props.controller.uiStore.ui;
  const visible = () => isInMatchPhase(ui().phase) && ui().activeInputMode !== "mobile";
  const hints = () => getControlHints(ui().activeInputMode);

  return (
    <Show when={visible()}>
      <div
        id="controlsHudBar"
        class="hidden sm:flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] overflow-x-auto"
      >
        <div class="flex items-center gap-3 shrink-0">
          <span class="text-[9px] font-black uppercase tracking-widest text-amber-400">Mover</span>
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <span class="text-[9px] font-black uppercase tracking-widest text-amber-400">Golpes</span>
          <For each={hints().actions}>
            {(item) => (
              <ControlHintPill
                item={item}
                highlight={Boolean(item.isSuper && ui().superReady)}
                compact
              />
            )}
          </For>
        </div>
      </div>
    </Show>
  );
}
