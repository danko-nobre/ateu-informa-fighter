import { createSignal, For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { APP_VERSION, DIFFICULTY_OPTIONS } from "../../game/constants";
import { getChapterForOpponent, getOpponentByIndex, OPPONENTS } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { getPortraitBgStyle, STAGE_URLS } from "../../platform/assets";
import { GalleryPanel } from "./GalleryPanel";
import { MoveListPanel } from "./MoveListPanel";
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

  const [slideDir, setSlideDir] = createSignal<-1 | 1>(1);

  function selectCarouselIndex(target: number): void {
    const active = ((ui().menuFocusIndex % 4) + 4) % 4;
    let diff = target - active;
    if (diff > 2) diff -= 4;
    if (diff < -2) diff += 4;
    if (diff !== 0) setSlideDir(diff > 0 ? 1 : -1);
    props.controller.setMenuFocusIndex(((target % 4) + 4) % 4);
  }

  function stepCarousel(delta: -1 | 1): void {
    setSlideDir(delta);
    const next = (ui().menuFocusIndex + delta + 4) % 4;
    props.controller.setMenuFocusIndex(next);
  }

  let touchStartX = 0;

  function handleCarouselTouchStart(e: TouchEvent): void {
    touchStartX = e.touches[0]?.clientX ?? 0;
  }

  function handleCarouselTouchEnd(e: TouchEvent): void {
    const endX = e.changedTouches[0]?.clientX ?? touchStartX;
    const dx = endX - touchStartX;
    if (Math.abs(dx) >= 42) {
      stepCarousel(dx < 0 ? 1 : -1);
    }
  }

  const modeCards = () =>
    [
      {
        index: 0,
        btnId: "startArcadeBtn",
        badge: "CAMPANHA • 6 CAP.",
        badgeClass: "bg-red-600 text-white",
        extraBadge: hasArcadeSave()
          ? `${ui().arcadeSavedOppIndex}/${OPPONENTS.length} • ${savedDiffLabel()}`
          : null,
        extraBadgeClass: "bg-amber-400 text-black",
        bgUrl: ARCADE_BG_URL,
        bgGrid: false,
        rivalId: hasArcadeSave() ? savedOpp().id : ("grande_lider" as const),
        rivalBorder: "border-red-500",
        title: "MODO ARCADE",
        desc: "16 lutas pelo mapa com dificuldade fixa. Zere no Hardcore para liberar Pedro Evil.",
        cta: hasArcadeSave() ? "CONTINUAR / NOVO" : "INICIAR",
        onLaunch: () => props.controller.triggerArcadeMode(),
      },
      {
        index: 1,
        btnId: "startQuickModeBtn",
        badge: "1v1 LIVRE • 18 LUTADORES",
        badgeClass: "bg-cyan-600 text-white",
        extraBadge: null,
        extraBadgeClass: "",
        bgUrl: QUICK_BG_URL,
        bgGrid: false,
        rivalId: "brasao_armas" as const,
        rivalBorder: "border-cyan-400",
        title: "X1 FRANCO",
        desc: "Escolha qualquer um dos 18 lutadores, o adversário e a dificuldade livremente.",
        cta: "ESCOLHER",
        onLaunch: () => props.controller.setMenuScreen("quick"),
      },
      {
        index: 2,
        btnId: "startBrawlerBtn",
        badge: "BEAT 'EM UP • 4 ZONAS",
        badgeClass: "bg-amber-600 text-white",
        extraBadge: ui().brawlerHasCheckpoint
          ? "EM DESENVOLVIMENTO • CHECKPOINT"
          : "EM DESENVOLVIMENTO",
        extraBadgeClass: "bg-amber-400 text-black",
        bgUrl: BRAWLER_BG_URL,
        bgGrid: false,
        rivalId: "pavanaton" as const,
        rivalBorder: "border-amber-400",
        title: "BRIGA DE RUA",
        desc: "Vale do Nilo estilo Streets of Rage com ondas de inimigos e upgrades (em desenvolvimento).",
        cta: "VALE DO NILO",
        onLaunch: () => props.controller.openBrawlerMode(),
      },
      {
        index: 3,
        btnId: "startTrainingBtn",
        badge: "SALA BRANCA • COMBOS",
        badgeClass: "bg-slate-100 text-slate-950",
        extraBadge: null,
        extraBadgeClass: "",
        bgUrl: null,
        bgGrid: true,
        rivalId: "velho_fascista" as const,
        rivalBorder: "border-slate-300",
        title: "TESTES",
        desc: "Treine combos em um espantalho na sala branca com tempo infinito e barra cheia.",
        cta: "TREINAR",
        onLaunch: () => props.controller.setMenuScreen("training"),
      },
    ] as const;

  const activeCarouselIndex = () => ((ui().menuFocusIndex % 4) + 4) % 4;

  function getCarouselOffset(cardIndex: number): number {
    let offset = cardIndex - activeCarouselIndex();
    if (offset > 2) offset -= 4;
    if (offset < -2) offset += 4;
    if (offset === 2 || offset === -2) return slideDir() > 0 ? -2 : 2;
    return offset;
  }

  function getCarouselCardStyle(cardIndex: number): Record<string, string> {
    const offset = getCarouselOffset(cardIndex);
    const shiftPct = offset * 102;
    const scale = offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.86 : 0.72;
    const opacity = offset === 0 ? "1" : Math.abs(offset) === 1 ? "0.45" : "0";
    return {
      transform: `translate3d(calc(-50% + ${shiftPct}%), -50%, 0) scale(${scale})`,
      opacity,
      "z-index": offset === 0 ? "20" : Math.abs(offset) === 1 ? "10" : "0",
      "pointer-events": Math.abs(offset) > 1 ? "none" : "auto",
      transition:
        "transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease, border-color 220ms ease, box-shadow 260ms ease",
    };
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
                  id="menuMovesBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
                  onClick={() => props.controller.setMenuScreen("moves")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 1 }}
                >
                  <span>{ui().menuFocusIndex === 1 ? "▶ " : ""}MOVIMENTOS</span>
                </button>

                <button
                  id="menuGalleryBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
                  onClick={() => props.controller.setMenuScreen("gallery")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 2 }}
                >
                  <span>{ui().menuFocusIndex === 2 ? "▶ " : ""}ACERVO</span>
                </button>

                <button
                  id="menuSettingsBtn"
                  type="button"
                  onMouseEnter={() => props.controller.setMenuFocusIndex(3)}
                  onClick={() => props.controller.setMenuScreen("settings")}
                  class="arcade-btn-frame w-full py-2.5 short-landscape:py-1.5 px-4 sm:px-5 justify-center text-base sm:text-lg"
                  classList={{ "is-focused": ui().menuFocusIndex === 3 }}
                >
                  <span>{ui().menuFocusIndex === 3 ? "▶ " : ""}CONFIGURAR</span>
                </button>
              </div>
            </div>
          </Match>

          <Match when={ui().menuScreen === "play"}>
            <div class="menu-screen-enter w-full max-w-5xl max-h-full overflow-hidden flex flex-col gap-2.5 sm:gap-3.5 short-landscape:gap-1.5 px-1 sm:px-3">
              <div class="flex items-center justify-between gap-2 shrink-0 px-1 sm:px-14">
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

              <div
                class="flex items-center gap-2 sm:gap-3 w-full"
                onTouchStart={handleCarouselTouchStart}
                onTouchEnd={handleCarouselTouchEnd}
              >
                <button
                  id="carouselPrevBtn"
                  type="button"
                  aria-label="Modo anterior"
                  onClick={() => stepCarousel(-1)}
                  class="inline-flex shrink-0 w-8 h-14 sm:w-11 sm:h-20 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-500 text-2xl sm:text-3xl font-black text-amber-300 cursor-pointer transition-colors shadow-lg"
                >
                  ‹
                </button>

                <div
                  id="modeCarouselViewport"
                  class="relative flex-1 min-w-0 overflow-hidden h-[268px] sm:h-[332px] short-landscape:h-[208px]"
                >
                  <For each={modeCards()}>
                    {(card) => {
                      const offset = () => getCarouselOffset(card.index);
                      const isActive = () => offset() === 0;
                      const role = () =>
                        offset() === 0
                          ? "active"
                          : offset() === -1
                            ? "prev"
                            : offset() === 1
                              ? "next"
                              : "hidden";
                      return (
                        <div
                          data-carousel-role={role()}
                          style={getCarouselCardStyle(card.index)}
                          onClick={() => {
                            if (isActive()) {
                              card.onLaunch();
                            } else {
                              selectCarouselIndex(card.index);
                            }
                          }}
                          class="mode-carousel-card absolute top-1/2 left-1/2 shrink-0 border-2 bg-[#0b0f18] flex flex-col justify-between p-3.5 sm:p-5 short-landscape:p-2.5 min-h-[244px] sm:min-h-[300px] short-landscape:min-h-[188px] w-[240px] sm:w-[400px] lg:w-[440px] short-landscape:w-[360px] cursor-pointer will-change-transform"
                          classList={{
                            "is-active border-amber-400 shadow-[0_0_28px_rgba(250,204,21,0.28)]":
                              isActive(),
                            "border-slate-700/80 hover:border-slate-500": !isActive(),
                          }}
                        >
                          <Show
                            when={!card.bgGrid}
                            fallback={
                              <div
                                class="mode-card-bg absolute inset-0 opacity-35 pointer-events-none"
                                style={{
                                  "background-color": "#e2e8f0",
                                  "background-image":
                                    "linear-gradient(to right, rgba(15,23,42,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.18) 1px, transparent 1px)",
                                  "background-size": "24px 24px",
                                }}
                              />
                            }
                          >
                            <div
                              class="mode-card-bg absolute inset-0 bg-cover bg-center opacity-55 pointer-events-none"
                              style={{ "background-image": `url('${card.bgUrl ?? ""}')` }}
                            />
                          </Show>

                          <div
                            class="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                "linear-gradient(180deg, rgba(9,11,16,0.3) 0%, rgba(9,11,16,0.72) 52%, rgba(9,11,16,0.97) 100%)",
                            }}
                          />

                          <div class="relative z-10 flex items-center justify-between gap-1.5 flex-wrap">
                            <small
                              class={`px-2 py-0.5 font-display font-black uppercase tracking-wider leading-none text-xs sm:text-sm short-landscape:text-[11px] ${card.badgeClass}`}
                            >
                              {card.badge}
                            </small>
                            <Show when={card.extraBadge}>
                              <small
                                class={`px-2 py-0.5 font-mono font-black uppercase leading-none text-xs short-landscape:text-[11px] ${card.extraBadgeClass}`}
                              >
                                {card.extraBadge}
                              </small>
                            </Show>
                          </div>

                          <div class="relative z-10 flex items-center justify-center gap-3 sm:gap-4 my-2 short-landscape:my-1">
                            <div
                              class="w-12 h-12 sm:w-16 sm:h-16 short-landscape:w-11 short-landscape:h-11 border-2 border-cyan-400 shadow-lg"
                              style={getPortraitBgStyle(ui().selectedPlayer)}
                            />
                            <span class="font-display text-lg sm:text-2xl short-landscape:text-base font-black italic text-amber-400">
                              VS
                            </span>
                            <div
                              class={`w-12 h-12 sm:w-16 sm:h-16 short-landscape:w-11 short-landscape:h-11 border-2 shadow-lg ${card.rivalBorder}`}
                              style={getPortraitBgStyle(card.rivalId)}
                            />
                          </div>

                          <div class="relative z-10 space-y-2 short-landscape:space-y-1">
                            <div>
                              <h3 class="font-display text-lg sm:text-2xl short-landscape:text-base font-black italic uppercase tracking-wide text-white leading-tight">
                                {card.title}
                              </h3>
                              <small class="block short-landscape:hidden text-slate-300 leading-snug mt-0.5 text-xs sm:text-sm">
                                {card.desc}
                              </small>
                            </div>
                            <button
                              id={isActive() ? card.btnId : undefined}
                              type="button"
                              tabIndex={isActive() ? 0 : -1}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isActive()) {
                                  card.onLaunch();
                                } else {
                                  selectCarouselIndex(card.index);
                                }
                              }}
                              class="arcade-btn-frame w-full py-2 short-landscape:py-1 px-3 text-sm sm:text-base short-landscape:text-xs justify-between"
                              classList={{ "is-focused": isActive() }}
                            >
                              <span class="truncate">
                                {isActive() ? "▶ " : ""}
                                {card.cta}
                              </span>
                              <Show
                                when={
                                  effectiveMode() !== "mobile" &&
                                  !ui().isShortViewport &&
                                  isActive()
                                }
                              >
                                <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                                  {confirmKey()}
                                </small>
                              </Show>
                            </button>
                          </div>
                        </div>
                      );
                    }}
                  </For>

                  <div
                    class="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-20"
                    style={{
                      background: "linear-gradient(90deg, #090b10 0%, rgba(9,11,16,0) 100%)",
                    }}
                  />
                  <div
                    class="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-20"
                    style={{
                      background: "linear-gradient(270deg, #090b10 0%, rgba(9,11,16,0) 100%)",
                    }}
                  />
                </div>

                <button
                  id="carouselNextBtn"
                  type="button"
                  aria-label="Próximo modo"
                  onClick={() => stepCarousel(1)}
                  class="inline-flex shrink-0 w-8 h-14 sm:w-11 sm:h-20 items-center justify-center bg-[#121722]/90 hover:bg-amber-400 hover:text-black border border-slate-500 text-2xl sm:text-3xl font-black text-amber-300 cursor-pointer transition-colors shadow-lg"
                >
                  ›
                </button>
              </div>

              <div class="flex items-center justify-center gap-2 shrink-0">
                <For each={[0, 1, 2, 3]}>
                  {(idx) => (
                    <button
                      id={`carouselDot_${idx}`}
                      type="button"
                      aria-label={`Modo ${idx + 1}`}
                      onClick={() => selectCarouselIndex(idx)}
                      class="h-2 transition-all cursor-pointer"
                      classList={{
                        "w-8 bg-amber-400": ui().menuFocusIndex === idx,
                        "w-2.5 bg-slate-600 hover:bg-slate-400": ui().menuFocusIndex !== idx,
                      }}
                    />
                  )}
                </For>
              </div>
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

          <Match when={ui().menuScreen === "moves"}>
            <div class="w-full flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden">
              <MoveListPanel
                controller={props.controller}
                onClose={() => props.controller.closeMoveList()}
              />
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
    </div>
  );
}
