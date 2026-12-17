import { describe, expect, it } from "vitest";
import { addressFor, choiceIn, initialOf, surfaceCaption } from "./surfaces.ts";
import type { Choice } from "./types.ts";

const choices: Choice[] = [
  { key: "density", legend: "Density", values: ["native", "compact"], initial: "native" },
  { key: "look", legend: "Look", values: ["client", "own"], initial: "client" },
];
const initial = initialOf(choices);
const page = "https://example.org/packages/ui/components/sh-row/";

describe("the samples' density and look", () => {
  it("keeps the choice in the page's address, leaving out the initial values", () => {
    const picked = { density: "compact", look: "client" };
    const address = addressFor(`${page}#samples`, picked, initial);
    expect(address).toBe(`${page}?density=compact#samples`);
    expect(choiceIn(new URL(address).search, choices)).toEqual(picked);
    expect(addressFor(address, initial, initial)).toBe(`${page}#samples`);
  });

  it("starts from the initial values when the address asks for one the types do not allow", () => {
    expect(choiceIn("?density=loose&look=own", choices)).toEqual({
      density: "native",
      look: "own",
    });
    expect(choiceIn("", choices)).toEqual(initial);
  });
});

describe("surfaceCaption", () => {
  it("names the surface with its width on the Steam Deck", () => {
    expect(surfaceCaption("qam")).toBe("Quick Access panel, 300 px");
    expect(surfaceCaption("inline")).toBe("Inline");
  });
});
