import { describe, expect, it } from "vitest";
import { createKeycastLog, formatKeyLabel } from "./keycast";

describe("keycast log", () => {
  it("tracks held keys, combos repeated presses and fades out after release", () => {
    const log = createKeycastLog();
    log.press("key", "j", "J", 1.0);
    expect(log.snapshot(1.1)).toEqual([
      { device: "key", id: "j", label: "J", serial: 1, count: 1, held: true, fade: 1 },
    ]);

    log.release("key", "j", 1.2);
    log.press("key", "j", "J", 1.4);
    expect(log.snapshot(1.4)[0]?.count).toBe(2);

    log.release("key", "j", 1.5);
    expect(log.snapshot(2.8)[0]?.fade).toBeLessThan(1);
    expect(log.snapshot(3.5)).toEqual([]);
  });

  it("formats special keys cleanly", () => {
    expect(formatKeyLabel(" ")).toBe("Espaço");
    expect(formatKeyLabel("ArrowLeft")).toBe("←");
    expect(formatKeyLabel("j")).toBe("J");
  });
});
