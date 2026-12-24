// The hierarchy of the screen: every node in order, with the slots that hold others, and the
// buttons that move, nest, copy and remove the selected one.
import { catalogEntry } from "../catalog/catalog.ts";
import { indentNode, locate, moveNode, outdentNode, type Place } from "../model/edit.ts";
import { findNode, type PropValue, type Screen, type StudioNode } from "../model/project.ts";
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

const nameOf = (node: StudioNode) =>
  [node.type.replace(/^Sh/, ""), nodeCaption(node)].filter(Boolean).join(" ");

/** Where a place is, in words: "to Rows of Section Display", "at the end of the screen". */
export function placeLabel(studio: Studio, place: Place): string {
  const { project, selected } = studio;
  const node = findNode(project, selected);
  if (node && place.index !== Number.POSITIVE_INFINITY) return `after ${nameOf(node)}`;
  const parent = findNode(project, place.parent);
  if (!parent) return "at the end of the screen";
  const slot = slotsOf(parent).find((each) => each.name === place.slot);
  return `to ${slot?.label} of ${nameOf(parent)}`;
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

/** The slots of a node, as the hierarchy lists them. */
const slotsOf = (node: StudioNode) => catalogEntry(node.type)?.slots ?? [];

interface SlotProps {
  slot: { name: string; label: string };
  node: StudioNode;
  studio: Studio;
  depth: number;
  named: boolean;
}

/** A slot's name, which takes the new nodes once picked. */
function SlotName({ slot, node, studio, depth }: Omit<SlotProps, "named">) {
  const empty = !node.slots[slot.name]?.length;
  return (
    <button
      type="button"
      className="st-slot"
      title={`Add components to ${slot.label}`}
      aria-current={isTarget(studio, node, slot.name) || undefined}
      style={{ paddingLeft: 22 + depth * 14 }}
      onClick={() => studio.select(node.id, slot.name)}
    >
      {slot.label}
      {empty ? " (empty)" : ""}
    </button>
  );
}

/** The nodes of one slot, under its name when the node has more than one or is selected. */
function Slot({ slot, node, studio, depth, named }: SlotProps) {
  const inner = node.slots[slot.name] ?? [];
  if (!inner.length && !named) return null;
  return (
    <div>
      {named && <SlotName slot={slot} node={node} studio={studio} depth={depth} />}
      <ul>
        {inner.map((child) => (
          <Item key={child.id} node={child} studio={studio} depth={depth + 1} />
        ))}
      </ul>
    </div>
  );
}

const isTarget = ({ selection }: Studio, node: StudioNode, slot: string) =>
  selection.node === node.id && selection.slot === slot;

function Item({ node, studio, depth }: { node: StudioNode; studio: Studio; depth: number }) {
  const slots = slotsOf(node);
  const selected = studio.selected === node.id;
  const caption = nodeCaption(node);
  return (
    <li>
      <button
        type="button"
        className="st-node"
        aria-current={(selected && !studio.selection.slot) || undefined}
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
          named={slots.length > 1 || selected}
        />
      ))}
    </li>
  );
}

/** The screen itself, at the top: with it selected, new components go at the screen's end. */
function Root({ screen, studio }: { screen: Screen; studio: Studio }) {
  return (
    <button
      type="button"
      className="st-node"
      aria-current={!studio.selected || undefined}
      title="Add components at the end of the screen"
      onClick={() => studio.select()}
    >
      <code>Screen</code>
      <span className="st-node-caption">{screen.name}</span>
    </button>
  );
}

const slotNames = (node: StudioNode) => slotsOf(node).map((slot) => slot.name);

export function Tree({ studio }: { studio: Studio }) {
  const screen = studio.project.screens.find((s) => s.id === studio.screen);
  const id = studio.selected;
  const place = id ? locate(studio.project, id) : undefined;
  const has = Boolean(place);
  const acceptsChildren = (parent: StudioNode) => slotNames(parent)[0];
  return (
    <section className="st-panel st-tree" aria-labelledby="st-tree-title">
      <h2 id="st-tree-title">Hierarchy</h2>
      <div className="st-toolbar" role="toolbar" aria-label="Selected component">
        <button
          type="button"
          disabled={!has}
          title="Move up"
          aria-label="Move up"
          onClick={() => id && studio.change((p) => moveNode(p, id, -1, slotNames))}
        >
          ↑
        </button>
        <button
          type="button"
          disabled={!has}
          title="Move down"
          aria-label="Move down"
          onClick={() => id && studio.change((p) => moveNode(p, id, 1, slotNames))}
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
        {screen && <Root screen={screen} studio={studio} />}
        {screen?.nodes.length ? (
          <ul className="st-tree-list">
            {screen.nodes.map((node) => (
              <Item key={node.id} node={node} studio={studio} depth={1} />
            ))}
          </ul>
        ) : (
          <p className="st-muted st-tree-empty">This screen is empty.</p>
        )}
      </div>
    </section>
  );
}
