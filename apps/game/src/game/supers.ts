import { getFighterSheetKey } from "./animation";
import {
  ARENA_WIDTH,
  GROUND_Y,
  MAX_METER,
  QTE_REQUIRED_HITS,
  QTE_TOTAL_TICKS,
  QTE_WINDOW_TICKS,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { addFloatingText, addSpeech, getFighterBySide, pickRandom, scheduleAction } from "./state";
import type { Fighter, GameState, Rng, SheetKey, SuperCutinPayload } from "./types";

const COCKATOO_LINES = [
  "PAREM DE BRIGAR IMEDIATAMENTE!! (DEPOIS QUE EU JÁ BATI!!)",
  "SOU O ADULTO NA SALA!! VESTE A CAMISADE!!",
  "VAMOS APAZIGUAR OS ÂNIMOS AGORA QUE SÓ UM LADO APANHOU!!",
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

  if (opp.id === "velho_fascista") {
    startHyperCutin(
      state,
      fighter,
      "CURSO DO ALÉM!!",
      "BAFORADA NEGACIONISTA + CHUVA DE CONSPIRAÇÃO!!",
      "#57534e",
      { kind: "velho_fascista_super" },
    );
    return;
  }

  if (opp.id === "nando_duo") {
    startHyperCutin(
      state,
      fighter,
      "MESTRES DO CAPITALISMO!!",
      "FROTA DE MUSTANGS FALSOS + RIFF DE GUITARRA!!",
      "#a16207",
      { kind: "nando_duo_super" },
    );
    return;
  }

  if (opp.id === "pavanaton") {
    startHyperCutin(
      state,
      fighter,
      "TEORIA DO ÚTERO!!",
      "CHUVA DE OURO DO FARAÓ DO CAPITAL!!",
      "#ca8a04",
      { kind: "pavanaton_super" },
    );
    return;
  }

  if (opp.id === "grande_lider") {
    if (rng() < 0.25) {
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
        "CONTROLES INVERTIDOS! XINGAR E ULTIMATE BLOQUEADOS!",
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

    case "velho_fascista_super": {
      addSpeech(state, fighter.side, "OS GLOBALISTAS MENTIRAM!!", "#f5f5f4", "#44403c", 115);
      emitSfx(state, "thunder");
      emitChat(
        state,
        "💀 VELHO FASCISTA MORTO ABRIU LIVE DO ALÉM FALANDO DE FETO NA PEPSI E ANTI-VACINA!!",
        {
          name: "guru_do_cachimbo",
          color: "#a8a29e",
        },
      );
      const theories = [
        "FETO NA PEPSI!",
        "VACINA É CHIP!",
        "PANDEMIA É FARSA!",
        "GLOBALISTAS!!",
      ] as const;
      for (let i = 0; i < theories.length; i++) {
        scheduleAction(state, i * 8, {
          kind: "spawn_projectile",
          sfx: "special",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (52 + i * 16),
            y: fighter.y - 60 - (i % 3) * 32,
            vx: fighter.facing * (9.8 + i * 0.7),
            vy: 0,
            w: 118,
            h: 40,
            dmg: 11,
            text: theories[i] ?? "GLOBALISTAS!!",
            kind: "pipe_smoke",
            life: 100,
          },
        });
      }
      return;
    }

    case "nando_duo_super": {
      addSpeech(state, fighter.side, "COMPRE MEU CURSO!!", "#fef08a", "#78350f", 115);
      emitSfx(state, "jet");
      emitChat(
        state,
        "🚗🎸 NANDO & TEEN CHAMARAM A FROTA DE MUSTANGS DE FIBRA DE VIDRO!! NÃO É OPALA!!",
        {
          name: "mestres_do_mustang",
          color: "#eab308",
        },
      );
      const cars = ["MUSTANG FAKE!", "OPALA 67!", "FIBRA DE VIDRO!"] as const;
      for (let i = 0; i < cars.length; i++) {
        scheduleAction(state, i * 16, {
          kind: "spawn_projectile",
          sfx: "jet",
          projectile: {
            owner: fighter.side,
            x: fighter.facing < 0 ? ARENA_WIDTH + 70 : -70,
            y: GROUND_Y - 28,
            vx: fighter.facing * (11.2 + i * 0.8),
            vy: 0,
            w: 112,
            h: 44,
            dmg: 13,
            text: cars[i] ?? "MUSTANG FAKE!",
            kind: "fake_mustang",
            life: 110,
          },
        });
      }
      return;
    }

    case "pavanaton_super": {
      addSpeech(state, fighter.side, "A VIDA COMEÇA NO MEU ÚTERO!!", "#fef9c3", "#a16207", 115);
      emitSfx(state, "thunder");
      emitChat(state, "👑 PAVANATON ATIVOU A TEORIA DO ÚTERO + CHUVA DE OURO DO FARAÓ!!", {
        name: "farao_do_capital",
        color: "#facc15",
      });
      for (let i = 0; i < 4; i++) {
        scheduleAction(state, i * 9, {
          kind: "spawn_projectile",
          sfx: "special",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (50 + i * 16),
            y: fighter.y - 56 - (i % 3) * 34,
            vx: fighter.facing * (10.4 + i * 0.7),
            vy: 0,
            w: 56,
            h: 56,
            dmg: 12,
            text: "$",
            kind: "golden_coin",
            life: 100,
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
      addSpeech(state, fighter.side, "RACHE IMEDIATAMENTE!!", "#fff", "#b91c1c", 120);
      emitSfx(state, "crack");
      state.shake = 28;
      state.screenCrack = {
        timer: QTE_TOTAL_TICKS,
        qteTimer: QTE_WINDOW_TICKS,
        qteHits: 0,
        qteNeeded: QTE_REQUIRED_HITS,
        resolved: false,
        invertedTimer: QTE_TOTAL_TICKS,
      };
      emitChat(
        state,
        "⚡ GRANDE LÍDER RACHOU A TELA! CONTROLES INVERTIDOS E PEDRO SEM XINGAR/ULTIMATE!!",
        {
          name: "mod_do_canal",
          color: "#facc15",
        },
      );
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
