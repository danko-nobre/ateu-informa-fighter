import { createSignal, For, type JSX, Match, onCleanup, onMount, Show, Switch } from "solid-js";
import { ARCHETYPE_LABELS, SIZE_CLASS_SPECS } from "../../game/frame-data";
import { getChapterForOpponent, getFighterProfile, OPPONENTS } from "../../game/roster";
import type { FighterId, OpponentDefinition } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { FIGHTER_DOSSIERS, getFighterDossier } from "../fighter-dossier-data";

type DossierTab = "about" | "attacks";

export interface FighterDossierTabsProps {
  readonly fighterId: FighterId;
  readonly active?: boolean;
  readonly showKeyHints?: boolean;
  readonly compact?: boolean;
}

interface FighterDossierCardProps {
  opponent: OpponentDefinition;
  codeLabel?: string;
  active?: boolean;
  showKeyHints?: boolean;
  footerSlot?: JSX.Element;
}

const DOSSIER_TABS: readonly {
  readonly id: DossierTab;
  readonly label: string;
  readonly keyHint: string;
}[] = [
  { id: "about", label: "Sobre", keyHint: "1" },
  { id: "attacks", label: "Ataques", keyHint: "2" },
];

const PLAYER_QUOTES: Readonly<Record<"pedro" | "pedro_evil", { quote: string; handle: string }>> = {
  pedro: {
    quote: "Ninguém vai pautar esse canal! Beijo no coração de todos!",
    handle: "@ateu_informa",
  },
  pedro_evil: {
    quote: "TEM QUE TER CLAREZA!! O Magnânimo Sapo Dourado não perdoa!",
    handle: "@profeta_da_clareza",
  },
};

export function FighterDossierTabs(props: FighterDossierTabsProps) {
  const [tab, setTab] = createSignal<DossierTab>("about");

  const dossier = () => getFighterDossier(props.fighterId);
  const profile = () => getFighterProfile(props.fighterId);
  const quoteInfo = () => {
    const opp = OPPONENTS.find((o) => o.id === props.fighterId);
    if (opp) {
      return { quote: opp.taunts[0] ?? "", handle: `@${opp.handle.replace(/^@/, "")}` };
    }
    return PLAYER_QUOTES[props.fighterId === "pedro_evil" ? "pedro_evil" : "pedro"];
  };

  onMount(() => {
    if (!props.showKeyHints) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (props.active === false) return;
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT")) return;
      if (e.key === "1") setTab("about");
      else if (e.key === "2") setTab("attacks");
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  const compact = () => Boolean(props.compact);

  return (
    <div
      class="flex-1 min-h-0 flex flex-col gap-1.5"
      onClick={(e) => {
        if (compact()) e.stopPropagation();
      }}
    >
      <div class="flex items-center gap-1 shrink-0">
        <For each={DOSSIER_TABS}>
          {(t) => (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTab(t.id);
              }}
              class="arcade-tab flex-1 inline-flex items-center justify-center gap-1.5"
              classList={{
                "is-active": tab() === t.id,
                "px-1.5 py-0.5 text-xs": compact(),
                "px-2 py-1.5 sm:py-0.5 short-landscape:py-0.5 text-sm sm:text-base short-landscape:text-xs":
                  !compact(),
              }}
            >
              <Show when={Boolean(props.showKeyHints)}>
                <small class="hidden sm:inline-block short-landscape:hidden px-1.5 font-mono bg-black/40 border border-slate-600/80 text-amber-300 leading-tight">
                  {t.keyHint}
                </small>
              </Show>
              <span>{t.label}</span>
            </button>
          )}
        </For>
      </div>

      <div
        class="flex-1 min-h-0 overflow-y-auto subtle-scroll pr-0.5 leading-snug"
        classList={{
          "space-y-1.5 text-xs": compact(),
          "space-y-2 short-landscape:space-y-1.5 text-sm sm:text-base short-landscape:text-xs":
            !compact(),
        }}
      >
        <Switch>
          <Match when={tab() === "about"}>
            <p class="text-slate-200">{dossier().satire}</p>
            <div
              class="bg-[#090b10] border-l-2 border-amber-400"
              classList={{
                "px-2 py-1.5": compact(),
                "px-2.5 py-2 short-landscape:px-2 short-landscape:py-1": !compact(),
              }}
            >
              <small class="block font-mono uppercase tracking-wider text-slate-400 text-[10px] sm:text-xs">
                BORDÃO CLÁSSICO
              </small>
              <div
                class="italic font-bold text-amber-200 mt-0.5"
                classList={{
                  "text-xs": compact(),
                  "text-sm sm:text-base short-landscape:text-xs": !compact(),
                }}
              >
                "{quoteInfo().quote}"
              </div>
            </div>
            <small
              class="block font-mono text-slate-400"
              classList={{
                "text-[11px]": compact(),
                "text-xs sm:text-sm short-landscape:text-[11px]": !compact(),
              }}
            >
              {SIZE_CLASS_SPECS[profile().sizeClass].label} • {quoteInfo().handle}
            </small>
          </Match>

          <Match when={tab() === "attacks"}>
            <Show when={dossier().passive}>
              {(passive) => (
                <div
                  class="bg-amber-950/35 border border-amber-500/50"
                  classList={{
                    "px-2 py-1.5": compact(),
                    "px-2.5 py-2 short-landscape:px-2 short-landscape:py-1": !compact(),
                  }}
                >
                  <small class="block font-mono font-black uppercase tracking-wider text-amber-300 text-[11px]">
                    PASSIVA • {passive().name}
                  </small>
                  <p class="text-amber-100/90 mt-0.5">{passive().desc}</p>
                </div>
              )}
            </Show>

            <For each={dossier().specials}>
              {(sp) => (
                <div
                  class="bg-[#090b10]/90 border border-slate-700/80"
                  classList={{
                    "px-2 py-1.5": compact(),
                    "px-2.5 py-2 short-landscape:px-2 short-landscape:py-1": !compact(),
                  }}
                >
                  <div class="font-display font-black uppercase text-cyan-300">{sp.name}</div>
                  <p class="text-slate-300 mt-0.5">{sp.desc}</p>
                </div>
              )}
            </For>

            <div
              class="bg-red-950/40 border border-red-500/60 space-y-0.5"
              classList={{
                "px-2 py-1.5": compact(),
                "px-2.5 py-2 short-landscape:px-2 short-landscape:py-1": !compact(),
              }}
            >
              <small class="block font-mono font-black uppercase tracking-widest text-red-400 text-[10px]">
                ULTIMATE (100% PISTOLA)
              </small>
              <div class="font-display font-black uppercase text-amber-300">
                {dossier().ultimate.name}
              </div>
              <p class="text-slate-200">{dossier().ultimate.desc}</p>
            </div>
          </Match>
        </Switch>
      </div>
    </div>
  );
}

export function FighterDossierCard(props: FighterDossierCardProps) {
  const dossier = () => FIGHTER_DOSSIERS[props.opponent.id];
  const chapter = () => getChapterForOpponent(props.opponent.id);

  return (
    <div class="arcade-panel arcade-panel-accent h-full flex flex-col p-2 short-landscape:p-1.5 gap-1.5 short-landscape:gap-1 min-h-0">
      <div class="flex items-start gap-2 border-b border-slate-700/80 pb-1.5 short-landscape:pb-1 shrink-0">
        <div
          class="w-11 h-11 sm:w-12 sm:h-12 short-landscape:w-9 short-landscape:h-9 bg-[#0d111a] border-2 overflow-hidden shrink-0"
          style={{ "border-color": props.opponent.color }}
        >
          <div class="w-full h-full" style={getPortraitBgStyle(props.opponent.id)} />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            <small
              class="px-1.5 py-0.5 font-mono font-black uppercase text-white leading-none text-xs sm:text-sm short-landscape:text-[11px]"
              style={{ background: chapter().accent }}
            >
              {props.codeLabel ?? `CAP.${chapter().number}`}
            </small>
            <small class="font-mono text-cyan-300 uppercase leading-none text-xs sm:text-sm short-landscape:text-[11px]">
              {ARCHETYPE_LABELS[props.opponent.archetype]} • {props.opponent.hp} HP
            </small>
          </div>
          <div class="font-display text-base short-landscape:text-sm font-black uppercase text-white leading-tight truncate mt-0.5">
            {props.opponent.name}
          </div>
          <small class="block font-mono font-bold text-amber-300/90 truncate leading-tight text-xs sm:text-sm short-landscape:text-[11px]">
            {dossier().tagline}
          </small>
        </div>
      </div>

      <FighterDossierTabs
        fighterId={props.opponent.id}
        active={props.active}
        showKeyHints={props.showKeyHints}
      />

      <Show when={props.footerSlot}>
        <div class="border-t border-slate-700/80 pt-2 short-landscape:pt-1 shrink-0">
          {props.footerSlot}
        </div>
      </Show>
    </div>
  );
}
