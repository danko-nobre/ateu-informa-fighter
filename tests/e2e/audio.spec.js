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
