import { describe, expect, it } from "vitest";
import { EXAMPLES, quickSettings, renameDialog } from "../examples/examples.ts";
import { covers } from "../render/covers.fixture.ts";
import {
  duplicateNode,
  indentNode,
  insertNode,
  locate,
  moveNode,
  outdentNode,
  removeNode,
} from "./edit.ts";
import { placeForNew } from "./create.ts";
import { checkProject, loadProject, parseProject, serializeProject } from "./load.ts";
import { pathCode, resolve } from "./paths.ts";
import { emptyNode, findNode, PROJECT_VERSION, type StudioProject, walk } from "./project.ts";

const UI = "1.0.0";
const ids = (nodes: readonly { id: string }[]) => nodes.map((n) => n.id);
const firstScreen = (p: ReturnType<typeof renameDialog>) => p.screens[0]?.nodes ?? [];

describe("examples", () => {
  it("pass the project check", () => {
    for (const example of EXAMPLES) expect(checkProject(example.make(UI)), example.id).toEqual([]);
  });
});

describe("saving and opening", () => {
  it("opens a saved project as it was, one revision later", () => {
    const project = quickSettings(UI);
    const { text, project: saved } = serializeProject(project, new Date("2026-12-21T12:00:00Z"));
    const opened = parseProject(text);
    expect(opened).toEqual({ ok: true, project: saved, notes: [], problems: [] });
    expect(saved.revision).toBe(project.revision + 1);
    expect(saved.savedAt).toBe("2026-12-21T12:00:00.000Z");
    expect({ ...saved, revision: 0, savedAt: undefined }).toEqual({
      ...project,
      savedAt: undefined,
    });
  });

  it("says why a file does not open", () => {
    expect(parseProject("{")).toMatchObject({ ok: false });
    expect(loadProject({ format: "something else" })).toMatchObject({ ok: false });
    const result = loadProject({ ...quickSettings(UI), version: PROJECT_VERSION + 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toMatch(/newer Studio/);
    const { events: _none, ...broken } = emptyNode("ShRow", "x1");
    const screens = [{ id: "main", name: "Main", surface: "qam", nodes: [broken] }];
    expect(loadProject({ ...quickSettings(UI), screens })).toEqual({
      ok: false,
      errors: ["ShRow (x1) has no events."],
    });
  });

  it("opens a project with a broken link, and names the link", () => {
    const project = { ...quickSettings(UI), state: {} };
    const opened = parseProject(JSON.stringify(project));
    expect(opened).toMatchObject({ ok: true, project });
    if (opened.ok) expect(opened.problems.join()).toContain('state "showShelves"');
  });

  it("moves an older project to the library version in use, and says so", () => {
    const opened = loadProject(quickSettings("1.0.0-beta.3"), UI);
    expect(opened).toMatchObject({ ok: true, project: { ui: UI } });
    if (opened.ok) expect(opened.notes.join()).toContain("1.0.0-beta.3 and is now on 1.0.0");
  });

  it("catches links to state, screens and components that do not exist", () => {
    const project = quickSettings(UI);
    const { showShelves: _gone, ...state } = project.state;
    const extra = emptyNode("ShNotAThing", "x1");
    const screens = project.screens.map((s) =>
      s.id === "about" ? { ...s, nodes: [...s.nodes, extra] } : s,
    );
    const errors = checkProject({ ...project, state, screens });
    expect(errors.some((e) => e.includes('state "showShelves"'))).toBe(true);
    expect(errors.some((e) => e.includes("not a component this Studio knows"))).toBe(true);
    const noAbout = { ...project, screens: project.screens.filter((s) => s.id !== "about") };
    expect(checkProject(noAbout).some((e) => e.includes('screen "about"'))).toBe(true);
  });
});

describe("the links of a project", () => {
  const project = quickSettings(UI);
  const errorsOf = (change: Partial<StudioProject>) =>
    checkProject({ ...project, ...change }).join("\n");

  it("catches a path the test data does not have, and a list that is not one", () => {
    expect(errorsOf({ testData: { ...project.testData, plugin: {} } })).toContain(
      'ShValueRow (val-name).value reads "plugin.name", which the test data does not have.',
    );
    expect(errorsOf({ testData: { ...project.testData, games: "none" } })).toContain(
      'repeats over "games", which is not a list',
    );
  });

  it("catches a state of another type than its readers and its events take", () => {
    const errors = errorsOf({ state: { ...project.state, showShelves: { initial: "yes" } } });
    expect(errors).toContain('checked reads state "showShelves", which is not a boolean.');
    expect(errors).toContain('onChange gives state "showShelves" a boolean');
  });

  it("opens a project of format 1 as it was", () => {
    const opened = loadProject({ ...renameDialog(UI), version: 1 });
    expect(opened).toMatchObject({ ok: true, project: renameDialog(UI), problems: [] });
  });
});

describe("editing", () => {
  it("inserts, moves, nests, takes out, copies and removes", () => {
    let p = renameDialog(UI);
    p = insertNode(p, { screen: "main", slot: "children", index: 99 }, emptyNode("ShRow", "a"));
    p = insertNode(p, { screen: "main", slot: "children", index: 99 }, emptyNode("ShSection", "b"));
    expect(ids(firstScreen(p))).toEqual(["modal", "reopen", "a", "b"]);
    p = moveNode(p, "b", -1, () => []);
    expect(ids(firstScreen(p))).toEqual(["modal", "reopen", "b", "a"]);
    p = indentNode(p, "a", () => "children");
    expect(locate(p, "a")).toEqual({ screen: "main", parent: "b", slot: "children", index: 0 });
    p = outdentNode(p, "a");
    expect(ids(firstScreen(p))).toEqual(["modal", "reopen", "b", "a"]);
    const copy = duplicateNode(p, "modal");
    const all = [...walk(firstScreen(copy.project))].map((n) => n.id);
    expect(new Set(all).size).toBe(all.length);
    p = removeNode(copy.project, "b");
    expect(findNode(p, "b")).toBeUndefined();
  });

  it("leaves the project it got as it was", () => {
    const before = quickSettings(UI);
    const frozen = JSON.stringify(before);
    removeNode(before, "tog-shelves");
    moveNode(before, "sec-games", -1, () => []);
    expect(JSON.stringify(before)).toBe(frozen);
  });
});

describe("paths", () => {
  it("reads test data and repeat items, and writes them as code", () => {
    const scope = {
      data: { plugin: { name: "X" }, games: [{ title: "A" }] },
      items: { game: { title: "B" } },
    };
    expect(resolve("plugin.name", scope)).toBe("X");
    expect(resolve("games.0.title", scope)).toBe("A");
    expect(resolve("game.title", scope)).toBe("B");
    expect(resolve("nothing.here", scope)).toBeUndefined();
    expect(pathCode("plugin.name", [])).toBe("data.plugin.name");
    expect(pathCode("game.title", ["game"])).toBe("game.title");
    expect(pathCode("games.0.title", [])).toBe("data.games[0].title");
  });
});

describe("where a new component goes", () => {
  const project = renameDialog(UI);

  it("goes into a structure piece, after a row, and at the end with nothing selected", () => {
    const end = Number.POSITIVE_INFINITY;
    expect(placeForNew(project, "main", { node: "modal" })).toEqual({
      screen: "main",
      parent: "modal",
      slot: "children",
      index: end,
    });
    expect(placeForNew(project, "main", { node: "field" })).toMatchObject({
      parent: "modal",
      index: 1,
    });
    expect(placeForNew(project, "main", {})).toEqual({
      screen: "main",
      slot: "children",
      index: end,
    });
  });

  it("goes into a shelf or a grid, and after a card", () => {
    const shelves = covers(UI);
    const place = (node: string) => placeForNew(shelves, "main", { node });
    expect(place("shelf")).toMatchObject({ parent: "shelf", slot: "children" });
    expect(place("grid")).toMatchObject({ parent: "grid", slot: "children" });
    expect(place("shelf-card")).toMatchObject({ parent: "shelf", index: 1 });
  });

  it("goes to the selected slot", () => {
    const place = placeForNew(project, "main", { node: "modal", slot: "tabs" });
    expect(place).toMatchObject({ parent: "modal", slot: "tabs" });
  });

  it("stays on the screen shown when the selection is on another", () => {
    const screens = [
      ...project.screens,
      { id: "other", name: "Other", surface: "qam" as const, nodes: [] },
    ];
    const place = placeForNew({ ...project, screens }, "other", { node: "modal" });
    expect(place).toMatchObject({ screen: "other" });
    expect(place.parent).toBeUndefined();
  });
});

describe("moving between slots", () => {
  it("goes to the next slot past the last sibling, and back", () => {
    const slots = () => ["children", "actions", "tabs"];
    const down = moveNode(renameDialog(UI), "field", 1, slots);
    expect(locate(down, "field")).toMatchObject({ parent: "modal", slot: "actions", index: 0 });
    expect(locate(moveNode(down, "field", -1, slots), "field")).toMatchObject({ slot: "children" });
  });
});

describe("copying a control", () => {
  it("gives the copy a state value of its own, with the same first value", () => {
    const { project, id } = duplicateNode(quickSettings(UI), "tog-shelves");
    const copy = findNode(project, id ?? "");
    expect(copy?.props.checked).toEqual({ state: "showShelves2" });
    expect(copy?.events.onChange).toEqual([{ do: "set-from-event", state: "showShelves2" }]);
    expect(copy?.slots.children?.[0]?.props.value).toEqual({ state: "shelves2" });
    expect(project.state.showShelves2).toEqual({ initial: true });
    expect(checkProject(project)).toEqual([]);
  });
});
