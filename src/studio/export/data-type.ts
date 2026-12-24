// The type of the test data, written out so that the exported screens take any data of the same
// shape. A field some items lack is optional, and what an empty list holds is read from the way
// the screens use its items.
import { VALUE_TYPE } from "../catalog/spec.ts";
import { catalogEntry } from "../catalog/catalog.ts";
import { isRecord, segments, type ValueType } from "../model/paths.ts";
import {
  type Action,
  IDENTIFIER,
  type Literal,
  type StudioNode,
  type StudioProject,
} from "../model/project.ts";

/** How the screens use a value: its own type, its fields, and its items when it is a list. */
interface Use {
  type?: ValueType;
  fields: Record<string, Use>;
  item?: Use;
}

type Uses = Readonly<Record<string, Use>>;

const unused = (): Use => ({ fields: {} });

function itemOf(use: Use): Use {
  use.item ??= unused();
  return use.item;
}

function into(use: Use, part: string): Use {
  if (/^\d+$/.test(part)) return itemOf(use);
  use.fields[part] ??= unused();
  return use.fields[part];
}

/** The use at a path, from the item it starts at or from the test data. */
function reach(path: string, root: Use, items: Uses): Use {
  const [head = "", ...rest] = segments(path);
  return rest.reduce(into, items[head] ?? into(root, head));
}

const takenBy = (actions: readonly Action[], project: StudioProject): [string, ValueType][] =>
  actions.flatMap((action) =>
    action.do === "set-from-data"
      ? [[action.data, typeof project.state[action.state]?.initial as ValueType]]
      : [],
  );

/** The paths a node reads, each with the type it is read as. */
function readsOf(node: StudioNode, project: StudioProject): [string, ValueType][] {
  const specs = catalogEntry(node.type)?.props ?? {};
  const props = Object.entries(node.props).flatMap(([name, value]): [string, ValueType][] => {
    const kind = specs[name]?.kind;
    return "data" in value && kind ? [[value.data, VALUE_TYPE[kind] ?? "string"]] : [];
  });
  const events = Object.values(node.events).flatMap((actions) => takenBy(actions, project));
  const buttons = Object.values(node.actions ?? {}).flatMap(({ run }) => takenBy(run, project));
  const compared = [node.when?.source, node.when?.against].flatMap(
    (source): [string, ValueType][] =>
      source && "data" in source ? [[source.data, "string"]] : [],
  );
  return [...props, ...events, ...buttons, ...compared];
}

function note(node: StudioNode, root: Use, around: Uses, project: StudioProject) {
  const { repeat } = node;
  const items = repeat
    ? { ...around, [repeat.as]: itemOf(reach(repeat.data, root, around)) }
    : around;
  for (const [path, type] of readsOf(node, project)) reach(path, root, items).type ??= type;
  for (const inner of Object.values(node.slots).flat()) note(inner, root, items, project);
}

const fieldName = (key: string) => (IDENTIFIER.test(key) ? key : JSON.stringify(key));

function recordType(fields: string[]): string {
  const line = `{ ${fields.join("; ")} }`;
  if (line.length <= 80 && !line.includes("\n")) return line;
  return `{\n${fields.map((field) => `  ${field.replaceAll("\n", "\n  ")};`).join("\n")}\n}`;
}

const listType = (item: string) => (item.includes(" | ") ? `(${item})[]` : `${item}[]`);

/** The type of a value the test data has no example of. */
function typeOfUse(use: Use | undefined): string {
  if (!use) return "unknown";
  if (use.item) return listType(typeOfUse(use.item));
  const fields = Object.entries(use.fields).map(
    ([key, of]) => `${fieldName(key)}: ${typeOfUse(of)}`,
  );
  return fields.length ? recordType(fields) : (use.type ?? "string");
}

type Example = Literal | undefined;
type RecordValue = { readonly [key: string]: Literal };

function recordsType(records: readonly RecordValue[], use: Use | undefined): string {
  const keys = [...new Set(records.flatMap((record) => Object.keys(record)))];
  const fields = keys.map((key) => {
    const optional = records.some((record) => !(key in record)) ? "?" : "";
    const examples = records.map((record) => record[key]);
    return `${fieldName(key)}${optional}: ${typeOf(examples, use?.fields[key])}`;
  });
  return fields.length ? recordType(fields) : "Record<string, never>";
}

/** The type that covers every example, and the use when there is none. */
function typeOf(examples: readonly Example[], use: Use | undefined): string {
  const lists = examples.filter((value) => Array.isArray(value)) as (readonly Literal[])[];
  const records = examples.filter((value) => isRecord(value));
  const plain = examples.filter((value) => value !== null && typeof value !== "object");
  const given = plain.filter((value) => value !== undefined).map((value) => typeof value);
  const parts = new Set<string>(given);
  if (lists.length) parts.add(listType(typeOf(lists.flat(), use?.item)));
  if (records.length) parts.add(recordsType(records, use));
  if (parts.size === 0) parts.add(typeOfUse(use));
  if (examples.includes(null)) parts.add("null");
  return [...parts].join(" | ");
}

/** The fields of the project's test data, as the lines of an interface. */
export function testDataFields(project: StudioProject): string {
  const root = unused();
  for (const node of project.screens.flatMap((screen) => screen.nodes))
    note(node, root, {}, project);
  return Object.entries(project.testData)
    .map(
      ([key, value]) => `  ${key}: ${typeOf([value], root.fields[key]).replaceAll("\n", "\n  ")};`,
    )
    .join("\n");
}
