import { triggerAction } from "./actions";
import { canAct } from "./combat";
import { AI_JUMP_VELOCITY, DIFFICULTY_REACT_RATE, GROUND_Y, MAX_METER } from "./constants";
import { emitSfx } from "./events";
import { spawnParticles } from "./state";
import type { DirectionalInput, Fighter, GameState, Rng } from "./types";

export function updateAI(
  state: GameState,
  ai: Fighter,
  target: Fighter,
  playerInput: Readonly<DirectionalInput>,
  rng: Rng,
): void {
  if (state.phase !== "fight" || !canAct(state, ai) || !ai.opp) return;

  const reactRate = DIFFICULTY_REACT_RATE[state.difficulty];
  const dist = Math.abs(ai.x - target.x);
  const dir = target.x > ai.x ? 1 : -1;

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

  ai.aiTimer--;
  if (ai.aiTimer > 0) {
    if (ai.state === "walk") ai.vx = dir * ai.opp.speed * 0.85;
    return;
  }

  const threat = state.projectiles.find(
    (pr) => pr.owner === target.side && Math.abs(pr.x - ai.x) < 175,
  );
  if (threat && rng() < 0.45 * reactRate) {
    if (ai.y >= GROUND_Y && rng() < 0.55) {
      ai.vy = AI_JUMP_VELOCITY;
      ai.state = "jump";
      emitSfx(state, "jump");
      spawnParticles(state, rng, ai.x, GROUND_Y, "#d6d3d1", 7, 3.2);
    } else {
      ai.state = "crouch";
      ai.vx = -dir * 0.8;
    }
    ai.aiTimer = 16;
    return;
  }

  const ultimateChance = ai.opp.id === "grande_lider" ? 0.72 * reactRate : 0.35 * reactRate;
  if (ai.meter >= MAX_METER && dist < 560 && rng() < ultimateChance) {
    triggerAction(state, ai, "super", playerInput, rng);
    ai.aiTimer = ai.opp.id === "grande_lider" ? 20 : 30;
    return;
  }

  const roll = rng();
  if (dist < 120) {
    if (roll < 0.38 * ai.opp.aggr * reactRate) triggerAction(state, ai, "punch", playerInput, rng);
    else if (roll < 0.68 * ai.opp.aggr * reactRate)
      triggerAction(state, ai, "kick", playerInput, rng);
    else if (roll < 0.82) {
      ai.state = "crouch";
      ai.vx = -dir * 0.8;
    } else {
      ai.state = "walk";
      ai.vx = -dir * ai.opp.speed;
    }
    ai.aiTimer = Math.max(10, Math.round(22 / reactRate));
  } else if (dist < 370) {
    if (roll < 0.24 * reactRate && ai.specialCooldown <= 0) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else if (roll < 0.72) {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed;
    } else if (roll < 0.85 && ai.y >= GROUND_Y) {
      ai.vy = AI_JUMP_VELOCITY;
      ai.vx = dir * (ai.opp.speed + 1.2);
      ai.state = "jump";
      emitSfx(state, "jump");
      spawnParticles(state, rng, ai.x, GROUND_Y, "#d6d3d1", 7, 3.2);
    } else {
      ai.state = "idle";
      ai.vx = 0;
    }
    ai.aiTimer = Math.max(12, Math.round(24 / reactRate));
  } else {
    if (roll < 0.36 * reactRate && ai.specialCooldown <= 0) {
      triggerAction(state, ai, "special", playerInput, rng);
    } else if (roll < 0.84) {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed * 1.05;
    } else if (ai.tauntCooldown <= 0) {
      triggerAction(state, ai, "taunt", playerInput, rng);
    } else {
      ai.state = "walk";
      ai.vx = dir * ai.opp.speed;
    }
    ai.aiTimer = Math.max(14, Math.round(28 / reactRate));
  }
}
