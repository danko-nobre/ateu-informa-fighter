import { For, Show } from "solid-js";
import type { GameController } from "../../app/controller";

interface KeycastOverlayProps {
  controller: GameController;
}

export function KeycastOverlay(props: KeycastOverlayProps) {
  const ui = () => props.controller.uiStore.ui;

  return (
    <Show when={ui().keycastEnabled && ui().keycastChips.length > 0}>
      <div
        id="keycastOverlay"
        class="pointer-events-none select-none absolute bottom-3 left-3 z-30 flex items-center gap-1.5 flex-wrap max-w-[70%]"
      >
        <For each={ui().keycastChips}>
          {(chip) => (
            <span
              class="inline-flex items-center gap-1 px-2 py-1 rounded-md font-mono text-xs font-black border transition-transform"
              classList={{
                "keycap-accent scale-105": chip.held,
                "keycap opacity-90": !chip.held,
              }}
              style={{ opacity: chip.fade }}
            >
              <span>{chip.label}</span>
              <Show when={chip.count > 1}>
                <span class="text-[10px] opacity-80">×{chip.count}</span>
              </Show>
            </span>
          )}
        </For>
      </div>
    </Show>
  );
}
