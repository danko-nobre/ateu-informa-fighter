import { applyDamage } from "../game/combat";
import type { DirectionalInput, FighterSide, GameState, SheetKey, VoiceId } from "../game/types";
import type { GameController } from "./controller";

interface GameDebugBridge {
  readonly state: GameState;
  readonly sprites: Record<SheetKey, HTMLImageElement>;
  readonly voiceSources: Record<VoiceId, string>;
  readonly keys: DirectionalInput;
  readonly sfxMuted: boolean;
  readonly musicPlaying: boolean;
  readonly musicLooping: boolean;
  loadAllSprites(): Promise<void>;
  playVoice(id: VoiceId): void;
  stopVoice(): void;
  startFight(oppIdx?: number): void;
  spawnAfterimage(side: FighterSide): void;
  applyDamage(
    attackerSide: FighterSide,
    defenderSide: FighterSide,
    dmg: number,
    knockX: number,
    knockY: number,
    isHeavy: boolean,
    isLow?: boolean,
  ): void;
}

declare global {
  interface Window {
    __game?: GameDebugBridge;
  }
}

export function attachDebugBridge(controller: GameController): void {
  window.__game = {
    get state() {
      return controller.state;
    },
    get sprites() {
      return controller.assets.sprites;
    },
    get voiceSources() {
      return controller.audio.voiceSources;
    },
    get keys() {
      return controller.keyboardInput;
    },
    get sfxMuted() {
      return controller.audio.sfx.muted;
    },
    get musicPlaying() {
      return controller.audio.music.playing;
    },
    get musicLooping() {
      return controller.audio.music.looping;
    },
    loadAllSprites() {
      return controller.assets.loadAllSprites();
    },
    playVoice(id: VoiceId) {
      controller.audio.playVoice(id);
    },
    stopVoice() {
      controller.audio.stopVoice();
    },
    startFight(oppIdx = 0) {
      controller.startDirectFight(oppIdx);
    },
    spawnAfterimage(side: FighterSide) {
      controller.spawnDebugAfterimage(side);
    },
    applyDamage(attackerSide, defenderSide, dmg, knockX, knockY, isHeavy, isLow = false) {
      const attacker = attackerSide === "p1" ? controller.state.p1 : controller.state.p2;
      const defender = defenderSide === "p1" ? controller.state.p1 : controller.state.p2;
      applyDamage(
        controller.state,
        attacker,
        defender,
        dmg,
        knockX,
        knockY,
        isHeavy,
        isLow,
        controller.getCombinedInput(),
        controller.rng,
      );
      controller.flushEvents();
    },
  };
}
