import { For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode, isInMatchPhase } from "../../app/store";
import { getControlHints } from "../controls-data";
import { ControlHintPill } from "./Keycap";

interface ControlsHudBarProps {
  controller: GameController;
}

export function ControlsHudBar(props: ControlsHudBarProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const visible = () => isInMatchPhase(ui().phase) && effectiveMode() !== "mobile";
  const hints = () => getControlHints(effectiveMode());

  return (
    <Show when={visible()}>
      <div
        id="controlsHudBar"
        class="hidden sm:flex items-center justify-between gap-3 px-3 py-1 rounded-lg bg-[var(--card)]/75 border border-[var(--border)]/70 overflow-x-auto"
      >
        <div class="flex items-center gap-2.5 shrink-0">
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
        </div>

        <div class="flex items-center gap-2.5 shrink-0">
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
