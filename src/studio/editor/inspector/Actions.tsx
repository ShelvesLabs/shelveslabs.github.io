// What an event or a button runs: a list of actions, each set, switch, take the event's value or
// one of the test data into a state, or go to a screen.
import type { ValueType } from "../../model/paths.ts";
import type { Action, Literal, StudioProject } from "../../model/project.ts";
import { LazyText } from "./fields.tsx";
import { stateKeysOf } from "./scope.ts";

type Kind = Action["do"];

/** What an action can use where it is: the project, the paths in scope and the event's value. */
export interface ActionScope {
  project: StudioProject;
  paths: string[];
  /** The type of the value the event reports, when it reports one. */
  gives?: ValueType;
}

const LABELS: Record<Kind, string> = {
  set: "Set state to",
  "set-from-event": "Set state to the new value",
  "set-from-data": "Set state from the test data",
  toggle: "Switch a state on or off",
  go: "Go to screen",
};

/** The state values an action can change. */
function targetsOf(kind: Kind, { project, gives }: ActionScope): string[] {
  const type = kind === "toggle" ? "boolean" : undefined;
  return stateKeysOf(project, kind === "set-from-event" ? gives : type);
}

/** Whether the project has what the action works on. */
function possible(kind: Kind, scope: ActionScope): boolean {
  if (kind === "go") return true;
  if (kind === "set-from-event" && !scope.gives) return false;
  if (kind === "set-from-data" && !scope.paths.length) return false;
  return targetsOf(kind, scope).length > 0;
}

const kindsFor = (scope: ActionScope) =>
  (Object.keys(LABELS) as Kind[]).filter((kind) => possible(kind, scope));

const MAKE: Record<Kind, (state: string, scope: ActionScope) => Action> = {
  go: (_state, { project }) => ({ do: "go", screen: project.screens[0]?.id ?? "" }),
  set: (state, { project }) => ({ do: "set", state, value: project.state[state]?.initial ?? "" }),
  "set-from-event": (state) => ({ do: "set-from-event", state }),
  "set-from-data": (state, { paths }) => ({
    do: "set-from-data",
    state,
    // The innermost item's first field, which is the one a list's row usually wants.
    data: paths.findLast((path) => path.endsWith(".id")) ?? paths.at(-1) ?? "",
  }),
  toggle: (state) => ({ do: "toggle", state }),
};

/** A new action of a kind, on the first state it can change. */
const actionOfKind = (kind: Kind, scope: ActionScope): Action =>
  MAKE[kind](targetsOf(kind, scope)[0] ?? "", scope);

/** The action on another state; a written value starts over as that state's first value. */
function onState(action: Exclude<Action, { do: "go" }>, state: string, project: StudioProject) {
  if (action.do !== "set") return { ...action, state };
  return { ...action, state, value: project.state[state]?.initial ?? "" };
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

interface ChoiceProps {
  label: string;
  value: string;
  choices: readonly string[];
  labelOf?: (choice: string) => string | undefined;
  onChange: (value: string) => void;
}

/** A list to choose from; a value that is no longer in it still shows, to be changed. */
function Choice({ label, value, choices, labelOf = String, onChange }: ChoiceProps) {
  const all = choices.includes(value) ? choices : [value, ...choices];
  return (
    <select
      className="st-input"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {all.map((choice) => (
        <option key={choice} value={choice}>
          {labelOf(choice) ?? choice}
        </option>
      ))}
    </select>
  );
}

interface PartProps<A extends Action = Action> {
  action: A;
  onChange: (a: Action) => void;
  scope: ActionScope;
}

function Target({ action, onChange, scope }: PartProps) {
  const { project } = scope;
  if (action.do === "go") {
    return (
      <Choice
        label="Go to"
        value={action.screen}
        choices={project.screens.map((s) => s.id)}
        labelOf={(id) => project.screens.find((s) => s.id === id)?.name}
        onChange={(screen) => onChange({ ...action, screen })}
      />
    );
  }
  return (
    <Choice
      label="State"
      value={action.state}
      choices={targetsOf(action.do, scope)}
      onChange={(state) => onChange(onState(action, state, project))}
    />
  );
}

/** The value an action writes or takes, for the kinds that have one. */
function Operand({ action, onChange, scope }: PartProps) {
  if (action.do === "set") {
    return (
      <StateValue
        type={typeof scope.project.state[action.state]?.initial}
        value={action.value}
        onChange={(value) => onChange({ ...action, value })}
      />
    );
  }
  if (action.do !== "set-from-data") return null;
  return (
    <Choice
      label="Test data path"
      value={action.data}
      choices={scope.paths}
      onChange={(data) => onChange({ ...action, data })}
    />
  );
}

function ActionEditor({ onRemove, ...part }: PartProps & { onRemove: () => void }) {
  const { action, scope, onChange } = part;
  return (
    <div className="st-action">
      <Choice
        label="What it does"
        value={action.do}
        choices={kindsFor(scope)}
        labelOf={(kind) => LABELS[kind as Kind]}
        onChange={(kind) => onChange(actionOfKind(kind as Kind, scope))}
      />
      <Target {...part} />
      <Operand {...part} />
      <button type="button" className="st-link" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

/** The action a new line starts as: the event's value when it has one, else a switch or a go. */
function firstAction(scope: ActionScope): Action {
  const kind = (["set-from-event", "toggle"] as const).find((each) => possible(each, scope));
  return actionOfKind(kind ?? "go", scope);
}

interface ListProps {
  actions: readonly Action[];
  onChange: (a: readonly Action[]) => void;
  scope: ActionScope;
}

export function ActionsList({ actions, onChange, scope }: ListProps) {
  return (
    <>
      {actions.map((action, i) => (
        <ActionEditor
          // biome-ignore lint/suspicious/noArrayIndexKey: actions run in order and have no id.
          key={i}
          action={action}
          scope={scope}
          onChange={(a) => onChange(actions.map((x, j) => (j === i ? a : x)))}
          onRemove={() => onChange(actions.filter((_, j) => j !== i))}
        />
      ))}
      <button
        type="button"
        className="st-link"
        onClick={() => onChange([...actions, firstAction(scope)])}
      >
        Add an action
      </button>
    </>
  );
}
