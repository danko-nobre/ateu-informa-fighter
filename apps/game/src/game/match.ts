import {
  ARENA_WIDTH,
  GROUND_Y,
  INITIAL_ROUND_TIME,
  INTRO_DURATION_TICKS,
  WO_CUTSCENE_TICKS,
} from "./constants";
import { emitChat, emitMatchResult, emitSfx, emitVoice, emitVoiceStop } from "./events";
import { createGoldenFrog } from "./golden-frog";
import {
  getChapterForOpponent,
  getOpponentByIndex,
  getPlayerDefinition,
  OPPONENTS,
} from "./roster";
import { addSpeech, createFighter, scheduleAction } from "./state";
import type { GameMode, GameState, MatchResultSummary, OpponentId, VoiceId } from "./types";

const INTRO_VOICE_BY_OPPONENT: Partial<Record<OpponentId, VoiceId>> = {
  grande_lider: "intro_grande_lider",
  tijolo: "intro_tijolo",
  f50: "intro_f50",
  capitao_burnout: "intro_capitao_burnout",
};

const PEDRO_INTRO_REPLY_DELAY_TICKS = 39;

export function openTower(state: GameState, stageIdx: number): void {
  state.gameMode = "arcade";
  state.currentOppIndex = stageIdx;
  state.phase = "tower";
  emitSfx(state, "towerStep");
}

export function returnToMenu(state: GameState): void {
  emitVoiceStop(state);
  state.phase = "menu";
}

export function startMatch(state: GameState, mode: GameMode, oppIdx: number): void {
  state.gameMode = mode;
  state.currentOppIndex = oppIdx;
  state.p1Wins = 0;
  state.p2Wins = 0;
  state.roundNum = 1;
  state.lastWinWasWO = false;
  state.lastResult = null;
  const opp = getOpponentByIndex(oppIdx);
  const playerDef = getPlayerDefinition(state.playerId);
  const chapter = getChapterForOpponent(opp.id);
  const prefix =
    mode === "arcade" ? `CAP. ${chapter.number} (${chapter.title.toUpperCase()}) • ` : "";
  emitChat(state, `🔥 ${prefix}COMEÇOU: ${playerDef.name} vs ${opp.name}!`, {
    name: "SISTEMA",
    color: "#facc15",
  });
  startRound(state);
}

export function startRound(state: GameState): void {
  const opp = getOpponentByIndex(state.currentOppIndex);
  state.p1 = createFighter(true, state.difficulty, null, state.playerId);
  state.p2 = createFighter(false, state.difficulty, opp);
  state.projectiles = [];
  state.particles = [];
  state.hitBursts = [];
  state.afterimages = [];
  state.jets = [];
  state.floatingTexts = [];
  state.speechBubbles = [];
  state.scheduled = [];
  state.cameoLider = null;
  state.burnoutGag = null;
  state.goldenFrog = state.playerId === "pedro_evil" ? createGoldenFrog(state.p1.x) : null;
  state.ragingFrog = null;
  state.telegraphs = [];
  state.burnoutWOTriggered = false;
  state.fightElapsed = 0;
  state.superCutin = null;
  state.cockatoos = [];
  state.stampede = [];
  state.screenCrack = null;
  state.conspiracyWeb = null;
  state.historyRewrite = null;
  state.vortex = null;
  state.shockwaves = [];
  state.tanks = [];
  state.roundTime = INITIAL_ROUND_TIME;
  state.roundTimeAcc = 0;
  state.hitstop = 0;
  state.shake = 0;
  state.superFlash = 0;
  state.phase = "intro";
  state.phaseTimer = INTRO_DURATION_TICKS;
  state.announcerText = `ROUND ${state.roundNum}`;
  state.announcerTimer = INTRO_DURATION_TICKS;

  emitSfx(state, "roundStart");

  if (state.roundNum === 1) {
    const introVoice = INTRO_VOICE_BY_OPPONENT[opp.id] ?? "round_um";
    emitVoice(state, introVoice);
    addSpeech(state, "p2", opp.taunts[0] ?? opp.specialName, "#fff", opp.color);
    scheduleAction(state, PEDRO_INTRO_REPLY_DELAY_TICKS, { kind: "pedro_intro_reply" }, false);
  }
}

export function triggerBurnoutWO(state: GameState): void {
  state.burnoutWOTriggered = true;
  state.lastWinWasWO = true;
  state.phase = "wo_cutscene";
  state.phaseTimer = WO_CUTSCENE_TICKS;
  state.projectiles = [];
  state.scheduled = [];
  state.p1.vx = 0;
  state.p2.vx = 0;
  state.p1.state = "idle";
  state.p2.state = "hurt";
  state.superFlash = 26;
  state.shake = 18;
  emitSfx(state, "thunder");
  emitVoice(state, "wo_sectario");

  const dropX = Math.max(180, Math.min(ARENA_WIDTH - 180, (state.p1.x + state.p2.x) / 2));
  state.cameoLider = {
    x: dropX,
    y: -60,
    targetY: GROUND_Y,
    facing: state.p2.x >= dropX ? 1 : -1,
    yelled: false,
  };
  emitChat(state, "🚨 O GRANDE LÍDER ENTROU NA CALL!!", { name: "mod_do_canal", color: "#facc15" });
}

export function finishMatch(state: GameState, playerWon: boolean): void {
  state.phase = "match_end";
  const opp = getOpponentByIndex(state.currentOppIndex);
  const playerDef = getPlayerDefinition(state.playerId);
  const isEvil = state.playerId === "pedro_evil";
  const isFinalArcade =
    state.gameMode === "arcade" && state.currentOppIndex >= OPPONENTS.length - 1;
  const unlockedEvilPedro = playerWon && isFinalArcade && state.difficulty === "hard";

  let result: MatchResultSummary;
  if (playerWon) {
    emitSfx(state, "win");
    emitVoice(
      state,
      isEvil
        ? state.tick % 2 === 0
          ? "pedro_dourado_clareza"
          : "pedro_evil_risada"
        : state.lastWinWasWO
          ? "pedro_beijo_entediado"
          : "pedro_beijo_alegre",
    );
    result = {
      playerWon: true,
      badge: state.lastWinWasWO
        ? "W.O. • FACADA NAS COSTAS"
        : isFinalArcade
          ? "MODO ARCADE ZERADO!"
          : `VITÓRIA • ${state.p1Wins} - ${state.p2Wins}`,
      title: isFinalArcade
        ? "STALIN-VARGAS DERROTADO!"
        : state.lastWinWasWO
          ? "TODO MUNDO PERDEU!!"
          : `${playerDef.shortName} VENCEU!`,
      speaker: playerDef.name,
      quote: isEvil
        ? '"Tem que ter clareza!! Como isso pode ser racional, porra?! O Magnânimo Sapo Dourado não perdoa!"'
        : `"${opp.pedroWinQuote}"`,
      canAdvanceTower: state.gameMode === "arcade" && state.currentOppIndex < OPPONENTS.length - 1,
      unlockedEvilPedro,
    };
    emitChat(
      state,
      state.lastWinWasWO
        ? 'KKKKKKK PERDEU DE W.O. PRO "SECTÁRIO!!" 🏳️'
        : `KKKKKKK ${opp.shortName} FOI DE BASE!`,
      { name: "viewer_das_3h", color: "#34d399" },
    );
  } else {
    emitVoice(state, "ko_derrota");
    result = {
      playerWon: false,
      badge: `DERROTA • ${state.p1Wins} - ${state.p2Wins}`,
      title: `${opp.shortName} VENCEU!`,
      speaker: opp.name,
      quote: `"${opp.winQuote}"`,
      canAdvanceTower: false,
    };
    emitChat(state, "CANCELEI A LIVE! RATIO + L!", {
      name: opp.handle.replace("@", ""),
      color: "#f87171",
    });
  }

  emitMatchResult(state, result);
}
