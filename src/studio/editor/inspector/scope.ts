// The data a node can read: the test data's paths, and the fields of the repeats around it.
import { locate } from "../../model/edit.ts";
import { itemKeys, listPaths, resolve } from "../../model/paths.ts";
import { findNode, type Repeat, type StudioProject } from "../../model/project.ts";

/** The repeats around a node, outermost first, its own included. */
function repeatsAround(project: StudioProject, id: string): Repeat[] {
  const out: Repeat[] = [];
  for (let at: string | undefined = id; at; at = locate(project, at)?.parent) {
    const repeat = findNode(project, at)?.repeat;
    if (repeat) out.unshift(repeat);
  }
  return out;
}

/** Paths a prop of the node can read. */
export function pathsFor(project: StudioProject, id: string): string[] {
  const items = repeatsAround(project, id).flatMap(({ as, data }) => {
    const list = resolve(data, { data: project.testData, items: {} });
    return [as, ...itemKeys(list).map((key) => `${as}.${key}`)];
  });
  return [...listPaths(project.testData), ...items];
}

/** The test data's paths that hold lists, for a repeat. */
export function listPathsIn(project: StudioProject): string[] {
  const scope = { data: project.testData, items: {} };
  return listPaths(project.testData).filter((p) => Array.isArray(resolve(p, scope)));
}

export function sampleAt(project: StudioProject, path: string) {
  return path ? resolve(path, { data: project.testData, items: {} }) : undefined;
}
