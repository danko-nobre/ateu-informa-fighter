import { applyDamage } from "./combat";
import { EX_METER_COST, GROUND_Y, STAGE_WIDTH } from "./constants";
import { emitChat, emitSfx } from "./events";
import { getFighterMeleeSpec } from "./frame-data";
import { commandGoldenFrog } from "./golden-frog";
import {
  addFloatingText,
  addSpeech,
  getOpponentFighter,
  spawnAfterimage,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type { DirectionalInput, Fighter, GameState, Rng } from "./types";

const BASE_UNIQUE_COOLDOWN = 64;

function enterUniqueMelee(
  state: GameState,
  fighter: Fighter,
  rng: Rng,
  opts: {
    readonly stateName?: "unique" | "unique_alt" | "special_forward" | "overhead" | "crouch_kick";
    readonly vx: number;
    readonly vy?: number;
    readonly armor?: number;
    readonly cooldown?: number;
    readonly color?: string;
    readonly speech?: string;
    readonly bg?: string;
    readonly textColor?: string;
    readonly isEx?: boolean;
  },
): void {
  const targetState = opts.stateName ?? "unique";
  fighter.state = targetState;
  fighter.stateTimer = 0;
  fighter.stateDur = getFighterMeleeSpec(fighter, targetState)?.duration ?? 22;
  fighter.hasHit = false;
  fighter.chainCount = 0;
  fighter.vx = fighter.facing * opts.vx;
  if (opts.vy !== undefined) fighter.vy = opts.vy;
  fighter.armorHits = (opts.armor ?? 0) + (opts.isEx ? 1 : 0);
  fighter.uniqueCooldown = opts.cooldown ?? BASE_UNIQUE_COOLDOWN;
  if (opts.isEx) {
    fighter.exFlash = 18;
    fighter.invuln = Math.max(fighter.invuln, 8);
  }
  spawnAfterimage(state, fighter);
  emitSfx(state, opts.isEx ? "superFlash" : "special");
  spawnParticles(
    state,
    rng,
    fighter.x - fighter.facing * 14,
    fighter.y - 24,
    opts.color ?? "#facc15",
    opts.isEx ? 18 : 12,
    opts.isEx ? 7 : 5.5,
  );
  if (opts.speech) {
    addSpeech(state, fighter.side, opts.speech, opts.textColor ?? "#111", opts.bg ?? "#facc15", 80);
  }
}

export function triggerUniqueAction(
  state: GameState,
  fighter: Fighter,
  input: Readonly<DirectionalInput>,
  rng: Rng,
  isEx = false,
): boolean {
  if (!isEx && fighter.uniqueCooldown > 0) return false;
  const target = getOpponentFighter(state, fighter.side);
  const id = fighter.fighterId;
  const downHeld = fighter.isPlayer && input.down;
  const airborne = fighter.y < GROUND_Y - 12;

  switch (id) {
    case "pedro": {
      enterUniqueMelee(state, fighter, rng, {
        vx: isEx ? 12.6 : 9.4,
        vy: isEx ? -2.6 : 0,
        cooldown: 52,
        color: "#22d3ee",
        speech: isEx ? "CORTE EX DA LIVE!!" : "CORTE DE LIVE!!",
        bg: "#22d3ee",
        isEx,
      });
      return true;
    }

    case "pedro_evil": {
      const ok = commandGoldenFrog(state, fighter, downHeld || isEx, rng);
      if (ok) {
        fighter.uniqueCooldown = 54;
        if (isEx) {
          fighter.exFlash = 18;
          emitSfx(state, "superFlash");
        }
        addSpeech(
          state,
          fighter.side,
          downHeld || isEx ? "ESMAGUE, SAPO DOURADO!!" : "LINGUADA DA CLAREZA!!",
          "#111",
          "#facc15",
          75,
        );
        return true;
      }
      enterUniqueMelee(state, fighter, rng, {
        vx: isEx ? 12.4 : 9.6,
        cooldown: 56,
        color: "#facc15",
        speech: "AVANÇO DA CLAREZA!!",
        isEx,
      });
      return true;
    }

    case "velho_fascista": {
      const smokeIdx = state.projectiles.findIndex(
        (pr) => pr.owner === fighter.side && pr.smokeTrap,
      );
      fighter.state = "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 20;
      fighter.hasHit = true;
      fighter.uniqueCooldown = 58;
      if (isEx) fighter.exFlash = 18;
      if (smokeIdx >= 0) {
        const smoke = state.projectiles[smokeIdx];
        state.projectiles.splice(smokeIdx, 1);
        if (smoke) {
          emitSfx(state, "crack");
          state.shake = 12;
          spawnHitBurst(state, smoke.x, smoke.y, "heavy", fighter.facing, fighter.side);
          spawnParticles(state, rng, smoke.x, smoke.y, "#a855f7", 22, 7.5);
          addFloatingText(state, smoke.x, smoke.y - 44, "CONSPIRAÇÃO DETONADA!!", "#c084fc", 17);
          if (Math.abs(target.x - smoke.x) < (isEx ? 175 : 135) && target.invuln <= 0) {
            applyDamage(
              state,
              fighter,
              target,
              isEx ? 16 : 12,
              6.2,
              -12.5,
              true,
              false,
              input,
              rng,
              { x: smoke.x, y: smoke.y },
              { launches: true },
            );
          }
          return true;
        }
      }
      fighter.state = "unique_alt";
      fighter.stateTimer = 0;
      fighter.stateDur = 20;
      fighter.hasHit = true;
      emitSfx(state, "special");
      addSpeech(state, fighter.side, "FIO VERMELHO!!", "#fef2f2", "#78716c", 75);
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 56,
        y: fighter.y - 84,
        vx: fighter.facing * (isEx ? 10.2 : 6.4),
        vy: 0,
        drag: 0.94,
        smokeTrap: true,
        drainMeter: isEx ? 12 : 8,
        drainLabel: "GLOBALISMO! -ULT",
        drainColor: "#a855f7",
        w: 76,
        h: 64,
        dmg: isEx ? 12 : 9,
        text: "FUMAÇA!",
        kind: "pipe_smoke",
        life: 185,
      });
      return true;
    }

    case "nando_duo": {
      if (downHeld && !isEx) {
        enterUniqueMelee(state, fighter, rng, {
          stateName: "unique_alt",
          vx: 10.2,
          cooldown: 56,
          color: "#f59e0b",
          speech: "FINTA DO SUPER TEEN!!",
          bg: "#a16207",
          textColor: "#fff",
        });
        return true;
      }
      fighter.state = "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 24;
      fighter.hasHit = false;
      fighter.vx = fighter.facing * (isEx ? 13.5 : 10.8);
      fighter.vy = -8.4;
      fighter.uniqueCooldown = 62;
      if (isEx) {
        fighter.exFlash = 18;
        fighter.armorHits = 1;
      }
      spawnAfterimage(state, fighter);
      emitSfx(state, "jump");
      addSpeech(state, fighter.side, "VAI SUPER TEEN, POR CIMA!!", "#fff", "#a16207", 80);
      return true;
    }

    case "brasao_armas": {
      fighter.state = "counter_stance";
      fighter.stateTimer = 0;
      fighter.stateDur = 28;
      fighter.counterWindow = isEx ? 24 : 18;
      fighter.counterTriggered = false;
      fighter.hasHit = false;
      fighter.vx = 0;
      fighter.uniqueCooldown = 58;
      if (isEx) fighter.exFlash = 18;
      emitSfx(state, "block");
      spawnParticles(state, rng, fighter.x, fighter.y - 104, "#facc15", 12, 4.8);
      addSpeech(state, fighter.side, "NÃO EXISTIU!! FONTE: CONFIA!!", "#fef9c3", "#991b1b", 75);
      return true;
    }

    case "pavanaton": {
      enterUniqueMelee(state, fighter, rng, {
        stateName: "special_forward",
        vx: isEx ? 13.4 : 11.2,
        vy: -2.4,
        armor: 1,
        cooldown: 72,
        color: "#facc15",
        speech: isEx ? "PIRÂMIDE EX DO CAPITAL!!" : "PIRÂMIDE BLINDADA!!",
        bg: "#a16207",
        textColor: "#fef9c3",
        isEx,
      });
      return true;
    }

    case "deputado_reels": {
      fighter.state = "counter_stance";
      fighter.stateTimer = 0;
      fighter.stateDur = 30;
      fighter.counterWindow = isEx ? 24 : 18;
      fighter.counterTriggered = false;
      fighter.hasHit = false;
      fighter.vx = 0;
      fighter.uniqueCooldown = 66;
      if (isEx) fighter.exFlash = 18;
      emitSfx(state, "block");
      spawnParticles(
        state,
        rng,
        fighter.x + fighter.facing * 24,
        fighter.y - 110,
        "#ec4899",
        14,
        5,
      );
      addSpeech(
        state,
        fighter.side,
        "GRAVANDO REELS!! BATE AÍ PRA VIRALIZAR!!",
        "#fff",
        "#be185d",
        80,
      );
      return true;
    }

    case "tijolo": {
      enterUniqueMelee(state, fighter, rng, {
        stateName: isEx ? "unique_alt" : "unique",
        vx: isEx ? 14.0 : 11.8,
        vy: -3.2,
        armor: 1,
        cooldown: 56,
        color: "#ef4444",
        speech: isEx ? "TIJOLO TORPEDO EX!!" : "MODO MURO!! MOGGADO!!",
        bg: "#b91c1c",
        textColor: "#fff",
        isEx,
      });
      return true;
    }

    case "chimarrao": {
      const puddleIdx = state.projectiles.findIndex(
        (pr) => pr.owner === fighter.side && pr.matePuddle && pr.trapArmed,
      );
      fighter.state = "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 20;
      fighter.hasHit = true;
      fighter.uniqueCooldown = 58;
      if (isEx) fighter.exFlash = 18;
      if (puddleIdx >= 0) {
        const puddle = state.projectiles[puddleIdx];
        state.projectiles.splice(puddleIdx, 1);
        if (puddle) {
          emitSfx(state, "thunder");
          state.shake = 12;
          state.shockwaves.push({
            owner: fighter.side,
            x: puddle.x,
            y: GROUND_Y,
            r: 22,
            maxR: isEx ? 175 : 135,
            hasHit: true,
            telegraph: 0,
            maxTelegraph: 1,
            color: "#22c55e",
            dmg: 0,
          });
          spawnHitBurst(state, puddle.x, GROUND_Y - 40, "heavy", fighter.facing, fighter.side);
          spawnParticles(state, rng, puddle.x, GROUND_Y - 24, "#22c55e", 24, 8);
          addFloatingText(state, puddle.x, GROUND_Y - 120, "GÊISER DE MATE 80°C!!", "#4ade80", 18);
          if (Math.abs(target.x - puddle.x) < (isEx ? 175 : 135) && target.invuln <= 0) {
            applyDamage(
              state,
              fighter,
              target,
              isEx ? 16 : 12,
              5.5,
              -13.2,
              true,
              true,
              input,
              rng,
              { x: puddle.x, y: GROUND_Y - 30 },
              { launches: true },
            );
          }
          return true;
        }
      }
      fighter.state = "unique_alt";
      fighter.vx = -fighter.facing * 8.6;
      fighter.vy = -4.2;
      emitSfx(state, "whiff");
      addSpeech(state, fighter.side, "SOPRO NA BOMBA!!", "#ecfdf5", "#15803d", 75);
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 36,
        y: fighter.y - 68,
        vx: fighter.facing * 4.8,
        vy: -4.2,
        gravity: 0.36,
        matePuddle: true,
        trapGround: true,
        trapArmed: false,
        w: 62,
        h: 34,
        dmg: 10,
        text: "MATE 80°C!",
        kind: "mate_splash",
        life: 210,
      });
      return true;
    }

    case "f50": {
      enterUniqueMelee(state, fighter, rng, {
        stateName: "special_forward",
        vx: isEx ? 15.6 : 13.4,
        vy: airborne ? 4.2 : -3.8,
        armor: isEx ? 1 : 0,
        cooldown: 62,
        color: "#38bdf8",
        speech: isEx ? "RASANTE MACH 3!!" : "RASANTE SUPERSÔNICO!!",
        bg: "#0369a1",
        textColor: "#e0f2fe",
        isEx,
      });
      return true;
    }

    case "krupskaia": {
      fighter.state = downHeld ? "unique_alt" : "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 22;
      fighter.hasHit = false;
      fighter.vx = fighter.facing * (downHeld ? -8.4 : isEx ? 12.2 : 9.4);
      fighter.invuln = Math.max(fighter.invuln, isEx ? 12 : 7);
      fighter.uniqueCooldown = 54;
      if (isEx) fighter.exFlash = 18;
      spawnAfterimage(state, fighter);
      emitSfx(state, "special");
      addSpeech(
        state,
        fighter.side,
        downHeld ? "RECUO DO FIO!!" : "EXPOSED NO FIO!!",
        "#fdf2f8",
        "#be185d",
        75,
      );
      return true;
    }

    case "stalin_kawaii": {
      if (airborne && !fighter.airDashUsed) {
        fighter.airDashUsed = true;
        fighter.state = "jump_kick";
        fighter.stateTimer = 0;
        fighter.stateDur = 22;
        fighter.hasHit = false;
        fighter.vx = fighter.facing * (isEx ? 13.6 : 11.4);
        fighter.vy = 9.2;
        fighter.uniqueCooldown = 44;
        if (isEx) fighter.exFlash = 18;
        spawnAfterimage(state, fighter);
        emitSfx(state, "special");
        addSpeech(state, fighter.side, "DIVEKICK UwU!!", "#f5f3ff", "#7c3aed", 70);
        return true;
      }
      fighter.state = "dash_forward";
      fighter.stateTimer = 0;
      fighter.stateDur = 14;
      fighter.dashTimer = 14;
      fighter.invuln = Math.max(fighter.invuln, isEx ? 14 : 10);
      fighter.vx = fighter.facing * (isEx ? 15.2 : 13.2);
      fighter.vy = -2.2;
      fighter.uniqueCooldown = 52;
      if (isEx) fighter.exFlash = 18;
      spawnAfterimage(state, fighter);
      emitSfx(state, "whiff");
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#a855f7", 14, 6);
      addSpeech(state, fighter.side, "PASSO RGB!!", "#f5f3ff", "#7c3aed", 65);
      return true;
    }

    case "capitao_burnout": {
      enterUniqueMelee(state, fighter, rng, {
        stateName: isEx ? "unique_alt" : "unique",
        vx: isEx ? 13.2 : 10.6,
        cooldown: 56,
        color: "#f59e0b",
        speech: isEx ? "PÂNICO DE LIVE!! SEM BATERIA!!" : "AI MEU DEUS TROPECEI!! SEM BATER!!",
        bg: "#475569",
        textColor: "#f8fafc",
        isEx,
      });
      return true;
    }

    case "crepe": {
      fighter.state = "counter_stance";
      fighter.stateTimer = 0;
      fighter.stateDur = 28;
      fighter.counterWindow = isEx ? 24 : 18;
      fighter.counterTriggered = false;
      fighter.hasHit = false;
      fighter.vx = 0;
      fighter.uniqueCooldown = 58;
      if (isEx) fighter.exFlash = 18;
      emitSfx(state, "block");
      spawnParticles(state, rng, fighter.x, fighter.y - 104, "#f59e0b", 12, 4.8);
      addSpeech(
        state,
        fighter.side,
        "AUTOCRÍTICA PREVENTIVA!! DESDE JÁ ME RETRATO!!",
        "#fef3c7",
        "#92400e",
        80,
      );
      return true;
    }

    case "gaiofato": {
      if (state.burnoutGag && state.burnoutGag.owner === fighter.side) {
        enterUniqueMelee(state, fighter, rng, {
          vx: isEx ? 12.8 : 10.2,
          cooldown: 48,
          color: "#facc15",
          speech: "CHOQUE DO PURISMO!!",
          bg: "#eab308",
          isEx,
        });
        return true;
      }
      fighter.state = "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 22;
      fighter.hasHit = true;
      fighter.uniqueCooldown = 115;
      if (isEx) fighter.exFlash = 18;
      const gagX = Math.max(76, Math.min(STAGE_WIDTH - 76, fighter.x - fighter.facing * 92));
      state.burnoutGag = {
        owner: fighter.side,
        x: gagX,
        y: GROUND_Y,
        facing: fighter.facing,
        timer: isEx ? 56 : 74,
        maxTimer: isEx ? 56 : 74,
        stabbed: false,
      };
      emitSfx(state, "whiff");
      addSpeech(
        state,
        fighter.side,
        "TAVA CONCILIANDO DEMAIS, BURNOUTINHO!! SOBE MEU EGO!!",
        "#111",
        "#facc15",
        95,
      );
      emitChat(state, "🔪⚡ PIKACHU CHAMOU MINI BURNOUT! BATA NELE PARA INTERROMPER!", {
        name: "pikachu_do_lider",
        color: "#facc15",
      });
      return true;
    }

    case "pescador_mmt": {
      const hasBobber = state.projectiles.some(
        (pr) => pr.owner === fighter.side && pr.kind === "bobber_trap",
      );
      if (hasBobber && !isEx) {
        addFloatingText(state, fighter.x, fighter.y - 166, "BOIA JÁ ARMADA!", "#38bdf8", 14);
        return false;
      }
      fighter.state = "unique";
      fighter.stateTimer = 0;
      fighter.stateDur = 24;
      fighter.hasHit = false;
      fighter.uniqueCooldown = 86;
      if (isEx) fighter.exFlash = 18;
      emitSfx(state, "whiff");
      addSpeech(state, fighter.side, "TOMA BOIA-ARMADILHA DA MMT!!", "#e0f2fe", "#0369a1", 85);
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 52,
        y: fighter.y - 96,
        vx: fighter.facing * (isEx ? 8.4 : 6.8),
        vy: -5.8,
        gravity: 0.34,
        trapGround: true,
        trapArmed: false,
        exBoost: isEx,
        w: isEx ? 64 : 54,
        h: isEx ? 64 : 54,
        dmg: isEx ? 15 : 11,
        text: isEx ? "BOIA EX!!" : "BOIA MMT!",
        kind: "bobber_trap",
        life: 175,
      });
      return true;
    }

    case "grande_lider": {
      enterUniqueMelee(state, fighter, rng, {
        stateName: "special_forward",
        vx: isEx ? 14.4 : 12.2,
        vy: -3.2,
        armor: 1,
        cooldown: 68,
        color: "#ef4444",
        speech: isEx ? "RACHE EX IMEDIATAMENTE!!" : "RACHE IMEDIATAMENTE!!",
        bg: "#991b1b",
        textColor: "#fff",
        isEx,
      });
      return true;
    }

    case "stalin_vargas": {
      const dist = Math.abs(target.x - fighter.x);
      if (isEx || dist > 145) {
        enterUniqueMelee(state, fighter, rng, {
          stateName: "special_forward",
          vx: isEx ? 13.8 : 11.2,
          vy: -2.0,
          armor: isEx ? 2 : 1,
          cooldown: 76,
          color: "#84cc16",
          speech: isEx ? "OMBRADA EX DO BNDES!!" : "OMBRADA DO BNDES!!",
          bg: "#365314",
          textColor: "#facc15",
          isEx,
        });
        return true;
      }
      fighter.state = "unique_alt";
      fighter.stateTimer = 0;
      fighter.stateDur = 26;
      fighter.hasHit = true;
      fighter.uniqueCooldown = 78;
      fighter.vx = fighter.facing * 5.2;
      addSpeech(
        state,
        fighter.side,
        "EXPURGO IDEOLÓGICO!! ASSINA O PROJETO NACIONAL!!",
        "#fef08a",
        "#7f1d1d",
        95,
      );
      if (target.y >= GROUND_Y - 40 && target.invuln <= 0) {
        emitSfx(state, "crack");
        spawnParticles(state, rng, target.x, target.y - 88, "#f97316", 22, 7.5);
        applyDamage(state, fighter, target, 17, 11.5, -7.4, true, false, input, rng, undefined, {
          unblockable: true,
          hardKnockdown: true,
        });
      } else {
        emitSfx(state, "whiff");
        addFloatingText(state, fighter.x, fighter.y - 180, "EXPURGO ERROU!", "#94a3b8", 16);
      }
      return true;
    }
  }
}

export function triggerExAction(
  state: GameState,
  fighter: Fighter,
  input: Readonly<DirectionalInput>,
  rng: Rng,
): boolean {
  if (fighter.meter < EX_METER_COST) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 166, "PRECISA DE 50% BARRA!", "#94a3b8", 13);
    }
    return false;
  }
  const executed = triggerUniqueAction(state, fighter, input, rng, true);
  if (!executed) return false;
  fighter.meter = Math.max(0, fighter.meter - EX_METER_COST);
  state.hitstop = Math.max(state.hitstop, 5);
  state.superFlash = Math.max(state.superFlash, 8);
  addFloatingText(state, fighter.x, fighter.y - 196, "EX!! (-50%)", "#fde047", 19);
  return true;
}
