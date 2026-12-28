import { expect, test } from "./fixtures";

test("loads with every asset and no errors", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("#gameCanvas")).toBeVisible();
  await expect(page.locator("#menuOverlay")).toBeVisible();
  await page.evaluate(() => window.__game?.loadAllSprites());
  const broken = await page.evaluate(() => {
    const sprites = window.__game?.sprites ?? {};
    return Object.entries(sprites)
      .filter(([, img]) => !img.complete || !img.naturalWidth)
      .map(([k]) => k);
  });
  expect(broken).toEqual([]);
});

test("menu, tower and result overlays have a dark background", async ({ page }) => {
  await page.goto("/");
  for (const id of ["menuOverlay", "towerOverlay", "resultOverlay"]) {
    const bg = await page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg, id).not.toBe("rgba(0, 0, 0, 0)");
  }
});

test("arcade mode: menu -> play -> tower -> fight -> ESC pauses and resumes -> menu", async ({
  page,
}) => {
  await page.goto("/");
  await page.click("#menuPlayBtn");
  await page.click("#startArcadeBtn");
  await page.click("#confirmStartArcadeBtn");
  await expect(page.locator("#towerOverlay")).toBeVisible();
  await page.click("#towerFightBtn");
  await expect
    .poll(() => page.evaluate(() => (window.__game?.state.roundFade ?? 99) <= 8), { timeout: 5000 })
    .toBe(true);
  await page.keyboard.press("KeyD", { delay: 60 });
  await expect
    .poll(() => page.evaluate(() => window.__game?.state.phase), { timeout: 10000 })
    .toBe("fight");

  const x0 = await page.evaluate(() => window.__game?.state.p1.x ?? 0);
  await page.keyboard.down("KeyD");
  try {
    await expect
      .poll(() => page.evaluate(() => window.__game?.state.p1.x ?? 0), { timeout: 3000 })
      .toBeGreaterThan(x0);
  } finally {
    await page.keyboard.up("KeyD");
  }

  await page.keyboard.press("Escape");
  await expect(page.locator("#pauseOverlay")).toBeVisible();
  expect(await page.evaluate(() => window.__game?.state.phase)).toBe("fight");

  await page.keyboard.press("Escape");
  await expect(page.locator("#pauseOverlay")).toBeHidden();
  expect(await page.evaluate(() => window.__game?.state.phase)).toBe("fight");

  await page.keyboard.press("Escape");
  await expect(page.locator("#pauseOverlay")).toBeVisible();
  await page.click("#pauseMenuBtn");
  await expect(page.locator("#menuOverlay")).toBeVisible();
  expect(await page.evaluate(() => window.__game?.state.phase)).toBe("menu");
});

test.describe("on a phone in landscape", () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test("shows the touch controls during a fight", async ({ page }) => {
    await page.goto("/");
    await page.tap("#menuPlayBtn");
    await page.tap("#startQuickModeBtn");
    await page.tap("#startQuickBtn");
    await expect(page.locator("#touchControls")).toBeVisible();
    await expect(page.locator('[data-maction="punch"]')).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window.__game?.state.roundFade ?? 99) <= 8), {
        timeout: 5000,
      })
      .toBe(true);
    await page.tap('[data-maction="punch"]');
    await expect
      .poll(() => page.evaluate(() => window.__game?.state.phase), { timeout: 10000 })
      .toBe("fight");
  });
});

test.describe("on a phone in portrait", () => {
  test.use({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });

  test("expands menus vertically and places touch controls below the canvas during a fight", async ({
    page,
  }) => {
    await page.goto("/");
    const menuBox = await page.locator("#menuOverlay").boundingBox();
    expect(menuBox?.height ?? 0).toBeGreaterThan(450);

    await page.tap("#menuPlayBtn");
    await page.tap("#startQuickModeBtn");
    await page.tap("#startQuickBtn");
    await expect(page.locator("#touchControls")).toBeVisible();

    const canvasBox = await page.locator("#gameCanvas").boundingBox();
    const touchBox = await page.locator("#touchControls").boundingBox();
    expect(canvasBox).not.toBeNull();
    expect(touchBox).not.toBeNull();
    if (canvasBox && touchBox) {
      expect(touchBox.y).toBeGreaterThanOrEqual(canvasBox.y + canvasBox.height - 2);
    }
  });
});
