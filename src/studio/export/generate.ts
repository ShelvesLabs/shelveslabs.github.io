// Writes a project as a small React and TypeScript app that uses @shelveslabs/ui and nothing of
// the Studio: one file per screen, the state and the test data in files of their own, and a
// package.json with every dependency pinned. The code is meant to be read and changed by hand.
import { catalogEntry } from "../catalog/catalog.ts";
import { tokenFits } from "../catalog/tokens.ts";
import { type CatalogEntry, VALUE_TYPE } from "../catalog/spec.ts";
import {
  EMPTY_VALUE,
  isRecord,
  type Items,
  itemsUnder,
  pathCode,
  segments,
  type ValueType,
  valuesAt,
} from "../model/paths.ts";
import { freeName } from "../model/state.ts";
import { testDataFields } from "./data-type.ts";
import type { ExportVersions } from "./versions.ts";
import type {
  Action,
  Condition,
  Literal,
  PropValue,
  Screen,
  Source,
  StudioNode,
  StudioProject,
} from "../model/project.ts";

export interface ExportFile {
  path: string;
  content: string;
}

/** The library surface each screen surface is drawn with, and its width on the Steam Deck. */
export const SURFACE_FRAME = {
  qam: { library: "qam", width: 300 },
  sidecar: { library: "sidecar", width: 506 },
  page: { library: "page", width: 566 },
  screen: { library: "page", width: 854 },
  wide: { library: "page", width: 1100 },
  modal: { library: "modal", width: 854 },
} as const;

const unaccented = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

export function slug(name: string): string {
  const out = unaccented(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return out || "studio-project";
}

/** `game details` as `GameDetails`, without accents; empty when no letter comes first. */
export function pascalCase(name: string): string {
  const words = unaccented(name).match(/[A-Za-z0-9]+/g) ?? [];
  const joined = words.map((word) => word[0]?.toUpperCase() + word.slice(1)).join("");
  return /^[A-Za-z]/.test(joined) ? joined : "";
}

/** `MainScreen`, `GameDetailsScreen`: each screen's component, by its id, no two alike. */
export function screenComponents(screens: readonly Screen[]): Record<string, string> {
  const names: Record<string, string> = {};
  for (const { id, name } of screens) {
    const wanted = pascalCase(name) || pascalCase(id) || "Untitled";
    names[id] = `${freeName(wanted, invert(names))}Screen`;
  }
  return names;
}

/** The names taken so far, as keys and without the `Screen` at their end. */
const invert = (names: Record<string, string>) =>
  Object.fromEntries(Object.values(names).map((name) => [name.replace(/Screen$/, ""), true]));

const SIMPLE_TEXT = /^[^"{}<>\n\\&]*$/;

/** Text JSX keeps as it is between two tags: nothing to escape, no space at either end. */
const isPlainText = (text: string) => SIMPLE_TEXT.test(text) && text !== "" && text === text.trim();

function literalCode(value: Literal | undefined): string {
  return JSON.stringify(value ?? null);
}

/** A list on one line, or an item per line when it would be long. */
function listOf(items: string[]): string {
  const line = `[${items.join(", ")}]`;
  return line.length <= 80 ? line : `[\n${items.map((item) => `  ${item},`).join("\n")}\n]`;
}

/** A value as people write it in TypeScript: `{ value: "list", label: "List" }`. */
function objectCode(value: Literal): string {
  if (value === null || typeof value !== "object") return literalCode(value);
  if (Array.isArray(value)) return listOf((value as readonly Literal[]).map(objectCode));
  const fields = Object.entries(value as { [key: string]: Literal }).map(
    ([key, inner]) =>
      `${/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key)}: ${objectCode(inner)}`,
  );
  return fields.length ? `{ ${fields.join(", ")} }` : "{}";
}

/** `import { A, B } from "…";`, one name per line when the line would be long. */
function importLine(names: readonly string[], from: string): string {
  const line = `import { ${names.join(", ")} } from "${from}";`;
  if (line.length <= 100) return line;
  return `import {\n${names.map((n) => `  ${n},`).join("\n")}\n} from "${from}";`;
}

const SURFACE_WORDS = {
  qam: "the Quick Access panel",
  sidecar: "the side panel",
  page: "a page",
  screen: "the whole screen",
  wide: "the whole screen of an external display",
  modal: "a dialog",
} as const;

interface Ctx {
  project: StudioProject;
  /** The repeat items in scope, with their values in the test data, to choose the right checks. */
  items: Items;
  /** Where the paths read so far start: a repeat names its item only when something reads it. */
  read: Set<string>;
  imports: Set<string>;
  uses: Set<"data" | "state" | "set" | "go">;
}

/** The expression that reads a data path, noting that the screen reads `data`. */
function dataCode(path: string, ctx: Ctx): string {
  const [head = ""] = segments(path);
  const code = pathCode(path, Object.keys(ctx.items));
  ctx.read.add(head);
  if (code.startsWith("data")) ctx.uses.add("data");
  return code;
}

function stateCode(key: string, ctx: Ctx): string {
  ctx.uses.add("state");
  return `state.${key}`;
}

/** What the code reads, and every value it has in the test data or first has in the state. */
interface Read {
  code: string;
  values: readonly (Literal | undefined)[];
}

function sourceCode(source: Source, ctx: Ctx): Read {
  if ("state" in source) {
    const initial = ctx.project.state[source.state]?.initial;
    return { code: stateCode(source.state, ctx), values: [initial] };
  }
  const values = valuesAt(source.data, ctx.project.testData, ctx.items);
  return { code: dataCode(source.data, ctx), values };
}

const isMissing = (value: unknown) => value === undefined || value === null;

/** The read with something in place of a missing value, when it can be missing. */
const orElse = ({ code, values }: Read, instead: string) =>
  values.some(isMissing) ? `${code} ?? ${instead}` : code;

const CONVERT: Record<ValueType, (code: string) => string> = {
  string: (code) => `String(${code})`,
  number: (code) => `Number(${code}) || 0`,
  boolean: (code) => `Boolean(${code})`,
};

/** The read as a type, converted only where the test data holds something else. */
function typedCode(read: Read, type: ValueType, required = true): string {
  const other = read.values.some((value) => !isMissing(value) && typeof value !== type);
  if (other) return CONVERT[type](orElse(read, JSON.stringify(EMPTY_VALUE[type])));
  if (required) return orElse(read, JSON.stringify(EMPTY_VALUE[type]));
  return read.values.includes(null) ? `${read.code} ?? undefined` : read.code;
}

const listCode = (read: Read) =>
  read.values.some(isMissing) ? `(${orElse(read, "[]")})` : read.code;

/** A prop's read, as the type its kind takes. */
function propRead(source: Source, spec: Spec | undefined, ctx: Ctx): string {
  const read = sourceCode(source, ctx);
  const type = spec && VALUE_TYPE[spec.kind];
  return type ? typedCode(read, type, spec.required) : orElse(read, "[]");
}

function readCode(value: PropValue, spec: Spec | undefined, ctx: Ctx): string {
  if ("lit" in value) return objectCode(value.lit);
  if ("data" in value || "state" in value) return propRead(value, spec, ctx);
  ctx.imports.add("ShIcon");
  return `<ShIcon name=${JSON.stringify(value.icon)} />`;
}

const ACTION_CODE: {
  [K in Action["do"]]: (action: Extract<Action, { do: K }>, ctx: Ctx) => string;
} = {
  set: (a, ctx) => {
    ctx.uses.add("set");
    return `set(${JSON.stringify(a.state)}, ${literalCode(a.value)})`;
  },
  "set-from-event": (a, ctx) => {
    ctx.uses.add("set");
    return `set(${JSON.stringify(a.state)}, value)`;
  },
  "set-from-data": (a, ctx) => {
    ctx.uses.add("set");
    const type = typeof ctx.project.state[a.state]?.initial as ValueType;
    return `set(${JSON.stringify(a.state)}, ${typedCode(sourceCode({ data: a.data }, ctx), type)})`;
  },
  toggle: (a, ctx) => {
    ctx.uses.add("set");
    return `set(${JSON.stringify(a.state)}, !${stateCode(a.state, ctx)})`;
  },
  go: (a, ctx) => {
    ctx.uses.add("go");
    return `go(${JSON.stringify(a.screen)})`;
  },
};

function actionCode(action: Action, ctx: Ctx): string {
  const write = ACTION_CODE[action.do] as (action: Action, ctx: Ctx) => string;
  return write(action, ctx);
}

function handlerCode(actions: readonly Action[], withValue: boolean, ctx: Ctx): string {
  const usesValue = withValue && actions.some((a) => a.do === "set-from-event");
  const params = usesValue ? "(value)" : "()";
  const body = actions.map((a) => actionCode(a, ctx));
  if (body.length <= 1) return `${params} => ${body[0] ?? "{}"}`;
  return `${params} => {\n${body.map((line) => `  ${line};`).join("\n")}\n}`;
}

/** The read as text, with the brackets it needs beside another operator. */
function textCode(read: Read): string {
  const code = typedCode(read, "string");
  return code === `${read.code} ?? ""` ? `(${code})` : code;
}

/** What a condition compares with: read from the state or the data, or written in the project. */
function comparedWith({ against, value }: Condition, ctx: Ctx): Read {
  return against ? sourceCode(against, ctx) : { code: literalCode(value), values: [value] };
}

/** `===` on the values as they are when both sides are of one type, else on their text. */
function equalsCode(read: Read, condition: Condition, ctx: Ctx): string {
  const other = comparedWith(condition, ctx);
  const types = new Set([...read.values, ...other.values].map((each) => typeof each));
  if (types.size === 1 && !types.has("object")) return `${read.code} === ${other.code}`;
  return `${textCode(read)} === ${textCode(other)}`;
}

/** Whether the text holds the other one, in any case. */
function containsCode(read: Read, condition: Condition, ctx: Ctx): string {
  const part = condition.against
    ? `${textCode(comparedWith(condition, ctx))}.toLowerCase()`
    : JSON.stringify(String(condition.value ?? "").toLowerCase());
  return `${textCode(read)}.toLowerCase().includes(${part})`;
}

/** The checks for a value that is not a list: a text is empty when "", others when missing. */
const PLAIN_TESTS: Record<
  Condition["test"],
  (read: Read, condition: Condition, ctx: Ctx) => string
> = {
  truthy: ({ code }) => `Boolean(${code})`,
  falsy: ({ code }) => `!${code}`,
  empty: (read) => (holdsText(read) ? `!${read.code}` : `${read.code} == null`),
  "not-empty": (read) => (holdsText(read) ? `Boolean(${read.code})` : `${read.code} != null`),
  equals: equalsCode,
  contains: containsCode,
};

const holdsText = (read: Read) => read.values.some((value) => typeof value === "string");

const LIST_TESTS: Partial<Record<Condition["test"], (code: string) => string>> = {
  truthy: (code) => `${code}.length > 0`,
  falsy: (code) => `${code}.length === 0`,
  empty: (code) => `${code}.length === 0`,
  "not-empty": (code) => `${code}.length > 0`,
};

/** A switch is tested as it is. */
const BOOLEAN_TESTS: Partial<Record<Condition["test"], (code: string) => string>> = {
  truthy: (code) => code,
  falsy: (code) => `!${code}`,
};

/** The checks that a list or a switch takes in place of the plain ones. */
function specialTest(read: Read, test: Condition["test"]): string | undefined {
  if (read.values.some((value) => Array.isArray(value))) return LIST_TESTS[test]?.(listCode(read));
  const switches = read.values.every((value) => typeof value === "boolean");
  return switches ? BOOLEAN_TESTS[test]?.(read.code) : undefined;
}

function conditionCode(condition: Condition, ctx: Ctx): string {
  const read = sourceCode(condition.source, ctx);
  return specialTest(read, condition.test) ?? PLAIN_TESTS[condition.test](read, condition, ctx);
}

function indent(text: string, by: string): string {
  return text
    .split("\n")
    .map((line) => (line ? by + line : line))
    .join("\n");
}

/** One attribute: `label="Wi-Fi"`, `checked={state.wifi}` or the bare name for `true`. */
function attribute(name: string, code: string, raw?: Literal): string {
  if (raw === true) return name;
  if (typeof raw === "string" && SIMPLE_TEXT.test(raw)) return `${name}=${JSON.stringify(raw)}`;
  return `${name}={${code}}`;
}

type Spec = CatalogEntry["props"][string];

/** What a required prop gets when the project leaves it empty, as the canvas draws it. */
const EMPTY_CODE: Partial<Record<string, string>> = { number: "0", bool: "false", options: "[]" };

function emptyAttribute(name: string, spec: Spec): string | undefined {
  if (!spec.required) return undefined;
  const empty = EMPTY_CODE[spec.kind];
  return empty ? `${name}={${empty}}` : `${name}=""`;
}

function eventAttribute(name: string, spec: Spec, node: StudioNode, ctx: Ctx): string | undefined {
  const actions = node.events[name];
  if (!actions) return spec.required ? `${name}={() => {}}` : undefined;
  return `${name}={${handlerCode(actions, spec.kind === "value-event", ctx)}}`;
}

function buttonAttribute(name: string, node: StudioNode, ctx: Ctx): string | undefined {
  const button = node.actions?.[name];
  if (!button) return undefined;
  const label = JSON.stringify(button.label);
  return `${name}={{ label: ${label}, onActivate: ${handlerCode(button.run, false, ctx)} }}`;
}

function valueAttribute(name: string, spec: Spec, node: StudioNode, ctx: Ctx): string | undefined {
  const value = node.props[name];
  if (!value) return emptyAttribute(name, spec);
  const raw = "lit" in value ? value.lit : undefined;
  if (raw === false && !spec.required) return undefined;
  return attribute(name, readCode(value, spec, ctx), raw);
}

function attributeFor(name: string, spec: Spec, node: StudioNode, ctx: Ctx): string | undefined {
  if (spec.needs && !node.events[spec.needs]) return undefined;
  if (spec.kind === "event" || spec.kind === "value-event")
    return eventAttribute(name, spec, node, ctx);
  if (spec.kind === "action") return buttonAttribute(name, node, ctx);
  return valueAttribute(name, spec, node, ctx);
}

/** The text a `children` prop gives, as JSX children. */
function textChildren(node: StudioNode, spec: Spec | undefined, ctx: Ctx): string | undefined {
  const value = node.props.children;
  if (!value) return undefined;
  const raw = "lit" in value ? value.lit : undefined;
  if (typeof raw === "string" && isPlainText(raw)) return raw;
  return `{${readCode(value, spec, ctx)}}`;
}

/** The nodes of the main slot as children, and the other slots as props. */
function slotCode(entry: CatalogEntry, node: StudioNode, ctx: Ctx) {
  const filled = entry.slots.filter((slot) => (node.slots[slot.name] ?? []).length > 0);
  const code = (name: string) => nodesCode(node.slots[name] ?? [], ctx);
  const main = filled.find((slot) => slot.name === "children");
  const props = filled
    .filter((slot) => slot.name !== "children")
    .map((slot) => `${slot.name}={\n  <>\n${indent(code(slot.name), "    ")}\n  </>\n}`);
  const empty = entry.slots.filter((slot) => slot.required && !filled.includes(slot));
  return {
    children: main ? code(main.name) : undefined,
    props: [...props, ...empty.map((slot) => `${slot.name}={null}`)],
  };
}

/** `<Name a b` on one line when it fits, or one attribute per line. */
function openTag(name: string, attrs: string[], slotProps: string[]): string {
  const oneLine = `<${name}${attrs.map((a) => ` ${a}`).join("")}`;
  const multiline = slotProps.length > 0 || attrs.some((a) => a.includes("\n"));
  if (!multiline && oneLine.length <= 96) return oneLine;
  return `<${name}\n${[...attrs, ...slotProps].map((a) => indent(a, "  ")).join("\n")}\n`;
}

function closeElement(open: string, name: string, children: string | undefined, short: boolean) {
  if (children === undefined) return `${open}${open.endsWith("\n") ? "/>" : " />"}`;
  const tag = `${open}>`;
  const close = `</${name}>`;
  const fits = tag.length + children.length + close.length <= 100;
  if (short && !children.includes("\n") && fits) return `${tag}${children}${close}`;
  return `${tag}\n${indent(children, "  ")}\n${close}`;
}

function elementCode(node: StudioNode, ctx: Ctx, key?: string): string {
  const entry = catalogEntry(node.type);
  if (!entry) return `{/* ${node.type} is not in this Studio's catalog */}`;
  ctx.imports.add(entry.name);
  const props = Object.entries(entry.props).filter(([name]) => name !== "children");
  const attrs = [
    ...(key ? [`key={${key}}`] : []),
    ...props.flatMap(([name, spec]) => attributeFor(name, spec, node, ctx) ?? []),
    ...(entry.uniqueId ? [`${entry.uniqueId}=${JSON.stringify(node.id)}`] : []),
  ];
  const text = textChildren(node, entry.props.children, ctx);
  const slots = slotCode(entry, node, ctx);
  const children = slots.children ?? text;
  const open = openTag(entry.name, attrs, slots.props);
  return closeElement(open, entry.name, children, slots.children === undefined);
}

/** The scope under a repeat, and whether every item has an id to key it by. */
function repeatScope(repeat: NonNullable<StudioNode["repeat"]>, ctx: Ctx) {
  const items = itemsUnder(ctx.items, repeat, ctx.project.testData);
  const each = items[repeat.as] ?? [];
  const inner: Ctx = { ...ctx, items, read: new Set() };
  return {
    inner,
    hasId: each.length > 0 && each.every((item) => isRecord(item) && isKey(item.id)),
  };
}

const isKey = (id: Literal | undefined) => typeof id === "string" || typeof id === "number";

/** The names a repeat gives its item and index, those the code under it uses. */
function repeatParams(as: string, hasId: boolean, inner: Ctx, around: Ctx): string {
  const reads = inner.read.delete(as);
  for (const name of inner.read) around.read.add(name);
  if (hasId) return `(${as})`;
  return `(${reads ? as : "_"}, index)`;
}

/** A repeated node: once for each item of its list, keyed by the item's id when it has one. */
function repeatCode(node: StudioNode, repeat: NonNullable<StudioNode["repeat"]>, ctx: Ctx): string {
  const list = listCode(sourceCode({ data: repeat.data }, ctx));
  const { inner, hasId } = repeatScope(repeat, ctx);
  const element = elementCode(node, inner, hasId ? `${repeat.as}.id` : "index");
  const test = node.when && conditionCode(node.when, inner);
  const params = repeatParams(repeat.as, hasId, inner, ctx);
  if (!test) return `{${list}.map(${params} => (\n${indent(element, "  ")}\n))}`;
  return `{${list}.map(${params} =>\n  ${test} && (\n${indent(element, "    ")}\n  ),\n)}`;
}

function nodeCode(node: StudioNode, ctx: Ctx): string {
  if (node.repeat) return repeatCode(node, node.repeat, ctx);
  const element = elementCode(node, ctx);
  if (!node.when) return element;
  return `{${conditionCode(node.when, ctx)} && (\n${indent(element, "  ")}\n)}`;
}

function nodesCode(nodes: readonly StudioNode[], ctx: Ctx): string {
  return nodes.map((node) => nodeCode(node, ctx)).join("\n");
}

/** A name inside a comment: on one line, and not able to close it. */
const commentText = (text: string) => text.replace(/\s+/g, " ").replaceAll("*/", "* /");

const HEADER = (project: StudioProject, studio: string) =>
  `// Made with Shelves Labs UI Studio ${studio} from the project "${commentText(project.name)}" (revision ${project.revision}).\n// It is plain code: change it as you like. The Studio is not needed to build or run it.\n`;

export function screenFile(screen: Screen, project: StudioProject, studio: string): ExportFile {
  const ctx: Ctx = { project, items: {}, read: new Set(), imports: new Set(), uses: new Set() };
  const body = screen.nodes.length ? nodesCode(screen.nodes, ctx) : "";
  const component = screenComponents(project.screens)[screen.id] ?? "";
  const used = (["data", "state", "set", "go"] as const).filter((u) => ctx.uses.has(u));
  const params = used.length ? `{ ${used.join(", ")} }` : "_props";
  const imports = [...ctx.imports].sort();
  const jsx = !body ? "null" : `(\n    <>\n${indent(body, "      ")}\n    </>\n  )`;
  const importUi = imports.length ? `${importLine(imports, "@shelveslabs/ui")}\n` : "";
  const content = `${HEADER(project, studio)}${importUi}import type { ScreenProps } from "../state.ts";

/** ${commentText(screen.name)}, drawn on ${SURFACE_WORDS[screen.surface]}. */
export function ${component}(${params}: ScreenProps) {
  return ${jsx};
}
`;
  return {
    path: `src/screens/${component}.tsx`,
    content,
  };
}

function stateFile(project: StudioProject, studio: string): ExportFile {
  const entries = Object.entries(project.state);
  const fields = entries.map(([key, value]) => `  ${key}: ${typeof value.initial};`).join("\n");
  const initial = entries
    .map(([key, value]) => `  ${key}: ${literalCode(value.initial)},`)
    .join("\n");
  const screens = project.screens.map((s) => JSON.stringify(s.id)).join(" | ");
  return {
    path: "src/state.ts",
    content: `${HEADER(project, studio)}import type { ScreenData } from "./test-data.ts";

/** The values the screens change as the user acts. */
export ${entries.length ? `interface State {\n${fields}\n}` : "type State = Record<never, never>;"}

export const initialState: State = ${entries.length ? `{\n${initial}\n}` : "{}"};

export type ScreenId = ${screens};

/** What every screen gets: the data it draws, the state, and the ways to change them. */
export interface ScreenProps {
  data: ScreenData;
  state: State;
  set: <K extends keyof State>(key: K, value: State[K]) => void;
  go: (screen: ScreenId) => void;
}
`,
  };
}

function testDataFile(project: StudioProject, studio: string): ExportFile {
  const fields = testDataFields(project);
  return {
    path: "src/test-data.ts",
    content: `${HEADER(project, studio)}
/** The shape of the data the screens draw. */
export ${fields ? `interface ScreenData {\n${fields}\n}` : "type ScreenData = Record<never, never>;"}

// TEST DATA. These values were made up in the Studio so that the screens have something to draw.
// They are not real. Pass your own data to <App data={...} /> instead: any value of the same shape.
export const testData: ScreenData = ${JSON.stringify(project.testData, null, 2)};
`,
  };
}

const FRAME_LINES = Object.entries(SURFACE_FRAME)
  .map(
    ([surface, { library, width }]) => `  ${surface}: { library: "${library}", width: ${width} },`,
  )
  .join("\n");

function appFile(project: StudioProject, studio: string): ExportFile {
  const screens = project.screens;
  const components = screenComponents(screens);
  const imports = screens
    .map(({ id }) => `import { ${components[id]} } from "./screens/${components[id]}.tsx";`)
    .join("\n");
  const surfaces = screens.map((s) => `  ${s.id}: ${JSON.stringify(s.surface)},`).join("\n");
  const draws = screens
    .map(
      (s) => `        {screen === ${JSON.stringify(s.id)} && <${components[s.id]} {...props} />}`,
    )
    .join("\n");
  const { density, look, input } = project.display;
  return {
    path: "src/App.tsx",
    content: `${HEADER(project, studio)}import { ShProvider } from "@shelveslabs/ui";
import { useState } from "react";
${imports}
import { initialState, type ScreenId, type ScreenProps, type State } from "./state.ts";
import type { ScreenData } from "./test-data.ts";

/** Where each screen is drawn. */
const SURFACE = {
${surfaces}
} as const;

/** The library surface and the Steam Deck width of each kind of screen, for this preview. */
const FRAME = {
${FRAME_LINES}
} as const;

/**
 * The screens, one at a time, with the state they share. In a plugin, the host places the
 * screens itself; the frame around them here only shows each one at its size on the Deck.
 */
export function App({ data }: { data: ScreenData }) {
  const [screen, go] = useState<ScreenId>(${JSON.stringify(project.start)});
  const [state, setState] = useState<State>(initialState);
  const set: ScreenProps["set"] = (key, value) => setState((current) => ({ ...current, [key]: value }));
  const props: ScreenProps = { data, state, set, go };
  const frame = FRAME[SURFACE[screen]];
  return (
    <div className="preview-frame" data-surface={SURFACE[screen]} style={{ width: frame.width }}>
      <ShProvider pluginId=${JSON.stringify(slug(project.name))} surface={frame.library} density=${JSON.stringify(density)} look=${JSON.stringify(look)}${input === "pointer" ? ' input="pointer"' : ""}>
${draws}
      </ShProvider>
    </div>
  );
}
`,
  };
}

const PREVIEW_CSS = `/* Only for this preview: the background of each surface, from the library's own tokens. */
html { color-scheme: dark; }
body { margin: 0; padding: 24px; background: #0c0f14; font-family: "Motiva Sans", Arial, Helvetica, sans-serif; }
.preview-frame { overflow: hidden; border-radius: 6px; background: var(--sh-page-gradient); }
.preview-frame:is([data-surface="qam"], [data-surface="sidecar"]) { background: var(--sh-qam-bg); }
.preview-frame[data-surface="modal"] { padding: 24px; background: rgba(0, 0, 0, 0.7); }
`;

/** The project's colors, as the library's guide sets a token for one plugin. */
function themeFile(project: StudioProject): ExportFile[] {
  const tokens = Object.entries(project.tokens ?? {}).filter(([name, value]) =>
    tokenFits(name, value),
  );
  if (!tokens.length) return [];
  const lines = tokens.map(([name, value]) => `  ${name}: ${value};`).join("\n");
  const content = `/* The colors of this plugin. A theme or a host can still set its own over them. */\n:where([data-sh-plugin="${slug(project.name)}"]) {\n${lines}\n}\n`;
  return [{ path: "src/theme.css", content }];
}

export function exportProject(project: StudioProject, versions: ExportVersions): ExportFile[] {
  const theme = themeFile(project);
  const name = slug(project.name);
  const studio = versions.studio;
  const packageJson = {
    name,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: { dev: "vite", build: "tsc --noEmit && vite build", typecheck: "tsc --noEmit" },
    dependencies: {
      "@shelveslabs/ui": project.ui,
      react: versions.react,
      "react-dom": versions.reactDom,
    },
    devDependencies: {
      "@types/react": versions.typesReact,
      "@types/react-dom": versions.typesReactDom,
      "@vitejs/plugin-react": versions.vitePluginReact,
      typescript: versions.typescript,
      vite: versions.vite,
    },
  };
  const tsconfig = {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "Bundler",
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      jsx: "react-jsx",
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      isolatedModules: true,
      allowImportingTsExtensions: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      types: ["vite/client"],
    },
    include: ["src"],
  };
  const readme = `# ${project.name}

Made with Shelves Labs UI Studio ${studio}, from revision ${project.revision} of the project. It is a
plain React and TypeScript app on [@shelveslabs/ui](https://www.npmjs.com/package/@shelveslabs/ui)
${project.ui}; the Studio is not needed to build, run or change it.

\`\`\`sh
npm install
npm run dev      # the screens in the browser
npm run build    # type check and build
\`\`\`

## What is where

| File | What it has |
|---|---|
| \`src/screens/\` | One component per screen, drawn with the library's components |
| \`src/state.ts\` | The values the screens change, their first values, and the props every screen gets |
| \`src/test-data.ts\` | **Test data, made up in the Studio.** Replace it with your own source |
| \`src/App.tsx\` | Shows one screen at a time at its size on the Steam Deck, with the shared state |
${theme.length ? "| `src/theme.css` | The library's color tokens the project sets |\n" : ""}| \`src/main.tsx\`, \`src/preview.css\` | This preview page; a plugin's host does this part itself |

The screens take their data as a prop (\`<App data={...} />\`), so real data replaces the test data
without changing them. Nothing here talks to Steam, a host or a backend.
`;
  const main = `${HEADER(project, studio)}import "@shelveslabs/ui/tokens.css";
import "@shelveslabs/ui/base.css";
${theme.length ? 'import "./theme.css";\n' : ""}import "./preview.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { testData } from "./test-data.ts";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App data={testData} />
    </StrictMode>,
  );
}
`;
  return [
    { path: "package.json", content: `${JSON.stringify(packageJson, null, 2)}\n` },
    { path: "tsconfig.json", content: `${JSON.stringify(tsconfig, null, 2)}\n` },
    {
      path: "vite.config.ts",
      content: `import react from "@vitejs/plugin-react";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ base: "./", plugins: [react()] });\n`,
    },
    {
      path: "index.html",
      content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="color-scheme" content="dark" />\n    <title>${project.name.replace(/[<>&"]/g, "")}</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
    },
    { path: "README.md", content: readme },
    { path: "src/main.tsx", content: main },
    { path: "src/preview.css", content: PREVIEW_CSS },
    ...theme,
    appFile(project, studio),
    stateFile(project, studio),
    testDataFile(project, studio),
    ...project.screens.map((screen) => screenFile(screen, project, studio)),
  ];
}
