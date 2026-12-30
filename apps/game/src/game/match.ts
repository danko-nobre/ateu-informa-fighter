import {
  ARENA_WIDTH,
  GROUND_Y,
  INITIAL_CAMERA_X,
  INITIAL_ROUND_TIME,
  INTRO_DURATION_TICKS,
  MAX_METER,
  OPPONENT_START_X,
  PLAYER_START_X,
  WO_CUTSCENE_TICKS,
} from "./constants";
import { emitChat, emitMatchResult, emitSfx, emitVoice, emitVoiceStop } from "./events";
import { createGoldenFrog } from "./golden-frog";
import { getChapterForOpponent, getFighterProfile, getOpponentByIndex, OPPONENTS } from "./roster";
import { addSpeech, createFighter, scheduleAction } from "./state";
import type { GameMode, GameState, MatchResultSummary, OpponentId, VoiceId } from "./types";

const INTRO_VOICES_BY_OPPONENT: Partial<Record<OpponentId, readonly VoiceId[]>> = {
  velho_fascista: ["intro_velho_fascista_1", "intro_velho_fascista_2"],
  nando_duo: ["intro_nando_duo_1", "intro_nando_duo_2"],
  pavanaton: ["intro_pavanaton_1"],
  tijolo: ["intro_tijolo_1"],
  chimarrao: ["intro_chimarrao_1", "intro_chimarrao_2"],
  f50: ["intro_f50_1"],
  krupskaia: ["intro_krupskaia_1", "intro_krupskaia_2"],
  stalin_kawaii: ["intro_stalin_kawaii_1", "intro_stalin_kawaii_2"],
  capitao_burnout: ["intro_capitao_burnout_1"],
  crepe: ["intro_crepe_1"],
  gaiofato: ["intro_gaiofato_1", "intro_gaiofato_2"],
  pescador_mmt: [
    "intro_pescador_mmt_1",
    "intro_pescador_mmt_2",
    "intro_pescador_mmt_3",
    "intro_pescador_mmt_4",
    "intro_pescador_mmt_5",
  ],
  grande_lider: ["intro_grande_lider_1"],
  stalin_vargas: ["intro_stalin_vargas_1", "intro_stalin_vargas_2", "intro_stalin_vargas_3"],
};

export const INTRO_SUBTITLES: Partial<Record<VoiceId, string>> = {
  intro_velho_fascista_1: "Direto do além: o Velho Fascista Morto!",
  intro_velho_fascista_2: "Vem aí o Defunto Fascista que ainda passa vergonha no YouTube!",
  intro_nando_duo_1: "Com seu Mustang da Shopee e um violão desafinado: Nando e Teen!",
  intro_nando_duo_2: "Vem aí o Pinscher Moura e o eterno adolescente que não larga as bola dele!",
  intro_pavanaton_1: "O Faraó do Vale do Nilo, especialista em teoria do útero: Pavanaton!",
  intro_tijolo_1: "Olha quem chegou no chat, direto da Praça Vermelha: o Tijolo da Revolução!",
  intro_chimarrao_1: "Mate fervendo, antipetismo e zero leitura: Chimarrão da Revolução!",
  intro_chimarrao_2: "Direto da turminha do Tijolo e do F-50: Chimarrão da Revolução!",
  intro_f50_1: "Prepara o radar que ele veio voando baixo: Caça F-50!",
  intro_krupskaia_1: "A rainha da thread de cancelamento no Twitter: Krupskaia!",
  intro_krupskaia_2: "Megafone na mão e zero autocrítica: Krupskaia!",
  intro_stalin_kawaii_1: "Teclado RGB, avatar de anime e revolução no quarto: Stalin Kawaii!",
  intro_stalin_kawaii_2: "O webcomunista mais fofo do submundo do Twitter: Stalin Kawaii!",
  intro_capitao_burnout_1: "Ele tá sem bateria, mas veio contextualizar: Capitão Burnout!",
  intro_crepe_1: "O intérprete oficial do Grande Líder: Crepe!",
  intro_gaiofato_1: "O fiscal da pureza revolucionária da DCE: Pikachu do Grande Líder!",
  intro_gaiofato_2: "Chamando todo mundo de pelego ao vivo: Galhofraco!",
  intro_pescador_mmt_1: "O adulto na sala que prefere ir pescar do que votar: Pescador da MMT!",
  intro_pescador_mmt_2:
    "O autoproclamado melhor economista do YouTube, pronto pra passar pano: Pescador da MMT!",
  intro_pescador_mmt_3:
    "O melhor economista do YouTube e policial bom do Grande Líder: Pescador da MMT!",
  intro_pescador_mmt_4: "Haddad é igualzinho Tarcísio, disse o grande pescador!",
  intro_pescador_mmt_5: "O pescador da MMT voltou da pescaria e pegou um pelegão!",
  intro_grande_lider_1:
    "Atenção galera do chat, segura a cadeira que hoje o negócio vai ficar sério: nasce um novo líder!",
  intro_stalin_vargas_1: "A fusão mais maluca do oportunismo! O grande Stalin-Vargas!",
  intro_stalin_vargas_2: "A conciliação suprema! Stalin-Vargas!",
  intro_stalin_vargas_3:
    "Pra turma que segue esse megazord do inferno, Ciro que é massa! Se preparem pro Ciro 2!!!!",
};

const PEDRO_INTRO_REPLY_DELAY_TICKS = 39;

export function beginFightFromIntro(state: GameState): void {
  if (state.phase !== "intro") return;
  state.phase = "fight";
  state.introWaitingForPlayer = false;
  state.announcerText = "DEBATAM!!";
  state.announcerSubtitle = "";
  state.announcerTimer = 42;
  emitVoice(state, "lutem");
}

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
  const p1Id = mode === "arcade" ? state.playerId : state.p1FighterId;
  state.p1FighterId = p1Id;
  state.p2FighterId = opp.id;
  const p1Profile = getFighterProfile(p1Id);
  const chapter = getChapterForOpponent(opp.id);
  const prefix =
    mode === "arcade"
      ? `CAP. ${chapter.number} (${chapter.title.toUpperCase()}) • `
      : mode === "training"
        ? "SALA DE TESTES • "
        : "";
  emitChat(
    state,
    mode === "training"
      ? `🧪 ${prefix}${p1Profile.name} treinando combos contra ${opp.name}!`
      : `🔥 ${prefix}COMEÇOU: ${p1Profile.name} vs ${opp.name}!`,
    {
      name: "SISTEMA",
      color: "#facc15",
    },
  );
  startRound(state);
}

export function startRound(state: GameState): void {
  const opp = getOpponentByIndex(state.currentOppIndex);
  const p1Id = state.gameMode === "arcade" ? state.playerId : state.p1FighterId;
  state.p1 = createFighter(true, state.difficulty, null, p1Id);
  state.p2 = createFighter(false, state.difficulty, opp, opp.id);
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
  state.goldenFrog =
    state.p1.fighterId === "pedro_evil"
      ? createGoldenFrog(state.p1.x, "p1")
      : state.p2.fighterId === "pedro_evil"
        ? createGoldenFrog(state.p2.x, "p2")
        : null;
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
  state.podiumRant = null;
  state.vortex = null;
  state.shockwaves = [];
  state.tanks = [];
  state.roundTime = INITIAL_ROUND_TIME;
  state.roundTimeAcc = 0;
  state.hitstop = 0;
  state.shake = 0;
  state.superFlash = 0;
  state.cameraX = INITIAL_CAMERA_X;
  state.phase = "intro";
  state.phaseTimer = INTRO_DURATION_TICKS;
  state.roundFade = 20;
  state.tideTimer = 0;
  state.trainingIdleTicks = 0;

  if (state.gameMode === "training") {
    state.p1.meter = MAX_METER;
    if (state.goldenFrog) {
      state.goldenFrog.meter = MAX_METER;
    }
    state.phase = "fight";
    state.phaseTimer = 0;
    state.roundFade = 12;
    state.announcerText = "SALA DE TESTES";
    state.announcerSubtitle = "";
    state.announcerTimer = 48;
    state.introWaitingForPlayer = false;
    emitSfx(state, "roundStart");
    return;
  }

  state.announcerText = `ROUND ${state.roundNum}`;
  state.announcerSubtitle = "";
  state.announcerTimer = INTRO_DURATION_TICKS;
  state.introWaitingForPlayer = false;

  emitSfx(state, "roundStart");

  if (state.roundNum === 1) {
    const introVoices = INTRO_VOICES_BY_OPPONENT[opp.id];
    const introVoice = introVoices?.length
      ? (introVoices[state.tick % introVoices.length] ?? "round_um")
      : "round_um";
    state.introWaitingForPlayer = true;
    state.announcerSubtitle = INTRO_SUBTITLES[introVoice] ?? "";
    state.announcerTimer = 9999;
    emitVoice(state, introVoice);
    addSpeech(state, "p2", opp.taunts[0] ?? opp.specialName, "#fff", opp.color);
    scheduleAction(state, PEDRO_INTRO_REPLY_DELAY_TICKS, { kind: "pedro_intro_reply" }, false);
  }
}

export function resetTrainingPositions(state: GameState): void {
  if (state.gameMode !== "training") return;
  state.p1.x = PLAYER_START_X;
  state.p1.y = GROUND_Y;
  state.p1.vx = 0;
  state.p1.vy = 0;
  state.p1.facing = 1;
  state.p1.state = "idle";
  state.p1.stateTimer = 0;
  state.p1.hp = state.p1.maxHp;
  state.p1.displayHp = state.p1.maxHp;
  state.p1.meter = MAX_METER;
  state.p1.comboCount = 0;
  state.p1.comboTimer = 0;
  state.p1.juggleCount = 0;
  state.p1.invuln = 0;
  state.p1.frozenTimer = 0;
  state.p1.hookPullTargetX = null;

  state.p2.x = OPPONENT_START_X;
  state.p2.y = GROUND_Y;
  state.p2.vx = 0;
  state.p2.vy = 0;
  state.p2.facing = -1;
  state.p2.state = state.trainingDummyMode === "crouch_guard" ? "crouch" : "idle";
  state.p2.stateTimer = 0;
  state.p2.hp = state.p2.maxHp;
  state.p2.displayHp = state.p2.maxHp;
  state.p2.meter = 0;
  state.p2.comboCount = 0;
  state.p2.comboTimer = 0;
  state.p2.juggleCount = 0;
  state.p2.invuln = 0;
  state.p2.frozenTimer = 0;
  state.p2.hookPullTargetX = null;

  state.projectiles = [];
  state.telegraphs = [];
  state.scheduled = [];
  state.cameraX = INITIAL_CAMERA_X;
  state.trainingIdleTicks = 0;
  if (state.goldenFrog) {
    state.goldenFrog.x = state.p1.x - 74;
    state.goldenFrog.meter = MAX_METER;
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
  state.p1.vy = Math.max(0, state.p1.vy);
  state.p2.vy = Math.max(0, state.p2.vy);
  state.p1.state = state.p1.y < GROUND_Y ? "jump" : "idle";
  state.p2.state = "hurt";
  state.superFlash = 26;
  state.shake = 18;
  emitSfx(state, "thunder");
  emitVoice(state, "wo_sectario");

  const dropX = Math.max(
    state.cameraX + 180,
    Math.min(state.cameraX + ARENA_WIDTH - 180, (state.p1.x + state.p2.x) / 2),
  );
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
  const p1Profile = getFighterProfile(state.p1.fighterId);
  const isEvil = state.p1.fighterId === "pedro_evil";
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
          : `${p1Profile.shortName} VENCEU!`,
      speaker: p1Profile.name,
      quote: isEvil
        ? '"Tem que ter clareza!! Como isso pode ser racional, porra?! O Magnânimo Sapo Dourado não perdoa!"'
        : state.p1.fighterId === "pedro"
          ? `"${opp.pedroWinQuote}"`
          : `"${p1Profile.winQuote}"`,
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
