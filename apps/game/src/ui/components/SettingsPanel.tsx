import { For, Match, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode, type SettingsTab } from "../../app/store";
import { DIFFICULTY_OPTIONS } from "../../game/constants";
import type { Difficulty, StagePreference } from "../../game/types";
import type { ControlPreference } from "../../platform/settings";
import { getControlHints } from "../controls-data";
import { ControlHintPill } from "./Keycap";

interface SettingsPanelProps {
  controller: GameController;
}

const TABS: readonly { readonly id: SettingsTab; readonly label: string }[] = [
  { id: "sound", label: "Som" },
  { id: "music", label: "Música" },
  { id: "controls", label: "Controles" },
  { id: "other", label: "Outros" },
];

const CONTROL_PREF_OPTIONS: readonly {
  readonly value: ControlPreference;
  readonly label: string;
}[] = [
  { value: "auto", label: "Automático" },
  { value: "desktop", label: "Teclado PC" },
  { value: "mobile", label: "Celular Touch" },
  { value: "gamepad", label: "Controle" },
];

const STAGE_OPTIONS: readonly { readonly value: StagePreference; readonly label: string }[] = [
  { value: "auto", label: "Padrão" },
  { value: "kremlin", label: "Praça Vermelha" },
  { value: "training", label: "Sala Branca" },
];

interface VolumeRowProps {
  label: string;
  value: number;
  focused: boolean;
  indented?: boolean;
  onFocus: () => void;
  onChange: (value: number) => void;
}

function VolumeRow(props: VolumeRowProps) {
  const pct = () => Math.round(props.value * 100);
  return (
    <div
      onMouseEnter={() => props.onFocus()}
      class="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border transition"
      classList={{
        "bg-amber-400/10 border-amber-400/60": props.focused,
        "bg-black/30 border-white/10": !props.focused,
        "ml-4": Boolean(props.indented),
      }}
    >
      <span class="text-xs font-semibold text-neutral-200 whitespace-nowrap">{props.label}</span>
      <div class="flex items-center gap-2.5">
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct()}
          onInput={(e) => props.onChange(Number(e.currentTarget.value) / 100)}
          class="w-28 sm:w-36 accent-amber-400 cursor-pointer"
        />
        <span class="w-10 text-right font-mono text-[11px] font-bold text-amber-300">
          {pct() === 0 ? "OFF" : `${pct()}%`}
        </span>
      </div>
    </div>
  );
}

interface ToggleRowProps {
  id?: string;
  label: string;
  value: boolean;
  focused: boolean;
  indented?: boolean;
  onFocus: () => void;
  onToggle: () => void;
}

function ToggleRow(props: ToggleRowProps) {
  return (
    <button
      id={props.id}
      type="button"
      onMouseEnter={() => props.onFocus()}
      onClick={() => props.onToggle()}
      class="w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border text-left transition cursor-pointer"
      classList={{
        "bg-amber-400/10 border-amber-400/60": props.focused,
        "bg-black/30 border-white/10 hover:border-white/25": !props.focused,
        "pl-6": Boolean(props.indented),
      }}
    >
      <span class="text-xs font-semibold text-neutral-200">{props.label}</span>
      <span
        class="px-2 py-0.5 rounded font-mono text-[11px] font-black"
        classList={{
          "bg-amber-400 text-neutral-950": props.value,
          "bg-neutral-800 text-neutral-400": !props.value,
        }}
      >
        {props.value ? "ON" : "OFF"}
      </span>
    </button>
  );
}

export function SettingsPanel(props: SettingsPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const hints = () => getControlHints(effectiveMode());

  const detectedLabel = () => {
    const mode = ui().detectedInputMode;
    if (mode === "gamepad") return "Controle";
    if (mode === "mobile") return "Celular Touch";
    return "Teclado PC";
  };

  return (
    <div
      id="settingsPanel"
      class="w-full max-w-xl bg-neutral-950/90 border border-white/15 rounded-xl p-3 sm:p-4 space-y-3"
    >
      <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div class="flex items-center gap-1 flex-wrap">
          <For each={TABS}>
            {(tab) => (
              <button
                id={`settingsTab_${tab.id}`}
                type="button"
                onClick={() => props.controller.setSettingsTab(tab.id)}
                class="px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer"
                classList={{
                  "bg-amber-400 text-neutral-950": ui().settingsTab === tab.id,
                  "bg-neutral-900 text-neutral-300 hover:bg-neutral-800":
                    ui().settingsTab !== tab.id,
                }}
              >
                {tab.label}
              </button>
            )}
          </For>
        </div>
        <button
          id="settingsBackBtn"
          type="button"
          onClick={() => props.controller.backMenu()}
          class="px-2.5 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-white/15 text-[11px] font-bold text-neutral-300 cursor-pointer"
        >
          Voltar
        </button>
      </div>

      <div class="subtle-scroll space-y-1.5 max-h-[260px] overflow-y-auto pr-0.5">
        <Switch>
          <Match when={ui().settingsTab === "sound"}>
            <VolumeRow
              label="Som Geral"
              value={ui().audio.masterVolume}
              focused={ui().menuFocusIndex === 0}
              onFocus={() => props.controller.setMenuFocusIndex(0)}
              onChange={(masterVolume) => props.controller.updateAudioSettings({ masterVolume })}
            />
            <VolumeRow
              label="Narrador"
              value={ui().audio.announcerVolume}
              focused={ui().menuFocusIndex === 1}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(1)}
              onChange={(announcerVolume) =>
                props.controller.updateAudioSettings({ announcerVolume })
              }
            />
            <VolumeRow
              label="Pedro Ivo"
              value={ui().audio.pedroVolume}
              focused={ui().menuFocusIndex === 2}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(2)}
              onChange={(pedroVolume) => props.controller.updateAudioSettings({ pedroVolume })}
            />
            <ToggleRow
              label="Efeitos (eco no Pedro Ivo)"
              value={ui().audio.pedroEffects}
              focused={ui().menuFocusIndex === 3}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(3)}
              onToggle={() =>
                props.controller.updateAudioSettings({ pedroEffects: !ui().audio.pedroEffects })
              }
            />
            <VolumeRow
              label="Inimigos"
              value={ui().audio.enemiesVolume}
              focused={ui().menuFocusIndex === 4}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(4)}
              onChange={(enemiesVolume) => props.controller.updateAudioSettings({ enemiesVolume })}
            />
            <ToggleRow
              label="Efeitos (eco nos Inimigos)"
              value={ui().audio.enemiesEffects}
              focused={ui().menuFocusIndex === 5}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(5)}
              onToggle={() =>
                props.controller.updateAudioSettings({
                  enemiesEffects: !ui().audio.enemiesEffects,
                })
              }
            />
            <VolumeRow
              label="Efeitos Sonoros (SFX)"
              value={ui().audio.sfxVolume}
              focused={ui().menuFocusIndex === 6}
              indented
              onFocus={() => props.controller.setMenuFocusIndex(6)}
              onChange={(sfxVolume) => props.controller.updateAudioSettings({ sfxVolume })}
            />
          </Match>

          <Match when={ui().settingsTab === "music"}>
            <VolumeRow
              label="Volume da Música"
              value={ui().audio.musicVolume}
              focused={ui().menuFocusIndex === 0}
              onFocus={() => props.controller.setMenuFocusIndex(0)}
              onChange={(musicVolume) => props.controller.updateAudioSettings({ musicVolume })}
            />
          </Match>

          <Match when={ui().settingsTab === "controls"}>
            <div
              onMouseEnter={() => props.controller.setMenuFocusIndex(0)}
              class="p-2.5 rounded-lg border space-y-2"
              classList={{
                "bg-amber-400/10 border-amber-400/60": ui().menuFocusIndex === 0,
                "bg-black/30 border-white/10": ui().menuFocusIndex !== 0,
              }}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-neutral-200">Modo de Controle</span>
                <span class="text-[10px] font-mono text-neutral-400">
                  Detectado: {detectedLabel()}
                </span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <For each={CONTROL_PREF_OPTIONS}>
                  {(opt) => (
                    <button
                      type="button"
                      onClick={() => props.controller.setControlPreference(opt.value)}
                      class="px-2 py-1.5 rounded-md border text-[11px] font-bold transition cursor-pointer"
                      classList={{
                        "bg-amber-400 text-neutral-950 border-amber-300":
                          ui().controlPreference === opt.value,
                        "bg-neutral-900 text-neutral-300 border-white/10 hover:border-white/25":
                          ui().controlPreference !== opt.value,
                      }}
                    >
                      {opt.label}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="p-2.5 rounded-lg bg-black/30 border border-white/10 space-y-2">
              <div class="flex items-center gap-3 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-amber-400 w-12">
                  Mover
                </span>
                <For each={hints().move}>{(item) => <ControlHintPill item={item} compact />}</For>
              </div>
              <div class="flex items-center gap-3 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-amber-400 w-12">
                  Golpes
                </span>
                <For each={hints().actions}>
                  {(item) => (
                    <ControlHintPill item={item} highlight={Boolean(item.isSuper)} compact />
                  )}
                </For>
              </div>
            </div>
          </Match>

          <Match when={ui().settingsTab === "other"}>
            <ToggleRow
              id="keycastToggleBtn"
              label="Keycast (mostrar teclas pressionadas na tela)"
              value={ui().keycastEnabled}
              focused={ui().menuFocusIndex === 0}
              onFocus={() => props.controller.setMenuFocusIndex(0)}
              onToggle={() => props.controller.setKeycastEnabled(!ui().keycastEnabled)}
            />

            <div
              onMouseEnter={() => props.controller.setMenuFocusIndex(1)}
              class="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border"
              classList={{
                "bg-amber-400/10 border-amber-400/60": ui().menuFocusIndex === 1,
                "bg-black/30 border-white/10": ui().menuFocusIndex !== 1,
              }}
            >
              <span class="text-xs font-semibold text-neutral-200">Dificuldade</span>
              <select
                id="difficultySelect"
                value={ui().difficulty}
                onChange={(e) =>
                  props.controller.setDifficulty(e.currentTarget.value as Difficulty)
                }
                class="bg-neutral-900 border border-neutral-700 rounded-md px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                <For each={DIFFICULTY_OPTIONS}>
                  {(opt) => (
                    <option value={opt.value}>{opt.label.replace("Dificuldade: ", "")}</option>
                  )}
                </For>
              </select>
            </div>

            <div
              onMouseEnter={() => props.controller.setMenuFocusIndex(2)}
              class="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border"
              classList={{
                "bg-amber-400/10 border-amber-400/60": ui().menuFocusIndex === 2,
                "bg-black/30 border-white/10": ui().menuFocusIndex !== 2,
              }}
            >
              <span class="text-xs font-semibold text-neutral-200">Cenário</span>
              <select
                id="stageSelect"
                value={ui().stagePreference}
                onChange={(e) =>
                  props.controller.setStagePreference(e.currentTarget.value as StagePreference)
                }
                class="bg-neutral-900 border border-neutral-700 rounded-md px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                <For each={STAGE_OPTIONS}>
                  {(opt) => <option value={opt.value}>{opt.label}</option>}
                </For>
              </select>
            </div>

            <ToggleRow
              id="menuFullscreenBtn"
              label="Tela Cheia"
              value={ui().fullscreen}
              focused={ui().menuFocusIndex === 3}
              onFocus={() => props.controller.setMenuFocusIndex(3)}
              onToggle={() => props.controller.toggleFullscreen()}
            />
          </Match>
        </Switch>
      </div>
    </div>
  );
}
