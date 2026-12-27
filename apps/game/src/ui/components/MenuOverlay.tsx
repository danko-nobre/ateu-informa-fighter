import { For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION } from "../../game/constants";
import { getChapterForOpponent, getOpponentByIndex, OPPONENTS } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { getPortraitBgStyle } from "../../platform/assets";
import { getControlHints } from "../controls-data";
import { GalleryPanel } from "./GalleryPanel";
import { ControlHintPill } from "./Keycap";
import { SettingsPanel } from "./SettingsPanel";

interface MenuOverlayProps {
  controller: GameController;
}

const ARCADE_BG_URL = assetUrl("/stages/praca_vermelha/background.jpg?v=7");
const BRAWLER_BG_URL = assetUrl("/stages/vale_do_nilo/background.webp?v=1");
const LOGO_URL = assetUrl("/logo.png?v=7");

export function MenuOverlay(props: MenuOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const hints = () => getControlHints(effectiveMode());

  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");
  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const hasArcadeSave = () => ui().arcadeHasSave && ui().arcadeSavedOppIndex > 0;
  const savedOpp = () => getOpponentByIndex(ui().arcadeSavedOppIndex);
  const savedChapter = () => getChapterForOpponent(savedOpp().id);
  const savedDiffLabel = () =>
    ui().arcadeSavedDifficulty === "hard"
      ? "HARDCORE"
      : ui().arcadeSavedDifficulty === "easy"
        ? "FÁCIL"
        : "NORMAL";

  const isRoot = () => ui().menuScreen === "root";

  return (
    <div
      id="menuOverlay"
      class="absolute inset-0 z-20 bg-[#090b10]/[0.95] flex flex-col items-center p-2 sm:p-4 text-white overflow-y-auto subtle-scroll"
      style={{
        "background-image":
          "repeating-linear-gradient(-35deg, rgba(250,204,21,0.025) 0 12px, transparent 12px 28px), radial-gradient(ellipse at 50% 35%, rgba(28,39,62,0.88) 0%, rgba(9,11,16,0.95) 75%)",
      }}
      classList={{ hidden: ui().phase !== "menu" }}
    >
      <div class="w-full flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-400 select-none shrink-0">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 bg-red-500 live-dot" />
          ARCADE EDITION
        </span>
        <Show when={!isRoot()}>
          <img
            src={LOGO_URL}
            alt="Ateu Informa Fighter II"
            class="h-6 sm:h-8 w-auto object-contain opacity-90"
          />
        </Show>
        <span>v{APP_VERSION}</span>
      </div>

      <div class="w-full flex-1 flex flex-col items-center justify-center min-h-0 py-1 sm:py-2">
        <Switch>
          <Match when={ui().menuScreen === "root"}>
            <div class="menu-screen-enter w-full max-w-sm flex flex-col items-center justify-center gap-3 sm:gap-5">
              <div class="relative flex flex-col items-center">
                <div
                  class="absolute -inset-6 rounded-full pointer-events-none opacity-65"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(239,68,68,0.1) 42%, transparent 72%)",
                  }}
                />
                <img
                  src={LOGO_URL}
                  id="menuLogo"
                  alt="Ateu Informa Fighter II"
                  class="logo-hero relative h-20 sm:h-32 md:h-36 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.95)] select-none"
                />
              </div>

              <div class="w-full max-w-[280px] sm:max-w-[310px] flex flex-col gap-1.5 sm:gap-2">
                <button
                  id="menuPlayBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                  onClick={() => props.controller.setMenuScreen("play")}
                  class="arcade-btn-frame w-full py-2 sm:py-2.5 px-4 sm:px-5 justify-between text-xs sm:text-base"
                  classList={{ "is-focused": ui().menuFocusIndex === 0 }}
                >
                  <span class="inline-flex items-center gap-2">
                    <span class="w-3 text-[10px] sm:text-xs">
                      {ui().menuFocusIndex === 0 ? "▶" : ""}
                    </span>
                    JOGAR
                  </span>
                  <span class="text-[9px] sm:text-[10px] font-mono opacity-80">
                    {hasArcadeSave() ? "SAVE ATIVO" : "2 MODOS"}
                  </span>
                </button>

                <button
                  id="menuGalleryBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                  onClick={() => props.controller.setMenuScreen("gallery")}
                  class="arcade-btn-frame w-full py-2 sm:py-2.5 px-4 sm:px-5 justify-between text-xs sm:text-base"
                  classList={{ "is-focused": ui().menuFocusIndex === 1 }}
                >
                  <span class="inline-flex items-center gap-2">
                    <span class="w-3 text-[10px] sm:text-xs">
                      {ui().menuFocusIndex === 1 ? "▶" : ""}
                    </span>
                    ACERVO / ARTBOOK
                  </span>
                  <span class="text-[9px] sm:text-[10px] font-mono opacity-75">
                    FALAS • SOM • ARTES
                  </span>
                </button>

                <button
                  id="menuSettingsBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                  onClick={() => props.controller.setMenuScreen("settings")}
                  class="arcade-btn-frame w-full py-2 sm:py-2.5 px-4 sm:px-5 justify-between text-xs sm:text-base"
                  classList={{ "is-focused": ui().menuFocusIndex === 2 }}
                >
                  <span class="inline-flex items-center gap-2">
                    <span class="w-3 text-[10px] sm:text-xs">
                      {ui().menuFocusIndex === 2 ? "▶" : ""}
                    </span>
                    CONFIGURAR
                  </span>
                  <span class="text-[9px] sm:text-[10px] font-mono opacity-75">SOM • CONTROLE</span>
                </button>
              </div>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="menu-screen-enter w-full max-w-4xl flex flex-col gap-2 sm:gap-3 px-1">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="font-display text-[10px] font-black uppercase tracking-[0.22em] text-amber-400">
                    SELECIONE O MODO DE JOGO
                  </div>
                  <div class="hidden sm:block text-[11px] text-slate-400">
                    Use ← → para alternar no carrossel ou clique no modo desejado
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => props.controller.backMenu()}
                  class="arcade-btn-frame px-3 py-1 text-[11px] gap-1.5"
                >
                  <span>VOLTAR</span>
                  <Show when={effectiveMode() !== "mobile"}>
                    <span class="px-1 bg-black/50 border border-slate-600 font-mono text-[9px] text-amber-300">
                      {backKey()}
                    </span>
                  </Show>
                </button>
              </div>

              <div class="relative flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  aria-label="Modo anterior"
                  onClick={() =>
                    props.controller.setMenuFocusIndex(ui().menuFocusIndex === 0 ? 1 : 0)
                  }
                  class="hidden sm:inline-flex w-8 h-16 shrink-0 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-600 text-lg font-black text-amber-300 cursor-pointer transition-colors"
                >
                  ‹
                </button>

                <div class="flex-1 grid grid-cols-2 gap-2 sm:gap-3">
                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                    onClick={() => props.controller.triggerArcadeMode()}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-4 min-h-[190px] sm:min-h-[268px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_26px_rgba(250,204,21,0.22)] scale-[1.01]":
                        ui().menuFocusIndex === 0,
                      "border-slate-700/80 opacity-80 hover:opacity-100": ui().menuFocusIndex !== 0,
                    }}
                  >
                    <div
                      class="mode-card-bg absolute inset-0 bg-cover bg-center opacity-50 pointer-events-none"
                      style={{ "background-image": `url('${ARCADE_BG_URL}')` }}
                    />
                    <div
                      class="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(9,11,16,0.35) 0%, rgba(9,11,16,0.72) 52%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1.5 flex-wrap">
                      <span class="px-2 py-0.5 bg-red-600 text-white font-display text-[9.5px] font-black uppercase tracking-widest">
                        1v1 • 6 CAPÍTULOS
                      </span>
                      <Show when={hasArcadeSave()}>
                        <span class="px-2 py-0.5 bg-amber-400 text-black font-mono text-[9px] font-black uppercase">
                          SAVE {ui().arcadeSavedOppIndex}/{OPPONENTS.length} • {savedDiffLabel()}
                        </span>
                      </Show>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 sm:gap-3 my-1 sm:my-2">
                      <div
                        class="w-11 h-11 sm:w-14 sm:h-14 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-lg sm:text-2xl font-black italic text-amber-400 drop-shadow">
                        VS
                      </span>
                      <div
                        class="w-11 h-11 sm:w-14 sm:h-14 border-2 border-red-500 shadow-lg"
                        style={getPortraitBgStyle(hasArcadeSave() ? savedOpp().id : "grande_lider")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5">
                      <div>
                        <h3 class="font-display text-sm sm:text-xl font-black italic uppercase tracking-wide text-white leading-tight">
                          MODO ARCADE (1v1)
                        </h3>
                        <p class="hidden sm:block text-[11px] text-slate-300 leading-snug mt-0.5">
                          Campanha de 15 lutas pelo mapa + Luta Rápida livre contra qualquer
                          desafiante.
                        </p>
                      </div>
                      <button
                        id="startArcadeBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.triggerArcadeMode();
                        }}
                        class="arcade-btn-frame w-full py-1.5 sm:py-2 px-3 text-[11px] sm:text-xs justify-between"
                        classList={{
                          "arcade-btn-primary is-focused": ui().menuFocusIndex === 0,
                        }}
                      >
                        <span>
                          {ui().menuFocusIndex === 0 ? "▶ " : ""}
                          {hasArcadeSave() ? "CONTINUAR / NOVO" : "ENTRAR NO ARCADE"}
                        </span>
                        <Show when={effectiveMode() !== "mobile" && ui().menuFocusIndex === 0}>
                          <span class="px-1 bg-black/30 border border-black/40 font-mono text-[8.5px]">
                            {confirmKey()}
                          </span>
                        </Show>
                      </button>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                    onClick={() => props.controller.openBrawlerMode()}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-4 min-h-[190px] sm:min-h-[268px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_26px_rgba(250,204,21,0.22)] scale-[1.01]":
                        ui().menuFocusIndex === 1,
                      "border-slate-700/80 opacity-80 hover:opacity-100": ui().menuFocusIndex !== 1,
                    }}
                  >
                    <div
                      class="mode-card-bg absolute inset-0 bg-cover bg-center opacity-55 pointer-events-none"
                      style={{ "background-image": `url('${BRAWLER_BG_URL}')` }}
                    />
                    <div
                      class="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(9,11,16,0.3) 0%, rgba(9,11,16,0.72) 52%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1.5 flex-wrap">
                      <span class="px-2 py-0.5 bg-amber-600 text-white font-display text-[9.5px] font-black uppercase tracking-widest">
                        BEAT &apos;EM UP • 4 ZONAS
                      </span>
                      <Show when={ui().brawlerHasCheckpoint}>
                        <span class="px-2 py-0.5 bg-emerald-400 text-black font-mono text-[9px] font-black uppercase">
                          CHECKPOINT
                        </span>
                      </Show>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 sm:gap-3 my-1 sm:my-2">
                      <div
                        class="w-11 h-11 sm:w-14 sm:h-14 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-lg sm:text-2xl font-black italic text-amber-400 drop-shadow">
                        VS
                      </span>
                      <div
                        class="w-11 h-11 sm:w-14 sm:h-14 border-2 border-amber-400 shadow-lg"
                        style={getPortraitBgStyle("pavanaton")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5">
                      <div>
                        <h3 class="font-display text-sm sm:text-xl font-black italic uppercase tracking-wide text-white leading-tight">
                          BRIGA DE RUA — VALE DO NILO
                        </h3>
                        <p class="hidden sm:block text-[11px] text-slate-300 leading-snug mt-0.5">
                          Porradaria estilo Streets of Rage com ondas de inimigos, upgrades e
                          Pavanaton no final.
                        </p>
                      </div>
                      <button
                        id="startBrawlerBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.openBrawlerMode();
                        }}
                        class="arcade-btn-frame w-full py-1.5 sm:py-2 px-3 text-[11px] sm:text-xs justify-between"
                        classList={{
                          "arcade-btn-primary is-focused": ui().menuFocusIndex === 1,
                        }}
                      >
                        <span>{ui().menuFocusIndex === 1 ? "▶ " : ""}ENTRAR NA BRIGA DE RUA</span>
                        <Show when={effectiveMode() !== "mobile" && ui().menuFocusIndex === 1}>
                          <span class="px-1 bg-black/30 border border-black/40 font-mono text-[8.5px]">
                            {confirmKey()}
                          </span>
                        </Show>
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Próximo modo"
                  onClick={() =>
                    props.controller.setMenuFocusIndex(ui().menuFocusIndex === 0 ? 1 : 0)
                  }
                  class="hidden sm:inline-flex w-8 h-16 shrink-0 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-600 text-lg font-black text-amber-300 cursor-pointer transition-colors"
                >
                  ›
                </button>
              </div>

              <div class="flex items-center justify-center gap-2">
                <button
                  type="button"
                  aria-label="Modo Arcade"
                  onClick={() => props.controller.setMenuFocusIndex(0)}
                  class="h-1.5 transition-all cursor-pointer"
                  classList={{
                    "w-7 bg-amber-400": ui().menuFocusIndex === 0,
                    "w-2.5 bg-slate-600 hover:bg-slate-400": ui().menuFocusIndex !== 0,
                  }}
                />
                <button
                  type="button"
                  aria-label="Briga de Rua"
                  onClick={() => props.controller.setMenuFocusIndex(1)}
                  class="h-1.5 transition-all cursor-pointer"
                  classList={{
                    "w-7 bg-amber-400": ui().menuFocusIndex === 1,
                    "w-2.5 bg-slate-600 hover:bg-slate-400": ui().menuFocusIndex !== 1,
                  }}
                />
              </div>
            </div>

            <Show when={ui().arcadePromptMode !== "closed"}>
              <div
                class="absolute inset-0 z-30 bg-[#05070d]/88 flex items-center justify-center p-4"
                onClick={() => props.controller.setArcadePromptMode("closed")}
              >
                <div
                  class="modal-pop arcade-panel arcade-panel-accent w-full max-w-md p-4 sm:p-5 space-y-3 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Switch>
                    <Match when={ui().arcadePromptMode === "choose"}>
                      <div class="space-y-1 border-b border-slate-700/80 pb-2">
                        <div class="font-display text-[10px] font-black uppercase tracking-[0.22em] text-amber-400">
                          CAMPANHA ARCADE EM ANDAMENTO
                        </div>
                        <h3 class="font-display text-xl sm:text-2xl font-black italic uppercase text-white">
                          CONTINUAR OU RECOMEÇAR?
                        </h3>
                        <div class="text-[11px] font-mono text-amber-300">
                          CAP.{savedChapter().number} • {savedOpp().shortName} •{" "}
                          {ui().arcadeSavedOppIndex}/{OPPONENTS.length} VITÓRIAS •{" "}
                          {savedDiffLabel()}
                        </div>
                      </div>

                      <div class="flex flex-col gap-2">
                        <button
                          id="continueArcadeBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(0)}
                          onClick={() => {
                            props.controller.setArcadePromptMode("closed");
                            props.controller.continueArcadeSave();
                          }}
                          class="arcade-btn-frame arcade-btn-primary w-full py-2.5 px-4 text-xs sm:text-sm justify-between"
                          classList={{ "is-focused": ui().arcadePromptFocus === 0 }}
                        >
                          <span>{ui().arcadePromptFocus === 0 ? "▶ " : ""}CONTINUAR ARCADE</span>
                          <span class="font-mono text-[10px] opacity-85">
                            {ui().arcadeSavedOppIndex}/{OPPONENTS.length}
                          </span>
                        </button>

                        <button
                          id="restartArcadePromptBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(1)}
                          onClick={() => props.controller.setArcadePromptMode("confirm_reset")}
                          class="arcade-btn-frame w-full py-2 px-4 text-xs sm:text-sm justify-between"
                          classList={{ "is-focused": ui().arcadePromptFocus === 1 }}
                        >
                          <span>{ui().arcadePromptFocus === 1 ? "▶ " : ""}RECOMEÇAR DO ZERO</span>
                          <span class="font-mono text-[9.5px] text-red-400">CAP. 1</span>
                        </button>

                        <button
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(2)}
                          onClick={() => props.controller.setArcadePromptMode("closed")}
                          class="arcade-btn-frame w-full py-1.5 px-4 text-xs justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 2 }}
                        >
                          {ui().arcadePromptFocus === 2 ? "▶ " : ""}CANCELAR
                        </button>
                      </div>
                    </Match>

                    <Match when={ui().arcadePromptMode === "confirm_reset"}>
                      <div class="space-y-1.5 border-b border-red-500/40 pb-2.5">
                        <div class="inline-block px-2.5 py-0.5 bg-red-600/20 border border-red-500 text-red-400 font-display text-[10px] font-black uppercase tracking-[0.2em]">
                          ⚠ AVISO DE PROGRESSO
                        </div>
                        <h3 class="font-display text-lg sm:text-xl font-black italic uppercase text-white">
                          RECOMEÇAR A CAMPANHA?
                        </h3>
                        <p class="text-xs text-slate-200 leading-relaxed">
                          Todo o seu progresso atual (
                          <strong class="text-amber-300">
                            {ui().arcadeSavedOppIndex}/{OPPONENTS.length} vitórias •{" "}
                            {savedDiffLabel()}
                          </strong>
                          ) será perdido e a campanha voltará para o Capítulo 1.
                        </p>
                        <p class="text-[10.5px] font-mono text-emerald-300/90">
                          Personagens desbloqueados continuam salvos permanentemente.
                        </p>
                      </div>

                      <div class="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(0)}
                          onClick={() => props.controller.setArcadePromptMode("choose")}
                          class="arcade-btn-frame py-2 px-3 text-xs justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 0 }}
                        >
                          {ui().arcadePromptFocus === 0 ? "▶ " : ""}CANCELAR
                        </button>
                        <button
                          id="confirmRestartArcadeBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(1)}
                          onClick={() => {
                            props.controller.setArcadePromptMode("closed");
                            props.controller.resetArcadeSave();
                          }}
                          class="arcade-btn-frame py-2 px-3 text-xs justify-center"
                          classList={{
                            "is-focused": ui().arcadePromptFocus === 1,
                            "text-red-300": ui().arcadePromptFocus !== 1,
                          }}
                        >
                          {ui().arcadePromptFocus === 1 ? "▶ " : ""}SIM, RECOMEÇAR
                        </button>
                      </div>
                    </Match>
                  </Switch>
                </div>
              </div>
            </Show>
          </Match>

          <Match when={ui().menuScreen === "gallery"}>
            <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
              <GalleryPanel controller={props.controller} />
            </div>
          </Match>

          <Match when={ui().menuScreen === "settings"}>
            <div class="menu-screen-enter w-full flex justify-center">
              <SettingsPanel controller={props.controller} />
            </div>
          </Match>
        </Switch>
      </div>

      <div
        id="kbGuideRow"
        class="hidden sm:flex w-full max-w-3xl flex-col items-center gap-1 text-center pt-1 shrink-0"
        classList={{
          "!hidden":
            effectiveMode() === "mobile" ||
            ui().menuScreen === "settings" ||
            ui().menuScreen === "gallery",
        }}
      >
        <div class="flex items-center justify-center gap-x-3 gap-y-1 flex-wrap">
          <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
          <span class="text-slate-600 hidden sm:inline">|</span>
          <For each={hints().actions}>
            {(item) => <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />}
          </For>
        </div>
      </div>
    </div>
  );
}
