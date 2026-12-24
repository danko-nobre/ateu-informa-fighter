import { createSignal, For, type JSX, Match, onCleanup, onMount, Show, Switch } from "solid-js";
import { ARCHETYPE_LABELS, SIZE_CLASS_SPECS } from "../../game/frame-data";
import { getChapterForOpponent } from "../../game/roster";
import type { OpponentDefinition } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { FIGHTER_DOSSIERS } from "../fighter-dossier-data";

type DossierTab = "satire" | "powers" | "ultimate";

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
  { id: "satire", label: "Sátira", keyHint: "1" },
  { id: "powers", label: "Poderes", keyHint: "2" },
  { id: "ultimate", label: "Ultimate", keyHint: "3" },
];

export function FighterDossierCard(props: FighterDossierCardProps) {
  const [tab, setTab] = createSignal<DossierTab>("satire");

  const dossier = () => FIGHTER_DOSSIERS[props.opponent.id];
  const chapter = () => getChapterForOpponent(props.opponent.id);

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (props.active === false) return;
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT")) return;
      if (e.key === "1") setTab("satire");
      else if (e.key === "2") setTab("powers");
      else if (e.key === "3") setTab("ultimate");
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  return (
    <div class="arcade-panel arcade-panel-accent h-full flex flex-col p-2.5 sm:p-3 gap-2 min-h-0">
      <div class="flex items-start gap-2.5 border-b border-slate-700/80 pb-2 shrink-0">
        <div
          class="w-12 h-12 sm:w-14 sm:h-14 bg-[#0d111a] border-2 overflow-hidden shrink-0"
          style={{ "border-color": props.opponent.color }}
        >
          <div class="w-full h-full" style={getPortraitBgStyle(props.opponent.id)} />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span
              class="px-1.5 py-0.5 text-[9px] font-mono font-black uppercase text-white"
              style={{ background: chapter().accent }}
            >
              {props.codeLabel ?? `CAP.${chapter().number}`}
            </span>
            <span class="text-[9px] font-mono text-cyan-300 uppercase">
              {SIZE_CLASS_SPECS[props.opponent.sizeClass].label} •{" "}
              {ARCHETYPE_LABELS[props.opponent.archetype]} • {props.opponent.hp} HP
            </span>
          </div>
          <div class="font-display text-sm sm:text-base font-black uppercase text-white leading-tight truncate mt-0.5">
            {props.opponent.name}
          </div>
          <div class="text-[10px] font-mono font-bold text-amber-300/90 truncate">
            {dossier().tagline}
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <For each={DOSSIER_TABS}>
          {(t) => (
            <button
              type="button"
              onClick={() => setTab(t.id)}
              class="arcade-tab flex-1 px-1.5 py-1 text-[10px] inline-flex items-center justify-center gap-1"
              classList={{ "is-active": tab() === t.id }}
            >
              <Show when={props.showKeyHints !== false}>
                <span class="hidden sm:inline-block px-1 text-[8px] font-mono bg-black/40 border border-slate-600/80 text-amber-300">
                  {t.keyHint}
                </span>
              </Show>
              <span>{t.label}</span>
            </button>
          )}
        </For>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto subtle-scroll pr-0.5 space-y-2 text-[11px] leading-snug">
        <Switch>
          <Match when={tab() === "satire"}>
            <p class="text-slate-200">{dossier().satire}</p>
            <div class="bg-[#090b10] border-l-2 border-amber-400 px-2 py-1.5">
              <div class="text-[9px] font-mono uppercase tracking-wider text-slate-400">
                BORDÃO CLÁSSICO
              </div>
              <div class="text-[11px] italic font-bold text-amber-200 mt-0.5">
                "{props.opponent.taunts[0]}"
              </div>
            </div>
            <div class="text-[10px] font-mono text-slate-400">
              @{props.opponent.handle.replace(/^@/, "")}
            </div>
          </Match>

          <Match when={tab() === "powers"}>
            <Show when={dossier().passive}>
              {(passive) => (
                <div class="bg-amber-950/35 border border-amber-500/50 px-2 py-1.5">
                  <div class="text-[9px] font-mono font-black uppercase tracking-wider text-amber-300">
                    PASSIVA • {passive().name}
                  </div>
                  <p class="text-[11px] text-amber-100/90 mt-0.5">{passive().desc}</p>
                </div>
              )}
            </Show>
            <For each={dossier().specials}>
              {(sp) => (
                <div class="bg-[#090b10]/90 border border-slate-700/80 px-2 py-1.5">
                  <div class="text-[10px] font-display font-black uppercase text-cyan-300">
                    {sp.name}
                  </div>
                  <p class="text-[11px] text-slate-300 mt-0.5">{sp.desc}</p>
                </div>
              )}
            </For>
          </Match>

          <Match when={tab() === "ultimate"}>
            <div class="bg-red-950/40 border border-red-500/60 px-2.5 py-2 space-y-1">
              <div class="text-[9px] font-mono font-black uppercase tracking-widest text-red-400">
                ULTIMATE (100% PISTOLA)
              </div>
              <div class="font-display text-xs sm:text-sm font-black uppercase text-amber-300">
                {dossier().ultimate.name}
              </div>
              <p class="text-[11px] text-slate-200">{dossier().ultimate.desc}</p>
            </div>
          </Match>
        </Switch>
      </div>

      <Show when={props.footerSlot}>
        <div class="border-t border-slate-700/80 pt-2 shrink-0">{props.footerSlot}</div>
      </Show>
    </div>
  );
}
