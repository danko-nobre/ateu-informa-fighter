import type { ChatAuthor, GameEvent, GameState, MatchResultSummary, SfxId, VoiceId } from "./types";

export function emitSfx(state: GameState, id: SfxId): void {
  state.events.push({ type: "sfx", id });
}

export function emitVoice(state: GameState, id: VoiceId): void {
  state.events.push({ type: "voice", id });
}

export function emitVoiceStop(state: GameState): void {
  state.events.push({ type: "voice_stop" });
}

export function emitChat(state: GameState, text: string, author?: ChatAuthor): void {
  state.events.push(author ? { type: "chat", text, author } : { type: "chat", text });
}

export function emitMatchResult(state: GameState, result: MatchResultSummary): void {
  state.lastResult = result;
  state.events.push({ type: "match_result", result });
}

export function drainEvents(state: GameState): GameEvent[] {
  if (state.events.length === 0) return [];
  const drained = state.events.slice();
  state.events.length = 0;
  return drained;
}
