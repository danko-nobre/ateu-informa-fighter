import { expect, test as base, type Page } from "@playwright/test";

interface TestFixtures {
  allowedFailures: RegExp[];
}

export const test = base.extend<TestFixtures>({
  allowedFailures: [[], { option: true }],

  page: async ({ page, allowedFailures }, use) => {
    const problems: string[] = [];
    const allowed = (url: string) => allowedFailures.some((re) => re.test(url));

    page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) {
        problems.push(`console error: ${m.text()}`);
      }
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && !allowed(r.url())) {
        problems.push(`HTTP ${r.status()}: ${r.url()}`);
      }
    });
    page.on("requestfailed", (r) => {
      if (r.failure()?.errorText === "net::ERR_ABORTED") return;
      if (!allowed(r.url())) problems.push(`request failed: ${r.url()}`);
    });

    await use(page);
    expect(problems, "page errors or failed requests").toEqual([]);
  },
});

export { expect };

export async function useManualFrames(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let queue: FrameRequestCallback[] = [];
    let now = 1000;
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      queue.push(cb);
      return queue.length;
    };
    (window as unknown as { __advanceFrame: (ms: number) => void }).__advanceFrame = (
      ms: number,
    ) => {
      now += ms;
      const q = queue;
      queue = [];
      q.forEach((cb) => cb(now));
    };
  });
}

export async function simulateDisplay(page: Page, hz: number, seconds: number): Promise<number> {
  return page.evaluate(
    ([rate, secs]) => {
      const win = window as unknown as {
        __advanceFrame: (ms: number) => void;
        __game: { state: { tick: number } };
      };
      win.__advanceFrame(0);
      const start = win.__game.state.tick;
      for (let i = 0; i < Math.round(rate * secs); i++) {
        win.__advanceFrame(1000 / rate);
      }
      return win.__game.state.tick - start;
    },
    [hz, seconds] as const,
  );
}

export async function startFight(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__game?.startFight(0);
  });
}
