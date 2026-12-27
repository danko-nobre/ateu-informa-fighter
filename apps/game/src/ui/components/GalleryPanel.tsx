import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode, type GalleryTab } from "../../app/store";
import { ARCHETYPE_LABELS } from "../../game/frame-data";
import { OPPONENTS, PLAYER_ROSTER } from "../../game/roster";
import type { SheetKey } from "../../game/types";
import { getPortraitBgStyle, SPRITE_META } from "../../platform/assets";
import {
  GALLERY_PROPS_ART,
  GALLERY_STAGES_ART,
  GALLERY_TRACKS,
  GALLERY_VOICES,
  type VoiceCategory,
} from "../gallery-data";

interface GalleryPanelProps {
  controller: GameController;
}

interface LightboxContent {
  readonly title: string;
  readonly subtitle: string;
  readonly imageUrl: string;
  readonly portraitKey?: SheetKey;
  readonly isSheet?: boolean;
  readonly description?: string;
}

const GALLERY_TABS: readonly { readonly id: GalleryTab; readonly label: string }[] = [
  { id: "voices", label: "Falas" },
  { id: "music", label: "Músicas" },
  { id: "art", label: "Artes & Artbook" },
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

export function GalleryPanel(props: GalleryPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const [voiceFilter, setVoiceFilter] = createSignal<VoiceCategory>("pedro");
  const [artSection, setArtSection] = createSignal<ArtSection>("fighters");
  const [lightbox, setLightbox] = createSignal<LightboxContent | null>(null);

  const prevTabKey = () =>
    effectiveMode() === "gamepad" ? "L1" : effectiveMode() === "mobile" ? "‹" : "Q";
  const nextTabKey = () =>
    effectiveMode() === "gamepad" ? "R1" : effectiveMode() === "mobile" ? "›" : "E";
  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  const filteredVoices = createMemo(() =>
    GALLERY_VOICES.filter((v) => v.category === voiceFilter()),
  );

  const evilLocked = () => !ui().evilPedroUnlocked;

  return (
    <div
      id="galleryPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-4xl p-2.5 sm:p-4 flex flex-col gap-2.5 max-h-[82dvh] sm:max-h-[430px]"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-2 shrink-0 flex-wrap">
        <div class="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            aria-label="Aba anterior"
            onClick={() => props.controller.cycleSettingsTab(-1)}
            class="px-1.5 py-0.5 text-[10px] font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
          >
            {prevTabKey()}
          </button>
          <For each={GALLERY_TABS}>
            {(tab) => (
              <button
                id={`galleryTab_${tab.id}`}
                type="button"
                onClick={() => props.controller.setGalleryTab(tab.id)}
                class="arcade-tab px-3 py-1 text-xs"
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
            class="px-1.5 py-0.5 text-[10px] font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer"
          >
            {nextTabKey()}
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <Show when={ui().galleryTab === "voices" && ui().activeGalleryVoice !== null}>
            <button
              type="button"
              onClick={() => props.controller.stopVoicePreview()}
              class="px-2.5 py-1 bg-red-600/85 hover:bg-red-500 text-white font-display text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            >
              ⏹ PARAR VOZ
            </button>
          </Show>
          <button
            id="galleryBackBtn"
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
                      class="px-2.5 py-1 border text-[11px] font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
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
              <span class="text-[10px] font-mono text-slate-400">
                {filteredVoices().length} áudios • Clique para ouvir
              </span>
            </div>

            <Show
              when={!(voiceFilter() === "pedro_evil" && evilLocked())}
              fallback={
                <div class="flex-1 flex flex-col items-center justify-center text-center p-6 bg-[#090b10] border border-amber-500/30 space-y-2">
                  <div class="text-2xl">🔒</div>
                  <div class="font-display text-sm font-black uppercase text-amber-300">
                    ACERVO SECRETO DO PEDRO EVIL DOURADO
                  </div>
                  <p class="text-xs text-slate-400 max-w-md">
                    Zere o Modo Arcade na dificuldade <strong>Hardcore</strong> para liberar os 24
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
                        class="arcade-row p-2 text-left flex items-start gap-2.5 cursor-pointer"
                        classList={{ "is-focused": playing() }}
                      >
                        <span
                          class="w-7 h-7 shrink-0 inline-flex items-center justify-center border text-xs font-black"
                          classList={{
                            "bg-amber-400 text-black border-amber-200": playing(),
                            "bg-[#121722] text-amber-300 border-slate-700": !playing(),
                          }}
                        >
                          {playing() ? "🔊" : "▶"}
                        </span>
                        <div class="min-w-0 flex-1">
                          <div class="font-display text-[10px] font-black uppercase tracking-wider text-amber-300 truncate">
                            {entry.label}
                          </div>
                          <div class="text-[11px] text-slate-200 leading-snug line-clamp-2 mt-0.5">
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
                      class="relative overflow-hidden border text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors min-h-[76px]"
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
                          fallback={<span class="text-amber-300 text-sm">▶</span>}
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
                          <span class="font-display text-xs sm:text-sm font-black uppercase text-white truncate">
                            {item.title}
                          </span>
                          <Show when={isPlaying()}>
                            <span class="text-[9px] font-mono font-black uppercase text-amber-300 shrink-0">
                              TOCANDO
                            </span>
                          </Show>
                        </div>
                        <div
                          class="text-[10px] font-mono font-bold uppercase truncate"
                          style={{ color: item.accent }}
                        >
                          {item.subtitle}
                        </div>
                        <div class="text-[10.5px] text-slate-300/90 leading-snug mt-0.5 line-clamp-1">
                          {item.where}
                        </div>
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
                      class="px-2.5 py-1 border text-[11px] font-display font-black uppercase tracking-wide cursor-pointer transition-colors"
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
              <span class="text-[10px] font-mono text-slate-400">
                Clique em qualquer arte para ampliar
              </span>
            </div>

            <div class="subtle-scroll flex-1 overflow-y-auto pr-1">
              <Switch>
                <Match when={artSection() === "fighters"}>
                  <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    <For each={PLAYER_ROSTER}>
                      {(player) => {
                        const locked = () => player.id === "pedro_evil" && evilLocked();
                        return (
                          <button
                            type="button"
                            disabled={locked()}
                            onClick={() =>
                              setLightbox({
                                title: player.name,
                                subtitle: `${player.title} • Especial: ${player.specialName} • Ult: ${player.ultimateName}`,
                                imageUrl: SPRITE_META[player.id].url,
                                portraitKey: player.id,
                                isSheet: true,
                              })
                            }
                            class="bg-[#0b0e16] border border-slate-700 hover:border-amber-400 p-1.5 text-left transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <div
                              class="w-full aspect-square border border-slate-700 mb-1.5 relative overflow-hidden"
                              classList={{ grayscale: locked() }}
                              style={getPortraitBgStyle(player.id)}
                            >
                              <Show when={locked()}>
                                <div class="absolute inset-0 bg-black/70 flex items-center justify-center text-xl">
                                  🔒
                                </div>
                              </Show>
                            </div>
                            <div class="font-display text-[10.5px] font-black uppercase text-amber-300 truncate">
                              {locked() ? "???" : player.shortName}
                            </div>
                            <div class="text-[9px] font-mono text-slate-400 truncate">
                              {locked() ? "Hardcore" : "Jogável"}
                            </div>
                          </button>
                        );
                      }}
                    </For>
                    <For each={OPPONENTS}>
                      {(opp) => (
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              title: opp.name,
                              subtitle: `${opp.handle} • ${ARCHETYPE_LABELS[opp.archetype]} • Especial: ${opp.specialName}`,
                              imageUrl: SPRITE_META[opp.id].url,
                              portraitKey: opp.id,
                              isSheet: true,
                              description: opp.winQuote,
                            })
                          }
                          class="bg-[#0b0e16] border border-slate-700 hover:border-amber-400 p-1.5 text-left transition-colors cursor-pointer"
                        >
                          <div
                            class="w-full aspect-square border border-slate-700 mb-1.5"
                            style={getPortraitBgStyle(opp.id)}
                          />
                          <div class="font-display text-[10.5px] font-black uppercase text-white truncate">
                            {opp.shortName}
                          </div>
                          <div class="text-[9px] font-mono text-slate-400 truncate">
                            {ARCHETYPE_LABELS[opp.archetype]}
                          </div>
                        </button>
                      )}
                    </For>
                  </div>
                </Match>

                <Match when={artSection() === "stages"}>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <For each={GALLERY_STAGES_ART}>
                      {(st) => (
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              title: st.title,
                              subtitle: st.subtitle,
                              imageUrl: st.imageUrl,
                            })
                          }
                          class="group relative overflow-hidden border border-slate-700 hover:border-amber-400 bg-[#090b10] text-left cursor-pointer"
                        >
                          <div
                            class="w-full aspect-video bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                            style={{ "background-image": `url('${st.imageUrl}')` }}
                          />
                          <div class="p-2 bg-[#090b10]/95 border-t border-slate-800">
                            <div class="font-display text-xs font-black uppercase text-amber-300">
                              {st.title}
                            </div>
                            <div class="text-[10px] text-slate-400 truncate">{st.subtitle}</div>
                          </div>
                        </button>
                      )}
                    </For>
                  </div>
                </Match>

                <Match when={artSection() === "props"}>
                  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    <For each={GALLERY_PROPS_ART}>
                      {(art) => {
                        const locked = () => Boolean(art.lockedByEvil && evilLocked());
                        return (
                          <button
                            type="button"
                            disabled={locked()}
                            onClick={() =>
                              setLightbox({
                                title: art.title,
                                subtitle: art.subtitle,
                                imageUrl: art.imageUrl,
                                isSheet: true,
                              })
                            }
                            class="bg-[#0b0e16] border border-slate-700 hover:border-amber-400 p-2 text-left transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <div class="w-full aspect-video bg-[#07090f] border border-slate-800 flex items-center justify-center p-2 mb-1.5 relative overflow-hidden">
                              <Show when={!locked()} fallback={<span class="text-2xl">🔒</span>}>
                                <img
                                  src={art.imageUrl}
                                  alt={art.title}
                                  class="max-h-full max-w-full object-contain"
                                />
                              </Show>
                            </div>
                            <div class="font-display text-[11px] font-black uppercase text-white truncate">
                              {locked() ? "ARTE SECRETA (HARDCORE)" : art.title}
                            </div>
                            <div class="text-[9.5px] text-slate-400 truncate">{art.subtitle}</div>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </Match>
              </Switch>
            </div>
          </Match>
        </Switch>
      </div>

      <Show when={lightbox()}>
        {(item) => (
          <div
            class="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-3 sm:p-6"
            onClick={() => setLightbox(null)}
          >
            <div
              class="modal-pop arcade-panel arcade-panel-accent w-full max-w-2xl p-3 sm:p-4 space-y-2.5 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div class="flex items-start justify-between gap-2 border-b border-slate-700/80 pb-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <Show when={item().portraitKey}>
                    {(key) => (
                      <div
                        class="w-11 h-11 border-2 border-amber-400 shrink-0"
                        style={getPortraitBgStyle(key())}
                      />
                    )}
                  </Show>
                  <div class="min-w-0">
                    <div class="font-display text-sm sm:text-base font-black uppercase text-amber-300 truncate">
                      {item().title}
                    </div>
                    <div class="text-[10.5px] font-mono text-slate-300 truncate">
                      {item().subtitle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  class="px-2.5 py-1 bg-[#1b2233] hover:bg-amber-400 hover:text-black border border-slate-600 text-xs font-mono font-black text-white cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              <div
                class="w-full max-h-[56dvh] bg-[#070a12] border border-slate-800 flex items-center justify-center p-2 overflow-hidden"
                style={
                  item().isSheet
                    ? {
                        "background-image":
                          "repeating-conic-gradient(#121722 0% 25%, #0a0d14 0% 50%)",
                        "background-size": "20px 20px",
                      }
                    : undefined
                }
              >
                <img
                  src={item().imageUrl}
                  alt={item().title}
                  class="max-h-[52dvh] max-w-full object-contain"
                />
              </div>

              <Show when={item().description}>
                {(desc) => (
                  <p class="text-xs italic text-slate-200 bg-[#090b10] border-l-2 border-amber-400 px-3 py-1.5">
                    &ldquo;{desc()}&rdquo;
                  </p>
                )}
              </Show>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}
