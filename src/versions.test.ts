import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { VERSIONS, versionOf } from "./versions.ts";

const FOLDER = "src/content/pages/packages";
const pages = readdirSync(FOLDER, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => ({ file, text: readFileSync(join(FOLDER, file), "utf8") }));

// A version said of a package: in a sentence, in the overview's table or in an install command.
const WRITTEN = /(?:The version is |\) \| |@[a-z-]+\/[a-z-]+@)\d+\.\d+\.\d+/g;

test("the overview shows the version of every package", () => {
  const overview = pages.find((page) => page.file === "index.mdx")?.text ?? "";
  const shown = [...overview.matchAll(/\| <Version of="([^"]+)" \/> \|/g)].map(([, name]) => name);
  expect(shown.sort()).toEqual(Object.keys(VERSIONS).sort());
});

test("no page writes a package version by hand", () => {
  const written = pages.flatMap(({ file, text }) =>
    [...text.matchAll(WRITTEN)].map(([found]) => `${file}: ${found}`),
  );
  expect(written).toEqual([]);
});

test("a package the site does not document has no version to show", () => {
  expect(() => versionOf("@shelveslabs/other")).toThrow("No version of @shelveslabs/other");
});
