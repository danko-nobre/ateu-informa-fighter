import {
  ARENA_WIDTH,
  GROUND_Y,
  MAX_METER,
  QTE_REQUIRED_HITS,
  QTE_TOTAL_TICKS,
  QTE_WINDOW_TICKS,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { PEDRO_RANTS } from "./roster";
import {
  addFloatingText,
  addSpeech,
  getFighterBySide,
  getFighterSheetKey,
  pickRandom,
  scheduleAction,
  spawnAfterimage,
} from "./state";
import type { Fighter, GameState, Rng, SheetKey, SuperCutinPayload } from "./types";

const GRANDE_LIDER_ACCUSATIONS = [
  "SECTÁRIO!!",
  "OLAVISTA!!",
  "NEOLIBERAL!!",
  "FALTOU VONTADE!!",
  "RACISMO!!",
] as const;

const COCKATOO_LINES = [
  "PAREM DE BRIGAR IMEDIATAMENTE!!!!",
  "VESTE A CAMISADE!!!!",
  "PAREM DE BRIGAR!! VESTE A CAMISADE!!",
] as const;

const STAMPEDE_HERD: readonly SheetKey[] = [
  "tijolo",
  "f50",
  "krupskaia",
  "stalin_kawaii",
  "tijolo",
  "krupskaia",
];

const CUTIN_DURATION_TICKS = 58;

function startHyperCutin(
  state: GameState,
  fighter: Readonly<Fighter>,
  title: string,
  subtitle: string,
  color: string,
  payload: SuperCutinPayload,
): void {
  emitSfx(state, "hyperCutin");
  state.superFlash = 34;
  state.shake = 18;
  state.superCutin = {
    fighterSide: fighter.side,
    sheetKey: getFighterSheetKey(fighter),
    title,
    subtitle,
    color,
    timer: CUTIN_DURATION_TICKS,
    maxTimer: CUTIN_DURATION_TICKS,
    payload,
  };
}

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

  if (opp.specialType === "sectario_wave") {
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

export function triggerSuperAction(state: GameState, fighter: Fighter, rng: Rng): void {
  if (fighter.meter < MAX_METER) {
    if (fighter.isPlayer) {
      addFloatingText(state, fighter.x, fighter.y - 172, "ENCHA A BARRA PISTOLA!", "#f87171", 16);
    }
    return;
  }

  if (!fighter.isPlayer && fighter.opp?.id === "capitao_burnout") return;

  fighter.meter = 0;
  fighter.state = "super";
  fighter.stateTimer = 0;
  fighter.stateDur = 48;
  fighter.invuln = 44;

  if (fighter.isPlayer) {
    emitVoice(state, "pedro_banido");
    startHyperCutin(
      state,
      fighter,
      "CALMA É O CARALHO!!",
      "QUE COISA CHATA!! BANE ESSE IMBECIL DA LIVE!!!",
      "#2563eb",
      { kind: "pedro_ban" },
    );
    return;
  }

  const opp = fighter.opp;
  if (!opp) return;

  if (opp.id === "tijolo") {
    startHyperCutin(state, fighter, "TCHHHHIIIIIO!!", "INVOCAÇÃO DA CACATUA GIGANTE!!", "#dc2626", {
      kind: "tijolo_cockatoo",
    });
    return;
  }

  if (opp.id === "f50") {
    startHyperCutin(
      state,
      fighter,
      "BOMBARDEIO BASED!!",
      "CHUVA DE MÍSSEIS + FLOOD NO CHAT!!",
      "#0284c7",
      { kind: "f50_barrage" },
    );
    return;
  }

  if (opp.id === "grande_lider") {
    if (rng() < 0.5) {
      startHyperCutin(
        state,
        fighter,
        "JOGAR O GADO!!",
        "MANADA DE TIJOLOS, F-50s E WAIFUS!!",
        "#991b1b",
        { kind: "lider_stampede" },
      );
    } else {
      startHyperCutin(
        state,
        fighter,
        "RACHAR TUDO!!",
        "NOVO PARTIDO CRIADO! APERTE [J] PRA REAGIR!",
        "#b91c1c",
        { kind: "lider_crack" },
      );
    }
    return;
  }

  if (opp.id === "stalin_vargas") {
    startHyperCutin(
      state,
      fighter,
      "PLANO QUINQUENAL!!",
      "CHUVA DE ARTILHARIA E BOMBARDEIO DO ESTADO NOVO!!",
      "#4d5d2b",
      { kind: "stalin_vargas_plan" },
    );
    return;
  }

  startHyperCutin(
    state,
    fighter,
    "CANCELAMENTO EM MASSA!!",
    "THREAD DE 99 TWEETS ATIVADA!!",
    opp.color,
    { kind: "cancel_thread" },
  );
}

export function resolveSuperCutin(state: GameState, rng: Rng): void {
  const cutin = state.superCutin;
  if (!cutin) return;

  const fighter = getFighterBySide(state, cutin.fighterSide);
  const { payload } = cutin;
  state.superCutin = null;

  switch (payload.kind) {
    case "pedro_ban": {
      addSpeech(state, fighter.side, "BANIDO DA LIVE!!!!", "#fff", "#dc2626", 110);
      emitChat(state, '🔨 PEDRO ATIVOU: "CALMA É O CARALHO!! QUE COISA CHATA!!"', {
        name: "mod_do_canal",
        color: "#facc15",
      });
      const labels = ["CALMA É O CARALHO!", "VAI TOMAR NO CU!", "BANIDO!"] as const;
      for (let i = 0; i < labels.length; i++) {
        scheduleAction(state, i * 7, {
          kind: "spawn_projectile",
          sfx: "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (54 + i * 24),
            y: fighter.y - 72 - i * 24,
            vx: fighter.facing * (11.8 + i * 0.9),
            vy: 0,
            w: 112,
            h: 46,
            dmg: 14,
            text: labels[i] ?? "BANIDO!",
            kind: "ban",
            life: 95,
          },
        });
      }
      return;
    }

    case "tijolo_cockatoo": {
      addSpeech(state, fighter.side, "TCHHHHIIIIIO!!", "#fff", "#dc2626", 110);
      emitSfx(state, "squawk");
      const shout = pickRandom(COCKATOO_LINES, rng);
      state.cockatoos.push({
        owner: fighter.side,
        x: fighter.facing < 0 ? ARENA_WIDTH + 110 : -110,
        y: GROUND_Y - 125,
        vx: fighter.facing * 9.2,
        shout,
        hasHit: false,
      });
      emitChat(state, `🦜 CACATUA GIGANTE: "${shout}"`, {
        name: "cacatua_do_tio",
        color: "#facc15",
      });
      return;
    }

    case "f50_barrage": {
      addSpeech(state, fighter.side, "BASED BASED BASED!!", "#fff", "#0284c7", 110);
      emitSfx(state, "jet");
      for (let b = 0; b < 7; b++) {
        scheduleAction(
          state,
          b * 8,
          {
            kind: "emit_chat",
            text: "BASED BASED BASED BASED 🚀🚀🚀",
            author: { name: "caca_f50_proletario", color: "#38bdf8" },
          },
          false,
        );
      }
      for (let m = 0; m < 5; m++) {
        const dropX = 110 + m * 175 + (rng() * 40 - 20);
        scheduleAction(state, m * 10, {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: dropX,
            y: -20,
            vx: 0,
            vy: 8.5,
            w: 36,
            h: 48,
            dmg: 11,
            text: "BASED",
            kind: "missile",
            life: 90,
          },
        });
      }
      return;
    }

    case "lider_stampede": {
      addSpeech(state, fighter.side, "AVANÇAR, MILITÂNCIA!!", "#fff", "#991b1b", 110);
      emitChat(state, "🐂 GRANDE LÍDER JOGOU O GADO NA ARENA!! CORRE PEDRO!!", {
        name: "grande_lider_oficial",
        color: "#ef4444",
      });
      STAMPEDE_HERD.forEach((sheetKey, idx) => {
        scheduleAction(state, idx * 10, {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey,
            x: fighter.facing < 0 ? ARENA_WIDTH + 60 : -60,
            y: GROUND_Y,
            vx: fighter.facing * (7.2 + (idx % 3) * 1.1),
            hasHit: false,
          },
        });
      });
      return;
    }

    case "lider_crack": {
      addSpeech(state, fighter.side, "VOU RACHAR ESSE PARTIDO!!", "#fff", "#b91c1c", 120);
      emitSfx(state, "crack");
      state.shake = 26;
      state.screenCrack = {
        timer: QTE_TOTAL_TICKS,
        qteTimer: QTE_WINDOW_TICKS,
        qteHits: 0,
        qteNeeded: QTE_REQUIRED_HITS,
        resolved: false,
        invertedTimer: 0,
      };
      emitChat(state, "⚡ GRANDE LÍDER RACHOU A TELA E CRIOU OUTRO PARTIDO!!", {
        name: "mod_do_canal",
        color: "#facc15",
      });
      return;
    }

    case "stalin_vargas_plan": {
      addSpeech(state, fighter.side, "PLANO QUINQUENAL EM MARCHA!!", "#facc15", "#7f1d1d", 120);
      emitSfx(state, "thunder");
      emitChat(state, "🚀 STALIN-VARGAS ATIVOU O PLANO QUINQUENAL!! CHUVA DE ARTILHARIA!!", {
        name: "estado_novo_urss",
        color: "#ef4444",
      });
      for (let t = 0; t < 3; t++) {
        scheduleAction(state, t * 19, {
          kind: "spawn_tank",
          entry: {
            owner: fighter.side,
            x: fighter.facing < 0 ? ARENA_WIDTH + 90 : -90,
            y: GROUND_Y,
            vx: fighter.facing * 5.8,
            hasHit: false,
          },
        });
      }
      for (let m = 0; m < 7; m++) {
        const dropX = 110 + m * 125;
        scheduleAction(state, m * 8, {
          kind: "spawn_projectile",
          sfx: "jet",
          projectile: {
            owner: fighter.side,
            x: dropX - fighter.facing * 120,
            y: -25,
            vx: fighter.facing * 3.4,
            vy: 9.6,
            w: 44,
            h: 52,
            dmg: 11,
            text: "ARTILHARIA",
            kind: "missile",
            life: 95,
          },
        });
      }
      return;
    }

    case "cancel_thread": {
      const color = fighter.opp?.color ?? "#e11d48";
      addSpeech(state, fighter.side, "CANCELAMENTO EM MASSA!!", "#fff", color, 100);
      for (const i of [0, 1]) {
        scheduleAction(state, i * 9, {
          kind: "spawn_projectile",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 48,
            y: fighter.y - 68 - i * 36,
            vx: fighter.facing * 10.5,
            vy: 0,
            w: 112,
            h: 42,
            dmg: 13,
            text: "THREAD 99/99",
            kind: "walltext",
            life: 95,
          },
        });
      }
    }
  }
}
