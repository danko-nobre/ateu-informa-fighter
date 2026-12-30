import {
  GROUND_Y,
  MAX_ACTIVE_SPECIAL_PROJECTILES,
  SPECIAL_HEAVY_COOLDOWN_TICKS,
  SPECIAL_LIGHT_COOLDOWN_TICKS,
  SPECIAL_STARTUP_TICKS,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { getFighterMeleeSpec } from "./frame-data";
import { addGoldenFrogMeter } from "./golden-frog";
import { PEDRO_EVIL_RANTS, PEDRO_RANTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  pickRandom,
  scheduleAction,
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
  "FALTA LÍDER!",
  "EU SOU O LÍDER!!!",
] as const;

const VELHO_FASCISTA_CONSPIRACIES = [
  "FETO NA PEPSI!!",
  "VACINA É CHIP!!",
  "TERRA PLANA?!",
  "FORO DE SP!!",
] as const;

const NANDO_MUSTANG_LINES = [
  "MUSTANG DA SHOPEE!",
  "NÃO É OPALA!",
  "A FIBRA AGUENTA!",
  "SHELBY FAKE!",
] as const;

const DEPUTADO_REELS_POOP_LINES = [
  "PIX TAXADO!!",
  "LAUDO DE IA!!",
  "90 BILHÕES!!",
  "BANHEIRO UNISSEX!!",
  "CENSURA!!",
] as const;

const PLAYER_SPECIAL_COOLDOWN_TICKS = 58;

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

function executeDownSpecial(state: GameState, fighter: Fighter, rng: Rng): void {
  const id = fighter.fighterId;
  fighter.chainCount = 0;
  fighter.hasHit = false;

  if (id === "gaiofato") {
    fighter.state = "dash_back";
    fighter.stateTimer = 0;
    fighter.stateDur = 22;
    fighter.vx = -fighter.facing * 7.8;
    fighter.vy = -8.6;
    fighter.invuln = Math.max(fighter.invuln, 10);
    fighter.specialCooldown = fighter.isPlayer ? 56 : 125;
    emitSfx(state, "thunder");
    addSpeech(state, fighter.side, "DESEMBARQUEI!! NADA A VER COM ISSO!!", "#111", "#eab308", 85);
    state.shockwaves.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 24,
      y: GROUND_Y,
      r: 18,
      maxR: 175,
      hasHit: false,
      color: "#facc15",
      dmg: 8,
    });
    spawnParticles(state, rng, fighter.x, fighter.y - 68, "#facc15", 14, 6);
    return;
  }

  if (id === "deputado_reels") {
    fighter.state = "dash_back";
    fighter.stateTimer = 0;
    fighter.stateDur = 20;
    fighter.vx = -fighter.facing * 8.2;
    fighter.vy = -3.8;
    fighter.invuln = Math.max(fighter.invuln, 8);
    fighter.specialCooldown = fighter.isPlayer ? 54 : 120;
    emitSfx(state, "superFlash");
    addSpeech(state, fighter.side, "CORTE DE 15 SEGUNDOS!!", "#fff", "#be185d", 80);
    state.shockwaves.push({
      owner: fighter.side,
      x: fighter.x + fighter.facing * 42,
      y: GROUND_Y,
      r: 18,
      maxR: 155,
      hasHit: false,
      color: "#f472b6",
      dmg: 7,
    });
    spawnParticles(state, rng, fighter.x + fighter.facing * 24, fighter.y - 104, "#ffffff", 16, 6);
    return;
  }

  if (id === "crepe") {
    fighter.state = "special_down";
    fighter.stateTimer = 0;
    fighter.stateDur = 22;
    fighter.vx = -fighter.facing * 6.8;
    fighter.vy = -4.2;
    fighter.specialCooldown = fighter.isPlayer ? 54 : 125;
    emitSfx(state, "whiff");
    addSpeech(state, fighter.side, "RECUO DIPLOMÁTICO!!", "#fef3c7", "#92400e", 80);
    spawnAfterimage(state, fighter);
    return;
  }

  if (id === "stalin_kawaii") {
    fighter.state = "dash_back";
    fighter.stateTimer = 0;
    fighter.stateDur = 20;
    fighter.vx = -fighter.facing * 8.6;
    fighter.vy = -9.2;
    fighter.invuln = Math.max(fighter.invuln, 10);
    fighter.specialCooldown = fighter.isPlayer ? 52 : 120;
    emitSfx(state, "jump");
    addSpeech(state, fighter.side, "PRINTADO PRO DISCORD!!", "#f5f3ff", "#7c3aed", 75);
    spawnParticles(state, rng, fighter.x, fighter.y - 80, "#a855f7", 14, 6);
    return;
  }

  if (id === "capitao_burnout") {
    fighter.state = "crouch_block";
    fighter.stateTimer = 0;
    fighter.stateDur = 34;
    fighter.vx = 0;
    fighter.armorHits = 1;
    fighter.specialCooldown = fighter.isPlayer ? 62 : 135;
    emitSfx(state, "block");
    addSpeech(state, fighter.side, "BATERIA 1%!! POSIÇÃO FETAL!!", "#f8fafc", "#475569", 80);
    return;
  }

  if (id === "stalin_vargas") {
    fighter.state = "special_down";
    fighter.stateTimer = 0;
    fighter.stateDur = 28;
    fighter.vx = fighter.facing * 2.5;
    fighter.vy = 0;
    fighter.armorHits = 2;
    fighter.specialCooldown = fighter.isPlayer ? 64 : 155;
    emitSfx(state, "crack");
    addSpeech(state, fighter.side, "PISÃO DO BNDES!! PROJETO NACIONAL!!", "#facc15", "#365314", 85);
    scheduleAction(state, 10, {
      kind: "stalin_vargas_shockwave",
      owner: fighter.side,
    });
    return;
  }

  fighter.state = "special_down";
  fighter.stateTimer = 0;
  fighter.stateDur = getFighterMeleeSpec(fighter, "special_down")?.duration ?? 28;
  fighter.vx = fighter.facing * 4.4;
  fighter.vy = -10.8;
  fighter.specialCooldown = fighter.isPlayer ? 54 : 135;
  fighter.armorHits = id === "grande_lider" || id === "pavanaton" ? 1 : 0;
  spawnAfterimage(state, fighter);
  emitSfx(state, "special");
  spawnParticles(
    state,
    rng,
    fighter.x,
    GROUND_Y - 8,
    fighter.side === "p1" ? "#facc15" : "#38bdf8",
    12,
    5.5,
  );

  if (id === "pedro_evil") {
    addSpeech(state, fighter.side, "ASCENSÃO DA CLAREZA!!", "#111", "#facc15", 80);
    addGoldenFrogMeter(state, 10);
  } else if (id === "pedro") {
    addSpeech(state, fighter.side, "CALMA É O CARALHO!!", "#111", "#fde047", 80);
  } else if (id === "pescador_mmt") {
    addSpeech(state, fighter.side, "VARA ANTIAÉREA!!", "#e0f2fe", "#0369a1", 80);
  } else if (id === "grande_lider") {
    addSpeech(state, fighter.side, "FALTA SUPINO!!", "#fef08a", "#991b1b", 80);
  } else if (id === "nando_duo") {
    addSpeech(state, fighter.side, "GUITARRADA DESAFINADA!!", "#fff", "#a16207", 80);
  } else if (id === "krupskaia") {
    addSpeech(state, fighter.side, "NOTA DE REPÚDIO!!", "#fdf2f8", "#be185d", 80);
  } else if (id === "f50") {
    addSpeech(state, fighter.side, "DECOLAGEM PÓS-COMBUSTOR!!", "#e0f2fe", "#0369a1", 80);
  } else if (id === "chimarrao") {
    addSpeech(state, fighter.side, "VAPOR A 80 GRAUS!!", "#ecfdf5", "#15803d", 80);
  } else if (id === "brasao_armas") {
    addSpeech(state, fighter.side, "LIVRADA REVISIONISTA!!", "#fef9c3", "#991b1b", 80);
  } else if (id === "tijolo") {
    addSpeech(state, fighter.side, "EMPILHAMENTO!!", "#fff", "#b91c1c", 80);
  } else if (id === "pavanaton") {
    addSpeech(state, fighter.side, "SOCO DO CAPITAL!!", "#fef9c3", "#a16207", 80);
  } else if (id === "velho_fascista") {
    addSpeech(state, fighter.side, "FETO NA PEPSI!!", "#fef2f2", "#78716c", 80);
  }
}

export function triggerSpecialAction(
  state: GameState,
  fighter: Fighter,
  rng: Rng,
  direction: SpecialDirection = "neutral",
): void {
  if (fighter.specialCooldown > 0) return;

  if (direction === "down") {
    executeDownSpecial(state, fighter, rng);
    return;
  }

  if (direction === "forward") {
    fighter.state = "special_forward";
    fighter.stateTimer = 0;
    fighter.stateDur = getFighterMeleeSpec(fighter, "special_forward")?.duration ?? 28;
    fighter.hasHit = false;
    fighter.chainCount = 0;
    fighter.specialCooldown = fighter.isPlayer ? 62 : 145;
    const isStalin = fighter.fighterId === "stalin_vargas";
    const isLider = fighter.fighterId === "grande_lider";
    const isPav = fighter.fighterId === "pavanaton";
    fighter.armorHits = isStalin ? 2 : isLider || isPav ? 1 : 0;
    fighter.vx = fighter.facing * (isStalin ? 11.4 : isLider ? 12.6 : 12.0);
    fighter.vy = isStalin ? -2.2 : -3.4;
    spawnAfterimage(state, fighter);
    emitSfx(state, isStalin || isLider ? "crack" : "special");
    spawnParticles(state, rng, fighter.x - fighter.facing * 18, GROUND_Y - 12, "#facc15", 14, 6);
    if (isStalin) {
      addSpeech(state, fighter.side, "OMBRADA DO BNDES!!", "#facc15", "#365314", 85);
    } else if (isLider) {
      addSpeech(state, fighter.side, "RACHE IMEDIATAMENTE!!", "#fff", "#991b1b", 85);
    } else if (isPav) {
      addSpeech(state, fighter.side, "INVESTIDA DO FARAÓ!!", "#fef9c3", "#a16207", 85);
    }
    return;
  }

  if (
    fighter.fighterId !== "tijolo" &&
    countActiveSpecialProjectiles(state, fighter.side) >= MAX_ACTIVE_SPECIAL_PROJECTILES
  ) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 166, "AGUARDE O PROJÉTIL!", "#94a3b8", 13);
    }
    return;
  }

  fighter.state = "special";
  fighter.stateTimer = 0;
  fighter.stateDur = 26;
  fighter.hasHit = false;
  fighter.chainCount = 0;
  fighter.specialCooldown = fighter.isPlayer
    ? PLAYER_SPECIAL_COOLDOWN_TICKS
    : SPECIAL_LIGHT_COOLDOWN_TICKS;
  spawnAfterimage(state, fighter);

  if (fighter.isPlayer) {
    executePendingSpecial(state, fighter, rng);
    return;
  }

  emitSfx(state, "whiff");
  scheduleAction(state, SPECIAL_STARTUP_TICKS, {
    kind: "execute_special",
    owner: fighter.side,
  });
}

export function executePendingSpecial(state: GameState, fighter: Fighter, rng: Rng): void {
  const id = fighter.fighterId;
  const anchor = getFighterVfxAnchor(fighter, "special");
  const spawnX = fighter.x + fighter.facing * anchor.offsetX;
  const spawnY = fighter.y + anchor.offsetY;

  switch (id) {
    case "pedro": {
      const rant = pickRandom(PEDRO_RANTS, rng);
      addSpeech(state, fighter.side, rant.text, "#111", "#facc15");
      emitSfx(state, "special");
      emitVoice(state, rant.voice);
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 9.8,
        vy: 0,
        w: 96,
        h: 36,
        dmg: 11,
        text: rant.orb,
        kind: "rant",
        life: 95,
      });
      if (rng() < 0.45) {
        emitChat(state, '"CALA A BOCA MOLEQUE" KKKKKKK O PEDRO CORINGOU');
      }
      return;
    }

    case "pedro_evil": {
      const rant = pickRandom(PEDRO_EVIL_RANTS, rng);
      addSpeech(state, fighter.side, rant.text, "#111", "#facc15", 115);
      emitSfx(state, "thunder");
      emitVoice(state, rant.voice);
      spawnParticles(state, rng, spawnX - fighter.facing * 14, spawnY, "#facc15", 14, 6);
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 11.4,
        vy: 0,
        w: 98,
        h: 36,
        dmg: 12,
        text: rant.orb,
        kind: "clarity_bolt",
        life: 95,
      });
      return;
    }

    case "velho_fascista": {
      const line = pickRandom(VELHO_FASCISTA_CONSPIRACIES, rng);
      addSpeech(state, fighter.side, line, "#f5f5f4", "#57534e", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 6.4,
        vy: 0,
        drag: 0.94,
        smokeTrap: true,
        drainMeter: 8,
        drainLabel: "GLOBALISMO! -ULT",
        drainColor: "#a855f7",
        w: 76,
        h: 64,
        dmg: 10,
        text: line,
        kind: "pipe_smoke",
        life: 180,
      });
      return;
    }

    case "nando_duo": {
      const line = pickRandom(NANDO_MUSTANG_LINES, rng);
      addSpeech(state, fighter.side, line, "#fff", "#a16207", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: GROUND_Y - 36,
        vx: fighter.facing * 9.8,
        vy: 0,
        shatterOnHit: true,
        w: 96,
        h: 48,
        dmg: 12,
        text: line,
        kind: "fake_mustang",
        life: 96,
      });
      return;
    }

    case "brasao_armas": {
      addSpeech(state, fighter.side, "FONTE: CONFIA NO PAI!!", "#fef9c3", "#991b1b", 95);
      emitSfx(state, "whiff");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 7.6,
        vy: -5.4,
        gravity: 0.34,
        w: 58,
        h: 46,
        dmg: 11,
        text: "FONTE: CONFIA!",
        kind: "templar_tome",
        life: 86,
      });
      return;
    }

    case "pavanaton": {
      addSpeech(state, fighter.side, "CONTEMPLE A MOEDA DO FARAÓ!!", "#fef9c3", "#a16207", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 6.8,
        vy: -4.2,
        gravity: 0.3,
        bouncesLeft: 1,
        w: 60,
        h: 60,
        dmg: 12,
        text: "OURO!",
        kind: "golden_coin",
        life: 118,
      });
      return;
    }

    case "deputado_reels": {
      const line = pickRandom(DEPUTADO_REELS_POOP_LINES, rng);
      addSpeech(state, fighter.side, `FALA GALERA!! ${line}`, "#fff", "#be185d", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 10.6,
        vy: 0,
        w: 56,
        h: 44,
        dmg: 11,
        text: line,
        kind: "poop",
        life: 92,
      });
      return;
    }

    case "tijolo": {
      fighter.state = "special_forward";
      fighter.stateTimer = 0;
      fighter.stateDur = 24;
      fighter.hasHit = false;
      fighter.vx = fighter.facing * 13.0;
      fighter.vy = -2.4;
      spawnAfterimage(state, fighter);
      emitSfx(state, "special");
      addSpeech(state, fighter.side, "TIJOLADA VOADORA!! MOGGADO!!", "#fff", "#dc2626", 85);
      spawnParticles(state, rng, fighter.x - fighter.facing * 16, GROUND_Y - 16, "#ef4444", 14, 6);
      return;
    }

    case "chimarrao": {
      addSpeech(state, fighter.side, "MATE FERVENDO A 80 GRAUS!!", "#ecfdf5", "#15803d", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 6.8,
        vy: -4.4,
        gravity: 0.36,
        matePuddle: true,
        trapGround: true,
        trapArmed: false,
        w: 64,
        h: 34,
        dmg: 10,
        text: "MATE 80°C!",
        kind: "mate_splash",
        life: 205,
      });
      return;
    }

    case "f50": {
      addSpeech(state, fighter.side, "MÍSSIL BASED TRAVADO!!", "#e0f2fe", "#0369a1", 95);
      emitSfx(state, "jet");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 11.4,
        vy: 0,
        w: 72,
        h: 30,
        dmg: 11,
        text: "BASED!",
        kind: "hmissile",
        life: 92,
      });
      return;
    }

    case "krupskaia": {
      addSpeech(state, fighter.side, "NOTA DE REPÚDIO NO MEGAFONE!!", "#fdf2f8", "#be185d", 95);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 10.2,
        vy: 0,
        w: 94,
        h: 54,
        dmg: 11,
        text: "REPÚDIO!!",
        kind: "mega_wave",
        life: 44,
      });
      return;
    }

    case "stalin_kawaii": {
      addSpeech(state, fighter.side, "TECLADADA RGB BUMERANGUE UwU!!", "#f5f3ff", "#7c3aed", 90);
      emitSfx(state, "bleep");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 10.8,
        vy: 0,
        boomerang: true,
        boomerangReturned: false,
        w: 74,
        h: 32,
        dmg: 10,
        text: "RGB UwU!",
        kind: "rgb_keyboard",
        life: 56,
      });
      return;
    }

    case "capitao_burnout": {
      addSpeech(state, fighter.side, "CALMA, VAMOS CONTEXTUALIZAR!!", "#f8fafc", "#475569", 90);
      emitSfx(state, "whiff");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 5.6,
        vy: 0,
        drag: 0.96,
        drainMeter: 8,
        drainLabel: "SEM BATERIA...",
        drainColor: "#94a3b8",
        w: 76,
        h: 46,
        dmg: 8,
        text: "SEM BATER!",
        kind: "pipe_smoke",
        life: 72,
      });
      return;
    }

    case "crepe": {
      addSpeech(state, fighter.side, "PANFLETO DO GRANDE LÍDER!!", "#fef3c7", "#92400e", 90);
      emitSfx(state, "special");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 8.4,
        vy: -3.6,
        gravity: 0.24,
        w: 62,
        h: 40,
        dmg: 11,
        text: "AUTOCRÍTICA!",
        kind: "crepe_scroll",
        life: 76,
      });
      return;
    }

    case "gaiofato": {
      const charged = fighter.shockCharged;
      fighter.shockCharged = false;
      addSpeech(
        state,
        fighter.side,
        charged ? "CHOQUE CARREGADO DO PURISMO!!" : "ISSO É PELEGO!! CHOQUE!!",
        "#111",
        "#facc15",
        95,
      );
      emitSfx(state, "thunder");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * (charged ? 13.8 : 11.0),
        vy: 0,
        exBoost: charged,
        w: charged ? 82 : 64,
        h: charged ? 44 : 34,
        dmg: charged ? 15 : 10,
        text: charged ? "PURISMO EX!!" : "PELEGO!",
        kind: "shock_bolt",
        life: 72,
      });
      return;
    }

    case "pescador_mmt": {
      if (!fighter.isPlayer) fighter.specialCooldown = 150;
      addSpeech(
        state,
        fighter.side,
        "VEM CONVERSAR COMO ADULTO!! ANZOL!!",
        "#e0f2fe",
        "#0369a1",
        95,
      );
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
      return;
    }

    case "grande_lider": {
      const accusation = pickRandom(GRANDE_LIDER_ACCUSATIONS, rng);
      addSpeech(state, fighter.side, accusation, "#fff", "#991b1b");
      emitSfx(state, "thunder");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 10.2,
        vy: 0,
        w: 124,
        h: 42,
        dmg: 13,
        text: accusation,
        kind: "sectario",
        life: 74,
      });
      return;
    }

    case "stalin_vargas": {
      if (!fighter.isPlayer) fighter.specialCooldown = SPECIAL_HEAVY_COOLDOWN_TICKS;
      addSpeech(state, fighter.side, "VENTO DA SIBÉRIA!!", "#ecfccb", "#365314", 95);
      emitSfx(state, "thunder");
      state.projectiles.push({
        owner: fighter.side,
        x: spawnX,
        y: spawnY,
        vx: fighter.facing * 9.8,
        vy: 0,
        destroyProjectiles: true,
        w: 96,
        h: 48,
        dmg: 11,
        text: "DIP / GULAG!",
        kind: "ice",
        life: 62,
      });
      return;
    }
  }
}
