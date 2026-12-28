import { expect, simulateDisplay, startFight, test, useManualFrames } from "./fixtures";

test.describe("fixed 60 Hz game loop", () => {
  test.beforeEach(async ({ page }) => {
    await useManualFrames(page);
    await page.goto("/");
  });

  for (const hz of [30, 60, 75, 120, 144, 240]) {
    test(`runs 60 updates per second on a ${hz} Hz display`, async ({ page }) => {
      const updates = await simulateDisplay(page, hz, 2);
      expect(updates).toBeGreaterThanOrEqual(119);
      expect(updates).toBeLessThanOrEqual(121);
    });
  }

  test("does not fast-forward after a long pause", async ({ page }) => {
    const updates = await page.evaluate(() => {
      const win = window as unknown as {
        __advanceFrame: (ms: number) => void;
        __game: { state: { tick: number } };
      };
      win.__advanceFrame(0);
      const start = win.__game.state.tick;
      win.__advanceFrame(5000);
      return win.__game.state.tick - start;
    });
    expect(updates).toBe(5);
  });
});

test.describe("missing sprite", () => {
  test.use({ allowedFailures: [/\/sprites\/fighters\/tijolo\.(png|webp)/] });

  test("does not stop the game loop", async ({ page }) => {
    await page.route(/\/sprites\/fighters\/tijolo\.(png|webp)/, (route) =>
      route.fulfill({ status: 404, body: "" }),
    );
    await page.goto("/");
    await startFight(page);
    await page.evaluate(() => window.__game?.spawnAfterimage("p2"));
    const before = await page.evaluate(() => window.__game?.state.tick ?? 0);
    await expect
      .poll(() => page.evaluate(() => window.__game?.state.tick ?? 0))
      .toBeGreaterThan(before + 30);
  });
});
