import { afterEach, describe, expect, it, vi } from "vitest";
import { createGamepadReader } from "./gamepad";

function mockPad(opts: {
  index: number;
  mapping?: GamepadMappingType;
  pressed?: number[];
  axes?: number[];
}): Gamepad {
  const pressedSet = new Set(opts.pressed ?? []);
  const buttons: GamepadButton[] = Array.from({ length: 16 }, (_, idx) => ({
    pressed: pressedSet.has(idx),
    touched: pressedSet.has(idx),
    value: pressedSet.has(idx) ? 1 : 0,
  }));
  return {
    axes: opts.axes ?? [0, 0, 0, 0],
    buttons,
    connected: true,
    id: `Mock Pad ${opts.index}`,
    index: opts.index,
    mapping: opts.mapping ?? "standard",
    timestamp: Date.now(),
    vibrationActuator: null as unknown as GamepadHapticActuator,
  };
}

function setNavigatorPads(pads: (Gamepad | null)[]): void {
  vi.stubGlobal("navigator", {
    getGamepads: () => pads,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("gamepad reader", () => {
  it("picks the active real gamepad even when an idle virtual pad occupies index 0", () => {
    const reader = createGamepadReader();
    const idleVirtual = mockPad({ index: 0, mapping: "", pressed: [] });
    const activeStandard = mockPad({ index: 1, mapping: "standard", pressed: [0] });
    setNavigatorPads([idleVirtual, activeStandard]);

    const res = reader.poll(true);
    expect(res.connected).toBe(true);
    expect(res.confirmPressed).toBe(true);
  });

  it("fires menu navigation immediately on quick consecutive D-Pad taps", () => {
    const reader = createGamepadReader();

    setNavigatorPads([mockPad({ index: 0, pressed: [13] })]);
    expect(reader.poll(true).navY).toBe(1);

    setNavigatorPads([mockPad({ index: 0, pressed: [] })]);
    expect(reader.poll(true).navY).toBe(0);

    setNavigatorPads([mockPad({ index: 0, pressed: [13] })]);
    expect(reader.poll(true).navY).toBe(1);
  });

  it("emits confirm, cancel and shoulder tab switches only on fresh press", () => {
    const reader = createGamepadReader();

    setNavigatorPads([mockPad({ index: 0, pressed: [0, 5] })]);
    const first = reader.poll(true);
    expect(first.confirmPressed).toBe(true);
    expect(first.shoulderDelta).toBe(1);

    const held = reader.poll(true);
    expect(held.confirmPressed).toBe(false);
    expect(held.shoulderDelta).toBe(0);

    setNavigatorPads([mockPad({ index: 0, pressed: [1] })]);
    expect(reader.poll(true).cancelPressed).toBe(true);
  });

  it("reads POV hat directions on non-standard controllers", () => {
    const reader = createGamepadReader();
    const axes = [0, 0, 0, 0, 0, 0, 0, 0, 0, -1];
    setNavigatorPads([mockPad({ index: 0, mapping: "", axes })]);
    const res = reader.poll(true);
    expect(res.directions.up).toBe(true);
    expect(res.navY).toBe(-1);
  });

  it("maps A (button 0) to jump and X (button 2) to punch during gameplay", () => {
    const reader = createGamepadReader();
    setNavigatorPads([mockPad({ index: 0, pressed: [0] })]);
    const jumpRes = reader.poll(false);
    expect(jumpRes.jumpPressed).toBe(true);
    expect(jumpRes.jumpHeld).toBe(true);
    expect(jumpRes.fightAction).toBeNull();

    setNavigatorPads([mockPad({ index: 0, pressed: [2] })]);
    const punchRes = reader.poll(false);
    expect(punchRes.jumpHeld).toBe(false);
    expect(punchRes.fightAction).toBe("punch");

    setNavigatorPads([mockPad({ index: 0, pressed: [1, 3] })]);
    const grabRes = reader.poll(false);
    expect(grabRes.fightAction).toBe("grab");
  });
});
