import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tagsFromReleases } from "./published.ts";
import { bannerOf, releaseNoteOf, releasePage, versionOf } from "./releases.ts";

const PAGES = "src/content/pages";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
  );

describe("the plugin releases", () => {
  const pre = { "santojon/Deck-Shelves": "3.5.0-rc.2", "santojon/QuickLayer": "0.3.0-beta.1" };
  const out = { "santojon/Deck-Shelves": "3.5.0", "santojon/QuickLayer": "0.2.2" };

  it("names the version from src/releases.json in the banners and the notes", () => {
    expect(bannerOf("deck-shelves", pre)).toBe(
      "Deck Shelves 3.5.0-rc.2 is a pre-release and needs a Steam client build that runs ES modules.",
    );
    expect(bannerOf("deck-shelves", out)).toBe(
      "Deck Shelves 3.5.0 is out and needs a Steam client build that runs ES modules.",
    );
    expect(bannerOf("quicklayer", out)).toBe(
      "QuickLayer 0.2.2 is out: these pages describe how it works.",
    );
    expect(bannerOf("quicklayer", pre)).toContain("0.3.0-beta.1 is a pre-release");
    expect(releaseNoteOf("deck-shelves", pre)).toContain(
      "Deck Shelves 3.5.0-rc.2 is a pre-release, on its page in the [releases](https://github.com/santojon/Deck-Shelves/releases/tag/v3.5.0-rc.2)",
    );
    expect(releaseNoteOf("quicklayer", out)).toContain("QuickLayer 0.2.2 is out");
    expect(releasePage("quicklayer", out)).toBe(
      "https://github.com/santojon/QuickLayer/releases/tag/v0.2.2",
    );
  });

  it("fails on a plugin the file does not list", () => {
    expect(() => versionOf("quicklayer", {})).toThrow("src/releases.json has no version");
  });

  // The API pages say Deck Shelves 3.5 runs contract 5.0 and no release runs a later one: another
  // line needs them read again, with the note in src/reference/packages.ts.
  it("follows the Deck Shelves line whose API contract the pages name", () => {
    expect(versionOf("deck-shelves")).toMatch(/^3\.5\./);
  });

  it("leaves no plugin version written by hand in the pages", () => {
    const written = files(PAGES).flatMap((file) =>
      [
        ...readFileSync(file, "utf8").matchAll(/\b(?:Deck Shelves|QuickLayer) v?\d+\.\d+\.\d+\S*/g),
      ].map((match) => `${file}: ${match[0]}`),
    );
    expect(written).toEqual([]);
  });
});

describe("the GitHub releases as tags", () => {
  it("takes the newest release and the newest pre-release, drafts left out", () => {
    const tags = tagsFromReleases([
      { tag_name: "v3.5.0-rc.2", draft: false, prerelease: true },
      { tag_name: "v3.5.0-rc.3", draft: true, prerelease: true },
      { tag_name: "v3.4.2", draft: false, prerelease: false },
      { tag_name: "v3.5.0-beta.2", draft: false, prerelease: true },
      { tag_name: "v3.4.10", draft: false, prerelease: false },
    ]);
    expect(tags).toEqual({ latest: "3.4.10", next: "3.5.0-rc.2" });
  });

  it("has no next when nothing is a pre-release", () => {
    expect(tagsFromReleases([{ tag_name: "v0.2.2", draft: false, prerelease: false }])).toEqual({
      latest: "0.2.2",
    });
  });
});
