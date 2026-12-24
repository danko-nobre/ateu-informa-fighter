import { triggerAction } from "./actions";
import { canAct } from "./combat";
import {
  AI_JUMP_VELOCITY,
  ARENA_MARGIN_X,
  ARENA_WIDTH,
  DIFFICULTY_REACT_RATE,
  GROUND_Y,
  MAX_METER,
} from "./constants";
import { emitSfx } from "./events";
import { SIZE_CLASS_SPECS } from "./frame-data";
import { spawnParticles } from "./state";
import type { DirectionalInput, Fighter, FighterArchetype, GameState, Rng } from "./types";

interface ArchetypeAiProfile {
  readonly preferredMin: number;
  readonly preferredMax: number;
  readonly closeMeleeBias: number;
  readonly lowMixBias: number;
  readonly jumpInBias: number;
  readonly specialMidBias: number;
  readonly specialFarBias: number;
  readonly retreatBias: number;
  readonly guardBias: number;
  readonly decisionTicks: number;
}

const ARCHETYPE_PROFILES: Readonly<Record<FighterArchetype, ArchetypeAiProfile>> = {
  shoto: {
    preferredMin: 120,
    preferredMax: 280,
    closeMeleeBias: 0.65,
    lowMixBias: 0.25,
    jumpInBias: 0.14,
    specialMidBias: 0.22,
    specialFarBias: 0.34,
    retreatBias: 0.16,
    guardBias: 0.22,
    decisionTicks: 20,
  },
  rushdown: {
    preferredMin: 56,
    preferredMax: 135,
    closeMeleeBias: 0.86,
    lowMixBias: 0.34,
    jumpInBias: 0.26,
    specialMidBias: 0.12,
    specialFarBias: 0.16,
    retreatBias: 0.05,
    guardBias: 0.12,
    decisionTicks: 14,
  },
  pixie: {
    preferredMin: 56,
    preferredMax: 160,
    closeMeleeBias: 0.82,
    lowMixBias: 0.42,
    jumpInBias: 0.34,
    specialMidBias: 0.18,
    specialFarBias: 0.22,
    retreatBias: 0.2,
    guardBias: 0.08,
    decisionTicks: 12,
  },
  zoner: {
    preferredMin: 260,
    preferredMax: 520,
    closeMeleeBias: 0.42,
    lowMixBias: 0.18,
    jumpInBias: 0.08,
    specialMidBias: 0.42,
    specialFarBias: 0.56,
    retreatBias: 0.48,
    guardBias: 0.28,
    decisionTicks: 18,
  },
  trapper: {
    preferredMin: 210,
    preferredMax: 440,
    closeMeleeBias: 0.46,
    lowMixBias: 0.2,
    jumpInBias: 0.06,
    specialMidBias: 0.44,
    specialFarBias: 0.5,
    retreatBias: 0.42,
    guardBias: 0.3,
    decisionTicks: 20,
  },
  grappler: {
    preferredMin: 64,
    preferredMax: 150,
    closeMeleeBias: 0.82,
    lowMixBias: 0.22,
    jumpInBias: 0.08,
    specialMidBias: 0.28,
    specialFarBias: 0.24,
    retreatBias: 0.04,
    guardBias: 0.34,
    decisionTicks: 24,
  },
  big_body: {
    preferredMin: 95,
    preferredMax: 240,
    closeMeleeBias: 0.74,
    lowMixBias: 0.2,
    jumpInBias: 0.08,
    specialMidBias: 0.3,
    specialFarBias: 0.38,
    retreatBias: 0.1,
    guardBias: 0.28,
    decisionTicks: 24,
  },
  footsies: {
    preferredMin: 115,
    preferredMax: 250,
    closeMeleeBias: 0.68,
    lowMixBias: 0.3,
    jumpInBias: 0.14,
    specialMidBias: 0.28,
    specialFarBias: 0.32,
    retreatBias: 0.28,
    guardBias: 0.3,
    decisionTicks: 16,
  },
  mixup: {
    preferredMin: 75,
    preferredMax: 210,
    closeMeleeBias: 0.78,
    lowMixBias: 0.48,
    jumpInBias: 0.3,
    specialMidBias: 0.26,
    specialFarBias: 0.3,
    retreatBias: 0.12,
    guardBias: 0.16,
    decisionTicks: 16,
  },
  bait_punish: {
    preferredMin: 120,
    preferredMax: 280,
    closeMeleeBias: 0.56,
    lowMixBias: 0.24,
    jumpInBias: 0.1,
    specialMidBias: 0.26,
    specialFarBias: 0.32,
    retreatBias: 0.24,
    guardBias: 0.44,
    decisionTicks: 20,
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
    decisionTicks: 15,
  },
};

function aiJump(state: GameState, ai: Fighter, vx: number, rng: Rng): void {
  const jumpMult = SIZE_CLASS_SPECS[ai.sizeClass].jumpMult;
  ai.vy = AI_JUMP_VELOCITY * jumpMult;
  ai.vx = vx;
  ai.state = "jump";
  emitSfx(state, "jump");
  spawnParticles(state, rng, ai.x, GROUND_Y, "#d6d3d1", 7, 3.2);
}

export function updateAI(
  state: GameState,
  ai: Fighter,
  target: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (state.phase !== "fight" || !canAct(state, ai) || !ai.opp) return;

  const reactRate = DIFFICULTY_REACT_RATE[state.difficulty];
  const profile = ARCHETYPE_PROFILES[ai.archetype];
  const dist = Math.abs(ai.x - target.x);
  const dir = target.x > ai.x ? 1 : -1;

  if (ai.archetype === "frouxo") {
    ai.aiTimer--;
    if (ai.aiTimer > 0) {
      if (ai.state === "walk") {
        const sign = Math.sign(ai.vx) || -dir;
        ai.vx = sign * ai.opp.speed;
      }
      return;
    }

    const nearCorner = ai.x < ARENA_MARGIN_X + 75 || ai.x > ARENA_WIDTH - ARENA_MARGIN_X - 75;
    const incomingThreat = state.projectiles.some(
      (pr) => pr.owner === target.side && Math.abs(pr.x - ai.x) < 220,
    );
    if (incomingThreat) {
      if (ai.y >= GROUND_Y && rng() < 0.65) {
        aiJump(state, ai, -dir * ai.opp.speed, rng);
      } else {
        ai.state = "crouch";
        ai.vx = -dir * 0.8;
      }
      ai.aiTimer = 14;
      return;
    }

    if (dist < 190) {
      if (nearCorner && ai.y >= GROUND_Y) {
        aiJump(state, ai, dir * (ai.opp.speed + 2.2), rng);
      } else if (ai.y >= GROUND_Y && rng() < 0.45) {
        aiJump(state, ai, -dir * (ai.opp.speed + 1.2), rng);
      } else if (rng() < 0.45) {
        ai.state = "crouch";
        ai.vx = -dir * 0.8;
      } else {
        ai.state = "walk";
        ai.vx = -dir * ai.opp.speed;
      }
      ai.aiTimer = 14;
      return;
    }

    if (dist < 360 && !nearCorner) {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
      ai.aiTimer = 16;
      return;
    }

    if (ai.tauntCooldown <= 0 && rng() < 0.32) {
      triggerAction(state, ai, "taunt", playerInput, rng);
    } else {
      ai.state = rng() < 0.55 ? "crouch" : "idle";
      ai.vx = 0;
    }
    ai.aiTimer = 20;
    return;
  }

  if (ai.opp.id === "grande_lider" && state.tick % 10 === 0) {
    ai.meter = Math.min(MAX_METER, ai.meter + 1);
  }

  if (
    ai.opp.id === "stalin_vargas" &&
    ai.tauntCooldown <= 0 &&
    ai.furyTimer <= 0 &&
    dist > 220 &&
    rng() < 0.05
  ) {
    triggerAction(state, ai, "taunt", playerInput, rng);
    ai.aiTimer = 34;
    return;
  }

  if (ai.opp.id === "grande_lider" && ai.tauntCooldown <= 0 && dist > 250 && rng() < 0.045) {
    triggerAction(state, ai, "taunt", playerInput, rng);
    ai.aiTimer = 30;
    return;
  }

  if (ai.y < GROUND_Y - 22 && dist < 135 && ai.state === "jump" && rng() < 0.35) {
    triggerAction(state, ai, "kick", playerInput, rng);
    ai.aiTimer = 14;
    return;
  }

  ai.aiTimer--;
  if (ai.aiTimer > 0) {
    if (ai.state === "walk") {
      const sign = Math.sign(ai.vx) || dir;
      ai.vx = sign * ai.opp.speed * 0.88;
    }
    return;
  }

  const threat = state.projectiles.find(
    (pr) => pr.owner === target.side && Math.abs(pr.x - ai.x) < 180,
  );
  if (threat && rng() < (0.36 + profile.guardBias * 0.5) * reactRate) {
    if (ai.y >= GROUND_Y && rng() < (ai.sizeClass === "large" ? 0.28 : 0.58)) {
      const jumpVx = profile.retreatBias > 0.35 ? -dir * ai.opp.speed : dir * (ai.opp.speed + 1);
      aiJump(state, ai, jumpVx, rng);
    } else {
      ai.state = "crouch";
      ai.vx = -dir * 0.8;
    }
    ai.aiTimer = 16;
    return;
  }

  const ultimateChance = ai.opp.id === "grande_lider" ? 0.72 * reactRate : 0.38 * reactRate;
  if (ai.meter >= MAX_METER && dist < 560 && rng() < ultimateChance) {
    triggerAction(state, ai, "super", playerInput, rng);
    ai.aiTimer = ai.opp.id === "grande_lider" ? 20 : 30;
    return;
  }

  const closeRange = 112 + Math.round(ai.w * 0.45);
  const roll = rng();

  if (dist < closeRange) {
    if (roll < profile.retreatBias * 0.75) {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
    } else if (
      roll <
      profile.retreatBias * 0.75 + profile.closeMeleeBias * ai.opp.aggr * reactRate
    ) {
      const wantLow = rng() < profile.lowMixBias;
      if (wantLow) {
        ai.state = "crouch";
      }
      const heavyChance = ai.sizeClass === "large" ? 0.62 : ai.sizeClass === "small" ? 0.3 : 0.45;
      triggerAction(state, ai, rng() < heavyChance ? "kick" : "punch", playerInput, rng);
    } else if (roll < 0.88) {
      ai.state = "crouch";
      ai.vx = -dir * 0.8;
    } else {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
    }
    ai.aiTimer = Math.max(9, Math.round((profile.decisionTicks - 2) / reactRate));
    return;
  }

  if (dist < profile.preferredMax) {
    if (roll < profile.specialMidBias * reactRate && ai.specialCooldown <= 0) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else if (dist < profile.preferredMin && rng() < profile.retreatBias) {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
    } else if (roll < profile.specialMidBias * reactRate + profile.jumpInBias && ai.y >= GROUND_Y) {
      aiJump(state, ai, dir * (ai.opp.speed + 1.4), rng);
    } else if (roll < 0.82) {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed;
    } else {
      ai.state = "crouch";
      ai.vx = -dir * 0.6;
    }
    ai.aiTimer = Math.max(10, Math.round(profile.decisionTicks / reactRate));
    return;
  }

  if (roll < profile.specialFarBias * reactRate && ai.specialCooldown <= 0) {
    triggerAction(state, ai, "special", playerInput, rng);
  } else if (roll < 0.82) {
    ai.state = "walk";
    ai.vx = dir * ai.opp.speed * 1.08;
  } else if (roll < 0.9 && ai.y >= GROUND_Y && profile.jumpInBias >= 0.2) {
    aiJump(state, ai, dir * (ai.opp.speed + 1.6), rng);
  } else if (ai.tauntCooldown <= 0) {
    triggerAction(state, ai, "taunt", playerInput, rng);
  } else {
    ai.state = "walk";
    ai.vx = dir * ai.opp.speed;
  }
  ai.aiTimer = Math.max(12, Math.round((profile.decisionTicks + 4) / reactRate));
}
