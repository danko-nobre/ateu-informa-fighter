import { createMemo, For, Show } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode } from "../../app/store";
import { canAirThrow, isClinchFighter } from "../../game/combat";
import { ARCHETYPE_LABELS, SIZE_CLASS_SPECS } from "../../game/frame-data";
import { canDoubleJump, canRoll } from "../../game/physics";
import { getFighterProfile } from "../../game/roster";
import type { InputDeviceMode } from "../../game/types";
import { getPortraitBgStyle } from "../../platform/assets";
import { getFighterDossier } from "../fighter-dossier-data";
import { Keycap } from "./Keycap";

interface MoveListPanelProps {
  readonly controller: GameController;
  readonly onClose: () => void;
}

interface MoveRow {
  readonly name: string;
  readonly note?: string;
  readonly keys: readonly string[];
  readonly accent?: "cyan" | "amber" | "red";
}

interface InputKeyMap {
  readonly move: string;
  readonly jump: string;
  readonly back: string;
  readonly down: string;
  readonly punch: string;
  readonly kick: string;
  readonly grab: string;
  readonly special: string;
  readonly unique: string;
  readonly ex: readonly string[];
  readonly ult: string;
  readonly taunt: string;
}

function getKeyMap(mode: InputDeviceMode): InputKeyMap {
  if (mode === "gamepad") {
    return {
      move: "D-Pad / Stick",
      jump: "A",
      back: "←",
      down: "↓",
      punch: "X",
      kick: "B",
      grab: "B+Y",
      special: "Y",
      unique: "L1",
      ex: ["R2"],
      ult: "R1",
      taunt: "L2",
    };
  }
  if (mode === "mobile") {
    return {
      move: "Analógico",
      jump: "↑",
      back: "←",
      down: "↓",
      punch: "Verde",
      kick: "Azul",
      grab: "AGR",
      special: "Amarelo",
      unique: "Ciano",
      ex: ["Vermelho 50%"],
      ult: "Vermelho 100%",
      taunt: "Roxo",
    };
  }
  return {
    move: "WASD / Setas",
    jump: "W / ↑",
    back: "←",
    down: "↓",
    punch: "J",
    kick: "K",
    grab: "J+K",
    special: "L",
    unique: "I",
    ex: ["O", "L+I"],
    ult: "Espaço",
    taunt: "T",
  };
}

function MoveSection(props: { readonly title: string; readonly rows: readonly MoveRow[] }) {
  return (
    <div class="space-y-1">
      <div class="px-2 py-0.5 bg-slate-800/90 border-l-2 border-amber-400 font-display text-xs font-black uppercase tracking-widest text-amber-300">
        {props.title}
      </div>
      <div class="divide-y divide-slate-800/70 bg-[#080b12]/90 border border-slate-800/90 px-2">
        <For each={props.rows}>
          {(row) => (
            <div class="py-1.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div
                  class="font-display text-xs sm:text-sm font-black uppercase leading-tight truncate"
                  classList={{
                    "text-cyan-300": row.accent === "cyan",
                    "text-amber-300": row.accent === "amber",
                    "text-red-400": row.accent === "red",
                    "text-slate-100": !row.accent,
                  }}
                >
                  {row.name}
                </div>
                <Show when={row.note}>
                  {(note) => (
                    <small class="block font-mono text-[11px] text-slate-400 leading-tight">
                      {note()}
                    </small>
                  )}
                </Show>
              </div>
              <div class="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                <For each={row.keys}>
                  {(k) => <Keycap label={k} accent={row.accent === "red"} compact />}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export function MoveListPanel(props: MoveListPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const keys = createMemo(() => getKeyMap(effectiveMode()));
  const fighter = createMemo(() => getFighterProfile(ui().selectedFighter));
  const dossier = createMemo(() => getFighterDossier(fighter().id));
  const hasDoubleJump = createMemo(() => canDoubleJump(fighter().id));
  const hasRoll = createMemo(() => canRoll(fighter().id));
  const hasAirThrow = createMemo(() => canAirThrow(fighter().id));
  const hasClinch = createMemo(() => isClinchFighter(fighter().id));

  const backKey = () => (effectiveMode() === "gamepad" ? "B" : "ESC");

  const movementRows = createMemo<readonly MoveRow[]>(() => {
    const k = keys();
    const rows: MoveRow[] = [
      { name: "Mover", keys: [k.move] },
      {
        name: hasRoll() ? "Rolamento Evasivo" : "Dash para Frente",
        note: hasRoll() ? "Atravessa o rival com invulnerabilidade" : "Avanço rápido (+golpe)",
        keys: ["→→"],
        accent: hasRoll() ? "cyan" : undefined,
      },
      { name: "Backdash", note: "Recuo com invulnerabilidade inicial", keys: ["←←"] },
      { name: "Pular", keys: [k.jump] },
    ];
    if (hasDoubleJump()) {
      rows.push({
        name: "Pulo Duplo",
        note: "Exclusivo do arquétipo aéreo",
        keys: [k.jump, "no ar"],
        accent: "cyan",
      });
    }
    return rows;
  });

  const defenseRows = createMemo<readonly MoveRow[]>(() => {
    const k = keys();
    return [
      { name: "Defender Alto / Overhead", keys: [k.back] },
      { name: "Defender Baixo", keys: [k.down, k.back] },
      { name: "Grab Tech", note: "Ao ser agarrado", keys: [k.grab] },
      {
        name: "Combo Breaker (Burst)",
        note: "Apanhando • Gasta 50% de barra",
        keys: k.ex,
        accent: "cyan",
      },
    ];
  });

  const offenseRows = createMemo<readonly MoveRow[]>(() => {
    const k = keys();
    return [
      { name: "Soco Rápido", note: "Curto e veloz", keys: [k.punch] },
      {
        name: "Combo Cabeçada",
        note: "3 hits terminando em overhead",
        keys: [k.punch, k.punch, k.punch],
      },
      {
        name: "Overhead Isolado",
        note: "Armadura contra projéteis",
        keys: [k.back, k.punch],
      },
      { name: "Chute Longo", note: "Maior alcance", keys: [k.kick] },
      { name: "Combo Gancho", note: "Lança para juggle", keys: [k.punch, k.punch, k.kick] },
      { name: "Combo Pesado", note: "Wall bounce no canto", keys: [k.kick, k.kick, k.kick] },
      { name: "Baixo / Rasteira", keys: [`${k.down}+${k.punch}`, `${k.down}+${k.kick}`] },
      {
        name: "Investida de Dash",
        note: "Maior alcance no avanço",
        keys: [`→→+${k.punch}`, `→→+${k.kick}`],
      },
      { name: "Golpes Aéreos", keys: [k.punch, k.kick, "no ar"] },
    ];
  });

  const throwRows = createMemo<readonly MoveRow[]>(() => {
    const k = keys();
    const rows: MoveRow[] = [
      {
        name: hasClinch() ? "Clinch Pesado" : "Agarrão Frontal",
        note: hasClinch()
          ? `${k.punch}: Porradão • ${k.kick}: Launcher • ${k.special}: Slam`
          : "Quebra guarda com arremesso",
        keys: [k.grab],
        accent: hasClinch() ? "amber" : undefined,
      },
      { name: "Back Throw", note: "Joga por cima e troca de lado", keys: [k.back, k.grab] },
    ];
    if (hasAirThrow()) {
      rows.push({
        name: "Air Throw",
        note: "Crava no chão com Ground Bounce",
        keys: [k.grab, "no ar"],
        accent: "cyan",
      });
    }
    return rows;
  });

  return (
    <div
      id="moveListPanel"
      class="menu-screen-enter arcade-panel arcade-panel-accent w-full max-w-5xl flex-1 min-h-0 p-2.5 sm:p-4 short-landscape:p-2 flex flex-col gap-2.5 short-landscape:gap-1.5"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-2 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <div
            class="w-10 h-10 sm:w-11 sm:h-11 border-2 border-cyan-400 shrink-0"
            style={getPortraitBgStyle(fighter().id)}
          />
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <small class="px-1.5 py-0.5 bg-cyan-500/20 border border-cyan-400 font-display font-black uppercase text-cyan-300 text-xs">
                LISTA DE MOVIMENTOS
              </small>
              <small class="font-mono text-slate-300 text-xs">
                {ARCHETYPE_LABELS[fighter().archetype]} •{" "}
                {SIZE_CLASS_SPECS[fighter().sizeClass].label} • {fighter().playableHp} HP
              </small>
            </div>
            <h2 class="font-display text-base sm:text-xl font-black italic uppercase tracking-wide text-white truncate leading-tight">
              {fighter().name}
            </h2>
          </div>
        </div>

        <button
          id="moveListBackBtn"
          type="button"
          onClick={() => props.onClose()}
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

      <div class="flex-1 min-h-0 overflow-y-auto subtle-scroll grid grid-cols-1 md:grid-cols-3 gap-2.5 pr-0.5 content-start">
        <div class="space-y-2.5">
          <MoveSection title="MOVIMENTAÇÃO" rows={movementRows()} />
          <MoveSection title="DEFESA & BURST" rows={defenseRows()} />
          <MoveSection title="AGARRÕES (THROWS)" rows={throwRows()} />
        </div>

        <div class="space-y-2.5">
          <MoveSection title="ATAQUES & COMBOS" rows={offenseRows()} />
        </div>

        <div class="space-y-2">
          <div class="px-2 py-0.5 bg-cyan-950/90 border-l-2 border-cyan-400 font-display text-xs font-black uppercase tracking-widest text-cyan-300">
            ESPECIAIS DE {fighter().shortName}
          </div>

          <Show when={dossier().passive}>
            {(passive) => (
              <div class="p-2 bg-amber-950/35 border border-amber-500/50 space-y-0.5">
                <small class="block font-mono font-black uppercase text-amber-300 text-xs">
                  PASSIVA • {passive().name}
                </small>
                <p class="text-xs text-amber-100/90 leading-snug">{passive().desc}</p>
              </div>
            )}
          </Show>

          <For each={dossier().specials}>
            {(sp, idx) => (
              <div class="p-2 bg-[#080b12]/90 border border-slate-800 space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-display text-xs sm:text-sm font-black uppercase text-cyan-300 truncate">
                    {sp.name}
                  </span>
                  <Keycap
                    label={
                      idx() === 0
                        ? keys().special
                        : idx() === 1
                          ? keys().unique
                          : `${keys().down}+${keys().special}`
                    }
                    compact
                  />
                </div>
                <p class="text-xs text-slate-300 leading-snug">{sp.desc}</p>
              </div>
            )}
          </For>

          <div class="p-2 bg-amber-950/25 border border-amber-500/40 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-display text-xs sm:text-sm font-black uppercase text-amber-300">
                VERSÃO EX (-50% BARRA)
              </span>
              <div class="flex items-center gap-1">
                <For each={keys().ex}>{(k) => <Keycap label={k} compact />}</For>
              </div>
            </div>
            <p class="text-xs text-slate-300 leading-snug">
              Versão amplificada da Ação Única com mais dano, alcance e armadura/invulnerabilidade.
            </p>
          </div>

          <div class="p-2 bg-red-950/40 border border-red-500/60 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-display text-xs sm:text-sm font-black uppercase text-amber-300 truncate">
                ULTIMATE • {dossier().ultimate.name}
              </span>
              <Keycap label={keys().ult} accent compact />
            </div>
            <p class="text-xs text-slate-200 leading-snug">{dossier().ultimate.desc}</p>
          </div>

          <div class="p-2 bg-[#080b12]/90 border border-slate-800 flex items-center justify-between gap-2">
            <div>
              <div class="font-display text-xs sm:text-sm font-black uppercase text-slate-100">
                Provocar (Taunt)
              </div>
              <small class="font-mono text-[11px] text-slate-400">
                Carrega barra se não for interrompido
              </small>
            </div>
            <Keycap label={keys().taunt} compact />
          </div>
        </div>
      </div>
    </div>
  );
}
