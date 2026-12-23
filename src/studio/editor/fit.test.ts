import { describe, expect, it } from "vitest";
import { fitScale } from "./fit.ts";

describe("fit to window", () => {
  it("shrinks a screen wider than the room", () => {
    expect(fitScale(1100, 550)).toBe(0.5);
  });

  it("leaves a screen that fits at its size", () => {
    expect(fitScale(300, 780)).toBe(1);
    expect(fitScale(854, 854)).toBe(1);
  });

  it("stays at full size while there is no width to go by", () => {
    expect(fitScale(854, 0)).toBe(1);
    expect(fitScale(0, 780)).toBe(1);
  });
});
