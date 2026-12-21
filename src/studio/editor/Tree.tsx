// The hierarchy of the screen: every node in order, with the slots that hold others, and the
// buttons that move, nest, copy and remove the selected one.
import { catalogEntry } from "../catalog/catalog.ts";
import { indentNode, locate, moveNode, outdentNode } from "../model/edit.ts";
import type { PropValue, StudioNode } from "../model/project.ts";
import { deleteSelected, duplicateSelected } from "./actions.ts";
import type { Studio } from "./store.ts";

/** The words a prop's value shows in the hierarchy. */
const boundCaption = (value: { data: string } | { state: string }) =>
  `{${"data" in value ? value.data : value.state}}`;

function captionOf(value?: PropValue): string | undefined {
  if (!value || "icon" in value) return undefined;
  if (!("lit" in value)) return boundCaption(value);
  return typeof value.lit === "string" ? value.lit : undefined;
}

const CAPTION_PROPS = ["label", "title", "children", "ariaLabel", "menuTitle"];

/** A few words that tell nodes of one type apart: their label or title. */
export function nodeCaption(node: StudioNode): string {
  return CAPTION_PROPS.map((key) => captionOf(node.props[key])).find(Boolean) ?? "";
}

function Tags({ node }: { node: StudioNode }) {
  return (
    <>
      {node.repeat && (
        <span className="st-tag" title={`Once for each item of ${node.repeat.data}`}>
          each {node.repeat.as}
        </span>
      )}
      {node.when && (
        <span className="st-tag" title="Drawn only when its condition holds">
          if
        </span>
      )}
    </>
  );
}

interface SlotProps {
  slot: { name: string; label: string };
  node: StudioNode;
  studio: Studio;
  depth: number;
  named: boolean;
}

/** The nodes of one slot, under the slot's name when the node has more than one. */
function Slot({ slot, node, studio, depth, named }: SlotProps) {
  const inner = node.slots[slot.name] ?? [];
  if (!inner.length && !named) return null;
  return (
    <div>
      {named && (
        <p className="st-slot" style={{ paddingLeft: 22 + depth * 14 }}>
          {slot.label}
          {inner.length ? "" : " (empty)"}
        </p>
      )}
      <ul>
        {inner.map((child) => (
          <Item key={child.id} node={child} studio={studio} depth={depth + 1} />
        ))}
      </ul>
    </div>
  );
}

function Item({ node, studio, depth }: { node: StudioNode; studio: Studio; depth: number }) {
  const slots = catalogEntry(node.type)?.slots ?? [];
  const caption = nodeCaption(node);
  return (
    <li>
      <button
        type="button"
        className="st-node"
        aria-current={studio.selected === node.id || undefined}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={() => studio.select(node.id)}
      >
        <code>{node.type.replace(/^Sh/, "")}</code>
        {caption && <span className="st-node-caption">{caption}</span>}
        <Tags node={node} />
      </button>
      {slots.map((slot) => (
        <Slot
          key={slot.name}
          slot={slot}
          node={node}
          studio={studio}
          depth={depth}
          named={slots.length > 1}
        />
      ))}
    </li>
  );
}

export function Tree({ studio }: { studio: Studio }) {
  const screen = studio.project.screens.find((s) => s.id === studio.screen);
  const id = studio.selected;
  const place = id ? locate(studio.project, id) : undefined;
  const has = Boolean(place);
  const acceptsChildren = (parent: StudioNode) => catalogEntry(parent.type)?.slots[0]?.name;
  return (
    <section className="st-panel st-tree" aria-labelledby="st-tree-title">
      <h2 id="st-tree-title">Hierarchy</h2>
      <div className="st-toolbar" role="toolbar" aria-label="Selected component">
        <button
          type="button"
          disabled={!has}
          title="Move up"
          aria-label="Move up"
          onClick={() => id && studio.change((p) => moveNode(p, id, -1))}
        >
          ↑
        </button>
        <button
          type="button"
          disabled={!has}
          title="Move down"
          aria-label="Move down"
          onClick={() => id && studio.change((p) => moveNode(p, id, 1))}
        >
          ↓
        </button>
        <button
          type="button"
          disabled={!has}
          title="Into the component above"
          aria-label="Into the component above"
          onClick={() => id && studio.change((p) => indentNode(p, id, acceptsChildren))}
        >
          →
        </button>
        <button
          type="button"
          disabled={!place?.parent}
          title="Out of its parent"
          aria-label="Out of its parent"
          onClick={() => id && studio.change((p) => outdentNode(p, id))}
        >
          ←
        </button>
        <button
          type="button"
          disabled={!has}
          title="Duplicate (Ctrl+D)"
          onClick={() => duplicateSelected(studio)}
        >
          Copy
        </button>
        <button
          type="button"
          disabled={!has}
          title="Delete (Del)"
          onClick={() => deleteSelected(studio)}
        >
          Delete
        </button>
      </div>
      <div className="st-scroll">
        {screen?.nodes.length ? (
          <ul className="st-tree-list">
            {screen.nodes.map((node) => (
              <Item key={node.id} node={node} studio={studio} depth={0} />
            ))}
          </ul>
        ) : (
          <p className="st-muted">This screen is empty.</p>
        )}
      </div>
    </section>
  );
}
