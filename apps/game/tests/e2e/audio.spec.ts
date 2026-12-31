import type { Page } from "@playwright/test";
import type { VoiceId } from "../../src/game/types";
import { expect, test } from "./fixtures";

async function waitForVoices(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const g = window.__game;
          if (!g) return false;
          const keys = Object.keys(g.voiceSources) as VoiceId[];
          let fromBuffer = 0;
          const start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function (...args) {
            if (this.buffer && this.buffer.duration > 0.2) fromBuffer++;
            return start.apply(this, args);
          };
          try {
            for (const key of keys) g.playVoice(key);
          } finally {
            g.stopVoice();
            AudioBufferSourceNode.prototype.start = start;
          }
          return fromBuffer === keys.length;
        }),
      { timeout: 15000 },
    )
    .toBe(true);
}

test("every voice clip decodes and plays from an AudioBuffer", async ({ page }) => {
  await page.goto("/");
  const total = await page.evaluate(() => Object.keys(window.__game?.voiceSources ?? {}).length);
  expect(total).toBeGreaterThan(0);
  await waitForVoices(page);
});

test.describe("background music", () => {
  test("starts on the first interaction and loops", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(() => window.__game?.musicPlaying)).toBe(false);
    await page.mouse.click(5, 5);
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(true);
    expect(await page.evaluate(() => window.__game?.musicLooping)).toBe(true);
  });

  test("muting master volume stops music and turning it back on resumes it", async ({ page }) => {
    await page.goto("/");
    await page.click("#menuSettingsBtn");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(true);

    await page.locator("#settingsMasterVolume").fill("0");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(false);

    await page.locator("#settingsMasterVolume").fill("100");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(true);
  });

  test("music volume turns only the music off, and it stays off after reloading", async ({
    page,
  }) => {
    await page.goto("/");
    await page.click("#menuSettingsBtn");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(true);

    await page.click("#settingsTab_music");
    await page.locator("#settingsMusicVolume").fill("0");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(false);
    expect(await page.evaluate(() => window.__game?.sfxMuted)).toBe(false);

    await page.reload();
    await page.click("#menuSettingsBtn");
    await page.click("#settingsTab_music");
    await expect(page.locator("#settingsMusicVolume")).toHaveValue("0");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__game?.musicPlaying)).toBe(false);

    await page.locator("#settingsMusicVolume").fill("65");
    await expect.poll(() => page.evaluate(() => window.__game?.musicPlaying)).toBe(true);
  });
});

test("only the announcer has echo", async ({ page }) => {
  await page.goto("/");
  await waitForVoices(page);
  const echoed = await page.evaluate(() => {
    const g = window.__game;
    if (!g) return [];
    const keys = Object.keys(g.voiceSources) as VoiceId[];
    const connect = AudioNode.prototype.connect;
    const result: Record<string, boolean> = {};
    for (const key of keys) {
      let toEcho = false;
      AudioNode.prototype.connect = function (
        this: AudioNode,
        dest: AudioNode,
        ...rest: number[]
      ): AudioNode {
        if (dest instanceof DelayNode) toEcho = true;
        return (connect as (...args: unknown[]) => AudioNode).apply(this, [dest, ...rest]);
      } as typeof AudioNode.prototype.connect;
      g.playVoice(key);
      result[key] = toEcho;
    }
    AudioNode.prototype.connect = connect;
    g.stopVoice();
    return Object.keys(result)
      .filter((k) => result[k])
      .sort();
  });
  expect(echoed).toEqual([
    "intro_capitao_burnout_1",
    "intro_chimarrao_1",
    "intro_chimarrao_2",
    "intro_crepe_1",
    "intro_f50_1",
    "intro_gaiofato_1",
    "intro_gaiofato_2",
    "intro_grande_lider_1",
    "intro_krupskaia_1",
    "intro_krupskaia_2",
    "intro_nando_duo_1",
    "intro_nando_duo_2",
    "intro_pavanaton_1",
    "intro_pescador_mmt_1",
    "intro_pescador_mmt_2",
    "intro_pescador_mmt_3",
    "intro_pescador_mmt_4",
    "intro_pescador_mmt_5",
    "intro_stalin_kawaii_1",
    "intro_stalin_kawaii_2",
    "intro_stalin_vargas_1",
    "intro_stalin_vargas_2",
    "intro_stalin_vargas_3",
    "intro_tijolo_1",
    "intro_velho_fascista_1",
    "intro_velho_fascista_2",
    "ko_derrota",
    "ko_pedro",
    "lutem",
    "round_um",
    "select_brasao",
    "select_cap_burnout",
    "select_chimarrao",
    "select_crepe",
    "select_dep_reels",
    "select_f50",
    "select_grande_lider",
    "select_grande_lider_2",
    "select_grande_lider_3",
    "select_grande_lider_4",
    "select_grande_lider_5",
    "select_grande_lider_6",
    "select_krupskaia",
    "select_nando",
    "select_pavanaton",
    "select_pescador_mmt",
    "select_pikachu",
    "select_stalin_kawaii",
    "select_stalin_vargas",
    "select_stalin_vargas_2",
    "select_tijolo",
    "select_velho_fascista",
    "taunt_camisa",
    "wo_sectario",
  ]);
});

test("Pedro's rant plays to the end during a fight", async ({ page }) => {
  await page.goto("/");
  await waitForVoices(page);
  await page.evaluate(() => {
    const win = window as unknown as {
      __voiceLog: { duration: number; startedAt: number; playedFor?: number }[];
    };
    win.__voiceLog = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 1) {
        const entry: { duration: number; startedAt: number; playedFor?: number } = {
          duration: this.buffer.duration,
          startedAt: performance.now(),
        };
        this.addEventListener("ended", () => {
          entry.playedFor = (performance.now() - entry.startedAt) / 1000;
        });
        win.__voiceLog.push(entry);
      }
      return start.apply(this, args);
    };
  });
  await page.click("#menuPlayBtn");
  await page.click("#carouselDot_1");
  await page.click("#startQuickModeBtn");
  await page.click("#fighterSelectAdvanceBtn");
  await page.click("#startQuickBtn");
  await expect
    .poll(() => page.evaluate(() => (window.__game?.state.roundFade ?? 99) <= 8), { timeout: 5000 })
    .toBe(true);
  await page.keyboard.press("KeyD", { delay: 60 });
  await expect
    .poll(() => page.evaluate(() => window.__game?.state.phase), { timeout: 10000 })
    .toBe("fight");
  await page.evaluate(() => {
    const win = window as unknown as {
      __voiceLog: { duration: number; startedAt: number; playedFor?: number }[];
    };
    window.__game?.stopVoice();
    win.__voiceLog = [];
    if (window.__game) {
      window.__game.state.p1.state = "idle";
      window.__game.state.p1.specialCooldown = 0;
    }
  });
  await page.keyboard.press("KeyL");

  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __voiceLog: unknown[] }).__voiceLog.length),
    )
    .toBe(1);
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as unknown as { __voiceLog: { playedFor?: number }[] }).__voiceLog[0]
              ?.playedFor,
        ),
      { timeout: 5000 },
    )
    .toBeDefined();
  const entry = await page.evaluate(
    () =>
      (window as unknown as { __voiceLog: { duration: number; playedFor: number }[] })
        .__voiceLog[0],
  );
  expect(entry).toBeDefined();
  expect(entry?.playedFor).toBeGreaterThan((entry?.duration ?? 0) - 0.15);
});
