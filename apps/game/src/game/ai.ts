import { canHitCancelInto, triggerAction } from "./actions";
import { canAct, triggerGrabAction } from "./combat";
import {
  AI_JUMP_VELOCITY,
  ARENA_MARGIN_X,
  DIFFICULTY_REACT_RATE,
  GROUND_Y,
  MAX_ACTIVE_SPECIAL_PROJECTILES,
  MAX_METER,
  STAGE_WIDTH,
} from "./constants";
import { emitSfx } from "./events";
import { SIZE_CLASS_SPECS } from "./frame-data";
import { startDash } from "./physics";
import { countActiveSpecialProjectiles } from "./specials";
import { spawnParticles } from "./state";
import type { DirectionalInput, Fighter, FighterArchetype, GameState, Rng } from "./types";

interface ArchetypeProfile {
  readonly preferredMin: number;
  readonly preferredMax: number;
  readonly closeMeleeBias: number;
  readonly lowMixBias: number;
  readonly jumpInBias: number;
  readonly specialMidBias: number;
  readonly specialFarBias: number;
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
    lowMixBias: 0.25,
    jumpInBias: 0.14,
    specialMidBias: 0.2,
    specialFarBias: 0.3,
    retreatBias: 0.16,
    guardBias: 0.3,
    antiAirBias: 0.45,
    whiffPunishBias: 0.35,
    dashBias: 0.18,
    comboCancelBias: 0.35,
    decisionTicks: 20,
  },
  rushdown: {
    preferredMin: 56,
    preferredMax: 140,
    closeMeleeBias: 0.84,
    lowMixBias: 0.34,
    jumpInBias: 0.26,
    specialMidBias: 0.2,
    specialFarBias: 0.18,
    retreatBias: 0.05,
    guardBias: 0.2,
    antiAirBias: 0.28,
    whiffPunishBias: 0.3,
    dashBias: 0.48,
    comboCancelBias: 0.52,
    decisionTicks: 15,
  },
  pixie: {
    preferredMin: 56,
    preferredMax: 165,
    closeMeleeBias: 0.8,
    lowMixBias: 0.42,
    jumpInBias: 0.36,
    specialMidBias: 0.22,
    specialFarBias: 0.24,
    retreatBias: 0.22,
    guardBias: 0.16,
    antiAirBias: 0.24,
    whiffPunishBias: 0.36,
    dashBias: 0.52,
    comboCancelBias: 0.56,
    decisionTicks: 13,
  },
  zoner: {
    preferredMin: 270,
    preferredMax: 520,
    closeMeleeBias: 0.42,
    lowMixBias: 0.18,
    jumpInBias: 0.06,
    specialMidBias: 0.34,
    specialFarBias: 0.48,
    retreatBias: 0.48,
    guardBias: 0.38,
    antiAirBias: 0.56,
    whiffPunishBias: 0.28,
    dashBias: 0.08,
    comboCancelBias: 0.2,
    decisionTicks: 20,
  },
  trapper: {
    preferredMin: 210,
    preferredMax: 430,
    closeMeleeBias: 0.48,
    lowMixBias: 0.22,
    jumpInBias: 0.06,
    specialMidBias: 0.38,
    specialFarBias: 0.44,
    retreatBias: 0.4,
    guardBias: 0.36,
    antiAirBias: 0.42,
    whiffPunishBias: 0.3,
    dashBias: 0.06,
    comboCancelBias: 0.22,
    decisionTicks: 21,
  },
  grappler: {
    preferredMin: 60,
    preferredMax: 155,
    closeMeleeBias: 0.78,
    lowMixBias: 0.24,
    jumpInBias: 0.06,
    specialMidBias: 0.24,
    specialFarBias: 0.26,
    retreatBias: 0.04,
    guardBias: 0.46,
    antiAirBias: 0.35,
    whiffPunishBias: 0.34,
    dashBias: 0.14,
    comboCancelBias: 0.28,
    decisionTicks: 22,
  },
  big_body: {
    preferredMin: 95,
    preferredMax: 245,
    closeMeleeBias: 0.74,
    lowMixBias: 0.22,
    jumpInBias: 0.08,
    specialMidBias: 0.26,
    specialFarBias: 0.34,
    retreatBias: 0.1,
    guardBias: 0.36,
    antiAirBias: 0.38,
    whiffPunishBias: 0.3,
    dashBias: 0.08,
    comboCancelBias: 0.25,
    decisionTicks: 23,
  },
  footsies: {
    preferredMin: 112,
    preferredMax: 245,
    closeMeleeBias: 0.7,
    lowMixBias: 0.32,
    jumpInBias: 0.14,
    specialMidBias: 0.24,
    specialFarBias: 0.28,
    retreatBias: 0.26,
    guardBias: 0.42,
    antiAirBias: 0.52,
    whiffPunishBias: 0.62,
    dashBias: 0.24,
    comboCancelBias: 0.42,
    decisionTicks: 16,
  },
  mixup: {
    preferredMin: 72,
    preferredMax: 210,
    closeMeleeBias: 0.78,
    lowMixBias: 0.5,
    jumpInBias: 0.34,
    specialMidBias: 0.26,
    specialFarBias: 0.28,
    retreatBias: 0.12,
    guardBias: 0.24,
    antiAirBias: 0.3,
    whiffPunishBias: 0.34,
    dashBias: 0.34,
    comboCancelBias: 0.46,
    decisionTicks: 16,
  },
  bait_punish: {
    preferredMin: 125,
    preferredMax: 280,
    closeMeleeBias: 0.58,
    lowMixBias: 0.24,
    jumpInBias: 0.1,
    specialMidBias: 0.24,
    specialFarBias: 0.3,
    retreatBias: 0.24,
    guardBias: 0.56,
    antiAirBias: 0.5,
    whiffPunishBias: 0.68,
    dashBias: 0.2,
    comboCancelBias: 0.38,
    decisionTicks: 18,
  },
  frouxo: {
    preferredMin: 340,
    preferredMax: 680,
    closeMeleeBias: 0,
    lowMixBias: 0,
    jumpInBias: 0,
    specialMidBias: 0,
    specialFarBias: 0,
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
  emitSfx(state, "jump");
  spawnParticles(state, rng, ai.x, GROUND_Y, "#d6d3d1", 6, 2.8);
}

function dashAi(state: GameState, ai: Fighter, dir: number, rng: Rng, cooldown = 36): void {
  startDash(state, ai, dir >= 0 ? 1 : -1, rng, cooldown);
}

function canCastSpecial(state: Readonly<GameState>, ai: Readonly<Fighter>): boolean {
  return (
    ai.specialCooldown <= 0 &&
    countActiveSpecialProjectiles(state, ai.side) < MAX_ACTIVE_SPECIAL_PROJECTILES
  );
}

export function updateAI(
  state: GameState,
  ai: Fighter,
  target: Readonly<Fighter>,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (state.phase !== "fight" || !ai.opp) return;

  const reactRate = DIFFICULTY_REACT_RATE[state.difficulty];
  const profile = ARCHETYPE_PROFILES[ai.archetype];
  const dist = Math.abs(target.x - ai.x);
  const dir = target.x > ai.x ? 1 : -1;
  const nearCorner = ai.x < ARENA_MARGIN_X + 75 || ai.x > STAGE_WIDTH - ARENA_MARGIN_X - 75;

  if (
    !canAct(state, ai) &&
    ai.archetype !== "frouxo" &&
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
    if (canHitCancelInto(state, ai, "special") && canCastSpecial(state, ai) && dist < 220) {
      const dirChoice =
        ai.opp.id === "grande_lider" || ai.opp.id === "stalin_vargas" ? "forward" : "neutral";
      triggerAction(state, ai, "special", playerInput, rng, dirChoice);
      return;
    }
  }

  if (!canAct(state, ai)) return;

  if (
    ai.archetype !== "frouxo" &&
    ai.pressureHits >= 2 &&
    dist < 175 &&
    ai.y >= GROUND_Y &&
    ai.specialCooldown <= 0
  ) {
    const isHeavyOrCounter =
      ai.sizeClass === "large" ||
      ai.archetype === "grappler" ||
      ai.archetype === "bait_punish" ||
      ai.opp.id === "pescador_mmt";
    const reversalChance = (isHeavyOrCounter ? 0.62 : 0.22) * reactRate;
    if (rng() < reversalChance) {
      ai.pressureHits = 0;
      const revRoll = rng();
      if (ai.opp.id === "stalin_vargas") {
        if (dist < 125 && revRoll < 0.45) {
          triggerGrabAction(state, ai);
        } else {
          triggerAction(
            state,
            ai,
            "special",
            playerInput,
            rng,
            revRoll < 0.78 ? "forward" : "back",
          );
        }
      } else if (ai.opp.id === "grande_lider" || ai.opp.id === "pescador_mmt") {
        triggerAction(state, ai, "special", playerInput, rng, revRoll < 0.55 ? "back" : "forward");
      } else if (ai.opp.id === "pavanaton") {
        triggerAction(state, ai, "special", playerInput, rng, revRoll < 0.5 ? "forward" : "back");
      } else {
        triggerAction(state, ai, "special", playerInput, rng, "back");
      }
      ai.aiTimer = 20;
      return;
    }
  }

  if (ai.archetype === "frouxo") {
    ai.aiTimer--;
    if (ai.aiTimer > 0) {
      if (ai.state === "walk") {
        ai.vx = (Math.sign(ai.vx) || -dir) * ai.opp.speed * 0.92;
      }
      return;
    }

    const incomingProj = state.projectiles.find(
      (pr) => pr.owner !== ai.side && Math.abs(pr.x - ai.x) < 220,
    );

    if (incomingProj && ai.y >= GROUND_Y) {
      if (rng() < 0.65) {
        jumpAi(state, ai, (nearCorner ? dir : -dir) * ai.opp.speed * 1.15, rng);
      } else {
        ai.state = "crouch";
        ai.vx = 0;
      }
      ai.aiTimer = 14;
      return;
    }

    if (dist < 190) {
      if (nearCorner && ai.y >= GROUND_Y) {
        jumpAi(state, ai, dir * ai.opp.speed * 1.35, rng);
      } else if (rng() < 0.55) {
        ai.state = "crouch";
        ai.vx = 0;
      } else {
        ai.state = "walk";
        ai.vx = -dir * ai.opp.speed;
      }
      ai.aiTimer = 14;
      return;
    }

    if (!nearCorner) {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
      ai.aiTimer = 16;
      return;
    }

    ai.state = "crouch";
    ai.vx = 0;
    ai.aiTimer = 18;
    return;
  }

  if (ai.y < GROUND_Y - 22 && dist < 135 && ai.state === "jump" && rng() < 0.38) {
    triggerAction(state, ai, "kick", playerInput, rng);
    ai.aiTimer = 14;
    return;
  }

  const isAlreadyGuarding =
    ai.state === "crouch" || (ai.state === "walk" && ai.vx * ai.facing < -0.5);
  const approachingProj = state.projectiles.find((pr) => {
    if (pr.owner === ai.side || pr.dmg <= 0) return false;
    const approaching = (ai.x - pr.x) * pr.vx > 0 || Math.abs(pr.vx) < 0.5;
    if (!approaching) return false;
    const currDist = Math.abs(pr.x - ai.x);
    return currDist <= 215 && currDist >= 32;
  });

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
    const crossedOuter = currDist <= 195 && prevDist > 195;
    const crossedInner = currDist <= 135 && prevDist > 135;
    if (crossedOuter || crossedInner || ai.aiTimer <= 0) {
      const blockChance = Math.min(0.95, (0.56 + profile.guardBias * 0.42) * reactRate);
      if (rng() < blockChance) {
        const canJumpSafely = currDist >= 158 && !approachingProj.isSuper;
        const jumpChance =
          ai.sizeClass === "large" ? 0.16 : profile.jumpInBias >= 0.25 ? 0.42 : 0.28;
        if (canJumpSafely && rng() < jumpChance) {
          const jumpDir = profile.retreatBias > 0.35 && !nearCorner ? -dir : dir;
          jumpAi(state, ai, jumpDir * ai.opp.speed * 1.08, rng);
        } else if (approachingProj.kind === "fake_mustang" || rng() < 0.32) {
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

  ai.aiTimer--;
  if (ai.aiTimer > 0) {
    if (ai.state === "walk" && ai.dashTimer <= 0) {
      ai.vx = (Math.sign(ai.vx) || dir) * ai.opp.speed * 0.95;
    }
    return;
  }

  const targetAttackingClose =
    dist < 155 &&
    (target.state === "punch" ||
      target.state === "crouch_punch" ||
      target.state === "kick" ||
      target.state === "crouch_kick" ||
      target.state === "jump_kick");

  if (targetAttackingClose && ai.y >= GROUND_Y && rng() < profile.guardBias * reactRate) {
    if (target.state === "jump_kick") {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed * 0.4;
    } else if (target.state === "crouch_kick" || target.state === "crouch_punch") {
      ai.state = "crouch";
      ai.vx = 0;
    } else {
      ai.state = rng() < 0.5 ? "crouch" : "walk";
      ai.vx = ai.state === "walk" ? -dir * ai.opp.speed * 0.45 : 0;
    }
    ai.aiTimer = 13;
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

  const targetWhiffing =
    dist >= 115 &&
    dist < 225 &&
    (target.state === "kick" ||
      target.state === "crouch_kick" ||
      target.state === "special" ||
      target.state === "taunt") &&
    target.stateTimer >= 8;

  if (targetWhiffing && ai.y >= GROUND_Y && rng() < profile.whiffPunishBias * reactRate) {
    if (dist < 150) {
      ai.vx = dir * ai.opp.speed;
      triggerAction(state, ai, "kick", playerInput, rng);
    } else if (ai.dashCooldown <= 0 && profile.dashBias >= 0.2) {
      dashAi(state, ai, dir, rng);
    } else if (canCastSpecial(state, ai)) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed * 1.1;
    }
    ai.aiTimer = 14;
    return;
  }

  if (ai.meter >= MAX_METER && target.invuln <= 0 && dist < 540) {
    const ultimateChance = (ai.opp.id === "grande_lider" ? 0.52 : 0.34) * reactRate;
    if (rng() < ultimateChance) {
      triggerAction(state, ai, "super", playerInput, rng);
      ai.aiTimer = 28;
      return;
    }
  }

  const isBossCharger = ai.opp.id === "grande_lider" || ai.opp.id === "stalin_vargas";
  if (
    isBossCharger &&
    ai.tauntCooldown <= 0 &&
    dist > 280 &&
    ai.y >= GROUND_Y &&
    (ai.opp.id === "grande_lider" || ai.furyTimer <= 0) &&
    rng() < 0.38 * reactRate
  ) {
    triggerAction(state, ai, "taunt", playerInput, rng);
    ai.aiTimer = 36;
    return;
  }

  const roll = rng();
  const closeRange = 112 + Math.round(ai.w * 0.45);

  if (dist < closeRange) {
    if (ai.opp.id === "pescador_mmt" && target.state === "hurt" && dist < 135) {
      ai.vx = dir * ai.opp.speed;
      triggerAction(state, ai, rng() < 0.65 ? "punch" : "kick", playerInput, rng);
      ai.aiTimer = 16;
      return;
    }

    if (
      (target.state === "crouch" || target.state === "crouch_block" || target.state === "block") &&
      dist < 110 &&
      ai.y >= GROUND_Y &&
      rng() < (ai.archetype === "grappler" ? 0.5 : 0.26) * reactRate
    ) {
      if (rng() < 0.55) {
        triggerGrabAction(state, ai);
      } else {
        ai.vx = dir * ai.opp.speed;
        triggerAction(state, ai, "punch", playerInput, rng);
      }
      ai.aiTimer = 18;
      return;
    }

    if (
      ai.archetype === "grappler" &&
      canCastSpecial(state, ai) &&
      ai.y >= GROUND_Y &&
      rng() < 0.48 * reactRate
    ) {
      triggerAction(state, ai, "special", playerInput, rng, rng() < 0.5 ? "forward" : "neutral");
      ai.aiTimer = 22;
      return;
    }

    if (nearCorner && ai.y >= GROUND_Y && roll < 0.22) {
      jumpAi(state, ai, dir * ai.opp.speed * 1.25, rng);
    } else if (!nearCorner && roll < profile.retreatBias * 0.65) {
      if (ai.y >= GROUND_Y && ai.dashCooldown <= 0 && profile.retreatBias >= 0.3 && rng() < 0.45) {
        dashAi(state, ai, -dir, rng, 40);
      } else {
        ai.state = "walk";
        ai.vx = -dir * ai.opp.speed;
      }
    } else if (
      roll <
      profile.retreatBias * 0.65 + profile.closeMeleeBias * ai.opp.aggr * reactRate
    ) {
      if (ai.y >= GROUND_Y && rng() < profile.lowMixBias) {
        ai.state = "crouch";
        ai.vx = 0;
      } else {
        ai.vx = dir * ai.opp.speed * 0.7;
      }
      const heavyChance = ai.sizeClass === "large" ? 0.62 : ai.sizeClass === "small" ? 0.32 : 0.46;
      triggerAction(state, ai, rng() < heavyChance ? "kick" : "punch", playerInput, rng);
    } else if (roll < 0.88) {
      ai.state = "crouch";
      ai.vx = 0;
    } else {
      ai.state = "walk";
      ai.vx = (nearCorner ? dir : -dir) * ai.opp.speed * 0.85;
    }
    ai.aiTimer = Math.max(10, Math.round((profile.decisionTicks - 2) / reactRate));
    return;
  }

  if (dist < profile.preferredMax) {
    const canSpec = canCastSpecial(state, ai);
    if (canSpec && roll < profile.specialMidBias * reactRate) {
      const midDir =
        ai.opp.id === "grande_lider" || ai.opp.id === "stalin_vargas"
          ? rng() < 0.55
            ? "forward"
            : "neutral"
          : ai.opp.id === "pescador_mmt"
            ? rng() < 0.35
              ? "forward"
              : "neutral"
            : "neutral";
      triggerAction(state, ai, "special", playerInput, rng, midDir);
    } else if (!nearCorner && dist < profile.preferredMin && rng() < profile.retreatBias) {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
    } else if (ai.dashCooldown <= 0 && ai.y >= GROUND_Y && roll < profile.dashBias * 0.65) {
      dashAi(state, ai, dir, rng);
    } else if (
      ai.y >= GROUND_Y &&
      roll < profile.jumpInBias + 0.14 &&
      rng() < profile.jumpInBias * 1.6
    ) {
      jumpAi(state, ai, dir * ai.opp.speed * 1.15, rng);
    } else if (roll < 0.84) {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed;
    } else {
      ai.state = "crouch";
      ai.vx = 0;
    }
    ai.aiTimer = Math.max(11, Math.round(profile.decisionTicks / reactRate));
    return;
  }

  const canSpecFar = canCastSpecial(state, ai);
  if (canSpecFar && roll < profile.specialFarBias * reactRate) {
    triggerAction(state, ai, "special", playerInput, rng);
  } else if (ai.dashCooldown <= 0 && ai.y >= GROUND_Y && roll < profile.dashBias * 0.85) {
    dashAi(state, ai, dir, rng);
  } else if (roll < 0.82) {
    ai.state = "walk";
    ai.vx = dir * ai.opp.speed * 1.06;
  } else if (roll < 0.9 && ai.y >= GROUND_Y && profile.jumpInBias >= 0.2) {
    jumpAi(state, ai, dir * ai.opp.speed * 1.2, rng);
  } else if (ai.tauntCooldown <= 0 && roll >= 0.92) {
    triggerAction(state, ai, "taunt", playerInput, rng);
  } else {
    ai.state = "walk";
    ai.vx = dir * ai.opp.speed;
  }
  ai.aiTimer = Math.max(12, Math.round((profile.decisionTicks + 4) / reactRate));
}
