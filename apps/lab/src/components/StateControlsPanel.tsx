import { For } from "solid-js";
import type { FighterStateName, SheetKey } from "@ateu-informa-fighter/game/game/types";
import { SEQUENCE_PRESETS, STATE_GROUPS, type SequenceStep } from "../presets";
import { CharacterDropdown } from "./CharacterDropdown";

interface StateControlsPanelProps {
  selectedChar: SheetKey;
  onSelectChar: (id: SheetKey) => void;
  activeState: FighterStateName;
  frameForState: (state: FighterStateName) => number;
  onSelectManualState: (state: FighterStateName) => void;
  sequenceEnabled: boolean;
  onToggleSequence: () => void;
  sequenceSteps: readonly SequenceStep[];
  activeStepIndex: number;
  onLoadPreset: (presetId: string) => void;
  onAddCurrentState: () => void;
  onRemoveStep: (index: number) => void;
  onUpdateStepDuration: (index: number, durationTicks: number) => void;
}

export function StateControlsPanel(props: StateControlsPanelProps) {
  return (
    <aside class="lg:col-span-3 bg-[#12151b] border border-white/10 rounded-xl p-3 flex flex-col gap-3">
      <CharacterDropdown
        selectedChar={props.selectedChar}
        onSelectChar={(id) => props.onSelectChar(id)}
      />

      <div class="border-t border-white/10 pt-3 space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-[11px] font-black uppercase tracking-widest text-neutral-400">
            Estados do Lutador
          </h2>
          <span class="text-[10px] font-mono text-neutral-500">17 estados</span>
        </div>

        <For each={STATE_GROUPS}>
          {(group) => (
            <div class="space-y-1">
              <div class="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                {group.title}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <For each={group.states}>
                  {(stateName) => {
                    const isActive = () => props.activeState === stateName;
                    return (
                      <button
                        type="button"
                        onClick={() => props.onSelectManualState(stateName)}
                        class="flex items-center justify-between px-2 py-1.5 rounded-md border text-[11px] font-mono transition cursor-pointer"
                        classList={{
                          "bg-amber-400/15 border-amber-400 text-amber-300 font-bold": isActive(),
                          "bg-black/35 border-white/10 text-neutral-300 hover:border-white/25":
                            !isActive(),
                        }}
                      >
                        <span class="truncate">{stateName}</span>
                        <span class="text-[10px] text-neutral-500 ml-1">
                          #{props.frameForState(stateName)}
                        </span>
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>

      <div class="border-t border-white/10 pt-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[11px] font-black uppercase tracking-widest text-neutral-400">
            Sequenciador de Transições
          </h2>
          <button
            type="button"
            onClick={() => props.onToggleSequence()}
            class="px-2 py-0.5 rounded text-[10px] font-black cursor-pointer"
            classList={{
              "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40":
                props.sequenceEnabled,
              "bg-neutral-800 text-neutral-400 border border-white/10": !props.sequenceEnabled,
            }}
          >
            {props.sequenceEnabled ? "LOOP: ON" : "LOOP: OFF"}
          </button>
        </div>

        <div class="flex flex-wrap gap-1">
          <For each={SEQUENCE_PRESETS}>
            {(preset) => (
              <button
                type="button"
                onClick={() => props.onLoadPreset(preset.id)}
                class="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-[10px] font-bold text-neutral-300 cursor-pointer"
              >
                {preset.label}
              </button>
            )}
          </For>
        </div>

        <div class="space-y-1 max-h-48 overflow-y-auto pr-0.5">
          <For each={props.sequenceSteps}>
            {(step, idx) => {
              const isCurrent = () => props.sequenceEnabled && props.activeStepIndex === idx();
              return (
                <div
                  class="flex items-center justify-between gap-1.5 px-2 py-1 rounded border text-[11px] font-mono"
                  classList={{
                    "bg-sky-500/15 border-sky-400 text-sky-200": isCurrent(),
                    "bg-black/30 border-white/10 text-neutral-300": !isCurrent(),
                  }}
                >
                  <span class="truncate flex-1">
                    {idx() + 1}. {step.state}
                  </span>
                  <input
                    type="number"
                    min={4}
                    max={180}
                    value={step.durationTicks}
                    onInput={(e) =>
                      props.onUpdateStepDuration(
                        idx(),
                        Math.max(4, Number(e.currentTarget.value) || 4),
                      )
                    }
                    class="w-12 bg-black/50 border border-white/15 rounded px-1 py-0.5 text-[10px] text-right text-amber-300"
                  />
                  <span class="text-[9px] text-neutral-500">t</span>
                  <button
                    type="button"
                    onClick={() => props.onRemoveStep(idx())}
                    class="text-neutral-500 hover:text-red-400 px-1 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              );
            }}
          </For>
        </div>

        <button
          type="button"
          onClick={() => props.onAddCurrentState()}
          class="w-full py-1.5 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-dashed border-white/20 text-[11px] font-bold text-neutral-300 cursor-pointer"
        >
          + Adicionar estado atual ({props.activeState})
        </button>
      </div>
    </aside>
  );
}
