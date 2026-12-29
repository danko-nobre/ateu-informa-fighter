import { getFighterSheetKey } from "./animation";
import {
  ARENA_WIDTH,
  GROUND_Y,
  MAX_METER,
  QTE_REQUIRED_HITS,
  QTE_TOTAL_TICKS,
  QTE_WINDOW_TICKS,
  STAGE_WIDTH,
  SUPER_CLASH_HITSTOP_TICKS,
  SUPER_CLASH_REFUND_METER,
  SUPER_INVULN_TICKS,
} from "./constants";
import { emitChat, emitSfx, emitVoice } from "./events";
import { addGoldenFrogMeter, startRagingFrog } from "./golden-frog";
import {
  addFloatingText,
  addSpeech,
  getFighterBySide,
  getOpponentFighter,
  pickRandom,
  scheduleAction,
  scheduleLaneTelegraph,
  scheduleTelegraphedProjectile,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type { Fighter, GameState, Rng, SheetKey, SuperCutinPayload } from "./types";

const COCKATOO_LINES = [
  "PAREM DE BRIGAR IMEDIATAMENTE!!",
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

export function triggerSuperClash(state: GameState, counterFighter: Fighter, rng: Rng): void {
  const cutin = state.superCutin;
  if (!cutin || cutin.fighterSide === counterFighter.side) return;

  const firstFighter = getFighterBySide(state, cutin.fighterSide);
  const other = getOpponentFighter(state, counterFighter.side);
  state.superCutin = null;

  counterFighter.meter = SUPER_CLASH_REFUND_METER;
  firstFighter.meter = Math.min(MAX_METER, firstFighter.meter + SUPER_CLASH_REFUND_METER);

  for (const f of [counterFighter, other]) {
    f.state = "idle";
    f.stateTimer = 0;
    f.stateDur = 0;
    f.invuln = Math.max(f.invuln, 16);
    f.tauntMeterPending = 0;
    f.tauntFuryPending = 0;
  }

  const pushDir = counterFighter.x <= other.x ? -1 : 1;
  counterFighter.vx = pushDir * 10.5;
  other.vx = -pushDir * 10.5;

  const midX = (counterFighter.x + other.x) / 2;
  const midY = Math.min(counterFighter.y, other.y) - 96;
  state.hitstop = SUPER_CLASH_HITSTOP_TICKS;
  state.shake = 22;
  state.superFlash = 18;
  state.announcerText = "HYPER CLASH!!";
  state.announcerTimer = 55;
  emitSfx(state, "crack");
  emitSfx(state, "superFlash");
  spawnHitBurst(state, midX, midY, "heavy", 1);
  spawnParticles(state, rng, midX, midY, "#22d3ee", 26, 9);
  spawnParticles(state, rng, midX, midY, "#facc15", 26, 9);
  addFloatingText(state, midX, midY - 48, "ULTIMATE CANCELADA! (+50% ULT)", "#22d3ee", 20);
  emitChat(state, "💥 HYPER CLASH!! OS DOIS ULTIMATES SE ANULARAM NO AR!! (+50% PISTOLA)", {
    name: "mod_do_canal",
    color: "#22d3ee",
  });
}

export function triggerSuperAction(state: GameState, fighter: Fighter, rng: Rng): void {
  if (state.superCutin || fighter.state === "super") return;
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
  fighter.stateDur = 38;
  fighter.invuln = SUPER_INVULN_TICKS;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.tauntMeterPending = 0;
  fighter.tauntFuryPending = 0;

  if (fighter.isPlayer) {
    if (fighter.playerId === "pedro_evil") {
      emitVoice(state, "pedro_dourado_ahhhh");
      if (state.goldenFrog && state.goldenFrog.meter >= MAX_METER) {
        state.goldenFrog.meter = 0;
        state.goldenFrog.notifiedFull = false;
        startHyperCutin(
          state,
          fighter,
          "明晰 • SHUN GOKU SAPO!!",
          "O REI DA MONTARIA — FINALIZAÇÃO INSTANTÂNEA!!",
          "#facc15",
          { kind: "pedro_evil_raging_frog" },
        );
        return;
      }
      startHyperCutin(
        state,
        fighter,
        "TEM QUE TER CLAREZA!!",
        "INVOCAÇÃO DO MAGNÂNIMO SAPO DOURADO!!",
        "#eab308",
        { kind: "pedro_evil_frog" },
      );
      return;
    }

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

  if (opp.id === "chimarrao") {
    startHyperCutin(
      state,
      fighter,
      "CHIMARREADA REVOLUCIONÁRIA!!",
      "ERVA-MATE A 80°C + TIJOLO + APOIO AÉREO F-50!!",
      "#15803d",
      { kind: "chimarrao_super" },
    );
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
      "A GRANDE CONSPIRAÇÃO!!",
      "FIOS DO FORO DE SP + TENTÁCULOS DO MARXISMO CULTURAL!!",
      "#57534e",
      { kind: "velho_fascista_super" },
    );
    return;
  }

  if (opp.id === "nando_duo") {
    startHyperCutin(
      state,
      fighter,
      "APOCALIPSE DO MUSTANG!!",
      "UNBOXING DA SHOPEE + EU AVISEI QUE ERA DE FIBRA DE VIDRO!!",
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

  if (opp.id === "deputado_reels") {
    startHyperCutin(
      state,
      fighter,
      "PALANQUINHO DA PERUCA!!",
      "DEPUTADA NIKOLE AO VIVO • CHUVA DE BOSTA EM 9:16!!",
      "#2563eb",
      { kind: "deputado_reels_super" },
    );
    return;
  }

  if (opp.id === "brasao_armas") {
    startHyperCutin(
      state,
      fighter,
      "A HISTÓRIA NÃO CONTADA!!",
      "A DITADURA NUNCA EXISTIU • EU TRABALHO SOZINHO!!",
      "#991b1b",
      { kind: "brasao_history" },
    );
    return;
  }

  if (opp.id === "crepe") {
    startHyperCutin(
      state,
      fighter,
      "A GRANDE CONVERGÊNCIA!!",
      "CIRO 2030 + BENÇÃO DO GRANDE LÍDER — MENOS O PT!!",
      "#b45309",
      { kind: "crepe_super" },
    );
    return;
  }

  if (opp.id === "gaiofato") {
    startHyperCutin(
      state,
      fighter,
      "REVOLUÇÃO CONTRA A REVOLUÇÃO!!",
      "DESEMBARQUE HISTÓRICO • SÓ SOBROU EU E O LÍDER!!",
      "#ca8a04",
      { kind: "gaiofato_super" },
    );
    return;
  }

  if (opp.id === "pescador_mmt") {
    startHyperCutin(
      state,
      fighter,
      "ABSTENÇÃO CONSCIENTE!!",
      "ENTRE HADDAD E TARCÍSIO? EU SOU ADULTO — VOU PESCAR!!",
      "#0284c7",
      { kind: "pescador_super" },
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
      "A GRANDE CONCILIAÇÃO!!",
      "FRENTE NAZBOL • TANQUES DO BNDES + PROJETO NACIONAL v47!!",
      "#4d5d2b",
      { kind: "stalin_vargas_plan" },
    );
    return;
  }

  if (opp.id === "stalin_kawaii") {
    startHyperCutin(
      state,
      fighter,
      "BOTNET UwU + RATIO!!",
      "CHUVA DE TECLADOS RGB + RAID DO DISCORD!!",
      "#9333ea",
      { kind: "stalin_kawaii_super" },
    );
    return;
  }

  startHyperCutin(
    state,
    fighter,
    "CANCELAMENTO EM MASSA!!",
    "THREAD DE 99 TWEETS CAINDO DO CÉU!!",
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
  state.superFlash = 18;
  state.shake = Math.max(state.shake, 14);

  const prevScheduledLen = state.scheduled.length;
  const prevSwLen = state.shockwaves.length;
  const prevProjLen = state.projectiles.length;

  dispatchSuperPayload(state, fighter, payload, rng);

  for (let i = prevScheduledLen; i < state.scheduled.length; i++) {
    const act = state.scheduled[i]?.action;
    if (!act) continue;
    if (act.kind === "spawn_projectile") act.projectile.isSuper = true;
    else if (act.kind === "spawn_cockatoo") act.entry.isSuper = true;
    else if (act.kind === "spawn_stampede") act.entry.isSuper = true;
    else if (act.kind === "spawn_tank") act.entry.isSuper = true;
  }
  for (let i = prevSwLen; i < state.shockwaves.length; i++) {
    const sw = state.shockwaves[i];
    if (sw) sw.isSuper = true;
  }
  for (let i = prevProjLen; i < state.projectiles.length; i++) {
    const pr = state.projectiles[i];
    if (pr) pr.isSuper = true;
  }
}

function dispatchSuperPayload(
  state: GameState,
  fighter: Fighter,
  payload: SuperCutinPayload,
  rng: Rng,
): void {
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

    case "pedro_evil_frog": {
      addSpeech(
        state,
        fighter.side,
        "TEM QUE TER CLAREZA!! VAI, MAGNÂNIMO SAPO DOURADO!!",
        "#111",
        "#facc15",
        125,
      );
      emitSfx(state, "thunder");
      emitSfx(state, "superFlash");
      state.shake = 22;
      spawnParticles(
        state,
        rng,
        fighter.x + fighter.facing * 50,
        fighter.y - 78,
        "#facc15",
        28,
        8.5,
      );
      spawnParticles(state, rng, fighter.x + fighter.facing * 50, fighter.y - 78, "#fef08a", 20, 7);
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 72,
        y: GROUND_Y - 62,
        vx: fighter.facing * 10.6,
        vy: 0,
        w: 118,
        h: 92,
        dmg: 20,
        text: "SAPO DOURADO!!",
        kind: "golden_frog",
        isSuper: true,
        life: 110,
      });
      const boltTags = ["TEM QUE TER CLAREZA!", "RACIONAL, PORRA?!"] as const;
      for (let i = 0; i < boltTags.length; i++) {
        scheduleAction(state, 10 + i * 10, {
          kind: "spawn_projectile",
          sfx: "thunder",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 52,
            y: fighter.y - 118 + i * 32,
            vx: fighter.facing * 12.6,
            vy: 0,
            w: 98,
            h: 36,
            dmg: 11,
            text: boltTags[i] ?? "CLAREZA!!",
            kind: "clarity_bolt",
            isSuper: true,
            life: 95,
          },
        });
      }
      addGoldenFrogMeter(state, 20);
      emitChat(state, "🐸👑 O MAGNÂNIMO SAPO DOURADO ATRAVESSOU A ARENA!! TEM QUE TER CLAREZA!!", {
        name: "sapo_dourado_oficial",
        color: "#facc15",
      });
      return;
    }

    case "pedro_evil_raging_frog": {
      startRagingFrog(state);
      return;
    }

    case "tijolo_cockatoo": {
      emitSfx(state, "squawk");
      const shout = pickRandom(COCKATOO_LINES, rng);
      addSpeech(state, "cockatoo", shout, "#111", "#facc15", 115);
      scheduleLaneTelegraph(state, 0, 24, fighter.facing < 0, GROUND_Y - 125, "#facc15", {
        kind: "spawn_cockatoo",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 110 : state.cameraX - 110,
          y: GROUND_Y - 125,
          vx: fighter.facing * 9.2,
          shout,
          hasHit: false,
        },
      });
      emitChat(state, `🦜 CACATUA GIGANTE: "${shout}"`, {
        name: "cacatua_do_tio",
        color: "#facc15",
      });
      return;
    }

    case "chimarrao_super": {
      addSpeech(
        state,
        fighter.side,
        "BAH TCHÊ!! CHIMARREADA REVOLUCIONÁRIA COM O TIJOLO E O F-50!!",
        "#dcfce7",
        "#14532d",
        130,
      );
      addSpeech(state, "f50", "APOIO AÉREO PRO CHIMARRÃO!! BASED!!", "#fff", "#0284c7", 110);
      emitSfx(state, "thunder");
      emitSfx(state, "jet");
      state.shake = 18;
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 24,
        maxR: 310,
        hasHit: false,
        color: "#22c55e",
        dmg: 12,
        drainMeter: 14,
        drainLabel: "CHIMARREADA! -ULT",
        drainColor: "#4ade80",
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#22c55e", 26, 7.5);
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#f8fafc", 18, 6.5);
      const tags = ["BAH TCHÊ!", "80°C!", "MATE AMARGO!", "BASED!", "MOGGADO!"] as const;
      for (let i = 0; i < tags.length; i++) {
        const dropX = state.cameraX + 115 + i * 182 + (rng() * 32 - 16);
        scheduleTelegraphedProjectile(
          state,
          i * 8,
          22,
          {
            owner: fighter.side,
            x: dropX,
            y: -26,
            vx: fighter.facing * 1.1,
            vy: 9.0,
            w: 58,
            h: 44,
            dmg: 10,
            text: tags[i] ?? "MATE!",
            kind: "mate_splash",
            life: 96,
          },
          "#4ade80",
          "whiff",
        );
      }
      scheduleLaneTelegraph(state, 16, 20, fighter.facing < 0, GROUND_Y - 54, "#ef4444", {
        kind: "spawn_stampede",
        entry: {
          owner: fighter.side,
          sheetKey: "tijolo",
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
          y: GROUND_Y,
          vx: fighter.facing * 10.2,
          hasHit: false,
        },
      });
      scheduleLaneTelegraph(state, 24, 22, fighter.facing < 0, 120, "#38bdf8", {
        kind: "spawn_jet",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 100 : state.cameraX - 100,
          y: 120,
          vx: fighter.facing * 12.8,
          dropped: false,
        },
      });
      emitChat(
        state,
        "🧉🧱✈️ CHIMARRÃO ATIVOU CHIMARREADA REVOLUCIONÁRIA!! MATE FERVENTE + TIJOLO + F-50!!",
        {
          name: "chimarrao_da_revolucao",
          color: "#4ade80",
        },
      );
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
        const dropX = state.cameraX + 110 + m * 175 + (rng() * 40 - 20);
        scheduleTelegraphedProjectile(
          state,
          m * 10,
          22,
          {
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
          "#38bdf8",
          "whiff",
        );
      }
      return;
    }

    case "velho_fascista_super": {
      addSpeech(
        state,
        fighter.side,
        "VOCÊ NÃO ESTÁ PREPARADO PARA ESTA CONVERSA!!",
        "#f5f5f4",
        "#44403c",
        125,
      );
      emitSfx(state, "thunder");
      state.shake = 18;
      emitChat(
        state,
        "🕸️ VELHO FASCISTA ATIVOU A GRANDE CONSPIRAÇÃO!! DESVIE DOS TENTÁCULOS DO MARXISMO CULTURAL!",
        {
          name: "guru_do_cachimbo",
          color: "#a8a29e",
        },
      );
      const targetX = fighter.isPlayer ? state.p2.x : state.p1.x;
      const tendrilLabels = [
        "MARXISMO CULTURAL!",
        "FORO DE SP!",
        "GEORGE SOROS!",
        "IMBECIL COLETIVO!",
      ] as const;
      const offsets = [0, -115, 115, 0] as const;
      state.conspiracyWeb = {
        owner: fighter.side,
        timer: 185,
        maxTimer: 185,
        tendrils: tendrilLabels.map((label, idx) => ({
          x: Math.max(95, Math.min(STAGE_WIDTH - 95, targetX + (offsets[idx] ?? 0))),
          delay: idx * 28,
          telegraph: 28,
          active: 22,
          hasHit: false,
          label,
        })),
      };
      return;
    }

    case "nando_duo_super": {
      addSpeech(
        state,
        fighter.side,
        "EU AVISEI QUE ERA DE FIBRA DE VIDRO, CARA!!",
        "#fef08a",
        "#78350f",
        125,
      );
      emitSfx(state, "jet");
      emitChat(
        state,
        "📦🚗 UNBOXING DA SHOPEE + MUSTANG DE FIBRA DE VIDRO EM VELOCIDADE ABSURDA!!",
        {
          name: "mestres_do_mustang",
          color: "#eab308",
        },
      );
      const boxes = [
        "GUITARRA R$49,90!",
        "PEDAL FAKE!",
        "CURSO DE ROCK!",
        "GARANTIA SHOPEE!",
      ] as const;
      for (let i = 0; i < boxes.length; i++) {
        const dropX = state.cameraX + 140 + i * 215 + (rng() * 50 - 25);
        scheduleTelegraphedProjectile(
          state,
          i * 10,
          22,
          {
            owner: fighter.side,
            x: dropX,
            y: -26,
            vx: fighter.facing * 1.4,
            vy: 6.2,
            gravity: 0.24,
            w: 58,
            h: 54,
            dmg: 9,
            text: boxes[i] ?? "SHOPEE!",
            kind: "shopee_box",
            life: 95,
          },
          "#f59e0b",
          "whiff",
        );
      }
      scheduleTelegraphedProjectile(
        state,
        36,
        24,
        {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 80 : state.cameraX - 80,
          y: GROUND_Y - 30,
          vx: fighter.facing * 14.5,
          vy: 0,
          shatterOnHit: true,
          w: 132,
          h: 52,
          dmg: 16,
          text: "FIBRA DE VIDRO!!",
          kind: "fake_mustang",
          life: 110,
        },
        "#ef4444",
        "jet",
      );
      return;
    }

    case "pavanaton_super": {
      addSpeech(state, fighter.side, "A VIDA COMEÇA NO MEU ÚTERO!!", "#fef9c3", "#a16207", 115);
      emitSfx(state, "thunder");
      state.shake = 16;
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 32,
        y: GROUND_Y,
        r: 24,
        maxR: 250,
        hasHit: false,
        color: "#eab308",
        dmg: 12,
      });
      emitChat(state, "👑 PAVANATON ATIVOU A TEORIA DO ÚTERO + TEMPESTADE DE OURO DO NILO!!", {
        name: "farao_do_capital",
        color: "#facc15",
      });
      for (let i = 0; i < 6; i++) {
        const dropX = state.cameraX + 100 + i * 150 + (rng() * 36 - 18);
        scheduleTelegraphedProjectile(
          state,
          i * 8,
          20,
          {
            owner: fighter.side,
            x: dropX,
            y: -26,
            vx: fighter.facing * 1.2,
            vy: 6.4,
            gravity: 0.22,
            bouncesLeft: 1,
            w: 52,
            h: 52,
            dmg: 10,
            text: "$",
            kind: "golden_coin",
            life: 110,
          },
          "#facc15",
          "special",
        );
      }
      return;
    }

    case "deputado_reels_super": {
      const rantDur = 165;
      fighter.state = "super";
      fighter.stateTimer = 0;
      fighter.stateDur = rantDur;
      fighter.invuln = Math.max(fighter.invuln, 95);
      state.podiumRant = {
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        facing: fighter.facing,
        timer: rantDur,
        maxTimer: rantDur,
      };
      addSpeech(
        state,
        fighter.side,
        "HOJE EU ME SINTO A DEPUTADA NIKOLE!! COMPARTILHA ESSE REELS!!",
        "#fff",
        "#1d4ed8",
        160,
      );
      emitSfx(state, "thunder");
      state.shake = 20;
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 24,
        maxR: 260,
        hasHit: false,
        color: "#92400e",
        dmg: 11,
        drainMeter: 14,
        drainLabel: "FALA BOSTA! -ULT",
        drainColor: "#f59e0b",
      });
      emitChat(
        state,
        "👱‍♀️🏛️💩 DEPUTADO REELS SUBIU NO PALANQUINHO DE PERUCA!! CHUVA DE BOSTA EM REELS 9:16!!",
        {
          name: "deputado_reels",
          color: "#60a5fa",
        },
      );
      const poopTags = [
        "PIX TAXADO!",
        "LAUDO DE IA!",
        "90 BILHÕES!",
        "BANHEIRO UNISSEX!",
        "COMUNISMO!!",
        "COMPARTILHA!!",
      ] as const;
      for (let i = 0; i < poopTags.length; i++) {
        const dropX = state.cameraX + 95 + i * 158 + (rng() * 32 - 16);
        scheduleTelegraphedProjectile(
          state,
          12 + i * 14,
          22,
          {
            owner: fighter.side,
            x: dropX,
            y: -28,
            vx: fighter.facing * 1.1,
            vy: 6.6,
            gravity: 0.22,
            w: 64,
            h: 52,
            dmg: 10,
            text: poopTags[i] ?? "FAKE NEWS!",
            kind: "poop",
            life: 110,
          },
          "#b45309",
          "special",
        );
      }
      return;
    }

    case "brasao_history": {
      addSpeech(state, fighter.side, "A DITADURA NUNCA EXISTIU!!", "#fef9c3", "#7f1d1d", 130);
      emitSfx(state, "thunder");
      state.shake = 18;
      state.historyRewrite = {
        owner: fighter.side,
        timer: 165,
        maxTimer: 165,
      };
      emitChat(
        state,
        '📖 BRASÃO REESCREVEU A HISTÓRIA: "NÃO ENCONTRAMOS EVIDÊNCIAS DE QUE ESSE PERSONAGEM PARTICIPOU DA LUTA!"',
        {
          name: "brasao_de_armas",
          color: "#ef4444",
        },
      );
      for (const k of [0, 1]) {
        scheduleLaneTelegraph(state, k * 24, 20, fighter.facing < 0, GROUND_Y - 54, "#ef4444", {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey: "brasao_armas",
            x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
            y: GROUND_Y,
            vx: fighter.facing * (8.6 + k * 1.4),
            hasHit: false,
          },
        });
      }
      const chapters = ["PESQUISA!", "ROTEIRO!", "EDIÇÃO!", "DIREÇÃO!"] as const;
      for (let i = 0; i < chapters.length; i++) {
        const dropX = state.cameraX + 135 + i * 215 + (rng() * 44 - 22);
        scheduleTelegraphedProjectile(
          state,
          i * 11,
          20,
          {
            owner: fighter.side,
            x: dropX,
            y: -26,
            vx: fighter.facing * 1.5,
            vy: 6.4,
            gravity: 0.22,
            w: 54,
            h: 44,
            dmg: 10,
            text: chapters[i] ?? "FONTE!",
            kind: "templar_tome",
            life: 96,
          },
          "#facc15",
          "whiff",
        );
      }
      return;
    }

    case "crepe_super": {
      addSpeech(
        state,
        fighter.side,
        "NÃO É SOBRE QUEM ESTÁ CERTO!! É SOBRE QUEM ESTÁ DO OUTRO LADO DO PT!! CIRO 2030!!",
        "#fef3c7",
        "#92400e",
        130,
      );
      addSpeech(
        state,
        "cameo",
        "APROVADO, CREPE!! EXCELENTE SUBMISSÃO TEÓRICA!!",
        "#fff",
        "#dc2626",
        115,
      );
      emitSfx(state, "thunder");
      state.shake = 18;
      emitChat(
        state,
        "🔄🥞 O CREPE ATIVOU O OUROBOROS MAMATÓRIO!! PIKACHU + PESCADOR + GRANDE LÍDER EM CÍRCULO!!",
        {
          name: "fred_crepe",
          color: "#f59e0b",
        },
      );
      const crepeAllies: readonly SheetKey[] = ["gaiofato", "pescador_mmt", "grande_lider"];
      crepeAllies.forEach((sheetKey, idx) => {
        scheduleLaneTelegraph(state, idx * 15, 22, fighter.facing < 0, GROUND_Y - 54, "#f59e0b", {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey,
            x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
            y: GROUND_Y,
            vx: fighter.facing * (8.0 + idx * 1.2),
            hasHit: false,
          },
        });
      });
      const headlines = [
        "JONES ME NOTA!",
        "CIRO AVISOU!",
        "PLANO 200 PÁG!",
        "AUTOCRÍTICA!",
        "FRENTE SEM PT!",
      ] as const;
      for (let i = 0; i < headlines.length; i++) {
        const dropX = state.cameraX + 115 + i * 180 + (rng() * 36 - 18);
        scheduleTelegraphedProjectile(
          state,
          i * 9,
          22,
          {
            owner: fighter.side,
            x: dropX - fighter.facing * 70,
            y: -26,
            vx: fighter.facing * 2.4,
            vy: 7.4,
            w: 58,
            h: 52,
            dmg: 10,
            text: headlines[i] ?? "SUBSTACK!",
            kind: "crepe_scroll",
            life: 96,
          },
          "#f59e0b",
          "whiff",
        );
      }
      return;
    }

    case "gaiofato_super": {
      addSpeech(
        state,
        fighter.side,
        "EU NÃO ABANDONEI O GOVERNO — ELE ABANDONOU A CLASSE!! NÃO EXISTE ESQUERDA SEM RUPTURA!!",
        "#111",
        "#facc15",
        130,
      );
      addSpeech(
        state,
        "cameo",
        "VAI, MEU PIKACHU!! EXPURGA TODOS OS CONCILIADORES!!",
        "#fff",
        "#dc2626",
        115,
      );
      emitSfx(state, "thunder");
      state.shake = 18;
      emitChat(
        state,
        "⚡🚢 PIKACHU DO LÍDER ATIVOU REVOLUÇÃO CONTRA A REVOLUÇÃO!! DESEMBARQUE + CHUVA DE PURISMO!!",
        {
          name: "historia_cabeluda",
          color: "#facc15",
        },
      );
      const bolts = [
        "ERROU O TIMING!",
        "E O CABELEIREIRO?!",
        "DESEMBARQUE!",
        "CONCILIAÇÃO!",
        "RUPTURA JÁ!",
      ] as const;
      for (let i = 0; i < bolts.length; i++) {
        const dropX = state.cameraX + 110 + i * 185 + (rng() * 34 - 17);
        scheduleTelegraphedProjectile(
          state,
          i * 8,
          22,
          {
            owner: fighter.side,
            x: dropX,
            y: -24,
            vx: fighter.facing * 1.4,
            vy: 9.8,
            w: 44,
            h: 54,
            dmg: 11,
            text: bolts[i] ?? "CHOQUE!",
            kind: "shock_bolt",
            life: 92,
          },
          "#facc15",
          "thunder",
        );
      }
      return;
    }

    case "pescador_super": {
      state.tideTimer = 215;
      addSpeech(
        state,
        fighter.side,
        "MARÉ DA PESCARIA!! ENTRE ESSES DOIS EU VOU PESCAR!!",
        "#e0f2fe",
        "#0284c7",
        140,
      );
      addSpeech(
        state,
        "cameo",
        "ISSO AÍ, MEU POLICIAL BOM!! GRAVA VÍDEO PASSANDO PANO AGORA!!",
        "#fff",
        "#dc2626",
        120,
      );
      emitSfx(state, "thunder");
      state.shake = 18;
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 28,
        maxR: 320,
        hasHit: false,
        color: "#0ea5e9",
        dmg: 13,
        drainMeter: 16,
      });
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#38bdf8", 30, 8);
      spawnParticles(state, rng, fighter.x, fighter.y - 80, "#e0f2fe", 22, 7);

      const hookHeights = [GROUND_Y - 52, GROUND_Y - 114, GROUND_Y - 178] as const;
      const hookTags = ["BAIXO!", "VEM CÁ!", "PELEGÃO!"] as const;
      for (let h = 0; h < hookHeights.length; h++) {
        const y = hookHeights[h] ?? GROUND_Y - 110;
        scheduleLaneTelegraph(state, 10 + h * 26, 20, fighter.facing < 0, y, "#38bdf8", {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 64,
            y,
            vx: fighter.facing * 15.2,
            vy: 0,
            isHook: true,
            hookReturning: false,
            w: 66,
            h: 40,
            dmg: 10,
            text: hookTags[h] ?? "FISGADO!",
            kind: "scorpion_hook",
            life: 70,
          },
        });
      }

      const fishTags = ["PELEGÃO!", "MMT!", "ADULTO!", "VOU PESCAR!"] as const;
      for (let i = 0; i < fishTags.length; i++) {
        const jumpX = state.cameraX + 140 + i * 215 + (rng() * 36 - 18);
        scheduleAction(state, 18 + i * 22, {
          kind: "spawn_projectile",
          sfx: "jump",
          projectile: {
            owner: fighter.side,
            x: jumpX,
            y: GROUND_Y - 8,
            vx: fighter.facing * (3.2 + (i % 2) * 1.4),
            vy: -13.2,
            gravity: 0.36,
            w: 64,
            h: 46,
            dmg: 10,
            text: fishTags[i] ?? "PELEGÃO!",
            kind: "pelegao_fish",
            life: 95,
          },
        });
      }

      scheduleLaneTelegraph(state, 56, 22, fighter.facing < 0, GROUND_Y - 125, "#facc15", {
        kind: "spawn_cockatoo",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 110 : state.cameraX - 110,
          y: GROUND_Y - 125,
          vx: fighter.facing * 9.8,
          shout: "VAMOS APAZIGUAR E PESCAR!!",
          hasHit: false,
        },
      });
      emitChat(
        state,
        "🎣🌊 PESCADOR DA MMT ATIVOU MARÉ DA PESCARIA!! 3 FISGADAS + CHUVA DE PELEGÕES + CACATUA!!",
        {
          name: "policial_bom_mmt",
          color: "#38bdf8",
        },
      );
      return;
    }

    case "lider_stampede": {
      addSpeech(state, fighter.side, "AVANÇAR, MILITÂNCIA!!", "#fff", "#991b1b", 110);
      emitChat(state, "🐂 GRANDE LÍDER JOGOU O GADO NA ARENA!! CORRE PEDRO!!", {
        name: "grande_lider_oficial",
        color: "#ef4444",
      });
      STAMPEDE_HERD.forEach((sheetKey, idx) => {
        scheduleLaneTelegraph(state, idx * 10, 22, fighter.facing < 0, GROUND_Y - 54, "#ef4444", {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey,
            x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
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
      addSpeech(
        state,
        fighter.side,
        "O BRASIL SERÁ UMA GRANDE POTÊNCIA, NEM QUE SEJA NA MARRA!!",
        "#facc15",
        "#7f1d1d",
        130,
      );
      emitSfx(state, "thunder");
      emitChat(
        state,
        "🏭🤝 STALIN-VARGAS ATIVOU A GRANDE CONCILIAÇÃO!! TANQUES DO BNDES + FRENTE NAZBOL!!",
        {
          name: "projeto_nacional_v47",
          color: "#ef4444",
        },
      );
      for (let t = 0; t < 3; t++) {
        scheduleLaneTelegraph(state, t * 19, 24, fighter.facing < 0, GROUND_Y - 46, "#ef4444", {
          kind: "spawn_tank",
          entry: {
            owner: fighter.side,
            x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 90 : state.cameraX - 90,
            y: GROUND_Y,
            vx: fighter.facing * 5.8,
            hasHit: false,
          },
        });
      }
      const frenteHerd: readonly SheetKey[] = ["crepe", "gaiofato", "pescador_mmt", "grande_lider"];
      frenteHerd.forEach((sheetKey, idx) => {
        scheduleLaneTelegraph(
          state,
          10 + idx * 14,
          20,
          fighter.facing < 0,
          GROUND_Y - 54,
          "#facc15",
          {
            kind: "spawn_stampede",
            entry: {
              owner: fighter.side,
              sheetKey,
              x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 60 : state.cameraX - 60,
              y: GROUND_Y,
              vx: fighter.facing * (7.8 + (idx % 2) * 1.3),
              hasHit: false,
            },
          },
        );
      });
      const labels = ["BNDES!", "PETROBRAS!", "PROJETO v47!", "SOBERANIA!", "DIALÉTICA!"] as const;
      for (let m = 0; m < labels.length; m++) {
        const dropX = state.cameraX + 125 + m * 175;
        scheduleTelegraphedProjectile(
          state,
          m * 9,
          22,
          {
            owner: fighter.side,
            x: dropX - fighter.facing * 120,
            y: -25,
            vx: fighter.facing * 3.4,
            vy: 9.6,
            w: 44,
            h: 52,
            dmg: 11,
            text: labels[m] ?? "PROJETO v47!",
            kind: "missile",
            life: 95,
          },
          "#ef4444",
          "jet",
        );
      }
      return;
    }

    case "stalin_kawaii_super": {
      addSpeech(
        state,
        fighter.side,
        "PRINTADO PRO DISCORD!! RATIO SUPREMO!!",
        "#f5d0fe",
        "#7e22ce",
        115,
      );
      emitSfx(state, "thunder");
      emitChat(state, "⌨️🌈 STALIN_07 ACIONOU A BOTNET DO DISCORD + CHUVA DE TECLADOS RGB!!", {
        name: "stalin_kawaii_2007",
        color: "#c084fc",
      });
      const tags = ["RATIO!", "L + BOZO", "PRINTADO!", "UWU!", "DESINSCRITO!", "GG EZ"] as const;
      for (let i = 0; i < tags.length; i++) {
        const baseY = fighter.y - 68 - (i % 3) * 30;
        scheduleAction(state, i * 7, {
          kind: "spawn_projectile",
          sfx: i % 2 === 0 ? "special" : "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 52,
            y: baseY,
            baseY,
            vx: fighter.facing * (10.5 + (i % 2) * 1.4),
            vy: 0,
            waveAmp: 28,
            waveFreq: 0.25,
            age: i * 5,
            w: i % 2 === 0 ? 84 : 78,
            h: 32,
            dmg: 8,
            text: tags[i] ?? "RATIO!",
            kind: i % 2 === 0 ? "rgb_keyboard" : "ratio_spam",
            life: 96,
          },
        });
      }
      return;
    }

    case "cancel_thread": {
      const color = fighter.opp?.color ?? "#e11d48";
      addSpeech(state, fighter.side, "CANCELAMENTO EM MASSA!!", "#fff", color, 110);
      emitChat(state, "🧵 KRUPSKAIA SUBIU THREAD DE 99 TWEETS NO X!! CHUVA DE EXPOSED!!", {
        name: "krupskaiaboladona",
        color: "#fb7185",
      });
      const tweets = [
        "FIO 1/99!",
        "EXPOSED!!",
        "NOTA DE REPÚDIO!",
        "CANCELADO!",
        "FIO 99/99!",
      ] as const;
      for (let i = 0; i < tweets.length; i++) {
        const dropX = state.cameraX + 120 + i * 180 + (rng() * 34 - 17);
        scheduleTelegraphedProjectile(
          state,
          i * 9,
          22,
          {
            owner: fighter.side,
            x: dropX - fighter.facing * 90,
            y: -26,
            vx: fighter.facing * 3.1,
            vy: 7.4,
            w: 110,
            h: 44,
            dmg: 10,
            text: tweets[i] ?? "THREAD 99/99",
            kind: "cancel_tweet",
            life: 95,
          },
          "#fb7185",
          "bleep",
        );
      }
    }
  }
}
