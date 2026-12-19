import { triggerAction } from "../game/actions";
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
import { toggleElementFullscreen } from "../platform/fullscreen";
import { detectIsMobileDevice } from "../platform/input/device";
import { createGamepadReader, type GamepadReader } from "../platform/input/gamepad";
import type { RenderAssets } from "../render/assets-types";
import { createUiStore, isInMatchPhase, isTouchControlsEnabled, type UiStore } from "./store";

export interface GameController {
  readonly state: GameState;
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
  selectOpponent(index: number): void;
  setDifficulty(difficulty: Difficulty): void;
  setStagePreference(stage: StagePreference): void;
  openArcadeTower(stageIdx: number): void;
  startQuickMatch(): void;
  startCurrentTowerFight(): void;
  rematch(): void;
  advanceTower(): void;
  goMenu(): void;
  toggleMute(): void;
  toggleMusic(): void;
  toggleFullscreen(): void;
  setFullscreenTarget(el: HTMLElement | null): void;
  setFullscreenState(active: boolean): void;
  toggleTouchOverride(): void;
  setInputMode(mode: InputDeviceMode): void;
  setShortViewport(short: boolean): void;
  submitChatMessage(text: string): void;
  pushSystemChat(text: string, author?: ChatAuthor): void;
  performPlayerAction(action: ActionType): void;
  triggerQteOrAction(action: ActionType): void;
  pushAmbientChat(): void;
  spawnDebugAfterimage(side: "p1" | "p2"): void;
  startDirectFight(oppIdx?: number): void;
}

export function createGameController(): GameController {
  const rng: Rng = () => Math.random();
  const state = createGameState();
  const audio = createAudioSystem();
  const assets = createAssetStore();
  const gamepad = createGamepadReader();
  const initialMode: InputDeviceMode = gamepad.hasConnectedPad()
    ? "gamepad"
    : detectIsMobileDevice()
      ? "mobile"
      : "desktop";
  const uiStore = createUiStore(initialMode, audio.music.enabled);

  const keyboardInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  const touchInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  const gamepadInput: DirectionalInput = { left: false, right: false, up: false, down: false };
  let fullscreenTarget: HTMLElement | null = null;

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

    const ready = state.p1.meter >= MAX_METER;
    if (ui.superReady !== ready) setUi("superReady", ready);

    document.body.classList.toggle("in-fight", isInMatchPhase(state.phase));
  }

  function flushEvents(): void {
    const events = drainEvents(state);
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
    openTower(state, stageIdx);
    flushEvents();
  }

  function startMatchMode(mode: GameMode, oppIdx: number): void {
    startMatch(state, mode, oppIdx);
    flushEvents();
  }

  function goMenu(): void {
    returnToMenu(state);
    flushEvents();
  }

  function toggleMute(): void {
    const muted = audio.toggleMute();
    uiStore.setUi("muted", muted);
  }

  function toggleMusic(): void {
    const enabled = audio.toggleMusic();
    uiStore.setUi("musicEnabled", enabled);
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

  function toggleTouchOverride(): void {
    uiStore.setUi("manualTouchOverride", !isTouchControlsEnabled(uiStore.ui));
  }

  function setInputMode(mode: InputDeviceMode): void {
    if (uiStore.ui.activeInputMode !== mode) {
      uiStore.setUi("activeInputMode", mode);
    }
  }

  function setShortViewport(short: boolean): void {
    if (uiStore.ui.isShortViewport !== short) {
      uiStore.setUi("isShortViewport", short);
    }
  }

  function submitChatMessage(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) return;
    pushSystemChat(trimmed, { name: "você", color: "#38bdf8" });
  }

  function performPlayerAction(action: ActionType): void {
    triggerAction(state, state.p1, action, getCombinedInput(), rng);
    flushEvents();
  }

  function triggerQteOrAction(action: ActionType): void {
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
    selectOpponent,
    setDifficulty,
    setStagePreference,
    openArcadeTower,
    startQuickMatch: () => startMatchMode("quick", state.selectedOppIndex),
    startCurrentTowerFight: () => startMatchMode("arcade", state.currentOppIndex),
    rematch: () => startMatchMode(state.gameMode, state.currentOppIndex),
    advanceTower: () => openArcadeTower(state.currentOppIndex + 1),
    goMenu,
    toggleMute,
    toggleMusic,
    toggleFullscreen,
    setFullscreenTarget,
    setFullscreenState,
    toggleTouchOverride,
    setInputMode,
    setShortViewport,
    submitChatMessage,
    pushSystemChat,
    performPlayerAction,
    triggerQteOrAction,
    pushAmbientChat,
    spawnDebugAfterimage,
    startDirectFight,
  };
}
