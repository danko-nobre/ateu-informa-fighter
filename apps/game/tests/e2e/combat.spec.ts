import type { Page } from "@playwright/test";
import { expect, startFight, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await startFight(page);
});

const hold = (page: Page, held: ("left" | "right" | "up" | "down")[]) =>
  page.evaluate((active) => {
    const keys = window.__game?.keys;
    if (!keys) return;
    keys.left = active.includes("left");
    keys.right = active.includes("right");
    keys.up = active.includes("up");
    keys.down = active.includes("down");
  }, held);

test("an unblocked hit takes full damage and stuns", async ({ page }) => {
  const r = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    const before = g.state.p2.hp;
    g.applyDamage("p1", "p2", 10, 4, 0, false);
    return { lost: before - g.state.p2.hp, state: g.state.p2.state };
  });
  expect(r).toEqual({ lost: 10, state: "hurt" });
});

test("holding back blocks a mid attack and takes 18% chip damage", async ({ page }) => {
  await hold(page, ["left"]);
  const r = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    const before = g.state.p1.hp;
    g.applyDamage("p2", "p1", 20, 4, 0, false);
    return { lost: before - g.state.p1.hp, state: g.state.p1.state };
  });
  expect(r).toEqual({ lost: 4, state: "block" });
});

test("a low attack hits through a standing block", async ({ page }) => {
  await hold(page, ["left"]);
  const lost = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    const before = g.state.p1.hp;
    g.applyDamage("p2", "p1", 20, 4, 0, false, true);
    return before - g.state.p1.hp;
  });
  expect(lost).toBe(20);
});

test("down + back blocks a low attack", async ({ page }) => {
  await hold(page, ["left", "down"]);
  const r = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    const before = g.state.p1.hp;
    g.applyDamage("p2", "p1", 20, 4, 0, false, true);
    return { lost: before - g.state.p1.hp, state: g.state.p1.state };
  });
  expect(r).toEqual({ lost: 4, state: "crouch_block" });
});

test("chip damage never knocks out", async ({ page }) => {
  await hold(page, ["left"]);
  const hp = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    g.state.p1.hp = 2;
    g.applyDamage("p2", "p1", 50, 4, 0, true);
    return g.state.p1.hp;
  });
  expect(hp).toBe(1);
});

test("an invulnerable fighter takes no damage", async ({ page }) => {
  const lost = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    g.state.p2.invuln = 10;
    const before = g.state.p2.hp;
    g.applyDamage("p1", "p2", 30, 4, 0, true);
    return before - g.state.p2.hp;
  });
  expect(lost).toBe(0);
});

test("a hit that empties the health bar is a K.O. and wins the round", async ({ page }) => {
  const r = await page.evaluate(() => {
    const g = window.__game;
    if (!g) throw new Error("missing bridge");
    const wins = g.state.p1Wins;
    g.state.p2.hp = 5;
    g.applyDamage("p1", "p2", 10, 4, 0, true);
    return {
      hp: g.state.p2.hp,
      state: g.state.p2.state,
      phase: g.state.phase,
      winsGained: g.state.p1Wins - wins,
      announcer: g.state.announcerText,
    };
  });
  expect(r).toEqual({
    hp: 0,
    state: "ko",
    phase: "round_end",
    winsGained: 1,
    announcer: "K.O.!!",
  });
});
