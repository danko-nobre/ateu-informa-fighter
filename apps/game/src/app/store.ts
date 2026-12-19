import { createStore } from "solid-js/store";
import type {
  ChatAuthor,
  ChatMessage,
  Difficulty,
  GameMode,
  GamePhase,
  InputDeviceMode,
  MatchResultSummary,
  StagePreference,
} from "../game/types";

export interface UiStoreState {
  phase: GamePhase;
  gameMode: GameMode;
  selectedOppIndex: number;
  currentOppIndex: number;
  difficulty: Difficulty;
  stagePreference: StagePreference;
  muted: boolean;
  musicEnabled: boolean;
  fullscreen: boolean;
  activeInputMode: InputDeviceMode;
  manualTouchOverride: boolean | null;
  isShortViewport: boolean;
  superReady: boolean;
  lastResult: MatchResultSummary | null;
  chatMessages: ChatMessage[];
  viewerCount: number;
}

const MAX_CHAT_MESSAGES = 50;
const MIN_VIEWER_COUNT = 1200;

export function isInMatchPhase(phase: GamePhase): boolean {
  return phase === "fight" || phase === "intro" || phase === "round_end" || phase === "wo_cutscene";
}

export function isTouchControlsEnabled(ui: Readonly<UiStoreState>): boolean {
  return ui.manualTouchOverride !== null ? ui.manualTouchOverride : ui.activeInputMode === "mobile";
}

export function createUiStore(initialInputMode: InputDeviceMode, initialMusicEnabled: boolean) {
  let nextMessageId = 1;

  const [ui, setUi] = createStore<UiStoreState>({
    phase: "menu",
    gameMode: "arcade",
    selectedOppIndex: 0,
    currentOppIndex: 0,
    difficulty: "normal",
    stagePreference: "auto",
    muted: false,
    musicEnabled: initialMusicEnabled,
    fullscreen: false,
    activeInputMode: initialInputMode,
    manualTouchOverride: null,
    isShortViewport: typeof window !== "undefined" ? window.innerHeight < 520 : false,
    superReady: false,
    lastResult: null,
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
