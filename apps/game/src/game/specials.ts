import { applyDamage } from "./combat";
import {
  ARENA_WIDTH,
  GROUND_Y,
  MAX_ACTIVE_SPECIAL_PROJECTILES,
  SPECIAL_HEAVY_COOLDOWN_TICKS,
  SPECIAL_LIGHT_COOLDOWN_TICKS,
  SPECIAL_STARTUP_TICKS,
  STAGE_WIDTH,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { getFighterMeleeSpec } from "./frame-data";
import { addGoldenFrogMeter } from "./golden-frog";
import { PEDRO_EVIL_RANTS, PEDRO_RANTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  getOpponentFighter,
  pickRandom,
  scheduleAction,
  scheduleLaneTelegraph,
  scheduleTelegraphedProjectile,
  spawnAfterimage,
  spawnParticles,
} from "./state";
import type { Fighter, FighterSide, GameState, Rng, SpecialDirection } from "./types";
import { getFighterVfxAnchor } from "./vfx-anchors";

const GRANDE_LIDER_ACCUSATIONS = [
  "CARL SCHMITT É GIGANTE!",
  "NEOLIBERAL!",
  "E O PATÊ HEIN?!",
  "LULA É NEOLIBERAL!",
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
  "SOLO DA INDIGNAÇÃO!!",
  "SUPER TEEN, AUMENTA O SOM!!",
] as const;

const PAVANATON_COIN_LINES = [
  "CONTEMPLE MEU CAPITAL!",
  "CHUVA DE OURO!",
  "PIRÂMIDE!",
  "MOEDA DO FARAÓ!",
] as const;

const DEPUTADO_REELS_POOP_LINES = [
  "PIX TAXADO!!",
  "LAUDO DE IA!!",
  "90 BILHÕES!!",
  "BANHEIRO UNISSEX!!",
  "CENSURA!!",
] as const;

const PLAYER_SPECIAL_COOLDOWN_TICKS = 62;
const NEUTRAL_DIR = { left: false, right: false, up: false, down: false } as const;

export function countActiveSpecialProjectiles(
  state: Readonly<GameState>,
  owner: FighterSide,
): number {
  let count = 0;
  for (const pr of state.projectiles) {
    if (pr.owner === owner && !pr.isSuper && pr.dmg > 0) count++;
  }
  return count;
}

export function triggerSpecialAction(
  state: GameState,
  fighter: Fighter,
  rng: Rng,
  direction: SpecialDirection = "neutral",
): void {
  if (fighter.specialCooldown > 0) return;

  if (direction === "down") {
    fighter.state = "special_down";
    fighter.stateTimer = 0;
    fighter.stateDur = getFighterMeleeSpec(fighter, "special_down")?.duration ?? 28;
    fighter.hasHit = false;
    fighter.chainCount = 0;
    fighter.vx = fighter.facing * 4.4;
    fighter.vy = -10.8;
    fighter.specialCooldown = fighter.isPlayer ? 54 : 64;
    fighter.armorHits =
      fighter.opp?.id === "stalin_vargas"
        ? 2
        : fighter.opp?.id === "grande_lider" || fighter.opp?.id === "pavanaton"
          ? 1
          : 0;
    spawnAfterimage(state, fighter);
    emitSfx(state, "special");
    spawnParticles(
      state,
      rng,
      fighter.x,
      GROUND_Y - 8,
      fighter.isPlayer ? "#facc15" : "#38bdf8",
      12,
      5.5,
    );
    if (fighter.isPlayer) {
      if (fighter.playerId === "pedro_evil") {
        addSpeech(state, fighter.side, "ASCENSÃO DA CLAREZA!!", "#111", "#facc15", 85);
        addGoldenFrogMeter(state, 10);
      } else {
        addSpeech(state, fighter.side, "CALMA É O CARALHO!!", "#111", "#fde047", 85);
      }
    } else if (fighter.opp?.id === "pescador_mmt") {
      addSpeech(state, fighter.side, "NÃO SUBA O TOM!! VARA ANTIAÉREA!!", "#e0f2fe", "#0369a1", 85);
    } else if (fighter.opp?.id === "grande_lider") {
      addSpeech(state, fighter.side, "FALTA SUPINO!!", "#fef08a", "#991b1b", 85);
    } else if (fighter.opp?.id === "stalin_vargas") {
      addSpeech(state, fighter.side, "PROJETO NACIONAL!!", "#facc15", "#365314", 85);
    }
    return;
  }

  if (direction === "back") {
    fighter.state = "counter_stance";
    fighter.stateTimer = 0;
    fighter.stateDur = 28;
    fighter.counterWindow = 18;
    fighter.counterTriggered = false;
    fighter.hasHit = false;
    fighter.chainCount = 0;
    fighter.vx = 0;
    fighter.specialCooldown = fighter.isPlayer ? 66 : 78;
    fighter.armorHits = fighter.opp?.id === "stalin_vargas" ? 2 : 0;
    emitSfx(state, "block");
    spawnParticles(state, rng, fighter.x, fighter.y - 104, "#38bdf8", 10, 4.2);
    if (fighter.isPlayer) {
      addSpeech(
        state,
        fighter.side,
        fighter.playerId === "pedro_evil" ? "TEM QUE TER CLAREZA!!" : "CALMA AÍ, MOLEQUE!!",
        "#111",
        "#facc15",
        70,
      );
    } else if (fighter.opp?.id === "pescador_mmt") {
      addSpeech(state, fighter.side, "VAMOS TER MATURIDADE!!", "#e0f2fe", "#0369a1", 75);
    } else if (fighter.opp?.id === "grande_lider") {
      addSpeech(state, fighter.side, "TREINO E TEORIA!!", "#fef08a", "#991b1b", 75);
    } else if (fighter.opp?.id === "stalin_vargas") {
      addSpeech(state, fighter.side, "FRENTE PATRIÓTICA!!", "#facc15", "#365314", 75);
    }
    return;
  }

  if (direction === "forward") {
    if (fighter.opp?.id === "pescador_mmt") {
      const hasBobber = state.projectiles.some(
        (pr) => pr.owner === fighter.side && pr.kind === "bobber_trap",
      );
      if (hasBobber) {
        triggerSpecialAction(state, fighter, rng, "neutral");
        return;
      }
      fighter.state = "special";
      fighter.stateTimer = 0;
      fighter.stateDur = 26;
      fighter.hasHit = false;
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      emitSfx(state, "whiff");
      addSpeech(state, fighter.side, "TOMA ISCA DA MMT!!", "#e0f2fe", "#0369a1", 90);
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 52,
        y: fighter.y - 96,
        vx: fighter.facing * 6.8,
        vy: -5.8,
        gravity: 0.34,
        trapGround: true,
        trapArmed: false,
        w: 54,
        h: 54,
        dmg: 11,
        text: "BOIA MMT!",
        kind: "bobber_trap",
        life: 160,
      });
      return;
    }

    fighter.state = "special_forward";
    fighter.stateTimer = 0;
    fighter.stateDur = getFighterMeleeSpec(fighter, "special_forward")?.duration ?? 28;
    fighter.hasHit = false;
    fighter.chainCount = 0;
    fighter.specialCooldown = fighter.isPlayer ? 62 : 76;
    const isStalin = fighter.opp?.id === "stalin_vargas";
    const isLider = fighter.opp?.id === "grande_lider";
    const isPav = fighter.opp?.id === "pavanaton";
    fighter.armorHits = isStalin ? 2 : isLider || isPav ? 1 : 0;
    fighter.vx = fighter.facing * (isStalin ? 11.4 : isLider ? 12.6 : 12.2);
    fighter.vy = isStalin ? -2.2 : -3.8;
    spawnAfterimage(state, fighter);
    emitSfx(state, isStalin || isLider ? "crack" : "special");
    spawnParticles(state, rng, fighter.x - fighter.facing * 18, GROUND_Y - 12, "#facc15", 14, 6);
    if (fighter.isPlayer) {
      if (fighter.playerId === "pedro_evil") {
        addSpeech(state, fighter.side, "INVESTIDA DA CLAREZA!!", "#111", "#facc15", 85);
        addGoldenFrogMeter(state, 12);
      } else {
        addSpeech(state, fighter.side, "VAI LER UM LIVRO, ANIMAL!!", "#111", "#fde047", 85);
      }
    } else if (isStalin) {
      addSpeech(state, fighter.side, "OMBRADA DO BNDES!!", "#facc15", "#365314", 90);
      emitChat(state, "🏭 STALIN-VARGAS ATIVOU OMBRADA BLINDADA DO BNDES (SUPER ARMOR!!)", {
        name: "projeto_nacional_v47",
        color: "#f97316",
      });
    } else if (isLider) {
      addSpeech(state, fighter.side, "RACHE IMEDIATAMENTE!!", "#fff", "#991b1b", 90);
    } else if (isPav) {
      addSpeech(state, fighter.side, "INVESTIDA DO FARAÓ!!", "#fef9c3", "#a16207", 85);
    }
    return;
  }

  if (countActiveSpecialProjectiles(state, fighter.side) >= MAX_ACTIVE_SPECIAL_PROJECTILES) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 166, "AGUARDE O PROJÉTIL!", "#94a3b8", 13);
    }
    return;
  }

  fighter.state = "special";
  fighter.stateTimer = 0;
  fighter.stateDur = 28;
  fighter.hasHit = false;
  fighter.chainCount = 0;
  fighter.specialCooldown = fighter.isPlayer
    ? PLAYER_SPECIAL_COOLDOWN_TICKS
    : SPECIAL_LIGHT_COOLDOWN_TICKS;
  spawnAfterimage(state, fighter);

  if (fighter.isPlayer) {
    const specialAnchor = getFighterVfxAnchor(fighter, "special");
    const spawnX = fighter.x + fighter.facing * specialAnchor.offsetX;
    const spawnY = fighter.y + specialAnchor.offsetY;
    const isAir = direction === "air";
    if (isAir) {
      fighter.vy = Math.min(fighter.vy, -4.4);
      fighter.vx = -fighter.facing * 2.2;
    }
    if (fighter.playerId === "pedro_evil") {
      const rant = pickRandom(PEDRO_EVIL_RANTS, rng);
      addSpeech(state, fighter.side, rant.text, "#111", "#facc15", 120);
      emitSfx(state, "thunder");
      emitVoice(state, rant.voice);
      spawnParticles(state, rng, spawnX - fighter.facing * 14, spawnY, "#facc15", 14, 6);
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * (isAir ? 10.2 : 11.4),
        vy: isAir ? 4.8 : 0,
        w: 98,
        h: 36,
        dmg: 12,
        text: rant.orb,
        kind: "clarity_bolt",
        life: 95,
      });
      if (rng() < 0.55) {
        emitChat(state, "⚡👑 TEM QUE TER CLAREZA!! O PEDRO EVIL LANÇOU O RAIO OLÍMPICO!!", {
          name: "sapo_dourado_oficial",
          color: "#facc15",
        });
      }
      return;
    }

    const rant = pickRandom(PEDRO_RANTS, rng);
    addSpeech(state, fighter.side, rant.text, "#111", "#facc15");
    emitSfx(state, "special");
    emitVoice(state, rant.voice);
    state.projectiles.push({
      owner: fighter.side,
      x: spawnX,
      y: spawnY,
      vx: fighter.facing * (isAir ? 9.2 : 9.8),
      vy: isAir ? 4.6 : 0,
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

  emitSfx(state, "whiff");
  scheduleAction(state, SPECIAL_STARTUP_TICKS, {
    kind: "execute_special",
    owner: fighter.side,
  });
}

export function executePendingSpecial(state: GameState, fighter: Fighter, rng: Rng): void {
  const opp = fighter.opp;
  if (!opp) return;

  const target = getOpponentFighter(state, fighter.side);
  const dist = Math.abs(target.x - fighter.x);

  if (opp.specialType === "jet") {
    if (dist < 240 && rng() < 0.58) {
      fighter.vx = fighter.facing * 12.2;
      spawnAfterimage(state, fighter);
      addSpeech(state, fighter.side, "MOGGADO!! BASED!!", "#fff", "#dc2626", 85);
      emitSfx(state, "special");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 42,
        y: GROUND_Y,
        r: 18,
        maxR: 165,
        hasHit: false,
        dmg: 10,
      });
      spawnParticles(state, rng, fighter.x + fighter.facing * 24, GROUND_Y - 12, "#ef4444", 16, 6);
      emitChat(state, '🧱 TIJOLO METEU AVANÇO RUSHDOWN "MOGGADO!!"', {
        name: "tijolo_da_revolucao",
        color: "#ef4444",
      });
      return;
    }

    fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
    addSpeech(state, fighter.side, opp.specialName, "#fff", opp.color);
    emitSfx(state, "jet");
    const f50Lines = [
      "BASED!! RADAR TRAVADO!!",
      "MOGGADO DO AR!! VRRRUUUUM!!",
      "APOIO AÉREO DO TWITTER!!",
      "MBL TAVA CERTO!! FOGO!!",
    ] as const;
    addSpeech(state, "f50", pickRandom(f50Lines, rng), "#fff", "#0284c7", 90);
    scheduleLaneTelegraph(state, 0, 22, fighter.facing < 0, 120, "#38bdf8", {
      kind: "spawn_jet",
      entry: {
        owner: fighter.side,
        x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 100 : state.cameraX - 100,
        y: 120,
        vx: fighter.facing * 12.5,
        dropped: false,
      },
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

  if (opp.specialType === "mate_boil") {
    const roll = rng();
    if (roll < 0.42) {
      const mateLines = [
        "ERVA-MATE A 80 GRAUS, GURI!!",
        "MATE AMARGO CONTRA O NEOLIBERALISMO!!",
        "BAH TCHÊ!! TOMA ESSA ÁGUA FERVENDO!!",
      ] as const;
      const line = pickRandom(mateLines, rng);
      addSpeech(state, fighter.side, line, "#dcfce7", "#14532d", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 50,
        y: fighter.y - 78,
        vx: fighter.facing * 8.2,
        vy: 0,
        drag: 0.962,
        drainMeter: 8,
        drainLabel: "MATE AMARGO! -ULT",
        drainColor: "#4ade80",
        w: 76,
        h: 48,
        dmg: 10,
        text: "80°C!",
        kind: "mate_splash",
        life: 120,
      });
      spawnParticles(
        state,
        rng,
        fighter.x + fighter.facing * 44,
        fighter.y - 82,
        "#22c55e",
        14,
        5.5,
      );
      emitChat(state, `🧉 CHIMARRÃO DA REVOLUÇÃO JOGOU ERVA-MATE FERVENTE: "${line}"`, {
        name: "chimarrao_da_revolucao",
        color: "#4ade80",
      });
    } else if (roll < 0.72) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "RODA DE CHIMARRÃO DO DCE!! ISSO É CONCILIAÇÃO, TCHÊ!!",
        "#dcfce7",
        "#166534",
        100,
      );
      emitSfx(state, "thunder");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 24,
        y: GROUND_Y,
        r: 20,
        maxR: 225,
        hasHit: false,
        color: "#22c55e",
        dmg: 10,
        drainMeter: 10,
        drainLabel: "BAH TCHÊ! -ULT",
        drainColor: "#4ade80",
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#22c55e", 18, 6);
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#f8fafc", 12, 5);
      emitChat(state, '🧉💨 CHIMARRÃO SOLTOU VAPOR DE ERVA-MATE DO DCE!! "BAH TCHÊ!!"', {
        name: "chimarrao_da_revolucao",
        color: "#4ade80",
      });
    } else {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "VEM TIJOLO!! VAMOS MOGGAR ESSE PELEGO NO TWITTER!!",
        "#dcfce7",
        "#15803d",
        100,
      );
      emitSfx(state, "special");
      scheduleLaneTelegraph(state, 0, 20, fighter.facing < 0, GROUND_Y - 54, "#22c55e", {
        kind: "spawn_stampede",
        entry: {
          owner: fighter.side,
          sheetKey: "tijolo",
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
          y: GROUND_Y,
          vx: fighter.facing * 9.8,
          hasHit: false,
        },
      });
      emitChat(state, "🧱🧉 CHIMARRÃO CHAMOU O TIJOLO DA REVOLUÇÃO PRA TURMINHA DO TWITTER!!", {
        name: "tijolo_da_revolucao",
        color: "#ef4444",
      });
    }
    return;
  }

  if (opp.specialType === "f50_missiles") {
    emitSfx(state, "jet");
    if (rng() < 0.58) {
      addSpeech(state, fighter.side, "MÍSSEIS F-50!", "#fff", opp.color);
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
    } else {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(state, fighter.side, "RADAR TRAVADO!! BOMBA AÉREA!!", "#fff", "#0284c7", 90);
      const dropX = Math.max(96, Math.min(STAGE_WIDTH - 96, target.x + (rng() * 60 - 30)));
      scheduleTelegraphedProjectile(
        state,
        0,
        24,
        {
          owner: fighter.side,
          x: dropX,
          y: -24,
          vx: 0,
          vy: 8.8,
          w: 30,
          h: 42,
          dmg: 12,
          text: "BASED!",
          kind: "missile",
          life: 84,
        },
        "#38bdf8",
        "whiff",
      );
      emitChat(state, "✈️ CAÇA F-50 TRAVOU RADAR E SOLTOU BOMBA TELEGRAFADA!!", {
        name: "caca_f50_proletario",
        color: "#38bdf8",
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
        vx: fighter.facing * 8.0,
        vy: 0,
        drag: 0.96,
        drainMeter: 10,
        drainLabel: "GLOBALISTA! -ULT",
        drainColor: "#c084fc",
        w: 112,
        h: 54,
        dmg: 10,
        text: conspiracy,
        kind: "pipe_smoke",
        life: 125,
      });
      emitChat(state, `💀 VELHO FASCISTA MORTO SOLTOU NUVEM TÓXICA: "${conspiracy}"`, {
        name: "guru_do_cachimbo",
        color: "#a8a29e",
      });
    } else {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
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
        drainMeter: 12,
        drainLabel: "ANALFABETO! -ULT",
        drainColor: "#c084fc",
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
      fighter.specialCooldown = 92;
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
    if (rng() < 0.55) {
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 52,
        y: fighter.y - 104,
        vx: fighter.facing * 9.2,
        vy: -3.2,
        gravity: 0.34,
        bouncesLeft: 2,
        w: 54,
        h: 54,
        dmg: 12,
        text: "$",
        kind: "golden_coin",
        life: 115,
      });
    } else {
      fighter.specialCooldown = 96;
      const offsets = [
        { dx: 54, dy: -116 },
        { dx: 34, dy: -66 },
        { dx: 74, dy: -66 },
      ] as const;
      for (const off of offsets) {
        state.projectiles.push({
          owner: fighter.side,
          x: fighter.x + fighter.facing * off.dx,
          y: fighter.y + off.dy,
          vx: fighter.facing * 8.8,
          vy: 0,
          w: 44,
          h: 44,
          dmg: 8,
          text: "$",
          kind: "golden_coin",
          life: 96,
        });
      }
    }
    emitChat(state, `🪙 PAVANATON ARREMESSOU OURO DO FARAÓ: "${label}"`, {
      name: "farao_do_capital",
      color: "#facc15",
    });
    return;
  }

  if (opp.specialType === "reels_poop") {
    const roll = rng();
    if (roll < 0.5) {
      const label = pickRandom(DEPUTADO_REELS_POOP_LINES, rng);
      addSpeech(state, fighter.side, `FALA GALERA!! ${label}`, "#fff", "#2563eb", 100);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 56,
        y: fighter.y - 96,
        vx: fighter.facing * 9.4,
        vy: 0,
        w: 64,
        h: 52,
        dmg: 11,
        text: label,
        kind: "poop",
        life: 105,
      });
      spawnParticles(state, rng, fighter.x + fighter.facing * 48, fighter.y - 96, "#78350f", 12, 5);
      emitChat(state, `💩📱 DEPUTADO REELS POSTOU UM REELS FALANDO BOSTA: "${label}"`, {
        name: "deputado_reels",
        color: "#60a5fa",
      });
    } else if (roll < 0.8) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "COMPARTILHA ESSE REELS!! ENGAJAMENTO ORGÂNICO!!",
        "#fff",
        "#1d4ed8",
        105,
      );
      emitSfx(state, "bleep");
      const heal = Math.min(4, fighter.maxHp - fighter.hp);
      if (heal > 0) {
        fighter.hp += heal;
        addFloatingText(
          state,
          fighter.x,
          fighter.y - 178,
          `ENGAJAMENTO +${heal} HP`,
          "#f43f5e",
          15,
        );
      }
      spawnParticles(state, rng, fighter.x, fighter.y - 110, "#f43f5e", 14, 5.5);
      const labels = ["PIX TAXADO!", "LAUDO DE IA!"] as const;
      for (let i = 0; i < labels.length; i++) {
        scheduleAction(state, i * 10, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 48,
            y: fighter.y - 102,
            vx: fighter.facing * (7.2 + i * 1.8),
            vy: -5.4 - i * 1.1,
            gravity: 0.25,
            w: 58,
            h: 48,
            dmg: 9,
            text: labels[i] ?? "FAKE NEWS!",
            kind: "poop",
            life: 105,
          },
        });
      }
      emitChat(state, "📱💩 DEPUTADO REELS ABRIU ENQUETE NO STORY E CHOVEU BOSTA NO CHAT!!", {
        name: "deputado_reels",
        color: "#60a5fa",
      });
    } else {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      fighter.vx = fighter.facing * 9.6;
      spawnAfterimage(state, fighter);
      addSpeech(
        state,
        fighter.side,
        "CORTE DE 15 SEGUNDOS!! SEM CONTEXTO!!",
        "#fff",
        "#1e40af",
        95,
      );
      emitSfx(state, "thunder");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 32,
        y: GROUND_Y,
        r: 20,
        maxR: 220,
        hasHit: false,
        color: "#92400e",
        dmg: 10,
        drainMeter: 10,
        drainLabel: "CORTE DE 15s! -ULT",
        drainColor: "#f59e0b",
      });
      spawnParticles(state, rng, fighter.x, GROUND_Y - 24, "#78350f", 18, 6);
      emitChat(state, "✂️📱 DEPUTADO REELS METEU CORTE DE 15 SEGUNDOS FORA DE CONTEXTO!!", {
        name: "deputado_reels",
        color: "#60a5fa",
      });
    }
    return;
  }

  if (opp.specialType === "templar_lore") {
    emitSfx(state, "special");
    if (rng() < 0.55) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(state, fighter.side, "FONTE: CONFIA NO PAI!!", "#fef9c3", "#991b1b", 95);
      scheduleLaneTelegraph(state, 0, 20, fighter.facing < 0, GROUND_Y - 54, "#facc15", {
        kind: "spawn_stampede",
        entry: {
          owner: fighter.side,
          sheetKey: "brasao_armas",
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
          y: GROUND_Y,
          vx: fighter.facing * 9.8,
          hasHit: false,
        },
      });
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 48,
        y: fighter.y - 96,
        vx: fighter.facing * 7.6,
        vy: -4.2,
        gravity: 0.22,
        w: 54,
        h: 40,
        dmg: 10,
        text: "MITOLOGIA!",
        kind: "templar_tome",
        life: 96,
      });
      emitChat(state, '⚔️ BRASÃO DE ARMAS INVOCOU CAVALEIRO MEDIEVAL: "SAMURAI É INFERIOR!!"', {
        name: "brasao_de_armas",
        color: "#ef4444",
      });
    } else {
      fighter.specialCooldown = 96;
      addSpeech(state, fighter.side, "FONTE: CONFIA NO PAI!!", "#fef9c3", "#7f1d1d", 95);
      const citations = ["FONTE: CONFIA!", "IMPÉRIO!", "MITOLOGIA!"] as const;
      for (let i = 0; i < citations.length; i++) {
        scheduleAction(state, i * 7, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 46,
            y: fighter.y - 94,
            vx: fighter.facing * (6.8 + i * 1.6),
            vy: -4.8 - i * 1.1,
            gravity: 0.24,
            w: 50,
            h: 38,
            dmg: 8,
            text: citations[i] ?? "FONTE!",
            kind: "templar_tome",
            life: 95,
          },
        });
      }
      emitChat(state, '📚 BRASÃO DESPEJOU REFERÊNCIAS BIBLIOGRÁFICAS: "FONTE: CONFIA NO PAI!!"', {
        name: "brasao_de_armas",
        color: "#f87171",
      });
    }
    return;
  }

  if (opp.specialType === "crepe_tactic") {
    const roll = rng();
    if (roll < 0.4) {
      const crepeLines = [
        "O GRANDE LÍDER JÁ EXPLICOU ISSO, COMPANHEIRO!!",
        "GRANDE LÍDER, VOCÊ É A CONSCIÊNCIA CRÍTICA DO NOSSO TEMPO!!",
        "O CIRO AVISOU!! CIRO 2030 AGORA VAI!!",
        "PLANO DE 200 PÁGINAS QUE NINGUÉM LEU!!",
      ] as const;
      const line = pickRandom(crepeLines, rng);
      addSpeech(state, fighter.side, line, "#fef3c7", "#92400e", 100);
      addSpeech(state, "cameo", "APROVADO, CREPE!! CONTINUE BAJULANDO!!", "#fff", "#dc2626", 85);
      emitSfx(state, "special");
      const baseY = fighter.y - 82;
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 50,
        y: baseY,
        baseY,
        vx: fighter.facing * 8.6,
        vy: 0,
        waveAmp: 30,
        waveFreq: 0.22,
        age: 0,
        w: 56,
        h: 52,
        dmg: 11,
        text: "JONES ME NOTA!",
        kind: "crepe_scroll",
        life: 105,
      });
      emitChat(state, `🥞🙏 O CREPE PEDIU A BENÇÃO DO GRANDE LÍDER: "${line}"`, {
        name: "fred_crepe",
        color: "#f59e0b",
      });
    } else if (roll < 0.72) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "PRECISAMOS CONTEXTUALIZAR!! VOCÊ FAZ LEITURA ANACRÔNICA!!",
        "#fef3c7",
        "#78350f",
        100,
      );
      emitSfx(state, "flex");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 26,
        y: GROUND_Y,
        r: 22,
        maxR: 230,
        hasHit: false,
        color: "#22c55e",
        dmg: 9,
        drainMeter: 12,
        drainLabel: "PASSADA DE PANO! -ULT",
        drainColor: "#4ade80",
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 88, "#facc15", 16, 6);
      spawnParticles(state, rng, fighter.x, fighter.y - 88, "#22c55e", 12, 5.5);
      emitChat(
        state,
        '🧹🇧🇷 O CREPE USOU PASSADA DE PANO VERDE-AMARELA!! "ANÁLISE CONCRETA!!" (-PISTOLA)',
        {
          name: "fred_crepe",
          color: "#fbbf24",
        },
      );
    } else {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      const ally = pickRandom(["gaiofato", "pescador_mmt"] as const, rng);
      const allyName = ally === "gaiofato" ? "PIKACHU DO LÍDER" : "PESCADOR DA MMT";
      addSpeech(
        state,
        fighter.side,
        `VEM ${allyName}!! OUROBOROS MAMATÓRIO EM CIMA DO GRANDE LÍDER!!`,
        "#fef3c7",
        "#92400e",
        105,
      );
      addSpeech(
        state,
        "cameo",
        "ISSO AÍ, CONTINUEM SE ELOGIANDO EM CÍRCULO EM VOLTA DE MIM!!",
        "#fff",
        "#dc2626",
        95,
      );
      emitSfx(state, "special");
      scheduleLaneTelegraph(state, 0, 20, fighter.facing < 0, GROUND_Y - 54, "#f59e0b", {
        kind: "spawn_stampede",
        entry: {
          owner: fighter.side,
          sheetKey: ally,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
          y: GROUND_Y,
          vx: fighter.facing * 9.4,
          hasHit: false,
        },
      });
      emitChat(
        state,
        `🔄🥞 O CREPE INVOCOU ${allyName} NO OUROBOROS MAMATÓRIO EM CIMA DO GRANDE LÍDER!!`,
        {
          name: "fred_crepe",
          color: "#f59e0b",
        },
      );
    }
    return;
  }

  if (opp.specialType === "pikachu_shock") {
    const roll = rng();
    if (roll < 0.34) {
      const shockLines = [
        "FODA-SE SE TIROU MILHÕES DA FOME, COMPANHEIRO!!",
        "VOCÊ ERROU COMPLETAMENTE O TIMING!!",
        "MAS E O CABELEIREIRO, HEIN?!",
        "ISSO É CONCILIAÇÃO DE CLASSES!!",
      ] as const;
      const line = pickRandom(shockLines, rng);
      addSpeech(state, fighter.side, line, "#111", "#facc15", 100);
      emitSfx(state, "thunder");
      const baseY = fighter.y - 74;
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 46,
        y: baseY,
        baseY,
        vx: fighter.facing * 10.4,
        vy: 0,
        waveAmp: 16,
        waveFreq: 0.42,
        age: 0,
        w: 58,
        h: 26,
        dmg: 10,
        text: "ERROU O TIMING!",
        kind: "shock_bolt",
        life: 92,
      });
      emitChat(state, `⚡ PIKACHU DO LÍDER DISPAROU INDIGNAÇÃO SELETIVA: "${line}"`, {
        name: "historia_cabeluda",
        color: "#facc15",
      });
    } else if (roll < 0.6) {
      fighter.specialCooldown = 96;
      addSpeech(
        state,
        fighter.side,
        "VOCÊ NÃO ENTENDE O PROCESSO HISTÓRICO!!",
        "#111",
        "#eab308",
        100,
      );
      addSpeech(
        state,
        "cameo",
        "ISSO AÍ, MEU PIKACHU!! BATE NA ESQUERDA INSTITUCIONAL!!",
        "#fff",
        "#dc2626",
        90,
      );
      const books = ["PROCESSO HISTÓRICO!", "PUREZA!", "DESEMBARQUE!"] as const;
      for (let i = 0; i < books.length; i++) {
        scheduleAction(state, i * 7, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 42,
            y: fighter.y - 90,
            vx: fighter.facing * (6.8 + i * 1.5),
            vy: -4.8 - i * 1.0,
            gravity: 0.24,
            w: 48,
            h: 36,
            dmg: 8,
            text: books[i] ?? "HISTÓRIA!",
            kind: "book",
            life: 95,
          },
        });
      }
      emitChat(state, "📚⚡ PIKACHU DO LÍDER JOGOU BIBLIOTECA DO HISTÓRIA CABELUDA!!", {
        name: "historia_cabeluda",
        color: "#fde047",
      });
    } else if (roll < 0.82) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      fighter.vx = -fighter.facing * 7.2;
      fighter.vy = -8.5;
      addSpeech(
        state,
        fighter.side,
        "NÃO TENHO MAIS NADA A VER COM ISSO!! DESEMBARQUEI!!",
        "#111",
        "#eab308",
        100,
      );
      emitSfx(state, "thunder");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 24,
        y: GROUND_Y,
        r: 22,
        maxR: 225,
        hasHit: false,
        color: "#facc15",
        dmg: 9,
        drainMeter: 10,
        drainLabel: "DESEMBARQUE! -ULT",
        drainColor: "#facc15",
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 82, "#facc15", 20, 7);
      spawnParticles(state, rng, fighter.x, fighter.y - 82, "#38bdf8", 12, 6);
      emitChat(
        state,
        '🚢⚡ PIKACHU DO LÍDER FEZ DESEMBARQUE REVOLUCIONÁRIO!! "NÃO TENHO NADA A VER COM ISSO!"',
        {
          name: "historia_cabeluda",
          color: "#fde047",
        },
      );
    } else {
      fighter.specialCooldown = 124;
      const gagX = Math.max(76, Math.min(STAGE_WIDTH - 76, fighter.x - fighter.facing * 94));
      state.burnoutGag = {
        x: gagX,
        y: GROUND_Y,
        facing: fighter.facing,
        timer: 78,
        maxTimer: 78,
        stabbed: false,
      };
      emitSfx(state, "whiff");
      addSpeech(
        state,
        fighter.side,
        "TAVA CONCILIANDO DEMAIS, BURNOUT!! TOMA FACADA PRA SUBIR MEU EGO!!",
        "#111",
        "#facc15",
        110,
      );
      addSpeech(
        state,
        "cameo",
        "ISSO AÍ, MEU PIKACHU!! FACADA NAS COSTAS DO BURNOUT!!",
        "#fff",
        "#dc2626",
        95,
      );
      emitChat(
        state,
        "🔪⚡ PIKACHU DO LÍDER CHAMOU MINI BURNOUT! BATA NO PIKACHU PRA INTERROMPER!",
        {
          name: "historia_cabeluda",
          color: "#facc15",
        },
      );
    }
    return;
  }

  if (opp.specialType === "mmt_fishing") {
    const hasBobber = state.projectiles.some(
      (pr) => pr.owner === fighter.side && pr.kind === "bobber_trap",
    );
    const roll = rng();
    if (roll < 0.62 || (roll < 0.85 && hasBobber)) {
      fighter.specialCooldown = 150;
      const fishLines = [
        "VEM CONVERSAR COMO ADULTO!!",
        "HADDAD É NEOLIBERAL!! VEM CÁ QUE EU EXPLICO!!",
        "PEGUEI UM PELEGÃO!! PUXA A LINHA!!",
        "NÃO FUJA DO DEBATE — TOMA ANZOL DA MMT!!",
      ] as const;
      const line = pickRandom(fishLines, rng);
      addSpeech(state, fighter.side, line, "#e0f2fe", "#0369a1", 105);
      emitSfx(state, "whiff");
      const hookY = fighter.y - 102;
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 64,
        y: hookY,
        vx: fighter.facing * 14.2,
        vy: 0,
        isHook: true,
        hookReturning: false,
        w: 62,
        h: 38,
        dmg: 9,
        text: "VEM CÁ!!",
        kind: "scorpion_hook",
        life: 72,
      });
      spawnParticles(state, rng, fighter.x + fighter.facing * 58, hookY, "#38bdf8", 12, 5.5);
      emitChat(state, `🎣 PESCADOR DA MMT LANÇOU O ANZOL FISGADOR: "${line}"`, {
        name: "policial_bom_mmt",
        color: "#38bdf8",
      });
    } else if (roll < 0.85) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "ARMADILHA DA MMT!! VAMOS VER QUEM MORDE A ISCA!!",
        "#e0f2fe",
        "#0284c7",
        105,
      );
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 52,
        y: fighter.y - 98,
        vx: fighter.facing * 6.8,
        vy: -5.8,
        gravity: 0.34,
        trapGround: true,
        trapArmed: false,
        w: 54,
        h: 54,
        dmg: 11,
        text: "BOIA MMT!",
        kind: "bobber_trap",
        life: 160,
      });
      emitChat(state, "🛟🎣 PESCADOR DA MMT JOGOU UMA BOIA-ARMADILHA NO CHÃO!!", {
        name: "policial_bom_mmt",
        color: "#38bdf8",
      });
    } else {
      fighter.specialCooldown = 190;
      const shout = "SOU O ADULTO NA SALA!! VAMOS APAZIGUAR E IR PESCAR!!";
      addSpeech(
        state,
        fighter.side,
        "CHAMEI A CACATUA!! A GENTE É A TURMA DOS ADULTOS NA SALA!!",
        "#e0f2fe",
        "#0369a1",
        105,
      );
      addSpeech(state, "cockatoo", shout, "#111", "#facc15", 110);
      emitSfx(state, "special");
      scheduleLaneTelegraph(state, 0, 22, fighter.facing < 0, GROUND_Y - 125, "#38bdf8", {
        kind: "spawn_cockatoo",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 110 : state.cameraX - 110,
          y: GROUND_Y - 125,
          vx: fighter.facing * 9.0,
          shout,
          dmg: 11,
          hasHit: false,
        },
      });
      emitChat(state, `🦜🎣 PESCADOR DA MMT CHAMOU A CACATUA PRA FAZER MEIO DE CAMPO: "${shout}"`, {
        name: "cacatua_do_tio",
        color: "#facc15",
      });
    }
    return;
  }

  if (opp.specialType === "walltext") {
    emitSfx(state, "special");
    if (rng() < 0.55) {
      addSpeech(state, fighter.side, "NOTA DE REPÚDIO NO MEGAFONE!!", "#fff", "#e11d48");
      for (const idx of [0, 1]) {
        scheduleAction(state, idx * 9, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 52,
            y: fighter.y - 84,
            vx: fighter.facing * (8.6 + idx * 1.1),
            vy: 0,
            w: 64 + idx * 14,
            h: 72 + idx * 14,
            dmg: 8,
            text: idx === 0 ? "TEXTÃO!" : "REPÚDIO!",
            kind: "mega_wave",
            life: 90,
          },
        });
      }
    } else {
      fighter.specialCooldown = 96;
      addSpeech(state, fighter.side, "PANFLETAGEM DO DCE!!", "#fff", "#be123c");
      for (let i = 0; i < 3; i++) {
        scheduleAction(state, i * 6, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 44,
            y: fighter.y - 96,
            vx: fighter.facing * (6.4 + i * 1.8),
            vy: -5.2 - i * 1.1,
            gravity: 0.24,
            w: 46,
            h: 36,
            dmg: 7,
            text: "DCE",
            kind: "book",
            life: 95,
          },
        });
      }
    }
    return;
  }

  if (opp.specialType === "ratio") {
    emitSfx(state, "special");
    if (rng() < 0.55) {
      addSpeech(state, fighter.side, "TECLADO RGB VOADOR!!", "#f5d0fe", "#7e22ce");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 54,
        y: fighter.y - 86,
        vx: fighter.facing * 11.2,
        vy: 0,
        w: 84,
        h: 34,
        dmg: 12,
        text: "RATIO + L",
        kind: "rgb_keyboard",
        life: 92,
      });
    } else {
      fighter.specialCooldown = 92;
      addSpeech(state, fighter.side, "SPAM NO X!! L + RATIO + UwU!!", "#f5d0fe", "#6b21a8");
      const tags = ["L!", "RATIO!", "UWU!"] as const;
      for (let i = 0; i < tags.length; i++) {
        scheduleAction(state, i * 6, {
          kind: "spawn_projectile",
          sfx: "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 50,
            y: fighter.y - 68 - i * 22,
            vx: fighter.facing * (10.6 + i * 0.6),
            vy: 0,
            w: 76,
            h: 28,
            dmg: 6,
            text: tags[i] ?? "RATIO!",
            kind: "ratio_spam",
            life: 86,
          },
        });
      }
    }
    return;
  }

  if (opp.specialType === "sectario_wave") {
    if (dist < 245 && rng() < 0.55) {
      fighter.vx = fighter.facing * 11.4;
      spawnAfterimage(state, fighter);
      addSpeech(state, fighter.side, "RACHE IMEDIATAMENTE!!", "#fff", "#991b1b", 90);
      emitSfx(state, "crack");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 44,
        y: GROUND_Y,
        r: 20,
        maxR: 185,
        hasHit: false,
        color: "#dc2626",
        dmg: 11,
      });
      spawnParticles(state, rng, fighter.x + fighter.facing * 32, GROUND_Y - 16, "#ef4444", 18, 7);
      emitChat(state, '💪 GRANDE LÍDER METEU AVANÇO "RACHE IMEDIATAMENTE!!"', {
        name: "grande_lider_oficial",
        color: "#ef4444",
      });
      return;
    }

    const accusation = pickRandom(GRANDE_LIDER_ACCUSATIONS, rng);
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
    if (dist < 165 && target.y >= GROUND_Y - 40) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      fighter.vx = fighter.facing * 7.5;
      addSpeech(
        state,
        fighter.side,
        "EXPURGO IDEOLÓGICO!! ASSINA O PROJETO NACIONAL!!",
        "#fef08a",
        "#7f1d1d",
        105,
      );
      emitSfx(state, "crack");
      spawnParticles(state, rng, target.x, target.y - 88, "#f97316", 22, 7.5);
      applyDamage(
        state,
        fighter,
        target,
        16,
        11.5,
        -7.2,
        true,
        false,
        NEUTRAL_DIR,
        rng,
        undefined,
        { unblockable: true },
      );
      emitChat(state, "🏛️ STALIN-VARGAS APLICOU EXPURGO IDEOLÓGICO (AGARRÃO QUEBRA-DEFESA!!)", {
        name: "projeto_nacional_v47",
        color: "#f97316",
      });
      return;
    }

    if (rng() < 0.54) {
      fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(
        state,
        fighter.side,
        "VOCÊ ESTÁ TRABALHANDO PARA O IMPERIALISMO!!",
        "#fef9c3",
        "#365314",
        105,
      );
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 64,
        y: fighter.y - 94,
        vx: fighter.facing * 9.8,
        vy: 0,
        w: 110,
        h: 42,
        dmg: 11,
        text: "ENTREGUISTA!",
        kind: "ice",
        life: 105,
      });
      emitChat(state, "🏭 STALIN-VARGAS ACUSOU DE ENTREGUISMO + BUROCRATIZAÇÃO DO DIP!!", {
        name: "projeto_nacional_v47",
        color: "#84cc16",
      });
    } else {
      fighter.specialCooldown = 118;
      addSpeech(
        state,
        fighter.side,
        "NÃO É FASCISMO, É UMA FRENTE PATRIÓTICA!!",
        "#fef08a",
        "#7f1d1d",
        110,
      );
      emitSfx(state, "thunder");
      state.vortex = {
        owner: fighter.side,
        x: fighter.x + fighter.facing * 120,
        y: GROUND_Y - 80,
        timer: 56,
        maxTimer: 56,
        hitTick: 0,
      };
      const frenteAllies = ["crepe", "pescador_mmt"] as const;
      frenteAllies.forEach((ally, idx) => {
        scheduleLaneTelegraph(state, idx * 12, 20, fighter.facing < 0, GROUND_Y - 54, "#ef4444", {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey: ally,
            x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
            y: GROUND_Y,
            vx: fighter.facing * (8.4 + idx * 1.1),
            hasHit: false,
          },
        });
      });
      emitChat(
        state,
        "🔄 STALIN-VARGAS INVOCOU O OUROBOROS DO OPORTUNISMO (CREPE + PESCADOR DA MMT JUNTOS!!)",
        {
          name: "projeto_nacional_v47",
          color: "#ef4444",
        },
      );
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
