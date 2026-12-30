import { updateAI } from "./ai";
import {
  AI_JUMP_VELOCITY,
  ARENA_WIDTH,
  GROUND_Y,
  MAX_METER,
  ROUNDS_TO_WIN,
  TICKS_PER_SECOND,
  WO_TRIGGER_ELAPSED_TICKS,
} from "./constants";
import { updateEntities, updateScheduledTasks } from "./entities";
import { emitChat, emitSfx } from "./events";
import { updateGoldenFrog, updateRagingFrog } from "./golden-frog";
import { beginFightFromIntro, finishMatch, startRound, triggerBurnoutWO } from "./match";
import {
  applyFighterGravity,
  constrainFighterSeparation,
  separateFighters,
  updateCameraX,
  updateFighter,
} from "./physics";
import {
  addFloatingText,
  addSpeech,
  pickRandom,
  scheduleAction,
  spawnHitBurst,
  spawnParticles,
  spawnTelegraph,
} from "./state";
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
  "deputado_reels",
  "brasao_armas",
];

const ESQUERDISMO_IDS: readonly OpponentId[] = [
  "tijolo",
  "chimarrao",
  "f50",
  "krupskaia",
  "stalin_kawaii",
];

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

function maybeTriggerChapterCameo(state: GameState, rng: Rng): void {
  if (state.difficulty !== "hard") return;
  const oppId = state.p2.opp?.id;
  if (!oppId) return;

  if (
    OLAVISMO_IDS.includes(oppId) &&
    state.fightElapsed >= 180 &&
    state.fightElapsed % 95 === 0 &&
    state.telegraphs.length === 0 &&
    rng() < 0.36
  ) {
    const backDir = -state.p1.facing;
    const startX = backDir < 0 ? state.cameraX + 14 : state.cameraX + ARENA_WIDTH - 14;
    const startY = Math.max(96, state.p1.y - 255);
    const targetX = state.p1.x;
    const targetY = state.p1.y - 78;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 10.6;
    const delayTicks = 48;
    const line = pickRandom(OLAVISMO_AUXILIAR_LINES, rng);
    spawnTelegraph(state, startX, startY, targetX, targetY, delayTicks, "#ef4444");
    emitSfx(state, "block");
    addSpeech(state, "cameo", line, "#fff", "#dc2626", 115);
    scheduleAction(state, delayTicks, {
      kind: "spawn_projectile",
      sfx: "whiff",
      projectile: {
        owner: "p2",
        x: startX,
        y: startY,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        w: 32,
        h: 24,
        dmg: 7,
        text: "",
        kind: "backstab_knife",
        life: 140,
      },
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
    const line = pickRandom(ESQUERDISMO_BUFF_LINES, rng);
    state.p2.meter = Math.min(MAX_METER, state.p2.meter + 18);
    state.p2.hp = Math.min(state.p2.maxHp, state.p2.hp + 8);
    state.p2.furyTimer = Math.max(state.p2.furyTimer, 150);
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

function updateTrainingDummy(state: GameState): void {
  const dummy = state.p2;
  const player = state.p1;
  const isNeutral = dummy.state === "idle" || dummy.state === "walk" || dummy.state === "crouch";

  if (isNeutral && dummy.y >= GROUND_Y) {
    dummy.facing = player.x >= dummy.x ? 1 : -1;
    dummy.vx = 0;
    if (state.trainingDummyMode === "crouch_guard") {
      dummy.state = "crouch";
    } else if (state.trainingDummyMode === "jump") {
      if (state.tick % 50 === 0) {
        dummy.state = "jump";
        dummy.vy = AI_JUMP_VELOCITY;
        dummy.stateTimer = 0;
      } else if (dummy.state !== "idle") {
        dummy.state = "idle";
      }
    } else if (dummy.state !== "idle") {
      dummy.state = "idle";
    }
  }

  const idleForRecovery =
    (dummy.state === "idle" || dummy.state === "crouch" || dummy.state === "jump") &&
    player.comboCount === 0 &&
    state.projectiles.length === 0;

  if (idleForRecovery) {
    state.trainingIdleTicks++;
    if (state.trainingIdleTicks >= 75) {
      if (dummy.hp < dummy.maxHp) {
        dummy.hp = Math.min(dummy.maxHp, dummy.hp + 4);
      }
      if (player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + 4);
      }
      player.meter = MAX_METER;
      if (state.goldenFrog) {
        state.goldenFrog.meter = MAX_METER;
      }
    }
  } else {
    state.trainingIdleTicks = 0;
  }
  dummy.meter = 0;
}

export function stepGame(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  state.tick++;
  if (state.announcerTimer > 0) state.announcerTimer--;

  if (state.phase === "menu" || state.phase === "tower") return;
  if (state.phase === "match_end") {
    applyFighterGravity(state.p1);
    applyFighterGravity(state.p2);
    return;
  }

  if (state.superCutin) {
    state.superCutin.timer--;
    if (state.superCutin.timer <= 0) {
      resolveSuperCutin(state, rng);
    }
    return;
  }

  if (state.ragingFrog) {
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 1.1);
    if (state.superFlash > 0) state.superFlash--;
    updateRagingFrog(state, rng);
    updateCameraX(state);
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }

  if (state.superFlash > 0) state.superFlash--;
  if (state.roundFade > 0) state.roundFade--;
  if (state.shake > 0) state.shake *= 0.82;
  if (state.shake < 0.3) state.shake = 0;

  updateScheduledTasks(state, rng);

  if (state.phase === "intro") {
    const playerMoved = playerInput.left || playerInput.right || playerInput.up || playerInput.down;
    if (state.roundFade <= 8 && playerMoved) {
      beginFightFromIntro(state);
    } else if (!state.introWaitingForPlayer) {
      state.phaseTimer--;
      if (state.phaseTimer <= 0) {
        beginFightFromIntro(state);
      }
    }
  } else if (state.phase === "wo_cutscene") {
    state.phaseTimer--;
    applyFighterGravity(state.p1);
    applyFighterGravity(state.p2);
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
        addFloatingText(state, state.cameraX + ARENA_WIDTH / 2, 165, '"SECTÁRIO!!"', "#ef4444", 36);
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
    if (state.gameMode !== "training") {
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

      if (state.gameMode === "arcade" && state.p2.fighterId === "capitao_burnout") {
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
    }

    for (let i = state.telegraphs.length - 1; i >= 0; i--) {
      const tg = state.telegraphs[i];
      if (!tg) continue;
      tg.timer--;
      if (tg.timer <= 0) {
        state.telegraphs.splice(i, 1);
      }
    }
    if (state.gameMode === "training") {
      updateTrainingDummy(state);
    } else {
      maybeTriggerChapterCameo(state, rng);
      updateAI(state, state.p2, state.p1, playerInput, rng);
    }
    if (state.superCutin) return;
    updateFighter(state, state.p1, state.p2, playerInput, rng);
    updateFighter(state, state.p2, state.p1, playerInput, rng);
    separateFighters(state);
    constrainFighterSeparation(state);
    updateCameraX(state);
  } else if (state.phase === "round_end") {
    updateFighter(state, state.p1, state.p2, playerInput, rng);
    updateFighter(state, state.p2, state.p1, playerInput, rng);
    constrainFighterSeparation(state);
    updateCameraX(state);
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

  updateGoldenFrog(state, playerInput, rng);
  updateEntities(state, playerInput, rng);
}
