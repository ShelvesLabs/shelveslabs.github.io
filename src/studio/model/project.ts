// The Studio's project: a declarative description of screens made of library components. The
// canvas draws it and the generator writes code from it; neither keeps anything of its own.

/** The format name written in every saved project. */
export const PROJECT_FORMAT = "shelveslabs-ui-studio/project";
/** The version of the format this Studio writes. Older versions are migrated on open. */
export const PROJECT_VERSION = 2;

/** A plain value a prop can hold: text, a number, a switch, or a list or record of them. */
export type Literal =
  | string
  | number
  | boolean
  | null
  | readonly Literal[]
  | { readonly [key: string]: Literal };

/**
 * Where a prop's value comes from.
 * - `lit`: written in the project.
 * - `data`: a path in the test data, or in the item of a repeated node (`game.title`).
 * - `state`: a value of the screen state, which interactions change.
 * - `icon`: one of the library's built-in icons, for props that take a node.
 */
export type PropValue =
  | { readonly lit: Literal }
  | { readonly data: string }
  | { readonly state: string }
  | { readonly icon: string };

/** What an event does when the canvas, in interact mode, or the exported code runs it. */
export type Action =
  | { readonly do: "set"; readonly state: string; readonly value: Literal }
  | { readonly do: "set-from-event"; readonly state: string }
  | { readonly do: "set-from-data"; readonly state: string; readonly data: string }
  | { readonly do: "toggle"; readonly state: string }
  | { readonly do: "go"; readonly screen: string };

/** A button an `action` prop draws (a banner's or an empty state's), with what it runs. */
export interface ActionProp {
  readonly label: string;
  readonly run: readonly Action[];
}

/** A state key or a data path. */
export type Source = { readonly state: string } | { readonly data: string };

/** When a node is drawn. Without one, always. */
export interface Condition {
  readonly source: Source;
  /** `equals` and `contains` compare as text, `contains` without regard to case. */
  readonly test: "truthy" | "falsy" | "empty" | "not-empty" | "equals" | "contains";
  /** What `equals` and `contains` compare with, when it is written in the project. */
  readonly value?: Literal;
  /** What they compare with when it is read, such as the id of the item the user picked. */
  readonly against?: Source;
}

/** Draws the node once for each item of a list, of the test data or of the item around it. */
export interface Repeat {
  readonly data: string;
  /** The name the item takes in paths under the node (`game` in `game.title`). */
  readonly as: string;
}

export interface StudioNode {
  readonly id: string;
  /** The exported name of a component in the catalog, such as `ShRow`. */
  readonly type: string;
  readonly props: Readonly<Record<string, PropValue>>;
  /** Events by prop name (`onActivate`), each with the actions it runs in order. */
  readonly events: Readonly<Record<string, readonly Action[]>>;
  /** `action` props by name, such as an empty state's button. */
  readonly actions?: Readonly<Record<string, ActionProp>>;
  /** Nodes inside, by slot: `children` for the main content, others such as `actions`. */
  readonly slots: Readonly<Record<string, readonly StudioNode[]>>;
  readonly when?: Condition;
  readonly repeat?: Repeat;
}

/**
 * Where a screen is drawn, at the Steam Deck's sizes as the library's gallery shows them; `wide` is
 * a page on an external display.
 */
export type ScreenSurface = "qam" | "sidecar" | "page" | "screen" | "wide" | "modal";

export interface Screen {
  readonly id: string;
  readonly name: string;
  readonly surface: ScreenSurface;
  readonly nodes: readonly StudioNode[];
}

/** One value of the screen state. Its type follows its initial value. */
export interface StateValue {
  readonly initial: string | number | boolean;
}

export interface StudioProject {
  readonly format: typeof PROJECT_FORMAT;
  readonly version: number;
  /** Bumped on every save, so that two copies of one project can be told apart. */
  readonly revision: number;
  readonly savedAt?: string;
  readonly name: string;
  /** The @shelveslabs/ui version the project was made with; the export pins it. */
  readonly ui: string;
  readonly screens: readonly Screen[];
  readonly start: string;
  readonly state: Readonly<Record<string, StateValue>>;
  /**
   * Made-up values the screens draw from. They are marked as test data in the Studio and in the
   * export, which takes them as a prop that a real source replaces.
   */
  readonly testData: { readonly [key: string]: Literal };
  /** The library's color tokens the project sets, such as `--sh-accent`. */
  readonly tokens?: Readonly<Record<string, string>>;
  /** How the canvas and the export draw: the library's density and look. */
  readonly display: {
    readonly density: "native" | "compact";
    readonly look: "client" | "own";
    readonly input: "gamepad" | "pointer";
  };
}

/** A new id, unique enough within one project. */
export function newId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${random}`;
}

export function emptyNode(type: string, id = newId("n")): StudioNode {
  return { id, type, props: {}, events: {}, slots: {} };
}

/** A project with one empty screen. */
export function blankProject(ui: string, name = "Untitled"): StudioProject {
  return {
    format: PROJECT_FORMAT,
    version: PROJECT_VERSION,
    revision: 0,
    name,
    ui,
    screens: [{ id: "main", name: "Main", surface: "qam", nodes: [] }],
    start: "main",
    state: {},
    testData: {},
    display: { density: "native", look: "client", input: "gamepad" },
  };
}

/** Every node of a list, depth first, with the nodes inside it. */
export function* walk(nodes: readonly StudioNode[]): Generator<StudioNode> {
  for (const node of nodes) {
    yield node;
    for (const slot of Object.values(node.slots)) yield* walk(slot);
  }
}

export function findNode(project: StudioProject, id: string | undefined): StudioNode | undefined {
  const all = project.screens.flatMap((screen) => [...walk(screen.nodes)]);
  return all.find((node) => node.id === id);
}

/** A key that is a valid name in TypeScript code: for state keys and repeat names. */
export const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Names the exported screens use themselves, and the words TypeScript keeps. */
const TAKEN = new Set(
  [
    "data state set go value index",
    "await break case catch class const continue debugger default delete do else enum export",
    "extends false finally for function if implements import in instanceof interface let new null",
    "package private protected public return static super switch this throw true try typeof var",
    "void while with yield",
  ].flatMap((line) => line.split(" ")),
);

/** Whether a repeated item can take the name in the exported code. */
export const itemNameFits = (name: string) => IDENTIFIER.test(name) && !TAKEN.has(name);
