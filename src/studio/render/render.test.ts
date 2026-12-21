// The library draws on the server too, so the drawing is checked here without a browser.
import { ShProvider } from "@shelveslabs/ui";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog/catalog.ts";
import { quickSettings, renameDialog } from "../examples/examples.ts";
import { createNode } from "../model/create.ts";
import { blankProject, type StudioProject } from "../model/project.ts";
import { applyActions, drawScreen, initialState } from "./render.ts";

const UI = "1.0.0-beta.3";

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
