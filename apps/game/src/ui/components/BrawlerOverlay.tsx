import { For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getBrawlerStage } from "../../game/brawler/step";

interface BrawlerOverlayProps {
  controller: GameController;
}

export function BrawlerOverlay(props: BrawlerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const stage = () => getBrawlerStage(ui().brawlerStageIndex);

  const isVisible = () =>
    ui().phase === "brawler" && ui().brawlerPhase !== "fight" && ui().brawlerPhase !== "travel";

  const isIntro = () => ui().brawlerPhase === "intro";
  const isPerk = () => ui().brawlerPhase === "perk";
  const isWon = () => ui().brawlerPhase === "won";
  const isLost = () => ui().brawlerPhase === "lost";

  const headerLabel = () => {
    if (isPerk()) return `NÍVEL ${ui().brawlerUnlocks + 1} · NOVO PODER DESBLOQUEADO`;
    if (isWon()) return `CAMPANHA CONCLUÍDA · ${ui().brawlerKos} DERROTADOS · ${ui().brawlerXp} XP`;
    if (isLost()) return "CONTINUE?";
    return `BRIGA DE RUA · ZONA 0${stage().index + 1} / 04`;
  };

  const titleText = () => {
    if (isPerk()) return stage().unlockLabel ?? stage().name;
    if (isWon()) return "O FARAÓ CAIU!";
    if (isLost()) return "PEDRO FOI DERROTADO";
    return stage().index === 0 ? "VALE DO NILO — O FARAÓ DO CAPITAL" : stage().name.toUpperCase();
  };

  const bodyText = () => {
    if (isPerk()) return stage().clearText;
    if (isWon()) return stage().clearText;
    if (isLost()) {
      return "O faraó conseguiu ganhar tempo. Tente novamente a partir desta zona mantendo os poderes e aprimoramentos já conquistados.";
    }
    return stage().introText;
  };

  const dialogue = () => {
    if (isPerk() || isWon()) return stage().clearDialogue;
    if (isIntro()) return stage().preDialogue;
    return [];
  };

  return (
    <div
      id="brawlerOverlay"
      class="absolute inset-0 z-20 bg-black/[0.84] backdrop-blur-[3px] flex flex-col items-center justify-center p-4 sm:p-6 text-white overflow-y-auto"
      classList={{ hidden: !isVisible() }}
    >
      <div class="w-full max-w-xl bg-neutral-950/95 border border-amber-400/40 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div class="text-center space-y-1">
          <div class="text-[11px] font-black uppercase tracking-[0.2em] text-amber-400">
            {headerLabel()}
          </div>
          <h2 class="text-xl sm:text-2xl font-black tracking-tight text-white">{titleText()}</h2>
        </div>

        <p class="text-xs sm:text-sm text-neutral-200 leading-relaxed text-center">{bodyText()}</p>

        <Show when={dialogue().length > 0}>
          <div class="bg-black/50 border border-white/10 rounded-xl p-3 space-y-1.5">
            <For each={dialogue()}>
              {(line) => (
                <div class="text-xs sm:text-sm text-neutral-100">
                  <strong class="text-amber-300">{line.speaker}:</strong> {line.text}
                </div>
              )}
            </For>
          </div>
        </Show>

        <Show when={isPerk()}>
          <div class="space-y-2">
            <div class="text-[11px] font-black uppercase tracking-widest text-amber-300 text-center">
              Escolha um Aprimoramento
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <For each={stage().perks}>
                {(perk) => (
                  <button
                    type="button"
                    onClick={() => props.controller.pickBrawlerPerk(perk.id)}
                    class="p-3 rounded-xl border border-amber-400/40 bg-amber-500/10 hover:bg-amber-400/25 text-left transition cursor-pointer"
                  >
                    <div class="text-sm font-black text-amber-300">{perk.title}</div>
                    <div class="text-xs text-neutral-200 mt-0.5">{perk.desc}</div>
                  </button>
                )}
              </For>
            </div>
          </div>
        </Show>

        <Show when={!isPerk()}>
          <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Show when={isIntro()}>
              <button
                id="brawlerStartBtn"
                type="button"
                onClick={() => props.controller.startCurrentBrawlerWave()}
                class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] cursor-pointer"
              >
                {stage().index === 0 ? "COMEÇAR BRIGA DE RUA!" : "ENFRENTAR ONDA!"}
              </button>
              <Show when={stage().index === 0 && ui().brawlerHasCheckpoint}>
                <button
                  type="button"
                  onClick={() => props.controller.continueBrawlerCheckpoint()}
                  class="px-5 py-2.5 rounded-lg bg-emerald-500/90 hover:bg-emerald-400 text-neutral-950 font-black text-xs sm:text-sm cursor-pointer"
                >
                  CONTINUAR CHECKPOINT
                </button>
              </Show>
            </Show>

            <Show when={isLost()}>
              <button
                type="button"
                onClick={() => props.controller.retryBrawlerStage()}
                class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm shadow-[0_3px_0_#92400e] cursor-pointer"
              >
                TENTAR NOVAMENTE
              </button>
              <button
                type="button"
                onClick={() => props.controller.startNewBrawler()}
                class="px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 font-bold text-xs cursor-pointer"
              >
                Recomeçar do Zero
              </button>
            </Show>

            <Show when={isWon()}>
              <button
                type="button"
                onClick={() => props.controller.startNewBrawler()}
                class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm shadow-[0_3px_0_#92400e] cursor-pointer"
              >
                JOGAR NOVAMENTE
              </button>
            </Show>

            <button
              type="button"
              onClick={() => props.controller.goMenu()}
              class="px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs cursor-pointer"
            >
              Voltar ao Menu
            </button>
          </div>
        </Show>

        <div class="text-center text-[10px] font-mono text-white/45">
          WASD / Setas: 4 direções • J Soco • K Chute • L Xingar • Espaço Ban Hammer • T/Q Ultimate
          • Esc Menu
        </div>
      </div>
    </div>
  );
}
