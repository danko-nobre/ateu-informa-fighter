import type { Difficulty } from "./types";

export const APP_VERSION = "0.46.1";

export const ARENA_WIDTH = 960;
export const STAGE_WIDTH = 1260;
export const MAX_CAMERA_X = STAGE_WIDTH - ARENA_WIDTH;
export const INITIAL_CAMERA_X = MAX_CAMERA_X / 2;
export const ARENA_HEIGHT = 540;
export const GROUND_Y = 480;
export const ARENA_MARGIN_X = 58;
export const MAX_FIGHTER_SEPARATION = ARENA_WIDTH - ARENA_MARGIN_X * 2;

export const STEP_MS = 1000 / 60;
export const MAX_STEPS_PER_FRAME = 5;
export const TICKS_PER_SECOND = 60;

export const GRAVITY = 0.84;
export const PUSH_VERTICAL_THRESHOLD = 92;

export const PLAYER_START_X = INITIAL_CAMERA_X + 250;
export const OPPONENT_START_X = INITIAL_CAMERA_X + 710;
export const PLAYER_MAX_HP = 115;
export const PLAYER_WALK_SPEED = 4.9;
export const PLAYER_JUMP_VELOCITY = -16.5;
export const AI_JUMP_VELOCITY = -15.5;

export const MAX_METER = 100;
export const ROUNDS_TO_WIN = 2;
export const INITIAL_ROUND_TIME = 99;
export const INTRO_DURATION_TICKS = 74;
export const WO_CUTSCENE_TICKS = 510;
export const WO_TRIGGER_ELAPSED_TICKS = 720;
export const WO_HP_THRESHOLD = 0.65;

export const BLOCK_KNOCKBACK_RATIO = 0.45;
export const BLOCK_STUN_TICKS = 14;
export const BLOCK_HITSTOP_TICKS = 3;
export const FURY_DAMAGE_MULTIPLIER = 1.35;

export const SUPER_INVULN_TICKS = 18;
export const SUPER_CLASH_REFUND_METER = 50;
export const SUPER_CLASH_HITSTOP_TICKS = 14;
export const SPECIAL_STARTUP_TICKS = 8;
export const SPECIAL_LIGHT_COOLDOWN_TICKS = 135;
export const SPECIAL_HEAVY_COOLDOWN_TICKS = 185;
export const MAX_ACTIVE_SPECIAL_PROJECTILES = 2;
export const PLAYER_TAUNT_COOLDOWN_TICKS = 180;
export const PASSIVE_SHIELD_COOLDOWN_TICKS = 420;
export const PASSIVE_SHIELD_METER_GAIN = 10;
export const FREEZE_DURATION_TICKS = 48;

export const QTE_TOTAL_TICKS = 300;
export const QTE_WINDOW_TICKS = 95;
export const QTE_REQUIRED_HITS = 4;
export const QTE_INVERTED_TICKS = 240;

export const DIFFICULTY_HP_MULT: Record<Difficulty, number> = {
  easy: 0.85,
  normal: 1.0,
  hard: 1.18,
};

export const DIFFICULTY_REACT_RATE: Record<Difficulty, number> = {
  easy: 0.45,
  normal: 0.78,
  hard: 1.15,
};

export const DIFFICULTY_OPTIONS: readonly { readonly value: Difficulty; readonly label: string }[] =
  [
    { value: "easy", label: "Dificuldade: Fácil" },
    { value: "normal", label: "Dificuldade: Normal" },
    { value: "hard", label: "Dificuldade: Hardcore" },
  ];
