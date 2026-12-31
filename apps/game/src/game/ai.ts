import { canHitCancelInto, triggerAction } from "./actions";
import { canAct, canAirThrow, executeGrabTech, triggerGrabAction } from "./combat";
import {
  AI_JUMP_VELOCITY,
  ARENA_MARGIN_X,
  DIFFICULTY_REACT_RATE,
  EX_METER_COST,
  GROUND_Y,
  MAX_METER,
  STAGE_WIDTH,
} from "./constants";
import { emitSfx } from "./events";
import { getFighterMeleeSpec, SIZE_CLASS_SPECS } from "./frame-data";
import { canDoubleJump, canRoll, startDash } from "./physics";
import { getFighterProfile } from "./roster";
import { countActiveSpecialProjectiles } from "./specials";
import { spawnParticles } from "./state";
import type {
  DirectionalInput,
  Fighter,
  FighterArchetype,
  FighterId,
  GameState,
  Rng,
} from "./types";

const PARRY_FIGHTERS: ReadonlySet<FighterId> = new Set(["brasao_armas", "crepe", "deputado_reels"]);

interface ArchetypeProfile {
  readonly preferredMin: number;
  readonly preferredMax: number;
  readonly closeMeleeBias: number;
  readonly lowMixBias: number;
  readonly jumpInBias: number;
  readonly specialMidBias: number;
  readonly specialFarBias: number;
  readonly uniqueBias: number;
  readonly retreatBias: number;
  readonly guardBias: number;
  readonly antiAirBias: number;
  readonly whiffPunishBias: number;
  readonly dashBias: number;
  readonly comboCancelBias: number;
  readonly decisionTicks: number;
}

const ARCHETYPE_PROFILES: Readonly<Record<FighterArchetype, ArchetypeProfile>> = {
  shoto: {
    preferredMin: 120,
    preferredMax: 270,
    closeMeleeBias: 0.65,
    lowMixBias: 0.22,
    jumpInBias: 0.14,
    specialMidBias: 0.12,
    specialFarBias: 0.18,
    uniqueBias: 0.22,
    retreatBias: 0.16,
    guardBias: 0.26,
    antiAirBias: 0.36,
    whiffPunishBias: 0.3,
    dashBias: 0.16,
    comboCancelBias: 0.3,
    decisionTicks: 24,
  },
  rushdown: {
    preferredMin: 56,
    preferredMax: 140,
    closeMeleeBias: 0.84,
    lowMixBias: 0.3,
    jumpInBias: 0.24,
    specialMidBias: 0.1,
    specialFarBias: 0.12,
    uniqueBias: 0.28,
    retreatBias: 0.05,
    guardBias: 0.18,
    antiAirBias: 0.24,
    whiffPunishBias: 0.26,
    dashBias: 0.42,
    comboCancelBias: 0.46,
    decisionTicks: 19,
  },
  pixie: {
    preferredMin: 56,
    preferredMax: 165,
    closeMeleeBias: 0.8,
    lowMixBias: 0.36,
    jumpInBias: 0.32,
    specialMidBias: 0.12,
    specialFarBias: 0.14,
    uniqueBias: 0.3,
    retreatBias: 0.2,
    guardBias: 0.14,
    antiAirBias: 0.2,
    whiffPunishBias: 0.3,
    dashBias: 0.46,
    comboCancelBias: 0.48,
    decisionTicks: 17,
  },
  zoner: {
    preferredMin: 260,
    preferredMax: 500,
    closeMeleeBias: 0.46,
    lowMixBias: 0.16,
    jumpInBias: 0.06,
    specialMidBias: 0.18,
    specialFarBias: 0.26,
    uniqueBias: 0.24,
    retreatBias: 0.42,
    guardBias: 0.32,
    antiAirBias: 0.44,
    whiffPunishBias: 0.24,
    dashBias: 0.08,
    comboCancelBias: 0.18,
    decisionTicks: 25,
  },
  trapper: {
    preferredMin: 210,
    preferredMax: 420,
    closeMeleeBias: 0.5,
    lowMixBias: 0.2,
    jumpInBias: 0.06,
    specialMidBias: 0.2,
    specialFarBias: 0.24,
    uniqueBias: 0.28,
    retreatBias: 0.34,
    guardBias: 0.3,
    antiAirBias: 0.34,
    whiffPunishBias: 0.26,
    dashBias: 0.06,
    comboCancelBias: 0.2,
    decisionTicks: 25,
  },
  grappler: {
    preferredMin: 60,
    preferredMax: 155,
    closeMeleeBias: 0.78,
    lowMixBias: 0.22,
    jumpInBias: 0.06,
    specialMidBias: 0.14,
    specialFarBias: 0.16,
    uniqueBias: 0.36,
    retreatBias: 0.04,
    guardBias: 0.4,
    antiAirBias: 0.3,
    whiffPunishBias: 0.28,
    dashBias: 0.14,
    comboCancelBias: 0.24,
    decisionTicks: 26,
  },
  big_body: {
    preferredMin: 95,
    preferredMax: 245,
    closeMeleeBias: 0.74,
    lowMixBias: 0.2,
    jumpInBias: 0.08,
    specialMidBias: 0.14,
    specialFarBias: 0.2,
    uniqueBias: 0.28,
    retreatBias: 0.1,
    guardBias: 0.32,
    antiAirBias: 0.32,
    whiffPunishBias: 0.26,
    dashBias: 0.08,
    comboCancelBias: 0.22,
    decisionTicks: 27,
  },
  footsies: {
    preferredMin: 112,
    preferredMax: 245,
    closeMeleeBias: 0.7,
    lowMixBias: 0.28,
    jumpInBias: 0.14,
    specialMidBias: 0.14,
    specialFarBias: 0.16,
    uniqueBias: 0.26,
    retreatBias: 0.24,
    guardBias: 0.36,
    antiAirBias: 0.44,
    whiffPunishBias: 0.5,
    dashBias: 0.22,
    comboCancelBias: 0.36,
    decisionTicks: 20,
  },
  mixup: {
    preferredMin: 72,
    preferredMax: 210,
    closeMeleeBias: 0.78,
    lowMixBias: 0.44,
    jumpInBias: 0.3,
    specialMidBias: 0.14,
    specialFarBias: 0.16,
    uniqueBias: 0.32,
    retreatBias: 0.12,
    guardBias: 0.22,
    antiAirBias: 0.26,
    whiffPunishBias: 0.3,
    dashBias: 0.3,
    comboCancelBias: 0.4,
    decisionTicks: 20,
  },
  bait_punish: {
    preferredMin: 125,
    preferredMax: 280,
    closeMeleeBias: 0.6,
    lowMixBias: 0.22,
    jumpInBias: 0.1,
    specialMidBias: 0.14,
    specialFarBias: 0.18,
    uniqueBias: 0.34,
    retreatBias: 0.22,
    guardBias: 0.48,
    antiAirBias: 0.42,
    whiffPunishBias: 0.56,
    dashBias: 0.18,
    comboCancelBias: 0.32,
    decisionTicks: 22,
  },
  frouxo: {
    preferredMin: 340,
    preferredMax: 680,
    closeMeleeBias: 0,
    lowMixBias: 0,
    jumpInBias: 0,
    specialMidBias: 0,
    specialFarBias: 0,
    uniqueBias: 0,
    retreatBias: 0.92,
    guardBias: 0.75,
    antiAirBias: 0,
    whiffPunishBias: 0,
    dashBias: 0,
    comboCancelBias: 0,
    decisionTicks: 15,
  },
};

function jumpAi(state: GameState, ai: Fighter, vx: number, rng: Rng): void {
  const jumpMult = SIZE_CLASS_SPECS[ai.sizeClass].jumpMult;
  ai.vy = AI_JUMP_VELOCITY * jumpMult;
  ai.vx = vx;
  ai.state = "jump";
  ai.airJumpsLeft = canDoubleJump(ai.fighterId) ? 1 : 0;
  emitSfx(state, "jump");
  spawnParticles(state, rng, ai.x, GROUND_Y, "#d6d3d1", 6, 2.8);
}

function dashAi(state: GameState, ai: Fighter, dir: number, rng: Rng, cooldown = 36): void {
  startDash(state, ai, dir >= 0 ? 1 : -1, rng, cooldown);
}

function canCastSpecial(state: Readonly<GameState>, ai: Readonly<Fighter>): boolean {
  return ai.specialCooldown <= 0 && countActiveSpecialProjectiles(state, ai.side) === 0;
}

export function updateAI(
  state: GameState,
  ai: Fighter,
  target: Readonly<Fighter>,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (state.phase !== "fight") return;

  const fighterProfile = getFighterProfile(ai.fighterId);
  const isArcadeBurnoutFrouxo = state.gameMode === "arcade" && ai.fighterId === "capitao_burnout";
  const effectiveArchetype: FighterArchetype = isArcadeBurnoutFrouxo
    ? "frouxo"
    : ai.archetype === "frouxo"
      ? "bait_punish"
      : ai.archetype;

  const reactRate = DIFFICULTY_REACT_RATE[state.difficulty];
  const profile = ARCHETYPE_PROFILES[effectiveArchetype];
  const dist = Math.abs(target.x - ai.x);
  const dir = target.x > ai.x ? 1 : -1;
  const nearCorner = ai.x < ARENA_MARGIN_X + 75 || ai.x > STAGE_WIDTH - ARENA_MARGIN_X - 75;

  if (
    !isArcadeBurnoutFrouxo &&
    ai.state === "grabbed" &&
    ai.grabTechTimer === 6 &&
    state.difficulty !== "easy" &&
    rng() < (state.difficulty === "hard" ? 0.34 : 0.14)
  ) {
    executeGrabTech(state, ai, target as Fighter, rng);
    return;
  }

  if (
    !isArcadeBurnoutFrouxo &&
    (ai.state === "hurt" || ai.state === "juggle") &&
    ai.meter >= EX_METER_COST &&
    target.comboCount >= 2 &&
    state.difficulty !== "easy" &&
    rng() < (state.difficulty === "hard" ? 0.2 : 0.08)
  ) {
    triggerAction(state, ai, "ex", playerInput, rng);
    ai.aiTimer = 20;
    return;
  }

  if (
    !canAct(state, ai) &&
    !isArcadeBurnoutFrouxo &&
    ai.hasHit &&
    rng() < profile.comboCancelBias * reactRate * 0.34
  ) {
    if (canHitCancelInto(state, ai, "punch") && dist < 135 && rng() < 0.55) {
      triggerAction(state, ai, "punch", playerInput, rng);
      return;
    }
    if (canHitCancelInto(state, ai, "kick") && dist < 150) {
      triggerAction(state, ai, "kick", playerInput, rng);
      return;
    }
  }

  if (!canAct(state, ai)) return;

  const pressureThreshold = state.difficulty === "hard" ? 2 : 3;
  if (
    !isArcadeBurnoutFrouxo &&
    ai.pressureHits >= pressureThreshold &&
    dist < 170 &&
    ai.y >= GROUND_Y
  ) {
    const isHeavyOrBait =
      ai.sizeClass === "large" || ai.archetype === "grappler" || ai.archetype === "bait_punish";
    const escapeChance = (isHeavyOrBait ? 0.42 : nearCorner ? 0.36 : 0.22) * reactRate;
    if (rng() < escapeChance) {
      ai.pressureHits = 0;
      if (nearCorner && canRoll(ai.fighterId) && ai.dashCooldown <= 0) {
        dashAi(state, ai, dir, rng, 34);
      } else if (ai.meter >= EX_METER_COST && state.difficulty === "hard" && rng() < 0.45) {
        triggerAction(state, ai, "ex", playerInput, rng);
      } else if (ai.uniqueCooldown <= 0 && (isHeavyOrBait || PARRY_FIGHTERS.has(ai.fighterId))) {
        triggerAction(state, ai, "unique", playerInput, rng);
      } else if (nearCorner && rng() < 0.58) {
        jumpAi(state, ai, dir * fighterProfile.speed * 1.25, rng);
      } else if (!nearCorner && ai.dashCooldown <= 0) {
        dashAi(state, ai, -dir, rng, 34);
      } else {
        triggerAction(state, ai, "punch", playerInput, rng);
      }
      ai.aiTimer = 18;
      return;
    }
  }

  if (isArcadeBurnoutFrouxo) {
    ai.aiTimer--;
    if (ai.aiTimer > 0) {
      if (ai.state === "walk") {
        ai.vx = (Math.sign(ai.vx) || -dir) * fighterProfile.speed * 0.92;
      }
      return;
    }

    const incomingProj = state.projectiles.find(
      (pr) => pr.owner !== ai.side && Math.abs(pr.x - ai.x) < 220,
    );

    if (incomingProj && ai.y >= GROUND_Y) {
      if (rng() < 0.65) {
        jumpAi(state, ai, (nearCorner ? dir : -dir) * fighterProfile.speed * 1.15, rng);
      } else {
        ai.state = "crouch";
        ai.vx = 0;
      }
      ai.aiTimer = 14;
      return;
    }

    if (dist < 190) {
      if (nearCorner && ai.y >= GROUND_Y) {
        jumpAi(state, ai, dir * fighterProfile.speed * 1.35, rng);
      } else if (rng() < 0.55) {
        ai.state = "crouch";
        ai.vx = 0;
      } else {
        ai.state = "walk";
        ai.vx = -dir * fighterProfile.speed;
      }
      ai.aiTimer = 14;
      return;
    }

    if (!nearCorner) {
      ai.state = "walk";
      ai.vx = -dir * fighterProfile.speed;
      ai.aiTimer = 16;
      return;
    }

    ai.state = "crouch";
    ai.vx = 0;
    ai.aiTimer = 18;
    return;
  }

  if (ai.y < GROUND_Y - 22 && ai.state === "jump") {
    if (
      target.y < GROUND_Y - 18 &&
      dist < 110 &&
      Math.abs(target.y - ai.y) < 88 &&
      canAirThrow(ai.fighterId) &&
      rng() < 0.34 * reactRate
    ) {
      triggerGrabAction(state, ai);
      ai.aiTimer = 16;
      return;
    }
    if (ai.airJumpsLeft > 0 && ai.vy > 1 && canDoubleJump(ai.fighterId) && rng() < 0.16) {
      ai.airJumpsLeft--;
      ai.vy = AI_JUMP_VELOCITY * SIZE_CLASS_SPECS[ai.sizeClass].jumpMult * 0.88;
      ai.vx = dir * fighterProfile.speed * 1.15;
      emitSfx(state, "jump");
      spawnParticles(state, rng, ai.x, ai.y - 10, "#38bdf8", 8, 4.2);
      ai.aiTimer = 12;
      return;
    }
    if (dist < 135 && rng() < 0.38) {
      if (ai.fighterId === "stalin_kawaii" && ai.uniqueCooldown <= 0 && rng() < 0.45) {
        triggerAction(state, ai, "unique", playerInput, rng);
      } else {
        triggerAction(state, ai, rng() < 0.5 ? "punch" : "kick", playerInput, rng);
      }
      ai.aiTimer = 14;
      return;
    }
  }

  const isAlreadyGuarding =
    ai.state === "crouch" || (ai.state === "walk" && ai.vx * ai.facing < -0.5);
  const approachingProj = state.projectiles.find((pr) => {
    if (pr.owner === ai.side || pr.dmg <= 0) return false;
    const approaching = (ai.x - pr.x) * pr.vx > 0 || Math.abs(pr.vx) < 0.5;
    if (!approaching) return false;
    const currDist = Math.abs(pr.x - ai.x);
    return currDist <= 240 && currDist >= 24;
  });

  const targetMelee = getFighterMeleeSpec(target, target.state);
  const targetInRecovery =
    (targetMelee !== null &&
      targetMelee.isHeavy &&
      target.stateTimer > targetMelee.activeEnd &&
      target.stateDur - target.stateTimer >= 6) ||
    (target.state === "grab_attempt" && !target.hasHit && target.stateTimer >= 9) ||
    ((target.state === "special" || target.state === "taunt") && target.stateTimer >= 8);

  if (ai.guardHoldTimer > 0 && ai.y >= GROUND_Y && ai.dashTimer <= 0) {
    if (targetInRecovery && dist < 168 && !approachingProj) {
      ai.guardHoldTimer = 0;
      ai.vx = dir * fighterProfile.speed * 0.85;
      if (ai.uniqueCooldown <= 0 && rng() < 0.38) {
        triggerAction(state, ai, "unique", playerInput, rng);
      } else {
        triggerAction(state, ai, dist < 115 ? "punch" : "kick", playerInput, rng);
      }
      ai.aiTimer = 14;
      return;
    }

    const targetStillPressuring =
      approachingProj !== undefined ||
      (dist < 175 &&
        (targetMelee !== null || target.state === "super" || target.state === "special"));

    if (targetStillPressuring) {
      const slowIncomingHeavy =
        targetMelee !== null &&
        targetMelee.isHeavy &&
        target.stateTimer < targetMelee.activeStart &&
        PARRY_FIGHTERS.has(ai.fighterId) &&
        ai.uniqueCooldown <= 0 &&
        dist < 150;
      if (slowIncomingHeavy && rng() < (state.difficulty === "hard" ? 0.52 : 0.25)) {
        ai.guardHoldTimer = 0;
        triggerAction(state, ai, "unique", playerInput, rng);
        ai.aiTimer = 16;
        return;
      }

      const mustStand =
        target.state === "overhead" ||
        target.state === "jump_kick" ||
        target.state === "air_punch" ||
        Boolean(approachingProj?.isSuper);
      const mustCrouch =
        target.state === "crouch_kick" ||
        target.state === "crouch_punch" ||
        approachingProj?.kind === "fake_mustang";
      if (mustCrouch && !mustStand) {
        ai.state = "crouch";
        ai.vx = 0;
      } else {
        ai.state = "walk";
        ai.vx = -dir * 0.75;
      }
      ai.aiTimer = Math.max(ai.aiTimer, 6);
      return;
    }
  }

  if (approachingProj && ai.y >= GROUND_Y && ai.dashTimer <= 0) {
    if (isAlreadyGuarding) {
      if (ai.state === "walk") {
        ai.vx = -dir * 0.75;
      }
      ai.aiTimer = Math.max(ai.aiTimer, 6);
      return;
    }

    const currDist = Math.abs(approachingProj.x - ai.x);
    const prevDist = Math.abs(approachingProj.x - approachingProj.vx - (ai.x - ai.vx));
    const crossedOuter = currDist <= 220 && prevDist > 220;
    const crossedInner = currDist <= 145 && prevDist > 145;
    if (crossedOuter || crossedInner || approachingProj.isSuper || ai.aiTimer <= 0) {
      const superBonus = approachingProj.isSuper ? 0.22 : 0;
      const blockChance = Math.min(
        0.97,
        (0.62 + profile.guardBias * 0.38 + superBonus) * reactRate,
      );
      if (rng() < blockChance) {
        const canJumpSafely = currDist >= 158 && !approachingProj.isSuper;
        const jumpChance =
          ai.sizeClass === "large" ? 0.14 : profile.jumpInBias >= 0.25 ? 0.38 : 0.24;
        if (canJumpSafely && rng() < jumpChance) {
          const jumpDir = profile.retreatBias > 0.35 && !nearCorner ? -dir : dir;
          jumpAi(state, ai, jumpDir * fighterProfile.speed * 1.08, rng);
        } else if (
          approachingProj.kind === "fake_mustang" ||
          (!approachingProj.isSuper && rng() < 0.3)
        ) {
          ai.state = "crouch";
          ai.vx = 0;
        } else {
          ai.state = "walk";
          ai.vx = -dir * 0.75;
        }
        ai.aiTimer = 18;
        return;
      }
    }
  }

  const targetWhiffing =
    targetInRecovery && !target.hasHit && dist >= 85 && dist < 245 && ai.y >= GROUND_Y;
  if (targetWhiffing && rng() < Math.min(0.92, (profile.whiffPunishBias + 0.24) * reactRate)) {
    if (dist < 155) {
      ai.vx = dir * fighterProfile.speed;
      triggerAction(state, ai, dist < 110 ? "punch" : "kick", playerInput, rng);
    } else if (ai.uniqueCooldown <= 0 && rng() < 0.5) {
      triggerAction(state, ai, "unique", playerInput, rng);
    } else if (ai.dashCooldown <= 0) {
      dashAi(state, ai, dir, rng, 28);
    } else if (canCastSpecial(state, ai)) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else {
      ai.state = "walk";
      ai.vx = dir * fighterProfile.speed * 1.12;
    }
    ai.aiTimer = 12;
    return;
  }

  const cameoActiveOnTarget =
    state.difficulty === "hard" && state.telegraphs.length > 0 && ai.y >= GROUND_Y && dist < 320;
  if (cameoActiveOnTarget && ai.aiTimer <= 4) {
    if (dist < 125) {
      if (rng() < 0.55) {
        ai.state = "crouch";
        ai.vx = 0;
        triggerAction(state, ai, "kick", playerInput, rng);
      } else {
        triggerGrabAction(state, ai);
      }
      ai.aiTimer = 16;
      return;
    }
    if (ai.dashCooldown <= 0 && rng() < 0.65) {
      dashAi(state, ai, dir, rng, 28);
      ai.aiTimer = 12;
      return;
    }
  }

  ai.aiTimer--;
  if (ai.aiTimer > 0) {
    if (ai.state === "walk" && ai.dashTimer <= 0) {
      ai.vx = (Math.sign(ai.vx) || dir) * fighterProfile.speed * 0.95;
    }
    return;
  }

  const targetAttackingClose =
    dist < 160 &&
    (target.state === "punch" ||
      target.state === "punch_2" ||
      target.state === "crouch_punch" ||
      target.state === "kick" ||
      target.state === "kick_2" ||
      target.state === "overhead" ||
      target.state === "crouch_kick" ||
      target.state === "jump_kick");

  if (
    targetAttackingClose &&
    ai.y >= GROUND_Y &&
    rng() < Math.min(0.92, (profile.guardBias + 0.16) * reactRate)
  ) {
    if (
      (target.state === "overhead" || target.state === "kick_2") &&
      PARRY_FIGHTERS.has(ai.fighterId) &&
      ai.uniqueCooldown <= 0 &&
      rng() < 0.45 * reactRate
    ) {
      triggerAction(state, ai, "unique", playerInput, rng);
      ai.aiTimer = 16;
      return;
    }
    if (target.state === "jump_kick" || target.state === "overhead") {
      ai.state = "walk";
      ai.vx = -dir * fighterProfile.speed * 0.4;
    } else if (target.state === "crouch_kick" || target.state === "crouch_punch") {
      ai.state = "crouch";
      ai.vx = 0;
    } else {
      ai.state = rng() < 0.45 ? "crouch" : "walk";
      ai.vx = ai.state === "walk" ? -dir * fighterProfile.speed * 0.45 : 0;
    }
    ai.aiTimer = 12;
    return;
  }

  if (
    target.y < GROUND_Y - 38 &&
    dist < 165 &&
    ai.y >= GROUND_Y &&
    rng() < profile.antiAirBias * reactRate
  ) {
    ai.state = "idle";
    ai.vx = 0;
    if (ai.specialCooldown <= 0 && rng() < 0.65) {
      triggerAction(state, ai, "special", playerInput, rng, "down");
    } else {
      triggerAction(state, ai, "kick", playerInput, rng);
    }
    ai.aiTimer = 16;
    return;
  }

  if (ai.meter >= MAX_METER && target.invuln <= 0 && dist < 540) {
    const ultimateChance = (ai.fighterId === "grande_lider" ? 0.48 : 0.32) * reactRate;
    if (rng() < ultimateChance) {
      triggerAction(state, ai, "super", playerInput, rng);
      ai.aiTimer = 28;
      return;
    }
  }

  const isBossCharger = ai.fighterId === "grande_lider" || ai.fighterId === "stalin_vargas";
  if (
    isBossCharger &&
    ai.tauntCooldown <= 0 &&
    dist > 280 &&
    ai.y >= GROUND_Y &&
    (ai.fighterId === "grande_lider" || ai.furyTimer <= 0) &&
    rng() < 0.35 * reactRate
  ) {
    triggerAction(state, ai, "taunt", playerInput, rng);
    ai.aiTimer = 36;
    return;
  }

  const roll = rng();
  const closeRange = 112 + Math.round(ai.w * 0.45);

  if (dist < closeRange) {
    if (ai.fighterId === "pescador_mmt" && target.state === "hurt" && dist < 135) {
      ai.vx = dir * fighterProfile.speed;
      triggerAction(state, ai, rng() < 0.65 ? "punch" : "kick", playerInput, rng);
      ai.aiTimer = 16;
      return;
    }

    if (
      (target.state === "crouch" || target.state === "crouch_block" || target.state === "block") &&
      dist < 110 &&
      ai.y >= GROUND_Y &&
      rng() < (ai.archetype === "grappler" ? 0.5 : 0.24) * reactRate
    ) {
      if (ai.fighterId === "stalin_vargas" && ai.uniqueCooldown <= 0) {
        triggerAction(state, ai, "unique", playerInput, rng);
      } else if (rng() < 0.55) {
        triggerGrabAction(state, ai);
      } else {
        ai.vx = dir * fighterProfile.speed;
        triggerAction(state, ai, "punch", playerInput, rng);
      }
      ai.aiTimer = 18;
      return;
    }

    if (nearCorner && ai.y >= GROUND_Y && roll < 0.22) {
      jumpAi(state, ai, dir * fighterProfile.speed * 1.25, rng);
    } else if (!nearCorner && roll < profile.retreatBias * 0.65) {
      if (ai.y >= GROUND_Y && ai.dashCooldown <= 0 && profile.retreatBias >= 0.3 && rng() < 0.45) {
        dashAi(state, ai, -dir, rng, 40);
      } else {
        ai.state = "walk";
        ai.vx = -dir * fighterProfile.speed;
      }
    } else if (
      roll <
      profile.retreatBias * 0.65 + profile.closeMeleeBias * fighterProfile.aggr * reactRate
    ) {
      if (ai.y >= GROUND_Y && rng() < profile.lowMixBias) {
        ai.state = "crouch";
        ai.vx = 0;
      } else {
        ai.vx = dir * fighterProfile.speed * 0.7;
      }
      const heavyChance = ai.sizeClass === "large" ? 0.62 : ai.sizeClass === "small" ? 0.32 : 0.46;
      triggerAction(state, ai, rng() < heavyChance ? "kick" : "punch", playerInput, rng);
    } else if (roll < 0.88) {
      ai.state = "crouch";
      ai.vx = 0;
    } else {
      ai.state = "walk";
      ai.vx = (nearCorner ? dir : -dir) * fighterProfile.speed * 0.85;
    }
    ai.aiTimer = Math.max(12, Math.round((profile.decisionTicks - 2) / reactRate));
    return;
  }

  if (dist < profile.preferredMax) {
    const canSpec = canCastSpecial(state, ai);
    if (ai.uniqueCooldown <= 0 && roll < profile.uniqueBias * 0.55 * reactRate) {
      triggerAction(state, ai, "unique", playerInput, rng);
    } else if (canSpec && roll < (profile.uniqueBias * 0.55 + profile.specialMidBias) * reactRate) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else if (!nearCorner && dist < profile.preferredMin && rng() < profile.retreatBias) {
      ai.state = "walk";
      ai.vx = -dir * fighterProfile.speed;
    } else if (ai.dashCooldown <= 0 && ai.y >= GROUND_Y && roll < profile.dashBias * 0.65) {
      dashAi(state, ai, dir, rng);
    } else if (
      ai.y >= GROUND_Y &&
      roll < profile.jumpInBias + 0.14 &&
      rng() < profile.jumpInBias * 1.6
    ) {
      jumpAi(state, ai, dir * fighterProfile.speed * 1.15, rng);
    } else if (roll < 0.84) {
      ai.state = "walk";
      ai.vx = dir * fighterProfile.speed;
    } else {
      ai.state = "crouch";
      ai.vx = 0;
    }
    ai.aiTimer = Math.max(13, Math.round(profile.decisionTicks / reactRate));
    return;
  }

  const canSpecFar = canCastSpecial(state, ai);
  if (canSpecFar && roll < profile.specialFarBias * reactRate) {
    triggerAction(state, ai, "special", playerInput, rng);
  } else if (ai.uniqueCooldown <= 0 && roll < (profile.specialFarBias + 0.14) * reactRate) {
    triggerAction(state, ai, "unique", playerInput, rng);
  } else if (ai.dashCooldown <= 0 && ai.y >= GROUND_Y && roll < profile.dashBias * 0.85) {
    dashAi(state, ai, dir, rng);
  } else if (roll < 0.82) {
    ai.state = "walk";
    ai.vx = dir * fighterProfile.speed * 1.06;
  } else if (roll < 0.9 && ai.y >= GROUND_Y && profile.jumpInBias >= 0.2) {
    jumpAi(state, ai, dir * fighterProfile.speed * 1.2, rng);
  } else if (ai.tauntCooldown <= 0 && roll >= 0.92) {
    triggerAction(state, ai, "taunt", playerInput, rng);
  } else {
    ai.state = "walk";
    ai.vx = dir * fighterProfile.speed;
  }
  ai.aiTimer = Math.max(14, Math.round((profile.decisionTicks + 4) / reactRate));
}
