import {
  ARENA_WIDTH,
  BLOCK_KNOCKBACK_RATIO,
  BLOCK_STUN_TICKS,
  GROUND_Y,
  MAX_METER,
  WO_HP_THRESHOLD,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { getFighterMeleeSpec, SIZE_CLASS_SPECS } from "./frame-data";
import { triggerBurnoutWO } from "./match";
import {
  addFloatingText,
  addSpeech,
  pickRandom,
  scheduleAction,
  spawnAfterimage,
  spawnParticles,
} from "./state";
import type { DirectionalInput, Fighter, FighterStateName, GameState, Rng } from "./types";

const ACTABLE_STATES: readonly FighterStateName[] = ["idle", "walk", "crouch", "jump"];
const GUARDABLE_STATES: readonly FighterStateName[] = [
  "idle",
  "walk",
  "crouch",
  "block",
  "crouch_block",
];

const COMBO_LABELS = [
  "",
  "",
  "2 HITS!",
  "3 HITS! REFUTADO!",
  "4 HITS! HUMILHADO!",
  "COMBO MONSTRO!",
] as const;

const GRANDE_LIDER_FLEX_LINES = [
  "OLHA O SHAPE DO GRANDE LÍDER!",
  "TREINO E TEORIA, CAMARADA!",
] as const;

const DIALECTICAL_EXCUSES = [
  "É DIALÉTICA! +ULT",
  "REVISIONISMO! +ULT",
  "ENTREGUISTA! +ULT",
  "DIVERGÊNCIA SECUNDÁRIA! +ULT",
] as const;

const SHOCKWAVE_DELAY_TICKS = 11;
const GRANDE_LIDER_METER_MULT = 1.75;

function getMeterMultiplier(fighter: Readonly<Fighter>): number {
  return !fighter.isPlayer && fighter.opp?.id === "grande_lider" ? GRANDE_LIDER_METER_MULT : 1;
}

export function canAct(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  return state.phase === "fight" && ACTABLE_STATES.includes(fighter.state);
}

function isHoldingBack(fighter: Readonly<Fighter>, input: Readonly<DirectionalInput>): boolean {
  if (!fighter.isPlayer) {
    return (
      fighter.state === "crouch" || (fighter.state === "walk" && fighter.vx * fighter.facing < -0.5)
    );
  }
  return (fighter.facing === 1 && input.left) || (fighter.facing === -1 && input.right);
}

export function triggerBasicAction(
  state: GameState,
  fighter: Fighter,
  action: "punch" | "kick" | "taunt",
  input: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  const crouched =
    fighter.state === "crouch" || (fighter.isPlayer && input.down && fighter.y >= GROUND_Y);
  const airborne = fighter.y < GROUND_Y - 4;

  if (action === "punch") {
    const attackState = crouched ? "crouch_punch" : "punch";
    fighter.state = attackState;
    fighter.stateTimer = 0;
    fighter.stateDur = getFighterMeleeSpec(fighter, attackState)?.duration ?? 17;
    fighter.hasHit = false;
    emitSfx(state, "whiff");
    return;
  }

  if (action === "kick") {
    if (airborne) {
      fighter.state = "jump_kick";
      fighter.stateTimer = 0;
      fighter.stateDur = getFighterMeleeSpec(fighter, "jump_kick")?.duration ?? 24;
      fighter.hasHit = false;
      fighter.vx = fighter.facing * (fighter.sizeClass === "small" ? 7.2 : 6.2);
    } else if (crouched) {
      fighter.state = "crouch_kick";
      fighter.stateTimer = 0;
      fighter.stateDur = getFighterMeleeSpec(fighter, "crouch_kick")?.duration ?? 24;
      fighter.hasHit = false;
    } else {
      const isStalinVargas = fighter.opp?.id === "stalin_vargas";
      fighter.state = "kick";
      fighter.stateTimer = 0;
      fighter.stateDur = isStalinVargas
        ? 34
        : (getFighterMeleeSpec(fighter, "kick")?.duration ?? 24);
      fighter.hasHit = false;
      if (isStalinVargas) {
        addSpeech(state, fighter.side, "PROJETO NACIONAL v47!!", "#facc15", "#365314", 80);
        scheduleAction(state, SHOCKWAVE_DELAY_TICKS, {
          kind: "stalin_vargas_shockwave",
          owner: fighter.side,
        });
      }
    }
    spawnAfterimage(state, fighter);
    emitSfx(state, "whiff");
    return;
  }

  if (!fighter.isPlayer && fighter.tauntCooldown > 0) return;

  const oppId = fighter.opp?.id;
  fighter.state = "taunt";
  fighter.stateTimer = 0;
  fighter.stateDur = oppId === "grande_lider" || oppId === "stalin_vargas" ? 54 : 32;
  fighter.tauntCooldown = oppId === "grande_lider" ? 360 : oppId === "stalin_vargas" ? 480 : 240;

  if (fighter.isPlayer) {
    fighter.meter = Math.min(MAX_METER, fighter.meter + 14);
    emitVoice(state, "pedro_taunt");
    addSpeech(state, fighter.side, "SUA MÃE AQUELA VAGABUNDA DO CARALHO!", "#111", "#fde047", 105);
    addFloatingText(state, fighter.x, fighter.y - 166, "+PISTOLA!", "#facc15", 16);
    return;
  }

  if (oppId === "grande_lider") {
    fighter.meter = Math.min(MAX_METER, fighter.meter + 36);
    emitSfx(state, "flex");
    emitVoice(state, "taunt_camisa");
    spawnParticles(state, rng, fighter.x, fighter.y - 110, "#facc15", 18, 6);
    addSpeech(
      state,
      fighter.side,
      pickRandom(GRANDE_LIDER_FLEX_LINES, rng),
      "#111",
      "#facc15",
      105,
    );
    addFloatingText(state, fighter.x, fighter.y - 178, "SHAPE +36% ULTIMATE!", "#facc15", 17);
    emitChat(state, "💪 O GRANDE LÍDER TIROU A CAMISA PRA DAR TAUNT!! KKKKKKK", {
      name: "viewer_das_3h",
      color: "#34d399",
    });
    return;
  }

  if (oppId === "stalin_vargas") {
    fighter.meter = Math.min(MAX_METER, fighter.meter + 30);
    fighter.furyTimer = 260;
    emitSfx(state, "flex");
    state.superFlash = 16;
    state.shake = 12;
    spawnParticles(
      state,
      rng,
      fighter.x + fighter.facing * 18,
      fighter.y - 185,
      "#fef08a",
      26,
      7.5,
    );
    spawnParticles(state, rng, fighter.x, fighter.y - 120, "#ef4444", 22, 6.5);
    addSpeech(
      state,
      fighter.side,
      "NÃO EXISTE CONTRADIÇÃO QUANDO EXISTE UM PROJETO DE NAÇÃO!!",
      "#facc15",
      "#7f1d1d",
      115,
    );
    addFloatingText(state, fighter.x, fighter.y - 190, "DIALÉTICA +35% DANO!", "#ef4444", 18);
    emitChat(state, "🔥 STALIN-VARGAS ENTROU EM MODO FÚRIA NACIONAL-POPULAR!!", {
      name: "projeto_nacional_v47",
      color: "#ef4444",
    });
    return;
  }

  if (fighter.opp) {
    fighter.meter = Math.min(MAX_METER, fighter.meter + 12);
    addSpeech(state, fighter.side, pickRandom(fighter.opp.taunts, rng), "#fff", fighter.opp.color);
  }
}

export function applyDamage(
  state: GameState,
  attacker: Fighter,
  defender: Fighter,
  dmg: number,
  knockX: number,
  knockY: number,
  isHeavy: boolean,
  isLow: boolean,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (defender.invuln > 0 || defender.state === "ko") return;

  const holdingBack = isHoldingBack(defender, playerInput);
  const crouched =
    defender.state === "crouch" ||
    (defender.isPlayer && playerInput.down && defender.y >= GROUND_Y);
  const canGuard = GUARDABLE_STATES.includes(defender.state) && defender.y >= GROUND_Y;
  const blocked = canGuard && holdingBack && (!isLow || crouched);

  const hitX = (attacker.x + defender.x) / 2;
  const hitY = isLow ? defender.y - 34 : defender.y - 84;

  if (blocked) {
    const chipRatio = SIZE_CLASS_SPECS[attacker.sizeClass].chipRatio;
    const chip = Math.max(1, Math.round(dmg * chipRatio));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = (attacker.x < defender.x ? 1 : -1) * (knockX * BLOCK_KNOCKBACK_RATIO);
    defender.state = crouched ? "crouch_block" : "block";
    defender.stateTimer = 0;
    defender.stateDur = BLOCK_STUN_TICKS;
    defender.meter = Math.min(
      MAX_METER,
      defender.meter + Math.round(6 * getMeterMultiplier(defender)),
    );
    attacker.meter = Math.min(
      MAX_METER,
      attacker.meter + Math.round(4 * getMeterMultiplier(attacker)),
    );
    emitSfx(state, "block");
    spawnParticles(state, rng, hitX, hitY, "#38bdf8", 10, 5);
    addFloatingText(state, hitX, hitY - 22, "DEFENDEU!", "#38bdf8", 16);
    return;
  }

  if (
    !defender.isPlayer &&
    defender.opp?.id === "brasao_armas" &&
    dmg >= 8 &&
    defender.hp > dmg &&
    rng() < 0.16
  ) {
    defender.state = "block";
    defender.stateTimer = 0;
    defender.stateDur = 14;
    defender.meter = Math.min(MAX_METER, defender.meter + 12);
    emitSfx(state, "block");
    spawnParticles(state, rng, hitX, hitY, "#facc15", 14, 5.5);
    addSpeech(
      state,
      defender.side,
      "NÃO EXISTIU!! FONTE: CONFIA NO PAI!!",
      "#fef9c3",
      "#991b1b",
      85,
    );
    addFloatingText(state, defender.x, defender.y - 178, "NÃO EXISTIU! (+REF)", "#facc15", 17);
    return;
  }

  defender.hp = Math.max(0, defender.hp - dmg);
  defender.vx = (attacker.x < defender.x ? 1 : -1) * knockX;
  if (knockY) defender.vy = knockY;
  defender.state = "hurt";
  defender.stateTimer = 0;
  defender.stateDur = isHeavy ? 18 : 12;

  attacker.meter = Math.min(
    MAX_METER,
    attacker.meter + Math.round((isHeavy ? 14 : 9) * getMeterMultiplier(attacker)),
  );
  defender.meter = Math.min(
    MAX_METER,
    defender.meter + Math.round(10 * getMeterMultiplier(defender)),
  );
  if (!defender.isPlayer && defender.opp?.id === "stalin_vargas" && rng() < 0.22) {
    defender.meter = Math.min(MAX_METER, defender.meter + 8);
    addFloatingText(
      state,
      defender.x,
      defender.y - 182,
      pickRandom(DIALECTICAL_EXCUSES, rng),
      "#84cc16",
      15,
    );
  }
  attacker.comboCount++;
  attacker.comboTimer = 70;

  state.hitstop = isHeavy ? 5 : 3;
  state.shake = isHeavy ? 12 : 6;
  emitSfx(state, isHeavy ? "hitHeavy" : "hitLight");
  spawnParticles(
    state,
    rng,
    hitX,
    hitY,
    isHeavy ? "#facc15" : "#fb923c",
    isHeavy ? 18 : 10,
    isHeavy ? 7 : 4.5,
  );

  if (attacker.comboCount >= 2) {
    const label = COMBO_LABELS[Math.min(attacker.comboCount, COMBO_LABELS.length - 1)] ?? "";
    addFloatingText(state, defender.x, defender.y - 166, label, "#facc15", 19);
  }

  if (
    !defender.isPlayer &&
    defender.opp?.id === "capitao_burnout" &&
    !state.burnoutWOTriggered &&
    defender.hp <= defender.maxHp * WO_HP_THRESHOLD &&
    defender.hp > 0
  ) {
    triggerBurnoutWO(state);
    return;
  }

  if (defender.hp <= 0) {
    defender.state = "ko";
    defender.vx = (attacker.x < defender.x ? 1 : -1) * 10.5;
    defender.vy = -10.5;
    state.hitstop = 14;
    state.shake = 22;
    emitSfx(state, "ko");
    state.announcerText = "K.O.!!";
    state.announcerTimer = 95;
    state.phase = "round_end";
    state.phaseTimer = 110;
    if (attacker.isPlayer) {
      state.p1Wins++;
      state.p1.state = "win";
      state.p1.vx = 0;
      emitVoice(state, "ko_pedro");
    } else {
      state.p2Wins++;
      state.p2.state = "win";
      state.p2.vx = 0;
    }
  }
}

export function handleScreenCrackQteInput(
  state: GameState,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): boolean {
  const crack = state.screenCrack;
  if (!crack || crack.resolved || crack.qteTimer <= 0) return false;

  crack.qteHits++;
  state.shake = 6;
  emitSfx(state, "block");
  if (crack.qteHits >= crack.qteNeeded) {
    crack.resolved = true;
    crack.timer = 20;
    crack.invertedTimer = 0;
    addFloatingText(state, ARENA_WIDTH / 2, 195, "RACHA ANULADO! CONTRA-ATAQUE!", "#34d399", 24);
    emitChat(state, "🔥 PEDRO REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!", {
      name: "mod_do_canal",
      color: "#facc15",
    });
    applyDamage(state, state.p1, state.p2, 12, 8, -5, true, false, playerInput, rng);
  }
  return true;
}
