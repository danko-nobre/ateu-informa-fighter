// Shared setup for the browser tests.
//
// Every test fails if the page throws, logs an error, or a request fails,
// unless the test lists that URL in `allowedFailures`.
const base = require('@playwright/test');

const test = base.test.extend({
  allowedFailures: [[], { option: true }],

  page: async ({ page, allowedFailures }, use) => {
    const problems = [];
    const allowed = url => allowedFailures.some(re => re.test(url));
    page.on('pageerror', e => problems.push(`page error: ${e.message}`));
    page.on('console', m => {
      // A failed request also logs a console error; those are checked below.
      if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) {
        problems.push(`console error: ${m.text()}`);
      }
    });
    page.on('response', r => { if (r.status() >= 400 && !allowed(r.url())) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
    page.on('requestfailed', r => {
      // The browser cancels streaming audio when a test reloads or closes the
      // page; that is not an error. A file the server can't serve still fails
      // through its 4xx/5xx status above.
      if (r.failure()?.errorText === 'net::ERR_ABORTED') return;
      if (!allowed(r.url())) problems.push(`request failed: ${r.url()}`);
    });
    await use(page);
    base.expect(problems, 'page errors or failed requests').toEqual([]);
  }
});

// Replaces requestAnimationFrame with a queue the test drains by hand, so it
// can simulate any display refresh rate without waiting in real time.
// Call before page.goto().
async function useManualFrames(page) {
  await page.addInitScript(() => {
    let queue = [], now = 1000;
    window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
    // Moves the fake clock forward by `ms` and runs one display frame.
    window.__advanceFrame = ms => { now += ms; const q = queue; queue = []; q.forEach(cb => cb(now)); };
  });
}

// Shows `seconds` worth of frames at `hz` and returns how many game updates ran.
async function simulateDisplay(page, hz, seconds) {
  return page.evaluate(([hz, seconds]) => {
    window.__advanceFrame(0); // the game loop's first frame only records the time
    const start = tick;
    for (let i = 0; i < Math.round(hz * seconds); i++) window.__advanceFrame(1000 / hz);
    return tick - start;
  }, [hz, seconds]);
}

// Starts a quick match against the first opponent (Tijolo) and skips the intro.
async function startFight(page) {
  await page.evaluate(() => {
    startMatch('quick', 0);
    phase = 'fight';
    p1.state = 'idle'; p2.state = 'idle';
  });
}

module.exports = { test, expect: base.expect, useManualFrames, simulateDisplay, startFight };
