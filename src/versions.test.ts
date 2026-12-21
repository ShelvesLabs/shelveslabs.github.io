import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { PAGES, statedIn, tableOf, VERSIONS } from "./versions.ts";

const page = (path: string) => readFileSync(join("src/content/pages", path), "utf8");

test("each package page states the version the site documents", () => {
  for (const [name, path] of Object.entries(PAGES)) {
    expect(statedIn(page(path)), `${path} for ${name}`).toBe(VERSIONS[name]);
  }
});

test("the packages overview gives the same versions", () => {
  expect(tableOf(page("packages/index.mdx"))).toEqual(VERSIONS);
});

test("the readers find the sentence and the rows", () => {
  expect(statedIn("Intro.\n\nThe version is 1.0.0-beta.3. React 18 or newer.")).toBe(
    "1.0.0-beta.3",
  );
  expect(tableOf("| [`@a/b`](/packages/b/) | 0.2.1 | For |")).toEqual({ "@a/b": "0.2.1" });
});
