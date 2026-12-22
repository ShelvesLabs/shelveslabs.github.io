// Data paths: `games`, `profile.name`, `games.0.title`, or `game.title` under a repeated node
// that names its item `game`.
import { IDENTIFIER, type Literal, type Repeat, type StudioNode } from "./project.ts";

export function segments(path: string): string[] {
  return path.split(".").filter((part) => part.length > 0);
}

/** The values a path can start from: the test data, and the items of the repeats around it. */
export interface Scope {
  data: { readonly [key: string]: Literal };
  items: Readonly<Record<string, Literal>>;
}

/** A record, as opposed to a list or a plain value. */
export function isRecord(value: Literal | undefined): value is { readonly [key: string]: Literal } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** One step down a path: a list's item by its index, or a record's field. */
function step(value: Literal | undefined, part: string): Literal | undefined {
  if (Array.isArray(value)) return (value as readonly Literal[])[Number(part)];
  return isRecord(value) ? value[part] : undefined;
}

/** The value at `path`, or `undefined` when part of it is missing. */
export function resolve(path: string, scope: Scope): Literal | undefined {
  const [head, ...rest] = segments(path);
  if (head === undefined) return undefined;
  const start = head in scope.items ? scope.items[head] : scope.data[head];
  return rest.reduce<Literal | undefined>(step, start);
}

function access(part: string): string {
  if (/^\d+$/.test(part)) return `[${part}]`;
  return IDENTIFIER.test(part) ? `.${part}` : `[${JSON.stringify(part)}]`;
}

/**
 * The expression that reads `path` in the exported code: from an item name in `items`, or from
 * `data`.
 */
export function pathCode(path: string, items: readonly string[]): string {
  const [head, ...rest] = segments(path);
  if (head === undefined) return "undefined";
  const start = items.includes(head) ? head : `data${access(head)}`;
  return start + rest.map(access).join("");
}

/** Every path in the test data that leads to a value, for the inspector's choice. */
export function listPaths(data: { readonly [key: string]: Literal }, depth = 3): string[] {
  const visit = (value: Literal, path: string, level: number): string[] => {
    if (level >= depth || !isRecord(value)) return [path];
    const inner = Object.entries(value).flatMap(([key, v]) =>
      visit(v, `${path}.${key}`, level + 1),
    );
    return [path, ...inner];
  };
  return Object.entries(data).flatMap(([key, value]) => visit(value, key, 1));
}

/** The paths an item gives under its name: `game`, `game.title`, `game.stats.hours`. */
export function itemPaths(as: string, values: readonly Literal[]): string[] {
  return [...new Set([as, ...values.flatMap((value) => listPaths({ [as]: value }))])];
}

/** The items a node can read by name, each with every value it takes in the test data. */
export type Items = Readonly<Record<string, readonly Literal[]>>;

/** Every value `path` has over the items it can start from; `undefined` where an item lacks it. */
export function valuesAt(
  path: string,
  data: Scope["data"],
  items: Items,
): readonly (Literal | undefined)[] {
  const head = segments(path)[0] ?? "";
  const starts = items[head];
  if (!starts) return [resolve(path, { data, items: {} })];
  return starts.map((item) => resolve(path, { data, items: { [head]: item } }));
}

/** The items in scope under a repeat over the list at `path`, named `as`. */
export function itemsUnder(items: Items, repeat: Repeat, data: Scope["data"]): Items {
  const lists = valuesAt(repeat.data, data, items);
  const inner = lists.flatMap((list) => (Array.isArray(list) ? (list as Literal[]) : []));
  return { ...items, [repeat.as]: inner };
}

/** Every node with the items it can read, its own repeat's included, depth first. */
export function* walkWithItems(
  nodes: readonly StudioNode[],
  data: Scope["data"],
  around: Items = {},
): Generator<{ node: StudioNode; items: Items; around: Items }> {
  for (const node of nodes) {
    const items = node.repeat ? itemsUnder(around, node.repeat, data) : around;
    yield { node, items, around };
    for (const slot of Object.values(node.slots)) yield* walkWithItems(slot, data, items);
  }
}

export type ValueType = "string" | "number" | "boolean";

const CONVERT: Record<ValueType, (value: Literal) => Literal> = {
  string: String,
  number: (value) => Number(value) || 0,
  boolean: Boolean,
};

/** What a value of each type starts as, and what stands in for a missing one. */
export const EMPTY_VALUE: Record<ValueType, string | number | boolean> = {
  string: "",
  number: 0,
  boolean: false,
};

/** The value as `type`, as the export converts it; a missing one stays missing. */
export function asType(value: Literal | undefined, type: ValueType): Literal | undefined {
  if (value === undefined || value === null) return undefined;
  return typeof value === type ? value : CONVERT[type](value);
}
