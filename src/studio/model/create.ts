// A new node from the catalog, with what it needs to draw and to work: its seed props and, for a
// controlled piece such as a toggle, a state value of its own wired to it.
import { catalogEntry } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import { locate, type Place } from "./edit.ts";
import { findNode, newId, type StudioNode, type StudioProject } from "./project.ts";
import { freeStateKey } from "./state.ts";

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

/**
 * The slot a new node goes into while `parent` is selected: a structure piece, a grid or a shelf
 * takes it in, and a row that can hold others does not, so that rows added in turn come one under
 * the other.
 */
function slotFor(parent: CatalogEntry | undefined): string | undefined {
  const holds = parent?.container || parent?.category === "Structure";
  return holds ? parent.slots[0]?.name : undefined;
}

const END = Number.POSITIVE_INFINITY;

/** What is selected: a node, and one of its slots when new nodes should go there. */
export interface Selection {
  node?: string;
  slot?: string;
}

/**
 * Where a new node goes: the selected slot, into the selected node when it is there to hold
 * others, else right after it. With nothing selected on the screen, at the screen's end.
 */
export function placeForNew(project: StudioProject, screen: string, selection: Selection): Place {
  const node = findNode(project, selection.node);
  const at = node && locate(project, node.id);
  if (!node || at?.screen !== screen) return { screen, slot: "children", index: END };
  const slot = selection.slot ?? slotFor(catalogEntry(node.type));
  return slot ? { screen, parent: node.id, slot, index: END } : { ...at, index: at.index + 1 };
}
