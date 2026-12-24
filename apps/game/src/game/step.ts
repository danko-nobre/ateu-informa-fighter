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
import { addFloatingText, addSpeech, pickRandom, spawnHitBurst, spawnParticles } from "./state";
import { resolveSuperCutin } from "./supers";
import type { DirectionalInput, GameState, Rng } from "./types";

const BURNOUT_COCKATOO_LINES = [
  "CAMISADE!!",
  "VAMOS SE AMAR!!",
  "A GENTE SE AMA!!",
  "PAREM DE BRIGAR, SOMOS TODOS AMIGOS!!",
  "VESTE A CAMISADE AÍ, PESSOAL!!",
] as const;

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
    state.p1.displayHp += (state.p1.hp - state.p1.displayHp) * 0.14;
    state.p2.displayHp += (state.p2.hp - state.p2.displayHp) * 0.14;

    if (state.cameoLider) {
      if (state.cameoLider.y < state.cameoLider.targetY) {
        state.cameoLider.y = Math.min(state.cameoLider.targetY, state.cameoLider.y + 26);
        if (state.cameoLider.y >= state.cameoLider.targetY) {
          state.shake = 18;
          spawnParticles(state, rng, state.cameoLider.x, GROUND_Y, "#ef4444", 26, 8);
        }
      } else if (!state.cameoLider.yelled && state.phaseTimer <= 268) {
        state.cameoLider.yelled = true;
        emitSfx(state, "superFlash");
        state.shake = 16;
        addSpeech(state, "cameo", "SECTÁRIO!!", "#fff", "#dc2626", 150);
        addFloatingText(state, ARENA_WIDTH / 2, 165, '"SECTÁRIO!!"', "#ef4444", 36);
        emitChat(state, 'GRANDE LÍDER: "SECTÁRIO!!" 🔪🔪🔪', {
          name: "grande_lider_oficial",
          color: "#ef4444",
        });
      }
    }

    if (state.phaseTimer <= 252 && state.phaseTimer >= 148 && state.phaseTimer % 10 === 0) {
      const backDir = -state.p2.facing;
      const startX = state.p2.x + backDir * (60 + rng() * 90);
      const vx = (state.p2.x - startX) / 16;
      state.projectiles.push({
        owner: "p1",
        x: startX,
        y: state.p2.y - 250 - rng() * 60,
        vx,
        vy: 13.5,
        w: 22,
        h: 44,
        dmg: 0,
        text: "",
        kind: "backstab_knife",
        life: 24,
      });
      state.p2.state = "hurt";
      state.p2.hp = Math.max(0, state.p2.hp - Math.ceil(state.p2.maxHp / 10));
      state.shake = 9;
      emitSfx(state, "hitHeavy");
      spawnHitBurst(
        state,
        state.p2.x + backDir * 14,
        state.p2.y - 95 + (rng() * 34 - 17),
        "heavy",
        state.p2.facing,
      );
      spawnParticles(state, rng, state.p2.x, state.p2.y - 96, "#ef4444", 12, 6);
    }

    if (state.phaseTimer === 138) {
      state.p2.state = "ko";
      state.p2.hp = 0;
      state.p1.state = "ko";
      state.p1.hp = 0;
      state.p1.vx = 0;
      state.p1Wins = ROUNDS_TO_WIN;
      emitSfx(state, "ko");
      addSpeech(state, "p2", "PERDÃO! EU ME RENDO!!", "#111", "#f8fafc", 130);
      addSpeech(state, "p1", "ME LARGOU SOZINHO DE NOVO!!", "#111", "#facc15", 130);
      state.announcerText = "TODO MUNDO PERDEU!!";
      state.announcerTimer = 130;
      emitChat(
        state,
        "🔪🏳️ CHUVA DE FACAS NAS COSTAS DO BURNOUT! TODO MUNDO PERDEU (AVANÇOU DE MEME!)",
        {
          name: "mod_do_canal",
          color: "#facc15",
        },
      );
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

    if (state.p2.opp?.id === "capitao_burnout") {
      if (state.fightElapsed % 115 === 30) {
        const line = pickRandom(BURNOUT_COCKATOO_LINES, rng);
        addSpeech(state, "cockatoo", line, "#111", "#facc15", 95);
        emitChat(state, `🦜 CACATUA: "${line}"`, {
          name: "cacatua_do_tio",
          color: "#facc15",
        });
      }
      if (!state.burnoutWOTriggered && state.fightElapsed >= WO_TRIGGER_ELAPSED_TICKS) {
        triggerBurnoutWO(state);
        return;
      }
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
