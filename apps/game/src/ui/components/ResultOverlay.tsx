import { Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { getOpponentByIndex } from "../../game/roster";
import type { SheetKey } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";

interface ResultOverlayProps {
  controller: GameController;
}

export function ResultOverlay(props: ResultOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const result = () => ui().lastResult;
  const canAdvance = () => Boolean(result()?.canAdvanceTower);
  const portraitKey = (): SheetKey =>
    result()?.playerWon ? ui().selectedPlayer : getOpponentByIndex(ui().currentOppIndex).id;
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
      class="absolute inset-0 z-20 bg-[#07090f]/[0.9] flex flex-col items-center p-3 sm:p-4 short-landscape:p-2 text-white text-center overflow-y-auto subtle-scroll"
      classList={{ hidden: ui().phase !== "match_end" }}
    >
      <div class="my-auto modal-pop arcade-panel arcade-panel-accent w-full max-w-xl p-4 sm:p-6 short-landscape:p-3 space-y-3 sm:space-y-4 short-landscape:space-y-2">
        <div class="space-y-1 short-landscape:space-y-0.5">
          <small
            id="resultBadge"
            class="inline-block font-display font-black uppercase tracking-[0.2em] px-3 py-0.5 bg-amber-400/15 text-amber-300 border border-amber-400/50 text-xs sm:text-sm"
          >
            {result()?.badge ?? ""}
          </small>

          <h2
            id="resultTitle"
            class="font-display text-2xl sm:text-4xl short-landscape:text-2xl font-black italic tracking-wide uppercase"
            classList={{
              "text-amber-400": Boolean(result()?.playerWon),
              "text-red-500": result() !== null && !result()?.playerWon,
            }}
          >
            {result()?.title ?? ""}
          </h2>
        </div>

        <Show when={result()?.unlockedEvilPedro}>
          <div class="bg-amber-400/15 border-2 border-amber-400 px-3 py-2 short-landscape:py-1 text-center space-y-0.5">
            <div class="font-display text-sm sm:text-base font-black uppercase tracking-wider text-amber-300">
              👑 DESBLOQUEADO: PEDRO EVIL DOURADO!!
            </div>
            <small class="block text-amber-100/90 text-xs sm:text-sm">
              Agora você pode jogar como Pedro Evil &amp; o Magnânimo Sapo Dourado no Mapa e na
              Briga de Rua!
            </small>
          </div>
        </Show>

        <div class="flex items-center gap-3 bg-[#090b10] border border-slate-700 border-l-4 border-l-amber-400 p-2.5 sm:p-3 short-landscape:p-2 text-left">
          <div
            id="resultPortrait"
            role="img"
            aria-label={result()?.speaker ?? "Portrait"}
            class="w-14 h-14 sm:w-16 sm:h-16 short-landscape:w-11 short-landscape:h-11 border-2 border-amber-400 shrink-0"
            style={getPortraitBgStyle(portraitKey())}
          />
          <div class="min-w-0">
            <div
              id="resultSpeaker"
              class="font-display text-sm sm:text-base font-black text-amber-400 uppercase tracking-wider"
            >
              {result()?.speaker ?? ""}
            </div>
            <p
              id="resultQuote"
              class="text-sm sm:text-base short-landscape:text-xs short-landscape:line-clamp-2 text-slate-100 italic mt-0.5 leading-snug"
            >
              {result()?.quote ?? ""}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 justify-center pt-1 short-landscape:pt-0">
          <Show when={canAdvance()}>
            <button
              id="nextFightBtn"
              type="button"
              onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
              onClick={() => props.controller.advanceTower()}
              class="arcade-btn-frame arcade-btn-primary px-4 sm:px-5 py-2.5 sm:py-2 short-landscape:py-1.5 text-sm sm:text-base"
              classList={{ "is-focused": ui().overlayFocusIndex === 0 }}
            >
              {ui().overlayFocusIndex === 0 ? "▶ " : ""}PRÓXIMA BATALHA
            </button>
          </Show>
          <button
            id="rematchBtn"
            type="button"
            onMouseEnter={() => props.controller.setOverlayFocusIndex(rematchIdx())}
            onClick={() => props.controller.rematch()}
            class="arcade-btn-frame px-4 sm:px-5 py-2.5 sm:py-2 short-landscape:py-1.5 text-sm sm:text-base"
            classList={{ "is-focused": ui().overlayFocusIndex === rematchIdx() }}
          >
            {ui().overlayFocusIndex === rematchIdx() ? "▶ " : ""}REVANCHE
          </button>
          <button
            id="backMenuBtn"
            type="button"
            onMouseEnter={() => props.controller.setOverlayFocusIndex(menuIdx())}
            onClick={() => props.controller.goMenu()}
            class="arcade-btn-frame px-4 py-2.5 sm:py-2 short-landscape:py-1.5 text-sm sm:text-base"
            classList={{ "is-focused": ui().overlayFocusIndex === menuIdx() }}
          >
            {ui().overlayFocusIndex === menuIdx() ? "▶ " : ""}MENU
          </button>
        </div>

        <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
          <small class="block font-mono text-slate-400">{navLegend()}</small>
        </Show>
      </div>
    </div>
  );
}
