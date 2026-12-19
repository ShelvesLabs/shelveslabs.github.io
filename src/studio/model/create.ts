// A new node from the catalog, with what it needs to draw and to work: its seed props and, for a
// controlled piece such as a toggle, a state value of its own wired to it.
import type { CatalogEntry } from "../catalog/spec.ts";
import { freeStateKey } from "./edit.ts";
import { newId, type StudioNode, type StudioProject } from "./project.ts";

export function createNode(
  entry: CatalogEntry,
  project: StudioProject,
): { node: StudioNode; project: StudioProject } {
  const node: StudioNode = {
    id: newId(entry.name.replace(/^Sh/, "").toLowerCase()),
    type: entry.name,
    props: { ...entry.seed.props },
    events: { ...entry.seed.events },
    actions: entry.seed.actions ? { ...entry.seed.actions } : undefined,
    slots: {},
  };
  if (!entry.controlled) return { node, project };
  const { value, event, initial, base } = entry.controlled;
  const key = freeStateKey(project, base);
  return {
    node: {
      ...node,
      props: { ...node.props, [value]: { state: key } },
      events: { ...node.events, [event]: [{ do: "set-from-event", state: key }] },
    },
    project: { ...project, state: { ...project.state, [key]: { initial } } },
  };
}

/** The slot a node goes into when it is added while `parent` is selected, if any. */
export function slotFor(parent: CatalogEntry | undefined): string | undefined {
  return parent?.slots[0]?.name;
}
