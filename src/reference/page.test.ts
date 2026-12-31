import { describe, expect, it } from "vitest";
import { REFERENCES } from "./packages.ts";
import { referenceMarkdown, withoutRepeats } from "./page.ts";
import { entriesOf } from "./read.ts";

describe("the package references", () => {
  it.each(REFERENCES.map((page) => page.package))("documents every export of %s", (name) => {
    const entries = entriesOf(name);
    const markdown = referenceMarkdown(name, "1.0.0", entries);
    const names = new Set(entries.flatMap(({ exported }) => exported.map((item) => item.name)));
    expect(names.size).toBeGreaterThan(0);
    for (const each of names) expect(markdown).toContain(`### ${each} {#`);
  });

  it("shows a function's signature and a type's members", () => {
    const markdown = referenceMarkdown(
      "@deck-shelves/api",
      "1.0.0",
      entriesOf("@deck-shelves/api"),
    );
    expect(markdown).toContain("function register(integration: DeckShelvesIntegration");
    expect(markdown).toMatch(/### DataQuery .*\n[\s\S]*?\| `entities` \|/);
  });

  it("puts a package's note before its names", () => {
    const markdown = referenceMarkdown(
      "sample",
      "1.0.0",
      [{ entry: ".", exported: [] }],
      "Read me.",
    );
    expect(markdown).toMatch(/Read me\.\n\n## `sample`/);
  });

  it("shows a name under the first entry that exports it", () => {
    const item = {
      name: "Clock",
      kind: "type" as const,
      doc: "",
      examples: [],
      members: [],
      params: [],
      text: "",
    };
    const [first, second] = withoutRepeats([
      { entry: ".", exported: [item] },
      { entry: "./testing", exported: [item] },
    ]);
    expect(first?.exported).toHaveLength(1);
    expect(second?.exported).toHaveLength(0);
  });
});
