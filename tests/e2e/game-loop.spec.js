// The game logic must run at 60 updates per second whatever the display's
// refresh rate, and must survive a sprite that fails to load.
const { test, expect, useManualFrames, simulateDisplay, startFight } = require('./fixtures');

test.describe('fixed 60 Hz game loop', () => {
  test.beforeEach(async ({ page }) => {
    await useManualFrames(page);
    await page.goto('/');
  });

  for (const hz of [30, 60, 75, 120, 144, 240]) {
    test(`runs 60 updates per second on a ${hz} Hz display`, async ({ page }) => {
      const updates = await simulateDisplay(page, hz, 2);
      // ±1 for floating-point rounding at the edges of the 2 seconds
      expect(updates).toBeGreaterThanOrEqual(119);
      expect(updates).toBeLessThanOrEqual(121);
    });
  }

  test('does not fast-forward after a long pause', async ({ page }) => {
    // e.g. the tab was in the background for 5 seconds
    const updates = await page.evaluate(() => {
      window.__advanceFrame(0);
      const start = tick;
      window.__advanceFrame(5000);
      return tick - start;
    });
    expect(updates).toBe(5);
  });
});

test.describe('missing sprite', () => {
  test.use({ allowedFailures: [/\/sprites\/fighters\/tijolo\.png/] });

  test('does not stop the game loop', async ({ page }) => {
    await page.route('**/sprites/fighters/tijolo.png*', route => route.fulfill({ status: 404, body: '' }));
    await page.goto('/');
    await startFight(page);
    // Afterimages draw the opponent's sprite sheet, which failed to load
    await page.evaluate(() => spawnAfterimage(p2));
    const before = await page.evaluate(() => tick);
    await expect.poll(() => page.evaluate(() => tick)).toBeGreaterThan(before + 30);
  });
});
