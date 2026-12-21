import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { crc32, zipFiles } from "../editor/zip.ts";
import { EXAMPLES, quickSettings, renameDialog } from "../examples/examples.ts";
import { exportProject, screenComponent, slug } from "./generate.ts";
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
    expect(main).toContain("{data.games.map((game) => (");
    expect(main).toContain("<ShNavRow key={game.id} label={game.title} meta={game.hours}");
    expect(main).toContain("{data.games.length === 0 && (");
    expect(main).toContain('icon={<ShIcon name="notes" />}');
    const state = file(files, "src/state.ts");
    expect(state).toContain("showShelves: boolean;");
    expect(state).toContain('export type ScreenId = "main" | "about";');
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
    expect(screenComponent(screen)).toBe("GameDetailsScreen");
  });

  // Each example's export, type checked by itself against the packages it pins, which the site
  // installs too. The folder sits under node_modules so that the packages resolve. The export's
  // own build (vite) was checked once by hand; the site has no vite of its own to run it with.
  it("type checks without the Studio", { timeout: 120_000 }, () => {
    const root = join(process.cwd(), "node_modules", ".cache", "ui-studio-export");
    rmSync(root, { recursive: true, force: true });
    for (const example of EXAMPLES) {
      const dir = join(root, example.id);
      writeExport(dir, exportProject(example.make(UI_VERSION), versions));
      expect(typeErrors(dir), example.id).toBe("");
    }
    rmSync(root, { recursive: true, force: true });
  });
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
