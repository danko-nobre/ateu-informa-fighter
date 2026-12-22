import { createMemo, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { BRAWLER_STAGE_COUNT } from "../../game/brawler/stages";
import { getBrawlerStage } from "../../game/brawler/step";
import { assetUrl } from "../../platform/asset-url";
import { buildBrawlerMapNodes, buildBrawlerMapTerritories } from "../brawler-map-data";
import type { CampaignMapAction } from "../campaign-map-types";
import { CampaignMapOverlay } from "./CampaignMapOverlay";

interface BrawlerOverlayProps {
  controller: GameController;
}

const NILE_BACKDROP_URL = assetUrl("/stages/vale_do_nilo/background.webp?v=1");
const BRAWLER_MAP_NODES = buildBrawlerMapNodes();

export function BrawlerOverlay(props: BrawlerOverlayProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const stage = () => getBrawlerStage(ui().brawlerStageIndex);

  const isBrawler = () => ui().phase === "brawler";
  const isIntro = () => isBrawler() && ui().brawlerPhase === "intro";
  const isPerk = () => isBrawler() && ui().brawlerPhase === "perk";
  const isWon = () => isBrawler() && ui().brawlerPhase === "won";
  const isLost = () => isBrawler() && ui().brawlerPhase === "lost";
  const isModalVisible = () => isPerk() || isWon() || isLost();

  const mapTerritories = createMemo(() => buildBrawlerMapTerritories(ui().brawlerStageIndex));

  const mapActions = createMemo<CampaignMapAction[]>(() => {
    const list: CampaignMapAction[] = [
      {
        id: "brawlerStartBtn",
        label: stage().index === 0 ? "COMEÇAR BRIGA DE RUA!" : "ENFRENTAR ONDA!",
        variant: "primary",
        onTrigger: () => props.controller.startCurrentBrawlerWave(),
      },
    ];
    if (stage().index === 0 && ui().brawlerHasCheckpoint) {
      list.push({
        label: "CONTINUAR CHECKPOINT",
        variant: "secondary",
        onTrigger: () => props.controller.continueBrawlerCheckpoint(),
      });
    }
    list.push({
      label: "Menu",
      variant: "ghost",
      onTrigger: () => props.controller.goMenu(),
    });
    return list;
  });

  const navLegend = () =>
    effectiveMode() === "gamepad"
      ? "←→ Inspecionar • ↑↓ Botões • A Confirmar • B Menu"
      : "←→ Inspecionar • ↑↓ Botões • Enter Confirmar • Esc Menu";

  const modalNavLegend = () =>
    effectiveMode() === "gamepad"
      ? "D-Pad / Stick Escolher • A Confirmar • B Menu"
      : "←→ / ↑↓ Escolher • Enter Confirmar • Esc Menu";

  const headerLabel = () => {
    if (isPerk()) return `NÍVEL ${ui().brawlerUnlocks + 1} · NOVO PODER DESBLOQUEADO`;
    if (isWon()) return `CAMPANHA CONCLUÍDA · ${ui().brawlerKos} DERROTADOS · ${ui().brawlerXp} XP`;
    return "CONTINUE?";
  };

  const titleText = () => {
    if (isPerk()) return stage().unlockLabel ?? stage().name;
    if (isWon()) return "O FARAÓ CAIU!";
    return "PEDRO FOI DERROTADO";
  };

  const bodyText = () => {
    if (isPerk() || isWon()) return stage().clearText;
    return "O faraó conseguiu ganhar tempo. Tente novamente a partir desta zona mantendo os poderes e aprimoramentos já conquistados.";
  };

  const dialogue = () => (isPerk() || isWon() ? stage().clearDialogue : []);

  return (
    <>
      <CampaignMapOverlay
        id="brawlerMapOverlay"
        visible={isIntro()}
        backdropImageUrl={NILE_BACKDROP_URL}
        badgeText="BRIGA DE RUA · VALE DO NILO"
        badgeColor="#ca8a04"
        progressText={`ZONA 0${stage().index + 1} DE 0${BRAWLER_STAGE_COUNT}`}
        title={stage().name.toUpperCase()}
        subtitle="Persiga Pavanaton pelas 4 zonas do Vale do Nilo estilo Streets of Rage"
        territories={mapTerritories()}
        nodes={BRAWLER_MAP_NODES}
        activeIndex={ui().brawlerStageIndex}
        fromIndex={ui().brawlerPrevStageIndex}
        inspectedIndex={ui().mapInspectedIndex}
        focusedActionIndex={ui().overlayFocusIndex}
        statusLabel={`NV. ${ui().brawlerUnlocks + 1} • XP ${ui().brawlerXp}`}
        navLegend={navLegend()}
        actions={mapActions()}
        onInspectNode={(idx) => props.controller.setMapInspectedIndex(idx)}
        onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
      />

      <div
        id="brawlerOverlay"
        class="absolute inset-0 z-20 bg-black/[0.84] backdrop-blur-[3px] flex flex-col items-center justify-center p-4 sm:p-6 text-white overflow-y-auto"
        classList={{ hidden: !isModalVisible() }}
      >
        <div class="w-full max-w-xl bg-neutral-950/95 border border-amber-400/40 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
          <div class="text-center space-y-1">
            <div class="text-[11px] font-black uppercase tracking-[0.2em] text-amber-400">
              {headerLabel()}
            </div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight text-white">{titleText()}</h2>
          </div>

          <p class="text-xs sm:text-sm text-neutral-200 leading-relaxed text-center">
            {bodyText()}
          </p>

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
                  {(perk, idx) => (
                    <button
                      type="button"
                      onMouseEnter={() => props.controller.setOverlayFocusIndex(idx())}
                      onClick={() => props.controller.pickBrawlerPerk(perk.id)}
                      class="p-3 rounded-xl border text-left transition cursor-pointer"
                      classList={{
                        "border-amber-300 bg-amber-400/25 ring-2 ring-amber-300 scale-[1.02]":
                          ui().overlayFocusIndex === idx(),
                        "border-amber-400/35 bg-amber-500/10 hover:bg-amber-400/20":
                          ui().overlayFocusIndex !== idx(),
                      }}
                    >
                      <div class="text-sm font-black text-amber-300">{perk.title}</div>
                      <div class="text-xs text-neutral-200 mt-0.5">{perk.desc}</div>
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>

          <Show when={isLost()}>
            <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
                onClick={() => props.controller.retryBrawlerStage()}
                class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] cursor-pointer"
                classList={{ "ring-2 ring-white scale-[1.03]": ui().overlayFocusIndex === 0 }}
              >
                TENTAR NOVAMENTE
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(1)}
                onClick={() => props.controller.startNewBrawler()}
                class="px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 font-bold text-xs cursor-pointer"
                classList={{
                  "ring-2 ring-amber-300 border-amber-300": ui().overlayFocusIndex === 1,
                }}
              >
                Recomeçar do Zero
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(2)}
                onClick={() => props.controller.goMenu()}
                class="px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs cursor-pointer"
                classList={{
                  "ring-2 ring-amber-300 border-amber-300": ui().overlayFocusIndex === 2,
                }}
              >
                Voltar ao Menu
              </button>
            </div>
          </Show>

          <Show when={isWon()}>
            <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
                onClick={() => props.controller.startNewBrawler()}
                class="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_3px_0_#92400e] cursor-pointer"
                classList={{ "ring-2 ring-white scale-[1.03]": ui().overlayFocusIndex === 0 }}
              >
                JOGAR NOVAMENTE
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(1)}
                onClick={() => props.controller.goMenu()}
                class="px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 font-bold text-xs cursor-pointer"
                classList={{
                  "ring-2 ring-amber-300 border-amber-300": ui().overlayFocusIndex === 1,
                }}
              >
                Voltar ao Menu
              </button>
            </div>
          </Show>

          <div class="text-center text-[10px] font-mono text-white/50">{modalNavLegend()}</div>
        </div>
      </div>
    </>
  );
}
