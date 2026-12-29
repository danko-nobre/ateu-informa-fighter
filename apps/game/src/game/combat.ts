import {
  ARENA_WIDTH,
  BLOCK_HITSTOP_TICKS,
  BLOCK_KNOCKBACK_RATIO,
  BLOCK_STUN_TICKS,
  GROUND_Y,
  MAX_METER,
  PASSIVE_SHIELD_COOLDOWN_TICKS,
  PASSIVE_SHIELD_METER_GAIN,
  PLAYER_TAUNT_COOLDOWN_TICKS,
  STAGE_WIDTH,
  WO_HP_THRESHOLD,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { getFighterMeleeSpec, SIZE_CLASS_SPECS } from "./frame-data";
import { addGoldenFrogMeter } from "./golden-frog";
import { triggerBurnoutWO } from "./match";
import { PEDRO_EVIL_TAUNTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  pickRandom,
  scheduleAction,
  spawnAfterimage,
  spawnHitBurst,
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

const SHOCKWAVE_DELAY_TICKS = 11;

const PASSIVE_SHIELD_CONFIG: Readonly<
  Partial<
    Record<
      string,
      {
        readonly label: string;
        readonly speech: string;
        readonly textColor: string;
        readonly bgColor: string;
        readonly particleColor: string;
        readonly sfx: "block" | "thunder";
      }
    >
  >
> = {
  brasao_armas: {
    label: "NÃO EXISTIU! (+ULT)",
    speech: "NÃO EXISTIU!! FONTE: CONFIA NO PAI!!",
    textColor: "#fef9c3",
    bgColor: "#991b1b",
    particleColor: "#facc15",
    sfx: "block",
  },
  crepe: {
    label: "AUTOCRÍTICA PREVENTIVA!",
    speech: "GRANDE LÍDER, SE EU ERREI, DESDE JÁ ME RETRATO!!",
    textColor: "#fef3c7",
    bgColor: "#92400e",
    particleColor: "#f59e0b",
    sfx: "block",
  },
  gaiofato: {
    label: "PUREZA REVOLUCIONÁRIA!",
    speech: "ISSO É CONCILIAÇÃO DE CLASSES!! VOCÊS SE VENDERAM!!",
    textColor: "#111",
    bgColor: "#facc15",
    particleColor: "#facc15",
    sfx: "thunder",
  },
  pescador_mmt: {
    label: "ADULTO NA SALA!",
    speech: "CALMA, VOCÊS ESTÃO MUITO EMOCIONADOS!! VAMOS TER MATURIDADE!!",
    textColor: "#e0f2fe",
    bgColor: "#0369a1",
    particleColor: "#38bdf8",
    sfx: "block",
  },
};

export function hasPassiveShield(fighter: Readonly<Fighter>): boolean {
  return Boolean(!fighter.isPlayer && fighter.opp && PASSIVE_SHIELD_CONFIG[fighter.opp.id]);
}

export function canAct(state: Readonly<GameState>, fighter: Readonly<Fighter>): boolean {
  return (
    state.phase === "fight" &&
    state.superCutin === null &&
    state.hitstop <= 0 &&
    ACTABLE_STATES.includes(fighter.state)
  );
}

function isHoldingBack(fighter: Readonly<Fighter>, input: Readonly<DirectionalInput>): boolean {
  if (!fighter.isPlayer) {
    return (
      fighter.state === "crouch" || (fighter.state === "walk" && fighter.vx * fighter.facing < -0.5)
    );
  }
  return (fighter.facing === 1 && input.left) || (fighter.facing === -1 && input.right);
}

function isHoldingForward(fighter: Readonly<Fighter>, input: Readonly<DirectionalInput>): boolean {
  if (!fighter.isPlayer) {
    return fighter.vx * fighter.facing > 0.5;
  }
  return (fighter.facing === 1 && input.right) || (fighter.facing === -1 && input.left);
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
  const steppingForward = isHoldingForward(fighter, input);
  const sizeLungeMult =
    fighter.sizeClass === "small" ? 1.18 : fighter.sizeClass === "large" ? 0.78 : 1;

  if (action === "punch") {
    const attackState = crouched ? "crouch_punch" : "punch";
    fighter.state = attackState;
    fighter.stateTimer = 0;
    fighter.stateDur = getFighterMeleeSpec(fighter, attackState)?.duration ?? 17;
    fighter.hasHit = false;
    if (!airborne && steppingForward) {
      fighter.vx = fighter.facing * 3.8 * sizeLungeMult;
      spawnParticles(state, rng, fighter.x - fighter.facing * 14, GROUND_Y - 4, "#cbd5e1", 5, 3);
    }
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
      if (steppingForward) {
        fighter.vx = fighter.facing * 5.6 * sizeLungeMult;
        spawnParticles(
          state,
          rng,
          fighter.x - fighter.facing * 18,
          GROUND_Y - 4,
          "#e2e8f0",
          7,
          3.6,
        );
      }
    } else {
      const isStalinVargas = fighter.opp?.id === "stalin_vargas";
      fighter.state = "kick";
      fighter.stateTimer = 0;
      fighter.stateDur = isStalinVargas
        ? 34
        : (getFighterMeleeSpec(fighter, "kick")?.duration ?? 24);
      fighter.hasHit = false;
      if (steppingForward) {
        fighter.vx = fighter.facing * 4.9 * sizeLungeMult;
        spawnParticles(
          state,
          rng,
          fighter.x - fighter.facing * 16,
          GROUND_Y - 4,
          "#cbd5e1",
          6,
          3.4,
        );
      }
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

  if (fighter.tauntCooldown > 0) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 166, "AGUARDE PRA PROVOCAR!", "#94a3b8", 13);
    }
    return;
  }

  const oppId = fighter.opp?.id;
  fighter.state = "taunt";
  fighter.stateTimer = 0;
  fighter.stateDur = oppId === "grande_lider" || oppId === "stalin_vargas" ? 54 : 36;
  fighter.tauntCooldown = fighter.isPlayer
    ? PLAYER_TAUNT_COOLDOWN_TICKS
    : oppId === "grande_lider"
      ? 360
      : oppId === "stalin_vargas"
        ? 480
        : 280;
  fighter.tauntMeterPending = 0;
  fighter.tauntFuryPending = 0;

  if (fighter.isPlayer) {
    fighter.tauntMeterPending = 15;
    if (fighter.playerId === "pedro_evil") {
      const taunt = pickRandom(PEDRO_EVIL_TAUNTS, rng);
      emitVoice(state, taunt.voice);
      addSpeech(state, fighter.side, taunt.text, "#111", "#facc15", 115);
      addGoldenFrogMeter(state, 15);
      if (state.goldenFrog && state.goldenFrog.state === "idle") {
        state.goldenFrog.state = "croak";
        state.goldenFrog.stateTimer = 0;
        state.goldenFrog.stateDur = 36;
      }
    } else {
      emitVoice(state, "pedro_taunt");
      addSpeech(
        state,
        fighter.side,
        "SUA MÃE AQUELA VAGABUNDA DO CARALHO!",
        "#111",
        "#fde047",
        105,
      );
    }
    return;
  }

  if (oppId === "grande_lider") {
    fighter.tauntMeterPending = 28;
    emitSfx(state, "flex");
    emitVoice(state, "taunt_camisa");
    spawnParticles(state, rng, fighter.x, fighter.y - 110, "#facc15", 14, 5.5);
    addSpeech(
      state,
      fighter.side,
      pickRandom(GRANDE_LIDER_FLEX_LINES, rng),
      "#111",
      "#facc15",
      105,
    );
    addFloatingText(state, fighter.x, fighter.y - 178, "CARREGANDO SHAPE...", "#facc15", 15);
    emitChat(state, "💪 O GRANDE LÍDER TIROU A CAMISA PRA CARREGAR A BARRA! INTERROMPA!", {
      name: "viewer_das_3h",
      color: "#34d399",
    });
    return;
  }

  if (oppId === "stalin_vargas") {
    fighter.tauntMeterPending = 24;
    fighter.tauntFuryPending = 240;
    emitSfx(state, "flex");
    spawnParticles(state, rng, fighter.x, fighter.y - 120, "#ef4444", 16, 5.5);
    addSpeech(
      state,
      fighter.side,
      "NÃO EXISTE CONTRADIÇÃO QUANDO EXISTE UM PROJETO DE NAÇÃO!!",
      "#facc15",
      "#7f1d1d",
      115,
    );
    addFloatingText(state, fighter.x, fighter.y - 190, "CARREGANDO FÚRIA...", "#ef4444", 15);
    emitChat(state, "🔥 STALIN-VARGAS ESTÁ CARREGANDO FÚRIA NACIONAL-POPULAR! BATA NELE!", {
      name: "projeto_nacional_v47",
      color: "#ef4444",
    });
    return;
  }

  if (fighter.opp) {
    fighter.tauntMeterPending = 14;
    addSpeech(state, fighter.side, pickRandom(fighter.opp.taunts, rng), "#fff", fighter.opp.color);
  }
}

export function completeFighterTaunt(state: GameState, fighter: Fighter, rng: Rng): void {
  if (fighter.tauntMeterPending <= 0 && fighter.tauntFuryPending <= 0) return;

  const meterGain = fighter.tauntMeterPending;
  const furyGain = fighter.tauntFuryPending;
  fighter.tauntMeterPending = 0;
  fighter.tauntFuryPending = 0;

  if (meterGain > 0) {
    fighter.meter = Math.min(MAX_METER, fighter.meter + meterGain);
    spawnParticles(state, rng, fighter.x, fighter.y - 115, "#facc15", 14, 5.5);
    addFloatingText(state, fighter.x, fighter.y - 178, `+${meterGain}% ULT!`, "#facc15", 16);
  }
  if (furyGain > 0) {
    fighter.furyTimer = Math.max(fighter.furyTimer, furyGain);
    state.superFlash = 14;
    state.shake = 10;
    spawnParticles(state, rng, fighter.x, fighter.y - 120, "#ef4444", 20, 6.5);
    addFloatingText(state, fighter.x, fighter.y - 200, "FÚRIA +35% DANO!", "#ef4444", 17);
  }
}

export interface ImpactPoint {
  readonly x: number;
  readonly y: number;
}

export interface DamageOptions {
  readonly fromSuper?: boolean;
  readonly isOverhead?: boolean;
  readonly unblockable?: boolean;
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
  impactPoint?: ImpactPoint,
  options?: DamageOptions,
): void {
  if (defender.invuln > 0 || defender.state === "ko") return;

  const fromSuper = Boolean(options?.fromSuper);
  const isOverhead = Boolean(options?.isOverhead);
  const unblockable = Boolean(options?.unblockable);

  const holdingBack = isHoldingBack(defender, playerInput);
  const crouched =
    defender.state === "crouch" ||
    defender.state === "crouch_block" ||
    (defender.isPlayer && playerInput.down && defender.y >= GROUND_Y);
  const canGuard = GUARDABLE_STATES.includes(defender.state) && defender.y >= GROUND_Y;
  const blocked =
    !unblockable && canGuard && holdingBack && (!isLow || crouched) && (!isOverhead || !crouched);

  const towardAttacker = attacker.x < defender.x ? -1 : 1;
  const frontEdgeOffset = Math.min(defender.w * 0.38, Math.abs(attacker.x - defender.x) * 0.45);
  const defaultHitX = defender.x + towardAttacker * frontEdgeOffset;
  const defaultHitY = isLow
    ? defender.y - Math.round(defender.h * 0.24)
    : defender.y - Math.round(defender.h * 0.56);
  const hitX = impactPoint
    ? Math.max(
        defender.x - defender.w * 0.5,
        Math.min(defender.x + defender.w * 0.5, impactPoint.x),
      )
    : defaultHitX;
  const hitY = impactPoint
    ? Math.max(defender.y - defender.h, Math.min(defender.y - 16, impactPoint.y))
    : defaultHitY;

  if (blocked) {
    const chipRatio = SIZE_CLASS_SPECS[attacker.sizeClass].chipRatio;
    const chip = Math.max(1, Math.round(dmg * chipRatio));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.vx = (attacker.x < defender.x ? 1 : -1) * (knockX * BLOCK_KNOCKBACK_RATIO);
    defender.state = crouched ? "crouch_block" : "block";
    defender.stateTimer = 0;
    defender.stateDur = BLOCK_STUN_TICKS;
    if (defender.opp?.id !== "capitao_burnout") {
      defender.meter = Math.min(MAX_METER, defender.meter + 4);
    }
    if (!fromSuper) {
      attacker.meter = Math.min(MAX_METER, attacker.meter + 2);
    }
    state.hitstop = Math.max(state.hitstop, BLOCK_HITSTOP_TICKS);
    emitSfx(state, "block");
    const blockX = defender.x + defender.facing * 32;
    const blockY = defender.y - (crouched ? 74 : 112);
    spawnHitBurst(state, blockX, blockY, "block", attacker.facing);
    spawnParticles(state, rng, blockX, blockY, "#38bdf8", 12, 5.5);
    const labelX = Math.max(78, Math.min(STAGE_WIDTH - 78, defender.x));
    const labelY = defender.y - (crouched ? Math.round(defender.h * 0.78) : defender.h + 10);
    addFloatingText(state, labelX, labelY, `DEFENDEU! -${chip}`, "#38bdf8", 16);
    return;
  }

  const shieldCfg =
    !defender.isPlayer && defender.opp ? PASSIVE_SHIELD_CONFIG[defender.opp.id] : undefined;
  if (
    shieldCfg &&
    defender.passiveCooldown <= 0 &&
    !fromSuper &&
    !unblockable &&
    canGuard &&
    dmg >= 8 &&
    defender.hp > dmg
  ) {
    defender.state = "block";
    defender.stateTimer = 0;
    defender.stateDur = BLOCK_STUN_TICKS;
    defender.vx = (attacker.x < defender.x ? 1 : -1) * (knockX * 0.35);
    defender.passiveCooldown = PASSIVE_SHIELD_COOLDOWN_TICKS;
    defender.meter = Math.min(MAX_METER, defender.meter + PASSIVE_SHIELD_METER_GAIN);
    state.hitstop = 6;
    emitSfx(state, shieldCfg.sfx);
    const shieldX = defender.x + defender.facing * 32;
    const shieldY = defender.y - 112;
    spawnHitBurst(state, shieldX, shieldY, "block", attacker.facing);
    spawnParticles(state, rng, shieldX, shieldY, shieldCfg.particleColor, 18, 6.5);
    addSpeech(state, defender.side, shieldCfg.speech, shieldCfg.textColor, shieldCfg.bgColor, 90);
    addFloatingText(
      state,
      defender.x,
      defender.y - 178,
      shieldCfg.label,
      shieldCfg.particleColor,
      16,
    );
    return;
  }

  const interruptedTaunt =
    defender.state === "taunt" && (defender.tauntMeterPending > 0 || defender.tauntFuryPending > 0);
  const interruptedSpecial = defender.state === "special" && defender.stateTimer < 8;
  defender.tauntMeterPending = 0;
  defender.tauntFuryPending = 0;

  if (
    !defender.isPlayer &&
    defender.opp?.id === "gaiofato" &&
    state.burnoutGag &&
    !state.burnoutGag.stabbed
  ) {
    state.burnoutGag = null;
    addFloatingText(state, defender.x, defender.y - 202, "FACADA INTERROMPIDA!", "#34d399", 16);
  }

  defender.hp = Math.max(0, defender.hp - dmg);
  defender.vx = (attacker.x < defender.x ? 1 : -1) * knockX;
  if (knockY) defender.vy = knockY;
  defender.state = "hurt";
  defender.stateTimer = 0;
  defender.stateDur = isHeavy ? 18 : 12;

  if (!fromSuper) {
    attacker.meter = Math.min(MAX_METER, attacker.meter + (isHeavy ? 9 : 6));
  }
  if (defender.opp?.id !== "capitao_burnout") {
    defender.meter = Math.min(MAX_METER, defender.meter + 6);
  }
  attacker.comboCount++;
  attacker.comboTimer = 70;

  state.hitstop = isHeavy ? 6 : 3;
  state.shake = isHeavy ? 13 : 6;
  emitSfx(state, isHeavy ? "hitHeavy" : "hitLight");
  const hitColor = attacker.isPlayer ? "#facc15" : "#ef4444";
  spawnHitBurst(state, hitX, hitY, isHeavy ? "heavy" : "light", attacker.facing, attacker.side);
  spawnParticles(state, rng, hitX, hitY, hitColor, isHeavy ? 22 : 12, isHeavy ? 8 : 5);
  if (isHeavy) {
    spawnParticles(state, rng, hitX, hitY, "#ffffff", 8, 6.5);
    spawnParticles(state, rng, defender.x, GROUND_Y - 4, "#a8a29e", 6, 4);
  }
  const dmgX = Math.max(48, Math.min(STAGE_WIDTH - 48, hitX));
  addFloatingText(
    state,
    dmgX,
    hitY - 18,
    `-${dmg}`,
    isHeavy ? "#facc15" : "#ffffff",
    isHeavy ? 22 : 17,
  );

  if (unblockable) {
    addFloatingText(state, defender.x, defender.y - 196, "AGARRÃO!!", "#f97316", 18);
  } else if (isOverhead && canGuard && holdingBack && crouched) {
    addFloatingText(state, defender.x, defender.y - 196, "OVERHEAD!!", "#facc15", 17);
  } else if (interruptedTaunt) {
    addFloatingText(state, defender.x, defender.y - 196, "TAUNT INTERROMPIDO!", "#34d399", 16);
  } else if (interruptedSpecial) {
    addFloatingText(state, defender.x, defender.y - 196, "COUNTER!!", "#34d399", 17);
  }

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
    addFloatingText(
      state,
      state.cameraX + ARENA_WIDTH / 2,
      195,
      "RACHA ANULADO! CONTRA-ATAQUE!",
      "#34d399",
      24,
    );
    emitChat(state, "🔥 PEDRO REAGIU A TEMPO E ANULOU O RACHA DO PARTIDO!!", {
      name: "mod_do_canal",
      color: "#facc15",
    });
    applyDamage(state, state.p1, state.p2, 12, 8, -5, true, false, playerInput, rng);
  }
  return true;
}
