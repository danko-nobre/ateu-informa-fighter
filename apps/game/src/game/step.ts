import { updateAI } from "./ai";
import {
  ARENA_WIDTH,
  GROUND_Y,
  INTRO_FIGHT_CALL_TICK,
  MAX_METER,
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
import type { DirectionalInput, GameState, OpponentId, Rng } from "./types";

const BURNOUT_COCKATOO_LINES = [
  "CAMISADE!!",
  "VAMOS SE AMAR!!",
  "A GENTE SE AMA!!",
  "PAREM DE BRIGAR, SOMOS TODOS AMIGOS!!",
  "VESTE A CAMISADE AÍ, PESSOAL!!",
] as const;

const OLAVISMO_IDS: readonly OpponentId[] = [
  "velho_fascista",
  "nando_duo",
  "pavanaton",
  "brasao_armas",
];

const ESQUERDISMO_IDS: readonly OpponentId[] = ["tijolo", "f50", "krupskaia", "stalin_kawaii"];

const OLAVISMO_AUXILIAR_LINES = [
  "LULA É NEOLIBERAL!!",
  "E O PATÊ HEIN?!",
  "ISSO É CONCILIAÇÃO!!",
  "CARL SCHMITT É GIGANTE!!",
  "CRÍTICA AO GOVERNO NÃO É OLAVISMO!!",
  "FALTA LÍDER NESSA LUTA!!",
] as const;

const ESQUERDISMO_BUFF_LINES = [
  "AVANÇAR, NKVD TEEN!!",
  "TREINO E TEORIA, CAMARADAS!!",
  "MOGGA ESSE CONCILIADOR!!",
  "ENERGIA DO GRANDE LÍDER!!",
  "RACHEM A LIVE DELE!!",
  "EU SOU O LÍDER!! ATACAR!!",
] as const;

function updateTransientCameo(state: GameState, rng: Rng): void {
  const cameo = state.cameoLider;
  if (!cameo || cameo.life === undefined) return;
  if (cameo.y < cameo.targetY) {
    cameo.y = Math.min(cameo.targetY, cameo.y + 30);
  }
  cameo.life--;
  if (cameo.life <= 0) {
    spawnParticles(state, rng, cameo.x, cameo.y - 80, "#ef4444", 12, 5);
    state.cameoLider = null;
  }
}

function maybeTriggerChapterCameo(state: GameState, rng: Rng): void {
  const oppId = state.p2.opp?.id;
  if (!oppId || state.cameoLider) return;

  if (
    OLAVISMO_IDS.includes(oppId) &&
    state.fightElapsed >= 180 &&
    state.fightElapsed % 95 === 0 &&
    rng() < 0.36
  ) {
    const backDir = -state.p1.facing;
    const cameoX = Math.max(46, Math.min(ARENA_WIDTH - 46, state.p1.x + backDir * 138));
    const towardPedro: 1 | -1 = state.p1.x >= cameoX ? 1 : -1;
    const line = pickRandom(OLAVISMO_AUXILIAR_LINES, rng);
    state.cameoLider = {
      x: cameoX,
      y: GROUND_Y - 110,
      targetY: GROUND_Y,
      facing: towardPedro,
      yelled: true,
      life: 85,
    };
    emitSfx(state, "whiff");
    addSpeech(state, "cameo", line, "#fff", "#dc2626", 100);
    addFloatingText(state, cameoX, GROUND_Y - 190, "FACADA PELAS COSTAS!", "#ef4444", 16);
    spawnParticles(state, rng, cameoX, GROUND_Y - 84, "#ef4444", 14, 5.5);
    state.projectiles.push({
      owner: "p2",
      x: cameoX + towardPedro * 34,
      y: state.p1.y - 78,
      vx: towardPedro * 8.2,
      vy: 0,
      w: 32,
      h: 16,
      dmg: 7,
      text: "",
      kind: "backstab_knife",
      life: 75,
    });
    emitChat(state, `🔪 GRANDE LÍDER (LINHA AUXILIAR): "${line}"`, {
      name: "grande_lider_oficial",
      color: "#ef4444",
    });
    return;
  }

  if (
    ESQUERDISMO_IDS.includes(oppId) &&
    state.fightElapsed >= 210 &&
    state.fightElapsed % 100 === 0 &&
    rng() < 0.36
  ) {
    const supportX = Math.max(54, Math.min(ARENA_WIDTH - 54, state.p2.x - state.p2.facing * 105));
    const line = pickRandom(ESQUERDISMO_BUFF_LINES, rng);
    state.cameoLider = {
      x: supportX,
      y: GROUND_Y - 110,
      targetY: GROUND_Y,
      facing: state.p2.facing,
      yelled: true,
      life: 85,
    };
    state.p2.meter = Math.min(MAX_METER, state.p2.meter + 26);
    state.p2.hp = Math.min(state.p2.maxHp, state.p2.hp + 12);
    state.p2.furyTimer = Math.max(state.p2.furyTimer, 180);
    emitSfx(state, "flex");
    addSpeech(state, "cameo", line, "#fef08a", "#991b1b", 100);
    addFloatingText(state, state.p2.x, state.p2.y - 182, "+ENERGIA DO LÍDER!", "#facc15", 18);
    spawnParticles(state, rng, state.p2.x, state.p2.y - 86, "#facc15", 18, 6.5);
    spawnParticles(state, rng, state.p2.x, state.p2.y - 86, "#ef4444", 14, 5.5);
    emitChat(state, `⚡ GRANDE LÍDER DEU ENERGIA PRA NKVD TEEN: "${line}"`, {
      name: "grande_lider_oficial",
      color: "#facc15",
    });
  }
}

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
      } else if (!state.cameoLider.yelled && state.phaseTimer <= 465) {
        state.cameoLider.yelled = true;
        emitSfx(state, "superFlash");
        state.shake = 16;
        addSpeech(state, "cameo", "SECTÁRIO!!", "#fff", "#dc2626", 180);
        addFloatingText(state, ARENA_WIDTH / 2, 165, '"SECTÁRIO!!"', "#ef4444", 36);
        emitChat(state, 'GRANDE LÍDER: "SECTÁRIO!!" 🔪🔪🔪', {
          name: "grande_lider_oficial",
          color: "#ef4444",
        });
      }
    }

    if (state.phaseTimer <= 440 && state.phaseTimer >= 220 && state.phaseTimer % 18 === 0) {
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
      state.p2.hp = Math.max(0, state.p2.hp - Math.ceil(state.p2.maxHp / 12));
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

    if (state.phaseTimer === 200) {
      state.p2.state = "ko";
      state.p2.hp = 0;
      state.p1.state = "ko";
      state.p1.hp = 0;
      state.p1.vx = 0;
      state.p1Wins = ROUNDS_TO_WIN;
      emitSfx(state, "ko");
      addSpeech(state, "p2", "PERDÃO! EU ME RENDO!!", "#111", "#f8fafc", 160);
      addSpeech(state, "p1", "ME LARGOU SOZINHO DE NOVO!!", "#111", "#facc15", 160);
      state.announcerText = "TODO MUNDO PERDEU!!";
      state.announcerTimer = 180;
      emitChat(state, "🔪🏳️ CHUVA DE FACAS NAS COSTAS DO BURNOUT! TODO MUNDO PERDEU!!", {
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

    updateTransientCameo(state, rng);
    maybeTriggerChapterCameo(state, rng);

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
