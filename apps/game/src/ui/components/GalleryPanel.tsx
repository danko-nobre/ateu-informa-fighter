import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode, type GalleryTab } from "../../app/store";
import { ARCHETYPE_LABELS } from "../../game/frame-data";
import { getChapterForOpponent, OPPONENTS, PLAYER_ROSTER } from "../../game/roster";
import type { SheetKey } from "../../game/types";
import { optimizedSpriteUrl } from "../../platform/asset-url";
import { getPortraitBgStyle, SPRITE_META } from "../../platform/assets";
import { FIGHTER_DOSSIERS, getFighterDossier } from "../fighter-dossier-data";

const GOLDEN_FROG_URL = optimizedSpriteUrl("/sprites/fx/golden_frog.png?v=2");
import {
  GALLERY_BRAWLER_STAGES,
  GALLERY_CHAT_GROUPS,
  GALLERY_CHAT_NICKS,
  GALLERY_OPPONENT_QUOTES,
  GALLERY_PROPS_ART,
  GALLERY_STAGES_ART,
  GALLERY_TRACKS,
  GALLERY_VOICES,
  type VoiceCategory,
} from "../gallery-data";
import { GalleryStageViewer } from "./GalleryStageViewer";

interface GalleryPanelProps {
  controller: GameController;
}

interface MotionSpec {
  readonly id: string;
  readonly label: string;
  readonly frames: readonly number[];
  readonly stepMs: number;
}

interface FighterGalleryItem {
  readonly id: SheetKey;
  readonly name: string;
  readonly shortName: string;
  readonly subtitle: string;
  readonly quote: string;
  readonly isPlayer: boolean;
}

const GALLERY_TABS: readonly { readonly id: GalleryTab; readonly label: string }[] = [
  { id: "voices", label: "Falas" },
  { id: "music", label: "Músicas" },
  { id: "fighters", label: "Personagens" },
  { id: "stages", label: "Cenários" },
  { id: "props", label: "Props" },
];

const VOICE_FILTERS: readonly { readonly id: VoiceCategory; readonly label: string }[] = [
  { id: "pedro", label: "Pedro Ivo" },
  { id: "pedro_evil", label: "Pedro Evil" },
  { id: "announcer", label: "Narrador" },
  { id: "opponents", label: "Oponentes" },
  { id: "chat", label: "Chat ao Vivo" },
  { id: "brawler", label: "Briga de Rua" },
];

const FIGHTER_MOTIONS: readonly MotionSpec[] = [
  {
    id: "combo_loop",
    label: "Loop Combate",
    frames: [0, 1, 2, 3, 2, 8, 9, 10, 11, 12, 15],
    stepMs: 220,
  },
  { id: "walk", label: "Andar", frames: [1, 2, 3, 2], stepMs: 130 },
  { id: "idle", label: "Idle", frames: [0], stepMs: 300 },
  { id: "jump", label: "Pulo", frames: [4, 5], stepMs: 260 },
  { id: "block", label: "Defesa", frames: [6, 7], stepMs: 320 },
  { id: "punch", label: "Soco", frames: [0, 8], stepMs: 240 },
  { id: "kick", label: "Chute", frames: [0, 9], stepMs: 240 },
  { id: "low", label: "Rasteira", frames: [7, 10], stepMs: 260 },
  { id: "special", label: "Especial", frames: [0, 11], stepMs: 280 },
  { id: "super", label: "Ultimate", frames: [11, 12], stepMs: 280 },
  { id: "taunt", label: "Vitória / Taunt", frames: [15], stepMs: 300 },
  { id: "hurt", label: "Dano / K.O.", frames: [13, 14], stepMs: 360 },
];

const ALL_FIGHTER_ITEMS: readonly FighterGalleryItem[] = [
  ...PLAYER_ROSTER.map((p): FighterGalleryItem => ({
    id: p.id,
    name: p.name,
    shortName: p.shortName,
    subtitle: `${p.title} • Especial: ${p.specialName} • Ult: ${p.ultimateName}`,
    quote:
      p.id === "pedro_evil"
        ? "TEM QUE TER CLAREZA!! O Magnânimo Sapo Dourado não perdoa!"
        : "Ninguém vai pautar esse canal! Beijo no coração de todos!",
    isPlayer: true,
  })),
  ...OPPONENTS.map((o): FighterGalleryItem => ({
    id: o.id,
    name: o.name,
    shortName: o.shortName,
    subtitle: `${o.handle} • ${ARCHETYPE_LABELS[o.archetype]} • Especial: ${o.specialName}`,
    quote: o.winQuote,
    isPlayer: false,
  })),
];

function getSpriteFrameStyle(sheetKey: SheetKey, frameIdx: number): Record<string, string> {
  const meta = SPRITE_META[sheetKey];
  const col = frameIdx % meta.cols;
  const row = Math.floor(frameIdx / meta.cols);
  const posX = meta.cols > 1 ? (col / (meta.cols - 1)) * 100 : 0;
  const posY = meta.rows > 1 ? (row / (meta.rows - 1)) * 100 : 0;
  return {
    "background-image": `url('${meta.url}')`,
    "background-size": `${meta.cols * 100}% ${meta.rows * 100}%`,
    "background-position": `${posX}% ${posY}%`,
    "background-repeat": "no-repeat",
  };
}

export function GalleryPanel(props: GalleryPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());

  const [voiceFilter, setVoiceFilter] = createSignal<VoiceCategory>("pedro");
  const [chatGroupFilter, setChatGroupFilter] = createSignal<
    "allies" | "trolls" | "events" | "nicks"
  >("allies");
  const [quoteOppIdx, setQuoteOppIdx] = createSignal(0);
  const [fighterInfoMode, setFighterInfoMode] = createSignal<"motions" | "about">("motions");

  const [selectedFighterId, setSelectedFighterId] = createSignal<SheetKey>("pedro");
  const [selectedMotionId, setSelectedMotionId] = createSignal<string>("combo_loop");
  const [animPlaying, setAnimPlaying] = createSignal(true);
  const [facingLeft, setFacingLeft] = createSignal(false);
  const [showFullSheet, setShowFullSheet] = createSignal(false);
  const [frameStep, setFrameStep] = createSignal(0);

  const [selectedStageIdx, setSelectedStageIdx] = createSignal(0);
  const [selectedPropIdx, setSelectedPropIdx] = createSignal(0);

  const prevTabKey = () =>
    effectiveMode() === "gamepad" ? "L1" : effectiveMode() === "mobile" ? "‹" : "Q";
  const nextTabKey = () =>
    effectiveMode() === "gamepad" ? "R1" : effectiveMode() === "mobile" ? "›" : "E";
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  const filteredVoices = createMemo(() =>
    GALLERY_VOICES.filter((v) => v.category === voiceFilter()),
  );
  const activeChatGroup = createMemo(
    () => GALLERY_CHAT_GROUPS.find((g) => g.id === chatGroupFilter()) ?? GALLERY_CHAT_GROUPS[0],
  );
  const activeQuoteOpp = createMemo(
    () => GALLERY_OPPONENT_QUOTES[quoteOppIdx()] ?? GALLERY_OPPONENT_QUOTES[0],
  );

  const evilLocked = () => !ui().evilPedroUnlocked;

  const selectedFighter = createMemo(
    () => ALL_FIGHTER_ITEMS.find((f) => f.id === selectedFighterId()) ?? ALL_FIGHTER_ITEMS[0],
  );
  const selectedFighterDossier = createMemo(() => getFighterDossier(selectedFighterId()));

  const selectedMotion = createMemo(
    () => FIGHTER_MOTIONS.find((m) => m.id === selectedMotionId()) ?? FIGHTER_MOTIONS[0],
  );

  const activeFrameIndex = createMemo(() => {
    const frames = selectedMotion()?.frames ?? [0];
    return frames[frameStep() % frames.length] ?? 0;
  });

  createEffect(() => {
    const motion = selectedMotion();
    const playing = animPlaying();
    const inFightersArt =
      ui().phase === "menu" &&
      ui().menuScreen === "gallery" &&
      ui().galleryTab === "fighters" &&
      !showFullSheet();

    if (!playing || !inFightersArt || !motion || motion.frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setFrameStep((n) => (n + 1) % motion.frames.length);
    }, motion.stepMs);
    onCleanup(() => window.clearInterval(timer));
  });

  createEffect(() => {
    if (evilLocked() && selectedFighterId() === "pedro_evil") {
      setSelectedFighterId("pedro");
    }
  });

  const activeStageArt = createMemo(
    () => GALLERY_STAGES_ART[selectedStageIdx()] ?? GALLERY_STAGES_ART[0],
  );

  const activePropArt = createMemo(
    () => GALLERY_PROPS_ART[selectedPropIdx()] ?? GALLERY_PROPS_ART[0],
  );

  return (
    <div
      id="galleryPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 short-landscape:p-1.5 flex flex-col gap-2 short-landscape:gap-1.5"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-1 overflow-x-auto subtle-scroll min-w-0">
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <button
              type="button"
              aria-label="Aba anterior"
              onClick={() => props.controller.cycleSettingsTab(-1)}
              class="hidden sm:inline-flex px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
            >
              {prevTabKey()}
            </button>
          </Show>
          <For each={GALLERY_TABS}>
            {(tab) => (
              <button
                id={`galleryTab_${tab.id}`}
                type="button"
                onClick={() => props.controller.setGalleryTab(tab.id)}
                class="arcade-tab px-2 sm:px-3 py-1 text-xs sm:text-base whitespace-nowrap shrink-0"
                classList={{ "is-active": ui().galleryTab === tab.id }}
              >
                {tab.label}
              </button>
            )}
          </For>
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <button
              type="button"
              aria-label="Próxima aba"
              onClick={() => props.controller.cycleSettingsTab(1)}
              class="hidden sm:inline-flex px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
            >
              {nextTabKey()}
            </button>
          </Show>
        </div>

        <button
          id="galleryBackBtn"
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

      <div class="flex-1 min-h-0 flex flex-col gap-2 short-landscape:gap-1.5 overflow-hidden">
        <Switch>
          <Match when={ui().galleryTab === "voices"}>
            <div class="flex items-center justify-between gap-1.5 flex-wrap shrink-0">
              <div class="flex items-center gap-1 overflow-x-auto subtle-scroll min-w-0">
                <For each={VOICE_FILTERS}>
                  {(f) => (
                    <button
                      type="button"
                      onClick={() => setVoiceFilter(f.id)}
                      class="px-2.5 sm:px-3 py-1 border text-xs sm:text-base font-display font-black uppercase tracking-wide cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      classList={{
                        "bg-amber-400 text-black border-amber-200": voiceFilter() === f.id,
                        "bg-[#0d111a] text-slate-300 border-slate-700 hover:border-slate-500":
                          voiceFilter() !== f.id,
                      }}
                    >
                      {f.id === "pedro_evil" && evilLocked() ? "🔒 " : ""}
                      {f.label}
                    </button>
                  )}
                </For>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <Show when={ui().activeGalleryVoice !== null}>
                  <button
                    type="button"
                    onClick={() => props.controller.stopVoicePreview()}
                    class="px-2 py-0.5 bg-red-600/85 hover:bg-red-500 text-white font-display text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer whitespace-nowrap"
                  >
                    ⏹ PARAR
                  </button>
                </Show>
                <small class="font-mono text-slate-400 text-xs sm:text-sm">
                  {voiceFilter() === "opponents"
                    ? `${GALLERY_OPPONENT_QUOTES.length} oponentes`
                    : voiceFilter() === "brawler"
                      ? `${GALLERY_BRAWLER_STAGES.length} fases`
                      : voiceFilter() === "chat"
                        ? chatGroupFilter() === "nicks"
                          ? `${GALLERY_CHAT_NICKS.allies.length + GALLERY_CHAT_NICKS.trolls.length} nicks`
                          : `${activeChatGroup()?.lines.length ?? 0} mensagens`
                        : `${filteredVoices().length} áudios • ${effectiveMode() === "mobile" ? "Toque" : "Clique"} para ouvir`}
                </small>
              </div>
            </div>

            <Switch>
              <Match when={voiceFilter() === "opponents"}>
                <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 overflow-hidden">
                  <div class="sm:col-span-4 subtle-scroll overflow-y-auto flex sm:flex-col gap-1 pr-0.5 shrink-0 max-h-24 sm:max-h-none">
                    <For each={GALLERY_OPPONENT_QUOTES}>
                      {(opp, idx) => (
                        <button
                          type="button"
                          onClick={() => setQuoteOppIdx(idx())}
                          class="arcade-row px-2 py-1.5 flex items-center gap-2 text-left cursor-pointer shrink-0"
                          classList={{ "is-focused": quoteOppIdx() === idx() }}
                        >
                          <span
                            class="w-7 h-7 border shrink-0"
                            style={{
                              ...getPortraitBgStyle(opp.id),
                              "border-color": opp.color,
                            }}
                          />
                          <span class="font-display text-xs sm:text-sm font-black uppercase text-slate-100 truncate">
                            {opp.shortName}
                          </span>
                        </button>
                      )}
                    </For>
                  </div>

                  <Show when={activeQuoteOpp()}>
                    {(opp) => {
                      const dossier = () => FIGHTER_DOSSIERS[opp().id];
                      const chapter = () => getChapterForOpponent(opp().id);
                      return (
                        <div class="sm:col-span-8 flex-1 min-h-0 subtle-scroll overflow-y-auto bg-[#090b10] border border-slate-700/80 p-3 space-y-3">
                          <div class="flex items-center gap-2.5 border-b border-slate-800 pb-2">
                            <span
                              class="w-11 h-11 border-2 shrink-0"
                              style={{
                                ...getPortraitBgStyle(opp().id),
                                "border-color": opp().color,
                              }}
                            />
                            <div class="min-w-0 flex-1">
                              <div class="font-display text-base sm:text-lg font-black uppercase text-white truncate">
                                {opp().name}
                              </div>
                              <small class="block font-mono text-amber-300 truncate">
                                CAP.{chapter().number} • {ARCHETYPE_LABELS[opp().archetype]} •{" "}
                                {opp().hp} HP • {opp().handle}
                              </small>
                            </div>
                          </div>

                          <div class="space-y-1.5">
                            <small class="block font-display font-black uppercase tracking-wider text-amber-400">
                              SOBRE O PERSONAGEM
                            </small>
                            <div class="p-2.5 bg-[#0e1320] border border-slate-800 space-y-1">
                              <div class="font-display text-xs sm:text-sm font-black uppercase text-amber-200">
                                {dossier().tagline}
                              </div>
                              <p class="text-xs sm:text-sm text-slate-200 leading-relaxed">
                                {dossier().satire}
                              </p>
                            </div>
                          </div>

                          <div class="space-y-1.5">
                            <small class="block font-display font-black uppercase tracking-wider text-cyan-300">
                              GOLPES &amp; HABILIDADES
                            </small>
                            <div class="space-y-1">
                              <Show when={dossier().passive}>
                                {(passive) => (
                                  <div class="p-2 bg-[#12101e] border border-purple-500/40 text-xs sm:text-sm">
                                    <span class="font-display font-black uppercase text-purple-300">
                                      PASSIVA • {passive().name}:{" "}
                                    </span>
                                    <span class="text-slate-200">{passive().desc}</span>
                                  </div>
                                )}
                              </Show>
                              <For each={dossier().specials}>
                                {(move) => (
                                  <div class="p-2 bg-[#0d111a] border border-slate-800 text-xs sm:text-sm">
                                    <span class="font-display font-black uppercase text-amber-300">
                                      {move.name}:{" "}
                                    </span>
                                    <span class="text-slate-200">{move.desc}</span>
                                  </div>
                                )}
                              </For>
                              <div class="p-2 bg-[#170d12] border border-red-800/60 text-xs sm:text-sm">
                                <span class="font-display font-black uppercase text-red-400">
                                  ULTIMATE • {dossier().ultimate.name}:{" "}
                                </span>
                                <span class="text-slate-200">{dossier().ultimate.desc}</span>
                              </div>
                            </div>
                          </div>

                          <div class="space-y-1">
                            <small class="block font-display font-black uppercase tracking-wider text-amber-400">
                              PROVOCAÇÕES (TAUNTS)
                            </small>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              <For each={opp().taunts}>
                                {(line) => (
                                  <div class="p-2 bg-[#0e1320] border border-slate-800 text-xs sm:text-sm text-slate-200 italic">
                                    &ldquo;{line}&rdquo;
                                  </div>
                                )}
                              </For>
                            </div>
                          </div>

                          <div class="space-y-1.5">
                            <small class="block font-display font-black uppercase tracking-wider text-red-400">
                              VITÓRIA DE {opp().shortName}
                            </small>
                            <div class="p-2.5 bg-[#150d10] border border-red-900/50 text-xs sm:text-sm text-slate-200 italic">
                              &ldquo;{opp().winQuote}&rdquo;
                            </div>
                          </div>

                          <div class="space-y-1.5">
                            <small class="block font-display font-black uppercase tracking-wider text-cyan-300">
                              VITÓRIA DO PEDRO IVO
                            </small>
                            <div class="p-2.5 bg-[#0b131d] border border-cyan-900/50 text-xs sm:text-sm text-slate-200 italic">
                              &ldquo;{opp().pedroWinQuote}&rdquo;
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  </Show>
                </div>
              </Match>

              <Match when={voiceFilter() === "chat"}>
                <div class="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                  <div class="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <For each={GALLERY_CHAT_GROUPS}>
                      {(grp) => (
                        <button
                          type="button"
                          onClick={() => setChatGroupFilter(grp.id)}
                          class="px-2.5 py-1 border text-xs sm:text-sm font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
                          classList={{
                            "bg-amber-400 text-black border-amber-200":
                              chatGroupFilter() === grp.id,
                            "bg-[#0d111a] text-slate-300 border-slate-700 hover:border-slate-500":
                              chatGroupFilter() !== grp.id,
                          }}
                        >
                          {grp.label} ({grp.lines.length})
                        </button>
                      )}
                    </For>
                    <button
                      type="button"
                      onClick={() => setChatGroupFilter("nicks")}
                      class="px-2.5 py-1 border text-xs sm:text-sm font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
                      classList={{
                        "bg-amber-400 text-black border-amber-200": chatGroupFilter() === "nicks",
                        "bg-[#0d111a] text-slate-300 border-slate-700 hover:border-slate-500":
                          chatGroupFilter() !== "nicks",
                      }}
                    >
                      Nicks ({GALLERY_CHAT_NICKS.allies.length + GALLERY_CHAT_NICKS.trolls.length})
                    </button>
                  </div>

                  <Show
                    when={chatGroupFilter() !== "nicks"}
                    fallback={
                      <div class="subtle-scroll flex-1 overflow-y-auto space-y-3 pr-1">
                        <div class="space-y-1.5">
                          <small class="block font-display font-black uppercase tracking-wider text-emerald-400">
                            NICKS ALIADOS ({GALLERY_CHAT_NICKS.allies.length})
                          </small>
                          <div class="flex flex-wrap gap-1.5">
                            <For each={GALLERY_CHAT_NICKS.allies}>
                              {(nick) => (
                                <span
                                  class="px-2 py-0.5 bg-[#0a1412] border border-emerald-700/60 font-mono text-xs"
                                  style={{ color: nick.color }}
                                >
                                  {nick.name}
                                </span>
                              )}
                            </For>
                          </div>
                        </div>
                        <div class="space-y-1.5">
                          <small class="block font-display font-black uppercase tracking-wider text-red-400">
                            NICKS TROLLS ({GALLERY_CHAT_NICKS.trolls.length})
                          </small>
                          <div class="flex flex-wrap gap-1.5">
                            <For each={GALLERY_CHAT_NICKS.trolls}>
                              {(nick) => (
                                <span
                                  class="px-2 py-0.5 bg-[#160b0e] border border-red-800/60 font-mono text-xs"
                                  style={{ color: nick.color }}
                                >
                                  {nick.name}
                                </span>
                              )}
                            </For>
                          </div>
                        </div>
                      </div>
                    }
                  >
                    <Show when={activeChatGroup()}>
                      {(grp) => (
                        <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1 content-start">
                          <For each={grp().lines}>
                            {(line, idx) => (
                              <div
                                class="p-2 bg-[#090b10] border border-slate-800 border-l-2 text-xs sm:text-sm text-slate-200"
                                style={{ "border-left-color": grp().accent }}
                              >
                                <small class="font-mono text-slate-500 mr-1.5">
                                  #{String(idx() + 1).padStart(2, "0")}
                                </small>
                                <span>{line}</span>
                              </div>
                            )}
                          </For>
                        </div>
                      )}
                    </Show>
                  </Show>
                </div>
              </Match>

              <Match when={voiceFilter() === "brawler"}>
                <div class="subtle-scroll flex-1 overflow-y-auto space-y-2.5 pr-1">
                  <For each={GALLERY_BRAWLER_STAGES}>
                    {(stage) => (
                      <div class="p-3 bg-[#090b10] border border-slate-700/80 space-y-2">
                        <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                          <div class="font-display text-sm sm:text-base font-black uppercase text-amber-300">
                            FASE {stage.index + 1} — {stage.name}
                          </div>
                          <Show when={stage.unlockLabel}>
                            {(label) => (
                              <small class="px-1.5 py-0.5 bg-cyan-500/15 border border-cyan-500/40 font-mono text-[11px] text-cyan-300 uppercase">
                                DESBLOQUEIA: {label()}
                              </small>
                            )}
                          </Show>
                        </div>
                        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {stage.introText}
                        </p>
                        <div class="space-y-1">
                          <For each={stage.preDialogue}>
                            {(line) => (
                              <div class="p-1.5 bg-[#0e1320] border-l-2 border-amber-400 text-xs sm:text-sm text-slate-200">
                                <strong class="text-amber-300">{line.speaker}:</strong> &ldquo;
                                {line.text}&rdquo;
                              </div>
                            )}
                          </For>
                        </div>
                        <p class="text-xs sm:text-sm text-emerald-300/90 leading-relaxed">
                          {stage.clearText}
                        </p>
                        <div class="space-y-1">
                          <For each={stage.clearDialogue}>
                            {(line) => (
                              <div class="p-1.5 bg-[#0b1512] border-l-2 border-emerald-400 text-xs sm:text-sm text-slate-200">
                                <strong class="text-emerald-300">{line.speaker}:</strong> &ldquo;
                                {line.text}&rdquo;
                              </div>
                            )}
                          </For>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </Match>

              <Match when={voiceFilter() === "pedro_evil" && evilLocked()}>
                <div class="flex-1 flex flex-col items-center justify-center text-center p-4 bg-[#090b10] border border-amber-500/30 space-y-2">
                  <div class="text-2xl">🔒</div>
                  <div class="font-display text-lg font-black uppercase text-amber-300">
                    ACERVO SECRETO DO PEDRO EVIL DOURADO
                  </div>
                  <p class="text-base text-slate-400 max-w-md">
                    Zere o Modo Arcade na dificuldade <strong>Hardcore</strong> para liberar os 20
                    clipes de voz e artes exclusivas do Profeta da Clareza!
                  </p>
                </div>
              </Match>

              <Match when={true}>
                <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                  <For each={filteredVoices()}>
                    {(entry) => {
                      const playing = () => ui().activeGalleryVoice === entry.id;
                      return (
                        <button
                          type="button"
                          onClick={() => props.controller.previewVoice(entry.id)}
                          class="arcade-row p-2.5 text-left flex items-start gap-2.5 cursor-pointer"
                          classList={{ "is-focused": playing() }}
                        >
                          <span
                            class="w-8 h-8 shrink-0 inline-flex items-center justify-center border text-base font-black"
                            classList={{
                              "bg-amber-400 text-black border-amber-200": playing(),
                              "bg-[#121722] text-amber-300 border-slate-700": !playing(),
                            }}
                          >
                            {playing() ? "🔊" : "▶"}
                          </span>
                          <div class="min-w-0 flex-1">
                            <small class="block font-display font-black uppercase tracking-wider text-amber-300 truncate">
                              {entry.label}
                            </small>
                            <div class="text-base text-slate-200 leading-snug line-clamp-2 mt-0.5">
                              &ldquo;{entry.quote}&rdquo;
                            </div>
                          </div>
                        </button>
                      );
                    }}
                  </For>
                </div>
              </Match>
            </Switch>
          </Match>

          <Match when={ui().galleryTab === "music"}>
            <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              <For each={GALLERY_TRACKS}>
                {(item) => {
                  const isPlaying = () => ui().activeGalleryTrack === item.track;
                  return (
                    <div
                      onClick={() => props.controller.previewMusicTrack(item.track)}
                      class="relative overflow-hidden border text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors min-h-[82px]"
                      classList={{
                        "border-amber-400 bg-amber-400/10": isPlaying(),
                        "border-slate-700 bg-[#0c1019] hover:border-slate-500": !isPlaying(),
                      }}
                    >
                      <div
                        class="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
                        style={{ "background-image": `url('${item.coverUrl}')` }}
                      />
                      <button
                        type="button"
                        aria-label={`Tocar ${item.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          props.controller.previewMusicTrack(item.track);
                        }}
                        class="relative z-10 w-10 h-10 shrink-0 bg-[#090b10]/90 border border-slate-600 flex items-center justify-center cursor-pointer"
                      >
                        <Show
                          when={isPlaying()}
                          fallback={<span class="text-amber-300 text-base">▶</span>}
                        >
                          <div class="flex items-end gap-0.5 h-5">
                            <span
                              class="eq-bar w-1 h-full bg-amber-400"
                              style={{ "animation-delay": "0ms" }}
                            />
                            <span
                              class="eq-bar w-1 h-full bg-cyan-400"
                              style={{ "animation-delay": "180ms" }}
                            />
                            <span
                              class="eq-bar w-1 h-full bg-amber-400"
                              style={{ "animation-delay": "340ms" }}
                            />
                          </div>
                        </Show>
                      </button>
                      <div class="relative z-10 min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-display text-base font-black uppercase text-white truncate">
                            {item.title}
                          </span>
                          <div class="flex items-center gap-1.5 shrink-0">
                            <Show when={isPlaying()}>
                              <small class="font-mono font-black uppercase text-amber-300">
                                TOCANDO
                              </small>
                            </Show>
                            <Show when={item.originalUrl}>
                              {(url) => (
                                <a
                                  href={url()}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  class="px-1.5 py-0.5 bg-black/70 border border-slate-600 hover:border-amber-400 text-slate-200 hover:text-amber-300 font-mono text-sm leading-tight transition-colors"
                                >
                                  ↗ YT
                                </a>
                              )}
                            </Show>
                          </div>
                        </div>
                        <small
                          class="block font-mono font-bold uppercase truncate"
                          style={{ color: item.accent }}
                        >
                          {item.subtitle}
                        </small>
                        <small class="block text-slate-300/90 leading-snug mt-0.5 line-clamp-1">
                          {item.where}
                        </small>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>
          </Match>

          <Match when={ui().galleryTab === "fighters"}>
            <div class="flex items-center justify-end gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setAnimPlaying((v) => !v)}
                class="px-2.5 py-1 border text-sm font-mono font-black uppercase cursor-pointer"
                classList={{
                  "bg-amber-400/20 border-amber-400 text-amber-200": animPlaying(),
                  "bg-[#0d111a] border-slate-700 text-slate-300": !animPlaying(),
                }}
              >
                {animPlaying() ? "⏸ PAUSAR" : "▶ PLAY"}
              </button>
              <button
                type="button"
                onClick={() => setFacingLeft((v) => !v)}
                class="px-2.5 py-1 bg-[#0d111a] hover:border-amber-400 border border-slate-700 text-sm font-mono font-black text-slate-200 cursor-pointer"
              >
                DIR: {facingLeft() ? "←" : "→"}
              </button>
              <button
                type="button"
                onClick={() => setShowFullSheet((v) => !v)}
                class="px-2.5 py-1 border text-sm font-mono font-black uppercase cursor-pointer"
                classList={{
                  "bg-cyan-400/20 border-cyan-400 text-cyan-200": showFullSheet(),
                  "bg-[#0d111a] border-slate-700 text-slate-300": !showFullSheet(),
                }}
              >
                {showFullSheet() ? "ANIMADO" : "SHEET 4×4"}
              </button>
            </div>

            <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 overflow-hidden">
              <div class="shrink-0 sm:col-span-3 subtle-scroll flex sm:block gap-1 sm:space-y-1 overflow-x-auto sm:overflow-y-auto sm:overflow-x-hidden pb-1 sm:pb-0 sm:pr-1 min-h-0">
                <For each={ALL_FIGHTER_ITEMS}>
                  {(item) => {
                    const locked = () => item.id === "pedro_evil" && evilLocked();
                    const active = () => selectedFighterId() === item.id;
                    return (
                      <button
                        type="button"
                        disabled={locked()}
                        onClick={() => {
                          setSelectedFighterId(item.id);
                          setFrameStep(0);
                        }}
                        class="shrink-0 sm:w-full flex items-center gap-1.5 sm:gap-2 p-1.5 border text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                        classList={{
                          "bg-amber-400/15 border-amber-400 text-amber-200": active(),
                          "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                            !active(),
                        }}
                      >
                        <div
                          class="w-7 h-7 sm:w-8 sm:h-8 border border-slate-700 shrink-0 relative overflow-hidden"
                          classList={{ grayscale: locked() }}
                          style={getPortraitBgStyle(item.id)}
                        >
                          <Show when={locked()}>
                            <div class="absolute inset-0 bg-black/75 flex items-center justify-center text-xs">
                              🔒
                            </div>
                          </Show>
                        </div>
                        <div class="min-w-0 sm:flex-1">
                          <div class="font-display text-xs sm:text-base font-black uppercase truncate leading-tight">
                            {locked() ? "???" : item.shortName}
                          </div>
                          <small class="hidden sm:block font-mono text-slate-400 truncate">
                            {locked() ? "Hardcore" : item.isPlayer ? "Jogável" : "Oponente"}
                          </small>
                        </div>
                      </button>
                    );
                  }}
                </For>
              </div>

              <div class="flex-1 sm:col-span-5 flex flex-col gap-1.5 min-h-0">
                <div
                  class="flex-1 min-h-0 bg-[#070a12] border border-slate-700 relative flex items-center justify-center overflow-hidden p-2"
                  style={{
                    "background-image": "repeating-conic-gradient(#121722 0% 25%, #0a0d14 0% 50%)",
                    "background-size": "18px 18px",
                  }}
                >
                  <Show
                    when={!showFullSheet()}
                    fallback={
                      <img
                        src={SPRITE_META[selectedFighterId()].url}
                        alt={selectedFighter()?.name ?? "Spritesheet"}
                        class="max-h-full max-w-full object-contain"
                      />
                    }
                  >
                    <div class="relative w-full h-full max-w-[210px] max-h-[210px] short-landscape:max-w-[130px] short-landscape:max-h-[130px] aspect-square flex items-center justify-center">
                      <Show when={selectedFighterId() === "pedro_evil"}>
                        <div
                          class="absolute bottom-2 w-[42%] aspect-square pointer-events-none"
                          style={{
                            left: facingLeft() ? "auto" : "-14%",
                            right: facingLeft() ? "-14%" : "auto",
                            "background-image": `url('${GOLDEN_FROG_URL}')`,
                            "background-size": "400% 200%",
                            "background-position":
                              selectedMotionId() === "walk"
                                ? "100% 0%"
                                : selectedMotionId() === "taunt" ||
                                    selectedMotionId() === "special" ||
                                    selectedMotionId() === "super"
                                  ? "33.33% 100%"
                                  : "0% 0%",
                            "background-repeat": "no-repeat",
                            transform: facingLeft() ? "scaleX(-1)" : undefined,
                          }}
                        />
                      </Show>
                      <div
                        class="w-full h-full transition-transform duration-100"
                        style={{
                          ...getSpriteFrameStyle(selectedFighterId(), activeFrameIndex()),
                          transform: facingLeft() ? "scaleX(-1)" : undefined,
                        }}
                      />
                      <div class="absolute bottom-1 inset-x-4 h-[2px] bg-amber-400/35 pointer-events-none" />
                    </div>
                    <small class="absolute top-1.5 left-1.5 px-2 py-0.5 bg-black/80 border border-slate-700 font-mono text-amber-300 leading-tight">
                      {selectedMotion()?.label.toUpperCase()} • #{activeFrameIndex()}
                    </small>
                  </Show>
                </div>

                <div class="flex sm:hidden gap-1 overflow-x-auto subtle-scroll pb-0.5 shrink-0">
                  <For each={FIGHTER_MOTIONS}>
                    {(motion) => {
                      const active = () => !showFullSheet() && selectedMotionId() === motion.id;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setShowFullSheet(false);
                            setSelectedMotionId(motion.id);
                            setFrameStep(0);
                          }}
                          class="px-2.5 py-1 border font-display text-sm font-black uppercase whitespace-nowrap shrink-0 cursor-pointer"
                          classList={{
                            "bg-amber-400 text-black border-amber-200": active(),
                            "bg-[#0c1019] text-slate-200 border-slate-700": !active(),
                          }}
                        >
                          {motion.label}
                        </button>
                      );
                    }}
                  </For>
                </div>

                <div class="bg-[#090b10] border border-slate-800 px-2.5 py-1.5 flex items-center gap-2 shrink-0">
                  <div
                    class="w-9 h-9 border border-amber-400 shrink-0"
                    style={getPortraitBgStyle(selectedFighterId())}
                  />
                  <div class="min-w-0 flex-1">
                    <div class="font-display text-base font-black uppercase text-amber-300 truncate leading-tight">
                      {selectedFighter()?.name}
                    </div>
                    <small class="block font-mono text-slate-400 truncate">
                      {selectedFighter()?.subtitle}
                    </small>
                  </div>
                </div>
              </div>

              <div class="hidden sm:flex col-span-4 flex-col gap-1.5 min-h-0">
                <div class="grid grid-cols-2 border border-slate-700/80 bg-[#0b0e16] shrink-0">
                  <button
                    type="button"
                    onClick={() => setFighterInfoMode("motions")}
                    class="arcade-tab py-1 text-xs"
                    classList={{ "is-active": fighterInfoMode() === "motions" }}
                  >
                    MOVIMENTOS
                  </button>
                  <button
                    type="button"
                    onClick={() => setFighterInfoMode("about")}
                    class="arcade-tab py-1 text-xs"
                    classList={{ "is-active": fighterInfoMode() === "about" }}
                  >
                    SOBRE &amp; GOLPES
                  </button>
                </div>

                <Show
                  when={fighterInfoMode() === "motions"}
                  fallback={
                    <div class="subtle-scroll flex-1 overflow-y-auto bg-[#090b10] border border-slate-800 p-2 space-y-2 text-xs">
                      <div>
                        <div class="font-display font-black uppercase text-amber-300">
                          {selectedFighterDossier().tagline}
                        </div>
                        <p class="text-slate-300 leading-snug mt-0.5">
                          {selectedFighterDossier().satire}
                        </p>
                      </div>
                      <Show when={selectedFighterDossier().passive}>
                        {(passive) => (
                          <div class="p-1.5 bg-[#12101e] border border-purple-500/40">
                            <span class="font-display font-black uppercase text-purple-300">
                              PASSIVA • {passive().name}:{" "}
                            </span>
                            <span class="text-slate-200">{passive().desc}</span>
                          </div>
                        )}
                      </Show>
                      <div class="space-y-1">
                        <For each={selectedFighterDossier().specials}>
                          {(move) => (
                            <div class="p-1.5 bg-[#0d111a] border border-slate-800">
                              <span class="font-display font-black uppercase text-amber-300">
                                {move.name}:{" "}
                              </span>
                              <span class="text-slate-200">{move.desc}</span>
                            </div>
                          )}
                        </For>
                        <div class="p-1.5 bg-[#170d12] border border-red-800/60">
                          <span class="font-display font-black uppercase text-red-400">
                            ULT • {selectedFighterDossier().ultimate.name}:{" "}
                          </span>
                          <span class="text-slate-200">
                            {selectedFighterDossier().ultimate.desc}
                          </span>
                        </div>
                      </div>
                    </div>
                  }
                >
                  <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-2 gap-1 pr-0.5 content-start">
                    <For each={FIGHTER_MOTIONS}>
                      {(motion) => {
                        const active = () => !showFullSheet() && selectedMotionId() === motion.id;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setShowFullSheet(false);
                              setSelectedMotionId(motion.id);
                              setFrameStep(0);
                            }}
                            class="px-2 py-1.5 border text-left font-display text-sm font-black uppercase tracking-wide cursor-pointer transition-colors truncate"
                            classList={{
                              "bg-amber-400 text-black border-amber-200": active(),
                              "bg-[#0c1019] text-slate-200 border-slate-700 hover:border-slate-500":
                                !active(),
                            }}
                          >
                            {motion.label}
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </Show>

                <small class="italic text-slate-300 bg-[#090b10] border-l-2 border-amber-400 px-2 py-1 line-clamp-2 shrink-0">
                  &ldquo;{selectedFighter()?.quote}&rdquo;
                </small>
              </div>
            </div>
          </Match>

          <Match when={ui().galleryTab === "stages"}>
            <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 overflow-hidden">
              <div class="shrink-0 sm:col-span-4 subtle-scroll flex sm:block gap-1 sm:space-y-1 overflow-x-auto sm:overflow-y-auto sm:overflow-x-hidden pb-1 sm:pb-0 sm:pr-1 min-h-0">
                <For each={GALLERY_STAGES_ART}>
                  {(st, idx) => (
                    <button
                      type="button"
                      onClick={() => setSelectedStageIdx(idx())}
                      class="shrink-0 sm:w-full p-1.5 border text-left flex items-center gap-2 cursor-pointer transition-colors"
                      classList={{
                        "bg-amber-400/15 border-amber-400 text-amber-200":
                          selectedStageIdx() === idx(),
                        "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                          selectedStageIdx() !== idx(),
                      }}
                    >
                      <div
                        class="w-10 h-7 sm:w-12 sm:h-8 bg-cover bg-center border border-slate-700 shrink-0"
                        style={{ "background-image": `url('${st.imageUrl}')` }}
                      />
                      <div class="min-w-0 sm:flex-1">
                        <div class="font-display text-xs sm:text-base font-black uppercase truncate">
                          {st.title}
                        </div>
                      </div>
                    </button>
                  )}
                </For>
              </div>
              <Show when={activeStageArt()}>
                {(st) => (
                  <GalleryStageViewer
                    controller={props.controller}
                    stageId={st().stageId ?? "olavismo"}
                    title={st().title}
                    subtitle={st().subtitle}
                  />
                )}
              </Show>
            </div>
          </Match>

          <Match when={ui().galleryTab === "props"}>
            <div class="flex-1 min-h-0 flex flex-col sm:grid sm:grid-cols-12 gap-2 overflow-hidden">
              <div class="shrink-0 sm:col-span-4 subtle-scroll flex sm:block gap-1 sm:space-y-1 overflow-x-auto sm:overflow-y-auto sm:overflow-x-hidden pb-1 sm:pb-0 sm:pr-1 min-h-0">
                <For each={GALLERY_PROPS_ART}>
                  {(art, idx) => {
                    const locked = () => Boolean(art.lockedByEvil && evilLocked());
                    return (
                      <button
                        type="button"
                        disabled={locked()}
                        onClick={() => setSelectedPropIdx(idx())}
                        class="shrink-0 sm:w-full p-1.5 sm:p-2 border text-left cursor-pointer transition-colors disabled:opacity-55 disabled:cursor-not-allowed max-w-[180px] sm:max-w-none"
                        classList={{
                          "bg-amber-400/15 border-amber-400 text-amber-200":
                            selectedPropIdx() === idx(),
                          "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                            selectedPropIdx() !== idx(),
                        }}
                      >
                        <div class="font-display text-xs sm:text-base font-black uppercase truncate">
                          {locked() ? "🔒 ARTE SECRETA" : art.title}
                        </div>
                        <small class="hidden sm:block text-slate-400 truncate">
                          {locked() ? "Zere no Hardcore" : art.subtitle}
                        </small>
                      </button>
                    );
                  }}
                </For>
              </div>
              <div class="flex-1 sm:col-span-8 flex flex-col gap-1.5 min-h-0">
                <div
                  class="flex-1 min-h-0 bg-[#070a12] border border-slate-700 flex items-center justify-center overflow-hidden p-2"
                  style={{
                    "background-image": "repeating-conic-gradient(#121722 0% 25%, #0a0d14 0% 50%)",
                    "background-size": "18px 18px",
                  }}
                >
                  <Show when={activePropArt()}>
                    {(art) => (
                      <Show
                        when={!(art().lockedByEvil && evilLocked())}
                        fallback={<span class="text-3xl">🔒</span>}
                      >
                        <img
                          src={art().imageUrl}
                          alt={art().title}
                          class="max-h-full max-w-full object-contain"
                        />
                      </Show>
                    )}
                  </Show>
                </div>
                <div class="bg-[#090b10] border border-slate-800 px-2.5 py-1.5 shrink-0">
                  <div class="font-display text-base font-black uppercase text-amber-300">
                    {activePropArt()?.lockedByEvil && evilLocked()
                      ? "ARTE SECRETA (HARDCORE)"
                      : activePropArt()?.title}
                  </div>
                  <small class="block text-slate-400">{activePropArt()?.subtitle}</small>
                </div>
              </div>
            </div>
          </Match>
        </Switch>
      </div>
    </div>
  );
}
