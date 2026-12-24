// One prop of the selected node: where its value comes from (written here, the test data or the
// state) and the value itself.
import type { ReactNode } from "react";
import { catalogEntry, ICONS } from "../../catalog/catalog.ts";
import { VALUE_TYPE } from "../../catalog/spec.ts";
import type { Items } from "../../model/paths.ts";
import { updateNode } from "../../model/edit.ts";
import type { PropValue, StudioNode, StudioProject } from "../../model/project.ts";
import { startAmong } from "../../model/state.ts";
import { Segments } from "../Segments.tsx";
import type { Studio } from "../store.ts";
import { Field, LiteralEditor, type Spec } from "./fields.tsx";
import { firstPath, itemsOf, pathsIn, sampleAt, stateKeysOf } from "./scope.ts";

type Source = "lit" | "data" | "state" | "icon";

function sourceOf(value: PropValue | undefined): Source | undefined {
  return value ? (["lit", "data", "state", "icon"] as const).find((k) => k in value) : undefined;
}

function sourcesFor(spec: Spec): { id: Source; label: string }[] {
  const first =
    spec.kind === "icon"
      ? { id: "icon" as const, label: "Icon" }
      : { id: "lit" as const, label: "Value" };
  const data =
    spec.kind === "enum" || spec.kind === "icon"
      ? []
      : [{ id: "data" as const, label: "Test data" }];
  const state = VALUE_TYPE[spec.kind] ? [{ id: "state" as const, label: "State" }] : [];
  return [first, ...data, ...state];
}

interface EditorProps {
  spec: Spec;
  value: PropValue | undefined;
  set: (next: PropValue | undefined) => void;
  project: StudioProject;
  items: Items;
  paths: string[];
  stateKeys: string[];
}

function IconEditor({ spec, value, set }: EditorProps) {
  const icon = value && "icon" in value ? value.icon : "";
  return (
    <select
      className="st-input"
      aria-label={spec.label}
      value={icon}
      onChange={(e) => set(e.target.value ? { icon: e.target.value } : undefined)}
    >
      <option value="">(none)</option>
      {ICONS.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}

/** A warning when a prop reads a path that holds something it cannot show as it is. */
function mismatchOf(spec: Spec, path: string, { project, items }: EditorProps): string | undefined {
  const sample = sampleAt(project, path, items);
  const holds = Array.isArray(sample) ? "list" : typeof sample;
  if (sample === undefined || !UNFIT[spec.kind]?.includes(holds)) return undefined;
  return `This path holds a ${holds === "object" ? "record" : holds}; the prop takes ${TAKES[spec.kind]}.`;
}

const UNFIT: Partial<Record<string, readonly string[]>> = {
  text: ["list", "object"],
  number: ["string", "boolean", "list", "object"],
  options: ["string", "number", "boolean", "object"],
};
const TAKES: Partial<Record<string, string>> = {
  text: "text",
  number: "a number",
  options: "a list",
};

function DataEditor(props: EditorProps) {
  const { spec, value, set, paths } = props;
  const path = value && "data" in value ? value.data : "";
  const mismatch = mismatchOf(spec, path, props);
  return (
    <>
      <select
        className="st-input"
        aria-label={`${spec.label}: test data path`}
        value={path}
        onChange={(e) => set({ data: e.target.value })}
      >
        {!paths.includes(path) && <option value={path}>{path || "Choose a path"}</option>}
        {paths.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      {mismatch && <p className="st-warn">{mismatch}</p>}
    </>
  );
}

const TYPE_WORDS = { string: "text", number: "number", boolean: "on or off" } as const;

function StateEditor({ spec, value, set, stateKeys }: EditorProps) {
  if (!stateKeys.length) {
    return (
      <p className="st-hint">
        No {TYPE_WORDS[VALUE_TYPE[spec.kind] ?? "string"]} state yet. Add one on the Data tab.
      </p>
    );
  }
  const key = value && "state" in value ? value.state : "";
  return (
    <select
      className="st-input"
      aria-label={`${spec.label}: state`}
      value={key}
      onChange={(e) => set({ state: e.target.value })}
    >
      {stateKeys.map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </select>
  );
}

function WrittenEditor({ spec, value, set }: EditorProps) {
  const written = value && "lit" in value ? value.lit : undefined;
  return (
    <LiteralEditor
      spec={spec}
      value={written}
      onChange={(v) => set(v === undefined ? undefined : { lit: v })}
    />
  );
}

const EDITORS: Record<Source, (props: EditorProps) => ReactNode> = {
  icon: IconEditor,
  data: DataEditor,
  state: StateEditor,
  lit: WrittenEditor,
};

/** The value a prop takes when it starts reading from another source. */
function startOf(
  source: Source,
  spec: Spec,
  path: string,
  stateKeys: string[],
): PropValue | undefined {
  const starts: Record<Source, () => PropValue | undefined> = {
    data: () => ({ data: path }),
    state: () => (stateKeys[0] ? { state: stateKeys[0] } : undefined),
    lit: () => (spec.kind === "options" ? { lit: [] } : undefined),
    icon: () => undefined,
  };
  return starts[source]();
}

/** The values a list of options offers, and the state that holds the chosen one. */
function choiceOf(node: StudioNode, name: string, next: PropValue | undefined) {
  const controlled = catalogEntry(node.type)?.controlled;
  const chosen = controlled && node.props[controlled.value];
  const key = catalogEntry(node.type)?.props[name]?.keys?.[0];
  if (!key || !next || !("lit" in next) || !chosen || !("state" in chosen)) return undefined;
  const items = Array.isArray(next.lit) ? (next.lit as Record<string, string>[]) : [];
  return { state: chosen.state, options: items.map((item) => item[key] ?? "") };
}

function setProp(studio: Studio, node: StudioNode, name: string, next: PropValue | undefined) {
  const choice = choiceOf(node, name, next);
  studio.change((p) => {
    const changed = updateNode(p, node.id, (n) => {
      const { [name]: _old, ...props } = n.props;
      return { ...n, props: next === undefined ? props : { ...props, [name]: next } };
    });
    return choice ? startAmong(changed, choice.state, choice.options) : changed;
  });
}

function SourceChoice({
  name,
  spec,
  source,
  onChange,
}: {
  name: string;
  spec: Spec;
  source: Source;
  onChange: (s: Source) => void;
}) {
  const sources = sourcesFor(spec);
  if (sources.length < 2) return null;
  return (
    <Segments
      legend={`Where ${spec.label} comes from (${name})`}
      options={sources}
      value={source}
      onChange={onChange}
    />
  );
}

export function PropEditor({
  name,
  spec,
  node,
  studio,
}: {
  name: string;
  spec: Spec;
  node: StudioNode;
  studio: Studio;
}) {
  const value = node.props[name];
  const set = (next: PropValue | undefined) => setProp(studio, node, name, next);
  const sources = sourcesFor(spec);
  const source = sourceOf(value) ?? sources[0]?.id ?? "lit";
  const { items } = itemsOf(studio.project, node.id);
  const paths = pathsIn(studio.project, items);
  const stateKeys = stateKeysOf(studio.project, VALUE_TYPE[spec.kind]);
  const Editor = EDITORS[source];
  const label = spec.required ? `${spec.label} *` : spec.label;
  return (
    <Field label={label}>
      <SourceChoice
        name={name}
        spec={spec}
        source={source}
        onChange={(next) =>
          set(
            startOf(next, spec, firstPath(studio.project, items, VALUE_TYPE[spec.kind]), stateKeys),
          )
        }
      />
      <Editor
        spec={spec}
        value={value}
        set={set}
        project={studio.project}
        items={items}
        paths={paths}
        stateKeys={stateKeys}
      />
      <code className="st-prop-name">{name}</code>
    </Field>
  );
}
