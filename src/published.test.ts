import { expect, test } from "vitest";
import { compare, gapsOf, wanted } from "./published.ts";

test("versions order as semantic versions, a release above its pre-releases", () => {
  expect(compare("0.4.0", "0.5.0")).toBeLessThan(0);
  expect(compare("0.10.0", "0.9.0")).toBeGreaterThan(0);
  expect(compare("1.0.0-beta.2", "1.0.0-beta.10")).toBeLessThan(0);
  expect(compare("1.0.0-rc.1", "1.0.0")).toBeLessThan(0);
  expect(compare("0.3.0", "0.3.0")).toBe(0);
});

test("a site on a pre-release follows next, one on a release follows latest", () => {
  const tags = { latest: "1.0.0-beta.2", next: "1.0.0-beta.3" };
  expect(wanted("1.0.0-beta.1", tags)).toBe("1.0.0-beta.3");
  expect(wanted("0.4.0", { latest: "0.5.0", next: "0.6.0-rc.1" })).toBe("0.5.0");
  expect(wanted("1.0.0-beta.3", { latest: "1.0.0", next: "1.0.0-beta.3" })).toBe("1.0.0");
});

test("only the pins behind the registry are gaps", () => {
  const registry: Record<string, Record<string, string>> = {
    a: { latest: "0.5.0" },
    b: { latest: "0.3.0" },
  };
  const pins = [
    { name: "a", pinned: "0.4.0" },
    { name: "b", pinned: "0.3.0" },
    { name: "c", pinned: "1.0.0" },
  ];
  expect(gapsOf(pins, (name) => registry[name])).toEqual([
    { name: "a", pinned: "0.4.0", published: "0.5.0" },
  ]);
});
