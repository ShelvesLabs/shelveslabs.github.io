// The selected node's events and its button props, each with the actions it runs.
import { updateNode } from "../../model/edit.ts";
import type { Action, ActionProp, StudioNode } from "../../model/project.ts";
import type { Studio } from "../store.ts";
import { type ActionScope, ActionsList } from "./Actions.tsx";
import { Field, LazyText, type Spec } from "./fields.tsx";
import { pathsFor } from "./scope.ts";

interface Props {
  name: string;
  spec: Spec;
  node: StudioNode;
  studio: Studio;
}

/** A record with `key` set to `value`, or without `key` when `value` is undefined. */
function withKey<T>(record: Readonly<Record<string, T>> | undefined, key: string, value?: T) {
  const { [key]: _old, ...rest } = record ?? {};
  return value === undefined ? rest : { ...rest, [key]: value };
}

const scopeOf = ({ project }: Studio, node: StudioNode, spec: Spec): ActionScope => ({
  project,
  paths: pathsFor(project, node.id),
  gives: spec.gives,
});

export function EventEditor({ name, spec, node, studio }: Props) {
  const actions = node.events[name] ?? [];
  const set = (next: readonly Action[]) => {
    const keep = next.length > 0 || spec.required;
    studio.change((p) =>
      updateNode(p, node.id, (n) => ({
        ...n,
        events: withKey(n.events, name, keep ? next : undefined),
      })),
    );
  };
  return (
    <Field label={spec.label} hint={actions.length ? undefined : "Does nothing yet."}>
      <ActionsList actions={actions} onChange={set} scope={scopeOf(studio, node, spec)} />
      <code className="st-prop-name">{name}</code>
    </Field>
  );
}

function ButtonFields({
  button,
  set,
  scope,
}: {
  button: ActionProp;
  set: (b: ActionProp) => void;
  scope: ActionScope;
}) {
  return (
    <>
      <LazyText
        label="Button text"
        value={button.label}
        onCommit={(label) => set({ ...button, label })}
      />
      <ActionsList actions={button.run} onChange={(run) => set({ ...button, run })} scope={scope} />
    </>
  );
}

export function ButtonPropEditor({ name, spec, node, studio }: Props) {
  const button = node.actions?.[name];
  const set = (next?: ActionProp) =>
    studio.change((p) =>
      updateNode(p, node.id, (n) => ({ ...n, actions: withKey(n.actions, name, next) })),
    );
  return (
    <Field label={spec.label}>
      <label className="st-check">
        <input
          type="checkbox"
          checked={Boolean(button)}
          onChange={(e) => set(e.target.checked ? { label: "Button", run: [] } : undefined)}
        />{" "}
        Has a button
      </label>
      {button && <ButtonFields button={button} set={set} scope={scopeOf(studio, node, spec)} />}
      <code className="st-prop-name">{name}</code>
    </Field>
  );
}
