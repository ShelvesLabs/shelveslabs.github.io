import { describe, expect, it } from "vitest";
import { COUNTER_NAME, counter, counterOf } from "./analytics.ts";
import { STRINGS } from "./site.ts";

describe("counterOf", () => {
  it("counts on the provider's site for the code", () => {
    expect(counterOf({ provider: "goatcounter", code: "labs-1", publicStats: true })).toEqual({
      endpoint: "https://labs-1.goatcounter.com/count",
      stats: "https://labs-1.goatcounter.com",
    });
  });

  it("leaves the statistics link out when they are not public", () => {
    expect(counterOf({ provider: "goatcounter", code: "labs" })?.stats).toBeUndefined();
  });

  it("turns counting off for a missing or bad configuration", () => {
    expect(counterOf(null)).toBeUndefined();
    expect(counterOf({ provider: "goatcounter", code: "" })).toBeUndefined();
    expect(counterOf({ provider: "goatcounter", code: "bad code/" })).toBeUndefined();
    expect(counterOf({ provider: "other", code: "labs" })).toBeUndefined();
  });

  it("is on for the site's configuration", () => {
    expect(counter?.endpoint).toBe("https://shelveslabs.goatcounter.com/count");
  });

  it("keeps the counter's name out of the interface strings", () => {
    expect(JSON.stringify(STRINGS)).not.toContain(COUNTER_NAME);
  });
});
