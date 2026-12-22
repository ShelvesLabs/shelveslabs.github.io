// Opening a saved project: the text is checked before the Studio takes it, and an older format
// is brought up to the current one. A file that is not a project says why, in plain words; one
// with a broken link, such as a prop that reads a removed state, opens all the same and says so.
import { catalogEntry } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import {
  type Action,
  IDENTIFIER,
  PROJECT_FORMAT,
  PROJECT_VERSION,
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

/** Each format version's step to the next one. None yet: version 1 is the first. */
const MIGRATIONS: Record<number, (raw: Raw) => Raw> = {};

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
  state: Record<string, unknown>;
  testData: Record<string, unknown>;
}

function actionError(where: string, action: Action, known: Known): string | undefined {
  if (action.do === "go") {
    if (known.screens.has(action.screen)) return undefined;
    return `${where} goes to screen "${action.screen}", which does not exist.`;
  }
  if (action.state in known.state) return undefined;
  return `${where} changes state "${action.state}", which does not exist.`;
}

function actionErrors(where: string, actions: readonly Action[], known: Known): string[] {
  return actions.flatMap((action) => actionError(where, action, known) ?? []);
}

function propErrors(node: StudioNode, entry: CatalogEntry, where: string, known: Known): string[] {
  return Object.entries(node.props).flatMap(([prop, value]) => [
    ...(prop in entry.props ? [] : [`${where} has prop "${prop}", which it does not take here.`]),
    ...("state" in value && !(value.state in known.state)
      ? [`${where}.${prop} reads state "${value.state}", which does not exist.`]
      : []),
  ]);
}

function eventErrors(node: StudioNode, entry: CatalogEntry, where: string, known: Known): string[] {
  const events = Object.entries(node.events).flatMap(([event, actions]) => [
    ...(event in entry.props
      ? []
      : [`${where} has event "${event}", which it does not take here.`]),
    ...actionErrors(`${where}.${event}`, actions, known),
  ]);
  const buttons = Object.entries(node.actions ?? {}).flatMap(([prop, button]) =>
    actionErrors(`${where}.${prop}`, button.run, known),
  );
  return [...events, ...buttons];
}

function slotErrors(node: StudioNode, entry: CatalogEntry, where: string): string[] {
  return Object.keys(node.slots)
    .filter((slot) => !entry.slots.some((s) => s.name === slot))
    .map((slot) => `${where} has slot "${slot}", which it does not take.`);
}

function repeatErrors(node: StudioNode, where: string, known: Known): string[] {
  const as = node.repeat?.as;
  if (as === undefined) return [];
  if (!IDENTIFIER.test(as)) return [`${where} repeats as "${as}", which is not a valid name.`];
  return as in known.testData
    ? [`${where} repeats as "${as}", which is also a test data key.`]
    : [];
}

function nodeErrors(node: StudioNode, known: Known): string[] {
  const where = `${node.type} (${node.id})`;
  const entry = catalogEntry(node.type);
  if (!entry) return [`${where} is not a component this Studio knows.`];
  return [
    ...propErrors(node, entry, where, known),
    ...eventErrors(node, entry, where, known),
    ...slotErrors(node, entry, where),
    ...repeatErrors(node, where, known),
  ];
}

/** What is wrong with a project, in the words the Studio shows; empty when it is fine. */
export function checkProject(project: StudioProject): string[] {
  const screenIds = project.screens.map((s) => s.id);
  const known: Known = {
    screens: new Set(screenIds),
    state: project.state,
    testData: project.testData,
  };
  const nodes = project.screens.flatMap((screen) => [...walk(screen.nodes)]);
  return [
    ...nameErrors(project),
    ...duplicates("screens", screenIds),
    ...(known.screens.has(project.start)
      ? []
      : [`The first screen "${project.start}" does not exist.`]),
    ...duplicates(
      "nodes",
      nodes.map((n) => n.id),
    ),
    ...nodes.flatMap((node) => nodeErrors(node, known)),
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

/** Whether a node reads or changes a state key. */
function readsState(node: StudioNode, key: string): boolean {
  const inProps = Object.values(node.props).some((v) => "state" in v && v.state === key);
  const inEvents = Object.values(node.events)
    .flat()
    .some((a) => a.do !== "go" && a.state === key);
  const source = node.when?.source;
  const inCondition = source !== undefined && "state" in source && source.state === key;
  return inProps || inEvents || inCondition;
}

/** Nodes that read a state key: so that the Studio can warn before a key is removed. */
export function nodesReadingState(nodes: readonly StudioNode[], key: string): StudioNode[] {
  return [...walk(nodes)].filter((node) => readsState(node, key));
}
