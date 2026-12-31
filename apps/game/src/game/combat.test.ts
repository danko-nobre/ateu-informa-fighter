import { describe, expect, it } from "vitest";
import { triggerAction } from "./actions";
import { applyDamage, handleScreenCrackQteInput } from "./combat";
import {
  ARENA_MARGIN_X,
  EX_METER_COST,
  GROUND_Y,
  INITIAL_CAMERA_X,
  MAX_CAMERA_X,
  MAX_FIGHTER_SEPARATION,
  MAX_METER,
  OPPONENT_START_X,
  PLAYER_START_X,
  PLAYER_WALK_SPEED,
  QTE_INVERTED_TICKS,
  SPECIAL_STARTUP_TICKS,
  STAGE_WIDTH,
  SUPER_CLASH_REFUND_METER,
} from "./constants";
import {
  boxesOverlap,
  getFighterHurtbox,
  getFighterMeleeSpec,
  getMeleeHitbox,
  SIZE_CLASS_SPECS,
} from "./frame-data";
import { finishMatch, resetTrainingPositions, startMatch, startRound } from "./match";
import { startDash } from "./physics";
import { ARCADE_CHAPTERS, getOpponentIndexById, OPPONENTS } from "./roster";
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

  it("stops the winner from sliding when K.O. happens while holding movement", () => {
    const state = createFightState();
    const walkRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    state.p1.vx = PLAYER_WALK_SPEED;
    state.p2.hp = 5;
    applyDamage(state, state.p1, state.p2, 10, 4, 0, true, false, walkRight, FIXED_RNG);
    const xAtKo = state.p1.x;
    expect(state.p1.vx).toBe(0);
    for (let i = 0; i < 40; i++) {
      stepGame(state, walkRight, FIXED_RNG);
    }
    expect(state.p1.x).toBe(xAtKo);
  });

  it("stops movement on Time Over and awards the round to the fighter with more HP", () => {
    const state = createFightState();
    const walkRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    state.p1.vx = PLAYER_WALK_SPEED;
    state.p2.hp = 20;
    state.roundTime = 1;
    state.roundTimeAcc = 59;
    stepGame(state, walkRight, FIXED_RNG);
    expect(state.phase).toBe("round_end");
    expect(state.announcerText).toBe("TIME OVER!");
    expect(state.p1Wins).toBe(1);
    expect(state.p1.vx).toBe(0);
  });

  it("triggers Capitao Burnout W.O. cutscene in Arcade when dropping below 65% HP", () => {
    const state = createGameState();
    startMatch(state, "arcade", getOpponentIndexById("capitao_burnout"));
    state.phase = "fight";
    state.p1.state = "idle";
    state.p2.state = "idle";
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

  it("resolves Screen Crack QTE on 4 inputs and punishes failure with inverted controls", () => {
    const liderIdx = getOpponentIndexById("grande_lider");
    const successState = createFightState(liderIdx);
    successState.screenCrack = {
      owner: "p2",
      targetSide: "p1",
      timer: 300,
      qteTimer: 95,
      qteHits: 0,
      qteNeeded: 4,
      resolved: false,
      invertedTimer: 0,
    };
    const oppHpBefore = successState.p2.hp;
    for (let i = 0; i < 4; i++) {
      expect(handleScreenCrackQteInput(successState, NEUTRAL_INPUT, FIXED_RNG)).toBe(true);
    }
    expect(successState.screenCrack?.resolved).toBe(true);
    expect(successState.p2.hp).toBeLessThan(oppHpBefore);

    const failState = createFightState(liderIdx);
    failState.screenCrack = {
      owner: "p2",
      targetSide: "p1",
      timer: 300,
      qteTimer: 1,
      qteHits: 0,
      qteNeeded: 4,
      resolved: false,
      invertedTimer: 0,
    };
    const p1HpBefore = failState.p1.hp;
    stepGame(failState, NEUTRAL_INPUT, FIXED_RNG);
    expect(failState.screenCrack?.resolved).toBe(true);
    expect(failState.screenCrack?.invertedTimer).toBe(QTE_INVERTED_TICKS - 1);
    expect(failState.p1.hp).toBeLessThan(p1HpBefore);
  });

  it("resolves Pedro super cut-in and spawns 3 ban projectiles deterministically", () => {
    const state = createFightState();
    state.p1.meter = MAX_METER;
    triggerAction(state, state.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin).not.toBeNull();
    for (let i = 0; i < 80; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.superCutin).toBeNull();
    expect(state.projectiles.some((pr) => pr.kind === "ban")).toBe(true);
  });

  it("triggers Velho Fascista Morto smoke trap, U detonation, and conspiracy web ultimate", () => {
    const state = createFightState(getOpponentIndexById("velho_fascista"));
    expect(state.p2.fighterId).toBe("velho_fascista");
    triggerAction(state, state.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles.some((pr) => pr.kind === "pipe_smoke" && pr.smokeTrap)).toBe(true);

    const smoke = state.projectiles.find((pr) => pr.smokeTrap);
    if (smoke) state.p1.x = smoke.x + 20;
    const hpBefore = state.p1.hp;
    state.p2.state = "idle";
    state.p2.uniqueCooldown = 0;
    triggerAction(state, state.p2, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.hp).toBeLessThan(hpBefore);

    state.hitstop = 0;
    state.projectiles.length = 0;
    state.p2.state = "idle";
    state.p2.meter = MAX_METER;
    triggerAction(state, state.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.payload.kind).toBe("velho_fascista_super");
    for (let i = 0; i < 65; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.superCutin).toBeNull();
    expect(state.conspiracyWeb).not.toBeNull();
    expect(state.conspiracyWeb?.tendrils.length).toBe(3);
  });

  it("triggers Nando & Teen mustang special, U overhead hop, and double-pass Mustang ultimate", () => {
    const state = createFightState(getOpponentIndexById("nando_duo"));
    expect(state.p2.fighterId).toBe("nando_duo");
    triggerAction(state, state.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles.some((pr) => pr.kind === "fake_mustang")).toBe(true);

    state.projectiles.length = 0;
    state.p2.state = "idle";
    state.p2.uniqueCooldown = 0;
    triggerAction(state, state.p2, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.state).toBe("unique");
    expect(getFighterMeleeSpec(state.p2, "unique")?.isOverhead).toBe(true);
    expect(state.p2.vy).toBeLessThan(0);

    state.projectiles.length = 0;
    state.scheduled.length = 0;
    state.p2.state = "idle";
    state.p2.y = GROUND_Y;
    state.p2.vy = 0;
    state.p2.meter = MAX_METER;
    triggerAction(state, state.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.payload.kind).toBe("nando_duo_super");
    let sawMustang = false;
    for (let i = 0; i < 110; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
      if (state.projectiles.some((pr) => pr.kind === "fake_mustang")) sawMustang = true;
    }
    expect(state.superCutin).toBeNull();
    expect(sawMustang).toBe(true);
  });

  it("differentiates all non-spam kits, active parries (U), and unique ultimates", () => {
    const krupskaia = createFightState(getOpponentIndexById("krupskaia"));
    triggerAction(krupskaia, krupskaia.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS + 4; i++)
      stepGame(krupskaia, NEUTRAL_INPUT, FIXED_RNG);
    expect(krupskaia.projectiles.some((pr) => pr.kind === "mega_wave")).toBe(true);
    krupskaia.projectiles.length = 0;
    krupskaia.p2.state = "idle";
    krupskaia.p2.meter = MAX_METER;
    triggerAction(krupskaia, krupskaia.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(krupskaia.superCutin?.payload.kind).toBe("cancel_thread");
    let sawMegaBeam = false;
    for (let i = 0; i < 85; i++) {
      stepGame(krupskaia, NEUTRAL_INPUT, FIXED_RNG);
      if (krupskaia.projectiles.some((pr) => pr.kind === "mega_wave" && pr.isSuper))
        sawMegaBeam = true;
    }
    expect(sawMegaBeam).toBe(true);

    const stalin = createFightState(getOpponentIndexById("stalin_kawaii"));
    triggerAction(stalin, stalin.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(stalin, NEUTRAL_INPUT, FIXED_RNG);
    expect(stalin.projectiles.some((pr) => pr.kind === "rgb_keyboard" && pr.boomerang)).toBe(true);
    stalin.p2.state = "idle";
    stalin.p2.meter = MAX_METER;
    triggerAction(stalin, stalin.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(stalin.superCutin?.payload.kind).toBe("stalin_kawaii_super");

    const pav = createFightState(getOpponentIndexById("pavanaton"));
    triggerAction(pav, pav.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(pav, NEUTRAL_INPUT, FIXED_RNG);
    expect(
      pav.projectiles.some((pr) => pr.kind === "golden_coin" && (pr.bouncesLeft ?? 0) > 0),
    ).toBe(true);
    pav.p2.state = "idle";
    pav.p2.meter = MAX_METER;
    triggerAction(pav, pav.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < 65; i++) stepGame(pav, NEUTRAL_INPUT, FIXED_RNG);
    expect(pav.shockwaves.length).toBeGreaterThan(0);

    const reels = createFightState(getOpponentIndexById("deputado_reels"));
    triggerAction(reels, reels.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(reels, NEUTRAL_INPUT, FIXED_RNG);
    expect(reels.projectiles.some((pr) => pr.kind === "poop")).toBe(true);
    reels.p2.state = "idle";
    reels.p2.meter = MAX_METER;
    triggerAction(reels, reels.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(reels.superCutin?.payload.kind).toBe("deputado_reels_super");
    for (let i = 0; i < 65; i++) stepGame(reels, NEUTRAL_INPUT, FIXED_RNG);
    expect(reels.podiumRant).not.toBeNull();
    expect(reels.telegraphs.length + reels.projectiles.length).toBeGreaterThan(0);

    const brasao = createFightState(getOpponentIndexById("brasao_armas"));
    const hpBefore = brasao.p2.hp;
    brasao.p2.uniqueCooldown = 0;
    triggerAction(brasao, brasao.p2, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(brasao.p2.state).toBe("counter_stance");
    applyDamage(brasao, brasao.p1, brasao.p2, 12, 6, 0, true, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(brasao.p2.hp).toBe(hpBefore);
    expect(brasao.p2.counterTriggered).toBe(true);

    brasao.hitstop = 0;
    brasao.p2.state = "idle";
    brasao.p2.specialCooldown = 0;
    triggerAction(brasao, brasao.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(brasao, NEUTRAL_INPUT, FIXED_RNG);
    expect(brasao.projectiles.some((pr) => pr.kind === "templar_tome")).toBe(true);

    brasao.p2.state = "idle";
    brasao.p2.hp = 60;
    brasao.p2.meter = MAX_METER;
    triggerAction(brasao, brasao.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(brasao.superCutin?.payload.kind).toBe("brasao_history");
    for (let i = 0; i < 65; i++) stepGame(brasao, NEUTRAL_INPUT, FIXED_RNG);
    expect(brasao.historyRewrite).not.toBeNull();
    expect(brasao.p2.hp).toBeGreaterThan(60);

    const crepe = createFightState(getOpponentIndexById("crepe"));
    triggerAction(crepe, crepe.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(crepe, NEUTRAL_INPUT, FIXED_RNG);
    expect(crepe.projectiles.some((pr) => pr.kind === "crepe_scroll")).toBe(true);
    crepe.p2.state = "idle";
    crepe.p2.meter = MAX_METER;
    triggerAction(crepe, crepe.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(crepe.superCutin?.payload.kind).toBe("crepe_super");
    for (let i = 0; i < 65; i++) stepGame(crepe, NEUTRAL_INPUT, FIXED_RNG);
    expect(crepe.vortex).not.toBeNull();

    const gaiofato = createFightState(getOpponentIndexById("gaiofato"));
    triggerAction(gaiofato, gaiofato.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(gaiofato, NEUTRAL_INPUT, FIXED_RNG);
    expect(gaiofato.projectiles.some((pr) => pr.kind === "shock_bolt")).toBe(true);
    gaiofato.p2.state = "idle";
    gaiofato.p2.meter = MAX_METER;
    triggerAction(gaiofato, gaiofato.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(gaiofato.superCutin?.payload.kind).toBe("gaiofato_super");
    for (let i = 0; i < 85; i++) stepGame(gaiofato, NEUTRAL_INPUT, FIXED_RNG);
    expect(gaiofato.telegraphs.length + gaiofato.projectiles.length).toBeGreaterThan(0);

    const pescador = createFightState(getOpponentIndexById("pescador_mmt"));
    triggerAction(pescador, pescador.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(pescador, NEUTRAL_INPUT, FIXED_RNG);
    expect(pescador.projectiles.some((pr) => pr.kind === "scorpion_hook")).toBe(true);
    pescador.p2.state = "idle";
    pescador.p2.uniqueCooldown = 0;
    triggerAction(pescador, pescador.p2, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(pescador.projectiles.some((pr) => pr.kind === "bobber_trap")).toBe(true);
    pescador.p2.state = "idle";
    pescador.p2.meter = MAX_METER;
    triggerAction(pescador, pescador.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(pescador.superCutin?.payload.kind).toBe("pescador_super");
    for (let i = 0; i < 85; i++) stepGame(pescador, NEUTRAL_INPUT, FIXED_RNG);
    expect(pescador.tideTimer).toBeGreaterThan(0);

    const chimarrao = createFightState(getOpponentIndexById("chimarrao"));
    triggerAction(chimarrao, chimarrao.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(chimarrao, NEUTRAL_INPUT, FIXED_RNG);
    expect(chimarrao.projectiles.some((pr) => pr.kind === "mate_splash" && pr.matePuddle)).toBe(
      true,
    );
    chimarrao.p2.state = "idle";
    chimarrao.p2.meter = MAX_METER;
    triggerAction(chimarrao, chimarrao.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(chimarrao.superCutin?.payload.kind).toBe("chimarrao_super");
    for (let i = 0; i < 85; i++) stepGame(chimarrao, NEUTRAL_INPUT, FIXED_RNG);
    expect(chimarrao.shockwaves.length + chimarrao.projectiles.length).toBeGreaterThan(0);
  });

  it("blocks Pedro special and ultimate immediately while Grande Lider screen crack is active", () => {
    const state = createFightState(getOpponentIndexById("grande_lider"));
    state.p2.meter = MAX_METER;
    triggerAction(state, state.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.payload.kind).toBe("lider_crack");
    for (let i = 0; i < 60; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.screenCrack).not.toBeNull();
    expect(state.screenCrack?.invertedTimer).toBeGreaterThan(0);

    state.p1.state = "idle";
    state.p1.meter = MAX_METER;
    state.projectiles.length = 0;
    triggerAction(state, state.p1, "special", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles.length).toBe(0);

    triggerAction(state, state.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin).toBeNull();
    expect(state.p1.meter).toBe(MAX_METER);
  });

  it("maps the 4 arcade chapters to every opponent in story order", () => {
    const flattened = ARCADE_CHAPTERS.flatMap((c) => c.opponentIds);
    expect(flattened).toEqual(OPPONENTS.map((o) => o.id));
  });

  it("calibrates hurtboxes, frame data, damage and chip ratios by size class", () => {
    const smallState = createFightState(getOpponentIndexById("stalin_kawaii"));
    const largeState = createFightState(getOpponentIndexById("stalin_vargas"));

    expect(smallState.p2.w).toBeLessThan(largeState.p2.w);
    expect(smallState.p2.h).toBeLessThan(largeState.p2.h);

    const smallKick = getFighterMeleeSpec(smallState.p2, "kick");
    const largeKick = getFighterMeleeSpec(largeState.p2, "kick");
    expect(smallKick).not.toBeNull();
    expect(largeKick).not.toBeNull();
    if (smallKick && largeKick) {
      expect(smallKick.activeStart).toBeLessThan(largeKick.activeStart);
      expect(smallKick.duration).toBeLessThan(largeKick.duration);
      expect(smallKick.damage).toBeLessThan(largeKick.damage);
      expect(smallKick.reach).toBeLessThan(largeKick.reach);
    }

    expect(SIZE_CLASS_SPECS.small.chipRatio).toBeGreaterThan(SIZE_CLASS_SPECS.medium.chipRatio);
  });

  it("carries forward lunge momentum, allows hit-cancel chains, and spawns hit bursts", () => {
    const state = createFightState(0);
    const holdRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    state.p1.x = 300;
    state.p2.x = 390;

    triggerAction(state, state.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < 6; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.p1.hasHit).toBe(true);
    expect(state.hitBursts.length).toBeGreaterThan(0);

    triggerAction(state, state.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.state).toBe("punch_2");
    expect(state.p1.vx).toBeGreaterThan(2);

    for (let i = 0; i < 7; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    triggerAction(state, state.p1, "kick", holdRight, FIXED_RNG);
    expect(state.p1.state).toBe("punch_3");

    state.p1.state = "punch_2";
    state.p1.hasHit = true;
    state.p1.chainCount = 2;
    triggerAction(state, state.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.state).toBe("overhead");

    state.p1.state = "dash_forward";
    state.p1.y = GROUND_Y;
    state.p1.vx = 10;
    triggerAction(state, state.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.state).toBe("dash_punch");

    state.p1.state = "dash_forward";
    state.p1.y = GROUND_Y;
    state.p1.vx = 10;
    triggerAction(state, state.p1, "kick", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.state).toBe("dash_kick");
  });

  it("triggers forward and backward dash micro-hops for both player and enemies", () => {
    const state = createFightState(0);
    const holdRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    const holdLeft: DirectionalInput = { left: true, right: false, up: false, down: false };

    stepGame(state, holdRight, FIXED_RNG);
    stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    stepGame(state, holdRight, FIXED_RNG);
    expect(state.p1.dashTimer).toBeGreaterThan(0);
    expect(state.p1.vx).toBeGreaterThan(PLAYER_WALK_SPEED * 1.5);
    expect(state.p1.vy).toBeLessThan(0);
    expect(state.p1.state).toBe("dash_forward");

    const backState = createFightState(0);
    stepGame(backState, holdLeft, FIXED_RNG);
    stepGame(backState, NEUTRAL_INPUT, FIXED_RNG);
    stepGame(backState, holdLeft, FIXED_RNG);
    expect(backState.p1.dashTimer).toBeGreaterThan(0);
    expect(backState.p1.invuln).toBeGreaterThan(0);
    expect(backState.p1.vx).toBeLessThan(-PLAYER_WALK_SPEED * 1.5);
    expect(backState.p1.vy).toBeLessThan(0);
    expect(backState.p1.state).toBe("dash_back");

    const enemyState = createFightState(0);
    startDash(enemyState, enemyState.p2, -1, FIXED_RNG, 36);
    expect(enemyState.p2.dashTimer).toBeGreaterThan(0);
    expect(enemyState.p2.vy).toBeLessThan(0);
    expect(enemyState.p2.state).toBe("dash_forward");
  });

  it("reacts to incoming Pedro Ivo rant projectile even while aiTimer is active", () => {
    const state = createFightState(getOpponentIndexById("tijolo"));
    state.difficulty = "normal";
    state.p1.x = 260;
    state.p2.x = 640;
    state.p2.aiTimer = 20;
    state.p2.state = "walk";
    state.p2.vx = -(state.p2.opp?.speed ?? 4);

    triggerAction(state, state.p1, "special", NEUTRAL_INPUT, () => 0.45);
    let defendedOrJumped = false;
    for (let t = 0; t < 45; t++) {
      stepGame(state, NEUTRAL_INPUT, () => 0.45);
      const nextState: string = state.p2.state;
      if (nextState === "block" || nextState === "crouch_block" || nextState === "jump") {
        defendedOrJumped = true;
        break;
      }
    }
    expect(defendedOrJumped).toBe(true);
  });

  it("spawns hit bursts and DEFENDEU text on the defender even for full-screen attacks", () => {
    const state = createFightState();
    state.p1.x = 90;
    state.p2.x = 880;
    const holdingBack: DirectionalInput = { left: true, right: false, up: false, down: false };
    applyDamage(state, state.p2, state.p1, 14, 7.8, 0, false, false, holdingBack, FIXED_RNG, {
      x: 112,
      y: state.p1.y - 90,
    });
    expect(state.hitBursts).toHaveLength(1);
    expect(state.hitBursts[0]?.x).toBeGreaterThanOrEqual(state.p1.x - state.p1.w * 0.5);
    expect(state.hitBursts[0]?.x).toBeLessThanOrEqual(state.p1.x + state.p1.w * 0.5);
    const guardText = state.floatingTexts.find((ft) => ft.text.startsWith("DEFENDEU!"));
    expect(guardText).toBeDefined();
    expect(guardText?.text).toContain("-");
    expect(guardText?.x).toBe(state.p1.x);

    const hitState = createFightState();
    applyDamage(
      hitState,
      hitState.p1,
      hitState.p2,
      14,
      4,
      0,
      false,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
    );
    expect(hitState.floatingTexts.some((ft) => ft.text === "-14")).toBe(true);
  });

  it("triggers Grande Lider chapter cameos only on hard difficulty with telegraphed attacks", () => {
    const normalOlavismo = createFightState(getOpponentIndexById("velho_fascista"));
    normalOlavismo.difficulty = "normal";
    normalOlavismo.fightElapsed = 189;
    stepGame(normalOlavismo, NEUTRAL_INPUT, () => 0.1);
    expect(normalOlavismo.telegraphs).toHaveLength(0);
    expect(normalOlavismo.speechBubbles.some((b) => b.target === "cameo")).toBe(false);

    const olavismo = createFightState(getOpponentIndexById("velho_fascista"));
    olavismo.difficulty = "hard";
    olavismo.fightElapsed = 189;
    stepGame(olavismo, NEUTRAL_INPUT, () => 0.1);
    expect(olavismo.cameoLider).toBeNull();
    expect(olavismo.telegraphs).toHaveLength(1);
    expect(olavismo.telegraphs[0]?.startY).toBeLessThan(olavismo.telegraphs[0]?.targetY ?? 0);
    expect(olavismo.projectiles.some((pr) => pr.kind === "backstab_knife")).toBe(false);
    expect(olavismo.speechBubbles.some((b) => b.target === "cameo")).toBe(true);
    for (let i = 0; i < 48; i++) stepGame(olavismo, NEUTRAL_INPUT, () => 0.9);
    const knife = olavismo.projectiles.find((pr) => pr.kind === "backstab_knife");
    expect(knife).toBeDefined();
    expect(knife?.vy).toBeGreaterThan(0);

    const esquerdismo = createFightState(getOpponentIndexById("stalin_kawaii"));
    esquerdismo.difficulty = "hard";
    esquerdismo.fightElapsed = 299;
    esquerdismo.p2.meter = 0;
    stepGame(esquerdismo, NEUTRAL_INPUT, () => 0.1);
    expect(esquerdismo.cameoLider).toBeNull();
    expect(esquerdismo.p2.meter).toBeGreaterThanOrEqual(18);
    expect(esquerdismo.p2.furyTimer).toBeGreaterThan(0);
    expect(esquerdismo.speechBubbles.some((b) => b.target === "cameo")).toBe(true);

    const tijolo = createFightState(getOpponentIndexById("tijolo"));
    tijolo.p2.x = 750;
    tijolo.p1.x = 220;
    triggerAction(tijolo, tijolo.p2, "special", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < SPECIAL_STARTUP_TICKS; i++) stepGame(tijolo, NEUTRAL_INPUT, FIXED_RNG);
    expect(tijolo.speechBubbles.some((b) => b.target === "p2")).toBe(true);
    expect(tijolo.p2.state).toBe("special_forward");
    tijolo.p2.state = "idle";
    tijolo.p2.meter = MAX_METER;
    triggerAction(tijolo, tijolo.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < 65; i++) stepGame(tijolo, NEUTRAL_INPUT, FIXED_RNG);
    expect(tijolo.speechBubbles.some((b) => b.target === "cockatoo")).toBe(true);
  });

  it("cancels simultaneous ultimates with Hyper Clash and refunds 50% meter", () => {
    const state = createFightState(getOpponentIndexById("pavanaton"));
    state.p1.meter = MAX_METER;
    state.p2.meter = MAX_METER;

    triggerAction(state, state.p2, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.fighterSide).toBe("p2");

    triggerAction(state, state.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin).toBeNull();
    expect(state.p1.state).toBe("idle");
    expect(state.p2.state).toBe("idle");
    expect(state.p1.meter).toBe(SUPER_CLASH_REFUND_METER);
    expect(state.p2.meter).toBe(SUPER_CLASH_REFUND_METER);
    expect(state.announcerText).toBe("HYPER CLASH!!");
  });

  it("clashes normal projectiles against each other while super projectiles pierce through", () => {
    const state = createFightState(getOpponentIndexById("pavanaton"));
    state.projectiles.push(
      {
        owner: "p1",
        x: 470,
        y: 390,
        vx: 9,
        vy: 0,
        w: 80,
        h: 36,
        dmg: 11,
        text: "P1",
        kind: "rant",
        life: 60,
      },
      {
        owner: "p2",
        x: 485,
        y: 390,
        vx: -9,
        vy: 0,
        w: 80,
        h: 36,
        dmg: 11,
        text: "P2",
        kind: "golden_coin",
        life: 60,
      },
    );
    stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles).toHaveLength(0);

    state.projectiles.push(
      {
        owner: "p1",
        x: 470,
        y: 390,
        vx: 11,
        vy: 0,
        w: 112,
        h: 46,
        dmg: 14,
        text: "BANIDO!",
        kind: "ban",
        isSuper: true,
        life: 60,
      },
      {
        owner: "p2",
        x: 485,
        y: 390,
        vx: -9,
        vy: 0,
        w: 80,
        h: 36,
        dmg: 11,
        text: "P2",
        kind: "golden_coin",
        life: 60,
      },
    );
    stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles).toHaveLength(1);
    expect(state.projectiles[0]?.kind).toBe("ban");
  });

  it("breaks crouch block with overhead attacks and grants zero attacker meter on super hits", () => {
    const state = createFightState(getOpponentIndexById("pavanaton"));
    const crouchBack: DirectionalInput = { left: true, right: false, up: false, down: true };
    state.p1.state = "crouch";
    const startHp = state.p1.hp;

    applyDamage(
      state,
      state.p2,
      state.p1,
      11,
      8,
      0,
      true,
      false,
      crouchBack,
      FIXED_RNG,
      undefined,
      {
        isOverhead: true,
      },
    );
    expect(state.p1.hp).toBe(startHp - 11);
    expect(state.p1.state).toBe("hurt");

    state.p1.meter = 0;
    state.p2.state = "idle";
    applyDamage(
      state,
      state.p1,
      state.p2,
      14,
      7,
      0,
      true,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
      undefined,
      {
        fromSuper: true,
      },
    );
    expect(state.p1.meter).toBe(0);
  });

  it("interrupts taunt meter charging when hit and lets Stalin-Vargas command grab through guard", () => {
    const state = createFightState(getOpponentIndexById("grande_lider"));
    state.p2.tauntCooldown = 0;
    state.p2.meter = 0;
    triggerAction(state, state.p2, "taunt", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.tauntMeterPending).toBeGreaterThan(0);
    expect(state.p2.meter).toBe(0);

    applyDamage(state, state.p1, state.p2, 7, 5, 0, false, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.tauntMeterPending).toBe(0);
    expect(state.p2.meter).toBe(8);

    const sv = createFightState(getOpponentIndexById("stalin_vargas"));
    sv.p1.x = 400;
    sv.p2.x = 500;
    const holdBack: DirectionalInput = { left: true, right: false, up: false, down: true };
    sv.p1.state = "crouch";
    sv.p2.uniqueCooldown = 0;
    const p1Hp = sv.p1.hp;
    triggerAction(sv, sv.p2, "unique", holdBack, FIXED_RNG);
    expect(sv.p2.state).toBe("clinch_hold");
    expect(sv.p1.state).toBe("grabbed");
    expect(sv.p1.grabTechTimer).toBe(0);
    for (let i = 0; i < 20; i++) stepGame(sv, holdBack, FIXED_RNG);
    expect(sv.p1.hp).toBeLessThan(p1Hp);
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

  it("executes Pedro Evil Dourado kit (clarity_bolt, golden_frog, voices) and unlocks on Hardcore final clear", () => {
    const state = createGameState();
    state.playerId = "pedro_evil";
    state.p1FighterId = "pedro_evil";
    startMatch(state, "quick", 0);
    state.phase = "fight";
    state.p1.state = "idle";
    state.p2.state = "idle";
    state.p1.tauntCooldown = 0;
    state.events.length = 0;

    triggerAction(state, state.p1, "taunt", NEUTRAL_INPUT, () => 0);
    expect(
      state.events.some((ev) => ev.type === "voice" && ev.id === "pedro_dourado_clareza"),
    ).toBe(true);

    state.p1.state = "idle";
    state.events.length = 0;
    triggerAction(state, state.p1, "special", NEUTRAL_INPUT, () => 0.99);
    expect(state.projectiles.some((pr) => pr.kind === "clarity_bolt")).toBe(true);
    expect(state.events.some((ev) => ev.type === "voice" && ev.id === "pedro_suruba")).toBe(true);

    state.projectiles.length = 0;
    state.p1.state = "idle";
    state.p1.meter = MAX_METER;
    state.events.length = 0;
    triggerAction(state, state.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.payload.kind).toBe("pedro_evil_frog");
    expect(state.events.some((ev) => ev.type === "voice" && ev.id === "pedro_dourado_ahhhh")).toBe(
      true,
    );
    for (let i = 0; i < 65; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.projectiles.some((pr) => pr.kind === "golden_frog")).toBe(true);

    const normalClear = createGameState();
    normalClear.difficulty = "normal";
    startMatch(normalClear, "arcade", OPPONENTS.length - 1);
    finishMatch(normalClear, true);
    expect(normalClear.lastResult?.unlockedEvilPedro).toBe(false);

    const hardClear = createGameState();
    hardClear.difficulty = "hard";
    startMatch(hardClear, "arcade", OPPONENTS.length - 1);
    finishMatch(hardClear, true);
    expect(hardClear.lastResult?.unlockedEvilPedro).toBe(true);
  });

  it("runs Golden Frog autonomous tongue attack and triggers medium-range Shun Goku Sapo KO at 100% frog meter", () => {
    const state = createGameState();
    state.playerId = "pedro_evil";
    state.p1FighterId = "pedro_evil";
    startMatch(state, "quick", 0);
    state.phase = "fight";
    state.p1.state = "idle";
    state.p2.state = "idle";
    expect(state.goldenFrog).not.toBeNull();
    if (!state.goldenFrog) return;

    const initialFrogX = state.goldenFrog.x;
    state.p1.x = initialFrogX + 90;
    state.goldenFrog.tongueCooldown = 200;
    for (let i = 0; i < 15; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.goldenFrog.state).toBe("idle");

    state.p2.x = state.goldenFrog.x + 150;
    state.goldenFrog.tongueCooldown = 0;
    const p2HpBefore = state.p2.hp;
    const frogMeterBefore = state.goldenFrog.meter;
    for (let i = 0; i < 45; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.hp).toBeLessThan(p2HpBefore);
    expect(state.goldenFrog.meter).toBeGreaterThan(frogMeterBefore + 20);

    state.p1.x = 500;
    state.p2.x = 760;
    state.p2.y = GROUND_Y;
    state.p1.state = "idle";
    state.p1.meter = MAX_METER;
    state.goldenFrog.meter = MAX_METER;
    triggerAction(state, state.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.superCutin?.payload.kind).toBe("pedro_evil_raging_frog");
    expect(state.goldenFrog.meter).toBe(0);

    for (let i = 0; i < 250; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.p2.hp).toBe(0);
    expect(state.p1Wins).toBe(1);
    expect(state.phase).toBe("round_end");
  });

  it("telegraphs circular AoE debuff shockwaves before detonating and applying damage or drain", () => {
    const state = createFightState(getOpponentIndexById("velho_fascista"));
    state.p1.x = 500;
    state.p2.x = 560;
    state.p1.meter = 60;
    const hpBefore = state.p1.hp;
    const meterBefore = state.p1.meter;

    state.shockwaves.push({
      owner: "p2",
      x: 560,
      y: state.p2.y,
      r: 0,
      maxR: 220,
      hasHit: false,
      color: "#a855f7",
      dmg: 14,
      drainMeter: 20,
    });

    for (let i = 0; i < 20; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.p1.hp).toBe(hpBefore);
    expect(state.p1.meter).toBe(meterBefore);
    expect((state.shockwaves[0]?.telegraph ?? 0) > 0).toBe(true);

    for (let i = 0; i < 20; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.p1.hp).toBeLessThan(hpBefore);
    expect(state.p1.meter).toBeLessThan(meterBefore);
  });

  it("matches Tijolo and Chimarrao medium hurtboxes, shrinks hurtbox on crouch, and clears sweeps when jumping", () => {
    const tijolo = createFightState(getOpponentIndexById("tijolo"));
    expect(tijolo.p2.sizeClass).toBe("medium");
    expect(tijolo.p2.w).toBe(SIZE_CLASS_SPECS.medium.width);
    expect(tijolo.p2.h).toBe(SIZE_CLASS_SPECS.medium.height);

    const chimarrao = createFightState(getOpponentIndexById("chimarrao"));
    expect(chimarrao.p2.sizeClass).toBe("medium");

    const standingBox = getFighterHurtbox(tijolo.p1);
    tijolo.p1.state = "crouch";
    const crouchBox = getFighterHurtbox(tijolo.p1);
    expect(crouchBox.top).toBeGreaterThan(standingBox.top);

    tijolo.p1.state = "crouch_kick";
    tijolo.p1.x = 400;
    tijolo.p1.facing = 1;
    const sweepSpec = getFighterMeleeSpec(tijolo.p1, "crouch_kick");
    expect(sweepSpec).not.toBeNull();
    if (!sweepSpec) return;

    tijolo.p2.x = 480;
    tijolo.p2.y = tijolo.p1.y;
    expect(boxesOverlap(getMeleeHitbox(tijolo.p1, sweepSpec), getFighterHurtbox(tijolo.p2))).toBe(
      true,
    );

    tijolo.p2.y = tijolo.p1.y - 80;
    expect(boxesOverlap(getMeleeHitbox(tijolo.p1, sweepSpec), getFighterHurtbox(tijolo.p2))).toBe(
      false,
    );
  });

  it("holds round 1 intro until player moves or attacks, plays lutem, and keeps Arcade Cap. Burnout meter at zero", () => {
    const state = createGameState();
    startMatch(state, "arcade", getOpponentIndexById("capitao_burnout"));
    expect(state.phase).toBe("intro");
    expect(state.introWaitingForPlayer).toBe(true);
    expect(state.roundFade).toBeGreaterThan(0);
    expect(state.announcerSubtitle.length).toBeGreaterThan(0);

    for (let i = 0; i < 40; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.phase).toBe("intro");

    state.events.length = 0;
    const moveRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    stepGame(state, moveRight, FIXED_RNG);
    expect(state.phase).toBe("fight");
    expect(state.announcerText).toBe("DEBATAM!!");
    expect(state.events.some((ev) => ev.type === "voice" && ev.id === "lutem")).toBe(true);

    applyDamage(state, state.p1, state.p2, 12, 5, 0, false, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.meter).toBe(0);

    state.p1.y = GROUND_Y - 140;
    state.p1.vy = -4;
    state.p1.state = "jump";
    state.phase = "wo_cutscene";
    state.phaseTimer = 120;
    for (let i = 0; i < 45; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.y).toBe(GROUND_Y);
    expect(state.p1.state).toBe("idle");
  });

  it("enforces world-space camera tracking, max fighter separation lock, corner pan, and round reset", () => {
    const state = createFightState(getOpponentIndexById("capitao_burnout"));
    expect(state.p1.x).toBe(PLAYER_START_X);
    expect(state.p2.x).toBe(OPPONENT_START_X);
    expect(state.cameraX).toBe(INITIAL_CAMERA_X);

    state.p1.x = 200;
    state.p2.x = 200 + MAX_FIGHTER_SEPARATION;
    state.cameraX = 200 - ARENA_MARGIN_X;
    state.p2.aiTimer = 999;
    state.p2.vx = 0;
    const lockedCam = state.cameraX;
    const p2Start = state.p2.x;
    const walkLeft: DirectionalInput = { left: true, right: false, up: false, down: false };

    for (let i = 0; i < 12; i++) {
      stepGame(state, walkLeft, FIXED_RNG);
    }
    expect(Math.abs(state.p2.x - state.p1.x)).toBeLessThanOrEqual(MAX_FIGHTER_SEPARATION);
    expect(state.p1.x).toBeGreaterThanOrEqual(200);
    expect(state.p2.x).toBe(p2Start);
    expect(state.cameraX).toBe(lockedCam);

    state.p1.x = STAGE_WIDTH - 240;
    state.p2.x = STAGE_WIDTH - ARENA_MARGIN_X;
    state.p2.aiTimer = 999;
    state.p2.vx = 0;
    for (let i = 0; i < 30; i++) {
      stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    }
    expect(state.cameraX).toBe(MAX_CAMERA_X);

    startRound(state);
    expect(state.cameraX).toBe(INITIAL_CAMERA_X);
    expect(state.p1.x).toBe(PLAYER_START_X);
    expect(state.p2.x).toBe(OPPONENT_START_X);
  });

  it("keeps player L as clean projectile while moving, ↓+L as anti-air, disables air special, and preserves grab + Super Armor + Pescador hook", () => {
    const state = createFightState(getOpponentIndexById("stalin_vargas"));
    const holdRight: DirectionalInput = { left: false, right: true, up: false, down: false };
    const holdLeft: DirectionalInput = { left: true, right: false, up: false, down: false };
    const holdDown: DirectionalInput = { left: false, right: false, up: false, down: true };

    triggerAction(state, state.p1, "punch", holdRight, FIXED_RNG);
    expect(state.p1.state).toBe("punch");

    state.p1.state = "idle";
    triggerAction(state, state.p1, "punch", holdLeft, FIXED_RNG);
    expect(state.p1.state).toBe("overhead");

    state.p1.state = "idle";
    state.p1.specialCooldown = 0;
    triggerAction(state, state.p1, "special", holdDown, FIXED_RNG);
    expect(state.p1.state).toBe("special_down");
    expect(state.p1.vy).toBeLessThan(0);

    state.p1.state = "idle";
    state.p1.y = GROUND_Y;
    state.p1.vy = 0;
    state.p1.specialCooldown = 0;
    triggerAction(state, state.p1, "special", holdLeft, FIXED_RNG);
    expect(state.p1.state).toBe("special");

    state.p1.state = "jump";
    state.p1.y = GROUND_Y - 60;
    state.p1.specialCooldown = 0;
    triggerAction(state, state.p1, "special", NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p1.state).toBe("jump");

    const armorState = createFightState(getOpponentIndexById("stalin_vargas"));
    triggerAction(armorState, armorState.p2, "special", NEUTRAL_INPUT, FIXED_RNG, "forward");
    expect(armorState.p2.state).toBe("special_forward");
    expect(armorState.p2.armorHits).toBe(2);
    applyDamage(
      armorState,
      armorState.p1,
      armorState.p2,
      10,
      6,
      0,
      false,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
    );
    expect(armorState.p2.state).toBe("special_forward");
    expect(armorState.p2.armorHits).toBe(1);

    const grabState = createFightState(getOpponentIndexById("capitao_burnout"));
    grabState.p1.x = 500;
    grabState.p2.x = 570;
    grabState.p2.aiTimer = 999;
    triggerAction(grabState, grabState.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    triggerAction(grabState, grabState.p1, "kick", NEUTRAL_INPUT, FIXED_RNG);
    expect(grabState.p1.state).toBe("grab_attempt");
    for (let i = 0; i < 6; i++) stepGame(grabState, NEUTRAL_INPUT, FIXED_RNG);
    expect(grabState.p1.state).toBe("grab_throw");
    expect(grabState.p2.state).toBe("grabbed");

    triggerAction(grabState, grabState.p2, "punch", NEUTRAL_INPUT, FIXED_RNG);
    triggerAction(grabState, grabState.p2, "kick", NEUTRAL_INPUT, FIXED_RNG);
    expect(grabState.p2.state).toBe("idle");
    expect(grabState.floatingTexts.some((ft) => ft.text === "GRAB TECH!!")).toBe(true);

    const hookState = createFightState(getOpponentIndexById("pescador_mmt"));
    hookState.p1.x = 320;
    hookState.p2.x = 760;
    hookState.p2.aiTimer = 999;
    triggerAction(hookState, hookState.p2, "special", NEUTRAL_INPUT, () => 0.1, "neutral");
    for (let i = 0; i < 65; i++) stepGame(hookState, NEUTRAL_INPUT, () => 0.1);
    expect(hookState.p1.x).toBeGreaterThan(600);
  });

  it("supports Training mode with infinite time, immortal dummy, guard stances, and auto recovery", () => {
    const state = createGameState();
    startMatch(state, "training", getOpponentIndexById("capitao_burnout"));
    expect(state.phase).toBe("fight");
    expect(state.p1.meter).toBe(MAX_METER);
    expect(state.introWaitingForPlayer).toBe(false);

    const startTime = state.roundTime;
    for (let i = 0; i < 70; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.roundTime).toBe(startTime);

    applyDamage(state, state.p1, state.p2, 999, 6, 0, true, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.hp).toBe(1);
    expect(state.phase).toBe("fight");
    expect(state.burnoutWOTriggered).toBe(false);

    state.p1.meter = 0;
    for (let i = 0; i < 210; i++) stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.hp).toBe(state.p2.maxHp);
    expect(state.p1.meter).toBe(MAX_METER);

    state.trainingDummyMode = "crouch_guard";
    stepGame(state, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.state).toBe("crouch");
    const hpBeforeLow = state.p2.hp;
    applyDamage(state, state.p1, state.p2, 12, 6, 0, false, true, NEUTRAL_INPUT, FIXED_RNG);
    expect(state.p2.state).toBe("crouch_block");
    expect(state.p2.hp).toBeGreaterThan(hpBeforeLow - 6);

    state.hitstop = 0;
    state.p2.state = "crouch";
    applyDamage(
      state,
      state.p1,
      state.p2,
      12,
      6,
      0,
      true,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
      undefined,
      {
        isOverhead: true,
      },
    );
    expect(state.p2.state).toBe("hurt");

    state.p1.x = 200;
    state.p2.x = 1000;
    resetTrainingPositions(state);
    expect(state.p1.x).toBeLessThan(state.p2.x);
    expect(state.p1.meter).toBe(MAX_METER);
  });

  it("supports Unique (U), EX 50%, Reverse Beat K->P, Counter-Hit proration, and all 18 fighters as P1", () => {
    const exState = createFightState(getOpponentIndexById("pavanaton"));
    exState.p1.meter = EX_METER_COST;
    triggerAction(exState, exState.p1, "ex", NEUTRAL_INPUT, FIXED_RNG);
    expect(exState.p1.state).toBe("unique");
    expect(exState.p1.meter).toBe(0);
    expect(exState.p1.exFlash).toBeGreaterThan(0);

    const chordState = createFightState(getOpponentIndexById("pavanaton"));
    chordState.p1.meter = EX_METER_COST;
    triggerAction(chordState, chordState.p1, "special", NEUTRAL_INPUT, FIXED_RNG);
    triggerAction(chordState, chordState.p1, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(chordState.p1.meter).toBe(0);
    expect(chordState.p1.exFlash).toBeGreaterThan(0);

    const rbState = createFightState(0);
    rbState.p1.state = "kick";
    rbState.p1.stateTimer = 9;
    rbState.p1.hasHit = false;
    rbState.p1.usedReverseBeat = false;
    triggerAction(rbState, rbState.p1, "punch", NEUTRAL_INPUT, FIXED_RNG);
    expect(rbState.p1.state).toBe("punch");
    expect(rbState.p1.usedReverseBeat).toBe(true);

    const chState = createFightState(0);
    chState.p2.state = "punch";
    chState.p2.stateTimer = 2;
    const beforeHp = chState.p2.hp;
    applyDamage(chState, chState.p1, chState.p2, 10, 4, 0, false, false, NEUTRAL_INPUT, FIXED_RNG);
    expect(chState.p2.hp).toBe(beforeHp - 11);
    expect(chState.p1.comboProration).toBe(1.1);
    expect(chState.hitstop).toBe(7);
    expect(chState.floatingTexts.some((ft) => ft.text === "COUNTER!!")).toBe(true);

    const liderP1 = createGameState();
    liderP1.p1FighterId = "grande_lider";
    startMatch(liderP1, "quick", getOpponentIndexById("velho_fascista"));
    liderP1.phase = "fight";
    liderP1.p1.state = "idle";
    liderP1.p2.state = "idle";
    expect(liderP1.p1.fighterId).toBe("grande_lider");
    liderP1.p1.meter = MAX_METER;
    triggerAction(liderP1, liderP1.p1, "super", NEUTRAL_INPUT, FIXED_RNG);
    expect(liderP1.superCutin?.payload.kind).toBe("lider_crack");
    for (let i = 0; i < 62; i++) stepGame(liderP1, NEUTRAL_INPUT, FIXED_RNG);
    expect(liderP1.screenCrack?.owner).toBe("p1");
    expect(liderP1.screenCrack?.targetSide).toBe("p2");

    const gaioP1 = createGameState();
    gaioP1.p1FighterId = "gaiofato";
    startMatch(gaioP1, "quick", getOpponentIndexById("velho_fascista"));
    gaioP1.phase = "fight";
    gaioP1.p1.state = "idle";
    gaioP1.p2.state = "idle";
    gaioP1.p1.uniqueCooldown = 0;
    triggerAction(gaioP1, gaioP1.p1, "unique", NEUTRAL_INPUT, FIXED_RNG);
    expect(gaioP1.burnoutGag?.owner).toBe("p1");
    for (let i = 0; i < 80; i++) stepGame(gaioP1, NEUTRAL_INPUT, FIXED_RNG);
    expect(gaioP1.p1.shockCharged).toBe(true);
  });

  it("supports Back Throw side swap, Air Throw Ground Bounce, and Grappler Clinch follow-ups", () => {
    const backState = createFightState(0);
    backState.p1.x = 500;
    backState.p2.x = 570;
    backState.p1.facing = 1;
    backState.p2.facing = -1;
    const holdBack: DirectionalInput = { left: true, right: false, up: false, down: false };
    triggerAction(backState, backState.p1, "grab", holdBack, FIXED_RNG);
    expect(backState.p1.throwKind).toBe("back");
    for (let i = 0; i < 20; i++) stepGame(backState, NEUTRAL_INPUT, FIXED_RNG);
    expect(backState.p2.x).toBeLessThan(backState.p1.x);
    expect(backState.floatingTexts.some((ft) => ft.text === "BACK THROW!!")).toBe(true);

    const airState = createFightState(0);
    airState.p1.x = 460;
    airState.p2.x = 520;
    airState.p1.y = GROUND_Y - 120;
    airState.p2.y = GROUND_Y - 120;
    airState.p1.state = "jump";
    airState.p2.state = "jump";
    triggerAction(airState, airState.p1, "grab", NEUTRAL_INPUT, FIXED_RNG);
    expect(airState.p1.throwKind).toBe("air");
    let sawGroundBounce = false;
    for (let i = 0; i < 45; i++) {
      stepGame(airState, NEUTRAL_INPUT, FIXED_RNG);
      if (airState.floatingTexts.some((ft) => ft.text === "GROUND BOUNCE!!")) {
        sawGroundBounce = true;
        break;
      }
    }
    expect(sawGroundBounce).toBe(true);

    const clinchState = createGameState();
    clinchState.p1FighterId = "stalin_vargas";
    startMatch(clinchState, "quick", 0);
    clinchState.phase = "fight";
    clinchState.p1.state = "idle";
    clinchState.p2.state = "idle";
    clinchState.p1.x = 500;
    clinchState.p2.x = 560;
    triggerAction(clinchState, clinchState.p1, "grab", NEUTRAL_INPUT, FIXED_RNG);
    for (let i = 0; i < 7; i++) stepGame(clinchState, NEUTRAL_INPUT, FIXED_RNG);
    expect(clinchState.p1.state).toBe("clinch_hold");
    expect(clinchState.p2.state).toBe("grabbed");
    triggerAction(clinchState, clinchState.p1, "kick", NEUTRAL_INPUT, FIXED_RNG);
    expect(clinchState.p2.state).toBe("juggle");
    expect(clinchState.p2.vy).toBeLessThan(-10);
    expect(clinchState.floatingTexts.some((ft) => ft.text === "CLINCH LAUNCHER!!")).toBe(true);
  });

  it("supports Double Jump, Evasive Roll cross-up, and Combo Breaker burst", () => {
    const djState = createGameState();
    djState.p1FighterId = "f50";
    startMatch(djState, "quick", 0);
    djState.phase = "fight";
    djState.p1.state = "idle";
    djState.p2.state = "idle";
    const holdUp: DirectionalInput = { left: false, right: false, up: true, down: false };
    stepGame(djState, holdUp, FIXED_RNG);
    expect(djState.p1.airJumpsLeft).toBe(1);
    for (let i = 0; i < 6; i++) stepGame(djState, NEUTRAL_INPUT, FIXED_RNG);
    stepGame(djState, holdUp, FIXED_RNG);
    expect(djState.p1.airJumpsLeft).toBe(0);
    expect(djState.floatingTexts.some((ft) => ft.text === "PULO DUPLO!")).toBe(true);

    const rollState = createGameState();
    rollState.p1FighterId = "krupskaia";
    startMatch(rollState, "quick", 0);
    rollState.phase = "fight";
    rollState.p1.state = "idle";
    rollState.p2.state = "idle";
    rollState.p1.x = 500;
    rollState.p2.x = 560;
    startDash(rollState, rollState.p1, 1, FIXED_RNG);
    expect(rollState.p1.state).toBe("roll");
    for (let i = 0; i < 16; i++) stepGame(rollState, NEUTRAL_INPUT, FIXED_RNG);
    expect(rollState.p1.x).toBeGreaterThan(rollState.p2.x);

    const burstState = createFightState(0);
    burstState.p1.x = 500;
    burstState.p2.x = 580;
    burstState.p1.state = "hurt";
    burstState.p1.stateDur = 20;
    burstState.p1.meter = EX_METER_COST;
    triggerAction(burstState, burstState.p1, "ex", NEUTRAL_INPUT, FIXED_RNG);
    expect(burstState.p1.meter).toBe(0);
    expect(burstState.p1.state).toBe("idle");
    expect(burstState.p1.invuln).toBeGreaterThan(0);
    expect(burstState.p2.state).toBe("hurt");
    expect(burstState.floatingTexts.some((ft) => ft.text.includes("COMBO BREAKER"))).toBe(true);
  });

  it("holds AI blockstring guard after blocking hit 1 and whiff-punishes slow heavy recovery", () => {
    const guardState = createFightState(0);
    guardState.difficulty = "hard";
    guardState.p1.x = 420;
    guardState.p2.x = 520;
    guardState.p2.state = "walk";
    guardState.p2.vx = 1.2;
    applyDamage(
      guardState,
      guardState.p1,
      guardState.p2,
      10,
      4,
      0,
      false,
      false,
      NEUTRAL_INPUT,
      FIXED_RNG,
    );
    expect(guardState.p2.state).toBe("block");
    expect(guardState.p2.guardHoldTimer).toBeGreaterThanOrEqual(20);

    const whiffState = createFightState(0);
    whiffState.difficulty = "hard";
    whiffState.p1.x = 420;
    whiffState.p2.x = 560;
    whiffState.p2.aiTimer = 20;
    whiffState.p1.state = "kick_3";
    whiffState.p1.stateTimer = 20;
    whiffState.p1.stateDur = 37;
    whiffState.p1.hasHit = false;
    stepGame(whiffState, NEUTRAL_INPUT, () => 0.05);
    expect(whiffState.p2.state).not.toBe("idle");
  });
});
