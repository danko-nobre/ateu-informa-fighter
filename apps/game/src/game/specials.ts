import { ARENA_WIDTH, GROUND_Y } from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { PEDRO_RANTS } from "./roster";
import { addSpeech, pickRandom, scheduleAction, spawnAfterimage } from "./state";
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
  "GLOBALISTAS!!",
  "FETO NA PEPSI!!",
  "VACINA É CHIP!!",
  "PANDEMIA É FARSA!!",
  "GRAMSCISMO!!",
] as const;

const NANDO_MUSTANG_LINES = [
  "MUSTANG FAKE!",
  "NÃO É OPALA!",
  "FIBRA DE VIDRO!",
  "SHELBY DA SHOPEE!",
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
    const conspiracy = pickRandom(VELHO_FASCISTA_CONSPIRACIES, rng);
    addSpeech(state, fighter.side, conspiracy, "#f5f5f4", "#44403c");
    emitSfx(state, "special");
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 52,
      y: fighter.y - 84,
      vx: fighter.facing * 9.2,
      vy: 0,
      w: 118,
      h: 40,
      dmg: 12,
      text: conspiracy,
      kind: "pipe_smoke",
      life: 100,
    });
    emitChat(state, `💀 VELHO FASCISTA MORTO BAFOROU: "${conspiracy}"`, {
      name: "guru_do_cachimbo",
      color: "#a8a29e",
    });
    return;
  }

  if (opp.specialType === "fake_mustang") {
    const label = pickRandom(NANDO_MUSTANG_LINES, rng);
    addSpeech(state, fighter.side, label, "#fef08a", "#78350f");
    emitSfx(state, "jet");
    state.projectiles.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 58,
      y: GROUND_Y - 28,
      vx: fighter.facing * 10.6,
      vy: 0,
      w: 112,
      h: 44,
      dmg: 13,
      text: label,
      kind: "fake_mustang",
      life: 98,
    });
    emitChat(state, `🚗 NANDO & TEEN JOGARAM O MUSTANG FALSO: "${label}"`, {
      name: "mestres_do_mustang",
      color: "#eab308",
    });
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
