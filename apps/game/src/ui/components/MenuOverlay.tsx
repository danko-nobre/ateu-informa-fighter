import { For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION, DIFFICULTY_OPTIONS } from "../../game/constants";
import { getChapterForOpponent, getOpponentByIndex, OPPONENTS } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { getPortraitBgStyle, STAGE_URLS } from "../../platform/assets";
import { getControlHints } from "../controls-data";
import { GalleryPanel } from "./GalleryPanel";
import { ControlHintPill } from "./Keycap";
import { QuickMatchPanel } from "./QuickMatchPanel";
import { SettingsPanel } from "./SettingsPanel";
import { TrainingPanel } from "./TrainingPanel";

interface MenuOverlayProps {
  controller: GameController;
}

const ARCADE_BG_URL = STAGE_URLS.kremlin;
const QUICK_BG_URL = STAGE_URLS.olavismo;
const BRAWLER_BG_URL = STAGE_URLS.nile;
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

  const pendingDiffHint = () =>
    ui().pendingArcadeDifficulty === "hard"
      ? "⚠ Interferências do Grande Líder • Zere para liberar Pedro Evil"
      : ui().pendingArcadeDifficulty === "easy"
        ? "IA relaxada • Sem interferências extras"
        : "Experiência padrão • Dificuldade travada durante a campanha";

  function stepCarousel(delta: -1 | 1): void {
    const next = (ui().menuFocusIndex + delta + 4) % 4;
    props.controller.setMenuFocusIndex(next);
  }

  return (
    <div
      id="menuOverlay"
      class="absolute inset-0 z-20 bg-[#090b10]/[0.95] flex flex-col items-center p-2 sm:p-4 text-white overflow-y-auto subtle-scroll"
      style={{
        "background-image": isRoot()
          ? "radial-gradient(ellipse 58% 46% at 50% 34%, rgba(250,204,21,0.14) 0%, rgba(239,68,68,0.06) 36%, transparent 68%), repeating-linear-gradient(-35deg, rgba(250,204,21,0.025) 0 12px, transparent 12px 28px), radial-gradient(ellipse at 50% 38%, rgba(28,39,62,0.86) 0%, rgba(9,11,16,0.96) 76%)"
          : "repeating-linear-gradient(-35deg, rgba(250,204,21,0.025) 0 12px, transparent 12px 28px), radial-gradient(ellipse at 50% 35%, rgba(28,39,62,0.88) 0%, rgba(9,11,16,0.95) 75%)",
      }}
      classList={{ hidden: ui().phase !== "menu" }}
    >
      <div class="relative w-full h-9 sm:h-10 flex items-center justify-between gap-2 select-none shrink-0">
        <small class="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider sm:tracking-widest text-slate-400 whitespace-nowrap text-xs sm:text-sm">
          <span class="w-2 h-2 bg-red-500 live-dot shrink-0" />
          ARCADE EDITION
        </small>
        <Show when={!isRoot()}>
          <img
            src={LOGO_URL}
            alt="Ateu Informa Fighter II"
            class="hidden sm:block absolute left-1/2 -translate-x-1/2 h-7 sm:h-9 w-auto object-contain opacity-90 pointer-events-none"
          />
        </Show>
        <div class="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
          <small class="font-mono uppercase tracking-wider sm:tracking-widest text-slate-400 whitespace-nowrap text-xs sm:text-sm">
            v{APP_VERSION}
          </small>
          <button
            id="menuFullscreenBtn"
            type="button"
            title={ui().fullscreen ? "Sair da tela cheia" : "Tela cheia"}
            aria-label={ui().fullscreen ? "Sair da tela cheia" : "Tela cheia"}
            onClick={() => props.controller.toggleFullscreen()}
            class="arcade-btn-frame px-2 sm:px-2.5 py-1 text-xs sm:text-sm gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            classList={{ "is-active": ui().fullscreen }}
          >
            <Show
              when={ui().fullscreen}
              fallback={
                <svg
                  viewBox="0 0 16 16"
                  class="w-3.5 h-3.5 stroke-current fill-none shrink-0"
                  stroke-width="1.8"
                  stroke-linecap="square"
                  aria-hidden="true"
                >
                  <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />
                </svg>
              }
            >
              <svg
                viewBox="0 0 16 16"
                class="w-3.5 h-3.5 stroke-current fill-none shrink-0"
                stroke-width="1.8"
                stroke-linecap="square"
                aria-hidden="true"
              >
                <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
              </svg>
            </Show>
            <span>TELA CHEIA</span>
          </button>
        </div>
      </div>

      <div class="w-full flex-1 flex flex-col items-center justify-center min-h-0 py-1 sm:py-2 short-landscape:py-0.5">
        <Switch>
          <Match when={ui().menuScreen === "root"}>
            <div class="menu-screen-enter w-full max-w-sm flex flex-col items-center justify-center gap-4 sm:gap-5 short-landscape:gap-2">
              <img
                src={LOGO_URL}
                id="menuLogo"
                alt="Ateu Informa Fighter II"
                class="logo-hero h-24 sm:h-32 md:h-36 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.95)] select-none"
              />

              <div class="w-full max-w-[260px] sm:max-w-[300px] flex flex-col gap-2.5 sm:gap-2 short-landscape:gap-1.5">
                <button
                  id="menuPlayBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                  onClick={() => props.controller.setMenuScreen("play")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 0 }}
                >
                  <span>{ui().menuFocusIndex === 0 ? "▶ " : ""}JOGAR</span>
                </button>

                <button
                  id="menuGalleryBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                  onClick={() => props.controller.setMenuScreen("gallery")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 1 }}
                >
                  <span>{ui().menuFocusIndex === 1 ? "▶ " : ""}ACERVO</span>
                </button>

                <button
                  id="menuSettingsBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                  onClick={() => props.controller.setMenuScreen("settings")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 2 }}
                >
                  <span>{ui().menuFocusIndex === 2 ? "▶ " : ""}CONFIGURAR</span>
                </button>
              </div>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="menu-screen-enter w-full max-w-5xl max-h-full overflow-y-auto subtle-scroll flex flex-col gap-2 sm:gap-3 short-landscape:gap-1.5 px-1 sm:px-11 short-landscape:px-1">
              <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="font-display text-sm sm:text-base font-black uppercase tracking-[0.16em] text-amber-400 truncate">
                  SELECIONE O MODO DE JOGO
                </div>
                <button
                  type="button"
                  onClick={() => props.controller.backMenu()}
                  class="arcade-btn-frame px-2.5 sm:px-3 py-1 text-xs sm:text-base gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <span>VOLTAR</span>
                  <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                    <small class="px-1.5 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
                      {backKey()}
                    </small>
                  </Show>
                </button>
              </div>

              <div class="relative">
                <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                  <button
                    type="button"
                    aria-label="Modo anterior"
                    onClick={() => stepCarousel(-1)}
                    class="hidden sm:inline-flex absolute -left-10 top-1/2 -translate-y-1/2 w-8 h-16 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-600 text-xl font-black text-amber-300 cursor-pointer transition-colors"
                  >
                    ‹
                  </button>
                </Show>

                <div class="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 short-landscape:gap-2">
                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
                    onClick={() => props.controller.triggerArcadeMode()}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-3.5 short-landscape:p-2 min-h-[156px] sm:min-h-[278px] short-landscape:min-h-[196px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_24px_rgba(250,204,21,0.22)] scale-[1.01]":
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
                          "linear-gradient(180deg, rgba(9,11,16,0.35) 0%, rgba(9,11,16,0.74) 52%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1 flex-wrap">
                      <small class="px-1.5 py-0.5 bg-red-600 text-white font-display font-black uppercase tracking-wider leading-none text-xs short-landscape:text-[11px]">
                        CAMPANHA • 6 CAP.
                      </small>
                      <Show when={hasArcadeSave()}>
                        <small class="px-1.5 py-0.5 bg-amber-400 text-black font-mono font-black uppercase leading-none text-xs short-landscape:text-[11px]">
                          {ui().arcadeSavedOppIndex}/{OPPONENTS.length} • {savedDiffLabel()}
                        </small>
                      </Show>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 my-1">
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-base sm:text-xl short-landscape:text-base font-black italic text-amber-400">
                        VS
                      </span>
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-red-500 shadow-lg"
                        style={getPortraitBgStyle(hasArcadeSave() ? savedOpp().id : "grande_lider")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5 short-landscape:space-y-1">
                      <div>
                        <h3 class="font-display text-base sm:text-lg short-landscape:text-sm font-black italic uppercase tracking-wide text-white leading-tight">
                          MODO ARCADE
                        </h3>
                        <small class="hidden md:block short-landscape:hidden text-slate-300 leading-snug mt-0.5">
                          16 lutas pelo mapa com dificuldade fixa. Zere no Hardcore para liberar
                          Pedro Evil.
                        </small>
                      </div>
                      <button
                        id="startArcadeBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.triggerArcadeMode();
                        }}
                        class="arcade-btn-frame w-full py-1.5 short-landscape:py-1 px-2.5 text-sm sm:text-base short-landscape:text-xs justify-between"
                        classList={{ "is-focused": ui().menuFocusIndex === 0 }}
                      >
                        <span class="truncate">
                          {ui().menuFocusIndex === 0 ? "▶ " : ""}
                          {hasArcadeSave() ? "CONTINUAR / NOVO" : "INICIAR"}
                        </span>
                        <Show
                          when={
                            effectiveMode() !== "mobile" &&
                            !ui().isShortViewport &&
                            ui().menuFocusIndex === 0
                          }
                        >
                          <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                            {confirmKey()}
                          </small>
                        </Show>
                      </button>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                    onClick={() => props.controller.setMenuScreen("quick")}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-3.5 short-landscape:p-2 min-h-[156px] sm:min-h-[278px] short-landscape:min-h-[196px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_24px_rgba(250,204,21,0.22)] scale-[1.01]":
                        ui().menuFocusIndex === 1,
                      "border-slate-700/80 opacity-80 hover:opacity-100": ui().menuFocusIndex !== 1,
                    }}
                  >
                    <div
                      class="mode-card-bg absolute inset-0 bg-cover bg-center opacity-50 pointer-events-none"
                      style={{ "background-image": `url('${QUICK_BG_URL}')` }}
                    />
                    <div
                      class="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(9,11,16,0.32) 0%, rgba(9,11,16,0.74) 52%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1 flex-wrap">
                      <small class="px-1.5 py-0.5 bg-cyan-600 text-white font-display font-black uppercase tracking-wider leading-none text-xs short-landscape:text-[11px]">
                        1v1 LIVRE • {OPPONENTS.length} LUTADORES
                      </small>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 my-1">
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-base sm:text-xl short-landscape:text-base font-black italic text-amber-400">
                        VS
                      </span>
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle("brasao_armas")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5 short-landscape:space-y-1">
                      <div>
                        <h3 class="font-display text-base sm:text-lg short-landscape:text-sm font-black italic uppercase tracking-wide text-white leading-tight">
                          X1 FRANCO
                        </h3>
                        <small class="hidden md:block short-landscape:hidden text-slate-300 leading-snug mt-0.5">
                          Escolha qualquer oponente e troque a dificuldade livremente a qualquer
                          momento.
                        </small>
                      </div>
                      <button
                        id="startQuickModeBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.setMenuScreen("quick");
                        }}
                        class="arcade-btn-frame w-full py-1.5 short-landscape:py-1 px-2.5 text-sm sm:text-base short-landscape:text-xs justify-between"
                        classList={{ "is-focused": ui().menuFocusIndex === 1 }}
                      >
                        <span class="truncate">
                          {ui().menuFocusIndex === 1 ? "▶ " : ""}ESCOLHER
                        </span>
                        <Show
                          when={
                            effectiveMode() !== "mobile" &&
                            !ui().isShortViewport &&
                            ui().menuFocusIndex === 1
                          }
                        >
                          <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                            {confirmKey()}
                          </small>
                        </Show>
                      </button>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                    onClick={() => props.controller.openBrawlerMode()}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-3.5 short-landscape:p-2 min-h-[156px] sm:min-h-[278px] short-landscape:min-h-[196px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_24px_rgba(250,204,21,0.22)] scale-[1.01]":
                        ui().menuFocusIndex === 2,
                      "border-slate-700/80 opacity-80 hover:opacity-100": ui().menuFocusIndex !== 2,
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
                          "linear-gradient(180deg, rgba(9,11,16,0.3) 0%, rgba(9,11,16,0.74) 52%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1 flex-wrap">
                      <small class="px-1.5 py-0.5 bg-amber-600 text-white font-display font-black uppercase tracking-wider leading-none text-xs short-landscape:text-[11px]">
                        BEAT &apos;EM UP • 4 ZONAS
                      </small>
                      <Show when={ui().brawlerHasCheckpoint}>
                        <small class="px-1.5 py-0.5 bg-emerald-400 text-black font-mono font-black uppercase leading-none text-xs short-landscape:text-[11px]">
                          CHECKPOINT
                        </small>
                      </Show>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 my-1">
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-base sm:text-xl short-landscape:text-base font-black italic text-amber-400">
                        VS
                      </span>
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-amber-400 shadow-lg"
                        style={getPortraitBgStyle("pavanaton")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5 short-landscape:space-y-1">
                      <div>
                        <h3 class="font-display text-base sm:text-lg short-landscape:text-sm font-black italic uppercase tracking-wide text-white leading-tight">
                          BRIGA DE RUA
                        </h3>
                        <small class="hidden md:block short-landscape:hidden text-slate-300 leading-snug mt-0.5">
                          Vale do Nilo estilo Streets of Rage com ondas de inimigos e upgrades.
                        </small>
                      </div>
                      <button
                        id="startBrawlerBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.openBrawlerMode();
                        }}
                        class="arcade-btn-frame w-full py-1.5 short-landscape:py-1 px-2.5 text-sm sm:text-base short-landscape:text-xs justify-between"
                        classList={{ "is-focused": ui().menuFocusIndex === 2 }}
                      >
                        <span class="truncate">
                          {ui().menuFocusIndex === 2 ? "▶ " : ""}VALE DO NILO
                        </span>
                        <Show
                          when={
                            effectiveMode() !== "mobile" &&
                            !ui().isShortViewport &&
                            ui().menuFocusIndex === 2
                          }
                        >
                          <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                            {confirmKey()}
                          </small>
                        </Show>
                      </button>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => props.controller.setMenuFocusIndex(3)}
                    onClick={() => props.controller.setMenuScreen("training")}
                    class="mode-carousel-card border-2 bg-[#0b0f18] flex flex-col justify-between p-2.5 sm:p-3.5 short-landscape:p-2 min-h-[156px] sm:min-h-[278px] short-landscape:min-h-[196px] cursor-pointer"
                    classList={{
                      "is-active border-amber-400 shadow-[0_0_24px_rgba(250,204,21,0.22)] scale-[1.01]":
                        ui().menuFocusIndex === 3,
                      "border-slate-700/80 opacity-80 hover:opacity-100": ui().menuFocusIndex !== 3,
                    }}
                  >
                    <div
                      class="mode-card-bg absolute inset-0 opacity-35 pointer-events-none"
                      style={{
                        "background-color": "#e2e8f0",
                        "background-image":
                          "linear-gradient(to right, rgba(15,23,42,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.18) 1px, transparent 1px)",
                        "background-size": "24px 24px",
                      }}
                    />
                    <div
                      class="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(9,11,16,0.26) 0%, rgba(9,11,16,0.78) 54%, rgba(9,11,16,0.97) 100%)",
                      }}
                    />

                    <div class="relative z-10 flex items-center justify-between gap-1 flex-wrap">
                      <small class="px-1.5 py-0.5 bg-slate-100 text-slate-950 font-display font-black uppercase tracking-wider leading-none text-xs short-landscape:text-[11px]">
                        SALA BRANCA • COMBOS
                      </small>
                    </div>

                    <div class="relative z-10 flex items-center justify-center gap-2 my-1">
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-cyan-400 shadow-lg"
                        style={getPortraitBgStyle(ui().selectedPlayer)}
                      />
                      <span class="font-display text-base sm:text-xl short-landscape:text-base font-black italic text-amber-400">
                        VS
                      </span>
                      <div
                        class="w-10 h-10 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 border-2 border-slate-300 shadow-lg"
                        style={getPortraitBgStyle("velho_fascista")}
                      />
                    </div>

                    <div class="relative z-10 space-y-1.5 short-landscape:space-y-1">
                      <div>
                        <h3 class="font-display text-base sm:text-lg short-landscape:text-sm font-black italic uppercase tracking-wide text-white leading-tight">
                          TESTES
                        </h3>
                        <small class="hidden md:block short-landscape:hidden text-slate-300 leading-snug mt-0.5">
                          Treine combos em um espantalho na sala branca com tempo infinito e barra
                          cheia.
                        </small>
                      </div>
                      <button
                        id="startTrainingBtn"
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.setMenuScreen("training");
                        }}
                        class="arcade-btn-frame w-full py-1.5 short-landscape:py-1 px-2.5 text-sm sm:text-base short-landscape:text-xs justify-between"
                        classList={{ "is-focused": ui().menuFocusIndex === 3 }}
                      >
                        <span class="truncate">{ui().menuFocusIndex === 3 ? "▶ " : ""}TREINAR</span>
                        <Show
                          when={
                            effectiveMode() !== "mobile" &&
                            !ui().isShortViewport &&
                            ui().menuFocusIndex === 3
                          }
                        >
                          <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                            {confirmKey()}
                          </small>
                        </Show>
                      </button>
                    </div>
                  </div>
                </div>

                <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                  <button
                    type="button"
                    aria-label="Próximo modo"
                    onClick={() => stepCarousel(1)}
                    class="hidden sm:inline-flex absolute -right-10 top-1/2 -translate-y-1/2 w-8 h-16 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-600 text-xl font-black text-amber-300 cursor-pointer transition-colors"
                  >
                    ›
                  </button>
                </Show>
              </div>

              <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                <div class="flex items-center justify-center gap-2">
                  <For each={[0, 1, 2, 3]}>
                    {(idx) => (
                      <button
                        type="button"
                        aria-label={`Modo ${idx + 1}`}
                        onClick={() => props.controller.setMenuFocusIndex(idx)}
                        class="h-1.5 transition-all cursor-pointer"
                        classList={{
                          "w-7 bg-amber-400": ui().menuFocusIndex === idx,
                          "w-2.5 bg-slate-600 hover:bg-slate-400": ui().menuFocusIndex !== idx,
                        }}
                      />
                    )}
                  </For>
                </div>
              </Show>
            </div>

            <Show when={ui().arcadePromptMode !== "closed"}>
              <div
                class="absolute inset-0 z-30 bg-[#05070d]/88 flex flex-col items-center p-3 sm:p-4 short-landscape:p-2 overflow-y-auto subtle-scroll"
                onClick={() => props.controller.setArcadePromptMode("closed")}
              >
                <div
                  class="my-auto modal-pop arcade-panel arcade-panel-accent w-full max-w-md p-4 sm:p-5 short-landscape:p-3 space-y-3 short-landscape:space-y-2 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Switch>
                    <Match when={ui().arcadePromptMode === "choose"}>
                      <div class="space-y-1 border-b border-slate-700/80 pb-2">
                        <small class="block font-display font-black uppercase tracking-[0.22em] text-amber-400">
                          MODO ARCADE
                        </small>
                        <h3 class="font-display text-xl font-black italic uppercase text-white">
                          CONTINUAR CAMPANHA?
                        </h3>
                        <small class="block font-mono text-amber-300">
                          CAP.{savedChapter().number} • {ui().arcadeSavedOppIndex}/
                          {OPPONENTS.length} • {savedDiffLabel()}
                        </small>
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
                          class="arcade-btn-frame arcade-btn-primary w-full py-2.5 px-4 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 0 }}
                        >
                          {ui().arcadePromptFocus === 0 ? "▶ " : ""}CONTINUAR
                        </button>

                        <button
                          id="restartArcadePromptBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(1)}
                          onClick={() => props.controller.setArcadePromptMode("confirm_reset")}
                          class="arcade-btn-frame w-full py-2 px-4 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 1 }}
                        >
                          {ui().arcadePromptFocus === 1 ? "▶ " : ""}RECOMEÇAR
                        </button>

                        <button
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(2)}
                          onClick={() => props.controller.setArcadePromptMode("closed")}
                          class="arcade-btn-frame w-full py-2 px-4 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 2 }}
                        >
                          {ui().arcadePromptFocus === 2 ? "▶ " : ""}CANCELAR
                        </button>
                      </div>
                    </Match>

                    <Match when={ui().arcadePromptMode === "confirm_reset"}>
                      <div class="space-y-1.5 border-b border-red-500/40 pb-2.5">
                        <small class="block font-display font-black uppercase tracking-[0.2em] text-red-400">
                          ⚠ ATENÇÃO
                        </small>
                        <h3 class="font-display text-xl font-black italic uppercase text-white">
                          RECOMEÇAR CAMPANHA?
                        </h3>
                        <p class="text-base text-slate-300">
                          O progresso atual ({ui().arcadeSavedOppIndex}/{OPPONENTS.length}) será
                          perdido.
                        </p>
                      </div>

                      <div class="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(0)}
                          onClick={() => props.controller.setArcadePromptMode("choose")}
                          class="arcade-btn-frame py-2 px-3 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 0 }}
                        >
                          {ui().arcadePromptFocus === 0 ? "▶ " : ""}CANCELAR
                        </button>
                        <button
                          id="confirmRestartArcadeBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(1)}
                          onClick={() => {
                            props.controller.setPendingArcadeDifficulty(ui().difficulty);
                            props.controller.setArcadePromptMode("pick_difficulty");
                          }}
                          class="arcade-btn-frame arcade-btn-danger py-2 px-3 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 1 }}
                        >
                          {ui().arcadePromptFocus === 1 ? "▶ " : ""}RECOMEÇAR
                        </button>
                      </div>
                    </Match>

                    <Match when={ui().arcadePromptMode === "pick_difficulty"}>
                      <div class="space-y-1 border-b border-slate-700/80 pb-2">
                        <small class="block font-display font-black uppercase tracking-[0.22em] text-amber-400">
                          NOVA CAMPANHA ARCADE
                        </small>
                        <h3 class="font-display text-xl font-black italic uppercase text-white">
                          DIFICULDADE
                        </h3>
                      </div>

                      <div class="grid grid-cols-3 gap-1.5">
                        <For each={DIFFICULTY_OPTIONS}>
                          {(opt) => {
                            const label = opt.label.replace("Dificuldade: ", "");
                            const selected = () => ui().pendingArcadeDifficulty === opt.value;
                            return (
                              <button
                                id={`arcadeDiff_${opt.value}`}
                                type="button"
                                onClick={() =>
                                  props.controller.setPendingArcadeDifficulty(opt.value)
                                }
                                class="arcade-btn-frame py-2 px-1 sm:px-2 text-xs sm:text-base justify-center"
                                classList={{
                                  "is-active": selected() && opt.value !== "hard",
                                  "is-off": selected() && opt.value === "hard",
                                }}
                              >
                                {label}
                              </button>
                            );
                          }}
                        </For>
                      </div>

                      <small
                        class="block font-mono min-h-[20px] leading-snug"
                        classList={{
                          "text-red-400 font-bold": ui().pendingArcadeDifficulty === "hard",
                          "text-slate-400": ui().pendingArcadeDifficulty !== "hard",
                        }}
                      >
                        {pendingDiffHint()}
                      </small>

                      <div class="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          id="confirmStartArcadeBtn"
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(0)}
                          onClick={() => props.controller.startNewArcadeWithDifficulty()}
                          class="arcade-btn-frame arcade-btn-primary py-2 px-3 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 0 }}
                        >
                          {ui().arcadePromptFocus === 0 ? "▶ " : ""}INICIAR
                        </button>
                        <button
                          type="button"
                          onMouseEnter={() => props.controller.setArcadePromptFocus(1)}
                          onClick={() => props.controller.setArcadePromptMode("closed")}
                          class="arcade-btn-frame py-2 px-3 text-base justify-center"
                          classList={{ "is-focused": ui().arcadePromptFocus === 1 }}
                        >
                          {ui().arcadePromptFocus === 1 ? "▶ " : ""}CANCELAR
                        </button>
                      </div>
                    </Match>
                  </Switch>
                </div>
              </div>
            </Show>
          </Match>

          <Match when={ui().menuScreen === "quick"}>
            <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
              <QuickMatchPanel controller={props.controller} />
            </div>
          </Match>

          <Match when={ui().menuScreen === "training"}>
            <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
              <TrainingPanel controller={props.controller} />
            </div>
          </Match>

          <Match when={ui().menuScreen === "gallery"}>
            <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
              <GalleryPanel controller={props.controller} />
            </div>
          </Match>

          <Match when={ui().menuScreen === "settings"}>
            <div class="menu-screen-enter w-full flex-1 min-h-0 max-h-full flex items-center justify-center overflow-hidden">
              <SettingsPanel controller={props.controller} />
            </div>
          </Match>
        </Switch>
      </div>

      <div
        id="kbGuideRow"
        class="hidden sm:flex short-landscape:hidden w-full items-center justify-center gap-x-2.5 gap-y-1 flex-wrap px-1 pt-1 shrink-0"
        classList={{
          "!hidden":
            effectiveMode() === "mobile" ||
            ui().isShortViewport ||
            ui().menuScreen === "settings" ||
            ui().menuScreen === "gallery" ||
            ui().menuScreen === "quick" ||
            ui().menuScreen === "training",
        }}
      >
        <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
        <span class="text-slate-600">|</span>
        <For each={hints().actions}>
          {(item) => <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />}
        </For>
      </div>
    </div>
  );
}
