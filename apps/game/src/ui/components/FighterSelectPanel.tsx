import { createMemo, createSignal, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { DIFFICULTY_OPTIONS } from "../../game/constants";
import { ARCHETYPE_LABELS } from "../../game/frame-data";
import {
  ALL_FIGHTER_IDS,
  getChapterForOpponent,
  getFighterProfile,
  getOpponentByIndex,
  OPPONENTS,
} from "../../game/roster";
import type { FighterId, TrainingDummyMode } from "../../game/types";
import { getPortraitBgStyle, SPRITE_META } from "../../platform/assets";
import { getFighterDossier } from "../fighter-dossier-data";
import { FighterDossierTabs } from "./FighterDossierCard";

export interface FighterSelectPanelProps {
  readonly controller: GameController;
  readonly mode: "quick" | "training";
}

type MobileTab = "roster" | "p1" | "p2";

const DUMMY_MODE_OPTIONS: readonly { readonly value: TrainingDummyMode; readonly label: string }[] =
  [
    { value: "stand", label: "Parado" },
    { value: "guard", label: "Defesa" },
    { value: "crouch_guard", label: "Abaixado" },
    { value: "jump", label: "Pulando" },
  ];

function getIdleSpriteStyle(id: FighterId): Record<string, string> {
  const meta = SPRITE_META[id];
  return {
    "background-image": `url('${meta.url}')`,
    "background-size": `${meta.cols * 100}% ${meta.rows * 100}%`,
    "background-position": "0% 0%",
    "background-repeat": "no-repeat",
  };
}

function getOpponentIndex(id: FighterId): number {
  return OPPONENTS.findIndex((o) => o.id === id);
}

export function FighterSelectPanel(props: FighterSelectPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const isTraining = () => props.mode === "training";

  const step = () => ui().fighterSelectStep;
  const setStep = (next: "p1" | "p2" | "options") => props.controller.setFighterSelectStep(next);
  const [mobileTab, setMobileTab] = createSignal<MobileTab>("roster");
  const [unlockNotice, setUnlockNotice] = createSignal(false);

  const selectedP1 = createMemo(() => getFighterProfile(ui().selectedFighter));
  const selectedOpp = createMemo(() => getOpponentByIndex(ui().selectedOppIndex));
  const selectedP2Profile = createMemo(() => getFighterProfile(selectedOpp().id));
  const selectedChapter = createMemo(() => getChapterForOpponent(selectedOpp().id));
  const p1Dossier = createMemo(() => getFighterDossier(selectedP1().id));
  const p2Dossier = createMemo(() => getFighterDossier(selectedOpp().id));

  const confirmKey = () => (effectiveMode() === "gamepad" ? "A" : "ENTER");
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  function handleCellClick(fighterId: FighterId): void {
    const currentStep = step();
    if (currentStep === "p1") {
      if (isTraining()) {
        props.controller.setTrainingFighter(fighterId);
        setUnlockNotice(false);
        setStep("p2");
        return;
      }
      const ok = props.controller.setP1Fighter(fighterId);
      setUnlockNotice(!ok);
      if (ok) {
        setStep("p2");
      }
      return;
    }

    const oppIdx = getOpponentIndex(fighterId);
    if (oppIdx < 0) return;
    props.controller.selectOpponent(oppIdx);
    setStep("options");
  }

  function handleBack(): void {
    props.controller.backMenu();
  }

  function handleLaunch(): void {
    if (isTraining()) {
      props.controller.startTrainingMode(ui().selectedOppIndex);
    } else {
      props.controller.startQuickMatch(ui().selectedOppIndex);
    }
  }

  const p2RoleLabel = () => (isTraining() ? "ESPANTALHO" : "CPU");

  const stepBannerText = () => {
    if (step() === "p1") return "ESCOLHA O LUTADOR 1P";
    if (step() === "p2") return `ESCOLHA O ${p2RoleLabel()} (2P)`;
    return isTraining() ? "CONFIGURAR ESPANTALHO E INICIAR" : "ESCOLHER DIFICULDADE E LUTAR";
  };

  return (
    <div
      id={isTraining() ? "trainingPanel" : "quickMatchPanel"}
      class="menu-screen-enter arcade-panel arcade-panel-accent relative w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 short-landscape:p-1.5 flex flex-col gap-2 short-landscape:gap-1.5"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <small
            class="px-2 py-0.5 border font-display font-black uppercase tracking-widest shrink-0 text-xs sm:text-sm"
            classList={{
              "bg-cyan-500/20 border-cyan-400 text-cyan-300": !isTraining(),
              "bg-slate-100/15 border-slate-200 text-slate-100": isTraining(),
            }}
          >
            {isTraining() ? "SALA DE TESTES" : "X1 FRANCO"}
          </small>
          <span
            class="font-display text-xs sm:text-sm font-black uppercase tracking-wider truncate"
            classList={{
              "text-cyan-300": step() === "p1",
              "text-red-400": step() === "p2",
              "text-amber-300": step() === "options",
            }}
          >
            {stepBannerText()}
          </span>
        </div>

        <button
          id={isTraining() ? "trainingBackBtn" : "quickBackBtn"}
          type="button"
          onClick={handleBack}
          class="arcade-btn-frame px-2.5 sm:px-3 py-1 text-xs sm:text-base gap-1.5 shrink-0 whitespace-nowrap"
        >
          <span>{step() === "p1" ? "VOLTAR" : "ETAPA ANTERIOR"}</span>
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <small class="px-1.5 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
              {backKey()}
            </small>
          </Show>
        </button>
      </div>

      <div class="sm:hidden grid grid-cols-3 border border-slate-700/90 bg-[#0c101a] shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab("p1")}
          class="arcade-tab py-1 text-xs truncate px-1"
          classList={{ "is-active": mobileTab() === "p1" }}
        >
          1P · {selectedP1().shortName}
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("roster")}
          class="arcade-tab py-1 text-xs"
          classList={{ "is-active": mobileTab() === "roster" }}
        >
          ELENCO
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("p2")}
          class="arcade-tab py-1 text-xs truncate px-1"
          classList={{ "is-active": mobileTab() === "p2" }}
        >
          2P · {selectedOpp().shortName}
        </button>
      </div>

      <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-2.5 short-landscape:gap-1.5 overflow-hidden">
        <div
          onClick={() => setStep("p1")}
          class="sm:col-span-3 flex-1 sm:flex-none flex flex-col gap-1.5 border-2 bg-gradient-to-b from-cyan-950/55 via-[#090d16] to-[#080b12] p-2 short-landscape:p-1.5 min-h-0 cursor-pointer transition-colors overflow-hidden"
          classList={{
            "hidden sm:flex": mobileTab() !== "p1",
            "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.22)]": step() === "p1",
            "border-cyan-700/60 hover:border-cyan-400/80": step() !== "p1",
          }}
        >
          <div class="flex items-center justify-between gap-1 shrink-0">
            <span class="px-1.5 py-0.5 bg-cyan-400 text-black font-display font-black text-xs uppercase">
              1P
            </span>
            <small
              class="font-mono font-bold uppercase text-[11px]"
              classList={{
                "text-cyan-300": step() === "p1",
                "text-emerald-400": step() !== "p1",
              }}
            >
              {step() === "p1" ? "ESCOLHENDO" : "✓ PRONTO"}
            </small>
          </div>

          <div class="flex items-center justify-center overflow-hidden shrink-0">
            <div
              class="w-24 h-24 sm:w-28 sm:h-28 short-landscape:w-16 short-landscape:h-16 shrink-0"
              style={getIdleSpriteStyle(selectedP1().id)}
            />
          </div>

          <div class="space-y-0.5 border-t border-cyan-500/30 pt-1 shrink-0">
            <div class="font-display text-sm sm:text-base font-black uppercase text-cyan-300 truncate leading-tight">
              {selectedP1().shortName}
            </div>
            <div class="flex items-center justify-between gap-1 font-mono text-[11px] text-slate-300">
              <span>{ARCHETYPE_LABELS[selectedP1().archetype]}</span>
              <span class="text-cyan-200 font-bold">{selectedP1().playableHp} HP</span>
            </div>
            <small class="block text-[11px] text-amber-300/90 truncate">
              {p1Dossier().tagline}
            </small>
          </div>

          <FighterDossierTabs fighterId={selectedP1().id} compact />
        </div>

        <div
          class="sm:col-span-6 flex-1 min-h-0 flex flex-col gap-2 overflow-hidden"
          classList={{ "hidden sm:flex": mobileTab() !== "roster" }}
        >
          <div class="flex-1 subtle-scroll overflow-y-auto grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 bg-[#080b12]/90 border border-slate-700/80 content-start min-h-0">
            <For each={ALL_FIGHTER_IDS}>
              {(fighterId) => {
                const profile = getFighterProfile(fighterId);
                const oppIdx = getOpponentIndex(fighterId);
                const locked = () =>
                  !isTraining() && fighterId === "pedro_evil" && !ui().evilPedroUnlocked;
                const p2Unavailable = () => step() === "p2" && oppIdx < 0;
                const isP1 = () => ui().selectedFighter === fighterId;
                const isP2 = () => oppIdx >= 0 && ui().selectedOppIndex === oppIdx;

                return (
                  <button
                    type="button"
                    disabled={p2Unavailable()}
                    onClick={() => handleCellClick(fighterId)}
                    class="relative p-1 border-2 text-left transition-all bg-[#0c1019] group"
                    classList={{
                      "cursor-pointer": !p2Unavailable(),
                      "cursor-not-allowed opacity-35": p2Unavailable(),
                      "opacity-55": locked() && !p2Unavailable(),
                      "border-cyan-400 bg-cyan-400/15 shadow-[0_0_12px_rgba(34,211,238,0.35)]":
                        isP1() && !isP2(),
                      "border-red-500 bg-red-500/15 shadow-[0_0_12px_rgba(239,68,68,0.35)]":
                        isP2() && !isP1(),
                      "border-amber-400 bg-gradient-to-br from-cyan-500/20 to-red-500/20 shadow-[0_0_14px_rgba(250,204,21,0.35)]":
                        isP1() && isP2(),
                      "border-slate-700/90 hover:border-slate-400": !isP1() && !isP2(),
                    }}
                  >
                    <div
                      class="w-full aspect-square border border-slate-800 mb-0.5"
                      classList={{ grayscale: locked() }}
                      style={getPortraitBgStyle(fighterId)}
                    />
                    <div class="font-display text-[10px] sm:text-[11px] font-black uppercase truncate leading-tight text-slate-100">
                      {locked() ? "🔒 EVIL" : profile.shortName}
                    </div>

                    <Show when={isP1()}>
                      <span class="absolute top-0.5 left-0.5 px-1 bg-cyan-400 text-black font-display text-[10px] font-black leading-tight shadow">
                        1P
                      </span>
                    </Show>
                    <Show when={isP2()}>
                      <span class="absolute top-0.5 right-0.5 px-1 bg-red-500 text-white font-display text-[10px] font-black leading-tight shadow">
                        2P
                      </span>
                    </Show>
                    <Show when={p2Unavailable()}>
                      <span class="absolute inset-x-1 bottom-4 text-center bg-black/80 font-mono text-[9px] text-cyan-300 uppercase">
                        SÓ 1P
                      </span>
                    </Show>
                  </button>
                );
              }}
            </For>
          </div>

          <Show when={unlockNotice() && !ui().evilPedroUnlocked}>
            <small class="block font-mono text-center text-amber-300 text-xs shrink-0">
              🔒 Zere o Modo Arcade no Hardcore para liberar Pedro Evil Dourado
            </small>
          </Show>

          <div class="border border-slate-700/85 bg-[#090d16] p-1.5 sm:p-2 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStep("p1")}
              class="flex-1 min-w-0 p-1 border-2 flex items-center gap-1.5 text-left cursor-pointer transition-colors bg-[#0c111d]"
              classList={{
                "border-cyan-400 bg-cyan-400/15 shadow-[0_0_12px_rgba(34,211,238,0.28)]":
                  step() === "p1",
                "border-cyan-800/70 hover:border-cyan-400/80": step() !== "p1",
              }}
            >
              <div
                class="w-8 h-8 sm:w-9 sm:h-9 border border-cyan-400 shrink-0"
                style={getPortraitBgStyle(selectedP1().id)}
              />
              <div class="min-w-0 flex-1">
                <span class="inline-block px-1 bg-cyan-400 text-black font-display text-[10px] font-black uppercase leading-tight">
                  P1
                </span>
                <div class="font-display text-xs font-black uppercase text-white truncate leading-tight mt-0.5">
                  {selectedP1().shortName}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep("p2")}
              class="flex-1 min-w-0 p-1 border-2 flex items-center gap-1.5 text-left cursor-pointer transition-colors bg-[#130c10]"
              classList={{
                "border-red-500 bg-red-500/15 shadow-[0_0_12px_rgba(239,68,68,0.28)]":
                  step() === "p2",
                "border-red-900/70 hover:border-red-400/80": step() !== "p2",
              }}
            >
              <div
                class="w-8 h-8 sm:w-9 sm:h-9 border border-red-500 shrink-0"
                style={getPortraitBgStyle(selectedOpp().id)}
              />
              <div class="min-w-0 flex-1">
                <span class="inline-block px-1 bg-red-500 text-white font-display text-[10px] font-black uppercase leading-tight">
                  P2
                </span>
                <div class="font-display text-xs font-black uppercase text-white truncate leading-tight mt-0.5">
                  {selectedOpp().shortName}
                </div>
              </div>
            </button>

            <button
              id="fighterSelectAdvanceBtn"
              type="button"
              onClick={() => setStep("options")}
              class="arcade-btn-frame arcade-btn-primary px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-black uppercase shrink-0 whitespace-nowrap"
              classList={{ "is-focused": step() === "options" }}
            >
              {isTraining() ? "▶ TESTAR" : "▶ LUTAR"}
            </button>
          </div>
        </div>

        <div
          onClick={() => setStep("p2")}
          class="sm:col-span-3 flex-1 sm:flex-none flex flex-col gap-1.5 border-2 bg-gradient-to-b from-red-950/55 via-[#120a0d] to-[#080b12] p-2 short-landscape:p-1.5 min-h-0 cursor-pointer transition-colors overflow-hidden"
          classList={{
            "hidden sm:flex": mobileTab() !== "p2",
            "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.24)]": step() === "p2",
            "border-red-800/60 hover:border-red-400/80": step() !== "p2",
          }}
        >
          <div class="flex items-center justify-between gap-1 shrink-0">
            <small
              class="font-mono font-bold uppercase text-[11px]"
              classList={{
                "text-red-300": step() === "p2",
                "text-emerald-400": step() === "options",
                "text-slate-400": step() === "p1",
              }}
            >
              {step() === "p2" ? "ESCOLHENDO" : step() === "options" ? "✓ PRONTO" : p2RoleLabel()}
            </small>
            <span class="px-1.5 py-0.5 bg-red-500 text-white font-display font-black text-xs uppercase">
              2P
            </span>
          </div>

          <div class="flex items-center justify-center overflow-hidden shrink-0">
            <div
              class="w-24 h-24 sm:w-28 sm:h-28 short-landscape:w-16 short-landscape:h-16 shrink-0 -scale-x-100"
              style={getIdleSpriteStyle(selectedOpp().id)}
            />
          </div>

          <div class="space-y-0.5 border-t border-red-500/30 pt-1 shrink-0">
            <div class="font-display text-sm sm:text-base font-black uppercase text-red-300 truncate leading-tight">
              {selectedOpp().shortName}
            </div>
            <div class="flex items-center justify-between gap-1 font-mono text-[11px] text-slate-300">
              <span>{ARCHETYPE_LABELS[selectedP2Profile().archetype]}</span>
              <span class="text-amber-300 font-bold">
                CAP.{selectedChapter().number} · {selectedOpp().hp} HP
              </span>
            </div>
            <small class="block text-[11px] text-amber-300/90 truncate">
              {p2Dossier().tagline}
            </small>
          </div>

          <FighterDossierTabs fighterId={selectedOpp().id} compact />
        </div>
      </div>

      <Show when={step() === "options"}>
        <div
          class="absolute inset-0 z-30 bg-[#05070d]/88 flex items-center justify-center p-3"
          onClick={() => setStep("p2")}
        >
          <div
            class="modal-pop arcade-panel arcade-panel-accent w-full max-w-lg p-4 sm:p-5 space-y-3.5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-center gap-4 border-b border-slate-700/80 pb-3">
              <div class="flex items-center gap-2 min-w-0">
                <div
                  class="w-12 h-12 border-2 border-cyan-400 shrink-0"
                  style={getPortraitBgStyle(selectedP1().id)}
                />
                <div class="text-left min-w-0">
                  <small class="block font-mono text-cyan-300 text-[11px]">1P</small>
                  <div class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
                    {selectedP1().shortName}
                  </div>
                </div>
              </div>

              <span class="font-display text-xl font-black italic text-amber-400">VS</span>

              <div class="flex items-center gap-2 min-w-0">
                <div class="text-right min-w-0">
                  <small class="block font-mono text-red-400 text-[11px]">
                    2P · {p2RoleLabel()}
                  </small>
                  <div class="font-display text-sm sm:text-base font-black uppercase text-white truncate">
                    {selectedOpp().shortName}
                  </div>
                </div>
                <div
                  class="w-12 h-12 border-2 border-red-500 shrink-0"
                  style={getPortraitBgStyle(selectedOpp().id)}
                />
              </div>
            </div>

            <Show
              when={isTraining()}
              fallback={
                <div class="space-y-1.5">
                  <small class="block font-display font-black uppercase tracking-wider text-amber-400">
                    DIFICULDADE DA CPU
                  </small>
                  <div class="grid grid-cols-3 gap-1.5">
                    <For each={DIFFICULTY_OPTIONS}>
                      {(opt) => {
                        const shortLabel = opt.label.replace("Dificuldade: ", "");
                        return (
                          <button
                            type="button"
                            onClick={() => props.controller.setQuickDifficulty(opt.value)}
                            class="arcade-btn-frame py-2 px-2 text-xs sm:text-sm justify-center"
                            classList={{
                              "is-active":
                                ui().quickDifficulty === opt.value && opt.value !== "hard",
                              "is-off": ui().quickDifficulty === opt.value && opt.value === "hard",
                            }}
                          >
                            {shortLabel}
                          </button>
                        );
                      }}
                    </For>
                  </div>
                  <Show when={ui().quickDifficulty === "hard"}>
                    <small class="block font-mono text-red-400 font-bold text-xs">
                      ⚠ Interferências do Grande Líder ativas
                    </small>
                  </Show>
                </div>
              }
            >
              <div class="space-y-1.5">
                <small class="block font-display font-black uppercase tracking-wider text-amber-400">
                  COMPORTAMENTO DO ESPANTALHO
                </small>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  <For each={DUMMY_MODE_OPTIONS}>
                    {(opt) => (
                      <button
                        type="button"
                        onClick={() => props.controller.setTrainingDummyMode(opt.value)}
                        class="arcade-btn-frame py-2 px-2 text-xs sm:text-sm justify-center"
                        classList={{ "is-active": ui().trainingDummyMode === opt.value }}
                      >
                        {opt.label}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </Show>

            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep("p1")}
                class="arcade-btn-frame py-2 px-3 text-sm sm:text-base justify-center"
              >
                TROCAR LUTADORES
              </button>
              <button
                id={isTraining() ? "startTrainingFightBtn" : "startQuickBtn"}
                type="button"
                onClick={handleLaunch}
                class="arcade-btn-frame arcade-btn-primary is-focused py-2 px-3 text-sm sm:text-base justify-center gap-2"
              >
                <span>{isTraining() ? "▶ TREINAR" : "▶ LUTAR"}</span>
                <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
                  <small class="px-1.5 bg-black/30 border border-black/40 font-mono leading-tight">
                    {confirmKey()}
                  </small>
                </Show>
              </button>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
