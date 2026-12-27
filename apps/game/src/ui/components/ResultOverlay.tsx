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
      class="absolute inset-0 z-20 bg-[#07090f]/[0.9] flex flex-col items-center justify-center p-4 text-white text-center"
      classList={{ hidden: ui().phase !== "match_end" }}
    >
      <div class="modal-pop arcade-panel arcade-panel-accent w-full max-w-lg p-5 sm:p-6 space-y-4">
        <div class="space-y-1">
          <div
            id="resultBadge"
            class="inline-block font-display text-[11px] font-black uppercase tracking-[0.2em] px-3 py-0.5 bg-amber-400/15 text-amber-300 border border-amber-400/50"
          >
            {result()?.badge ?? ""}
          </div>

          <h2
            id="resultTitle"
            class="font-display text-3xl sm:text-4xl font-black italic tracking-wide uppercase"
            classList={{
              "text-amber-400": Boolean(result()?.playerWon),
              "text-red-500": result() !== null && !result()?.playerWon,
            }}
          >
            {result()?.title ?? ""}
          </h2>
        </div>

        <Show when={result()?.unlockedEvilPedro}>
          <div class="bg-amber-400/15 border-2 border-amber-400 px-3 py-2 text-center space-y-0.5">
            <div class="font-display text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300">
              👑 DESBLOQUEADO: PEDRO EVIL DOURADO!!
            </div>
            <div class="text-[11px] text-amber-100/90">
              Agora você pode jogar como Pedro Evil &amp; o Magnânimo Sapo Dourado no Mapa e na
              Briga de Rua!
            </div>
          </div>
        </Show>

        <div class="flex items-center gap-3 bg-[#090b10] border border-slate-700 border-l-4 border-l-amber-400 p-3 text-left">
          <div
            id="resultPortrait"
            role="img"
            aria-label={result()?.speaker ?? "Portrait"}
            class="w-14 h-14 border-2 border-amber-400 shrink-0"
            style={getPortraitBgStyle(portraitKey())}
          />
          <div class="min-w-0">
            <div
              id="resultSpeaker"
              class="font-display text-xs font-black text-amber-400 uppercase tracking-wider"
            >
              {result()?.speaker ?? ""}
            </div>
            <p
              id="resultQuote"
              class="text-xs sm:text-sm text-slate-100 italic mt-0.5 leading-snug"
            >
              {result()?.quote ?? ""}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2 justify-center pt-1">
          <button
            id="nextFightBtn"
            type="button"
            onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
            onClick={() => props.controller.advanceTower()}
            class="arcade-btn-frame arcade-btn-primary px-5 py-2 text-xs sm:text-sm"
            classList={{
              hidden: !canAdvance(),
              "is-focused": canAdvance() && ui().overlayFocusIndex === 0,
            }}
          >
            {canAdvance() && ui().overlayFocusIndex === 0 ? "▶ " : ""}PRÓXIMA BATALHA
          </button>
          <button
            id="rematchBtn"
            type="button"
            onMouseEnter={() => props.controller.setOverlayFocusIndex(rematchIdx())}
            onClick={() => props.controller.rematch()}
            class="arcade-btn-frame px-5 py-2 text-xs sm:text-sm"
            classList={{ "is-focused": ui().overlayFocusIndex === rematchIdx() }}
          >
            {ui().overlayFocusIndex === rematchIdx() ? "▶ " : ""}REVANCHE
          </button>
          <button
            id="backMenuBtn"
            type="button"
            onMouseEnter={() => props.controller.setOverlayFocusIndex(menuIdx())}
            onClick={() => props.controller.goMenu()}
            class="arcade-btn-frame px-4 py-2 text-xs sm:text-sm"
            classList={{ "is-focused": ui().overlayFocusIndex === menuIdx() }}
          >
            {ui().overlayFocusIndex === menuIdx() ? "▶ " : ""}MENU
          </button>
        </div>

        <div class="text-[10px] font-mono text-slate-400">{navLegend()}</div>
      </div>
    </div>
  );
}
