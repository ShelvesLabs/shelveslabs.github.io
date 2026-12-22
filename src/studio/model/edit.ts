// Changes to a project. Each returns a new project and leaves the one it got as it was, so that
// undo is a list of earlier projects.
import {
  type Action,
  type Condition,
  findNode,
  newId,
  type PropValue,
  type Screen,
  type Source,
  type StudioNode,
  type StudioProject,
  walk,
} from "./project.ts";

/** Where a node sits: its screen, its parent (absent at the screen's top), the slot and index. */
export interface Place {
  screen: string;
  parent?: string;
  slot: string;
  index: number;
}

function mapNodes(
  nodes: readonly StudioNode[],
  fn: (node: StudioNode) => StudioNode,
): readonly StudioNode[] {
  return nodes.map((node) => {
    const slots = Object.fromEntries(
      Object.entries(node.slots).map(([name, inner]) => [name, mapNodes(inner, fn)]),
    );
    return fn({ ...node, slots });
  });
}

function mapScreens(project: StudioProject, fn: (screen: Screen) => Screen): StudioProject {
  return { ...project, screens: project.screens.map(fn) };
}

/** The node with `id` changed by `fn`, wherever it is. */
export function updateNode(
  project: StudioProject,
  id: string,
  fn: (node: StudioNode) => StudioNode,
): StudioProject {
  return mapScreens(project, (screen) => ({
    ...screen,
    nodes: mapNodes(screen.nodes, (node) => (node.id === id ? fn(node) : node)),
  }));
}

/** Every node of a list with its place, depth first. */
function* placesIn(
  nodes: readonly StudioNode[],
  at: Omit<Place, "index">,
): Generator<{ node: StudioNode; place: Place }> {
  for (const [index, node] of nodes.entries()) {
    yield { node, place: { ...at, index } };
    for (const [slot, inner] of Object.entries(node.slots)) {
      yield* placesIn(inner, { screen: at.screen, parent: node.id, slot });
    }
  }
}

/** Where the node with `id` is, or nothing. */
export function locate(project: StudioProject, id: string): Place | undefined {
  const all = project.screens.flatMap((screen) => [
    ...placesIn(screen.nodes, { screen: screen.id, slot: "children" }),
  ]);
  return all.find((entry) => entry.node.id === id)?.place;
}

function listAt(project: StudioProject, place: Omit<Place, "index">): readonly StudioNode[] {
  if (place.parent) return findNode(project, place.parent)?.slots[place.slot] ?? [];
  return project.screens.find((s) => s.id === place.screen)?.nodes ?? [];
}

function setListAt(
  project: StudioProject,
  place: Omit<Place, "index">,
  fn: (list: readonly StudioNode[]) => readonly StudioNode[],
): StudioProject {
  if (!place.parent) {
    return mapScreens(project, (screen) =>
      screen.id === place.screen ? { ...screen, nodes: fn(screen.nodes) } : screen,
    );
  }
  return updateNode(project, place.parent, (node) => ({
    ...node,
    slots: { ...node.slots, [place.slot]: fn(node.slots[place.slot] ?? []) },
  }));
}

/** `node` put at `place`; an index past the end puts it last. */
export function insertNode(project: StudioProject, place: Place, node: StudioNode): StudioProject {
  return setListAt(project, place, (list) => {
    const next = [...list];
    next.splice(Math.min(place.index, next.length), 0, node);
    return next;
  });
}

export function removeNode(project: StudioProject, id: string): StudioProject {
  const place = locate(project, id);
  if (!place) return project;
  return setListAt(project, place, (list) => list.filter((n) => n.id !== id));
}

/** The names of the slots a node has, in the order the hierarchy lists them. */
type SlotsOf = (node: StudioNode) => readonly string[];

/** The parent's slot before or after the one `place` is in, at the end it is reached from. */
function nextSlot(
  project: StudioProject,
  place: Place,
  step: -1 | 1,
  slotsOf: SlotsOf,
): Place | undefined {
  const parent = findNode(project, place.parent);
  if (!parent) return undefined;
  const names = slotsOf(parent);
  const slot = names[names.indexOf(place.slot) + step];
  return slot ? { ...place, slot, index: step === 1 ? 0 : Number.POSITIVE_INFINITY } : undefined;
}

/**
 * One step earlier (-1) or later (+1) among its siblings; past the first or the last of them, into
 * the parent's slot before or after.
 */
export function moveNode(
  project: StudioProject,
  id: string,
  step: -1 | 1,
  slotsOf: SlotsOf,
): StudioProject {
  const place = locate(project, id);
  if (!place) return project;
  const siblings = listAt(project, place);
  const inside = siblings[place.index + step] !== undefined;
  const target = inside
    ? { ...place, index: place.index + step }
    : nextSlot(project, place, step, slotsOf);
  const node = siblings[place.index];
  return target && node ? insertNode(removeNode(project, id), target, node) : project;
}

/** Into the main slot of the sibling before it, at the end, when `accepts` says that sibling takes it. */
export function indentNode(
  project: StudioProject,
  id: string,
  accepts: (parent: StudioNode) => string | undefined,
): StudioProject {
  const place = locate(project, id);
  if (!place || place.index === 0) return project;
  const siblings = listAt(project, place);
  const before = siblings[place.index - 1];
  const node = siblings[place.index];
  const slot = before && accepts(before);
  if (!before || !node || !slot) return project;
  const without = removeNode(project, id);
  return insertNode(
    without,
    { screen: place.screen, parent: before.id, slot, index: Number.POSITIVE_INFINITY },
    node,
  );
}

/** Out of its parent, right after it. */
export function outdentNode(project: StudioProject, id: string): StudioProject {
  const place = locate(project, id);
  if (!place?.parent) return project;
  const parentPlace = locate(project, place.parent);
  const node = listAt(project, place)[place.index];
  if (!parentPlace || !node) return project;
  const without = removeNode(project, id);
  return insertNode(without, { ...parentPlace, index: parentPlace.index + 1 }, node);
}

/** The same node and everything inside it, with new ids. */
export function cloneWithNewIds(node: StudioNode): StudioNode {
  const slots = Object.fromEntries(
    Object.entries(node.slots).map(([name, inner]) => [name, inner.map(cloneWithNewIds)]),
  );
  return { ...node, id: newId("n"), slots };
}

/** The state keys a node keeps its own value in: it reads them, and its event sets them. */
function ownKeys(node: StudioNode): string[] {
  const set = Object.values(node.events)
    .flat()
    .flatMap((action) => (action.do === "set-from-event" ? [action.state] : []));
  return Object.values(node.props).flatMap((value) =>
    "state" in value && set.includes(value.state) ? [value.state] : [],
  );
}

/** The copy with a state value of its own for each one a control in it keeps, first value alike. */
function withOwnState(project: StudioProject, copy: StudioNode) {
  const keys = new Set([...walk([copy])].flatMap(ownKeys));
  return [...keys].reduce(
    (at, key) => {
      const own = freeStateKey(at.project, key.replace(/\d+$/, "") || key);
      const state = { ...at.project.state, [own]: at.project.state[key] ?? { initial: "" } };
      return { project: { ...at.project, state }, copy: renameStateIn(at.copy, key, own) };
    },
    { project, copy },
  );
}

/** A copy right after the node; answers the project and the copy's id. */
export function duplicateNode(
  project: StudioProject,
  id: string,
): { project: StudioProject; id?: string } {
  const place = locate(project, id);
  const node = place && listAt(project, place)[place.index];
  if (!place || !node) return { project };
  const own = withOwnState(project, cloneWithNewIds(node));
  const next = insertNode(own.project, { ...place, index: place.index + 1 }, own.copy);
  return { project: next, id: own.copy.id };
}

type Rename = (key: string) => string;

const inValue = (value: PropValue, to: Rename): PropValue =>
  "state" in value ? { state: to(value.state) } : value;

const inAction = (action: Action, to: Rename): Action =>
  "state" in action ? { ...action, state: to(action.state) } : action;

const inSource = (source: Source, to: Rename): Source =>
  "state" in source ? { state: to(source.state) } : source;

const inCondition = (when: Condition, to: Rename): Condition => ({
  ...when,
  source: inSource(when.source, to),
  ...(when.against && { against: inSource(when.against, to) }),
});

const mapValues = <T, U>(record: Readonly<Record<string, T>>, fn: (value: T) => U) =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, fn(value)]));

/** The node and those inside it with the state key `from` read and set as `to`. */
function renameStateIn(node: StudioNode, from: string, to: string): StudioNode {
  const rename: Rename = (key) => (key === from ? to : key);
  const { when, actions } = node;
  const run = (list: readonly Action[]) => list.map((action) => inAction(action, rename));
  return {
    ...node,
    props: mapValues(node.props, (value) => inValue(value, rename)),
    events: mapValues(node.events, run),
    ...(actions && {
      actions: mapValues(actions, (button) => ({ ...button, run: run(button.run) })),
    }),
    ...(when && { when: inCondition(when, rename) }),
    slots: mapValues(node.slots, (inner) => inner.map((each) => renameStateIn(each, from, to))),
  };
}

/** A state key not used yet, from a base such as `toggle`. */
export const freeStateKey = (project: StudioProject, base: string) => freeName(base, project.state);

/** `base`, or `base2`, `base3` and so on when it is taken. */
export function freeName(base: string, taken: object): string {
  if (!(base in taken)) return base;
  for (let n = 2; ; n++) if (!(`${base}${n}` in taken)) return `${base}${n}`;
}
