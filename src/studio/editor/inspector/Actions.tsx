// What an event or a button runs: a list of actions, each set, switch, take the event's value
// into a state, or go to a screen.
import type { Action, Literal, StudioProject } from "../../model/project.ts";
import { LazyText } from "./fields.tsx";

type Kind = Action["do"];

function kindsFor(withValue: boolean): { id: Kind; label: string }[] {
  const fromEvent = withValue
    ? [{ id: "set-from-event" as const, label: "Set state to the new value" }]
    : [];
  return [
    { id: "set", label: "Set state to" },
    ...fromEvent,
    { id: "toggle", label: "Switch a state on or off" },
    { id: "go", label: "Go to screen" },
  ];
}

/** A new action of a kind, on the project's first state or screen. */
function actionOfKind(kind: Kind, project: StudioProject): Action {
  const key = Object.keys(project.state)[0] ?? "";
  if (kind === "go") return { do: "go", screen: project.screens[0]?.id ?? "" };
  if (kind === "set") return { do: "set", state: key, value: project.state[key]?.initial ?? "" };
  return { do: kind, state: key };
}

function StateValue({
  type,
  value,
  onChange,
}: {
  type: string;
  value: Literal;
  onChange: (v: Literal) => void;
}) {
  if (type === "boolean") {
    return (
      <input
        type="checkbox"
        aria-label="Value"
        checked={value === true}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  if (type === "number") {
    const number = typeof value === "number" ? value : 0;
    return (
      <input
        className="st-input"
        type="number"
        aria-label="Value"
        value={number}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    );
  }
  return (
    <LazyText label="Value" value={typeof value === "string" ? value : ""} onCommit={onChange} />
  );
}

function Target({
  action,
  onChange,
  project,
}: {
  action: Action;
  onChange: (a: Action) => void;
  project: StudioProject;
}) {
  if (action.do === "go") {
    return (
      <select
        className="st-input"
        aria-label="Go to"
        value={action.screen}
        onChange={(e) => onChange({ ...action, screen: e.target.value })}
      >
        {project.screens.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    );
  }
  return (
    <select
      className="st-input"
      aria-label="State"
      value={action.state}
      onChange={(e) => onChange({ ...action, state: e.target.value })}
    >
      {Object.keys(project.state).map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </select>
  );
}

interface ActionProps {
  action: Action;
  onChange: (a: Action) => void;
  onRemove: () => void;
  withValue: boolean;
  project: StudioProject;
}

function ActionEditor({ action, onChange, onRemove, withValue, project }: ActionProps) {
  return (
    <div className="st-action">
      <select
        className="st-input"
        aria-label="What it does"
        value={action.do}
        onChange={(e) => onChange(actionOfKind(e.target.value as Kind, project))}
      >
        {kindsFor(withValue).map((k) => (
          <option key={k.id} value={k.id}>
            {k.label}
          </option>
        ))}
      </select>
      <Target action={action} onChange={onChange} project={project} />
      {action.do === "set" && (
        <StateValue
          type={typeof project.state[action.state]?.initial}
          value={action.value}
          onChange={(value) => onChange({ ...action, value })}
        />
      )}
      <button type="button" className="st-link" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

/** The action a new line starts as: the event's value when it has one, else a switch or a go. */
function firstAction(withValue: boolean, project: StudioProject): Action {
  const key = Object.keys(project.state)[0];
  if (key) return withValue ? { do: "set-from-event", state: key } : { do: "toggle", state: key };
  return { do: "go", screen: project.screens[0]?.id ?? "" };
}

interface ListProps {
  actions: readonly Action[];
  onChange: (a: readonly Action[]) => void;
  withValue: boolean;
  project: StudioProject;
}

export function ActionsList({ actions, onChange, withValue, project }: ListProps) {
  return (
    <>
      {actions.map((action, i) => (
        <ActionEditor
          // biome-ignore lint/suspicious/noArrayIndexKey: actions run in order and have no id.
          key={i}
          action={action}
          withValue={withValue}
          project={project}
          onChange={(a) => onChange(actions.map((x, j) => (j === i ? a : x)))}
          onRemove={() => onChange(actions.filter((_, j) => j !== i))}
        />
      ))}
      <button
        type="button"
        className="st-link"
        onClick={() => onChange([...actions, firstAction(withValue, project)])}
      >
        Add an action
      </button>
    </>
  );
}
