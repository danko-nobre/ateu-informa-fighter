import { describe, expect, it } from "vitest";
import {
  chooseBrawlerPerk,
  createBrawlerState,
  startBrawlerCampaign,
  stepBrawler,
  triggerBrawlerAction,
  triggerBrawlerJump,
} from "./step";

const FIXED_RNG = () => 0.42;
const NO_INPUT = { left: false, right: false, up: false, down: false };

describe("brawler 60 Hz simulation", () => {
  it("starts wave 1 in Margens do Nilo with 3 foes and allows melee damage", () => {
    const state = createBrawlerState();
    startBrawlerCampaign(state, FIXED_RNG);

    expect(state.phase).toBe("fight");
    expect(state.stageIndex).toBe(0);
    expect(state.enemies.length).toBe(3);

    const foe = state.enemies[0];
    expect(foe).toBeDefined();
    if (!foe) return;
    const initialHp = foe.hp;
    state.player.x = foe.x - 50;
    state.player.y = foe.y;
    state.player.facing = 1;

    expect(triggerBrawlerAction(state, "punch", FIXED_RNG)).toBe(true);
    for (let i = 0; i < 10; i++) {
      stepBrawler(state, NO_INPUT, FIXED_RNG);
    }

    expect(foe.hp).toBeLessThan(initialHp);
  });

  it("advances to perk selection when all enemies in a zone are defeated and unlocks travel", () => {
    const state = createBrawlerState();
    startBrawlerCampaign(state, FIXED_RNG);

    for (const enemy of state.enemies) {
      enemy.hp = 0;
      enemy.mode = "dead";
    }

    for (let i = 0; i < 60; i++) {
      stepBrawler(state, NO_INPUT, FIXED_RNG);
    }

    expect(state.phase).toBe("perk");
    expect(state.unlocks).toBe(1);

    chooseBrawlerPerk(state, "forca");
    expect(state.phase).toBe("travel");
    expect(state.perks).toContain("forca");
  });

  it("supports 2.5D jump and airborne jump kick", () => {
    const state = createBrawlerState();
    startBrawlerCampaign(state, FIXED_RNG);

    expect(triggerBrawlerJump(state)).toBe(true);
    stepBrawler(state, NO_INPUT, FIXED_RNG);
    expect(state.player.z).toBeGreaterThan(0);
    expect(state.player.anim).toBe("jump");

    expect(triggerBrawlerAction(state, "punch", FIXED_RNG)).toBe(true);
    expect(state.player.anim).toBe("jump_kick");
  });
});
