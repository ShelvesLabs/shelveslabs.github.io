// The inspector: the selected node's props, where each value comes from (written here, the test
// data or the state), its events, when it is drawn and whether it repeats over a list.
import { catalogEntry } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import { updateNode } from "../model/edit.ts";
import { findNode, type StudioNode, type StudioProject, walk } from "../model/project.ts";
import { freeStateKey } from "../model/state.ts";
import { ConditionEditor, RepeatEditor } from "./inspector/Drawing.tsx";
import { ButtonPropEditor, EventEditor } from "./inspector/Events.tsx";
import type { Spec } from "./inspector/fields.tsx";
import { PropEditor } from "./inspector/PropEditor.tsx";
import type { Studio } from "./store.ts";

/** The component's page in the library's gallery on this site. */
const galleryLink = (name: string) =>
  `/packages/ui/components/${name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()}/`;

type Controlled = NonNullable<CatalogEntry["controlled"]>;

/** The node's value prop wired to a new state value of its own, and its event to that value. */
function giveState(project: StudioProject, node: StudioNode, controlled: Controlled) {
  const key = freeStateKey(project, controlled.base);
  const withState = {
    ...project,
    state: { ...project.state, [key]: { initial: controlled.initial } },
  };
  return updateNode(withState, node.id, (n) => ({
    ...n,
    props: { ...n.props, [controlled.value]: { state: key } },
    events: { ...n.events, [controlled.event]: [{ do: "set-from-event", state: key }] },
  }));
}

function StateNote({
  entry,
  node,
  studio,
}: {
  entry: CatalogEntry;
  node: StudioNode;
  studio: Studio;
}) {
  const controlled = entry.controlled;
  if (!controlled) return null;
  const value = node.props[controlled.value];
  if (value && "state" in value) return null;
  return (
    <p className="st-warn">
      {controlled.value} does not follow a state, so it will not change in interact mode.{" "}
      <button
        type="button"
        className="st-link"
        onClick={() => studio.change((p) => giveState(p, node, controlled))}
      >
        Give it a state
      </button>
    </p>
  );
}

function Head({ entry, studio }: { entry: CatalogEntry; studio: Studio }) {
  const nodes = studio.project.screens.flatMap((s) => [...walk(s.nodes)]);
  const count = nodes.filter((n) => n.type === entry.name).length;
  return (
    <header className="st-inspector-head">
      <h2>
        <code>{entry.name}</code>
      </h2>
      <p>{entry.summary}</p>
      <p className="st-hint">
        From <code>{entry.entry}</code>.{" "}
        <a href={galleryLink(entry.name)} target="_blank" rel="noreferrer">
          See it in the gallery
        </a>
        {count > 1 ? ` · ${count} in this project` : ""}
      </p>
    </header>
  );
}

const isEvent = (spec: Spec) => spec.kind === "event" || spec.kind === "value-event";

function NodeInspector({
  entry,
  node,
  studio,
}: {
  entry: CatalogEntry;
  node: StudioNode;
  studio: Studio;
}) {
  const specs = Object.entries(entry.props).filter(([, s]) => !s.needs || node.events[s.needs]);
  const values = specs.filter(([, s]) => !isEvent(s) && s.kind !== "action");
  const buttons = specs.filter(([, s]) => s.kind === "action");
  const events = specs.filter(([, s]) => isEvent(s));
  const editor = { node, studio };
  return (
    <div className="st-inspector">
      <Head entry={entry} studio={studio} />
      <StateNote entry={entry} {...editor} />
      <h3>Props</h3>
      {values.map(([name, spec]) => (
        <PropEditor key={name} name={name} spec={spec} {...editor} />
      ))}
      {buttons.map(([name, spec]) => (
        <ButtonPropEditor key={name} name={name} spec={spec} {...editor} />
      ))}
      {events.length > 0 && <h3>Events</h3>}
      {events.map(([name, spec]) => (
        <EventEditor key={name} name={name} spec={spec} {...editor} />
      ))}
      <h3>Drawing</h3>
      <ConditionEditor {...editor} />
      <RepeatEditor {...editor} />
      <p className="st-hint">
        Id <code>{node.id}</code>
      </p>
    </div>
  );
}

export function Inspector({ studio }: { studio: Studio }) {
  const node = studio.selected ? findNode(studio.project, studio.selected) : undefined;
  const entry = node && catalogEntry(node.type);
  if (!node || !entry) {
    return (
      <div className="st-inspector">
        <p className="st-muted">Select a component on the canvas or in the hierarchy to edit it.</p>
      </div>
    );
  }
  return <NodeInspector entry={entry} node={node} studio={studio} />;
}
