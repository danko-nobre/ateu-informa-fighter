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
import { OPPONENTS, PLAYER_ROSTER } from "../../game/roster";
import type { SheetKey } from "../../game/types";
import { optimizedSpriteUrl } from "../../platform/asset-url";
import { getPortraitBgStyle, SPRITE_META } from "../../platform/assets";

const GOLDEN_FROG_URL = optimizedSpriteUrl("/sprites/fx/golden_frog.png?v=1");
import {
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
  { id: "art", label: "Personagens" },
];

const VOICE_FILTERS: readonly { readonly id: VoiceCategory; readonly label: string }[] = [
  { id: "pedro", label: "Pedro Ivo" },
  { id: "pedro_evil", label: "Pedro Evil" },
  { id: "announcer", label: "Narrador & Líder" },
];

type ArtSection = "fighters" | "stages" | "props";

const ART_SECTIONS: readonly { readonly id: ArtSection; readonly label: string }[] = [
  { id: "fighters", label: "Lutadores (17)" },
  { id: "stages", label: "Cenários (5)" },
  { id: "props", label: "Props & Poderes" },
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
  const [artSection, setArtSection] = createSignal<ArtSection>("fighters");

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

  const evilLocked = () => !ui().evilPedroUnlocked;

  const selectedFighter = createMemo(
    () => ALL_FIGHTER_ITEMS.find((f) => f.id === selectedFighterId()) ?? ALL_FIGHTER_ITEMS[0],
  );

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
      ui().galleryTab === "art" &&
      artSection() === "fighters" &&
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
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3 flex flex-col gap-2"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 shrink-0 flex-wrap">
        <div class="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            aria-label="Aba anterior"
            onClick={() => props.controller.cycleSettingsTab(-1)}
            class="px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
          >
            {prevTabKey()}
          </button>
          <For each={GALLERY_TABS}>
            {(tab) => (
              <button
                id={`galleryTab_${tab.id}`}
                type="button"
                onClick={() => props.controller.setGalleryTab(tab.id)}
                class="arcade-tab px-3 py-1 text-base"
                classList={{ "is-active": ui().galleryTab === tab.id }}
              >
                {tab.label}
              </button>
            )}
          </For>
          <button
            type="button"
            aria-label="Próxima aba"
            onClick={() => props.controller.cycleSettingsTab(1)}
            class="px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
          >
            {nextTabKey()}
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <Show when={ui().galleryTab === "voices" && ui().activeGalleryVoice !== null}>
            <button
              type="button"
              onClick={() => props.controller.stopVoicePreview()}
              class="px-2.5 py-1 bg-red-600/85 hover:bg-red-500 text-white font-display text-sm font-black uppercase tracking-wider cursor-pointer"
            >
              ⏹ PARAR VOZ
            </button>
          </Show>
          <button
            id="galleryBackBtn"
            type="button"
            onClick={() => props.controller.backMenu()}
            class="arcade-btn-frame px-3 py-1 text-base gap-1.5"
          >
            <span>VOLTAR</span>
            <Show when={effectiveMode() !== "mobile"}>
              <small class="px-1.5 bg-black/50 border border-slate-600 font-mono text-amber-300 leading-tight">
                {backKey()}
              </small>
            </Show>
          </button>
        </div>
      </div>

      <div class="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
        <Switch>
          <Match when={ui().galleryTab === "voices"}>
            <div class="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div class="flex items-center gap-1 flex-wrap">
                <For each={VOICE_FILTERS}>
                  {(f) => (
                    <button
                      type="button"
                      onClick={() => setVoiceFilter(f.id)}
                      class="px-3 py-1 border text-base font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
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
              <small class="font-mono text-slate-400">
                {filteredVoices().length} áudios • Clique para ouvir
              </small>
            </div>

            <Show
              when={!(voiceFilter() === "pedro_evil" && evilLocked())}
              fallback={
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
              }
            >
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
            </Show>
          </Match>

          <Match when={ui().galleryTab === "music"}>
            <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              <For each={GALLERY_TRACKS}>
                {(item) => {
                  const isPlaying = () => ui().activeGalleryTrack === item.track;
                  return (
                    <button
                      type="button"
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
                      <div class="relative z-10 w-10 h-10 shrink-0 bg-[#090b10]/90 border border-slate-600 flex items-center justify-center">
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
                      </div>
                      <div class="relative z-10 min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-display text-base font-black uppercase text-white truncate">
                            {item.title}
                          </span>
                          <Show when={isPlaying()}>
                            <small class="font-mono font-black uppercase text-amber-300 shrink-0">
                              TOCANDO
                            </small>
                          </Show>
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
                    </button>
                  );
                }}
              </For>
            </div>
          </Match>

          <Match when={ui().galleryTab === "art"}>
            <div class="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div class="flex items-center gap-1 flex-wrap">
                <For each={ART_SECTIONS}>
                  {(sec) => (
                    <button
                      type="button"
                      onClick={() => setArtSection(sec.id)}
                      class="px-3 py-1 border text-base font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
                      classList={{
                        "bg-amber-400 text-black border-amber-200": artSection() === sec.id,
                        "bg-[#0d111a] text-slate-300 border-slate-700 hover:border-slate-500":
                          artSection() !== sec.id,
                      }}
                    >
                      {sec.label}
                    </button>
                  )}
                </For>
              </div>
              <Show when={artSection() === "fighters"}>
                <div class="flex items-center gap-1">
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
              </Show>
            </div>

            <div class="flex-1 min-h-0 overflow-hidden">
              <Switch>
                <Match when={artSection() === "fighters"}>
                  <div class="h-full grid grid-cols-12 gap-2 min-h-0">
                    <div class="col-span-4 sm:col-span-3 subtle-scroll overflow-y-auto space-y-1 pr-1 min-h-0">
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
                              class="w-full flex items-center gap-2 p-1.5 border text-left transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                              classList={{
                                "bg-amber-400/15 border-amber-400 text-amber-200": active(),
                                "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                                  !active(),
                              }}
                            >
                              <div
                                class="w-8 h-8 border border-slate-700 shrink-0 relative overflow-hidden"
                                classList={{ grayscale: locked() }}
                                style={getPortraitBgStyle(item.id)}
                              >
                                <Show when={locked()}>
                                  <div class="absolute inset-0 bg-black/75 flex items-center justify-center text-sm">
                                    🔒
                                  </div>
                                </Show>
                              </div>
                              <div class="min-w-0 flex-1">
                                <div class="font-display text-base font-black uppercase truncate leading-tight">
                                  {locked() ? "???" : item.shortName}
                                </div>
                                <small class="block font-mono text-slate-400 truncate">
                                  {locked() ? "Hardcore" : item.isPlayer ? "Jogável" : "Oponente"}
                                </small>
                              </div>
                            </button>
                          );
                        }}
                      </For>
                    </div>

                    <div class="col-span-8 sm:col-span-5 flex flex-col gap-1.5 min-h-0">
                      <div
                        class="flex-1 min-h-0 bg-[#070a12] border border-slate-700 relative flex items-center justify-center overflow-hidden p-2"
                        style={{
                          "background-image":
                            "repeating-conic-gradient(#121722 0% 25%, #0a0d14 0% 50%)",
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
                          <div class="relative h-full max-h-[210px] aspect-square flex items-center justify-center">
                            <Show when={selectedFighterId() === "pedro_evil"}>
                              <div
                                class="absolute bottom-2 w-[42%] aspect-square pointer-events-none"
                                style={{
                                  left: facingLeft() ? "auto" : "-14%",
                                  right: facingLeft() ? "-14%" : "auto",
                                  "background-image": `url('${GOLDEN_FROG_URL}')`,
                                  "background-size": "200% 200%",
                                  "background-position":
                                    selectedMotionId() === "walk"
                                      ? "100% 0%"
                                      : selectedMotionId() === "taunt" ||
                                          selectedMotionId() === "special" ||
                                          selectedMotionId() === "super"
                                        ? "0% 100%"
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
                            const active = () =>
                              !showFullSheet() && selectedMotionId() === motion.id;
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
                      <small class="font-mono font-black uppercase tracking-wider text-slate-400 shrink-0">
                        MOVIMENTOS EM LOOP
                      </small>
                      <div class="subtle-scroll flex-1 overflow-y-auto grid grid-cols-2 gap-1 pr-0.5 content-start">
                        <For each={FIGHTER_MOTIONS}>
                          {(motion) => {
                            const active = () =>
                              !showFullSheet() && selectedMotionId() === motion.id;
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
                      <small class="italic text-slate-300 bg-[#090b10] border-l-2 border-amber-400 px-2 py-1 line-clamp-2 shrink-0">
                        &ldquo;{selectedFighter()?.quote}&rdquo;
                      </small>
                    </div>
                  </div>
                </Match>

                <Match when={artSection() === "stages"}>
                  <div class="h-full grid grid-cols-12 gap-2 min-h-0">
                    <div class="col-span-4 subtle-scroll overflow-y-auto space-y-1 pr-1 min-h-0">
                      <For each={GALLERY_STAGES_ART}>
                        {(st, idx) => (
                          <button
                            type="button"
                            onClick={() => setSelectedStageIdx(idx())}
                            class="w-full p-1.5 border text-left flex items-center gap-2 cursor-pointer transition-colors"
                            classList={{
                              "bg-amber-400/15 border-amber-400 text-amber-200":
                                selectedStageIdx() === idx(),
                              "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                                selectedStageIdx() !== idx(),
                            }}
                          >
                            <div
                              class="w-12 h-8 bg-cover bg-center border border-slate-700 shrink-0"
                              style={{ "background-image": `url('${st.imageUrl}')` }}
                            />
                            <div class="min-w-0 flex-1">
                              <div class="font-display text-base font-black uppercase truncate">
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

                <Match when={artSection() === "props"}>
                  <div class="h-full grid grid-cols-12 gap-2 min-h-0">
                    <div class="col-span-4 subtle-scroll overflow-y-auto space-y-1 pr-1 min-h-0">
                      <For each={GALLERY_PROPS_ART}>
                        {(art, idx) => {
                          const locked = () => Boolean(art.lockedByEvil && evilLocked());
                          return (
                            <button
                              type="button"
                              disabled={locked()}
                              onClick={() => setSelectedPropIdx(idx())}
                              class="w-full p-2 border text-left cursor-pointer transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
                              classList={{
                                "bg-amber-400/15 border-amber-400 text-amber-200":
                                  selectedPropIdx() === idx(),
                                "bg-[#0b0e16] border-slate-800 text-slate-200 hover:border-slate-500":
                                  selectedPropIdx() !== idx(),
                              }}
                            >
                              <div class="font-display text-base font-black uppercase truncate">
                                {locked() ? "🔒 ARTE SECRETA" : art.title}
                              </div>
                              <small class="block text-slate-400 truncate">
                                {locked() ? "Zere no Hardcore" : art.subtitle}
                              </small>
                            </button>
                          );
                        }}
                      </For>
                    </div>
                    <div class="col-span-8 flex flex-col gap-1.5 min-h-0">
                      <div
                        class="flex-1 min-h-0 bg-[#070a12] border border-slate-700 flex items-center justify-center overflow-hidden p-2"
                        style={{
                          "background-image":
                            "repeating-conic-gradient(#121722 0% 25%, #0a0d14 0% 50%)",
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
          </Match>
        </Switch>
      </div>
    </div>
  );
}
