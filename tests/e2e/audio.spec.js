// Voice clips are decoded up front and played from Web Audio buffers.
const { test, expect } = require('./fixtures');

test('every voice clip decodes and plays from an AudioBuffer', async ({ page }) => {
  await page.goto('/');
  const total = await page.evaluate(() => Object.keys(VOICE_SRCS).length);
  expect(total).toBeGreaterThan(0);

  // Decoding is asynchronous, so retry until every clip plays from a buffer
  await expect.poll(() => page.evaluate(() => {
    let fromBuffer = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 0.2) fromBuffer++; // longer than any synthesized SFX
      return start.apply(this, args);
    };
    try {
      for (const key of Object.keys(VOICE_SRCS)) VOICE.play(key);
    } finally {
      VOICE.stop();
      AudioBufferSourceNode.prototype.start = start;
    }
    return fromBuffer;
  }), { timeout: 15000 }).toBe(total);
});

test.describe('background music', () => {
  test('starts on the first interaction and loops', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => MUSIC.playing)).toBe(false);
    await page.mouse.click(5, 5);
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(true);
    expect(await page.evaluate(() => MUSIC.looping)).toBe(true);
  });

  test('the mute button stops it and turning sound back on resumes it', async ({ page }) => {
    await page.goto('/');
    await page.click('#menuMuteBtn'); // first click also unlocks audio, then mutes
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(false);
    await page.click('#menuMuteBtn');
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(true);
  });

  test('the music button turns only the music off, and it stays off after reloading', async ({ page }) => {
    await page.goto('/');
    await page.mouse.click(5, 5);
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(true);

    await page.click('#menuMusicBtn');
    await expect(page.locator('#menuMusicBtn')).toHaveText('Música: OFF');
    await expect(page.locator('#barMusicBtn')).toHaveText('Sem música');
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(false);
    expect(await page.evaluate(() => SFX.muted)).toBe(false); // effects and voices stay on

    await page.reload();
    await page.mouse.click(5, 5);
    await expect(page.locator('#menuMusicBtn')).toHaveText('Música: OFF');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => MUSIC.playing)).toBe(false);

    await page.click('#barMusicBtn');
    await expect(page.locator('#barMusicBtn')).toHaveText('Música');
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(true);
  });

  test('gets quieter while a voice line plays', async ({ page }) => {
    await page.goto('/');
    await page.mouse.click(5, 5);
    await expect.poll(() => page.evaluate(() => MUSIC.playing)).toBe(true);
    expect(await page.evaluate(() => { VOICE.play('round_um'); return MUSIC.ducked; })).toBe(true);
    expect(await page.evaluate(() => { VOICE.stop(); return MUSIC.ducked; })).toBe(false);
    // and back to normal by itself when the line ends
    await page.evaluate(() => VOICE.play('pedro_calma'));
    await expect.poll(() => page.evaluate(() => MUSIC.ducked), { timeout: 10000 }).toBe(false);
  });
});
