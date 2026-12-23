import { OPPONENTS } from "@ateu-informa-fighter/game/game/roster";
import { describe, expect, it } from "vitest";
import { ALL_STATES, LAB_CHARACTERS, resolveSequenceStep, SEQUENCE_PRESETS } from "./presets";

describe("lab presets and sequence resolver", () => {
  it("includes Pedro Ivo and every arcade opponent", () => {
    expect(LAB_CHARACTERS.length).toBe(OPPONENTS.length + 1);
    expect(LAB_CHARACTERS[0]?.id).toBe("pedro");
  });

  it("covers all 17 fighter states in the full cycle preset", () => {
    const full = SEQUENCE_PRESETS.find((p) => p.id === "all");
    expect(full?.steps.length).toBe(ALL_STATES.length);
  });

  it("resolves active step and wraps cleanly across loops", () => {
    const steps = [
      { state: "idle" as const, durationTicks: 10 },
      { state: "punch" as const, durationTicks: 5 },
    ];
    expect(resolveSequenceStep(steps, 0)).toEqual({
      stepIndex: 0,
      step: steps[0],
      tickInStep: 0,
    });
    expect(resolveSequenceStep(steps, 10)).toEqual({
      stepIndex: 1,
      step: steps[1],
      tickInStep: 0,
    });
    expect(resolveSequenceStep(steps, 15)).toEqual({
      stepIndex: 0,
      step: steps[0],
      tickInStep: 0,
    });
    expect(resolveSequenceStep(steps, -1)).toEqual({
      stepIndex: 1,
      step: steps[1],
      tickInStep: 4,
    });
  });
});
