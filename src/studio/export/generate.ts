// Writes a project as a small React and TypeScript app that uses @shelveslabs/ui and nothing of
// the Studio: one file per screen, the state and the test data in files of their own, and a
// package.json with every dependency pinned. The code is meant to be read and changed by hand.
import { catalogEntry } from "../catalog/catalog.ts";
import { isRecord, pathCode, resolve } from "../model/paths.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import type { ExportVersions } from "./versions.ts";
import type {
  Action,
  Condition,
  Literal,
  PropValue,
  Screen,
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
  modal: { library: "modal", width: 854 },
} as const;

export function slug(name: string): string {
  const out = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return out || "studio-project";
}

/** `Main`, `GameDetails`: the component name of a screen. */
export function screenComponent(screen: Screen): string {
  const words = `${screen.name} ${screen.id}`.match(/[A-Za-z0-9]+/g) ?? [];
  const fromName = (screen.name.match(/[A-Za-z0-9]+/g) ?? [])
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join("");
  const name = /^[A-Za-z]/.test(fromName) ? fromName : `Screen${words.join("")}`;
  return `${name}Screen`;
}

const SIMPLE_TEXT = /^[^"{}<>\n\\&]*$/;

function literalCode(value: Literal | undefined): string {
  return JSON.stringify(value ?? null);
}

/** A value as people write it in TypeScript: `{ value: "list", label: "List" }`. */
function objectCode(value: Literal): string {
  if (value === null || typeof value !== "object") return literalCode(value);
  if (Array.isArray(value)) return `[${(value as readonly Literal[]).map(objectCode).join(", ")}]`;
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
  modal: "a dialog",
} as const;

interface Ctx {
  project: StudioProject;
  /** Names of the repeat items in scope. */
  items: string[];
  /** A sample item for each name, from the test data, to choose the right checks. */
  samples: Record<string, Literal>;
  imports: Set<string>;
  uses: Set<"data" | "state" | "set" | "go">;
}

function sample(path: string, ctx: Ctx): Literal | undefined {
  return resolve(path, { data: ctx.project.testData, items: ctx.samples });
}

/** The expression that reads a data path, noting that the screen reads `data`. */
function dataCode(path: string, ctx: Ctx): string {
  const code = pathCode(path, ctx.items);
  if (code.startsWith("data")) ctx.uses.add("data");
  return code;
}

function stateCode(key: string, ctx: Ctx): string {
  ctx.uses.add("state");
  return `state.${key}`;
}

function readCode(value: PropValue, ctx: Ctx): string {
  if ("lit" in value) return objectCode(value.lit);
  if ("data" in value) return dataCode(value.data, ctx);
  if ("state" in value) return stateCode(value.state, ctx);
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

/** What a condition reads, as code, and an example of its value to pick the right check. */
function conditionSource(condition: Condition, ctx: Ctx): { expr: string; example?: Literal } {
  const { source } = condition;
  if ("state" in source) {
    return {
      expr: stateCode(source.state, ctx),
      example: ctx.project.state[source.state]?.initial,
    };
  }
  return { expr: dataCode(source.data, ctx), example: sample(source.data, ctx) };
}

/** The checks for a value that is not a list: a text is empty when "", others when missing. */
const PLAIN_TESTS: Record<
  Condition["test"],
  (expr: string, text: boolean, value: string) => string
> = {
  truthy: (e) => `Boolean(${e})`,
  falsy: (e) => `!${e}`,
  empty: (e, text) => (text ? `${e} === ""` : `${e} == null`),
  "not-empty": (e, text) => (text ? `${e} !== ""` : `${e} != null`),
  equals: (e, _text, value) => `${e} === ${value}`,
};

const LIST_TESTS: Partial<Record<Condition["test"], (expr: string) => string>> = {
  truthy: (e) => `${e}.length > 0`,
  falsy: (e) => `${e}.length === 0`,
  empty: (e) => `${e}.length === 0`,
  "not-empty": (e) => `${e}.length > 0`,
};

/** A switch is tested as it is. */
const BOOLEAN_TESTS: Partial<Record<Condition["test"], (expr: string) => string>> = {
  truthy: (e) => e,
  falsy: (e) => `!${e}`,
};

/** The checks that a list or a switch takes in place of the plain ones. */
function specialTest(example: Literal | undefined, test: Condition["test"]) {
  if (Array.isArray(example)) return LIST_TESTS[test];
  return typeof example === "boolean" ? BOOLEAN_TESTS[test] : undefined;
}

function conditionCode(condition: Condition, ctx: Ctx): string {
  const { expr, example } = conditionSource(condition, ctx);
  const special = specialTest(example, condition.test);
  if (special) return special(expr);
  const text = typeof example === "string";
  return PLAIN_TESTS[condition.test](expr, text, literalCode(condition.value));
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
  return attribute(name, readCode(value, ctx), raw);
}

function attributeFor(name: string, spec: Spec, node: StudioNode, ctx: Ctx): string | undefined {
  if (spec.kind === "event" || spec.kind === "value-event")
    return eventAttribute(name, spec, node, ctx);
  if (spec.kind === "action") return buttonAttribute(name, node, ctx);
  return valueAttribute(name, spec, node, ctx);
}

/** The text a `children` prop gives, as JSX children. */
function textChildren(node: StudioNode, ctx: Ctx): string | undefined {
  const value = node.props.children;
  if (!value) return undefined;
  const raw = "lit" in value ? value.lit : undefined;
  if (typeof raw === "string" && SIMPLE_TEXT.test(raw)) return raw;
  return `{${readCode(value, ctx)}}`;
}

/** The nodes of the main slot as children, and the other slots as props. */
function slotCode(entry: CatalogEntry, node: StudioNode, ctx: Ctx) {
  const filled = entry.slots.filter((slot) => (node.slots[slot.name] ?? []).length > 0);
  const code = (name: string) => nodesCode(node.slots[name] ?? [], ctx);
  const main = filled.find((slot) => slot.name === "children");
  const props = filled
    .filter((slot) => slot.name !== "children")
    .map((slot) => `${slot.name}={\n  <>\n${indent(code(slot.name), "    ")}\n  </>\n}`);
  return { children: main ? code(main.name) : undefined, props };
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
  const text = "children" in entry.props ? textChildren(node, ctx) : undefined;
  const slots = slotCode(entry, node, ctx);
  const children = slots.children ?? text;
  const open = openTag(entry.name, attrs, slots.props);
  return closeElement(open, entry.name, children, slots.children === undefined);
}

/** The scope under a repeat: its item's name, with the first item of the test data as sample. */
function repeatScope(repeat: NonNullable<StudioNode["repeat"]>, ctx: Ctx) {
  const items = sample(repeat.data, ctx);
  const first = Array.isArray(items) ? (items as readonly Literal[])[0] : undefined;
  const inner: Ctx = {
    ...ctx,
    items: [...ctx.items, repeat.as],
    samples: { ...ctx.samples, [repeat.as]: first ?? null },
  };
  return { inner, hasId: isRecord(first) && "id" in first };
}

/** A repeated node: once for each item of its list, keyed by the item's id when it has one. */
function repeatCode(node: StudioNode, repeat: NonNullable<StudioNode["repeat"]>, ctx: Ctx): string {
  const list = dataCode(repeat.data, ctx);
  const { inner, hasId } = repeatScope(repeat, ctx);
  const { as } = repeat;
  const params = hasId ? `(${as})` : `(${as}, index)`;
  const element = elementCode(node, inner, hasId ? `${as}.id` : "index");
  if (!node.when) return `{${list}.map(${params} => (\n${indent(element, "  ")}\n))}`;
  const test = conditionCode(node.when, inner);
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

const HEADER = (project: StudioProject, studio: string) =>
  `// Made with Shelves Labs UI Studio ${studio} from the project "${project.name}" (revision ${project.revision}).\n// It is plain code: change it as you like. The Studio is not needed to build or run it.\n`;

export function screenFile(screen: Screen, project: StudioProject, studio: string): ExportFile {
  const ctx: Ctx = { project, items: [], samples: {}, imports: new Set(), uses: new Set() };
  const body = screen.nodes.length ? nodesCode(screen.nodes, ctx) : "";
  const component = screenComponent(screen);
  const used = (["data", "state", "set", "go"] as const).filter((u) => ctx.uses.has(u));
  const params = used.length ? `{ ${used.join(", ")} }` : "_props";
  const imports = [...ctx.imports].sort();
  const jsx = !body ? "null" : `(\n    <>\n${indent(body, "      ")}\n    </>\n  )`;
  const importUi = imports.length ? `${importLine(imports, "@shelveslabs/ui")}\n` : "";
  const content = `${HEADER(project, studio)}${importUi}import type { ScreenProps } from "../state.ts";

/** ${screen.name}, drawn on ${SURFACE_WORDS[screen.surface]}. */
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
  return {
    path: "src/test-data.ts",
    content: `${HEADER(project, studio)}
// TEST DATA. These values were made up in the Studio so that the screens have something to draw.
// They are not real. Pass your own data to <App data={...} /> instead: any value of the same shape.
export const testData = ${JSON.stringify(project.testData, null, 2)};

/** The shape of the data the screens draw. */
export type ScreenData = typeof testData;
`,
  };
}

function appFile(project: StudioProject, studio: string): ExportFile {
  const screens = project.screens;
  const imports = screens
    .map((s) => `import { ${screenComponent(s)} } from "./screens/${screenComponent(s)}.tsx";`)
    .join("\n");
  const surfaces = screens.map((s) => `  ${s.id}: ${JSON.stringify(s.surface)},`).join("\n");
  const draws = screens
    .map(
      (s) => `        {screen === ${JSON.stringify(s.id)} && <${screenComponent(s)} {...props} />}`,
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
  qam: { library: "qam", width: 300 },
  sidecar: { library: "sidecar", width: 506 },
  page: { library: "page", width: 566 },
  screen: { library: "page", width: 854 },
  modal: { library: "modal", width: 854 },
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

export function exportProject(project: StudioProject, versions: ExportVersions): ExportFile[] {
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
| \`src/main.tsx\`, \`src/preview.css\` | This preview page; a plugin's host does this part itself |

The screens take their data as a prop (\`<App data={...} />\`), so real data replaces the test data
without changing them. Nothing here talks to Steam, a host or a backend.
`;
  const main = `${HEADER(project, studio)}import "@shelveslabs/ui/tokens.css";
import "@shelveslabs/ui/base.css";
import "./preview.css";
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
    appFile(project, studio),
    stateFile(project, studio),
    testDataFile(project, studio),
    ...project.screens.map((screen) => screenFile(screen, project, studio)),
  ];
}
