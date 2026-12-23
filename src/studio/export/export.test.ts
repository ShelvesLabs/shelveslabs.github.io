import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { crc32, zipFiles } from "../editor/zip.ts";
import { EXAMPLES, quickSettings, renameDialog } from "../examples/examples.ts";
import { CATALOG } from "../catalog/catalog.ts";
import { createNode } from "../model/create.ts";
import { insertNode } from "../model/edit.ts";
import { checkProject } from "../model/load.ts";
import { blankProject, emptyNode, type StudioNode, type StudioProject } from "../model/project.ts";
import { covers } from "../render/covers.fixture.ts";
import { exportProject, screenComponents, slug } from "./generate.ts";
import { exportVersions, UI_VERSION } from "./versions.ts";

const versions = exportVersions();
type Files = { path: string; content: string }[];
const file = (files: Files, path: string) => files.find((f) => f.path === path)?.content ?? "";

/** The TypeScript compiler the site installs, whatever its command is called. */
function tscCommand(): string {
  const require = createRequire(import.meta.url);
  const manifest = require.resolve("typescript/package.json");
  const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as { bin: Record<string, string> };
  const command = Object.values(bin)[0];
  if (!command) throw new Error("typescript has no command");
  return join(dirname(manifest), command);
}

describe("export", () => {
  const files = exportProject(quickSettings(UI_VERSION), versions);

  it("pins every dependency, the library at the project's version", () => {
    const json = JSON.parse(file(files, "package.json"));
    expect(json.dependencies["@shelveslabs/ui"]).toBe(UI_VERSION);
    const all = { ...json.dependencies, ...json.devDependencies } as Record<string, string>;
    for (const [name, v] of Object.entries(all)) expect(v, name).toMatch(/^\d+\.\d+\.\d+/);
    expect(JSON.stringify(json)).not.toMatch(/studio/i);
  });

  it("keeps the test data in a file of its own, marked as test data", () => {
    const data = file(files, "src/test-data.ts");
    expect(data).toMatch(/TEST DATA/);
    expect(data).toMatch(/not real/);
    expect(data).toContain('"Northern Lights"');
    expect(file(files, "src/main.tsx")).toContain("<App data={testData} />");
  });

  it("writes readable code for state, events, lists and conditions", () => {
    const main = file(files, "src/screens/MainScreen.tsx");
    expect(main).toContain("checked={state.showShelves}");
    expect(main).toContain('onChange={(value) => set("showShelves", value)}');
    expect(main).toContain("{data.games.map((game) =>");
    expect(main).toContain("game.title.toLowerCase().includes(state.query.toLowerCase()) && (");
    expect(main).toContain('set("game", game.id);');
    const details = file(files, "src/screens/GameDetailsScreen.tsx");
    expect(details).toContain("game.id === state.game && (");
    expect(main).toContain("{data.games.length === 0 && (");
    expect(main).toContain('icon={<ShIcon name="notes" />}');
    const state = file(files, "src/state.ts");
    expect(state).toContain("showShelves: boolean;");
    expect(state).toContain('export type ScreenId = "main" | "details" | "about";');
  });

  it("writes a card per item inside a shelf, and takes the place of the one in focus", () => {
    const main = file(exportProject(covers(UI_VERSION), versions), "src/screens/MainScreen.tsx");
    expect(main).toContain(`
      <ShShelf label="Games" itemHeight={180} onItemFocus={(value) => set("place", value)}>
        {data.games.map((game) => (
          <ShMediaCard
            key={game.id}`);
    expect(main).toMatch(/<ShTileGrid>\s+\{data\.games\.map/);
  });

  it("writes slots as props and button text as children", () => {
    const main = file(
      exportProject(renameDialog(UI_VERSION), versions),
      "src/screens/MainScreen.tsx",
    );
    expect(main).toContain("actions={");
    expect(main).toContain(
      '<ShButton shape="wide" onActivate={() => set("open", false)}>Cancel</ShButton>',
    );
    expect(main).toContain('id="field"');
  });

  it("names files and packages plainly", () => {
    expect(slug("Ações rápidas!")).toBe("acoes-rapidas");
    const screen = { id: "x", name: "game details", surface: "page" as const, nodes: [] };
    const names = screenComponents([
      screen,
      { ...screen, id: "y", name: "Game Details" },
      { ...screen, id: "z", name: "Configurações" },
      { ...screen, id: "w", name: "123" },
    ]);
    expect(names).toEqual({
      x: "GameDetailsScreen",
      y: "GameDetails2Screen",
      z: "ConfiguracoesScreen",
      w: "WScreen",
    });
  });

  it("writes the type of the test data, with what an empty list holds read from its use", () => {
    const example = quickSettings(UI_VERSION);
    const testData = { ...example.testData, games: [] };
    const data = file(exportProject({ ...example, testData }, versions), "src/test-data.ts");
    expect(data).toContain("games: { title: string; hours: string; id: string }[];");
    expect(data).toContain('"games": []');
  });

  // Each export, type checked by itself against the packages it pins, which the site installs
  // too. The folder sits under node_modules so that the packages resolve.
  it("type checks without the Studio", { timeout: 120_000 }, () => {
    const root = join(process.cwd(), "node_modules", ".cache", "ui-studio-export");
    rmSync(root, { recursive: true, force: true });
    const projects = [
      ...EXAMPLES.map((example) => example.make(UI_VERSION)),
      covers(UI_VERSION),
      unevenData(),
      everyPiece(),
    ];
    for (const project of projects) {
      const dir = join(root, slug(project.name));
      writeExport(dir, exportProject(project, versions));
      expect(typeErrors(dir), project.name).toBe("");
    }
    rmSync(root, { recursive: true, force: true });
  });
});

const row = (id: string, node: Partial<StudioNode>): StudioNode => ({
  ...emptyNode("ShValueRow", id),
  ...node,
});

/** Every piece of the catalog as it starts, and the events that bring other props with them. */
function everyPiece(): StudioProject {
  const blank = blankProject(UI_VERSION, "Every piece");
  const start: StudioProject = { ...blank, tokens: { "--sh-accent": "#8f6bff" } };
  return CATALOG.reduce((project, entry) => {
    const made = createNode(entry, project);
    const needed = Object.values(entry.props).flatMap(({ needs }) => needs ?? []);
    const more: StudioNode["events"] = Object.fromEntries(
      needed.map((name) => [name, [{ do: "go", screen: "main" }]]),
    );
    const node = { ...made.node, events: { ...made.node.events, ...more } };
    return insertNode(made.project, { screen: "main", slot: "children", index: 999 }, node);
  }, start);
}

it("writes the project's colors in a stylesheet of their own", () => {
  const theme = file(exportProject(everyPiece(), versions), "src/theme.css");
  expect(theme).toContain(':where([data-sh-plugin="every-piece"]) {\n  --sh-accent: #8f6bff;\n}');
  const odd = { ...everyPiece(), tokens: { "--sh-accent": "red;}" } };
  expect(file(exportProject(odd, versions), "src/theme.css")).toBe("");
  expect(checkProject(odd).join()).toContain("is not one this Studio sets");
});

/** Test data as people type it: fields some items lack, null, numbers as text and inner lists. */
function unevenData(): StudioProject {
  const inner = row("tag", {
    props: { label: { data: "tag.name" }, value: { data: "tag.count" }, dim: { data: "tag.old" } },
    repeat: { data: "game.tags", as: "tag" },
    when: { source: { data: "tag.count" }, test: "equals", against: { data: "game.hours" } },
  });
  const outer: StudioNode = {
    ...emptyNode("ShToggleRow", "game"),
    props: { label: { data: "game.title" }, checked: { data: "game.installed" } },
    events: { onChange: [{ do: "set-from-data", state: "picked", data: "game.hours" }] },
    slots: { children: [inner] },
    repeat: { data: "library.games", as: "game" },
    when: { source: { data: "game.note" }, test: "contains", value: "Good" },
  };
  const slider: StudioNode = {
    ...emptyNode("ShSliderRow", "slider"),
    props: { label: { data: "library.name" }, value: { data: "library.size" } },
    when: { source: { data: "library.games" }, test: "not-empty" },
  };
  const line = { ...emptyNode("ShHairline", "line"), repeat: { data: "dots", as: "dot" } };
  const project = blankProject(UI_VERSION, "Uneven */ data");
  return {
    ...project,
    state: { picked: { initial: "" } },
    testData: {
      library: {
        name: null,
        size: "12",
        games: [
          { title: "A", hours: 3, note: "good", tags: [{ name: "x", count: 1 }], installed: true },
          { title: null, tags: [], "last played": "today" },
          { hours: "4", tags: [{ name: "y", count: 2, old: true }] },
        ],
      },
      nothing: [],
      dots: [1, 2, 3],
    },
    screens: project.screens.map((screen) => ({ ...screen, nodes: [outer, slider, line] })),
  };
}

it("the uneven test data passes the project check", () => {
  expect(checkProject(unevenData())).toEqual([]);
});

function writeExport(dir: string, files: Files) {
  for (const f of files) {
    mkdirSync(dirname(join(dir, f.path)), { recursive: true });
    writeFileSync(join(dir, f.path), f.content);
  }
  // The site has no vite of its own to read vite/client from; this is the part the code uses.
  const tsconfig = JSON.parse(readFileSync(join(dir, "tsconfig.json"), "utf8"));
  tsconfig.compilerOptions.types = [];
  writeFileSync(join(dir, "tsconfig.json"), JSON.stringify(tsconfig));
  writeFileSync(join(dir, "src/css.d.ts"), 'declare module "*.css";\n');
}

/** What the compiler says about the folder; empty when it type checks. */
function typeErrors(dir: string): string {
  try {
    execFileSync(process.execPath, [tscCommand(), "-p", dir], { stdio: "pipe" });
    return "";
  } catch (error) {
    return String((error as { stdout?: Buffer }).stdout ?? error);
  }
}

describe("zip", () => {
  it("has the right checksum and one entry per file", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const zip = zipFiles([
      { path: "a.txt", content: "hello" },
      { path: "src/b.ts", content: "export {};" },
    ]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(2);
  });
});
