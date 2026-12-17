import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { addressFor, choiceFrom, filtered, matches } from "../assets/components.js";
import { entryCode } from "../scripts/components/client.mjs";
import { readGallery } from "../scripts/components/gallery.mjs";
import { entryPage, FOLDER, slugOf } from "../scripts/components/pages.mjs";
import { uiSource } from "../scripts/components/source.mjs";
import { CHOICES, choiceIn } from "../scripts/components/surfaces.mjs";
import { defaultOf, typeReader } from "../scripts/components/types.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const strings = JSON.parse(readFileSync(join(ROOT, "content/strings.json"), "utf8"));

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
}
/**
 * Reads a value.
 * @example
 * const value = readSample("a");
 */
export declare function readSample(key: string, options?: ReadOptions): number;
/** How big a piece draws. */
export type SampleSize = "small" | "large";
export type { SamplePieceProps };
`;

// The values a union type alias lists, as the library's declaration files spell it.
function declaredValues(packageDir, name) {
  const dist = join(packageDir, "dist");
  const files = readdirSync(dist).filter((file) => file.endsWith(".d.ts"));
  const text = files.map((file) => readFileSync(join(dist, file), "utf8")).join("\n");
  const union = new RegExp(`type ${name} = ([^;]+);`).exec(text)[1];
  return [...union.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** A package with one entry and the declarations above. */
function samplePackage() {
  const dir = mkdtempSync(join(tmpdir(), "ui-types-"));
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "dist/index.d.ts"), DECLARATIONS);
  const exports = { ".": { import: { types: "./dist/index.d.ts" } } };
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "sample", exports }));
  return dir;
}

describe("Components area", () => {
  const out = join(mkdtempSync(join(tmpdir(), "site-components-")), "tree");
  let families;
  const page = (path) => readFileSync(join(out, path), "utf8");

  before(async () => {
    const built = spawnSync(process.execPath, [join(ROOT, "scripts/build.mjs"), ROOT, out], {
      encoding: "utf8",
    });
    assert.equal(built.status, 0, built.stderr);
    families = await readGallery(ROOT, uiSource(ROOT).galleryDir);
  });

  it("gives every gallery entry its own page, listed in the sidebar", () => {
    const sidebar = page(`${FOLDER}/index.html`);
    for (const entry of families.flatMap((f) => f.entries)) {
      const html = page(`${FOLDER}/${slugOf(entry.name)}/index.html`);
      assert.match(html, new RegExp(`<h1 id="[^"]+">${entry.name}</h1>`));
      assert.ok(sidebar.includes(`>${entry.name}</a></li>`), entry.name);
    }
  });

  it("shows the props and the uses without the script", () => {
    const html = page(`${FOLDER}/sh-toggle-row/index.html`);
    assert.match(html, /<th>Name<\/th><th>Type<\/th><th>Optional<\/th>/);
    assert.match(html, /<td><code>checked<\/code><\/td><td><code>boolean<\/code><\/td>/);
    assert.match(html, /<div class="code"><button type="button" class="copy" data-copy>/);
    assert.match(html, /<ul class="cmp-states"><li>Quick Access panel, 300 px: Off; On;/);
  });

  it("offers the density and look values the library's types allow, starting as before", () => {
    const html = page(`${FOLDER}/sh-toggle-row/index.html`);
    assert.match(html, /<div class="cmp-options" hidden>/);
    for (const { key, type, initial } of CHOICES) {
      const radios = [
        ...html.matchAll(new RegExp(`name="cmp-${key}" value="([^"]+)"( checked)?`, "g")),
      ];
      const values = radios.map((m) => m[1]);
      assert.deepEqual(values, declaredValues(uiSource(ROOT).packageDir, type));
      assert.deepEqual(
        radios.filter((m) => m[2]).map((m) => m[1]),
        [initial],
      );
    }
  });

  it("loads the area's script only on its pages, and the samples only in their frame", () => {
    assert.match(
      page(`${FOLDER}/sh-row/index.html`),
      /<script type="module" src="[./]*assets\/components\.js">/,
    );
    assert.doesNotMatch(page("packages/index.html"), /components\.js/);
    assert.doesNotMatch(page(`${FOLDER}/sh-row/index.html`), /stage\.js/);
    assert.match(page("assets/components/stage.html"), /<script type="module" src="stage\.js">/);
    assert.match(page("packages/ui/index.html"), /href="components\/"/);
  });

  it("passes the link check, the area's pages included", () => {
    const links = spawnSync(process.execPath, [join(ROOT, "scripts/check-links.mjs"), out], {
      encoding: "utf8",
    });
    assert.equal(links.status, 0, links.stderr);
    const pages = Number(/(\d+) pages/.exec(links.stdout)[1]);
    assert.ok(pages > families.flatMap((f) => f.entries).length, links.stdout);
  });
});

describe("Props from the published types", () => {
  const { describe: read } = typeReader(samplePackage());

  it("reads a component's props interface with optionality, default and text", () => {
    const { props, component } = read("SamplePiece", ".");
    assert.equal(component, true);
    assert.deepEqual(
      props.map((p) => [p.name, p.type, p.optional, p.defaultValue, p.doc]),
      [
        ["label", "string", false, "", "The text it shows."],
        ["size", '"small" | "large"', true, "`small`", "`small` by default, or `large`."],
        ["onPick", "(id: string) => void", true, "", "Called with the picked id."],
      ],
    );
  });

  it("reads props written in the parameter itself", () => {
    const { props } = read("SampleTag", ".");
    assert.deepEqual(props, [
      { name: "text", type: "string", optional: false, defaultValue: "", doc: "Its text." },
    ]);
  });

  it("gives a function its signature, options type and example", () => {
    const described = read("readSample", ".");
    assert.equal(
      described.signature,
      "function readSample(key: string, options?: ReadOptions): number",
    );
    assert.deepEqual(
      described.params.map((p) => [p.name, p.optional]),
      [
        ["key", false],
        ["options", true],
      ],
    );
    assert.equal(described.types[0].name, "ReadOptions");
    assert.equal(described.types[0].members[0].doc, "At most this many values.");
    assert.deepEqual(described.examples, ['const value = readSample("a");']);
  });

  it("writes the props as a table that keeps unions in one cell", () => {
    const entry = {
      name: "SamplePiece",
      entry: ".",
      with: [],
      parts: [],
      summary: "A sample.",
      panels: [],
      examples: [],
    };
    const md = entryPage(entry, { id: "sample" }, read, strings);
    assert.match(md, /^\| `size` \| `"small" \\\| "large"` \| Yes \| `small` \| /m);
    assert.match(md, /^import \{ SamplePiece \} from "@shelveslabs\/ui";$/m);
  });

  it("reads the values of a union type", () => {
    const { literals } = typeReader(samplePackage());
    assert.deepEqual(literals("SampleSize"), ["small", "large"]);
  });

  it("takes a default only from a tag or a stated default", () => {
    assert.equal(defaultOf("Neutral by default.", []), "");
    assert.equal(defaultOf("The key; defaults to `sections`.", []), "`sections`");
    assert.equal(defaultOf("", [{ name: "default", text: [{ kind: "text", text: "3" }] }]), "3");
  });
});

describe("The components filter", () => {
  const groups = [
    {
      family: "controls controls",
      items: [
        { label: "ShToggleRow", terms: "shtogglerow shswitch togglerow" },
        { label: "ShButton", terms: "shbutton actionbutton" },
      ],
    },
    { family: "charts charts", items: [{ label: "ShMeter", terms: "shmeter" }] },
  ];
  const labels = (query) => filtered(groups, query).flatMap((g) => g.items.map((i) => i.label));

  it("shows an entry by its name or a name that goes with it", () => {
    assert.deepEqual(labels("Toggle"), ["ShToggleRow"]);
    assert.deepEqual(labels("shswitch"), ["ShToggleRow"]);
  });

  it("shows a whole family by its name", () => {
    assert.deepEqual(labels("charts"), ["ShMeter"]);
    assert.deepEqual(labels(" CONTROLS "), ["ShToggleRow", "ShButton"]);
  });

  it("shows everything for an empty query and nothing for a miss", () => {
    assert.equal(labels("").length, 3);
    assert.deepEqual(labels("nothing here"), []);
    assert.equal(matches("row", { terms: "shrow", family: "controls" }), true);
  });
});

describe("The samples' density and look", () => {
  const allowed = { density: ["native", "compact"], look: ["client", "own"] };
  const initial = { density: "native", look: "client" };
  const page = "https://example.org/packages/ui/components/sh-row/";

  it("keeps the choice in the page's address, leaving out the initial values", () => {
    const picked = { density: "compact", look: "client" };
    const address = addressFor(`${page}#samples`, picked, initial);
    assert.equal(address, `${page}?density=compact#samples`);
    assert.deepEqual(choiceFrom(new URL(address).search, allowed, initial), picked);
    assert.equal(addressFor(address, initial, initial), `${page}#samples`);
  });

  it("starts from the initial values when the address asks for one the types do not allow", () => {
    assert.deepEqual(choiceFrom("?density=loose&look=own", allowed, initial), {
      density: "native",
      look: "own",
    });
  });

  it("draws the frame only with the values the page offers", () => {
    const choices = CHOICES.map((c) => ({ ...c, values: allowed[c.key] }));
    const query = new URLSearchParams("?family=controls&density=compact&look=wrong");
    assert.deepEqual(choiceIn(query, choices), { density: "compact", look: "client" });
    assert.deepEqual(choiceIn(new URLSearchParams(), choices), initial);
    assert.ok(
      entryCode("/gallery", [{ id: "controls" }], choices).includes(JSON.stringify(choices)),
    );
  });
});
