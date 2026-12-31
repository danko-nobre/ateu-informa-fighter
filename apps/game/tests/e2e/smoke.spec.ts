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

  const vpBox = await page.locator("#modeCarouselViewport").boundingBox();
  const activeBox = await page.locator('[data-carousel-role="active"]').boundingBox();
  const prevBox = await page.locator('[data-carousel-role="prev"]').boundingBox();
  const nextBox = await page.locator('[data-carousel-role="next"]').boundingBox();
  const prevArrow = await page.locator("#carouselPrevBtn").boundingBox();
  const nextArrow = await page.locator("#carouselNextBtn").boundingBox();
  expect(vpBox && activeBox && prevBox && nextBox && prevArrow && nextArrow).not.toBeNull();
  if (vpBox && activeBox && prevBox && nextBox && prevArrow && nextArrow) {
    const vpCenter = vpBox.x + vpBox.width / 2;
    const activeCenter = activeBox.x + activeBox.width / 2;
    expect(Math.abs(activeCenter - vpCenter)).toBeLessThanOrEqual(4);
    expect(prevBox.x + prevBox.width).toBeLessThan(activeBox.x);
    expect(nextBox.x).toBeGreaterThan(activeBox.x + activeBox.width);
    expect(prevArrow.x + prevArrow.width).toBeLessThanOrEqual(vpBox.x + 2);
    expect(nextArrow.x).toBeGreaterThanOrEqual(vpBox.x + vpBox.width - 2);
  }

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

  test("fills viewport edge-to-edge and keeps touch controls visible even in fullscreen", async ({
    page,
  }) => {
    await page.goto("/");
    await page.tap("#menuPlayBtn");
    await page.tap("#carouselDot_1");
    await page.tap("#startQuickModeBtn");
    await page.tap("#fighterSelectAdvanceBtn");
    await page.tap("#startQuickBtn");
    await expect(page.locator("#touchControls")).toBeVisible();
    await expect(page.locator("#stickBase")).toBeVisible();
    await expect(page.locator('[data-maction="punch"]')).toBeVisible();
    await expect(page.locator("#landscapeMenuBtn")).toBeVisible();

    const canvasBox = await page.locator("#gameCanvas").boundingBox();
    expect(canvasBox?.width ?? 0).toBeGreaterThanOrEqual(840);
    expect(canvasBox?.height ?? 0).toBeGreaterThanOrEqual(385);

    await page.tap("#mobileFullscreenBtn");
    await expect(page.locator("#touchControls")).toBeVisible();
    await expect(page.locator("#stickBase")).toBeVisible();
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

  test("keeps Briga de Rua map buttons and Arcade map dossier usable in short landscape", async ({
    page,
  }) => {
    await page.goto("/");
    await page.tap("#menuPlayBtn");
    await page.tap("#carouselDot_2");
    await page.tap("#startBrawlerBtn");
    await expect(page.locator("#brawlerMapOverlay")).toBeVisible();

    const startBtn = page.locator("#brawlerStartBtn_mobile");
    await expect(startBtn).toBeVisible();
    const startBox = await startBtn.boundingBox();
    expect(startBox).not.toBeNull();
    if (startBox) {
      expect(startBox.x + startBox.width).toBeLessThanOrEqual(844);
      expect(startBox.y + startBox.height).toBeLessThanOrEqual(390);
    }
  });
});

test.describe("on a phone in portrait", () => {
  test.use({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });

  test("expands menus vertically, keeps chat compact and avoids Pause/Special overlap in fight", async ({
    page,
  }) => {
    await page.goto("/");
    const menuBox = await page.locator("#menuOverlay").boundingBox();
    expect(menuBox?.height ?? 0).toBeGreaterThan(450);

    await page.tap("#menuPlayBtn");
    await page.tap("#carouselDot_2");
    await page.tap("#startBrawlerBtn");
    await expect(page.locator("#brawlerMapOverlay")).toBeVisible();
    const brawlerMapBox = await page.locator("#brawlerMapOverlay").boundingBox();
    expect(brawlerMapBox?.height ?? 0).toBeGreaterThan(450);
    await page.locator("#brawlerMapOverlay button:has-text('MENU') >> visible=true").tap();

    await page.tap("#menuPlayBtn");
    await page.tap("#carouselDot_1");
    await page.tap("#startQuickModeBtn");
    await page.tap("#fighterSelectAdvanceBtn");
    await page.tap("#startQuickBtn");
    await expect(page.locator("#touchControls")).toBeVisible();

    const canvasBox = await page.locator("#gameCanvas").boundingBox();
    const chatBox = await page.locator("#chatSidebar").boundingBox();
    const touchBox = await page.locator("#touchControls").boundingBox();
    const pauseBox = await page.locator("#landscapeMenuBtn").boundingBox();
    const fullscreenBox = await page.locator("#mobileFullscreenBtn").boundingBox();
    const specialBox = await page.locator('[data-maction="special"]').boundingBox();
    const tauntBox = await page.locator('[data-maction="taunt"]').boundingBox();

    expect(canvasBox).not.toBeNull();
    expect(chatBox).not.toBeNull();
    expect(touchBox).not.toBeNull();
    expect(pauseBox).not.toBeNull();
    expect(fullscreenBox).not.toBeNull();
    expect(specialBox).not.toBeNull();
    expect(tauntBox).not.toBeNull();
    if (canvasBox && chatBox && touchBox && pauseBox && fullscreenBox && specialBox && tauntBox) {
      expect(touchBox.y).toBeGreaterThanOrEqual(canvasBox.y + canvasBox.height - 2);
      expect(chatBox.height).toBeLessThanOrEqual(170);
      expect(fullscreenBox.x).toBeGreaterThanOrEqual(40);
      expect(specialBox.y).toBeGreaterThanOrEqual(pauseBox.y + pauseBox.height + 4);
      expect(tauntBox.y).toBeGreaterThanOrEqual(pauseBox.y + pauseBox.height + 2);
    }
  });
});
