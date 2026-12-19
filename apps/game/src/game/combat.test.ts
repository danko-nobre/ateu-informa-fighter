import { describe, expect, it } from "vitest";
import { applyDamage } from "./combat";
import { startMatch } from "./match";
import { createGameState } from "./state";
import { stepGame } from "./step";
import type { DirectionalInput, GameState } from "./types";

const NEUTRAL_INPUT: DirectionalInput = { left: false, right: false, up: false, down: false };
const FIXED_RNG = () => 0.5;

function createFightState(oppIdx = 0): GameState {
  const state = createGameState();
  startMatch(state, "quick", oppIdx);
  state.phase = "fight";
  state.p1.state = "idle";
  state.p2.state = "idle";
  state.events.length = 0;
  return state;
}

describe("combat rules", () => {
  it("applies full damage and stun on an unblocked hit", () => {
    const state = createFightState();
    const before = state.p2.hp;
    applyDamage(state, state.p1, state.p2, 10, 4, 0, false, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(before - state.p2.hp).toBe(10);
    expect(state.p2.state).toBe("hurt");
  });

  it("blocks mid attacks when holding back and takes 18% chip damage", () => {
    const state = createFightState();
    const before = state.p1.hp;
    const holdingBack: DirectionalInput = { left: true, right: false, up: false, down: false };
    applyDamage(state, state.p2, state.p1, 20, 4, 0, false, false, holdingBack, FIXED_RNG);
    expect(before - state.p1.hp).toBe(4);
    expect(state.p1.state).toBe("block");
  });

  it("hits through standing block with a low attack", () => {
    const state = createFightState();
    const before = state.p1.hp;
    const holdingBack: DirectionalInput = { left: true, right: false, up: false, down: false };
    applyDamage(state, state.p2, state.p1, 20, 4, 0, false, true, holdingBack, FIXED_RNG);
    expect(before - state.p1.hp).toBe(20);
    expect(state.p1.state).toBe("hurt");
  });

  it("blocks low attacks when holding down + back", () => {
    const state = createFightState();
    const before = state.p1.hp;
    const crouchBack: DirectionalInput = { left: true, right: false, up: false, down: true };
    applyDamage(state, state.p2, state.p1, 20, 4, 0, false, true, crouchBack, FIXED_RNG);
    expect(before - state.p1.hp).toBe(4);
    expect(state.p1.state).toBe("crouch_block");
  });

  it("never knocks out from chip damage", () => {
    const state = createFightState();
    state.p1.hp = 2;
    const holdingBack: DirectionalInput = { left: true, right: false, up: false, down: false };
    applyDamage(state, state.p2, state.p1, 50, 4, 0, true, false, holdingBack, FIXED_RNG);
    expect(state.p1.hp).toBe(1);
  });

  it("ignores damage while defender is invulnerable", () => {
    const state = createFightState();
    state.p2.invuln = 10;
    const before = state.p2.hp;
    applyDamage(state, state.p1, state.p2, 30, 4, 0, true, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.hp).toBe(before);
  });

  it("triggers K.O. and awards round win when health reaches zero", () => {
    const state = createFightState();
    state.p2.hp = 5;
    applyDamage(state, state.p1, state.p2, 10, 4, 0, true, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.hp).toBe(0);
    expect(state.p2.state).toBe("ko");
    expect(state.phase).toBe("round_end");
    expect(state.p1Wins).toBe(1);
    expect(state.announcerText).toBe("K.O.!!");
  });

  it("triggers Capitao Burnout W.O. cutscene when dropping below 65% HP", () => {
    const state = createFightState(4);
    const thresholdDamage = Math.ceil(state.p2.maxHp * 0.4);
    applyDamage(
      state,
      state.p1,
      state.p2,
      thresholdDamage,
      4,
      0,
      true,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
    );
    expect(state.burnoutWOTriggered).toBe(true);
    expect(state.phase).toBe("wo_cutscene");
    expect(state.cameoLider).not.toBeNull();
  });

  it("advances deterministically by tick in stepGame", () => {
    const state = createFightState();
    const startX = state.p1.x;
    const walkRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    for (let i = 0; i < 10; i++) {
      stepGame(state, walkRight, FIXED_RNG);
    }
    expect(state.tick).toBe(10);
    expect(state.p1.x).toBeGreaterThan(startX);
  });
});
