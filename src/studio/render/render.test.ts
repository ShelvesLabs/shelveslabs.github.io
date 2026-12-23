// The library draws on the server too, so the drawing is checked here without a browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ShProvider, type ShShelf } from "@shelveslabs/ui";
import { createElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog/catalog.ts";
import { COLOR_TOKENS } from "../catalog/tokens.ts";
import { quickSettings, renameDialog } from "../examples/examples.ts";
import { createNode } from "../model/create.ts";
import { blankProject, type StudioProject } from "../model/project.ts";
import { covers } from "./covers.fixture.ts";
import {
  applyActions,
  drawScreen,
  initialState,
  type RenderContext,
  type StateValues,
  withData,
} from "./render.ts";

const UI = "1.0.0";
type ShelfProps = Parameters<typeof ShShelf>[0];

function html(project: StudioProject, screen = "main", wrap = false): string {
  const drawn = drawScreen(screen, {
    project,
    state: initialState(project),
    run: () => undefined,
    wrap: wrap ? (_node, el: ReactNode) => el : undefined,
  });
  return renderToStaticMarkup(createElement(ShProvider, { pluginId: "t", surface: "qam" }, drawn));
}

describe("drawing", () => {
  it("draws every catalog piece as it starts, with the published library", () => {
    for (const entry of CATALOG) {
      const { node, project } = createNode(entry, blankProject(UI));
      const screens = project.screens.map((s) => ({ ...s, nodes: [node] }));
      expect(html({ ...project, screens }), entry.name).toContain('data-sh-plugin="t"');
    }
  });

  it("offers only color tokens the library's styles read", () => {
    const styles = ["tokens.css", "base.css"]
      .map((name) => readFileSync(join("node_modules/@shelveslabs/ui/css", name), "utf8"))
      .join();
    for (const token of Object.keys(COLOR_TOKENS)) expect(styles).toContain(`var(${token}`);
  });

  it("wires a controlled piece to a state value of its own", () => {
    const toggle = CATALOG.find((e) => e.name === "ShToggleRow");
    if (!toggle) throw new Error("no ShToggleRow");
    const first = createNode(toggle, blankProject(UI));
    const second = createNode(toggle, first.project);
    expect(second.node.props.checked).toEqual({ state: "setting2" });
    expect(second.node.events.onChange).toEqual([{ do: "set-from-event", state: "setting2" }]);
  });

  it("draws the test data once per item of a repeated node, and hides what its condition rules out", () => {
    const page = html(quickSettings(UI));
    for (const title of ["Northern Lights", "Harbor Tales", "Clockwork Garden"])
      expect(page).toContain(title);
    expect(page).not.toContain("No games yet");
    const empty = quickSettings(UI);
    expect(html({ ...empty, testData: { ...empty.testData, games: [] } })).toContain(
      "No games yet",
    );
  });

  it("draws a card per item right inside a shelf and a grid, in the list's order", () => {
    const [shelf = "", grid = ""] = html(covers(UI), "main", true).split('class="sh-tile-grid">');
    const titles = (part: string) => [...part.matchAll(/<button[^>]+aria-label="([^"]+)"/g)];
    for (const part of [shelf, grid])
      expect(titles(part).map(([, title]) => title)).toEqual([
        "Northern Lights",
        "Harbor Tales",
        "Clockwork Garden",
      ]);
    expect(shelf).toContain('class="sh-shelf__items"><button');
    expect(grid).toMatch(/^<button/);
  });

  it("gives a shelf's state the place of the item in focus", () => {
    const project = covers(UI);
    const state = initialState(project);
    const taken: StateValues[] = [];
    const run: RenderContext["run"] = (actions, value) =>
      taken.push(applyActions(state, actions, value).state);
    const [shelf] = drawScreen("main", { project, state, run }) as ReactElement<ShelfProps>[];
    shelf?.props.onItemFocus?.(2);
    expect(taken).toEqual([{ game: "g1", place: 2 }]);
  });

  it("shows the item a list's row picked, and the items a search keeps", () => {
    const project = quickSettings(UI);
    const main = { project, run: () => undefined };
    const drawn = (screen: string, state: object) =>
      renderToStaticMarkup(
        createElement(
          ShProvider,
          { pluginId: "t" },
          drawScreen(screen, { ...main, state: { ...initialState(project), ...state } }),
        ),
      );
    expect(drawn("details", { game: "g2" })).toContain("Harbor Tales");
    expect(drawn("details", { game: "g2" })).not.toContain("Northern Lights");
    expect(drawn("main", { query: "HARBOR" })).not.toContain("Northern Lights");
  });

  it("takes a value from the item into a state, as the state's own type", () => {
    const project = quickSettings(UI);
    const scope = { data: {}, items: { game: { id: 7 } } };
    const take = { do: "set-from-data", state: "game", data: "game.id" } as const;
    expect(withData([take], scope, project)).toEqual([{ do: "set", state: "game", value: "7" }]);
  });

  it("draws the same markup with or without the editor's marks", () => {
    expect(html(quickSettings(UI), "main", true)).toBe(html(quickSettings(UI)));
  });

  it("runs the actions of an event: set, toggle, set from the event and go", () => {
    const state = initialState(renameDialog(UI));
    expect(
      applyActions(state, [{ do: "set", state: "open", value: false }], undefined).state.open,
    ).toBe(false);
    expect(applyActions(state, [{ do: "toggle", state: "open" }], undefined).state.open).toBe(
      false,
    );
    expect(applyActions(state, [{ do: "set-from-event", state: "name" }], "New").state.name).toBe(
      "New",
    );
    expect(applyActions(state, [{ do: "go", screen: "main" }], undefined).screen).toBe("main");
  });
});
