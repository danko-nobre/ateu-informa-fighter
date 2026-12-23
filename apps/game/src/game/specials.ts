import { ARENA_WIDTH, GROUND_Y } from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { PEDRO_RANTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  pickRandom,
  scheduleAction,
  spawnAfterimage,
  spawnParticles,
} from "./state";
import type { Fighter, GameState, Rng } from "./types";

const GRANDE_LIDER_ACCUSATIONS = [
  "CARL SCHMITT É GIGANTE!",
  "NEOLIBERAL!",
  "E O PATÊ HEIN?!",
  "LULA NEOLIBERAL!",
  "ISSO É DESVIO ELEITOREIRO!",
  "RACHE IMEDIATAMENTE!",
  "FALTA LÍDER!",
  "EU SOU O LÍDER!!!",
  "EU SOU O GRANDE LÍDERRRRRRRRRR!!!!!!!!!!",
] as const;

const VELHO_FASCISTA_CONSPIRACIES = [
  "FETO NA PEPSI!!",
  "VACINA É CHIP!!",
  "TERRA PLANA?!",
  "FORO DE SP!!",
  "GRAMSCISMO!!",
] as const;

const NANDO_MUSTANG_LINES = [
  "MUSTANG DA SHOPEE!",
  "NÃO É OPALA!",
  "A FIBRA AGUENTA!",
  "SHELBY FAKE!",
] as const;

const NANDO_RIFF_LINES = [
  "PARA DE APERTAR MEU SACO, SUPER TEEN!!",
  "QUE PORCARIA É ESSA?!",
  "REVIEW NOTA ZERO!!",
  "SOLO DA INDIGNAÇÃO!!",
  "WAGNER, AUMENTA O SOM!!",
] as const;

const PAVANATON_COIN_LINES = [
  "CONTEMPLE MEU CAPITAL!",
  "CHUVA DE OURO!",
  "PIRÂMIDE!",
  "MOEDA DO FARAÓ!",
] as const;

export function triggerSpecialAction(state: GameState, fighter: Fighter, rng: Rng): void {
  if (fighter.specialCooldown > 0) return;

  fighter.state = "special";
  fighter.stateTimer = 0;
  fighter.stateDur = 28;
  fighter.hasHit = false;
  fighter.specialCooldown = 46;
  spawnAfterimage(state, fighter);

  if (fighter.isPlayer) {
    const rant = pickRandom(PEDRO_RANTS, rng);
    addSpeech(state, fighter.side, rant.text, "#111", "#facc15");
    emitSfx(state, "special");
    emitVoice(state, rant.voice);
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 52,
      y: fighter.y - 84,
      vx: fighter.facing * 9.8,
      vy: 0,
      w: 96,
      h: 36,
      dmg: 11,
      text: rant.orb,
      kind: "rant",
      life: 95,
    });
    if (rng() < 0.5) {
      emitChat(state, '"CALA A BOCA MOLEQUE" KKKKKKK O PEDRO CORINGOU');
    }
    return;
  }

  const opp = fighter.opp;
  if (!opp) return;

  addSpeech(state, fighter.side, opp.specialName, "#fff", opp.color);

  if (opp.specialType === "jet") {
    emitSfx(state, "jet");
    state.jets.push({
      owner: fighter.side,
      x: fighter.facing < 0 ? ARENA_WIDTH + 100 : -100,
      y: 120,
      vx: fighter.facing * 12.5,
      dropped: false,
    });
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 42,
      y: fighter.y - 72,
      vx: fighter.facing * 7.5,
      vy: -2.2,
      gravity: 0.12,
      w: 52,
      h: 34,
      dmg: 10,
      text: "MARX",
      kind: "book",
      life: 100,
    });
    return;
  }

  if (opp.specialType === "f50_missiles") {
    emitSfx(state, "jet");
    for (const mi of [0, 1]) {
      scheduleAction(state, mi * 8, {
        kind: "spawn_projectile",
        projectile: {
          owner: fighter.side,
          x: fighter.x + fighter.facing * 54,
          y: fighter.y - 68 - mi * 34,
          vx: fighter.facing * (10.2 + mi * 1.2),
          vy: 0,
          w: 64,
          h: 22,
          dmg: 9,
          text: "F-50",
          kind: "hmissile",
          life: 95,
        },
      });
    }
    return;
  }

  if (opp.specialType === "pipe_smoke") {
    if (rng() < 0.58) {
      const conspiracy = pickRandom(VELHO_FASCISTA_CONSPIRACIES, rng);
      addSpeech(state, fighter.side, conspiracy, "#f5f5f4", "#44403c");
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 54,
        y: fighter.y - 84,
        vx: fighter.facing * 8.4,
        vy: 0,
        drag: 0.962,
        drainMeter: 12,
        w: 112,
        h: 54,
        dmg: 11,
        text: conspiracy,
        kind: "pipe_smoke",
        life: 125,
      });
      emitChat(state, `💀 VELHO FASCISTA MORTO SOLTOU NUVEM TÓXICA: "${conspiracy}"`, {
        name: "guru_do_cachimbo",
        color: "#a8a29e",
      });
    } else {
      addSpeech(state, fighter.side, "VOCÊ É UM ANALFABETO FUNCIONAL!!", "#f5f5f4", "#581c87", 95);
      emitSfx(state, "thunder");
      state.shake = 10;
      const heal = Math.min(5, fighter.maxHp - fighter.hp);
      if (heal > 0) {
        fighter.hp += heal;
        addFloatingText(
          state,
          fighter.x,
          fighter.y - 178,
          `OLAVÃO TEM RAZÃO +${heal} HP`,
          "#c084fc",
          15,
        );
      }
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 26,
        y: GROUND_Y,
        r: 22,
        maxR: 215,
        hasHit: false,
        color: "#a855f7",
        dmg: 10,
        drainMeter: 14,
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 90, "#a855f7", 18, 6.5);
      emitChat(state, '💀 VELHO FASCISTA BERROU: "VOCÊ É UM ANALFABETO FUNCIONAL!!" (-PISTOLA)', {
        name: "guru_do_cachimbo",
        color: "#c084fc",
      });
    }
    return;
  }

  if (opp.specialType === "fake_mustang") {
    if (rng() < 0.5) {
      const label = pickRandom(NANDO_MUSTANG_LINES, rng);
      addSpeech(state, fighter.side, label, "#fef08a", "#78350f");
      emitSfx(state, "jet");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 58,
        y: GROUND_Y - 28,
        vx: fighter.facing * 10.4,
        vy: 0,
        shatterOnHit: true,
        w: 112,
        h: 44,
        dmg: 13,
        text: label,
        kind: "fake_mustang",
        life: 98,
      });
      emitChat(state, `🚗 NANDO & TEEN JOGARAM O MUSTANG DE FIBRA: "${label}"`, {
        name: "mestres_do_mustang",
        color: "#eab308",
      });
    } else {
      const shout = pickRandom(NANDO_RIFF_LINES, rng);
      addSpeech(state, fighter.side, shout, "#fef08a", "#9a3412", 95);
      emitSfx(state, "special");
      const notes = ["♪", "♫", "⚡"] as const;
      for (let i = 0; i < notes.length; i++) {
        const baseY = fighter.y - 84 - (i % 2) * 18;
        scheduleAction(state, i * 8, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 52,
            y: baseY,
            baseY,
            vx: fighter.facing * (9.2 + i * 0.5),
            vy: 0,
            waveAmp: 34,
            waveFreq: 0.22,
            age: i * 4,
            w: 44,
            h: 44,
            dmg: 7,
            text: notes[i] ?? "♪",
            kind: "guitar_note",
            life: 96,
          },
        });
      }
      emitChat(state, `🎸 NANDO SOLOU A GUITARRA DE R$ 49,90: "${shout}"`, {
        name: "mestres_do_mustang",
        color: "#facc15",
      });
    }
    return;
  }

  if (opp.specialType === "golden_coin") {
    const label = pickRandom(PAVANATON_COIN_LINES, rng);
    addSpeech(state, fighter.side, label, "#fef9c3", "#a16207");
    emitSfx(state, "special");
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 52,
      y: fighter.y - 84,
      vx: fighter.facing * 10.4,
      vy: 0,
      w: 56,
      h: 56,
      dmg: 12,
      text: "$",
      kind: "golden_coin",
      life: 100,
    });
    emitChat(state, `🪙 PAVANATON ARREMESSOU OURO DO FARAÓ: "${label}"`, {
      name: "farao_do_capital",
      color: "#facc15",
    });
    return;
  }

  if (opp.specialType === "sectario_wave") {
    const accusation = pickRandom(GRANDE_LIDER_ACCUSATIONS, rng);
    fighter.meter = Math.min(100, fighter.meter + 10);
    addSpeech(state, fighter.side, accusation, "#fff", "#991b1b");
    emitSfx(state, "thunder");
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 54,
      y: fighter.y - 86,
      vx: fighter.facing * 10.2,
      vy: 0,
      w: 128,
      h: 42,
      dmg: 13,
      text: accusation,
      kind: "sectario",
      life: 100,
    });
    emitChat(state, `GRANDE LÍDER ACUSOU DE: "${accusation}"`, {
      name: "grande_lider_oficial",
      color: "#ef4444",
    });
    return;
  }

  if (opp.specialType === "siberia") {
    if (rng() < 0.62) {
      addSpeech(state, fighter.side, "BANIMENTO PARA SIBÉRIA!!", "#e0f2fe", "#0284c7", 100);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 64,
        y: fighter.y - 94,
        vx: fighter.facing * 9.8,
        vy: 0,
        w: 96,
        h: 42,
        dmg: 10,
        text: "SIBÉRIA!",
        kind: "ice",
        life: 105,
      });
      emitChat(state, "❄️ STALIN-VARGAS MANDOU BANIMENTO PARA SIBÉRIA!!", {
        name: "estado_novo_urss",
        color: "#38bdf8",
      });
    } else {
      addSpeech(state, fighter.side, "COLETIVIZAÇÃO TOTAL!!", "#fff", "#991b1b", 100);
      emitSfx(state, "thunder");
      state.vortex = {
        owner: fighter.side,
        x: fighter.x + fighter.facing * 120,
        y: GROUND_Y - 80,
        timer: 62,
        maxTimer: 62,
        hitTick: 0,
      };
      emitChat(state, "☭ COLETIVIZAÇÃO TOTAL!! PUXANDO TODO MUNDO PRO CENTRO!!", {
        name: "estado_novo_urss",
        color: "#ef4444",
      });
    }
    return;
  }

  emitSfx(state, "special");
  state.projectiles.push({
    owner: fighter.side,
    x: fighter.x + fighter.facing * 46,
    y: fighter.y - 80,
    vx: fighter.facing * 8.4,
    vy: 0,
    w: 96,
    h: 36,
    dmg: 11,
    text: opp.projText,
    kind: opp.specialType,
    life: 100,
  });
}
