import { createStore } from "solid-js/store";
import type { BrawlerPhase } from "../game/brawler/types";
import type {
  ChatAuthor,
  ChatMessage,
  Difficulty,
  FighterId,
  GameMode,
  GamePhase,
  InputDeviceMode,
  MatchResultSummary,
  PlayerId,
  StagePreference,
  TrainingDummyMode,
  VoiceId,
} from "../game/types";
import type { MusicTrack } from "../platform/audio/music";
import type { AudioSettings, ControlPreference } from "../platform/settings";
import type { KeycastChip } from "./keycast";

export type MenuScreen = "root" | "play" | "quick" | "training" | "moves" | "gallery" | "settings";
type PauseScreen = "root" | "settings" | "moves";
export type SettingsTab = "sound" | "music" | "controls" | "other";
export type GalleryTab = "voices" | "music" | "fighters" | "stages" | "props";
export type ArcadePromptMode = "closed" | "choose" | "confirm_reset" | "pick_difficulty";
export type FighterSelectStep = "p1" | "p2" | "options";

export interface UiStoreState {
  phase: GamePhase;
  gameMode: GameMode;
  trainingDummyMode: TrainingDummyMode;
  paused: boolean;
  pauseScreen: PauseScreen;
  pauseFocusIndex: number;
  moveListOpen: boolean;
  menuScreen: MenuScreen;
  settingsTab: SettingsTab;
  galleryTab: GalleryTab;
  activeGalleryTrack: MusicTrack;
  activeGalleryVoice: VoiceId | null;
  arcadePromptMode: ArcadePromptMode;
  arcadePromptFocus: number;
  fighterSelectStep: FighterSelectStep;
  pendingArcadeDifficulty: Difficulty;
  quickDifficulty: Difficulty;
  menuFocusIndex: number;
  overlayFocusIndex: number;
  mapInspectedIndex: number;
  selectedOppIndex: number;
  currentOppIndex: number;
  previousOppIndex: number;
  selectedPlayer: PlayerId;
  selectedFighter: FighterId;
  evilPedroUnlocked: boolean;
  arcadeHasSave: boolean;
  arcadeSavedOppIndex: number;
  arcadeSavedDifficulty: Difficulty;
  difficulty: Difficulty;
  stagePreference: StagePreference;
  muted: boolean;
  musicUnlocked: boolean;
  audio: AudioSettings;
  controlPreference: ControlPreference;
  detectedInputMode: InputDeviceMode;
  fullscreen: boolean;
  keycastEnabled: boolean;
  keycastChips: readonly KeycastChip[];
  isShortViewport: boolean;
  superReady: boolean;
  exReady: boolean;
  lastResult: MatchResultSummary | null;
  brawlerPhase: BrawlerPhase;
  brawlerStageIndex: number;
  brawlerPrevStageIndex: number;
  brawlerUnlocks: number;
  brawlerXp: number;
  brawlerKos: number;
  brawlerHasCheckpoint: boolean;
  debugMenuOpen: boolean;
  chatMessages: ChatMessage[];
  viewerCount: number;
}

const MAX_CHAT_MESSAGES = 50;
const MIN_VIEWER_COUNT = 1200;

function isInMatchPhase(phase: GamePhase): boolean {
  return (
    phase === "fight" ||
    phase === "intro" ||
    phase === "round_end" ||
    phase === "wo_cutscene" ||
    phase === "brawler"
  );
}

export function isActiveCombatPhase(phase: GamePhase, brawlerPhase: BrawlerPhase): boolean {
  if (phase === "brawler") {
    return brawlerPhase === "fight" || brawlerPhase === "travel";
  }
  return isInMatchPhase(phase);
}

export function getEffectiveInputMode(ui: Readonly<UiStoreState>): InputDeviceMode {
  return ui.controlPreference === "auto" ? ui.detectedInputMode : ui.controlPreference;
}

export function isTouchControlsEnabled(ui: Readonly<UiStoreState>): boolean {
  return getEffectiveInputMode(ui) === "mobile";
}

export function createUiStore(
  initialDetectedMode: InputDeviceMode,
  initialAudio: Readonly<AudioSettings>,
  initialControlPreference: ControlPreference,
  initialKeycastEnabled: boolean,
  initialArcade: {
    readonly difficulty: Difficulty;
    readonly selectedPlayer: PlayerId;
    readonly evilPedroUnlocked: boolean;
    readonly hasActiveRun: boolean;
    readonly savedOppIndex: number;
  },
) {
  let nextMessageId = 1;

  const [ui, setUi] = createStore<UiStoreState>({
    phase: "menu",
    gameMode: "arcade",
    trainingDummyMode: "stand",
    paused: false,
    pauseScreen: "root",
    pauseFocusIndex: 0,
    moveListOpen: false,
    menuScreen: "root",
    settingsTab: "sound",
    galleryTab: "voices",
    activeGalleryTrack: "classic",
    activeGalleryVoice: null,
    arcadePromptMode: "closed",
    arcadePromptFocus: 0,
    fighterSelectStep: "p1",
    pendingArcadeDifficulty: initialArcade.difficulty,
    quickDifficulty: initialArcade.difficulty,
    menuFocusIndex: 0,
    overlayFocusIndex: 0,
    mapInspectedIndex: 0,
    selectedOppIndex: 0,
    currentOppIndex: initialArcade.hasActiveRun ? initialArcade.savedOppIndex : 0,
    previousOppIndex: initialArcade.hasActiveRun ? initialArcade.savedOppIndex : 0,
    selectedPlayer: initialArcade.selectedPlayer,
    selectedFighter: initialArcade.selectedPlayer,
    evilPedroUnlocked: initialArcade.evilPedroUnlocked,
    arcadeHasSave: initialArcade.hasActiveRun,
    arcadeSavedOppIndex: initialArcade.savedOppIndex,
    arcadeSavedDifficulty: initialArcade.difficulty,
    difficulty: initialArcade.difficulty,
    stagePreference: "auto",
    muted: false,
    musicUnlocked: false,
    audio: { ...initialAudio },
    controlPreference: initialControlPreference,
    detectedInputMode: initialDetectedMode,
    fullscreen: false,
    keycastEnabled: initialKeycastEnabled,
    keycastChips: [],
    isShortViewport: typeof window !== "undefined" ? window.innerHeight < 520 : false,
    superReady: false,
    exReady: false,
    lastResult: null,
    brawlerPhase: "intro",
    brawlerStageIndex: 0,
    brawlerPrevStageIndex: 0,
    brawlerUnlocks: 0,
    brawlerXp: 0,
    brawlerKos: 0,
    brawlerHasCheckpoint: false,
    debugMenuOpen: false,
    chatMessages: [],
    viewerCount: 4812,
  });

  function pushChat(text: string, author: ChatAuthor, viewerDelta: number): void {
    const entry: ChatMessage = { id: nextMessageId++, author, text };
    setUi("chatMessages", (prev) => {
      const next =
        prev.length >= MAX_CHAT_MESSAGES
          ? prev.slice(prev.length - MAX_CHAT_MESSAGES + 1)
          : prev.slice();
      next.push(entry);
      return next;
    });
    setUi("viewerCount", (prev) => Math.max(MIN_VIEWER_COUNT, prev + viewerDelta));
  }

  return { ui, setUi, pushChat };
}

export type UiStore = ReturnType<typeof createUiStore>;
