// The test data the screens draw from, and the state their interactions change.
import { useEffect, useState } from "react";
import { IDENTIFIER, type Literal, type StudioProject } from "../model/project.ts";
import { nodesReadingState, renameState } from "../model/state.ts";
import type { ValueType } from "../model/paths.ts";
import { ConfirmButton } from "./ConfirmButton.tsx";
import { LazyText } from "./inspector/fields.tsx";
import type { Studio } from "./store.ts";

type TestData = { [key: string]: Literal };

/** The test data a text holds, or why it is not usable. */
function parseTestData(text: string): { data: TestData } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { error: `Not valid JSON: ${(e as Error).message}` };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { error: 'The test data must be an object, such as { "games": [] }.' };
  }
  const bad = Object.keys(parsed).filter((k) => !IDENTIFIER.test(k));
  if (bad.length) return { error: `These keys are not plain names: ${bad.join(", ")}.` };
  return { data: parsed as TestData };
}

function TestDataEditor({ studio }: { studio: Studio }) {
  const text = JSON.stringify(studio.project.testData, null, 2);
  const [draft, setDraft] = useState(text);
  const [error, setError] = useState<string>();
  useEffect(() => {
    setDraft(text);
    setError(undefined);
  }, [text]);
  const apply = () => {
    const result = parseTestData(draft);
    setError("error" in result ? result.error : undefined);
    if ("data" in result) studio.change((p) => ({ ...p, testData: result.data }));
  };
  return (
    <section className="st-data" aria-labelledby="st-test-data">
      <h3 id="st-test-data">Test data</h3>
      <p className="st-badge-test">Made up, not real</p>
      <p className="st-hint">
        Values for the preview. The export keeps them in <code>src/test-data.ts</code>, marked as
        test data, and the screens take them as a prop, so your own data replaces them.
      </p>
      <textarea
        className="st-input st-code"
        rows={14}
        spellCheck={false}
        aria-label="Test data as JSON"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      {error && <p className="st-warn">{error}</p>}
      <button type="button" className="st-button" disabled={draft === text} onClick={apply}>
        Apply the test data
      </button>
    </section>
  );
}

type Value = string | number | boolean;

interface ValueInputProps {
  label: string;
  kind: string;
  value: Value | undefined;
  onChange: (value: Value) => void;
}

/** A box for a state value, of the value's own type. */
function ValueInput({ label, kind, value, onChange }: ValueInputProps) {
  if (kind === "boolean") {
    return (
      <input
        type="checkbox"
        aria-label={label}
        checked={value === true}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  const number = kind === "number";
  return (
    <input
      className="st-input"
      aria-label={label}
      type={number ? "number" : "text"}
      value={String(value ?? "")}
      onChange={(e) => onChange(number ? Number(e.target.value) : e.target.value)}
    />
  );
}

const TYPE_WORDS: Record<ValueType, string> = {
  boolean: "on or off",
  number: "number",
  string: "text",
};

/** The value's name, which the code uses too; a name that does not fit is not taken. */
function StateName({ studio, name }: { studio: Studio; name: string }) {
  const [asked, setAsked] = useState(name);
  const problem = asked === name ? undefined : keyProblem(asked, studio.project);
  const rename = (to: string) => {
    setAsked(to);
    if (to && !keyProblem(to, studio.project)) studio.change((p) => renameState(p, name, to));
  };
  return (
    <>
      <LazyText label={`Name of ${name}`} value={name} onCommit={rename} />
      {problem && <span className="st-warn">{problem}</span>}
    </>
  );
}

function withoutState(project: StudioProject, name: string): StudioProject {
  const { [name]: _gone, ...rest } = project.state;
  return { ...project, state: rest };
}

function StateRow({ studio, name }: { studio: Studio; name: string }) {
  const { project, values } = studio;
  const initial = project.state[name]?.initial;
  const kind = typeof initial;
  const users = nodesReadingState(
    project.screens.flatMap((s) => s.nodes),
    name,
  ).length;
  const setInitial = (value: Value) =>
    studio.change((p) => ({ ...p, state: { ...p.state, [name]: { initial: value } } }));
  return (
    <tr>
      <th scope="row">
        <StateName studio={studio} name={name} />
        <span className="st-hint">{TYPE_WORDS[kind as ValueType]}</span>
      </th>
      <td>
        <ValueInput
          label={`${name} first value`}
          kind={kind}
          value={initial}
          onChange={setInitial}
        />
      </td>
      <td>
        <ValueInput
          label={`${name} now`}
          kind={kind}
          value={values[name]}
          onChange={(value) => studio.setValues({ ...values, [name]: value })}
        />
      </td>
      <td>
        <ConfirmButton
          label="Remove"
          ask={users ? `${users} component(s) read ${name}. Remove it?` : undefined}
          onConfirm={() => studio.change((p) => withoutState(p, name))}
        />
      </td>
    </tr>
  );
}

const FIRST_VALUE = { boolean: false, number: 0, string: "" } as const;
type Kind = keyof typeof FIRST_VALUE;

function keyProblem(key: string, project: StudioProject): string | undefined {
  if (key && !IDENTIFIER.test(key)) return "A plain name: letters, digits and _.";
  return key in project.state ? "That name is taken." : undefined;
}

function AddState({ studio }: { studio: Studio }) {
  const [key, setKey] = useState("");
  const [kind, setKind] = useState<Kind>("boolean");
  const problem = keyProblem(key, studio.project);
  const add = () => {
    studio.change((p) => ({ ...p, state: { ...p.state, [key]: { initial: FIRST_VALUE[kind] } } }));
    setKey("");
  };
  return (
    <>
      <div className="st-row">
        <input
          className="st-input"
          aria-label="New state name"
          placeholder="name"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <select
          className="st-input"
          aria-label="Type"
          value={kind}
          onChange={(e) => setKind(e.target.value as Kind)}
        >
          {(Object.keys(FIRST_VALUE) as Kind[]).map((each) => (
            <option key={each} value={each}>
              {TYPE_WORDS[each]}
            </option>
          ))}
        </select>
        <button type="button" className="st-button" disabled={!key || !!problem} onClick={add}>
          Add
        </button>
      </div>
      {problem && <p className="st-warn">{problem}</p>}
    </>
  );
}

function StateList({ studio }: { studio: Studio }) {
  const names = Object.keys(studio.project.state);
  return (
    <section className="st-data" aria-labelledby="st-state">
      <h3 id="st-state">State</h3>
      <p className="st-hint">
        Values the screens change as the user acts. The first value goes in the export; the current
        one is only for this preview.
      </p>
      {names.length === 0 && <p className="st-muted">No state yet.</p>}
      <table className="st-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>First value</th>
            <th>Now</th>
            <th>
              <span className="st-visually-hidden">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {names.map((name) => (
            <StateRow key={name} studio={studio} name={name} />
          ))}
        </tbody>
      </table>
      <AddState studio={studio} />
      <button type="button" className="st-link" onClick={studio.resetValues}>
        Set the preview back to the first values
      </button>
    </section>
  );
}

export function DataPanel({ studio }: { studio: Studio }) {
  return (
    <div className="st-inspector">
      <StateList studio={studio} />
      <TestDataEditor studio={studio} />
    </div>
  );
}
