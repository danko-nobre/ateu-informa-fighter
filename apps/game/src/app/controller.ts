import { triggerAction } from "../game/actions";
import {
  buildBrawlerCheckpoint,
  chooseBrawlerPerk,
  createBrawlerState,
  drainBrawlerEvents,
  getBrawlerStage,
  launchBrawlerWave,
  restoreBrawlerCheckpoint,
  startBrawlerCampaign,
  triggerBrawlerAction,
  triggerBrawlerJump,
} from "../game/brawler/step";
import { BRAWLER_STAGE_COUNT } from "../game/brawler/stages";
import type { BrawlerPerkId, BrawlerState } from "../game/brawler/types";
import { applyDamage, handleScreenCrackQteInput } from "../game/combat";
import { EX_METER_COST, INITIAL_CAMERA_X, MAX_METER } from "../game/constants";
import { drainEvents } from "../game/events";
import { openTower, resetTrainingPositions, returnToMenu, startMatch } from "../game/match";
import {
  ALL_FIGHTER_IDS,
  ALLY_CHAT_LINES,
  ALLY_CHAT_NICKS,
  OPPONENTS,
  TROLL_CHAT_LINES,
  TROLL_CHAT_NICKS,
} from "../game/roster";
import { createGameState, pickRandom, spawnAfterimage } from "../game/state";
import type {
  ActionType,
  ChatAuthor,
  Difficulty,
  DirectionalInput,
  FighterId,
  GameMode,
  GameState,
  InputDeviceMode,
  PlayerId,
  Rng,
  StageId,
  StagePreference,
  TrainingDummyMode,
  VoiceId,
} from "../game/types";
import { drawStage } from "../render/stage";
import {
  clearArcadeRun,
  loadArcadeSave,
  saveArcadeSave,
  type ArcadeSaveData,
} from "../platform/arcade-save";
import { createAssetStore } from "../platform/assets";
import { createAudioSystem, type AudioSystem } from "../platform/audio/index";
import { musicTrackForOpponent, type MusicTrack } from "../platform/audio/music";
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
import { createPerfProfiler, type PerfProfiler } from "./profiler";
import {
  createUiStore,
  isActiveCombatPhase,
  type ArcadePromptMode,
  type FighterSelectStep,
  type GalleryTab,
  type MenuScreen,
  type SettingsTab,
  type UiStore,
} from "./store";

const SETTINGS_TABS: readonly SettingsTab[] = ["sound", "music", "controls", "other"];
const GALLERY_TABS: readonly GalleryTab[] = ["voices", "music", "fighters", "stages", "props"];
const DIFFICULTIES: readonly Difficulty[] = ["easy", "normal", "hard"];
const TRAINING_DUMMY_MODES: readonly TrainingDummyMode[] = [
  "stand",
  "guard",
  "crouch_guard",
  "jump",
];
const STAGES: readonly StagePreference[] = [
  "auto",
  "olavismo",
  "nile",
  "esquerdismo",
  "covardismo",
  "kremlin",
  "training",
];
const CONTROL_PREFERENCES: readonly ControlPreference[] = ["auto", "desktop", "mobile", "gamepad"];
const VOLUME_STEP = 0.05;

export interface GameController {
  readonly state: GameState;
  readonly brawler: BrawlerState;
  readonly audio: AudioSystem;
  readonly assets: RenderAssets;
  readonly gamepad: GamepadReader;
  readonly profiler: PerfProfiler;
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
  setGalleryTab(tab: GalleryTab): void;
  setArcadePromptMode(mode: ArcadePromptMode): void;
  setArcadePromptFocus(index: number): void;
  setPendingArcadeDifficulty(difficulty: Difficulty): void;
  setQuickDifficulty(difficulty: Difficulty): void;
  triggerArcadeMode(): void;
  startNewArcadeWithDifficulty(difficulty?: Difficulty): void;
  previewVoice(id: VoiceId): void;
  stopVoicePreview(): void;
  previewMusicTrack(track: MusicTrack): void;
  setMenuFocusIndex(index: number): void;
  setPauseFocusIndex(index: number): void;
  setOverlayFocusIndex(index: number): void;
  setMapInspectedIndex(index: number): void;
  isOverlayActive(): boolean;
  isPausable(): boolean;
  togglePause(): void;
  resumeFromPause(): void;
  openPauseSettings(): void;
  openPauseMoveList(): void;
  toggleMoveList(): void;
  closeMoveList(): void;
  restartFromPause(): void;
  navigateActiveOverlay(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void;
  confirmActiveOverlay(): void;
  backActiveOverlay(): void;
  cycleSettingsTab(delta: -1 | 1): void;
  backMenu(): void;
  setFighterSelectStep(step: FighterSelectStep): void;
  selectOpponent(index: number): void;
  setDifficulty(difficulty: Difficulty): void;
  setSelectedPlayer(playerId: PlayerId): boolean;
  setP1Fighter(fighterId: FighterId): boolean;
  setTrainingPlayer(playerId: PlayerId): void;
  setTrainingFighter(fighterId: FighterId): void;
  performGrabAction(): void;
  setTrainingDummyMode(mode: TrainingDummyMode): void;
  cycleTrainingDummyMode(delta: -1 | 1): void;
  resetTraining(): void;
  openTrainingSelect(): void;
  startTrainingMode(oppIdx?: number): void;
  continueArcadeSave(): void;
  resetArcadeSave(): void;
  setStagePreference(stage: StagePreference): void;
  openArcadeTower(stageIdx: number, fromIdx?: number): void;
  openBrawlerMode(): void;
  startNewBrawler(): void;
  continueBrawlerCheckpoint(): void;
  startCurrentBrawlerWave(): void;
  pickBrawlerPerk(perkId: BrawlerPerkId): void;
  retryBrawlerStage(): void;
  triggerBrawlerJumpAction(): void;
  startQuickMatch(oppIdx?: number): void;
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
  closeDebugMenu(): void;
  debugSetEvilPedroUnlocked(unlocked: boolean): void;
  debugFillMeter(): void;
  debugHealPlayer(): void;
  debugInstantKoOpponent(): void;
  debugJumpToArcadeStage(oppIdx: number): void;
  pushSystemChat(text: string, author?: ChatAuthor): void;
  performPlayerAction(action: ActionType): void;
  triggerQteOrAction(action: ActionType): void;
  pushAmbientChat(): void;
  spawnDebugAfterimage(side: "p1" | "p2"): void;
  startDirectFight(oppIdx?: number): void;
  renderStagePreview(
    ctx: CanvasRenderingContext2D,
    stage: StageId,
    tick: number,
    cameraX: number,
    ambientFx?: boolean,
  ): void;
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
  let arcadeSave: ArcadeSaveData = loadArcadeSave();
  state.difficulty = arcadeSave.difficulty;
  state.playerId = arcadeSave.selectedPlayer;
  state.p1FighterId = arcadeSave.selectedPlayer;
  brawler.playerId = arcadeSave.selectedPlayer;
  brawler.player.id = arcadeSave.selectedPlayer;
  const keycastLog = createKeycastLog();

  function persistCurrent(): void {
    savePersistedSettings({
      audio: audio.getSettings(),
      controlPreference: uiStore.ui.controlPreference,
      keycastEnabled: uiStore.ui.keycastEnabled,
    });
  }

  function applyArcadeSave(next: ArcadeSaveData): void {
    arcadeSave = next;
    saveArcadeSave(next);
    uiStore.setUi("evilPedroUnlocked", next.evilPedroUnlocked);
    uiStore.setUi("selectedPlayer", next.selectedPlayer);
    uiStore.setUi("arcadeHasSave", next.hasActiveRun);
    uiStore.setUi("arcadeSavedOppIndex", next.currentOppIndex);
    uiStore.setUi("arcadeSavedDifficulty", next.difficulty);
  }

  function hasActiveArcadeSave(): boolean {
    return uiStore.ui.arcadeHasSave && uiStore.ui.arcadeSavedOppIndex > 0;
  }

  const audio = createAudioSystem(
    persisted.audio,
    () => {
      savePersistedSettings({
        audio: audio.getSettings(),
        controlPreference: uiStore.ui.controlPreference,
        keycastEnabled: uiStore.ui.keycastEnabled,
      });
    },
    () => {
      uiStore.setUi("musicUnlocked", audio.music.unlocked);
    },
  );

  const assets = createAssetStore();
  const gamepad = createGamepadReader();
  const isMobile = detectIsMobileDevice();
  const profiler = createPerfProfiler(isMobile);
  const initialMode: InputDeviceMode = gamepad.hasConnectedPad()
    ? "gamepad"
    : isMobile
      ? "mobile"
      : "desktop";
  const uiStore = createUiStore(
    initialMode,
    audio.getSettings(),
    persisted.controlPreference,
    persisted.keycastEnabled,
    {
      difficulty: arcadeSave.difficulty,
      selectedPlayer: arcadeSave.selectedPlayer,
      evilPedroUnlocked: arcadeSave.evilPedroUnlocked,
      hasActiveRun: arcadeSave.hasActiveRun,
      savedOppIndex: arcadeSave.currentOppIndex,
    },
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

  const recentAmbientLines: string[] = [];

  function pushSystemChat(text: string, author?: ChatAuthor): void {
    const resolved = author ?? pickRandom(ALLY_CHAT_NICKS, rng);
    const delta = Math.floor(rng() * 21) - 4;
    uiStore.pushChat(text, resolved, delta);
  }

  function clearDirectionalInputs(): void {
    keyboardInput.left = false;
    keyboardInput.right = false;
    keyboardInput.up = false;
    keyboardInput.down = false;
    touchInput.left = false;
    touchInput.right = false;
    touchInput.up = false;
    touchInput.down = false;
    gamepadInput.left = false;
    gamepadInput.right = false;
    gamepadInput.up = false;
    gamepadInput.down = false;
  }

  function syncUiFromState(): void {
    const { ui, setUi } = uiStore;
    const prevPhase = ui.phase;
    const prevBrawlerPhase = ui.brawlerPhase;

    if (ui.phase !== state.phase) setUi("phase", state.phase);
    if (ui.gameMode !== state.gameMode) setUi("gameMode", state.gameMode);
    if (ui.currentOppIndex !== state.currentOppIndex) {
      setUi("currentOppIndex", state.currentOppIndex);
    }
    if (ui.selectedOppIndex !== state.selectedOppIndex) {
      setUi("selectedOppIndex", state.selectedOppIndex);
    }
    if (ui.lastResult !== state.lastResult) setUi("lastResult", state.lastResult);

    const ready =
      state.phase === "brawler"
        ? brawler.unlocks >= 2 && brawler.player.energy >= 32 && brawler.player.banCd <= 0
        : state.p1.meter >= MAX_METER;
    if (ui.superReady !== ready) setUi("superReady", ready);

    const exReady =
      state.phase !== "brawler" && state.p1.meter >= EX_METER_COST && state.p1.meter < MAX_METER;
    if (ui.exReady !== exReady) setUi("exReady", exReady);

    if (ui.brawlerPhase !== brawler.phase) setUi("brawlerPhase", brawler.phase);
    if (ui.brawlerStageIndex !== brawler.stageIndex) setUi("brawlerStageIndex", brawler.stageIndex);
    if (ui.brawlerPrevStageIndex !== brawler.previousStageIndex) {
      setUi("brawlerPrevStageIndex", brawler.previousStageIndex);
    }
    if (ui.brawlerUnlocks !== brawler.unlocks) setUi("brawlerUnlocks", brawler.unlocks);
    if (ui.brawlerXp !== brawler.xp) setUi("brawlerXp", brawler.xp);
    if (ui.brawlerKos !== brawler.kos) setUi("brawlerKos", brawler.kos);

    if (prevPhase !== state.phase) {
      setUi("overlayFocusIndex", 0);
      if (state.phase === "tower") {
        setUi("mapInspectedIndex", state.currentOppIndex);
      } else if (state.phase === "brawler") {
        setUi("mapInspectedIndex", brawler.stageIndex);
      }
      if (!isPausable() && ui.paused) {
        setUi("paused", false);
        setUi("pauseScreen", "root");
      }
    }

    if (prevBrawlerPhase !== brawler.phase) {
      setUi("overlayFocusIndex", 0);
      if (brawler.phase === "intro") {
        setUi("mapInspectedIndex", brawler.stageIndex);
      }
    }

    document.body.classList.toggle("in-fight", isActiveCombatPhase(state.phase, brawler.phase));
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
          if (ev.result.playerWon && state.gameMode === "arcade") {
            const newlyUnlocked = Boolean(
              ev.result.unlockedEvilPedro && !arcadeSave.evilPedroUnlocked,
            );
            const nextUnlocked = arcadeSave.evilPedroUnlocked || newlyUnlocked;
            if (ev.result.canAdvanceTower) {
              applyArcadeSave({
                ...arcadeSave,
                currentOppIndex: Math.min(OPPONENTS.length - 1, state.currentOppIndex + 1),
                difficulty: state.difficulty,
                hasActiveRun: true,
                evilPedroUnlocked: nextUnlocked,
              });
            } else {
              applyArcadeSave({
                ...arcadeSave,
                currentOppIndex: 0,
                difficulty: state.difficulty,
                hasActiveRun: false,
                evilPedroUnlocked: nextUnlocked,
              });
            }
            if (newlyUnlocked) {
              pushSystemChat(
                "👑 DESBLOQUEADO: PEDRO EVIL DOURADO!! SELECIONE ELE NO MAPA E MANDE CLAREZA!!",
                { name: "SISTEMA", color: "#facc15" },
              );
            }
          }
          break;
      }
    }
    syncUiFromState();
  }

  function setMenuScreen(screen: MenuScreen): void {
    const prev = uiStore.ui.menuScreen;
    if (prev === "gallery" && screen !== "gallery") {
      audio.stopVoice();
      uiStore.setUi("activeGalleryVoice", null);
      if (uiStore.ui.activeGalleryTrack !== "classic") {
        audio.music.setTrack("classic");
        uiStore.setUi("activeGalleryTrack", "classic");
      }
    }
    uiStore.setUi("arcadePromptMode", "closed");
    uiStore.setUi("arcadePromptFocus", 0);
    if (screen === "quick" || screen === "training") {
      uiStore.setUi("fighterSelectStep", "p1");
    }
    uiStore.setUi("menuScreen", screen);
    uiStore.setUi("menuFocusIndex", 0);
  }

  function setFighterSelectStep(step: FighterSelectStep): void {
    uiStore.setUi("fighterSelectStep", step);
  }

  function setSettingsTab(tab: SettingsTab): void {
    uiStore.setUi("settingsTab", tab);
    uiStore.setUi("menuFocusIndex", 0);
  }

  function setGalleryTab(tab: GalleryTab): void {
    uiStore.setUi("galleryTab", tab);
  }

  function setArcadePromptMode(mode: ArcadePromptMode): void {
    uiStore.setUi("arcadePromptMode", mode);
    uiStore.setUi("arcadePromptFocus", 0);
  }

  function setArcadePromptFocus(index: number): void {
    uiStore.setUi("arcadePromptFocus", Math.max(0, index));
  }

  function setPendingArcadeDifficulty(difficulty: Difficulty): void {
    uiStore.setUi("pendingArcadeDifficulty", difficulty);
  }

  function setQuickDifficulty(difficulty: Difficulty): void {
    uiStore.setUi("quickDifficulty", difficulty);
  }

  function triggerArcadeMode(): void {
    if (hasActiveArcadeSave()) {
      setArcadePromptMode("choose");
      audio.playSfx("towerStep");
      return;
    }
    uiStore.setUi("pendingArcadeDifficulty", uiStore.ui.difficulty);
    setArcadePromptMode("pick_difficulty");
    audio.playSfx("towerStep");
  }

  function startNewArcadeWithDifficulty(difficulty?: Difficulty): void {
    const chosen = difficulty ?? uiStore.ui.pendingArcadeDifficulty;
    state.difficulty = chosen;
    uiStore.setUi("difficulty", chosen);
    const cleared = clearArcadeRun({ ...arcadeSave, difficulty: chosen });
    applyArcadeSave(cleared);
    setArcadePromptMode("closed");
    openArcadeTower(0, 0);
  }

  function previewVoice(id: VoiceId): void {
    uiStore.setUi("activeGalleryVoice", id);
    audio.playVoice(id);
  }

  function stopVoicePreview(): void {
    audio.stopVoice();
    uiStore.setUi("activeGalleryVoice", null);
  }

  function previewMusicTrack(track: MusicTrack): void {
    audio.music.setTrack(track);
    uiStore.setUi("activeGalleryTrack", track);
  }

  function setMenuFocusIndex(index: number): void {
    uiStore.setUi("menuFocusIndex", Math.max(0, index));
  }

  function setPauseFocusIndex(index: number): void {
    uiStore.setUi("pauseFocusIndex", Math.max(0, index));
  }

  function setOverlayFocusIndex(index: number): void {
    uiStore.setUi("overlayFocusIndex", Math.max(0, index));
  }

  function setMapInspectedIndex(index: number): void {
    uiStore.setUi("mapInspectedIndex", Math.max(0, index));
  }

  function isPausable(): boolean {
    return isActiveCombatPhase(state.phase, brawler.phase);
  }

  function isOverlayActive(): boolean {
    if (uiStore.ui.paused || uiStore.ui.moveListOpen) return true;
    if (state.phase === "menu" || state.phase === "tower" || state.phase === "match_end") {
      return true;
    }
    return state.phase === "brawler" && brawler.phase !== "fight" && brawler.phase !== "travel";
  }

  function togglePause(): void {
    if (uiStore.ui.paused) {
      resumeFromPause();
      return;
    }
    if (!isPausable()) return;
    clearDirectionalInputs();
    uiStore.setUi("paused", true);
    uiStore.setUi("pauseScreen", "root");
    uiStore.setUi("pauseFocusIndex", 0);
  }

  function resumeFromPause(): void {
    clearDirectionalInputs();
    uiStore.setUi("paused", false);
    uiStore.setUi("pauseScreen", "root");
  }

  function openPauseSettings(): void {
    uiStore.setUi("pauseScreen", "settings");
    uiStore.setUi("menuFocusIndex", 0);
  }

  function openPauseMoveList(): void {
    uiStore.setUi("pauseScreen", "moves");
  }

  function closeMoveList(): void {
    if (uiStore.ui.paused && uiStore.ui.pauseScreen === "moves") {
      uiStore.setUi("pauseScreen", "root");
      return;
    }
    if (state.phase === "menu" && uiStore.ui.menuScreen === "moves") {
      setMenuScreen("root");
      return;
    }
    uiStore.setUi("moveListOpen", false);
  }

  function toggleMoveList(): void {
    if (uiStore.ui.moveListOpen) {
      uiStore.setUi("moveListOpen", false);
      return;
    }
    if (uiStore.ui.paused && uiStore.ui.pauseScreen === "moves") {
      resumeFromPause();
      return;
    }
    if (state.phase === "menu" && uiStore.ui.menuScreen === "moves") {
      setMenuScreen("root");
      return;
    }
    if (isPausable()) {
      clearDirectionalInputs();
      uiStore.setUi("paused", true);
      uiStore.setUi("pauseScreen", "moves");
      return;
    }
    uiStore.setUi("moveListOpen", true);
  }

  function restartFromPause(): void {
    resumeFromPause();
    if (state.phase === "brawler") {
      retryBrawlerStage();
    } else {
      startMatchMode(state.gameMode, state.currentOppIndex);
    }
  }

  function settingsItemCount(tab: SettingsTab): number {
    if (tab === "sound") return 7;
    if (tab === "music") return 1;
    if (tab === "controls") return 1;
    return 3;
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
    else if (idx === 1) setStagePreference(stepList(STAGES, uiStore.ui.stagePreference, delta));
    else if (idx === 2) toggleFullscreen();
  }

  function navigateMenu(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void {
    const screen = uiStore.ui.menuScreen;

    if (screen === "root") {
      if (dy !== 0) {
        const next = (uiStore.ui.menuFocusIndex + dy + 4) % 4;
        uiStore.setUi("menuFocusIndex", next);
      }
      return;
    }

    if (screen === "play") {
      const prompt = uiStore.ui.arcadePromptMode;
      if (prompt === "choose") {
        const step = dy !== 0 ? dy : dx;
        if (step !== 0) {
          uiStore.setUi("arcadePromptFocus", (uiStore.ui.arcadePromptFocus + step + 3) % 3);
        }
        return;
      }
      if (prompt === "confirm_reset") {
        const step = dx !== 0 ? dx : dy;
        if (step !== 0) {
          uiStore.setUi("arcadePromptFocus", (uiStore.ui.arcadePromptFocus + step + 2) % 2);
        }
        return;
      }
      if (prompt === "pick_difficulty") {
        if (dx !== 0) {
          setPendingArcadeDifficulty(
            stepList(DIFFICULTIES, uiStore.ui.pendingArcadeDifficulty, dx),
          );
        } else if (dy !== 0) {
          uiStore.setUi("arcadePromptFocus", (uiStore.ui.arcadePromptFocus + dy + 2) % 2);
        }
        return;
      }
      const step = dx !== 0 ? dx : dy;
      if (step !== 0) {
        const next = (uiStore.ui.menuFocusIndex + step + 4) % 4;
        uiStore.setUi("menuFocusIndex", next);
      }
      return;
    }

    if (screen === "quick" || screen === "training") {
      const step = uiStore.ui.fighterSelectStep;
      if (step === "options") {
        if (dx !== 0) {
          if (screen === "quick") {
            setQuickDifficulty(stepList(DIFFICULTIES, uiStore.ui.quickDifficulty, dx));
          } else {
            cycleTrainingDummyMode(dx);
          }
        }
        return;
      }

      const total = ALL_FIGHTER_IDS.length;
      const cols = window.matchMedia("(min-width: 640px)").matches ? 6 : 3;
      const stepGrid = (cur: number): number => {
        if (dx !== 0) return (cur + dx + total) % total;
        const col = cur % cols;
        if (dy > 0) {
          const next = cur + cols;
          return next < total ? next : col;
        }
        const prev = cur - cols;
        if (prev >= 0) return prev;
        const lastRowStart = Math.floor((total - 1) / cols) * cols;
        const bottomSameCol = lastRowStart + col;
        return bottomSameCol < total ? bottomSameCol : bottomSameCol - cols;
      };

      if (step === "p1") {
        const curIdx = Math.max(0, ALL_FIGHTER_IDS.indexOf(uiStore.ui.selectedFighter));
        let nextIdx = stepGrid(curIdx);
        if (
          screen === "quick" &&
          !arcadeSave.evilPedroUnlocked &&
          ALL_FIGHTER_IDS[nextIdx] === "pedro_evil"
        ) {
          nextIdx = stepGrid(nextIdx);
        }
        const nextId = ALL_FIGHTER_IDS[nextIdx];
        if (nextId) {
          if (screen === "training") {
            setTrainingFighter(nextId);
          } else {
            setP1Fighter(nextId);
          }
        }
        return;
      }

      const oppCount = OPPONENTS.length;
      if (dx !== 0) {
        selectOpponent((uiStore.ui.selectedOppIndex + dx + oppCount) % oppCount);
      } else if (dy !== 0) {
        const p2Offset = total - oppCount;
        let nextVisual = stepGrid(uiStore.ui.selectedOppIndex + p2Offset);
        if (nextVisual < p2Offset) {
          nextVisual = stepGrid(nextVisual);
        }
        selectOpponent(Math.max(0, Math.min(oppCount - 1, nextVisual - p2Offset)));
      }
      return;
    }

    if (screen === "gallery") {
      if (dx !== 0) {
        setGalleryTab(stepList(GALLERY_TABS, uiStore.ui.galleryTab, dx));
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
    const inSettings =
      (uiStore.ui.paused && uiStore.ui.pauseScreen === "settings") ||
      (state.phase === "menu" && uiStore.ui.menuScreen === "settings");
    if (inSettings) {
      setSettingsTab(stepList(SETTINGS_TABS, uiStore.ui.settingsTab, delta));
      return;
    }
    if (!uiStore.ui.paused && state.phase === "menu" && uiStore.ui.menuScreen === "gallery") {
      setGalleryTab(stepList(GALLERY_TABS, uiStore.ui.galleryTab, delta));
      return;
    }
    if (!uiStore.ui.paused && state.phase === "menu" && uiStore.ui.menuScreen === "quick") {
      setQuickDifficulty(stepList(DIFFICULTIES, uiStore.ui.quickDifficulty, delta));
      return;
    }
    if (!uiStore.ui.paused && state.phase === "menu" && uiStore.ui.menuScreen === "training") {
      cycleTrainingDummyMode(delta);
      return;
    }
    if (
      !uiStore.ui.paused &&
      state.phase === "menu" &&
      uiStore.ui.menuScreen === "play" &&
      uiStore.ui.arcadePromptMode === "pick_difficulty"
    ) {
      setPendingArcadeDifficulty(stepList(DIFFICULTIES, uiStore.ui.pendingArcadeDifficulty, delta));
    }
  }

  function confirmMenu(): void {
    const screen = uiStore.ui.menuScreen;
    const idx = uiStore.ui.menuFocusIndex;

    if (screen === "root") {
      if (idx === 0) setMenuScreen("play");
      else if (idx === 1) setMenuScreen("moves");
      else if (idx === 2) setMenuScreen("gallery");
      else setMenuScreen("settings");
      return;
    }

    if (screen === "play") {
      const prompt = uiStore.ui.arcadePromptMode;
      const pIdx = uiStore.ui.arcadePromptFocus;
      if (prompt === "choose") {
        if (pIdx === 0) {
          setArcadePromptMode("closed");
          continueArcadeSave();
        } else if (pIdx === 1) {
          setArcadePromptMode("confirm_reset");
        } else {
          setArcadePromptMode("closed");
        }
        return;
      }
      if (prompt === "confirm_reset") {
        if (pIdx === 1) {
          uiStore.setUi("pendingArcadeDifficulty", uiStore.ui.difficulty);
          setArcadePromptMode("pick_difficulty");
        } else {
          setArcadePromptMode("choose");
        }
        return;
      }
      if (prompt === "pick_difficulty") {
        if (pIdx === 1) {
          setArcadePromptMode("closed");
        } else {
          startNewArcadeWithDifficulty();
        }
        return;
      }
      if (idx === 0) triggerArcadeMode();
      else if (idx === 1) setMenuScreen("quick");
      else if (idx === 2) openBrawlerMode();
      else setMenuScreen("training");
      return;
    }

    if (screen === "quick" || screen === "training") {
      const step = uiStore.ui.fighterSelectStep;
      if (step === "p1") {
        setFighterSelectStep("p2");
        return;
      }
      if (step === "p2") {
        setFighterSelectStep("options");
        return;
      }
      startMatchMode(screen, uiStore.ui.selectedOppIndex);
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
    if (uiStore.ui.moveListOpen) {
      uiStore.setUi("moveListOpen", false);
      return;
    }
    if (
      uiStore.ui.paused &&
      (uiStore.ui.pauseScreen === "settings" || uiStore.ui.pauseScreen === "moves")
    ) {
      uiStore.setUi("pauseScreen", "root");
      return;
    }
    const screen = uiStore.ui.menuScreen;
    if (screen === "quick" || screen === "training") {
      const step = uiStore.ui.fighterSelectStep;
      if (step === "options") {
        setFighterSelectStep("p2");
        return;
      }
      if (step === "p2") {
        setFighterSelectStep("p1");
        return;
      }
      if (screen === "training" && !arcadeSave.evilPedroUnlocked) {
        if (state.playerId === "pedro_evil") {
          state.playerId = arcadeSave.selectedPlayer;
          uiStore.setUi("selectedPlayer", arcadeSave.selectedPlayer);
        }
        if (state.p1FighterId === "pedro_evil") {
          state.p1FighterId = arcadeSave.selectedPlayer;
          uiStore.setUi("selectedFighter", arcadeSave.selectedPlayer);
        }
      }
      setMenuScreen("play");
      return;
    }
    if (screen === "play") {
      if (uiStore.ui.arcadePromptMode === "confirm_reset") {
        setArcadePromptMode("choose");
        return;
      }
      if (
        uiStore.ui.arcadePromptMode === "choose" ||
        uiStore.ui.arcadePromptMode === "pick_difficulty"
      ) {
        setArcadePromptMode("closed");
        return;
      }
    }
    if (screen === "play" || screen === "moves" || screen === "gallery" || screen === "settings") {
      setMenuScreen("root");
    }
  }

  function navigateActiveOverlay(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void {
    if (uiStore.ui.moveListOpen) return;
    if (uiStore.ui.paused) {
      if (uiStore.ui.pauseScreen === "moves") return;
      if (uiStore.ui.pauseScreen === "settings") {
        const count = settingsItemCount(uiStore.ui.settingsTab);
        if (dy !== 0) {
          uiStore.setUi("menuFocusIndex", (uiStore.ui.menuFocusIndex + dy + count) % count);
        } else if (dx !== 0) {
          adjustSettingsItem(dx);
        }
        return;
      }
      const pauseCount = state.gameMode === "training" ? 7 : 5;
      if (dy !== 0) {
        uiStore.setUi(
          "pauseFocusIndex",
          (uiStore.ui.pauseFocusIndex + dy + pauseCount) % pauseCount,
        );
      } else if (dx !== 0 && state.gameMode === "training" && uiStore.ui.pauseFocusIndex === 2) {
        cycleTrainingDummyMode(dx);
      }
      return;
    }

    if (state.phase === "menu") {
      navigateMenu(dx, dy);
      return;
    }

    if (state.phase === "tower") {
      if (dx !== 0) {
        const next = (uiStore.ui.mapInspectedIndex + dx + OPPONENTS.length) % OPPONENTS.length;
        uiStore.setUi("mapInspectedIndex", next);
      } else if (dy !== 0) {
        uiStore.setUi("overlayFocusIndex", (uiStore.ui.overlayFocusIndex + dy + 2) % 2);
      }
      return;
    }

    if (state.phase === "match_end") {
      const count = state.lastResult?.canAdvanceTower ? 3 : 2;
      const step = dx !== 0 ? dx : dy;
      if (step !== 0) {
        uiStore.setUi("overlayFocusIndex", (uiStore.ui.overlayFocusIndex + step + count) % count);
      }
      return;
    }

    if (state.phase === "brawler") {
      if (brawler.phase === "intro") {
        const actionCount = brawler.stageIndex === 0 && uiStore.ui.brawlerHasCheckpoint ? 3 : 2;
        if (dx !== 0) {
          const next =
            (uiStore.ui.mapInspectedIndex + dx + BRAWLER_STAGE_COUNT) % BRAWLER_STAGE_COUNT;
          uiStore.setUi("mapInspectedIndex", next);
        } else if (dy !== 0) {
          uiStore.setUi(
            "overlayFocusIndex",
            (uiStore.ui.overlayFocusIndex + dy + actionCount) % actionCount,
          );
        }
        return;
      }

      if (brawler.phase === "perk") {
        const step = dx !== 0 ? dx : dy;
        if (step !== 0) {
          uiStore.setUi("overlayFocusIndex", (uiStore.ui.overlayFocusIndex + step + 2) % 2);
        }
        return;
      }

      if (brawler.phase === "lost") {
        const step = dx !== 0 ? dx : dy;
        if (step !== 0) {
          uiStore.setUi("overlayFocusIndex", (uiStore.ui.overlayFocusIndex + step + 3) % 3);
        }
        return;
      }

      if (brawler.phase === "won") {
        const step = dx !== 0 ? dx : dy;
        if (step !== 0) {
          uiStore.setUi("overlayFocusIndex", (uiStore.ui.overlayFocusIndex + step + 2) % 2);
        }
      }
    }
  }

  function confirmActiveOverlay(): void {
    if (uiStore.ui.moveListOpen) return;
    if (uiStore.ui.paused) {
      if (uiStore.ui.pauseScreen === "moves") return;
      if (uiStore.ui.pauseScreen === "settings") {
        const tab = uiStore.ui.settingsTab;
        const idx = uiStore.ui.menuFocusIndex;
        if (
          (tab === "sound" && (idx === 3 || idx === 5)) ||
          tab === "other" ||
          tab === "controls"
        ) {
          adjustSettingsItem(1);
        }
        return;
      }
      const pIdx = uiStore.ui.pauseFocusIndex;
      if (state.gameMode === "training") {
        if (pIdx === 0) resumeFromPause();
        else if (pIdx === 1) openPauseMoveList();
        else if (pIdx === 2) cycleTrainingDummyMode(1);
        else if (pIdx === 3) resetTraining();
        else if (pIdx === 4) openTrainingSelect();
        else if (pIdx === 5) openPauseSettings();
        else goMenu();
        return;
      }
      if (pIdx === 0) resumeFromPause();
      else if (pIdx === 1) openPauseMoveList();
      else if (pIdx === 2) restartFromPause();
      else if (pIdx === 3) openPauseSettings();
      else goMenu();
      return;
    }

    if (state.phase === "menu") {
      confirmMenu();
      return;
    }

    if (state.phase === "tower") {
      if (uiStore.ui.overlayFocusIndex === 0) startMatchMode("arcade", state.currentOppIndex);
      else goMenu();
      return;
    }

    if (state.phase === "match_end") {
      const canAdv = Boolean(state.lastResult?.canAdvanceTower);
      const idx = uiStore.ui.overlayFocusIndex;
      if (canAdv) {
        if (idx === 0) openArcadeTower(state.currentOppIndex + 1, state.currentOppIndex);
        else if (idx === 1) startMatchMode(state.gameMode, state.currentOppIndex);
        else goMenu();
      } else {
        if (idx === 0) startMatchMode(state.gameMode, state.currentOppIndex);
        else goMenu();
      }
      return;
    }

    if (state.phase === "brawler") {
      const idx = uiStore.ui.overlayFocusIndex;
      if (brawler.phase === "intro") {
        const hasCp = brawler.stageIndex === 0 && uiStore.ui.brawlerHasCheckpoint;
        if (idx === 0) startCurrentBrawlerWave();
        else if (hasCp && idx === 1) continueBrawlerCheckpoint();
        else goMenu();
        return;
      }
      if (brawler.phase === "perk") {
        const stage = getBrawlerStage(brawler.stageIndex);
        const perk = stage.perks[idx] ?? stage.perks[0];
        if (perk) pickBrawlerPerk(perk.id);
        return;
      }
      if (brawler.phase === "lost") {
        if (idx === 0) retryBrawlerStage();
        else if (idx === 1) startNewBrawler();
        else goMenu();
        return;
      }
      if (brawler.phase === "won") {
        if (idx === 0) startNewBrawler();
        else goMenu();
      }
    }
  }

  function backActiveOverlay(): void {
    if (uiStore.ui.moveListOpen) {
      uiStore.setUi("moveListOpen", false);
      return;
    }
    if (uiStore.ui.paused) {
      if (uiStore.ui.pauseScreen === "settings" || uiStore.ui.pauseScreen === "moves") {
        uiStore.setUi("pauseScreen", "root");
      } else {
        resumeFromPause();
      }
      return;
    }

    if (state.phase === "menu") {
      backMenu();
      return;
    }

    if (state.phase === "brawler" && brawler.phase === "perk") {
      return;
    }

    goMenu();
  }

  const SELECT_VOICES: Readonly<Record<FighterId, readonly VoiceId[]>> = {
    pedro: ["pedro_calma"],
    pedro_evil: ["pedro_dourado_clareza"],
    velho_fascista: ["select_velho_fascista"],
    nando_duo: ["select_nando"],
    brasao_armas: ["select_brasao"],
    pavanaton: ["select_pavanaton"],
    deputado_reels: ["select_dep_reels"],
    tijolo: ["select_tijolo"],
    chimarrao: ["select_chimarrao"],
    f50: ["select_f50"],
    krupskaia: ["select_krupskaia"],
    stalin_kawaii: ["select_stalin_kawaii"],
    capitao_burnout: ["select_cap_burnout"],
    crepe: ["select_crepe"],
    gaiofato: ["select_pikachu"],
    pescador_mmt: ["select_pescador_mmt"],
    grande_lider: [
      "select_grande_lider",
      "select_grande_lider_2",
      "select_grande_lider_3",
      "select_grande_lider_4",
      "select_grande_lider_5",
      "select_grande_lider_6",
    ],
    stalin_vargas: ["select_stalin_vargas", "select_stalin_vargas_2"],
  };

  function playFighterSelectVoice(fighterId: FighterId): void {
    const pool = SELECT_VOICES[fighterId];
    const voice = pickRandom(pool, rng);
    if (voice) {
      audio.playVoice(voice);
    } else {
      audio.playSfx("towerStep");
    }
  }

  function selectOpponent(index: number): void {
    const wrapped = ((index % OPPONENTS.length) + OPPONENTS.length) % OPPONENTS.length;
    state.selectedOppIndex = wrapped;
    uiStore.setUi("selectedOppIndex", wrapped);
    const opp = OPPONENTS[wrapped];
    if (opp) {
      playFighterSelectVoice(opp.id);
    }
  }

  function setDifficulty(difficulty: Difficulty): void {
    state.difficulty = difficulty;
    uiStore.setUi("difficulty", difficulty);
    applyArcadeSave({ ...arcadeSave, difficulty });
  }

  function setSelectedPlayer(playerId: PlayerId): boolean {
    if (playerId === "pedro_evil" && !arcadeSave.evilPedroUnlocked) {
      audio.playSfx("block");
      return false;
    }
    state.playerId = playerId;
    state.p1FighterId = playerId;
    uiStore.setUi("selectedFighter", playerId);
    brawler.playerId = playerId;
    brawler.player.id = playerId;
    applyArcadeSave({ ...arcadeSave, selectedPlayer: playerId });
    playFighterSelectVoice(playerId);
    return true;
  }

  function setP1Fighter(fighterId: FighterId): boolean {
    if (fighterId === "pedro_evil" && !arcadeSave.evilPedroUnlocked) {
      audio.playSfx("block");
      return false;
    }
    state.p1FighterId = fighterId;
    uiStore.setUi("selectedFighter", fighterId);
    if (fighterId === "pedro" || fighterId === "pedro_evil") {
      state.playerId = fighterId;
      brawler.playerId = fighterId;
      brawler.player.id = fighterId;
      applyArcadeSave({ ...arcadeSave, selectedPlayer: fighterId });
    }
    playFighterSelectVoice(fighterId);
    return true;
  }

  function setTrainingPlayer(playerId: PlayerId): void {
    state.playerId = playerId;
    state.p1FighterId = playerId;
    uiStore.setUi("selectedPlayer", playerId);
    uiStore.setUi("selectedFighter", playerId);
    playFighterSelectVoice(playerId);
  }

  function setTrainingFighter(fighterId: FighterId): void {
    state.p1FighterId = fighterId;
    uiStore.setUi("selectedFighter", fighterId);
    if (fighterId === "pedro" || fighterId === "pedro_evil") {
      state.playerId = fighterId;
      uiStore.setUi("selectedPlayer", fighterId);
    }
    playFighterSelectVoice(fighterId);
  }

  function performGrabAction(): void {
    if (state.phase === "brawler") return;
    const input = getCombinedInput();
    triggerAction(state, state.p1, "punch", input, rng);
    triggerAction(state, state.p1, "kick", input, rng);
    flushEvents();
  }

  function setTrainingDummyMode(mode: TrainingDummyMode): void {
    state.trainingDummyMode = mode;
    uiStore.setUi("trainingDummyMode", mode);
    if (state.gameMode === "training" && state.phase === "fight") {
      if (mode === "crouch_guard" && state.p2.state === "idle") {
        state.p2.state = "crouch";
      } else if (mode !== "crouch_guard" && state.p2.state === "crouch") {
        state.p2.state = "idle";
      }
    }
  }

  function cycleTrainingDummyMode(delta: -1 | 1): void {
    setTrainingDummyMode(stepList(TRAINING_DUMMY_MODES, uiStore.ui.trainingDummyMode, delta));
    audio.playSfx("towerStep");
  }

  function resetTraining(): void {
    resetTrainingPositions(state);
    uiStore.setUi("paused", false);
    uiStore.setUi("pauseScreen", "root");
    clearDirectionalInputs();
    audio.playSfx("roundStart");
    flushEvents();
  }

  function openTrainingSelect(): void {
    audio.music.setTrack("classic");
    uiStore.setUi("paused", false);
    uiStore.setUi("pauseScreen", "root");
    clearDirectionalInputs();
    if (!arcadeSave.evilPedroUnlocked) {
      if (state.playerId === "pedro_evil") {
        state.playerId = arcadeSave.selectedPlayer;
        uiStore.setUi("selectedPlayer", arcadeSave.selectedPlayer);
      }
      if (state.p1FighterId === "pedro_evil") {
        state.p1FighterId = arcadeSave.selectedPlayer;
        uiStore.setUi("selectedFighter", arcadeSave.selectedPlayer);
      }
    }
    returnToMenu(state);
    setMenuScreen("training");
    flushEvents();
  }

  function continueArcadeSave(): void {
    if (!arcadeSave.hasActiveRun || arcadeSave.currentOppIndex <= 0) {
      openArcadeTower(0, 0);
      return;
    }
    state.difficulty = arcadeSave.difficulty;
    uiStore.setUi("difficulty", arcadeSave.difficulty);
    openArcadeTower(arcadeSave.currentOppIndex, arcadeSave.currentOppIndex);
  }

  function resetArcadeSave(): void {
    const cleared = clearArcadeRun(arcadeSave);
    applyArcadeSave(cleared);
    openArcadeTower(0, 0);
  }

  function setStagePreference(stage: StagePreference): void {
    state.stagePreference = stage;
    uiStore.setUi("stagePreference", stage);
  }

  function openArcadeTower(stageIdx: number, fromIdx = stageIdx): void {
    audio.music.setTrack("classic");
    uiStore.setUi("paused", false);
    uiStore.setUi("previousOppIndex", Math.max(0, fromIdx));
    uiStore.setUi("overlayFocusIndex", 0);
    openTower(state, stageIdx);
    uiStore.setUi("mapInspectedIndex", state.currentOppIndex);
    flushEvents();
  }

  function openBrawlerMode(): void {
    state.gameMode = "brawler";
    state.phase = "brawler";
    brawler.phase = "intro";
    brawler.stageIndex = 0;
    brawler.previousStageIndex = 0;
    uiStore.setUi("paused", false);
    uiStore.setUi("overlayFocusIndex", 0);
    uiStore.setUi("mapInspectedIndex", 0);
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

  function triggerBrawlerJumpAction(): void {
    if (state.phase !== "brawler") return;
    triggerBrawlerJump(brawler);
    flushEvents();
  }

  function startMatchMode(mode: GameMode, oppIdx: number): void {
    const opponent = OPPONENTS[oppIdx] ?? OPPONENTS[0];
    audio.music.setTrack(mode === "training" ? "classic" : musicTrackForOpponent(opponent?.id));
    uiStore.setUi("paused", false);
    uiStore.setUi("pauseScreen", "root");
    clearDirectionalInputs();
    if (mode === "arcade") {
      if (state.playerId === "pedro_evil" && !arcadeSave.evilPedroUnlocked) {
        state.playerId = "pedro";
        uiStore.setUi("selectedPlayer", "pedro");
      }
      state.p1FighterId = state.playerId;
      uiStore.setUi("selectedFighter", state.playerId);
    } else if (mode === "quick") {
      if (state.p1FighterId === "pedro_evil" && !arcadeSave.evilPedroUnlocked) {
        state.p1FighterId = "pedro";
        uiStore.setUi("selectedFighter", "pedro");
      }
    }
    if (mode === "training") {
      state.difficulty = "normal";
    } else if (mode === "quick") {
      state.difficulty = uiStore.ui.quickDifficulty;
    } else if (mode === "arcade") {
      state.difficulty = uiStore.ui.difficulty;
      if (oppIdx > 0) {
        applyArcadeSave({
          ...arcadeSave,
          currentOppIndex: oppIdx,
          difficulty: state.difficulty,
          hasActiveRun: true,
        });
      }
    }
    if (opponent) {
      void assets.preloadFightSprites([state.p1FighterId, opponent.id]);
    }
    startMatch(state, mode, oppIdx);
    flushEvents();
  }

  function goMenu(): void {
    audio.music.setTrack("classic");
    uiStore.setUi("activeGalleryTrack", "classic");
    uiStore.setUi("activeGalleryVoice", null);
    uiStore.setUi("arcadePromptMode", "closed");
    uiStore.setUi("paused", false);
    uiStore.setUi("pauseScreen", "root");
    clearDirectionalInputs();
    if (!arcadeSave.evilPedroUnlocked) {
      if (state.playerId === "pedro_evil") {
        state.playerId = arcadeSave.selectedPlayer;
        uiStore.setUi("selectedPlayer", arcadeSave.selectedPlayer);
      }
      if (state.p1FighterId === "pedro_evil") {
        state.p1FighterId = arcadeSave.selectedPlayer;
        uiStore.setUi("selectedFighter", arcadeSave.selectedPlayer);
      }
    }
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
    uiStore.setUi("musicUnlocked", audio.music.unlocked);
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
    if (trimmed.toLowerCase() === "puta") {
      uiStore.setUi("debugMenuOpen", true);
      audio.playVoice("pedro_puta");
      return;
    }
    pushSystemChat(trimmed, { name: "você", color: "#38bdf8" });
  }

  function closeDebugMenu(): void {
    uiStore.setUi("debugMenuOpen", false);
  }

  function debugSetEvilPedroUnlocked(unlocked: boolean): void {
    const nextPlayer: PlayerId = unlocked ? "pedro_evil" : "pedro";
    state.playerId = nextPlayer;
    state.p1FighterId = nextPlayer;
    uiStore.setUi("selectedFighter", nextPlayer);
    brawler.playerId = nextPlayer;
    brawler.player.id = nextPlayer;
    applyArcadeSave({
      ...arcadeSave,
      evilPedroUnlocked: unlocked,
      selectedPlayer: nextPlayer,
    });
    if (unlocked) {
      audio.playVoice("pedro_dourado_clareza");
      pushSystemChat("👑 [DEBUG] PETER EVIL DOURADO LIBERADO E SELECIONADO!", {
        name: "DEBUG",
        color: "#facc15",
      });
    } else {
      audio.playSfx("block");
    }
  }

  function debugFillMeter(): void {
    if (state.phase === "brawler") {
      brawler.unlocks = Math.max(brawler.unlocks, 3);
      brawler.player.energy = 100;
      brawler.player.specialCd = 0;
      brawler.player.banCd = 0;
      brawler.player.ultimateCd = 0;
    } else {
      state.p1.meter = MAX_METER;
      if (state.goldenFrog) {
        state.goldenFrog.meter = MAX_METER;
        state.goldenFrog.notifiedFull = true;
      }
    }
    audio.playSfx("superFlash");
    syncUiFromState();
  }

  function debugHealPlayer(): void {
    if (state.phase === "brawler") {
      brawler.player.hp = brawler.player.maxHp;
    } else {
      state.p1.hp = state.p1.maxHp;
      state.p1.displayHp = state.p1.maxHp;
    }
    audio.playSfx("win");
    syncUiFromState();
  }

  function debugInstantKoOpponent(): void {
    if (state.phase === "brawler") {
      for (const enemy of brawler.enemies) {
        if (enemy.hp > 0) {
          enemy.hp = 0;
          enemy.mode = "dead";
          enemy.anim = "ko";
        }
      }
      audio.playSfx("ko");
      flushEvents();
      return;
    }
    if (state.phase !== "fight") return;
    state.p2.invuln = 0;
    state.p2.hp = 1;
    applyDamage(
      state,
      state.p1,
      state.p2,
      999,
      10,
      -8,
      true,
      false,
      { left: false, right: false, up: false, down: false },
      rng,
      undefined,
      { unblockable: true },
    );
    flushEvents();
  }

  function debugJumpToArcadeStage(oppIdx: number): void {
    const clamped = Math.max(0, Math.min(OPPONENTS.length - 1, oppIdx));
    applyArcadeSave({
      ...arcadeSave,
      currentOppIndex: clamped,
      hasActiveRun: clamped > 0,
    });
    openArcadeTower(clamped, clamped);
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
    if (state.phase !== "fight" && state.phase !== "brawler") return;
    const isTroll = rng() < 0.55;
    const nicks = isTroll ? TROLL_CHAT_NICKS : ALLY_CHAT_NICKS;
    const lines = isTroll ? TROLL_CHAT_LINES : ALLY_CHAT_LINES;
    const available = lines.filter((line) => !recentAmbientLines.includes(line));
    const text = pickRandom(available.length > 0 ? available : lines, rng);
    recentAmbientLines.push(text);
    if (recentAmbientLines.length > 14) recentAmbientLines.shift();
    pushSystemChat(text, pickRandom(nicks, rng));
  }

  function spawnDebugAfterimage(side: "p1" | "p2"): void {
    spawnAfterimage(state, side === "p1" ? state.p1 : state.p2);
  }

  function startDirectFight(oppIdx = 0): void {
    const opponent = OPPONENTS[oppIdx] ?? OPPONENTS[0];
    audio.music.setTrack(musicTrackForOpponent(opponent?.id));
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
    profiler,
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
    setGalleryTab,
    setArcadePromptMode,
    setArcadePromptFocus,
    setPendingArcadeDifficulty,
    setQuickDifficulty,
    triggerArcadeMode,
    startNewArcadeWithDifficulty,
    previewVoice,
    stopVoicePreview,
    previewMusicTrack,
    setMenuFocusIndex,
    setPauseFocusIndex,
    setOverlayFocusIndex,
    setMapInspectedIndex,
    isOverlayActive,
    isPausable,
    togglePause,
    resumeFromPause,
    openPauseSettings,
    openPauseMoveList,
    toggleMoveList,
    closeMoveList,
    restartFromPause,
    navigateActiveOverlay,
    confirmActiveOverlay,
    backActiveOverlay,
    cycleSettingsTab,
    backMenu,
    setFighterSelectStep,
    selectOpponent,
    setDifficulty,
    setSelectedPlayer,
    setP1Fighter,
    setTrainingPlayer,
    setTrainingFighter,
    performGrabAction,
    setTrainingDummyMode,
    cycleTrainingDummyMode,
    resetTraining,
    openTrainingSelect,
    startTrainingMode: (oppIdx?: number) =>
      startMatchMode("training", oppIdx !== undefined ? oppIdx : state.selectedOppIndex),
    continueArcadeSave,
    resetArcadeSave,
    setStagePreference,
    openArcadeTower,
    openBrawlerMode,
    startNewBrawler,
    continueBrawlerCheckpoint,
    startCurrentBrawlerWave,
    pickBrawlerPerk,
    retryBrawlerStage,
    triggerBrawlerJumpAction,
    startQuickMatch: (oppIdx?: number) =>
      startMatchMode("quick", oppIdx !== undefined ? oppIdx : state.selectedOppIndex),
    startCurrentTowerFight: () => startMatchMode("arcade", state.currentOppIndex),
    rematch: () => startMatchMode(state.gameMode, state.currentOppIndex),
    advanceTower: () => openArcadeTower(state.currentOppIndex + 1, state.currentOppIndex),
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
    closeDebugMenu,
    debugSetEvilPedroUnlocked,
    debugFillMeter,
    debugHealPlayer,
    debugInstantKoOpponent,
    debugJumpToArcadeStage,
    pushSystemChat,
    performPlayerAction,
    triggerQteOrAction,
    pushAmbientChat,
    spawnDebugAfterimage,
    startDirectFight,
    renderStagePreview: (ctx, stage, tick, cameraX, ambientFx = true) =>
      drawStage(ctx, stage, tick, assets, ambientFx, INITIAL_CAMERA_X + cameraX * INITIAL_CAMERA_X),
  };
}
