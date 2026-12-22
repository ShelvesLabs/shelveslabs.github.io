// Opening a saved project: the text is checked before the Studio takes it, and an older format
// is brought up to the current one. A file that is not a project says why, in plain words; one
// with a broken link, such as a prop that reads a removed state, opens all the same and says so.
import { catalogEntry } from "../catalog/catalog.ts";
import { tokenFits } from "../catalog/tokens.ts";
import { type CatalogEntry, VALUE_TYPE } from "../catalog/spec.ts";
import { type Items, valuesAt, walkWithItems } from "./paths.ts";
import {
  type Action,
  IDENTIFIER,
  itemNameFits,
  PROJECT_FORMAT,
  PROJECT_VERSION,
  type Source,
  type PropValue,
  type StudioNode,
  type StudioProject,
  walk,
} from "./project.ts";

export type Loaded =
  | {
      ok: true;
      project: StudioProject;
      /** What opening changed. */
      notes: string[];
      /** Links to fix, as `checkProject` gives them. */
      problems: string[];
    }
  | { ok: false; errors: string[] };

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Each format version's step to the next one. Version 2 only adds: taking a value from the test
 * data into a state, comparing with a state or the test data in a condition, and color tokens.
 */
const MIGRATIONS: Record<number, (raw: Raw) => Raw> = {
  1: (raw) => ({ ...raw, version: 2 }),
};

const failed = (...errors: string[]): Loaded => ({ ok: false, errors });

/** The project in a file's text, on the library version `ui` when given. */
export function parseProject(text: string, ui?: string): Loaded {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return failed(`The file is not JSON: ${(error as Error).message}`);
  }
  return loadProject(raw, ui);
}

/** The project brought up to the current format, or why it cannot be. */
function migrate(raw: Raw, from: number): { raw: Raw; notes: string[] } | string {
  let current = raw;
  const notes: string[] = [];
  for (let version = from; version < PROJECT_VERSION; version++) {
    const step = MIGRATIONS[version];
    if (!step) return `No way to open format ${version}.`;
    current = step(current);
    notes.push(`Brought up from format ${version} to ${version + 1}.`);
  }
  return { raw: current, notes };
}

/** The format version of a project file, or why it is not one this Studio opens. */
function versionOf(raw: unknown): number | string {
  if (!isRecord(raw) || raw.format !== PROJECT_FORMAT) {
    return `The file is not a UI Studio project (no "format": "${PROJECT_FORMAT}").`;
  }
  const version = typeof raw.version === "number" ? raw.version : 0;
  return version > PROJECT_VERSION
    ? `The project is format ${version}; this Studio opens up to ${PROJECT_VERSION}. Open it in a newer Studio.`
    : version;
}

export function loadProject(raw: unknown, ui?: string): Loaded {
  const version = versionOf(raw);
  if (typeof version === "string") return failed(version);
  const migrated = migrate(raw as Raw, version);
  if (typeof migrated === "string") return failed(migrated);
  const errors = shapeErrors(migrated.raw);
  if (errors.length) return failed(...errors);
  const saved = migrated.raw as unknown as StudioProject;
  const { project, note } = onLibrary(saved, ui);
  const notes = [...migrated.notes, ...(note ? [note] : [])];
  return { ok: true, project, notes, problems: checkProject(project) };
}

/** The project on the library version the Studio draws and checks with, and what that changed. */
function onLibrary(project: StudioProject, ui = project.ui) {
  if (project.ui === ui) return { project };
  const note = `It was made with @shelveslabs/ui ${project.ui} and is now on ${ui}, which the export installs.`;
  return { project: { ...project, ui }, note };
}

/** What keeps a file from opening: a part of the project that is missing or of another kind. */
function shapeErrors(raw: Raw): string[] {
  const own = fieldErrors(raw);
  if (!Array.isArray(raw.screens) || raw.screens.length === 0) {
    return [...own, "The project has no screens."];
  }
  return [...own, ...raw.screens.flatMap(screenErrors)];
}

function screenErrors(screen: unknown): string[] {
  if (!isRecord(screen) || typeof screen.id !== "string" || !Array.isArray(screen.nodes)) {
    return ["A screen has no id or no list of components."];
  }
  return screen.nodes.flatMap(nodeShapeErrors);
}

const NODE_PARTS = ["props", "events", "slots"];

function nodeShapeErrors(node: unknown): string[] {
  if (!isRecord(node) || typeof node.id !== "string" || typeof node.type !== "string") {
    return ["A component has no id or no type."];
  }
  const missing = NODE_PARTS.filter((part) => !isRecord(node[part]));
  if (missing.length) return [`${node.type} (${node.id}) has no ${missing.join(", no ")}.`];
  return Object.values(node.slots as Raw).flatMap((slot) =>
    Array.isArray(slot)
      ? slot.flatMap(nodeShapeErrors)
      : [`${node.type} (${node.id}) has a slot that is not a list.`],
  );
}

/** The checks of the project's own fields. */
function fieldErrors(project: Raw): string[] {
  return [
    typeof project.name === "string" ? "" : "The project has no name.",
    typeof project.ui === "string" ? "" : "The project does not say which @shelveslabs/ui it uses.",
    isRecord(project.state) ? "" : "The project's state is not a record.",
    isRecord(project.testData) ? "" : "The project's test data is not a record.",
    isRecord(project.display) ? "" : "The project has no display settings.",
  ].filter(Boolean);
}

/** Names that end up in code must be plain names. */
function nameErrors(project: StudioProject): string[] {
  const bad = (kind: string, keys: string[]) =>
    keys
      .filter((key) => !IDENTIFIER.test(key))
      .map((key) => `${kind} "${key}" is not a valid name.`);
  return [
    ...bad(
      "Screen id",
      project.screens.map((s) => s.id),
    ),
    ...bad("State key", Object.keys(project.state)),
    ...bad("Test data key", Object.keys(project.testData)),
  ];
}

/** Ids that more than one screen or node has. */
function duplicates(kind: string, ids: string[]): string[] {
  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  return [...new Set(twice)].map((id) => `Two ${kind} have the id "${id}".`);
}

interface Known {
  screens: Set<string>;
  state: StudioProject["state"];
  testData: StudioProject["testData"];
}

/** A path that no item, nor the test data, has. A list with no items has nothing to miss. */
function pathError(where: string, path: string, items: Items, known: Known): string | undefined {
  const values = valuesAt(path, known.testData, items);
  if (values.length === 0 || values.some((value) => value !== undefined)) return undefined;
  return `${where} reads "${path}", which the test data does not have.`;
}

const typeOfState = (key: string, known: Known) => typeof known.state[key]?.initial;

/** A source that does not exist, or a state of another type than the one expected. */
function sourceError(where: string, source: Source, items: Items, known: Known, type?: string) {
  if ("data" in source) return pathError(where, source.data, items, known);
  if (!(source.state in known.state))
    return `${where} reads state "${source.state}", which does not exist.`;
  if (!type || typeOfState(source.state, known) === type) return undefined;
  return `${where} reads state "${source.state}", which is not a ${type}.`;
}

/** The type a state must have for the action to change it; any for a value read from the data. */
function neededType(action: Action, gives?: string): string | undefined {
  if (action.do === "set") return typeof action.value;
  if (action.do === "toggle") return "boolean";
  return action.do === "set-from-event" ? gives : undefined;
}

function changeError(
  where: string,
  action: Action & { state: string },
  known: Known,
  gives?: string,
) {
  if (!(action.state in known.state))
    return `${where} changes state "${action.state}", which does not exist.`;
  const type = neededType(action, gives);
  if (!type || typeOfState(action.state, known) === type) return undefined;
  return `${where} gives state "${action.state}" a ${type}, which it does not hold.`;
}

/** Where a check is: the words for it, and what it can read. */
interface Spot {
  where: string;
  items: Items;
  known: Known;
}

function actionError({ where, items, known }: Spot, action: Action, gives?: string) {
  if (action.do === "go") {
    if (known.screens.has(action.screen)) return undefined;
    return `${where} goes to screen "${action.screen}", which does not exist.`;
  }
  const change = changeError(where, action, known, gives);
  if (change || action.do !== "set-from-data") return change;
  return pathError(where, action.data, items, known);
}

const actionErrors = (spot: Spot, actions: readonly Action[], gives?: string): string[] =>
  actions.flatMap((action) => actionError(spot, action, gives) ?? []);

const inside = (spot: Spot, name: string): Spot => ({ ...spot, where: `${spot.where}.${name}` });

function propError(prop: string, value: PropValue, entry: CatalogEntry, spot: Spot) {
  const spec = entry.props[prop];
  if (!spec) return `${spot.where} has prop "${prop}", which it does not take here.`;
  if ("lit" in value || "icon" in value) return undefined;
  const { where, items, known } = inside(spot, prop);
  return sourceError(where, value, items, known, VALUE_TYPE[spec.kind]);
}

const propErrors = (node: StudioNode, entry: CatalogEntry, spot: Spot): string[] =>
  Object.entries(node.props).flatMap(([prop, value]) => propError(prop, value, entry, spot) ?? []);

function eventErrors(node: StudioNode, entry: CatalogEntry, spot: Spot): string[] {
  const events = Object.entries(node.events).flatMap(([event, actions]) => [
    ...(event in entry.props
      ? []
      : [`${spot.where} has event "${event}", which it does not take here.`]),
    ...actionErrors(inside(spot, event), actions, entry.props[event]?.gives),
  ]);
  const buttons = Object.entries(node.actions ?? {}).flatMap(([prop, button]) =>
    actionErrors(inside(spot, prop), button.run),
  );
  return [...events, ...buttons];
}

function slotErrors(node: StudioNode, entry: CatalogEntry, where: string): string[] {
  return Object.keys(node.slots)
    .filter((slot) => !entry.slots.some((s) => s.name === slot))
    .map((slot) => `${where} has slot "${slot}", which it does not take.`);
}

function conditionErrors({ when }: StudioNode, { where, items, known }: Spot): string[] {
  const sources = when ? [when.source, ...(when.against ? [when.against] : [])] : [];
  return sources.flatMap(
    (source) => sourceError(`${where}'s condition`, source, items, known) ?? [],
  );
}

function repeatErrors(
  { repeat }: StudioNode,
  where: string,
  around: Items,
  known: Known,
): string[] {
  if (!repeat) return [];
  const { as, data } = repeat;
  const taken = as in known.testData;
  const lists = valuesAt(data, known.testData, around);
  return [
    itemNameFits(as) ? "" : `${where} repeats as "${as}", which is not a name it can take.`,
    taken ? `${where} repeats as "${as}", which is also a test data key.` : "",
    lists.length === 0 || lists.some((list) => Array.isArray(list))
      ? ""
      : `${where} repeats over "${data}", which is not a list in the test data.`,
  ].filter(Boolean);
}

function nodeErrors(node: StudioNode, items: Items, around: Items, known: Known): string[] {
  const where = `${node.type} (${node.id})`;
  const entry = catalogEntry(node.type);
  if (!entry) return [`${where} is not a component this Studio knows.`];
  const spot = { where, items, known };
  return [
    ...propErrors(node, entry, spot),
    ...eventErrors(node, entry, spot),
    ...slotErrors(node, entry, where),
    ...conditionErrors(node, spot),
    ...repeatErrors(node, where, around, known),
  ];
}

const tokenErrors = ({ tokens = {} }: StudioProject): string[] =>
  Object.entries(tokens)
    .filter(([token, value]) => !tokenFits(token, value))
    .map(([token, value]) => `The color "${value}" for "${token}" is not one this Studio sets.`);

/** What is wrong with a project, in the words the Studio shows; empty when it is fine. */
export function checkProject(project: StudioProject): string[] {
  const screenIds = project.screens.map((s) => s.id);
  const known: Known = {
    screens: new Set(screenIds),
    state: project.state,
    testData: project.testData,
  };
  const top = project.screens.flatMap((screen) => screen.nodes);
  const nodes = [...walk(top)];
  return [
    ...nameErrors(project),
    ...duplicates("screens", screenIds),
    ...tokenErrors(project),
    ...(known.screens.has(project.start)
      ? []
      : [`The first screen "${project.start}" does not exist.`]),
    ...duplicates(
      "nodes",
      nodes.map((n) => n.id),
    ),
    ...[...walkWithItems(top, project.testData)].flatMap(({ node, items, around }) =>
      nodeErrors(node, items, around, known),
    ),
  ];
}

/** The project as the file keeps it: indented, with the next revision and the time. */
export function serializeProject(
  project: StudioProject,
  now = new Date(),
): { text: string; project: StudioProject } {
  const saved: StudioProject = {
    ...project,
    revision: project.revision + 1,
    savedAt: now.toISOString(),
  };
  return { text: `${JSON.stringify(saved, null, 2)}\n`, project: saved };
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
