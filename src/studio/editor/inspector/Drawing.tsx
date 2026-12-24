// When the selected node is drawn, and whether it is drawn once for each item of a list.
import { updateNode } from "../../model/edit.ts";
import {
  type Condition,
  itemNameFits,
  type Literal,
  type Repeat,
  type Source,
  type StudioNode,
  type StudioProject,
} from "../../model/project.ts";
import { freeName } from "../../model/state.ts";
import type { Studio } from "../store.ts";
import { Field, LazyText } from "./fields.tsx";
import { itemsOf, listPathsFor, pathsFor, pathsIn, stateKeysOf } from "./scope.ts";

const TESTS: [Condition["test"], string][] = [
  ["truthy", "is on / has something"],
  ["falsy", "is off / has nothing"],
  ["empty", "is empty"],
  ["not-empty", "is not empty"],
  ["equals", "equals"],
  ["contains", "contains the text"],
];

/** A typed value, as the state it is compared with holds it; compared with test data, as text. */
function typed(text: string, source: Source, project: StudioProject): Literal {
  const initial = "state" in source ? project.state[source.state]?.initial : undefined;
  if (typeof initial === "boolean") return text === "true";
  return typeof initial === "number" ? Number(text) || 0 : text;
}

function setWhen(studio: Studio, node: StudioNode, next?: Condition) {
  studio.change((p) =>
    updateNode(p, node.id, (n) => {
      const { when: _old, ...rest } = n;
      return next ? { ...rest, when: next } : rest;
    }),
  );
}

/** A new condition on a state or on the test data. */
function startCondition(
  kind: string,
  project: StudioProject,
  paths: string[],
): Condition | undefined {
  if (kind === "state")
    return { source: { state: Object.keys(project.state)[0] ?? "" }, test: "truthy" };
  return kind === "data" ? { source: { data: paths[0] ?? "" }, test: "not-empty" } : undefined;
}

interface ConditionProps {
  when: Condition;
  set: (next: Condition) => void;
  project: StudioProject;
  paths: string[];
}

const WRITTEN = "written";
const COMPARES = ["equals", "contains"];

/** What "equals" and "contains" compare with: a value typed here, a state or the test data. */
function Against({ when, set, project, paths }: ConditionProps) {
  const { against, value: _value, ...rest } = when;
  const current = against ? JSON.stringify(against) : WRITTEN;
  const states = stateKeysOf(project).map((state): [Source, string] => [
    { state },
    `state ${state}`,
  ]);
  const data = paths.map((path): [Source, string] => [{ data: path }, path]);
  return (
    <>
      <select
        className="st-input"
        aria-label="Compare with"
        value={current}
        onChange={(e) =>
          set(e.target.value === WRITTEN ? rest : { ...rest, against: JSON.parse(e.target.value) })
        }
      >
        <option value={WRITTEN}>this value:</option>
        {[...states, ...data].map(([source, label]) => (
          <option key={label} value={JSON.stringify(source)}>
            {label}
          </option>
        ))}
      </select>
      {!against && (
        <LazyText
          label="Value to compare with"
          value={when.value == null ? "" : String(when.value)}
          onCommit={(text) => set({ ...rest, value: typed(text, when.source, project) })}
        />
      )}
    </>
  );
}

function ConditionFields(props: ConditionProps) {
  const { when, set, project, paths } = props;
  const choices = "state" in when.source ? stateKeysOf(project) : paths;
  const onState = "state" in when.source;
  const current = "state" in when.source ? when.source.state : when.source.data;
  return (
    <div className="st-condition">
      <select
        className="st-input"
        aria-label="Which value"
        value={current}
        onChange={(e) =>
          set({ ...when, source: onState ? { state: e.target.value } : { data: e.target.value } })
        }
      >
        {choices.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
      <select
        className="st-input"
        aria-label="Test"
        value={when.test}
        onChange={(e) => set({ ...when, test: e.target.value as Condition["test"] })}
      >
        {TESTS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      {COMPARES.includes(when.test) && <Against {...props} />}
    </div>
  );
}

export function ConditionEditor({ node, studio }: { node: StudioNode; studio: Studio }) {
  const { project } = studio;
  const { when } = node;
  const stateKeys = Object.keys(project.state);
  const paths = pathsFor(project, node.id);
  const kind = when ? ("state" in when.source ? "state" : "data") : "always";
  const set = (next?: Condition) => setWhen(studio, node, next);
  return (
    <Field label="Drawn">
      <select
        className="st-input"
        aria-label="When it is drawn"
        value={kind}
        onChange={(e) => set(startCondition(e.target.value, project, paths))}
      >
        <option value="always">Always</option>
        <option value="state" disabled={!stateKeys.length}>
          When a state…
        </option>
        <option value="data">When test data…</option>
      </select>
      {when && <ConditionFields when={when} set={set} project={project} paths={paths} />}
    </Field>
  );
}

function setRepeat(studio: Studio, node: StudioNode, next?: Repeat) {
  studio.change((p) =>
    updateNode(p, node.id, (n) => {
      const { repeat: _old, ...rest } = n;
      return next ? { ...rest, repeat: next } : rest;
    }),
  );
}

interface RepeatHintProps {
  repeat: Repeat;
  project: StudioProject;
  /** A path of the item, to show how props read it. */
  example: string;
}

function RepeatHint({ repeat, project, example }: RepeatHintProps) {
  const valid = itemNameFits(repeat.as) && !(repeat.as in project.testData);
  if (!valid) {
    return (
      <p className="st-warn">
        The item needs a plain name of its own: not a key of the test data, nor a word of the code.
      </p>
    );
  }
  return (
    <p className="st-hint">
      Props read the item as <code>{repeat.as}</code>, such as <code>{example}</code>.
    </p>
  );
}

/** `games` gives `game`; a name taken around the node, or by the test data, gives `game2`. */
function freeItemName(path: string, project: StudioProject, node: StudioNode): string {
  const last = path.split(".").at(-1) ?? "";
  const one = last.replace(/ies$/, "y").replace(/s$/, "");
  const base = itemNameFits(one) ? one : "item";
  const taken = { ...project.testData, ...itemsOf(project, node.id).around };
  return freeName(base, taken);
}

/** A field of the repeated item, as props read it. */
const exampleOf = ({ as }: Repeat, project: StudioProject, node: StudioNode) =>
  pathsIn(project, itemsOf(project, node.id).items).find((path) => path.startsWith(`${as}.`));

export function RepeatEditor({ node, studio }: { node: StudioNode; studio: Studio }) {
  const { project } = studio;
  const lists = listPathsFor(project, node.id);
  const { repeat } = node;
  const set = (next?: Repeat) => setRepeat(studio, node, next);
  const choose = (data: string) =>
    set(data ? { data, as: repeat?.as ?? freeItemName(data, project, node) } : undefined);
  return (
    <Field
      label="Repeat"
      hint={lists.length ? undefined : "Add a list to the test data to repeat over it."}
    >
      <select
        className="st-input"
        aria-label="Repeat over"
        value={repeat?.data ?? ""}
        onChange={(e) => choose(e.target.value)}
      >
        <option value="">Once</option>
        {lists.map((p) => (
          <option key={p} value={p}>
            Once for each item of {p}
          </option>
        ))}
      </select>
      {repeat && (
        <>
          <LazyText label="Item name" value={repeat.as} onCommit={(as) => set({ ...repeat, as })} />
          <RepeatHint
            repeat={repeat}
            project={project}
            example={exampleOf(repeat, project, node) ?? repeat.as}
          />
        </>
      )}
    </Field>
  );
}
