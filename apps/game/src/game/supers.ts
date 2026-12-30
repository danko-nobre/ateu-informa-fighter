import { getFighterSheetKey } from "./animation";
import { applyDamage } from "./combat";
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
import { getFighterProfile } from "./roster";
import {
  addFloatingText,
  addSpeech,
  getFighterBySide,
  getOpponentFighter,
  scheduleAction,
  scheduleLaneTelegraph,
  scheduleTelegraphedProjectile,
  spawnAfterimage,
  spawnHitBurst,
  spawnParticles,
} from "./state";
import type { Fighter, GameState, Rng, SuperCutinPayload } from "./types";

const SUPER_CUTIN_TICKS = 58;
const NEUTRAL_DIR = { left: false, right: false, up: false, down: false } as const;

function startHyperCutin(
  state: GameState,
  fighter: Fighter,
  title: string,
  subtitle: string,
  color: string,
  payload: SuperCutinPayload,
): void {
  fighter.meter = 0;
  fighter.state = "super";
  fighter.stateTimer = 0;
  fighter.stateDur = 44;
  fighter.hasHit = true;
  fighter.vx = 0;
  fighter.invuln = Math.max(fighter.invuln, SUPER_INVULN_TICKS);
  state.superFlash = 18;
  state.shake = 12;
  spawnAfterimage(state, fighter);
  emitSfx(state, "hyperCutin");
  state.superCutin = {
    fighterSide: fighter.side,
    sheetKey: getFighterSheetKey(fighter),
    title,
    subtitle,
    color,
    timer: SUPER_CUTIN_TICKS,
    maxTimer: SUPER_CUTIN_TICKS,
    payload,
  };
}

export function triggerSuperClash(state: GameState, challenger: Fighter, rng: Rng): boolean {
  const cutin = state.superCutin;
  if (!cutin || cutin.fighterSide === challenger.side || challenger.meter < MAX_METER) {
    return false;
  }

  const initiator = getFighterBySide(state, cutin.fighterSide);
  state.superCutin = null;
  initiator.meter = SUPER_CLASH_REFUND_METER;
  challenger.meter = SUPER_CLASH_REFUND_METER;
  initiator.invuln = Math.max(initiator.invuln, 16);
  challenger.invuln = Math.max(challenger.invuln, 16);
  initiator.state = "idle";
  challenger.state = "idle";
  const pushDir = initiator.x <= challenger.x ? -1 : 1;
  initiator.vx = pushDir * 10;
  challenger.vx = -pushDir * 10;

  state.hitstop = SUPER_CLASH_HITSTOP_TICKS;
  state.superFlash = 24;
  state.shake = 22;
  state.announcerText = "HYPER CLASH!!";
  state.announcerTimer = 60;
  emitSfx(state, "thunder");
  emitSfx(state, "crack");

  const midX = (initiator.x + challenger.x) / 2;
  const midY = Math.min(initiator.y, challenger.y) - 96;
  spawnHitBurst(state, midX, midY, "heavy", 1);
  spawnParticles(state, rng, midX, midY, "#facc15", 28, 9);
  spawnParticles(state, rng, midX, midY, "#38bdf8", 22, 8);
  addFloatingText(state, midX, midY - 46, "HYPER CLASH!!", "#facc15", 28);
  addFloatingText(state, midX, midY - 14, "+50% ULT DEVOLVIDO!", "#38bdf8", 16);
  emitChat(state, "💥⚡ HYPER CLASH!! AS DUAS ULTIMATES SE ANULARAM NO AR!!", {
    name: "mod_do_canal",
    color: "#facc15",
  });
  return true;
}

export function triggerSuperAction(state: GameState, fighter: Fighter, rng: Rng): void {
  if (state.gameMode === "arcade" && !fighter.isPlayer && fighter.fighterId === "capitao_burnout") {
    return;
  }
  if (fighter.meter < MAX_METER) return;

  const id = fighter.fighterId;
  const profile = getFighterProfile(id);

  if (id === "pedro_evil") {
    emitVoice(state, "pedro_dourado_ahhhh");
    const frogReady =
      state.goldenFrog !== null &&
      state.goldenFrog.owner === fighter.side &&
      state.goldenFrog.meter >= MAX_METER;
    if (frogReady && state.goldenFrog) {
      state.goldenFrog.meter = 0;
      state.goldenFrog.notifiedFull = false;
      startHyperCutin(
        state,
        fighter,
        "SHUN GOKU SAPO!!",
        "明晰 • AGARRÃO DO MAGNÂNIMO SAPO DOURADO!!",
        "#facc15",
        { kind: "pedro_evil_raging_frog" },
      );
      return;
    }
    startHyperCutin(
      state,
      fighter,
      "MAGNÂNIMO SAPO DOURADO!!",
      "TEM QUE TER CLAREZA!! AVANÇO OLÍMPICO!!",
      "#facc15",
      { kind: "pedro_evil_frog" },
    );
    return;
  }

  if (id === "pedro") {
    emitVoice(state, "super_pedro");
    startHyperCutin(
      state,
      fighter,
      "MARTELO DO BAN!!",
      "CALMA É O CARALHO!! MARTELADA + SELO BANIDO!!",
      "#22d3ee",
      { kind: "pedro_ban" },
    );
    return;
  }

  switch (id) {
    case "velho_fascista":
      startHyperCutin(
        state,
        fighter,
        "A GRANDE CONSPIRAÇÃO!!",
        "FIOS VERMELHOS CRUZADOS DO ALÉM!!",
        "#a855f7",
        { kind: "velho_fascista_super" },
      );
      return;
    case "nando_duo":
      startHyperCutin(
        state,
        fighter,
        "TURNÊ DO MUSTANG!!",
        "DUAS PASSADAS DO MUSTANG DE FIBRA!!",
        "#f59e0b",
        { kind: "nando_duo_super" },
      );
      return;
    case "brasao_armas":
      startHyperCutin(
        state,
        fighter,
        "A HISTÓRIA NÃO CONTADA!!",
        "REBOBINOU O VHS!! +10 HP + GOLPE TEMPLÁRIO!!",
        "#b91c1c",
        { kind: "brasao_history" },
      );
      return;
    case "pavanaton":
      startHyperCutin(
        state,
        fighter,
        "TEORIA DO ÚTERO!!",
        "PIRÂMIDE DOURADA DO CAPITAL!!",
        "#eab308",
        { kind: "pavanaton_super" },
      );
      return;
    case "deputado_reels":
      startHyperCutin(
        state,
        fighter,
        "PALANQUINHO DA PERUCA!!",
        "3 ONDAS DE CORTES E FAKE NEWS!!",
        "#ec4899",
        { kind: "deputado_reels_super" },
      );
      return;
    case "tijolo":
      startHyperCutin(
        state,
        fighter,
        "TCHHHHIIIIIO!!",
        "A CACATUA GIGANTE EXCLUSIVA DO TIJOLO!!",
        "#facc15",
        { kind: "tijolo_cockatoo" },
      );
      return;
    case "chimarrao":
      startHyperCutin(
        state,
        fighter,
        "CHIMARREADA A 80°C!!",
        "ONDA RASTEIRA DE MATE FERVENTE + GÊISER!!",
        "#16a34a",
        { kind: "chimarrao_super" },
      );
      return;
    case "f50":
      startHyperCutin(
        state,
        fighter,
        "CORREDOR BASED!!",
        "PASSADA SUPERSÔNICA + 3 BOMBAS EM SEQUÊNCIA!!",
        "#0284c7",
        { kind: "f50_barrage" },
      );
      return;
    case "krupskaia":
      startHyperCutin(
        state,
        fighter,
        "THREAD DE 99 TWEETS!!",
        "FEIXE SÔNICO DE MEGAFONE MULTI-HIT!!",
        "#db2777",
        { kind: "cancel_thread" },
      );
      return;
    case "stalin_kawaii":
      startHyperCutin(
        state,
        fighter,
        "RATIO + L!!",
        "DASH + SEQUÊNCIA DE TECLADADAS RGB!!",
        "#9333ea",
        { kind: "stalin_kawaii_super" },
      );
      return;
    case "capitao_burnout":
      startHyperCutin(
        state,
        fighter,
        "W.O. REVERSO!!",
        "FUGA ESTRATÉGICA + NOTAS DE REPÚDIO!!",
        "#64748b",
        { kind: "capitao_burnout_super" },
      );
      return;
    case "crepe":
      startHyperCutin(
        state,
        fighter,
        "OUROBOROS MAMATÓRIO!!",
        "REDEMOINHO DA AUTOCRÍTICA PREVENTIVA!!",
        "#d97706",
        { kind: "crepe_super" },
      );
      return;
    case "gaiofato":
      startHyperCutin(
        state,
        fighter,
        "VOLT TACKLE DO PURISMO!!",
        "3 INVESTIDAS ELÉTRICAS EM ZIGUE-ZAGUE!!",
        "#eab308",
        { kind: "gaiofato_super" },
      );
      return;
    case "pescador_mmt":
      startHyperCutin(
        state,
        fighter,
        "MARÉ DA PESCARIA!!",
        "2 FISGADAS TELEGRAFADAS + PEIXÕES DA MMT!!",
        "#0ea5e9",
        { kind: "pescador_super" },
      );
      return;
    case "grande_lider":
      startHyperCutin(
        state,
        fighter,
        "RACHAR TUDO!!",
        "TELA PARTIDA • REAJA RÁPIDO OU PERCA O CONTROLE!!",
        "#dc2626",
        { kind: "lider_crack" },
      );
      return;
    case "stalin_vargas":
      startHyperCutin(
        state,
        fighter,
        "A GRANDE CONCILIAÇÃO!!",
        "TANQUES DO BNDES + CARIMBO PROJETO NACIONAL!!",
        "#4d5d2b",
        { kind: "stalin_vargas_plan" },
      );
      return;
  }

  void rng;
  void profile;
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
  const target = getOpponentFighter(state, fighter.side);

  switch (payload.kind) {
    case "pedro_ban": {
      addSpeech(state, fighter.side, "MARTELO DO BAN!! BANIDO DA LIVE!!", "#fff", "#dc2626", 110);
      emitChat(state, '🔨 PEDRO ATIVOU: "MARTELO DO BAN!! CALMA É O CARALHO!!"', {
        name: "mod_do_canal",
        color: "#facc15",
      });
      fighter.vx = fighter.facing * 12.4;
      spawnAfterimage(state, fighter);
      if (Math.abs(target.x - fighter.x) < 220 && target.invuln <= 0) {
        applyDamage(
          state,
          fighter,
          target,
          18,
          13.5,
          -7.5,
          true,
          false,
          NEUTRAL_DIR,
          rng,
          undefined,
          { fromSuper: true, wallBounce: true },
        );
      }
      const labels = ["CALMA É O CARALHO!", "VAI TOMAR NO CU!", "BANIDO!"] as const;
      for (let i = 0; i < labels.length; i++) {
        scheduleAction(state, 4 + i * 7, {
          kind: "spawn_projectile",
          sfx: "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (56 + i * 22),
            y: fighter.y - 78 - i * 22,
            vx: fighter.facing * (12.0 + i * 0.8),
            vy: 0,
            w: 112,
            h: 46,
            dmg: 12,
            text: labels[i] ?? "BANIDO!",
            kind: "ban",
            life: 110,
          },
        });
      }
      return;
    }

    case "pedro_evil_raging_frog": {
      addSpeech(
        state,
        fighter.side,
        "SHUN GOKU SAPO!! COMO ISSO PODE SER RACIONAL?!",
        "#111",
        "#facc15",
        130,
      );
      startRagingFrog(state, fighter.side);
      return;
    }

    case "pedro_evil_frog": {
      addSpeech(
        state,
        fighter.side,
        "TEM QUE TER CLAREZA!! AVANCE, SAPO DOURADO!!",
        "#111",
        "#facc15",
        115,
      );
      addGoldenFrogMeter(state, 20);
      emitSfx(state, "thunder");
      state.projectiles.push({
        owner: fighter.side,
        x: fighter.x + fighter.facing * 72,
        y: GROUND_Y - 58,
        vx: fighter.facing * 12.6,
        vy: 0,
        w: 122,
        h: 96,
        dmg: 22,
        text: "SAPO DOURADO!!",
        kind: "golden_frog",
        life: 115,
      });
      scheduleAction(state, 10, {
        kind: "spawn_projectile",
        sfx: "thunder",
        projectile: {
          owner: fighter.side,
          x: fighter.x + fighter.facing * 64,
          y: fighter.y - 118,
          vx: fighter.facing * 13.4,
          vy: 0,
          w: 102,
          h: 38,
          dmg: 12,
          text: "CLAREZA!!",
          kind: "clarity_bolt",
          life: 105,
        },
      });
      return;
    }

    case "velho_fascista_super": {
      addSpeech(
        state,
        fighter.side,
        "A GRANDE CONSPIRAÇÃO!! TODOS OS FIOS SE CONECTAM!!",
        "#fef2f2",
        "#581c87",
        120,
      );
      emitSfx(state, "thunder");
      const labels = ["FORO DE SP!", "FETO NA PEPSI!", "NOVA ORDEM!"] as const;
      state.conspiracyWeb = {
        owner: fighter.side,
        timer: 145,
        maxTimer: 145,
        tendrils: labels.map((label, i) => ({
          x: Math.max(96, Math.min(STAGE_WIDTH - 96, target.x + (i - 1) * 145)),
          delay: i * 24,
          telegraph: 24,
          active: 14,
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
        "TURNÊ DO MUSTANG DE FIBRA!! SEGURA, SUPER TEEN!!",
        "#fff",
        "#a16207",
        120,
      );
      emitSfx(state, "special");
      scheduleLaneTelegraph(state, 0, 20, fighter.facing < 0, GROUND_Y - 36, "#f59e0b", {
        kind: "spawn_projectile",
        sfx: "crack",
        projectile: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 90 : state.cameraX - 90,
          y: GROUND_Y - 36,
          vx: fighter.facing * 14.5,
          vy: 0,
          shatterOnHit: true,
          w: 112,
          h: 54,
          dmg: 16,
          text: "MUSTANG IDA!",
          kind: "fake_mustang",
          life: 110,
        },
      });
      scheduleLaneTelegraph(state, 36, 22, fighter.facing > 0, GROUND_Y - 122, "#facc15", {
        kind: "spawn_projectile",
        sfx: "thunder",
        projectile: {
          owner: fighter.side,
          x: fighter.facing > 0 ? state.cameraX + ARENA_WIDTH + 90 : state.cameraX - 90,
          y: GROUND_Y - 122,
          vx: -fighter.facing * 14.5,
          vy: 0,
          w: 112,
          h: 54,
          dmg: 14,
          text: "VOLTA NA RAMPA!",
          kind: "fake_mustang",
          life: 110,
        },
      });
      return;
    }

    case "brasao_history": {
      addSpeech(
        state,
        fighter.side,
        "A HISTÓRIA NÃO CONTADA!! REBOBINEI A FITA!!",
        "#fef9c3",
        "#991b1b",
        120,
      );
      emitSfx(state, "thunder");
      state.historyRewrite = { owner: fighter.side, timer: 115, maxTimer: 115 };
      const heal = Math.min(10, fighter.maxHp - fighter.hp);
      if (heal > 0) {
        fighter.hp += heal;
        addFloatingText(state, fighter.x, fighter.y - 196, `REBOBINOU! +${heal} HP`, "#34d399", 18);
      }
      fighter.vx = fighter.facing * 13.4;
      spawnAfterimage(state, fighter);
      if (Math.abs(target.x - fighter.x) < 250 && target.invuln <= 0) {
        applyDamage(
          state,
          fighter,
          target,
          20,
          13.0,
          -8.5,
          true,
          false,
          NEUTRAL_DIR,
          rng,
          undefined,
          { fromSuper: true, wallBounce: true },
        );
      } else {
        state.projectiles.push({
          owner: fighter.side,
          x: fighter.x + fighter.facing * 64,
          y: fighter.y - 102,
          vx: fighter.facing * 12.2,
          vy: 0,
          w: 96,
          h: 72,
          dmg: 18,
          text: "REVISÃO!!",
          kind: "templar_tome",
          life: 95,
        });
      }
      return;
    }

    case "pavanaton_super": {
      addSpeech(
        state,
        fighter.side,
        "TEORIA DO ÚTERO!! PIRÂMIDE DOURADA DO CAPITAL!!",
        "#fef9c3",
        "#a16207",
        125,
      );
      emitSfx(state, "thunder");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 26,
        maxR: 320,
        hasHit: false,
        color: "#facc15",
        dmg: 16,
      });
      for (let i = 0; i < 2; i++) {
        const dropX = Math.max(96, Math.min(STAGE_WIDTH - 96, target.x + (i === 0 ? -70 : 70)));
        scheduleAction(state, 18 + i * 18, {
          kind: "spawn_projectile",
          sfx: "crack",
          projectile: {
            owner: fighter.side,
            x: dropX,
            y: GROUND_Y - 12,
            vx: fighter.facing * (i === 0 ? -2.2 : 2.2),
            vy: -13.6,
            gravity: 0.45,
            bouncesLeft: 1,
            w: 68,
            h: 68,
            dmg: 12,
            text: "PIRÂMIDE!",
            kind: "golden_coin",
            life: 110,
          },
        });
      }
      return;
    }

    case "deputado_reels_super": {
      addSpeech(
        state,
        fighter.side,
        "PALANQUINHO DA PERUCA!! COMPARTILHA ESSE REELS!!",
        "#fff",
        "#be185d",
        130,
      );
      emitSfx(state, "thunder");
      fighter.invuln = Math.max(fighter.invuln, 75);
      state.podiumRant = {
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        facing: fighter.facing,
        timer: 135,
        maxTimer: 135,
      };
      const heights = [GROUND_Y - 46, GROUND_Y - 134, GROUND_Y - 46] as const;
      const tags = ["PIX TAXADO!", "PERUCA!", "FAKE NEWS!"] as const;
      for (let i = 0; i < heights.length; i++) {
        const y = heights[i] ?? GROUND_Y - 90;
        scheduleLaneTelegraph(state, i * 26, 20, fighter.facing < 0, y, "#ec4899", {
          kind: "spawn_projectile",
          sfx: "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 56,
            y,
            vx: fighter.facing * 13.4,
            vy: 0,
            w: 72,
            h: 48,
            dmg: 11,
            text: tags[i] ?? "REELS!",
            kind: "poop",
            life: 95,
          },
        });
      }
      return;
    }

    case "tijolo_cockatoo": {
      const shout = "TCHHHHIIIIIO!! A GENTE SE AMA!! VESTE A CAMISADE!!";
      addSpeech(state, fighter.side, "CHAMEI A CACATUA!! TCHHHHIIIIIO!!", "#fff", "#dc2626", 115);
      addSpeech(state, "cockatoo", shout, "#111", "#facc15", 125);
      emitSfx(state, "squawk");
      scheduleLaneTelegraph(state, 0, 22, fighter.facing < 0, GROUND_Y - 120, "#facc15", {
        kind: "spawn_cockatoo",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 110 : state.cameraX - 110,
          y: GROUND_Y - 120,
          vx: fighter.facing * 11.4,
          shout,
          dmg: 22,
          hasHit: false,
        },
      });
      return;
    }

    case "chimarrao_super": {
      addSpeech(
        state,
        fighter.side,
        "CHIMARREADA A 80°C!! INUNDANDO A PRAÇA DE MATE!!",
        "#ecfdf5",
        "#15803d",
        125,
      );
      emitSfx(state, "thunder");
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 24,
        maxR: 340,
        hasHit: false,
        color: "#22c55e",
        dmg: 14,
      });
      scheduleLaneTelegraph(state, 16, 20, fighter.facing < 0, GROUND_Y - 36, "#22c55e", {
        kind: "spawn_projectile",
        sfx: "special",
        projectile: {
          owner: fighter.side,
          x: fighter.x + fighter.facing * 64,
          y: GROUND_Y - 36,
          vx: fighter.facing * 12.6,
          vy: 0,
          w: 112,
          h: 52,
          dmg: 14,
          text: "ONDA DE MATE!",
          kind: "mate_splash",
          life: 105,
        },
      });
      return;
    }

    case "f50_barrage": {
      addSpeech(
        state,
        fighter.side,
        "CORREDOR BASED!! BOMBARDEIO EM SEQUÊNCIA!!",
        "#e0f2fe",
        "#0369a1",
        120,
      );
      emitSfx(state, "jet");
      state.jets.push({
        owner: fighter.side,
        x: fighter.facing >= 0 ? state.cameraX - 90 : state.cameraX + ARENA_WIDTH + 90,
        y: 86,
        vx: fighter.facing * 16.5,
        dropped: true,
      });
      for (let i = 0; i < 3; i++) {
        const dropX = state.cameraX + 190 + i * 290;
        scheduleTelegraphedProjectile(
          state,
          i * 18,
          22,
          {
            owner: fighter.side,
            x: dropX,
            y: -24,
            vx: 0,
            vy: 11.4,
            w: 36,
            h: 48,
            dmg: 12,
            text: "BASED!",
            kind: "missile",
            life: 86,
          },
          "#38bdf8",
          "whiff",
        );
      }
      return;
    }

    case "cancel_thread": {
      addSpeech(
        state,
        fighter.side,
        "THREAD DE 99 TWEETS!! FEIXE DE REPÚDIO!!",
        "#fdf2f8",
        "#be185d",
        120,
      );
      emitSfx(state, "thunder");
      const labels = ["FIO 1/99", "PRINTADO!", "CANCELADO!!"] as const;
      for (let i = 0; i < labels.length; i++) {
        scheduleAction(state, i * 8, {
          kind: "spawn_projectile",
          sfx: "special",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (68 + i * 16),
            y: fighter.y - 108,
            vx: fighter.facing * 14.2,
            vy: 0,
            w: 116,
            h: 64,
            dmg: 10,
            text: labels[i] ?? "THREAD!",
            kind: "mega_wave",
            life: 92,
          },
        });
      }
      return;
    }

    case "stalin_kawaii_super": {
      addSpeech(
        state,
        fighter.side,
        "RATIO + L!! COMBO DE TECLADADAS RGB!!",
        "#f5f3ff",
        "#7c3aed",
        120,
      );
      emitSfx(state, "bleep");
      fighter.vx = fighter.facing * 14.0;
      spawnAfterimage(state, fighter);
      const tags = ["RATIO!", "+ L!", "PRINTADO!", "UwU!!"] as const;
      for (let i = 0; i < tags.length; i++) {
        scheduleAction(state, i * 7, {
          kind: "spawn_projectile",
          sfx: "bleep",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * (54 + i * 18),
            y: fighter.y - 94 + (i % 2 === 0 ? -18 : 16),
            vx: fighter.facing * 13.8,
            vy: 0,
            w: 84,
            h: 36,
            dmg: 8,
            text: tags[i] ?? "RATIO!",
            kind: "rgb_keyboard",
            life: 72,
          },
        });
      }
      return;
    }

    case "capitao_burnout_super": {
      const shout = "PAREM DE BRIGAR!! SOMOS TODOS AMIGOS!!";
      addSpeech(state, fighter.side, "W.O. REVERSO!! TÔ INDO EMBORA!!", "#f8fafc", "#475569", 115);
      addSpeech(state, "cockatoo", shout, "#111", "#facc15", 115);
      emitSfx(state, "squawk");
      fighter.vx = -fighter.facing * 14.2;
      fighter.vy = -8.2;
      fighter.invuln = Math.max(fighter.invuln, 32);
      scheduleLaneTelegraph(state, 0, 20, fighter.facing < 0, GROUND_Y - 120, "#facc15", {
        kind: "spawn_cockatoo",
        entry: {
          owner: fighter.side,
          x: fighter.facing < 0 ? state.cameraX + ARENA_WIDTH + 110 : state.cameraX - 110,
          y: GROUND_Y - 120,
          vx: fighter.facing * 10.6,
          shout,
          dmg: 14,
          hasHit: false,
        },
      });
      return;
    }

    case "crepe_super": {
      addSpeech(
        state,
        fighter.side,
        "OUROBOROS MAMATÓRIO!! AUTOCRÍTICA SUPREMA!!",
        "#fef3c7",
        "#92400e",
        125,
      );
      emitSfx(state, "thunder");
      state.vortex = {
        owner: fighter.side,
        x: fighter.x + fighter.facing * 110,
        y: GROUND_Y - 96,
        timer: 75,
        maxTimer: 75,
        hitTick: 0,
      };
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 22,
        maxR: 265,
        hasHit: false,
        color: "#f59e0b",
        dmg: 15,
      });
      return;
    }

    case "gaiofato_super": {
      addSpeech(
        state,
        fighter.side,
        "VOLT TACKLE DO PURISMO!! RUPTURA TOTAL!!",
        "#111",
        "#facc15",
        125,
      );
      emitSfx(state, "thunder");
      fighter.vx = fighter.facing * 15.2;
      fighter.invuln = Math.max(fighter.invuln, 26);
      spawnAfterimage(state, fighter);
      const yLevels = [GROUND_Y - 70, GROUND_Y - 135, GROUND_Y - 70] as const;
      for (let i = 0; i < yLevels.length; i++) {
        const y = yLevels[i] ?? GROUND_Y - 90;
        scheduleLaneTelegraph(state, i * 18, 18, fighter.facing < 0, y, "#facc15", {
          kind: "spawn_projectile",
          sfx: "thunder",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 52,
            y,
            vx: fighter.facing * 15.8,
            vy: 0,
            w: 84,
            h: 44,
            dmg: 11,
            text: "VOLT PURISMO!",
            kind: "shock_bolt",
            life: 72,
          },
        });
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
        130,
      );
      emitSfx(state, "thunder");
      state.shake = 16;
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 28,
        maxR: 300,
        hasHit: false,
        color: "#0ea5e9",
        dmg: 12,
      });
      const hookHeights = [GROUND_Y - 78, GROUND_Y - 148] as const;
      const hookTags = ["VEM CÁ!", "PELEGÃO!"] as const;
      for (let h = 0; h < hookHeights.length; h++) {
        const y = hookHeights[h] ?? GROUND_Y - 110;
        scheduleLaneTelegraph(state, 12 + h * 34, 22, fighter.facing < 0, y, "#38bdf8", {
          kind: "spawn_projectile",
          sfx: "whiff",
          projectile: {
            owner: fighter.side,
            x: fighter.x + fighter.facing * 64,
            y,
            vx: fighter.facing * 14.5,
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
      const fishTags = ["PELEGÃO!", "VOU PESCAR!"] as const;
      for (let i = 0; i < fishTags.length; i++) {
        const jumpX = state.cameraX + 240 + i * 380 + (rng() * 36 - 18);
        scheduleAction(state, 24 + i * 32, {
          kind: "spawn_projectile",
          sfx: "jump",
          projectile: {
            owner: fighter.side,
            x: jumpX,
            y: GROUND_Y - 8,
            vx: fighter.facing * 3.8,
            vy: -13.2,
            gravity: 0.42,
            w: 68,
            h: 42,
            dmg: 11,
            text: fishTags[i] ?? "PEIXÃO!",
            kind: "pelegao_fish",
            life: 92,
          },
        });
      }
      return;
    }

    case "lider_stampede": {
      addSpeech(state, fighter.side, "AVANÇAR, CAMARADAS!!", "#fff", "#991b1b", 120);
      emitSfx(state, "thunder");
      const fromRight = fighter.facing < 0;
      const units = ["tijolo", "chimarrao", "krupskaia"] as const;
      for (let i = 0; i < units.length; i++) {
        scheduleLaneTelegraph(state, i * 16, 18, fromRight, GROUND_Y - 52, "#ef4444", {
          kind: "spawn_stampede",
          entry: {
            owner: fighter.side,
            sheetKey: units[i] ?? "tijolo",
            x: fromRight ? state.cameraX + ARENA_WIDTH + 90 : state.cameraX - 90,
            y: GROUND_Y,
            vx: fighter.facing * 10.2,
            hasHit: false,
          },
        });
      }
      return;
    }

    case "lider_crack": {
      addSpeech(state, fighter.side, "RACHE IMEDIATAMENTE!!", "#fff", "#991b1b", 120);
      emitSfx(state, "crack");
      state.shake = 22;
      state.screenCrack = {
        owner: fighter.side,
        targetSide: target.side,
        timer: QTE_TOTAL_TICKS,
        qteTimer: target.isPlayer ? QTE_WINDOW_TICKS : 20,
        qteHits: 0,
        qteNeeded: QTE_REQUIRED_HITS,
        resolved: false,
        invertedTimer: QTE_WINDOW_TICKS,
      };
      emitChat(state, "⚡💥 O GRANDE LÍDER RACHOU A TELA AO MEIO!!", {
        name: "grande_lider_oficial",
        color: "#ef4444",
      });
      return;
    }

    case "stalin_vargas_plan": {
      addSpeech(
        state,
        fighter.side,
        "A GRANDE CONCILIAÇÃO!! TANQUES DO BNDES!!",
        "#facc15",
        "#365314",
        130,
      );
      emitSfx(state, "thunder");
      state.shake = 20;
      const fromRight = fighter.facing < 0;
      for (let i = 0; i < 2; i++) {
        scheduleLaneTelegraph(state, i * 32, 22, fromRight, GROUND_Y - 40, "#84cc16", {
          kind: "spawn_tank",
          entry: {
            owner: fighter.side,
            x: fromRight ? state.cameraX + ARENA_WIDTH + 90 : state.cameraX - 90,
            y: GROUND_Y,
            vx: fighter.facing * 9.8,
            hasHit: false,
          },
        });
      }
      state.shockwaves.push({
        owner: fighter.side,
        x: fighter.x,
        y: GROUND_Y,
        r: 28,
        maxR: 300,
        hasHit: false,
        color: "#84cc16",
        dmg: 14,
      });
      return;
    }
  }
}
