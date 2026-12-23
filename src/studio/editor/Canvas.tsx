// The canvas: the selected screen drawn by the library at its size on the Steam Deck. In edit
// mode a click selects the piece under it; in interact mode the pieces work, with the state.
import { ShErrorGuard, ShProvider } from "@shelveslabs/ui";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SURFACE_FRAME } from "../export/generate.ts";
import type { Screen } from "../model/project.ts";
import { drawScreen, withEmptyLists } from "../render/render.ts";
import { useFit } from "./fit.ts";
import type { Studio } from "./store.ts";

/** Marks a drawn node for the editor. It adds no element, so the library's own layout stays. */
export function StNode({ children }: { id: string; children: ReactNode }) {
  return children;
}

// The editor finds which node an element belongs to through React's own record of the tree.
// This uses React's internals and only serves selection; drawing does not depend on it.
type Fiber = { type: unknown; memoizedProps: { id?: string }; return: Fiber | null };

function fiberOf(el: Element): Fiber | undefined {
  const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
  return key ? ((el as unknown as Record<string, Fiber>)[key] ?? undefined) : undefined;
}

export function nodeIdOf(el: Element | null): string | undefined {
  let fiber = el ? fiberOf(el) : undefined;
  while (fiber && fiber.type !== StNode) fiber = fiber.return ?? undefined;
  return fiber?.memoizedProps.id;
}

/** The outermost elements drawn for a node (more than one for a repeated node). */
export function elementsOf(root: HTMLElement, id: string): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("*")].filter(
    (el) => nodeIdOf(el) === id && nodeIdOf(el.parentElement) !== id,
  );
}

const FOCUSABLE = "button, input, select, textarea, [tabindex]";

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where each element sits in the frame, in the frame's own pixels whatever its scale. */
function boxesOf(root: HTMLElement, els: HTMLElement[], scale: number): Box[] {
  const base = root.getBoundingClientRect();
  return els.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: (r.left - base.left) / scale,
      top: (r.top - base.top) / scale,
      width: r.width / scale,
      height: r.height / scale,
    };
  });
}

/** The library's own focus look on the element, as the gallery draws a focused state. */
function markFocus(root: HTMLElement, el: HTMLElement) {
  const target = el.matches(FOCUSABLE) ? el : (el.querySelector<HTMLElement>(FOCUSABLE) ?? el);
  target.classList.add("sh-focus");
  for (let up = target.parentElement; up && up !== root; up = up.parentElement) {
    up.classList.add("sh-focus-within");
  }
}

function clearFocus(root: HTMLElement) {
  for (const el of root.querySelectorAll(".sh-focus, .sh-focus-within")) {
    el.classList.remove("sh-focus", "sh-focus-within");
  }
}

const sameBoxes = (a: Box[], b: Box[]) => JSON.stringify(a) === JSON.stringify(b);

/** " at 77%", when the screen is drawn smaller than it is. */
const scaleNote = (scale: number) => (scale < 1 ? ` at ${Math.floor(scale * 100)}%` : "");

function Caption({ screen, editing, scale }: { screen: Screen; editing: boolean; scale: number }) {
  const { width } = SURFACE_FRAME[screen.surface];
  const hint = editing
    ? "click a piece to select it"
    : "the pieces work; state changes show on the Data tab";
  return (
    <p className="st-caption">
      {screen.name} · {SURFACE_LABELS[screen.surface]}, {width} px{scaleNote(scale)} · {hint}
    </p>
  );
}

/** In edit mode a click selects the piece under it, and the piece does not run. */
function selectUnder(event: MouseEvent, studio: Studio) {
  event.preventDefault();
  event.stopPropagation();
  studio.select(nodeIdOf(event.target as Element));
}

/** A click on the room around the screen selects the screen itself. */
function selectNone(event: MouseEvent, studio: Studio) {
  if (event.target === event.currentTarget) studio.select();
}

/** Why there is nothing to see: an empty screen, or a selection whose condition does not hold. */
function EmptyNote({ screen, hidden }: { screen: Screen; hidden: boolean }) {
  if (hidden) {
    return (
      <p className="st-empty">
        The selected component draws nothing now: it is empty, or its condition or its list leaves
        it out. The Data tab changes the state and the test data.
      </p>
    );
  }
  if (screen.nodes.length) return null;
  return <p className="st-empty">Add a component from the list on the left.</p>;
}

const hides = (studio: Studio, boxes: Box[]) => Boolean(studio.selected) && !boxes.length;

function Outlines({ boxes }: { boxes: Box[] }) {
  return boxes.map((box, i) => (
    <div
      // biome-ignore lint/suspicious/noArrayIndexKey: the boxes of one selection, in order.
      key={i}
      className="st-outline"
      style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
    />
  ));
}

/** The selection's elements, with the focus look on the first one when asked. */
function markSelection(root: HTMLElement, id: string | undefined, focus: boolean): HTMLElement[] {
  clearFocus(root);
  const els = id ? elementsOf(root, id) : [];
  const first = els[0];
  if (focus && first) markFocus(root, first);
  return els;
}

/** The outline of the selection, and the library's focus look on it when asked. */
function useSelection(
  frame: RefObject<HTMLDivElement | null>,
  studio: Studio,
  scale: number,
): Box[] {
  const [boxes, setBoxes] = useState<Box[]>([]);
  useLayoutEffect(() => {
    const root = frame.current;
    if (!root) return;
    const els = markSelection(root, studio.selected, studio.showFocus);
    const next = boxesOf(root, els, scale);
    setBoxes((current) => (sameBoxes(current, next) ? current : next));
  });
  return boxes;
}

/** The screen's nodes drawn by the library, each marked for the editor to find. */
function drawn(studio: Studio): ReactNode {
  const { project } = studio;
  const testData = studio.emptyLists ? withEmptyLists(project.testData) : project.testData;
  return drawScreen(studio.screen, {
    project: { ...project, testData },
    state: studio.values,
    run: studio.mode === "edit" ? () => undefined : studio.run,
    wrap: (node, element, key) => (
      <StNode key={key} id={node.id}>
        {element}
      </StNode>
    ),
  });
}

export function Canvas({ studio }: { studio: Studio }) {
  const screen = studio.project.screens.find((s) => s.id === studio.screen);
  return screen ? <ScreenCanvas studio={studio} screen={screen} /> : null;
}

function ScreenCanvas({ studio, screen }: { studio: Studio; screen: Screen }) {
  const frame = useRef<HTMLDivElement>(null);
  const around = useRef<HTMLDivElement>(null);
  const { scale, height } = useFit(studio.fit, around, frame);
  const boxes = useSelection(frame, studio, scale);
  const { project, mode } = studio;
  const { library, width } = SURFACE_FRAME[screen.surface];
  const editing = mode === "edit";

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the hierarchy's first line does the same by key.
    // biome-ignore lint/a11y/noStaticElementInteractions: only the empty room around the screen.
    <div
      className="st-canvas-scroll"
      data-fit={studio.fit || undefined}
      onClick={(event) => selectNone(event, studio)}
    >
      <Caption screen={screen} editing={editing} scale={scale} />
      <div ref={around} className="st-around" style={{ height }}>
        <div
          ref={frame}
          className="st-frame"
          data-surface={screen.surface}
          data-mode={mode}
          style={{ width, transform: scale < 1 ? `scale(${scale})` : undefined }}
          onClickCapture={editing ? (event) => selectUnder(event, studio) : undefined}
        >
          <ShProvider
            pluginId="ui-studio"
            surface={library}
            style={project.tokens as CSSProperties}
            {...project.display}
          >
            <ShErrorGuard title="This screen did not draw">{drawn(studio)}</ShErrorGuard>
          </ShProvider>
          <EmptyNote screen={screen} hidden={editing && hides(studio, boxes)} />
          <Outlines boxes={editing ? boxes : []} />
        </div>
      </div>
    </div>
  );
}

export const SURFACE_LABELS = {
  qam: "Quick Access panel",
  sidecar: "Side panel",
  page: "Page",
  screen: "Screen",
  wide: "Wide screen",
  modal: "Dialog on the screen",
} as const;
