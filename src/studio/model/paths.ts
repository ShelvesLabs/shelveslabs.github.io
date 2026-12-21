// Data paths: `games`, `profile.name`, `games.0.title`, or `game.title` under a repeated node
// that names its item `game`.
import { IDENTIFIER, type Literal } from "./project.ts";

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

/** The keys of the first item of a list, for paths under a repeat (`game.title`). */
export function itemKeys(list: Literal | undefined): string[] {
  if (!Array.isArray(list)) return [];
  const first = (list as readonly Literal[])[0];
  return isRecord(first) ? Object.keys(first) : [];
}
