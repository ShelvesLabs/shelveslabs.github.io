// How the catalog describes a component. The types tie every prop the Studio offers to the
// component's published props: a name the component does not take, a value its type does not
// allow, or a kind that does not fit fails the type check, so the catalog cannot drift from the
// package without the build saying so.
import type { JSXElementConstructor, ReactElement, ReactNode } from "react";
import type { ValueType } from "../model/paths.ts";
import type { Action, Literal, PropValue } from "../model/project.ts";

type PropsOf<C> =
  C extends JSXElementConstructor<infer P> ? P : C extends (props: infer Q) => unknown ? Q : never;

/** The type of the value an event reports, as the state that takes it must be. */
type TypeName<V> = unknown extends V
  ? ValueType
  : [V] extends [string]
    ? "string"
    : [V] extends [number]
      ? "number"
      : "boolean";

/** The kinds of editor a prop can have, allowed only where the prop's type takes them. */
type KindFor<T> =
  | (string extends T ? { kind: "text" } : never)
  | (boolean extends T ? { kind: "bool" } : never)
  | (number extends T ? { kind: "number"; min?: number; max?: number; step?: number } : never)
  | ([T] extends [string] ? { kind: "enum"; values: readonly T[] } : never)
  | (ReactElement extends T ? { kind: "icon" } : never)
  | ([T] extends [readonly object[]] ? { kind: "options"; keys: readonly string[] } : never)
  | ([T] extends [() => void] ? { kind: "event" } : never)
  | ([T] extends [(value: never) => void]
      ? { kind: "value-event"; gives: TypeName<Parameters<T>[0]> }
      : never)
  | ([T] extends [{ label: ReactNode; onActivate: () => void }] ? { kind: "action" } : never);

export type PropKind =
  | "text"
  | "bool"
  | "number"
  | "enum"
  | "icon"
  | "options"
  | "event"
  | "value-event"
  | "action";

/** The type of the values a prop of each kind takes from the state or the test data. */
export const VALUE_TYPE: Partial<Record<PropKind, ValueType>> = {
  text: "string",
  number: "number",
  bool: "boolean",
};

interface PropSpecBase {
  /** The prop's name in the inspector. */
  label: string;
  /** Required by the component: the Studio never leaves it empty. */
  required?: boolean;
  /** The event this prop goes with: without it, the component does not take the prop. */
  needs?: string;
}

export type PropSpec<T> = PropSpecBase & KindFor<T>;

export type PropSpecs<P> = { [K in keyof P & string]?: PropSpec<NonNullable<P[K]>> };

/** A prop that takes nodes, edited as a list in the hierarchy. */
export interface SlotSpec<P> {
  name: keyof P & string;
  label: string;
  /** Required by the component: the export passes `null` while nothing is in it. */
  required?: boolean;
}

export type Category = "Structure" | "Rows" | "Controls" | "Feedback" | "Lists and media";

export interface ComponentSpec<C> {
  /** The exported name, as the import writes it. */
  name: string;
  /** The package entry that exports it. */
  entry: "@shelveslabs/ui";
  component: C;
  category: Category;
  /** Holds others, as the structure pieces do: what is added while it is selected goes into it. */
  container?: boolean;
  /** One line on what it is for. */
  summary: string;
  props: PropSpecs<PropsOf<C>>;
  slots?: readonly SlotSpec<PropsOf<C>>[];
  /** Props, events and button props a new node starts with; required props must be here. */
  seed: {
    props?: { [K in keyof PropsOf<C> & string]?: PropValue };
    events?: { [K in keyof PropsOf<C> & string]?: readonly Action[] };
    actions?: { [K in keyof PropsOf<C> & string]?: { label: string; run: readonly Action[] } };
  };
  /**
   * A value prop and the event that reports its change: a new node gets a state value of its own
   * for them, so that it works in interact mode and in the export.
   */
  controlled?: {
    value: keyof PropsOf<C> & string;
    event: keyof PropsOf<C> & string;
    initial: string | number | boolean;
    base: string;
  };
  /** A prop that must be unique on the page, such as a field's `id`: filled from the node's id. */
  uniqueId?: keyof PropsOf<C> & string;
}

/** The catalog entry once its component's type is no longer needed. */
export interface CatalogEntry {
  name: string;
  entry: "@shelveslabs/ui";
  // biome-ignore lint/suspicious/noExplicitAny: the canvas passes props it has checked against the spec.
  component: JSXElementConstructor<any>;
  category: Category;
  container?: boolean;
  summary: string;
  props: Record<
    string,
    PropSpecBase & {
      kind: PropKind;
      values?: readonly string[];
      keys?: readonly string[];
      min?: number;
      max?: number;
      step?: number;
      gives?: ValueType;
    }
  >;
  slots: readonly { name: string; label: string; required?: boolean }[];
  seed: {
    props?: Record<string, PropValue>;
    events?: Record<string, readonly Action[]>;
    actions?: Record<string, { label: string; run: readonly Action[] }>;
  };
  controlled?: { value: string; event: string; initial: string | number | boolean; base: string };
  uniqueId?: string;
}

export function defineComponent<C>(spec: ComponentSpec<C>): CatalogEntry {
  return { ...spec, slots: spec.slots ?? [] } as unknown as CatalogEntry;
}

/** A literal value as a prop's source, for seeds. */
export const lit = (value: Literal): PropValue => ({ lit: value });
