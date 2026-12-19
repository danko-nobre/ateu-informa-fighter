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
});

// Waits until every voice clip has been decoded (they load in the background)
async function waitForVoices(page) {
  await expect.poll(() => page.evaluate(() => {
    let fromBuffer = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 0.2) fromBuffer++;
      return start.apply(this, args);
    };
    try { for (const key of Object.keys(VOICE_SRCS)) VOICE.play(key); }
    finally { VOICE.stop(); AudioBufferSourceNode.prototype.start = start; }
    return fromBuffer === Object.keys(VOICE_SRCS).length;
  }), { timeout: 15000 }).toBe(true);
}

test('only the announcer has echo', async ({ page }) => {
  await page.goto('/');
  await waitForVoices(page);
  const echoed = await page.evaluate(() => {
    const connect = AudioNode.prototype.connect;
    const result = {};
    for (const key of Object.keys(VOICE_SRCS)) {
      let toEcho = false;
      AudioNode.prototype.connect = function (dest, ...rest) {
        if (dest instanceof DelayNode) toEcho = true; // the echo bus already exists, so only the clip connects here
        return connect.call(this, dest, ...rest);
      };
      VOICE.play(key);
      result[key] = toEcho;
    }
    AudioNode.prototype.connect = connect;
    VOICE.stop();
    return Object.keys(result).filter(k => result[k]).sort();
  });
  expect(echoed).toEqual([
    'intro_capitao_burnout', 'intro_f50', 'intro_grande_lider', 'intro_tijolo',
    'ko_derrota', 'ko_pedro', 'round_um'
  ]);
});

test("Pedro's rant plays to the end during a fight", async ({ page }) => {
  await page.goto('/');
  await waitForVoices(page);
  await page.evaluate(() => {
    window.__voiceLog = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 1) {
        const entry = { duration: this.buffer.duration, startedAt: performance.now() };
        this.addEventListener('ended', () => { entry.playedFor = (performance.now() - entry.startedAt) / 1000; });
        window.__voiceLog.push(entry);
      }
      return start.apply(this, args);
    };
  });
  await page.click('#startQuickBtn');
  await expect.poll(() => page.evaluate(() => phase), { timeout: 10000 }).toBe('fight');
  // Let the intro line finish so only the rant is playing
  await page.evaluate(() => VOICE.stop());
  await page.evaluate(() => { window.__voiceLog = []; p1.state = 'idle'; p1.specialCooldown = 0; });
  await page.keyboard.press('KeyL');

  await expect.poll(() => page.evaluate(() => window.__voiceLog.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__voiceLog[0].playedFor), { timeout: 5000 }).toBeDefined();
  const { duration, playedFor } = await page.evaluate(() => window.__voiceLog[0]);
  expect(playedFor).toBeGreaterThan(duration - 0.15);
});
