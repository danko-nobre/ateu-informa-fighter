import { createMemo, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { BRAWLER_STAGE_COUNT } from "../../game/brawler/stages";
import { getBrawlerStage } from "../../game/brawler/step";
import { PLAYER_ROSTER } from "../../game/roster";
import { assetUrl } from "../../platform/asset-url";
import { getPortraitBgStyle } from "../../platform/assets";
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
      label: "MENU",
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
        playerKey={ui().selectedPlayer}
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
        topRightSlot={
          <div class="flex items-center gap-1 bg-[#090b10]/92 border border-slate-700/90 p-1">
            <For each={PLAYER_ROSTER}>
              {(fighter) => {
                const locked = () => fighter.id === "pedro_evil" && !ui().evilPedroUnlocked;
                const active = () => ui().selectedPlayer === fighter.id;
                return (
                  <button
                    type="button"
                    title={locked() ? (fighter.unlockHint ?? "") : fighter.name}
                    onClick={() => props.controller.setSelectedPlayer(fighter.id)}
                    class="inline-flex items-center gap-1.5 px-1.5 py-1 border text-[10px] font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
                    classList={{
                      "bg-amber-400/20 border-amber-400 text-amber-200": active(),
                      "bg-[#121722] border-slate-700 text-slate-300 hover:border-slate-500":
                        !active() && !locked(),
                      "bg-[#0b0e16] border-slate-800 text-slate-500 opacity-75": locked(),
                    }}
                  >
                    <span
                      class="w-5 h-5 border border-slate-600 shrink-0"
                      classList={{ grayscale: locked() }}
                      style={getPortraitBgStyle(fighter.id)}
                    />
                    <span>{locked() ? "🔒 EVIL" : fighter.shortName}</span>
                  </button>
                );
              }}
            </For>
          </div>
        }
        actions={mapActions()}
        onInspectNode={(idx) => props.controller.setMapInspectedIndex(idx)}
        onFocusAction={(idx) => props.controller.setOverlayFocusIndex(idx)}
      />

      <div
        id="brawlerOverlay"
        class="absolute inset-0 z-20 bg-[#07090f]/[0.88] flex flex-col items-center justify-center p-4 sm:p-6 text-white overflow-y-auto subtle-scroll"
        classList={{ hidden: !isModalVisible() }}
      >
        <div class="arcade-panel arcade-panel-accent w-full max-w-xl p-5 sm:p-6 space-y-4">
          <div class="text-center border-b border-slate-700/80 pb-2.5 space-y-1">
            <div class="font-display text-xs font-black uppercase tracking-[0.2em] text-amber-400">
              {headerLabel()}
            </div>
            <h2 class="font-display text-2xl sm:text-3xl font-black italic tracking-wide uppercase text-white">
              {titleText()}
            </h2>
          </div>

          <p class="text-xs sm:text-sm text-slate-200 leading-relaxed text-center">{bodyText()}</p>

          <Show when={dialogue().length > 0}>
            <div class="bg-[#090b10] border border-slate-700 border-l-4 border-l-amber-400 p-3 space-y-1.5">
              <For each={dialogue()}>
                {(line) => (
                  <div class="text-xs sm:text-sm text-slate-100">
                    <strong class="font-display uppercase tracking-wide text-amber-300">
                      {line.speaker}:
                    </strong>{" "}
                    {line.text}
                  </div>
                )}
              </For>
            </div>
          </Show>

          <Show when={isPerk()}>
            <div class="space-y-2">
              <div class="font-display text-xs font-black uppercase tracking-[0.18em] text-cyan-300 text-center">
                ESCOLHA UM APRIMORAMENTO
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <For each={stage().perks}>
                  {(perk, idx) => (
                    <button
                      type="button"
                      onMouseEnter={() => props.controller.setOverlayFocusIndex(idx())}
                      onClick={() => props.controller.pickBrawlerPerk(perk.id)}
                      class="arcade-btn-frame p-3.5 flex-col items-start text-left"
                      classList={{ "is-focused": ui().overlayFocusIndex === idx() }}
                    >
                      <div class="font-display text-sm font-black tracking-wide uppercase">
                        {ui().overlayFocusIndex === idx() ? "▶ " : ""}
                        {perk.title}
                      </div>
                      <div class="font-sans normal-case tracking-normal text-xs font-medium opacity-85">
                        {perk.desc}
                      </div>
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>

          <Show when={isLost()}>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
                onClick={() => props.controller.retryBrawlerStage()}
                class="arcade-btn-frame arcade-btn-primary px-5 py-2.5 text-xs sm:text-sm"
                classList={{ "is-focused": ui().overlayFocusIndex === 0 }}
              >
                {ui().overlayFocusIndex === 0 ? "▶ " : ""}TENTAR NOVAMENTE
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(1)}
                onClick={() => props.controller.startNewBrawler()}
                class="arcade-btn-frame px-4 py-2.5 text-xs"
                classList={{ "is-focused": ui().overlayFocusIndex === 1 }}
              >
                {ui().overlayFocusIndex === 1 ? "▶ " : ""}RECOMEÇAR DO ZERO
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(2)}
                onClick={() => props.controller.goMenu()}
                class="arcade-btn-frame px-4 py-2.5 text-xs"
                classList={{ "is-focused": ui().overlayFocusIndex === 2 }}
              >
                {ui().overlayFocusIndex === 2 ? "▶ " : ""}MENU
              </button>
            </div>
          </Show>

          <Show when={isWon()}>
            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(0)}
                onClick={() => props.controller.startNewBrawler()}
                class="arcade-btn-frame arcade-btn-primary px-6 py-2.5 text-xs sm:text-sm"
                classList={{ "is-focused": ui().overlayFocusIndex === 0 }}
              >
                {ui().overlayFocusIndex === 0 ? "▶ " : ""}JOGAR NOVAMENTE
              </button>
              <button
                type="button"
                onMouseEnter={() => props.controller.setOverlayFocusIndex(1)}
                onClick={() => props.controller.goMenu()}
                class="arcade-btn-frame px-4 py-2.5 text-xs"
                classList={{ "is-focused": ui().overlayFocusIndex === 1 }}
              >
                {ui().overlayFocusIndex === 1 ? "▶ " : ""}MENU
              </button>
            </div>
          </Show>

          <div class="text-center text-[10px] font-mono text-slate-400">{modalNavLegend()}</div>
        </div>
      </div>
    </>
  );
}
