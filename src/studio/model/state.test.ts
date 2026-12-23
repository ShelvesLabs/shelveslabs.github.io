import { expect, it } from "vitest";
import { quickSettings } from "../examples/examples.ts";
import { removeNode } from "./edit.ts";
import { checkProject } from "./load.ts";
import { findNode, type StudioNode } from "./project.ts";
import { dropOwnState, renameState, startAmong } from "./state.ts";

const project = quickSettings("1.0.0");

it("renames a value where it is read, changed and compared", () => {
  const renamed = renameState(renameState(project, "query", "search"), "game", "picked");
  expect(Object.keys(renamed.state)).toEqual([
    "showShelves",
    "shelves",
    "view",
    "search",
    "picked",
  ]);
  expect(checkProject(renamed)).toEqual([]);
  expect(findNode(renamed, "row-game")?.when?.against).toEqual({ state: "search" });
  expect(findNode(renamed, "sec-game")?.when?.against).toEqual({ state: "picked" });
});

it("drops the values a removed control kept, but for those others read", () => {
  const without = (id: string) =>
    Object.keys(dropOwnState(removeNode(project, id), findNode(project, id) as StudioNode).state);
  expect(without("tog-shelves")).toEqual(["view", "query", "game"]);
  expect(without("search")).toContain("query");
});

it("starts a choice on its first option when its own is gone", () => {
  expect(startAmong(project, "view", ["grid", "table"]).state.view).toEqual({ initial: "grid" });
  expect(startAmong(project, "view", ["grid", "list"])).toBe(project);
});
