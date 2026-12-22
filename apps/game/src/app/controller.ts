import { triggerAction } from "../game/actions";
import {
  buildBrawlerCheckpoint,
  chooseBrawlerPerk,
  createBrawlerState,
  drainBrawlerEvents,
  launchBrawlerWave,
  restoreBrawlerCheckpoint,
  startBrawlerCampaign,
  triggerBrawlerAction,
} from "../game/brawler/step";
import type { BrawlerPerkId, BrawlerState } from "../game/brawler/types";
import { handleScreenCrackQteInput } from "../game/combat";
import { MAX_METER } from "../game/constants";
import { drainEvents } from "../game/events";
import { openTower, returnToMenu, startMatch } from "../game/match";
import { AMBIENT_CHAT_LINES, CHAT_NICKS, OPPONENTS } from "../game/roster";
import { createGameState, pickRandom, spawnAfterimage } from "../game/state";
import type {
  ActionType,
  ChatAuthor,
  Difficulty,
  DirectionalInput,
  GameMode,
  GameState,
  InputDeviceMode,
  Rng,
  StagePreference,
} from "../game/types";
import { createAssetStore } from "../platform/assets";
import { createAudioSystem, type AudioSystem } from "../platform/audio/index";
import {
  clearBrawlerCheckpoint,
  loadBrawlerCheckpoint,
  saveBrawlerCheckpoint,
} from "../platform/brawler-checkpoint";
import { toggleElementFullscreen } from "../platform/fullscreen";
import { detectIsMobileDevice } from "../platform/input/device";
import { createGamepadReader, type GamepadReader } from "../platform/input/gamepad";
import {
  loadPersistedSettings,
  savePersistedSettings,
  type AudioSettings,
  type ControlPreference,
} from "../platform/settings";
import type { RenderAssets } from "../render/assets-types";
import { createKeycastLog, formatKeyLabel, type KeycastDevice } from "./keycast";
import {
  createUiStore,
  isInMatchPhase,
  type MenuScreen,
  type SettingsTab,
  type UiStore,
} from "./store";

const SETTINGS_TABS: readonly SettingsTab[] = ["sound", "music", "controls", "other"];
const DIFFICULTIES: readonly Difficulty[] = ["easy", "normal", "hard"];
const STAGES: readonly StagePreference[] = ["auto", "kremlin", "training"];
const CONTROL_PREFERENCES: readonly ControlPreference[] = ["auto", "desktop", "mobile", "gamepad"];
const VOLUME_STEP = 0.05;

export interface GameController {
  readonly state: GameState;
  readonly brawler: BrawlerState;
  readonly audio: AudioSystem;
  readonly assets: RenderAssets;
  readonly gamepad: GamepadReader;
  readonly uiStore: UiStore;
  readonly keyboardInput: DirectionalInput;
  readonly touchInput: DirectionalInput;
  readonly gamepadInput: DirectionalInput;
  readonly rng: Rng;
  getCombinedInput(): DirectionalInput;
  flushEvents(): void;
  syncUiFromState(): void;
  setMenuScreen(screen: MenuScreen): void;
  setSettingsTab(tab: SettingsTab): void;
  setMenuFocusIndex(index: number): void;
  navigateMenu(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void;
  cycleSettingsTab(delta: -1 | 1): void;
  confirmMenu(): void;
  backMenu(): void;
  selectOpponent(index: number): void;
  setDifficulty(difficulty: Difficulty): void;
  setStagePreference(stage: StagePreference): void;
  openArcadeTower(stageIdx: number): void;
  openBrawlerMode(): void;
  startNewBrawler(): void;
  continueBrawlerCheckpoint(): void;
  startCurrentBrawlerWave(): void;
  pickBrawlerPerk(perkId: BrawlerPerkId): void;
  retryBrawlerStage(): void;
  confirmBrawlerOverlay(): void;
  startQuickMatch(): void;
  startCurrentTowerFight(): void;
  rematch(): void;
  advanceTower(): void;
  goMenu(): void;
  toggleMute(): void;
  toggleMusic(): void;
  updateAudioSettings(patch: Partial<AudioSettings>): void;
  setControlPreference(pref: ControlPreference): void;
  setKeycastEnabled(enabled: boolean): void;
  toggleFullscreen(): void;
  setFullscreenTarget(el: HTMLElement | null): void;
  setFullscreenState(active: boolean): void;
  setDetectedInputMode(mode: InputDeviceMode): void;
  setShortViewport(short: boolean): void;
  recordKeycastPress(device: KeycastDevice, id: string, label: string): void;
  recordKeycastRelease(device: KeycastDevice, id: string): void;
  clearKeycast(): void;
  syncKeycast(): void;
  submitChatMessage(text: string): void;
  pushSystemChat(text: string, author?: ChatAuthor): void;
  performPlayerAction(action: ActionType): void;
  triggerQteOrAction(action: ActionType): void;
  pushAmbientChat(): void;
  spawnDebugAfterimage(side: "p1" | "p2"): void;
  startDirectFight(oppIdx?: number): void;
}

function stepList<T>(list: readonly T[], current: T, delta: -1 | 1): T {
  const idx = Math.max(0, list.indexOf(current));
  const nextIdx = (idx + delta + list.length) % list.length;
  return list[nextIdx] ?? current;
}

function clampVolume(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 100) / 100;
}

export function createGameController(): GameController {
  const rng: Rng = () => Math.random();
  const state = createGameState();
  const brawler = createBrawlerState();
  const persisted = loadPersistedSettings();
  const keycastLog = createKeycastLog();

  function persistCurrent(): void {
    savePersistedSettings({
      audio: audio.getSettings(),
      controlPreference: uiStore.ui.controlPreference,
      keycastEnabled: uiStore.ui.keycastEnabled,
    });
  }

  const audio = createAudioSystem(persisted.audio, () => {
    savePersistedSettings({
      audio: audio.getSettings(),
      controlPreference: uiStore.ui.controlPreference,
      keycastEnabled: uiStore.ui.keycastEnabled,
    });
  });

  const assets = createAssetStore();
  const gamepad = createGamepadReader();
  const initialMode: InputDeviceMode = gamepad.hasConnectedPad()
    ? "gamepad"
    : detectIsMobileDevice()
      ? "mobile"
      : "desktop";
  const uiStore = createUiStore(
    initialMode,
    audio.getSettings(),
    persisted.controlPreference,
    persisted.keycastEnabled,
  );

  const keyboardInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  const touchInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  const gamepadInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  let fullscreenTarget: HTMLElement | null = null;

  function nowSec(): number {
    return performance.now() / 1000;
  }

  function getCombinedInput(): DirectionalInput {
    return {
      left: keyboardInput.left || touchInput.left || gamepadInput.left,
      right: keyboardInput.right || touchInput.right || gamepadInput.right,
      up: keyboardInput.up || touchInput.up || gamepadInput.up,
      down: keyboardInput.down || touchInput.down || gamepadInput.down,
    };
  }

  function pushSystemChat(text: string, author?: ChatAuthor): void {
    const resolved = author ?? pickRandom(CHAT_NICKS, rng);
    const delta = Math.floor(rng() * 21) - 4;
    uiStore.pushChat(text, resolved, delta);
  }

  function syncUiFromState(): void {
    const { ui, setUi } = uiStore;
    if (ui.phase !== state.phase) setUi("phase", state.phase);
    if (ui.gameMode !== state.gameMode) setUi("gameMode", state.gameMode);
    if (ui.currentOppIndex !== state.currentOppIndex)
      setUi("currentOppIndex", state.currentOppIndex);
    if (ui.selectedOppIndex !== state.selectedOppIndex) {
      setUi("selectedOppIndex", state.selectedOppIndex);
    }
    if (ui.lastResult !== state.lastResult) setUi("lastResult", state.lastResult);

    const ready =
      state.phase === "brawler"
        ? brawler.unlocks >= 2 && brawler.player.energy >= 32 && brawler.player.banCd <= 0
        : state.p1.meter >= MAX_METER;
    if (ui.superReady !== ready) setUi("superReady", ready);

    if (ui.brawlerPhase !== brawler.phase) setUi("brawlerPhase", brawler.phase);
    if (ui.brawlerStageIndex !== brawler.stageIndex) setUi("brawlerStageIndex", brawler.stageIndex);
    if (ui.brawlerUnlocks !== brawler.unlocks) setUi("brawlerUnlocks", brawler.unlocks);
    if (ui.brawlerXp !== brawler.xp) setUi("brawlerXp", brawler.xp);
    if (ui.brawlerKos !== brawler.kos) setUi("brawlerKos", brawler.kos);

    document.body.classList.toggle("in-fight", isInMatchPhase(state.phase));
  }

  function flushEvents(): void {
    const events = [...drainEvents(state), ...drainBrawlerEvents(brawler)];
    for (const ev of events) {
      switch (ev.type) {
        case "sfx":
          audio.playSfx(ev.id);
          break;
        case "voice":
          audio.playVoice(ev.id);
          break;
        case "voice_stop":
          audio.stopVoice();
          break;
        case "chat":
          pushSystemChat(ev.text, ev.author);
          break;
        case "match_result":
          uiStore.setUi("lastResult", ev.result);
          break;
      }
    }
    syncUiFromState();
  }

  function setMenuScreen(screen: MenuScreen): void {
    uiStore.setUi("menuScreen", screen);
    uiStore.setUi("menuFocusIndex", 0);
  }

  function setSettingsTab(tab: SettingsTab): void {
    uiStore.setUi("settingsTab", tab);
    uiStore.setUi("menuFocusIndex", 0);
  }

  function setMenuFocusIndex(index: number): void {
    uiStore.setUi("menuFocusIndex", Math.max(0, index));
  }

  function settingsItemCount(tab: SettingsTab): number {
    if (tab === "sound") return 7;
    if (tab === "music") return 1;
    if (tab === "controls") return 1;
    return 4;
  }

  function adjustSettingsItem(delta: -1 | 1): void {
    const tab = uiStore.ui.settingsTab;
    const idx = uiStore.ui.menuFocusIndex;
    const a = uiStore.ui.audio;

    if (tab === "sound") {
      if (idx === 0)
        updateAudioSettings({ masterVolume: clampVolume(a.masterVolume + delta * VOLUME_STEP) });
      else if (idx === 1)
        updateAudioSettings({
          announcerVolume: clampVolume(a.announcerVolume + delta * VOLUME_STEP),
        });
      else if (idx === 2)
        updateAudioSettings({ pedroVolume: clampVolume(a.pedroVolume + delta * VOLUME_STEP) });
      else if (idx === 3) updateAudioSettings({ pedroEffects: !a.pedroEffects });
      else if (idx === 4)
        updateAudioSettings({ enemiesVolume: clampVolume(a.enemiesVolume + delta * VOLUME_STEP) });
      else if (idx === 5) updateAudioSettings({ enemiesEffects: !a.enemiesEffects });
      else if (idx === 6)
        updateAudioSettings({ sfxVolume: clampVolume(a.sfxVolume + delta * VOLUME_STEP) });
      return;
    }

    if (tab === "music") {
      updateAudioSettings({ musicVolume: clampVolume(a.musicVolume + delta * VOLUME_STEP) });
      return;
    }

    if (tab === "controls") {
      setControlPreference(stepList(CONTROL_PREFERENCES, uiStore.ui.controlPreference, delta));
      return;
    }

    if (idx === 0) setKeycastEnabled(!uiStore.ui.keycastEnabled);
    else if (idx === 1) setDifficulty(stepList(DIFFICULTIES, uiStore.ui.difficulty, delta));
    else if (idx === 2) setStagePreference(stepList(STAGES, uiStore.ui.stagePreference, delta));
    else if (idx === 3) toggleFullscreen();
  }

  function navigateMenu(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void {
    const screen = uiStore.ui.menuScreen;

    if (screen === "root") {
      if (dy !== 0) {
        const next = (uiStore.ui.menuFocusIndex + dy + 2) % 2;
        uiStore.setUi("menuFocusIndex", next);
      }
      return;
    }

    if (screen === "play") {
      if (dy !== 0) {
        const next = (uiStore.ui.menuFocusIndex + dy + 4) % 4;
        uiStore.setUi("menuFocusIndex", next);
      }
      return;
    }

    if (screen === "quick_select") {
      if (dx !== 0) {
        selectOpponent(state.selectedOppIndex + dx);
      }
      return;
    }

    if (screen === "settings") {
      const count = settingsItemCount(uiStore.ui.settingsTab);
      if (dy !== 0) {
        const next = (uiStore.ui.menuFocusIndex + dy + count) % count;
        uiStore.setUi("menuFocusIndex", next);
      } else if (dx !== 0) {
        adjustSettingsItem(dx);
      }
    }
  }

  function cycleSettingsTab(delta: -1 | 1): void {
    if (uiStore.ui.menuScreen !== "settings") return;
    setSettingsTab(stepList(SETTINGS_TABS, uiStore.ui.settingsTab, delta));
  }

  function confirmMenu(): void {
    const screen = uiStore.ui.menuScreen;
    const idx = uiStore.ui.menuFocusIndex;

    if (screen === "root") {
      if (idx === 0) setMenuScreen("play");
      else setMenuScreen("settings");
      return;
    }

    if (screen === "play") {
      if (idx === 0) openArcadeTower(0);
      else if (idx === 1) openBrawlerMode();
      else if (idx === 2) setMenuScreen("quick_select");
      else setMenuScreen("root");
      return;
    }

    if (screen === "quick_select") {
      startMatchMode("quick", state.selectedOppIndex);
      return;
    }

    if (screen === "settings") {
      const tab = uiStore.ui.settingsTab;
      if (tab === "sound" && (idx === 3 || idx === 5)) adjustSettingsItem(1);
      else if (tab === "other") adjustSettingsItem(1);
      else if (tab === "controls") adjustSettingsItem(1);
    }
  }

  function backMenu(): void {
    const screen = uiStore.ui.menuScreen;
    if (screen === "quick_select") setMenuScreen("play");
    else if (screen === "play" || screen === "settings") setMenuScreen("root");
  }

  function selectOpponent(index: number): void {
    const wrapped = ((index % OPPONENTS.length) + OPPONENTS.length) % OPPONENTS.length;
    state.selectedOppIndex = wrapped;
    uiStore.setUi("selectedOppIndex", wrapped);
  }

  function setDifficulty(difficulty: Difficulty): void {
    state.difficulty = difficulty;
    uiStore.setUi("difficulty", difficulty);
  }

  function setStagePreference(stage: StagePreference): void {
    state.stagePreference = stage;
    uiStore.setUi("stagePreference", stage);
  }

  function openArcadeTower(stageIdx: number): void {
    audio.music.setTrack("classic");
    openTower(state, stageIdx);
    flushEvents();
  }

  function openBrawlerMode(): void {
    state.gameMode = "brawler";
    state.phase = "brawler";
    brawler.phase = "intro";
    brawler.stageIndex = 0;
    uiStore.setUi("brawlerHasCheckpoint", Boolean(loadBrawlerCheckpoint()));
    audio.music.setTrack("nile");
    flushEvents();
  }

  function startNewBrawler(): void {
    clearBrawlerCheckpoint();
    uiStore.setUi("brawlerHasCheckpoint", false);
    startBrawlerCampaign(brawler, rng);
    flushEvents();
  }

  function continueBrawlerCheckpoint(): void {
    const cp = loadBrawlerCheckpoint();
    if (!cp) {
      startNewBrawler();
      return;
    }
    restoreBrawlerCheckpoint(brawler, cp);
    flushEvents();
  }

  function startCurrentBrawlerWave(): void {
    if (brawler.stageIndex === 0 && brawler.enemies.length === 0) {
      startNewBrawler();
      return;
    }
    launchBrawlerWave(brawler, brawler.stageIndex, false, rng);
    flushEvents();
  }

  function pickBrawlerPerk(perkId: BrawlerPerkId): void {
    chooseBrawlerPerk(brawler, perkId);
    saveBrawlerCheckpoint(buildBrawlerCheckpoint(brawler));
    uiStore.setUi("brawlerHasCheckpoint", true);
    flushEvents();
  }

  function retryBrawlerStage(): void {
    if (brawler.stageIndex === 0) {
      startNewBrawler();
      return;
    }
    const cp = loadBrawlerCheckpoint();
    if (cp) {
      restoreBrawlerCheckpoint(brawler, cp);
    }
    launchBrawlerWave(brawler, brawler.stageIndex, true, rng);
    flushEvents();
  }

  function confirmBrawlerOverlay(): void {
    if (state.phase !== "brawler") return;
    if (brawler.phase === "intro") startCurrentBrawlerWave();
    else if (brawler.phase === "lost") retryBrawlerStage();
    else if (brawler.phase === "won") startNewBrawler();
  }

  function startMatchMode(mode: GameMode, oppIdx: number): void {
    audio.music.setTrack("classic");
    startMatch(state, mode, oppIdx);
    flushEvents();
  }

  function goMenu(): void {
    audio.music.setTrack("classic");
    returnToMenu(state);
    uiStore.setUi("menuScreen", "root");
    uiStore.setUi("menuFocusIndex", 0);
    flushEvents();
  }

  function toggleMute(): void {
    const muted = audio.toggleMute();
    uiStore.setUi("muted", muted);
  }

  function toggleMusic(): void {
    audio.toggleMusic();
    uiStore.setUi("audio", audio.getSettings());
  }

  function updateAudioSettings(patch: Partial<AudioSettings>): void {
    const next = audio.updateSettings(patch);
    uiStore.setUi("audio", next);
  }

  function setControlPreference(pref: ControlPreference): void {
    uiStore.setUi("controlPreference", pref);
    persistCurrent();
  }

  function setKeycastEnabled(enabled: boolean): void {
    uiStore.setUi("keycastEnabled", enabled);
    if (!enabled) {
      keycastLog.releaseAll(nowSec());
      uiStore.setUi("keycastChips", []);
    }
    persistCurrent();
  }

  function setFullscreenTarget(el: HTMLElement | null): void {
    fullscreenTarget = el;
  }

  function setFullscreenState(active: boolean): void {
    if (uiStore.ui.fullscreen !== active) {
      uiStore.setUi("fullscreen", active);
    }
  }

  function toggleFullscreen(): void {
    if (!fullscreenTarget) return;
    void toggleElementFullscreen(fullscreenTarget).then((active) => {
      setFullscreenState(active);
    });
  }

  function setDetectedInputMode(mode: InputDeviceMode): void {
    if (uiStore.ui.detectedInputMode !== mode) {
      uiStore.setUi("detectedInputMode", mode);
    }
  }

  function setShortViewport(short: boolean): void {
    if (uiStore.ui.isShortViewport !== short) {
      uiStore.setUi("isShortViewport", short);
    }
  }

  function recordKeycastPress(device: KeycastDevice, id: string, label: string): void {
    if (!uiStore.ui.keycastEnabled) return;
    const formatted = device === "key" ? formatKeyLabel(label) : label;
    keycastLog.press(device, id, formatted, nowSec());
  }

  function recordKeycastRelease(device: KeycastDevice, id: string): void {
    if (!uiStore.ui.keycastEnabled) return;
    keycastLog.release(device, id, nowSec());
  }

  function clearKeycast(): void {
    keycastLog.releaseAll(nowSec());
  }

  function syncKeycast(): void {
    if (!uiStore.ui.keycastEnabled) return;
    const next = keycastLog.snapshot(nowSec());
    if (next.length > 0 || uiStore.ui.keycastChips.length > 0) {
      uiStore.setUi("keycastChips", next);
    }
  }

  function submitChatMessage(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) return;
    pushSystemChat(trimmed, { name: "você", color: "#38bdf8" });
  }

  function performPlayerAction(action: ActionType): void {
    if (state.phase === "brawler") {
      triggerBrawlerAction(brawler, action, rng);
      flushEvents();
      return;
    }
    triggerAction(state, state.p1, action, getCombinedInput(), rng);
    flushEvents();
  }

  function triggerQteOrAction(action: ActionType): void {
    if (state.phase === "brawler") {
      performPlayerAction(action);
      return;
    }
    if (
      (action === "punch" || action === "super") &&
      handleScreenCrackQteInput(state, getCombinedInput(), rng)
    ) {
      flushEvents();
      return;
    }
    performPlayerAction(action);
  }

  function pushAmbientChat(): void {
    if (state.phase !== "fight") return;
    pushSystemChat(pickRandom(AMBIENT_CHAT_LINES, rng));
  }

  function spawnDebugAfterimage(side: "p1" | "p2"): void {
    spawnAfterimage(state, side === "p1" ? state.p1 : state.p2);
  }

  function startDirectFight(oppIdx = 0): void {
    startMatch(state, "quick", oppIdx);
    state.phase = "fight";
    state.p1.state = "idle";
    state.p2.state = "idle";
    flushEvents();
  }

  pushSystemChat(
    "Live iniciada! Segure PRA TRÁS para defender, ABAIXE + J/K para golpe baixo/rasteira!",
    { name: "mod_do_canal", color: "#facc15" },
  );
  syncUiFromState();

  return {
    state,
    brawler,
    audio,
    assets,
    gamepad,
    uiStore,
    keyboardInput,
    touchInput,
    gamepadInput,
    rng,
    getCombinedInput,
    flushEvents,
    syncUiFromState,
    setMenuScreen,
    setSettingsTab,
    setMenuFocusIndex,
    navigateMenu,
    cycleSettingsTab,
    confirmMenu,
    backMenu,
    selectOpponent,
    setDifficulty,
    setStagePreference,
    openArcadeTower,
    openBrawlerMode,
    startNewBrawler,
    continueBrawlerCheckpoint,
    startCurrentBrawlerWave,
    pickBrawlerPerk,
    retryBrawlerStage,
    confirmBrawlerOverlay,
    startQuickMatch: () => startMatchMode("quick", state.selectedOppIndex),
    startCurrentTowerFight: () => startMatchMode("arcade", state.currentOppIndex),
    rematch: () => startMatchMode(state.gameMode, state.currentOppIndex),
    advanceTower: () => openArcadeTower(state.currentOppIndex + 1),
    goMenu,
    toggleMute,
    toggleMusic,
    updateAudioSettings,
    setControlPreference,
    setKeycastEnabled,
    toggleFullscreen,
    setFullscreenTarget,
    setFullscreenState,
    setDetectedInputMode,
    setShortViewport,
    recordKeycastPress,
    recordKeycastRelease,
    clearKeycast,
    syncKeycast,
    submitChatMessage,
    pushSystemChat,
    performPlayerAction,
    triggerQteOrAction,
    pushAmbientChat,
    spawnDebugAfterimage,
    startDirectFight,
  };
}
