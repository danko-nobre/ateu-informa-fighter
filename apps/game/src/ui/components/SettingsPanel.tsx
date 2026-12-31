import { For, Match, Show, Switch } from "solid-js";
import type { GameController } from "../../app/controller";
import { getEffectiveInputMode, type SettingsTab } from "../../app/store";
import type { StagePreference } from "../../game/types";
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
  { value: "desktop", label: "Teclado" },
  { value: "mobile", label: "Touch" },
  { value: "gamepad", label: "Controle" },
];

const STAGE_OPTIONS: readonly { readonly value: StagePreference; readonly label: string }[] = [
  { value: "auto", label: "Padrão" },
  { value: "olavismo", label: "Porão Olavista" },
  { value: "nile", label: "Vale do Nilo" },
  { value: "esquerdismo", label: "Pátio do DCE" },
  { value: "covardismo", label: "Estúdio 4h AM" },
  { value: "kremlin", label: "Praça Vermelha" },
  { value: "training", label: "Sala Branca" },
];

function cycleValue<T>(list: readonly T[], current: T, delta: -1 | 1): T {
  const idx = Math.max(0, list.indexOf(current));
  return list[(idx + delta + list.length) % list.length] ?? current;
}

interface VolumeRowProps {
  id?: string;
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
      class="arcade-row flex items-center justify-between gap-2 sm:gap-3 px-2 sm:px-2.5 py-1.5"
      classList={{
        "is-focused": props.focused,
        "ml-2 sm:ml-3": Boolean(props.indented),
      }}
    >
      <span class="text-sm sm:text-base font-bold text-slate-100 min-w-0 truncate">
        {props.label}
      </span>
      <div class="flex items-center gap-2 shrink-0">
        <input
          id={props.id}
          type="range"
          min={0}
          max={100}
          step={5}
          value={pct()}
          onInput={(e) => props.onChange(Number(e.currentTarget.value) / 100)}
          style={{
            background: `linear-gradient(90deg, #facc15 0%, #facc15 ${pct()}%, #0b0e16 ${pct()}%, #0b0e16 100%)`,
          }}
          class="arcade-range w-20 sm:w-36"
        />
        <small class="w-10 sm:w-12 text-right font-mono font-bold text-amber-300 text-xs sm:text-sm">
          {pct() === 0 ? "OFF" : `${pct()}%`}
        </small>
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
      class="arcade-row w-full flex items-center justify-between gap-3 px-2.5 py-1.5 text-left cursor-pointer"
      classList={{
        "is-focused": props.focused,
        "pl-5": Boolean(props.indented),
      }}
    >
      <span class="text-base font-bold text-slate-100">{props.label}</span>
      <span class="inline-flex items-center gap-2">
        <small
          class="font-mono font-bold uppercase"
          classList={{
            "text-cyan-300": props.value,
            "text-slate-500": !props.value,
          }}
        >
          {props.value ? "ON" : "OFF"}
        </small>
        <span class="arcade-switch" classList={{ "is-on": props.value }} aria-hidden="true">
          <span class="arcade-switch-thumb" />
        </span>
      </span>
    </button>
  );
}

interface StepperRowProps {
  label: string;
  displayValue: string;
  focused: boolean;
  onFocus: () => void;
  onStep: (delta: -1 | 1) => void;
}

function StepperRow(props: StepperRowProps) {
  return (
    <div
      onMouseEnter={() => props.onFocus()}
      class="arcade-row flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 px-2 sm:px-2.5 py-1.5"
      classList={{ "is-focused": props.focused }}
    >
      <span class="text-sm sm:text-base font-bold text-slate-100">{props.label}</span>
      <div class="flex items-center justify-between sm:justify-end gap-1.5">
        <button
          type="button"
          aria-label={`Anterior ${props.label}`}
          onClick={() => props.onStep(-1)}
          class="w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-slate-200 cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 10 10" class="w-3 h-3 fill-current" aria-hidden="true">
            <polygon points="8,1 2,5 8,9" />
          </svg>
        </button>
        <span class="flex-1 sm:flex-none sm:min-w-36 text-center font-display text-sm sm:text-base font-extrabold uppercase tracking-wide text-amber-300 truncate">
          {props.displayValue}
        </span>
        <button
          type="button"
          aria-label={`Próximo ${props.label}`}
          onClick={() => props.onStep(1)}
          class="w-9 h-9 sm:w-7 sm:h-7 inline-flex items-center justify-center bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-slate-200 cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 10 10" class="w-3 h-3 fill-current" aria-hidden="true">
            <polygon points="2,1 8,5 2,9" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function SettingsPanel(props: SettingsPanelProps) {
  const ui = () => props.controller.uiStore.ui;
  const effectiveMode = () => getEffectiveInputMode(ui());
  const hints = () => getControlHints(effectiveMode());

  const detectedLabel = () => {
    const mode = ui().detectedInputMode;
    if (mode === "gamepad") return "Controle";
    if (mode === "mobile") return "Touch";
    return "Teclado";
  };

  const stageLabel = () =>
    STAGE_OPTIONS.find((o) => o.value === ui().stagePreference)?.label ?? ui().stagePreference;

  const prevTabKey = () => (effectiveMode() === "gamepad" ? "L1" : "Q");
  const nextTabKey = () => (effectiveMode() === "gamepad" ? "R1" : "E");

  return (
    <div
      id="settingsPanel"
      class="arcade-panel arcade-panel-accent w-full max-w-2xl max-h-full flex flex-col p-2.5 sm:p-4 short-landscape:p-2 gap-2 short-landscape:gap-1.5 min-h-0"
    >
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 sm:pb-2 short-landscape:pb-1 shrink-0">
        <div class="flex items-center gap-1 overflow-x-auto subtle-scroll min-w-0">
          <Show when={effectiveMode() !== "mobile" && !ui().isShortViewport}>
            <button
              type="button"
              aria-label="Aba anterior"
              onClick={() => props.controller.cycleSettingsTab(-1)}
              class="px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
            >
              {prevTabKey()}
            </button>
          </Show>
          <For each={TABS}>
            {(tab) => (
              <button
                id={`settingsTab_${tab.id}`}
                type="button"
                onClick={() => props.controller.setSettingsTab(tab.id)}
                class="arcade-tab px-2.5 sm:px-3 py-1 text-xs sm:text-base whitespace-nowrap shrink-0"
                classList={{ "is-active": ui().settingsTab === tab.id }}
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
              class="px-2 py-0.5 text-sm font-mono font-black uppercase bg-[#171d2b] hover:bg-amber-400 hover:text-black border border-slate-600 text-amber-300 cursor-pointer shrink-0"
            >
              {nextTabKey()}
            </button>
          </Show>
        </div>
        <button
          id="settingsBackBtn"
          type="button"
          onClick={() => props.controller.backMenu()}
          class="arcade-btn-frame px-2.5 sm:px-3 py-1 text-xs sm:text-base shrink-0 whitespace-nowrap"
        >
          VOLTAR
        </button>
      </div>

      <div class="subtle-scroll space-y-1.5 flex-1 min-h-0 lg:flex-none lg:h-[290px] overflow-y-auto pr-0.5">
        <Switch>
          <Match when={ui().settingsTab === "sound"}>
            <VolumeRow
              id="settingsMasterVolume"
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
              label="Eco no Pedro Ivo"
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
              label="Eco nos Inimigos"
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
              id="settingsMusicVolume"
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
              class="arcade-row p-2.5 space-y-2"
              classList={{ "is-focused": ui().menuFocusIndex === 0 }}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-base font-bold text-slate-100">Modo de Controle</span>
                <small class="font-mono text-cyan-300 uppercase">
                  Detectado: {detectedLabel()}
                </small>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <For each={CONTROL_PREF_OPTIONS}>
                  {(opt) => (
                    <button
                      type="button"
                      onClick={() => props.controller.setControlPreference(opt.value)}
                      class="font-display px-2 py-1.5 border text-base font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                      classList={{
                        "bg-amber-400 text-black border-amber-200":
                          ui().controlPreference === opt.value,
                        "bg-[#0d111a] text-slate-300 border-slate-700 hover:border-slate-400":
                          ui().controlPreference !== opt.value,
                      }}
                    >
                      {opt.label}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="p-2.5 bg-[#090b10] border border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1.5">
                <small class="block font-display font-extrabold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1">
                  MOVIMENTAÇÃO
                </small>
                <ul class="space-y-1">
                  <For each={hints().move}>
                    {(item) => (
                      <li class="flex items-center justify-between gap-2 text-xs sm:text-sm py-0.5 border-b border-slate-800/50 last:border-b-0">
                        <span class="text-slate-300 font-semibold">{item.label}</span>
                        <ControlHintPill item={{ keys: item.keys, label: "" }} compact />
                      </li>
                    )}
                  </For>
                </ul>
              </div>
              <div class="space-y-1.5">
                <small class="block font-display font-extrabold uppercase tracking-wider text-amber-400 border-b border-slate-800 pb-1">
                  GOLPES &amp; COMBOS
                </small>
                <ul class="space-y-1">
                  <For each={hints().actions}>
                    {(item) => (
                      <li class="flex items-center justify-between gap-2 text-xs sm:text-sm py-0.5 border-b border-slate-800/50 last:border-b-0">
                        <span class="text-slate-300 font-semibold">{item.label}</span>
                        <ControlHintPill
                          item={{ keys: item.keys, label: "" }}
                          highlight={Boolean(item.isSuper)}
                          compact
                        />
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </div>
          </Match>

          <Match when={ui().settingsTab === "other"}>
            <ToggleRow
              id="keycastToggleBtn"
              label="Keycast (exibir teclas pressionadas)"
              value={ui().keycastEnabled}
              focused={ui().menuFocusIndex === 0}
              onFocus={() => props.controller.setMenuFocusIndex(0)}
              onToggle={() => props.controller.setKeycastEnabled(!ui().keycastEnabled)}
            />

            <StepperRow
              label="Cenário Padrão (1v1)"
              displayValue={stageLabel()}
              focused={ui().menuFocusIndex === 1}
              onFocus={() => props.controller.setMenuFocusIndex(1)}
              onStep={(delta) => {
                const values: readonly StagePreference[] = STAGE_OPTIONS.map((o) => o.value);
                props.controller.setStagePreference(
                  cycleValue(values, ui().stagePreference, delta),
                );
              }}
            />

            <ToggleRow
              id="settingsFullscreenBtn"
              label="Tela Cheia"
              value={ui().fullscreen}
              focused={ui().menuFocusIndex === 2}
              onFocus={() => props.controller.setMenuFocusIndex(2)}
              onToggle={() => props.controller.toggleFullscreen()}
            />
          </Match>
        </Switch>
      </div>
    </div>
  );
}
