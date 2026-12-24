// What a node can read: the test data's paths and the fields of the repeats around it, and the
// state values of the type a place takes.
import {
  itemPaths,
  type Items,
  listPaths,
  type ValueType,
  valuesAt,
  walkWithItems,
} from "../../model/paths.ts";
import type { StudioProject } from "../../model/project.ts";

/** The items a node can read, its own repeat's included, and those around it alone. */
export function itemsOf(project: StudioProject, id: string): { items: Items; around: Items } {
  const nodes = project.screens.flatMap((screen) => screen.nodes);
  const all = [...walkWithItems(nodes, project.testData)];
  return all.find((each) => each.node.id === id) ?? { items: {}, around: {} };
}

/** Every path that can be read with `items` in scope. */
export function pathsIn(project: StudioProject, items: Items): string[] {
  const named = Object.entries(items).flatMap(([as, values]) => itemPaths(as, values));
  return [...listPaths(project.testData), ...named];
}

export function pathsFor(project: StudioProject, id: string): string[] {
  return pathsIn(project, itemsOf(project, id).items);
}

/** The first value a path has, to tell what it holds. */
export function sampleAt(project: StudioProject, path: string, items: Items) {
  return valuesAt(path, project.testData, items).find(
    (value) => value !== undefined && value !== null,
  );
}

/** The path a prop starts at: of its type when there is one, a field of the nearest item first. */
export function firstPath(project: StudioProject, items: Items, type?: ValueType): string {
  const paths = pathsIn(project, items);
  const inner = Object.entries(items).reverse();
  const own = inner.flatMap(([as, values]) => itemPaths(as, values));
  const fits = (path: string) =>
    typeof sampleAt(project, path, items) === type && !path.endsWith(".id");
  return own.find(fits) ?? paths.find(fits) ?? paths[0] ?? "";
}

/** The lists a node can repeat over, in the test data or in the items around it. */
export function listPathsFor(project: StudioProject, id: string): string[] {
  const { around } = itemsOf(project, id);
  return pathsIn(project, around).filter((path) => Array.isArray(sampleAt(project, path, around)));
}

/** The names of the state values of a type, or all of them. */
export function stateKeysOf(project: StudioProject, type?: ValueType): string[] {
  return Object.entries(project.state)
    .filter(([, { initial }]) => !type || typeof initial === type)
    .map(([key]) => key);
}
