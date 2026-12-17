import { describe, expect, it } from "vitest";
import { filtered, matches } from "./filter.ts";

const groups = [
  {
    family: "controls controls",
    items: [{ terms: "shtogglerow shswitch togglerow" }, { terms: "shbutton actionbutton" }],
  },
  { family: "charts charts", items: [{ terms: "shmeter" }] },
];
const shown = (query: string) =>
  filtered(groups, query).flatMap((g) => g.items.map((i) => i.terms));

describe("the components filter", () => {
  it("shows an entry by its name or a name that goes with it", () => {
    expect(shown("Toggle")).toEqual(["shtogglerow shswitch togglerow"]);
    expect(shown("shswitch")).toEqual(["shtogglerow shswitch togglerow"]);
  });

  it("shows a whole family by its name", () => {
    expect(shown("charts")).toEqual(["shmeter"]);
    expect(shown(" CONTROLS ")).toHaveLength(2);
  });

  it("shows everything for an empty query and nothing for a miss", () => {
    expect(shown("")).toHaveLength(3);
    expect(shown("nothing here")).toEqual([]);
    expect(matches("row", "shrow", "controls")).toBe(true);
  });
});
