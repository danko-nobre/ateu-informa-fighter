import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { PEDRO_PORTRAIT_URL } from "../../platform/assets";

interface ResultOverlayProps {
  controller: GameController;
}

export function ResultOverlay(props: ResultOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const result = () => ui().lastResult;
  const canAdvance = () => Boolean(result()?.canAdvanceTower);
  const effectiveMode = () => getEffectiveInputMode(ui());

  const rematchIdx = () => (canAdvance() ? 1 : 0);
  const menuIdx = () => (canAdvance() ? 2 : 1);

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "←→ Escolher • A Confirmar • B Menu"
      : "←→ Escolher • Enter Confirmar • Esc Menu";

  return (
    <div
      id="resultOverlay"
      class="absolute inset-0 z-20 bg-black/[0.88] backdrop-blur-sm flex flex-col items-center justify-center p-4 text-white text-center space-y-3"
      classList={{ hidden: ui().phase !== "match_end" }}
    >
      <div
        id="resultBadge"
        class="text-[11px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40"
      >
        {result()?.badge ?? ""}
      </div>

      <h2
        id="resultTitle"
        class="text-2xl sm:text-4xl font-black tracking-tight"
        classList={{
          "text-amber-400": Boolean(result()?.playerWon),
          "text-red-500": result() !== null && !result()?.playerWon,
        }}
      >
        {result()?.title ?? ""}
      </h2>

      <div class="flex items-center gap-3 bg-neutral-900/95 border border-neutral-700 rounded-xl p-2.5 max-w-md w-full text-left">
        <img
          id="resultPortrait"
          src={PEDRO_PORTRAIT_URL}
          class="w-14 h-14 rounded-lg border-2 border-amber-400 object-cover shrink-0"
          alt="Portrait"
        />
        <div class="min-w-0">
          <div id="resultSpeaker" class="text-[11px] font-black text-amber-400 uppercase">
            {result()?.speaker ?? ""}
          </div>
          <p id="resultQuote" class="text-xs sm:text-sm text-neutral-100 italic mt-0.5">
            {result()?.quote ?? ""}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 justify-center">
        <button
          id="nextFightBtn"
          type="button"
          onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
          onClick={() => props.controller.advanceTower()}
          class="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm shadow-[0_3px_0_#92400e] cursor-pointer transition"
          classList={{
            hidden: !canAdvance(),
            "ring-2 ring-white scale-[1.04]": canAdvance() && ui().overlayFocusIndex === 0,
          }}
        >
          PRÓXIMA BATALHA
        </button>
        <button
          id="rematchBtn"
          type="button"
          onMouseEnter={() => props.controller.setOverlayFocusIndex(rematchIdx())}
          onClick={() => props.controller.rematch()}
          class="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-white font-bold text-xs sm:text-sm cursor-pointer transition"
          classList={{
            "ring-2 ring-amber-300 border-amber-300 bg-amber-400/20":
              ui().overlayFocusIndex === rematchIdx(),
          }}
        >
          REVANCHE
        </button>
        <button
          id="backMenuBtn"
          type="button"
          onMouseEnter={() => props.controller.setOverlayFocusIndex(menuIdx())}
          onClick={() => props.controller.goMenu()}
          class="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs sm:text-sm cursor-pointer transition"
          classList={{
            "ring-2 ring-amber-300 border-amber-300 text-white":
              ui().overlayFocusIndex === menuIdx(),
          }}
        >
          MENU
        </button>
      </div>

      <div class="text-[10px] font-mono text-white/45">{navLegend()}</div>
    </div>
  );
}
