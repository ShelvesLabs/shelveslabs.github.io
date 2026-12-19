// When the selected node is drawn, and whether it is drawn once for each item of a list.
import { updateNode } from "../../model/edit.ts";
import { itemKeys } from "../../model/paths.ts";
import {
  type Condition,
  IDENTIFIER,
  type Literal,
  type Repeat,
  type StudioNode,
  type StudioProject,
} from "../../model/project.ts";
import type { Studio } from "../store.ts";
import { Field, LazyText } from "./fields.tsx";
import { listPathsIn, pathsFor, sampleAt } from "./scope.ts";

const TESTS: [Condition["test"], string][] = [
  ["truthy", "is on / has something"],
  ["falsy", "is off / has nothing"],
  ["empty", "is empty"],
  ["not-empty", "is not empty"],
  ["equals", "equals"],
];

/** A value typed for "equals": true, false and numbers as such, other text as text. */
function typed(text: string): Literal {
  if (text === "true" || text === "false") return text === "true";
  return text !== "" && !Number.isNaN(Number(text)) ? Number(text) : text;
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
  choices: string[];
}

function ConditionFields({ when, set, choices }: ConditionProps) {
  const onState = "state" in when.source;
  const current = "state" in when.source ? when.source.state : when.source.data;
  return (
    <div className="st-row">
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
      {when.test === "equals" && (
        <LazyText
          label="Equals"
          value={when.value == null ? "" : String(when.value)}
          onCommit={(v) => set({ ...when, value: typed(v) })}
        />
      )}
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
      {when && (
        <ConditionFields
          when={when}
          set={set}
          choices={"state" in when.source ? stateKeys : paths}
        />
      )}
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

function RepeatHint({ repeat, project }: { repeat: Repeat; project: StudioProject }) {
  const valid = IDENTIFIER.test(repeat.as) && !(repeat.as in project.testData);
  if (!valid) {
    return (
      <p className="st-warn">
        The item name must be a plain name, different from the test data's keys.
      </p>
    );
  }
  const key = itemKeys(sampleAt(project, repeat.data))[0] ?? "name";
  return (
    <p className="st-hint">
      Props read the item as <code>{repeat.as}</code>, such as{" "}
      <code>
        {repeat.as}.{key}
      </code>
      .
    </p>
  );
}

export function RepeatEditor({ node, studio }: { node: StudioNode; studio: Studio }) {
  const { project } = studio;
  const lists = listPathsIn(project);
  const { repeat } = node;
  const set = (next?: Repeat) => setRepeat(studio, node, next);
  const choose = (data: string) => set(data ? { data, as: repeat?.as ?? "item" } : undefined);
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
          <RepeatHint repeat={repeat} project={project} />
        </>
      )}
    </Field>
  );
}
