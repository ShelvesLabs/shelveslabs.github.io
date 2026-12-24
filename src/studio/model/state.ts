// The project's state values: their names, who reads and changes them, and what happens to them
// when one is renamed, or a component is copied or removed.
import {
  type Action,
  type Condition,
  type PropValue,
  type Source,
  type StudioNode,
  type StudioProject,
  walk,
} from "./project.ts";

/** A state key not used yet, from a base such as `toggle`. */
export const freeStateKey = (project: StudioProject, base: string) => freeName(base, project.state);

/** `base`, or `base2`, `base3` and so on when it is taken. */
export function freeName(base: string, taken: object): string {
  if (!(base in taken)) return base;
  for (let n = 2; ; n++) if (!(`${base}${n}` in taken)) return `${base}${n}`;
}

/**
 * The project with the first value of a choice among its options: a control whose list was changed
 * would otherwise start on an option that is gone.
 */
export function startAmong(project: StudioProject, key: string, options: readonly string[]) {
  const [first] = options;
  const initial = project.state[key]?.initial;
  if (first === undefined || typeof initial !== "string" || options.includes(initial))
    return project;
  return { ...project, state: { ...project.state, [key]: { initial: first } } };
}

/** Every state key a node reads or changes. */
function stateKeysIn(node: StudioNode): string[] {
  const runs = [
    ...Object.values(node.events),
    ...Object.values(node.actions ?? {}).map((b) => b.run),
  ];
  const sources = [
    ...Object.values(node.props),
    node.when?.source,
    node.when?.against,
    ...runs.flat(),
  ];
  return sources.flatMap((source) => (source && "state" in source ? [source.state] : []));
}

/** Nodes that read or change a state key: so that the Studio can warn before a key is removed. */
export function nodesReadingState(nodes: readonly StudioNode[], key: string): StudioNode[] {
  return [...walk(nodes)].filter((node) => stateKeysIn(node).includes(key));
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

/** The project with the state value `from` called `to` everywhere it is read or changed. */
export function renameState(project: StudioProject, from: string, to: string): StudioProject {
  const state = Object.entries(project.state).map(([key, value]) => [
    key === from ? to : key,
    value,
  ]);
  return {
    ...project,
    state: Object.fromEntries(state),
    screens: project.screens.map((screen) => ({
      ...screen,
      nodes: screen.nodes.map((node) => renameStateIn(node, from, to)),
    })),
  };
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
export function withOwnState(project: StudioProject, copy: StudioNode) {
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

/** The project without the values the controls in `gone` kept, but for those still in use. */
export function dropOwnState(project: StudioProject, gone: StudioNode): StudioProject {
  const nodes = project.screens.flatMap((screen) => screen.nodes);
  const own = new Set([...walk([gone])].flatMap(ownKeys));
  const kept = Object.entries(project.state).filter(
    ([key]) => !own.has(key) || nodesReadingState(nodes, key).length > 0,
  );
  return { ...project, state: Object.fromEntries(kept) };
}
