import { updateAI } from "./ai";
import {
  ARENA_WIDTH,
  GROUND_Y,
  INTRO_FIGHT_CALL_TICK,
  ROUNDS_TO_WIN,
  TICKS_PER_SECOND,
  WO_TRIGGER_ELAPSED_TICKS,
} from "./constants";
import { updateEntities, updateScheduledTasks } from "./entities";
import { emitChat, emitSfx } from "./events";
import { finishMatch, startRound, triggerBurnoutWO } from "./match";
import { separateFighters, updateFighter } from "./physics";
import { resolveSuperCutin } from "./supers";
import { addFloatingText, addSpeech, spawnParticles } from "./state";
import type { DirectionalInput, GameState, Rng } from "./types";

export function stepGame(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  state.tick++;
  if (state.superFlash > 0) state.superFlash--;
  if (state.shake > 0) state.shake *= 0.82;
  if (state.shake < 0.3) state.shake = 0;
  if (state.announcerTimer > 0) state.announcerTimer--;

  if (state.phase === "menu" || state.phase === "tower" || state.phase === "match_end") return;

  if (state.superCutin) {
    state.superCutin.timer--;
    if (state.superCutin.timer <= 0) {
      resolveSuperCutin(state, rng);
    }
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }

  updateScheduledTasks(state, rng);

  if (state.phase === "intro") {
    state.phaseTimer--;
    if (state.phaseTimer === INTRO_FIGHT_CALL_TICK) {
      state.announcerText = "FIGHT!!";
      state.announcerTimer = 32;
    }
    if (state.phaseTimer <= 0) {
      state.phase = "fight";
    }
  } else if (state.phase === "wo_cutscene") {
    state.phaseTimer--;
    if (state.cameoLider) {
      if (state.cameoLider.y < state.cameoLider.targetY) {
        state.cameoLider.y = Math.min(state.cameoLider.targetY, state.cameoLider.y + 26);
        if (state.cameoLider.y >= state.cameoLider.targetY) {
          state.shake = 18;
          spawnParticles(state, rng, state.cameoLider.x, GROUND_Y, "#ef4444", 26, 8);
        }
      } else if (!state.cameoLider.yelled && state.phaseTimer <= 178) {
        state.cameoLider.yelled = true;
        emitSfx(state, "superFlash");
        state.shake = 16;
        addSpeech(state, "cameo", "SECTÁRIO!!", "#fff", "#dc2626", 140);
        addFloatingText(state, ARENA_WIDTH / 2, 170, '"SECTÁRIO!!"', "#ef4444", 36);
        emitChat(state, 'GRANDE LÍDER: "SECTÁRIO!!" 😱😱😱', {
          name: "grande_lider_oficial",
          color: "#ef4444",
        });
      }
    }
    if (state.phaseTimer === 130) {
      state.p2.state = "ko";
      state.p2.hp = 0;
      emitSfx(state, "ko");
      addSpeech(state, "p2", "PERDÃO! EU ME RENDO!!", "#111", "#f8fafc", 120);
      state.announcerText = "W.O.!!";
      state.announcerTimer = 115;
      state.p1.state = "win";
      state.p1.vx = 0;
      state.p1Wins = ROUNDS_TO_WIN;
      emitChat(state, "🏳️ CAPITÃO BURNOUT LEVANTOU BANDEIRA BRANCA! DERROTA POR W.O.!", {
        name: "mod_do_canal",
        color: "#facc15",
      });
    }
    if (state.phaseTimer <= 0) {
      finishMatch(state, true);
    }
  } else if (state.phase === "fight") {
    state.fightElapsed++;
    state.roundTimeAcc++;
    if (state.roundTimeAcc >= TICKS_PER_SECOND) {
      state.roundTimeAcc = 0;
      state.roundTime--;
      if (state.roundTime <= 0) {
        state.phase = "round_end";
        state.phaseTimer = 100;
        state.announcerText = "TIME OVER!";
        state.announcerTimer = 90;
        if (state.p1.hp >= state.p2.hp) {
          state.p1Wins++;
          state.p1.state = "win";
          state.p1.vx = 0;
        } else {
          state.p2Wins++;
          state.p2.state = "win";
          state.p2.vx = 0;
        }
      }
    }

    if (
      state.p2.opp?.id === "capitao_burnout" &&
      !state.burnoutWOTriggered &&
      state.fightElapsed >= WO_TRIGGER_ELAPSED_TICKS
    ) {
      triggerBurnoutWO(state);
      return;
    }

    updateAI(state, state.p2, state.p1, playerInput, rng);
    updateFighter(state, state.p1, state.p2, playerInput, rng);
    updateFighter(state, state.p2, state.p1, playerInput, rng);
    separateFighters(state);
  } else if (state.phase === "round_end") {
    updateFighter(state, state.p1, state.p2, playerInput, rng);
    updateFighter(state, state.p2, state.p1, playerInput, rng);
    state.phaseTimer--;
    if (state.phaseTimer <= 0) {
      if (state.p1Wins >= ROUNDS_TO_WIN || state.p2Wins >= ROUNDS_TO_WIN) {
        finishMatch(state, state.p1Wins >= ROUNDS_TO_WIN);
      } else {
        state.roundNum++;
        startRound(state);
      }
    }
  }

  updateEntities(state, playerInput, rng);
}
