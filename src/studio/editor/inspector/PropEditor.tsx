// One prop of the selected node: where its value comes from (written here, the test data or the
// state) and the value itself.
import type { ReactNode } from "react";
import { ICONS } from "../../catalog/catalog.ts";
import type { PropKind } from "../../catalog/spec.ts";
import { updateNode } from "../../model/edit.ts";
import type { PropValue, StudioNode, StudioProject } from "../../model/project.ts";
import { Segments } from "../Segments.tsx";
import type { Studio } from "../store.ts";
import { Field, LiteralEditor, type Spec } from "./fields.tsx";
import { pathsFor, sampleAt } from "./scope.ts";

type Source = "lit" | "data" | "state" | "icon";

/** The type of state a prop of this kind can read. */
const STATE_TYPE: Partial<Record<PropKind, "string" | "number" | "boolean">> = {
  text: "string",
  number: "number",
  bool: "boolean",
};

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
  const state = STATE_TYPE[spec.kind] ? [{ id: "state" as const, label: "State" }] : [];
  return [first, ...data, ...state];
}

function stateKeysFor(project: StudioProject, spec: Spec): string[] {
  const type = STATE_TYPE[spec.kind];
  return Object.entries(project.state)
    .filter(([, v]) => typeof v.initial === type)
    .map(([k]) => k);
}

interface EditorProps {
  spec: Spec;
  value: PropValue | undefined;
  set: (next: PropValue | undefined) => void;
  project: StudioProject;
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

/** A warning when a number prop reads a path that holds something else. */
function numberMismatch(spec: Spec, sample: unknown): string | undefined {
  if (spec.kind !== "number" || sample === undefined || typeof sample === "number")
    return undefined;
  return `This path holds a ${typeof sample}; the prop takes a number.`;
}

function DataEditor({ spec, value, set, project, paths }: EditorProps) {
  const path = value && "data" in value ? value.data : "";
  const mismatch = numberMismatch(spec, sampleAt(project, path));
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

function StateEditor({ spec, value, set, stateKeys }: EditorProps) {
  if (!stateKeys.length) {
    return (
      <p className="st-hint">No {STATE_TYPE[spec.kind]} state yet. Add one on the Data tab.</p>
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
  paths: string[],
  stateKeys: string[],
): PropValue | undefined {
  const starts: Record<Source, () => PropValue | undefined> = {
    data: () => ({ data: paths[0] ?? "" }),
    state: () => (stateKeys[0] ? { state: stateKeys[0] } : undefined),
    lit: () => (spec.kind === "options" ? { lit: [] } : undefined),
    icon: () => undefined,
  };
  return starts[source]();
}

function setProp(studio: Studio, node: StudioNode, name: string, next: PropValue | undefined) {
  studio.change((p) =>
    updateNode(p, node.id, (n) => {
      const { [name]: _old, ...props } = n.props;
      return { ...n, props: next === undefined ? props : { ...props, [name]: next } };
    }),
  );
}

function pathsIfData(sources: { id: Source }[], project: StudioProject, id: string): string[] {
  return sources.some((s) => s.id === "data") ? pathsFor(project, id) : [];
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
  const paths = pathsIfData(sources, studio.project, node.id);
  const stateKeys = stateKeysFor(studio.project, spec);
  const Editor = EDITORS[source];
  const label = spec.required ? `${spec.label} *` : spec.label;
  return (
    <Field label={label}>
      <SourceChoice
        name={name}
        spec={spec}
        source={source}
        onChange={(next) => set(startOf(next, spec, paths, stateKeys))}
      />
      <Editor
        spec={spec}
        value={value}
        set={set}
        project={studio.project}
        paths={paths}
        stateKeys={stateKeys}
      />
      <code className="st-prop-name">{name}</code>
    </Field>
  );
}
