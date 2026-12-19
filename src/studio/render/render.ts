// Draws a screen's nodes with the library's own components, from the project and the current
// state. The canvas uses it in both modes; the export writes the same thing as code.
import { ShIcon } from "@shelveslabs/ui";
import { createElement, Fragment, type ReactNode } from "react";
import { catalogEntry } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import { resolve, type Scope } from "../model/paths.ts";
import type {
  Action,
  Condition,
  Literal,
  PropValue,
  Repeat,
  StudioNode,
  StudioProject,
} from "../model/project.ts";

export type StateValues = Record<string, string | number | boolean>;

export interface RenderContext {
  project: StudioProject;
  state: StateValues;
  /** Runs an event's actions, with the value the event reported, if any. */
  run: (actions: readonly Action[], value?: unknown) => void;
  /** Wraps each drawn node, for the editor to find it; absent in plain preview. */
  wrap?: (node: StudioNode, drawn: ReactNode, key: string) => ReactNode;
}

const noop = () => undefined;

export function initialState(project: StudioProject): StateValues {
  return Object.fromEntries(
    Object.entries(project.state).map(([key, value]) => [key, value.initial]),
  );
}

/** What one action does to the state, and the screen it goes to, if it goes to one. */
function applyOne(
  state: StateValues,
  action: Action,
  value: unknown,
): { state: StateValues; screen?: string } {
  if (action.do === "go") return { state, screen: action.screen };
  const next = {
    set: () => (action.do === "set" ? action.value : undefined),
    "set-from-event": () => value,
    toggle: () => !state[action.state],
  }[action.do]();
  return { state: { ...state, [action.state]: next as string | number | boolean } };
}

/** The state after `actions` ran; `go` actions answer the screen to show. */
export function applyActions(
  state: StateValues,
  actions: readonly Action[],
  value: unknown,
): { state: StateValues; screen?: string } {
  return actions.reduce<{ state: StateValues; screen?: string }>(
    (current, action) => {
      const result = applyOne(current.state, action, value);
      return { state: result.state, screen: result.screen ?? current.screen };
    },
    { state },
  );
}

export function readValue(value: PropValue, scope: Scope, state: StateValues): unknown {
  if ("lit" in value) return value.lit;
  if ("data" in value) return resolve(value.data, scope);
  if ("state" in value) return state[value.state];
  return createElement(ShIcon, { name: value.icon as Parameters<typeof ShIcon>[0]["name"] });
}

const isEmptyList = (value: unknown) => Array.isArray(value) && value.length === 0;
const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || isEmptyList(value);

const TESTS: Record<Condition["test"], (value: unknown, expected: unknown) => boolean> = {
  truthy: (value) => Boolean(value) && !isEmptyList(value),
  falsy: (value) => !value || isEmptyList(value),
  empty: (value) => isEmpty(value),
  "not-empty": (value) => !isEmpty(value),
  equals: (value, expected) => value === expected,
};

export function holds(condition: Condition, scope: Scope, state: StateValues): boolean {
  const { source } = condition;
  const value = "state" in source ? state[source.state] : resolve(source.data, scope);
  return TESTS[condition.test](value, condition.value);
}

/** What a required prop gets while the project leaves it empty, so the piece still draws. */
const FALLBACK: Partial<Record<string, unknown>> = {
  text: "",
  number: 0,
  bool: false,
  options: [],
};

type Spec = CatalogEntry["props"][string];

/** An event prop: it runs the node's actions, or nothing when a required one has none. */
function eventProp(name: string, spec: Spec, node: StudioNode, ctx: RenderContext): unknown {
  const actions = node.events[name];
  if (!actions) return spec.required ? noop : undefined;
  const withValue = spec.kind === "value-event";
  return (value?: unknown) => ctx.run(actions, withValue ? value : undefined);
}

/** A button prop, such as an empty state's action. */
function buttonProp(name: string, node: StudioNode, ctx: RenderContext): unknown {
  const button = node.actions?.[name];
  return button && { label: button.label, onActivate: () => ctx.run(button.run) };
}

/** A prop read from the project, the test data or the state. */
function valueProp(name: string, spec: Spec, node: StudioNode, scope: Scope, state: StateValues) {
  const source = node.props[name];
  const value = source ? readValue(source, scope, state) : undefined;
  return value === undefined && spec.required ? FALLBACK[spec.kind] : value;
}

function propValue(name: string, spec: Spec, node: StudioNode, scope: Scope, ctx: RenderContext) {
  if (spec.kind === "event" || spec.kind === "value-event") return eventProp(name, spec, node, ctx);
  if (spec.kind === "action") return buttonProp(name, node, ctx);
  return valueProp(name, spec, node, scope, ctx.state);
}

function propsFor(
  entry: CatalogEntry,
  node: StudioNode,
  scope: Scope,
  ctx: RenderContext,
): Record<string, unknown> {
  const props: Record<string, unknown> = Object.fromEntries(
    Object.entries(entry.props)
      .map(([name, spec]) => [name, propValue(name, spec, node, scope, ctx)] as const)
      .filter(([, value]) => value !== undefined),
  );
  if (entry.uniqueId) props[entry.uniqueId] = node.id;
  return props;
}

/** The node's slots drawn, as the props that take them. */
function slotProps(entry: CatalogEntry, node: StudioNode, scope: Scope, ctx: RenderContext) {
  const filled = entry.slots.filter((slot) => (node.slots[slot.name] ?? []).length > 0);
  return Object.fromEntries(
    filled.map((slot) => [slot.name, drawNodes(node.slots[slot.name] ?? [], scope, ctx)]),
  );
}

function drawOne(node: StudioNode, scope: Scope, ctx: RenderContext, key: string): ReactNode {
  const entry = catalogEntry(node.type);
  if (!entry || (node.when && !holds(node.when, scope, ctx.state))) return null;
  const props = { ...propsFor(entry, node, scope, ctx), ...slotProps(entry, node, scope, ctx) };
  const Component = entry.component;
  const drawn = createElement(Component, { ...props, key });
  return ctx.wrap ? ctx.wrap(node, drawn, key) : drawn;
}

/** A repeated node, once for each item of its list, each with the item in its scope. */
function drawRepeat(node: StudioNode, repeat: Repeat, scope: Scope, ctx: RenderContext): ReactNode {
  const list = resolve(repeat.data, scope);
  if (!Array.isArray(list)) return null;
  const items = (list as readonly Literal[]).map((item, index) => {
    const inner = { ...scope, items: { ...scope.items, [repeat.as]: item } };
    return drawOne(node, inner, ctx, `${node.id}-${index}`);
  });
  return createElement(Fragment, { key: node.id }, items);
}

/** The nodes drawn in order, each repeated node once per item of its list. */
export function drawNodes(
  nodes: readonly StudioNode[],
  scope: Scope,
  ctx: RenderContext,
): ReactNode {
  return nodes.map((node) =>
    node.repeat ? drawRepeat(node, node.repeat, scope, ctx) : drawOne(node, scope, ctx, node.id),
  );
}

export function drawScreen(screenId: string, ctx: RenderContext): ReactNode {
  const screen = ctx.project.screens.find((s) => s.id === screenId);
  if (!screen) return null;
  return drawNodes(screen.nodes, { data: ctx.project.testData, items: {} }, ctx);
}
