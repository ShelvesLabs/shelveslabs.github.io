import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { declarationReader, defaultOf } from "./declarations.ts";
import { entryMarkdown, fence, firstSentence } from "./entry-page.ts";

const DECLARATIONS = `/** What a sample piece takes. */
interface SamplePieceProps {
  /** The text it shows. */
  label: string;
  /** \`small\` by default, or \`large\`. */
  size?: "small" | "large";
  /** Called with the picked id. */
  onPick?(id: string): void;
}
/** Draws a sample piece. */
export declare function SamplePiece(props: SamplePieceProps): unknown;
/** A tag. */
export declare function SampleTag(props: {
  /** Its text. */
  text: string;
}): unknown;
/** What a read returns. */
interface ReadOptions {
  /** At most this many values. */
  limit?: number;
  /**
   * Leaves out what is older.
   * @since 1.1.0
   */
  recent?: boolean;
}
/**
 * Reads a value.
 * @example
 * const value = readSample("a");
 */
export declare function readSample(key: string, options?: ReadOptions): number;
/**
 * How big a piece draws.
 * @since 1.2.0
 */
export type SampleSize = "small" | "large";
export type { SamplePieceProps };
`;

/** A package with one entry and the declarations above. */
function samplePackage(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "ui-types-")));
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "dist/index.d.ts"), DECLARATIONS);
  const exports = { ".": { import: { types: "./dist/index.d.ts" } } };
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "sample", exports }));
  return dir;
}

const reader = declarationReader(samplePackage());

describe("declarationReader", () => {
  it("reads a component's props with optionality, default and text", () => {
    const { props, component } = reader.describe("SamplePiece", ".");
    expect(component).toBe(true);
    expect(props.map((p) => [p.name, p.type, p.optional, p.defaultValue, p.doc])).toEqual([
      ["label", "string", false, "", "The text it shows."],
      ["size", '"small" | "large"', true, "`small`", "`small` by default, or `large`."],
      ["onPick", "(id: string) => void", true, "", "Called with the picked id."],
    ]);
  });

  it("reads props written in the parameter itself", () => {
    expect(reader.describe("SampleTag", ".").props).toEqual([
      { name: "text", type: "string", optional: false, defaultValue: "", doc: "Its text." },
    ]);
  });

  it("gives a function its signature, options type and example", () => {
    const described = reader.describe("readSample", ".");
    expect(described.signature).toBe(
      "function readSample(key: string, options?: ReadOptions): number",
    );
    expect(described.params.map((p) => [p.name, p.optional])).toEqual([
      ["key", false],
      ["options", true],
    ]);
    expect(described.types[0]?.name).toBe("ReadOptions");
    expect(described.types[0]?.members[0]?.doc).toBe("At most this many values.");
    expect(described.examples).toEqual(['const value = readSample("a");']);
  });

  it("reads the values of a union type", () => {
    expect(reader.literals("SampleSize")).toEqual(["small", "large"]);
  });

  it("says the version a name or a member came in", () => {
    const named = (name: string) => reader.exportsOf(".").find((item) => item.name === name);
    expect(named("SampleSize")?.doc).toBe("How big a piece draws.\n\nSince 1.2.0.");
    const { types } = reader.describe("readSample", ".");
    expect(types[0]?.members[1]?.doc).toBe("Leaves out what is older. Since 1.1.0.");
  });

  it("fails on a name the package does not export", () => {
    expect(() => reader.describe("Missing", ".")).toThrow("Missing is not exported");
  });
});

describe("defaultOf", () => {
  it("takes a default only from a tag or a stated default", () => {
    expect(defaultOf("Neutral by default.", [])).toBe("");
    expect(defaultOf("The key; defaults to `sections`.", [])).toBe("`sections`");
    expect(defaultOf("", [{ name: "default", text: [{ kind: "text", text: "3" }] }])).toBe("3");
  });
});

describe("entryMarkdown", () => {
  const entry = {
    name: "SamplePiece",
    entry: ".",
    summary: "A sample. It draws.",
    panels: [],
    examples: [],
  };

  it("writes the props as a table that keeps unions in one cell", () => {
    const md = entryMarkdown(entry, reader.describe);
    expect(md).toMatch(/^\| `size` \| `"small" \\\| "large"` \| Yes \| `small` \| /m);
    expect(md).toMatch(/^import \{ SamplePiece \} from "@shelveslabs\/ui";$/m);
    expect(md).not.toContain("<!--samples-->");
  });

  it("links the other entries of its family at the end, and none without a family", () => {
    const tag = { ...entry, name: "SampleTag", summary: "A tag. It labels." };
    const family = { id: "samples", title: "samples", summary: "", entries: [entry, tag] };
    const md = entryMarkdown(entry, reader.describe, family);
    expect(md).toMatch(
      /## In the same family \{#related\}\n\n- \[`SampleTag`\]\(\/packages\/ui\/components\/sample-tag\/\): A tag\.$/,
    );
    expect(entryMarkdown(entry, reader.describe)).not.toContain("#related");
  });

  it("takes the first sentence of a summary for its card", () => {
    expect(firstSentence(entry.summary)).toBe("A sample.");
    expect(firstSentence("Sets `a.b`. Then more.")).toBe("Sets `a.b`.");
  });
});

describe("fence", () => {
  it("is longer than any run of backticks in the text", () => {
    expect(fence("a ```` b", "md")).toBe("`````md\na ```` b\n`````");
    expect(fence("plain", "ts")).toBe("```ts\nplain\n```");
  });
});
