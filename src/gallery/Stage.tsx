// The samples' frame: draws one gallery entry's states, each in its own library root on the
// surface it lives on, then forces the state the gallery describes.
import { ShErrorGuard, ShProvider, type ShDensity, type ShLook } from "@shelveslabs/ui";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { choiceIn, type Picked, SURFACES, surfaceCaption } from "./surfaces.ts";
import type { Choice, GalleryEntry, GalleryFamily, GalleryState, Surface } from "./types.ts";

const loaders = import.meta.glob<Record<string, unknown>>("../../.ui-gallery/gallery/*.tsx");

const isFamily = (value: unknown, id: string): value is GalleryFamily =>
  typeof value === "object" && value !== null && (value as { id?: unknown }).id === id;

async function loadEntry(query: URLSearchParams): Promise<GalleryEntry | undefined> {
  const id = query.get("family") ?? "";
  const load = loaders[`../../.ui-gallery/gallery/${id}.tsx`];
  const module = load ? await load() : {};
  const family = Object.values(module).find((value) => isFamily(value, id));
  return family?.entries.find((e) => e.name === query.get("entry"));
}

function focusAll(root: HTMLElement, selector: string) {
  for (const el of root.querySelectorAll(selector)) {
    el.classList.add("sh-focus");
    for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
      up.classList.add("sh-focus-within");
    }
  }
}

function force(root: HTMLElement, state: GalleryState) {
  if (state.open) root.querySelector<HTMLElement>(state.open)?.click();
  if (state.mark) {
    const [selector, name, value] = state.mark;
    root.querySelector(selector)?.setAttribute(name, value);
  }
  // After the opened list has drawn, so that its items can be the focused ones.
  const { focus } = state;
  if (focus) setTimeout(() => focusAll(root, focus));
}

const Drawn = ({ render }: { render: () => ReactNode }) => render();

interface StateProps {
  surface: Surface;
  state: GalleryState;
  choice: Picked;
}

function State({ surface, state, choice }: StateProps) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (frame.current) force(frame.current, state);
  }, [state]);
  const { width, library } = SURFACES[surface];
  return (
    <figure className="stage-state" style={width ? { width } : undefined}>
      <figcaption>{state.label}</figcaption>
      <div
        ref={frame}
        className="stage-frame"
        data-surface={surface}
        data-inset={state.inset ? "" : undefined}
        style={state.room ? { paddingBottom: state.room } : undefined}
      >
        <ShProvider
          pluginId="gallery"
          surface={library}
          density={choice.density as ShDensity}
          look={choice.look as ShLook}
        >
          <ShErrorGuard title={`${state.label} did not draw`}>
            <Drawn render={state.render} />
          </ShErrorGuard>
        </ShProvider>
      </div>
    </figure>
  );
}

function Panels({ entry, choice }: { entry: GalleryEntry; choice: Picked }) {
  return entry.panels.map((panel) => (
    <section key={`${panel.surface}-${panel.states[0]?.label}`} className="stage-panel">
      <h2>{surfaceCaption(panel.surface)}</h2>
      <div className="stage-states">
        {panel.states.map((state) => (
          <State key={state.label} surface={panel.surface} state={state} choice={choice} />
        ))}
      </div>
    </section>
  ));
}

// The page that holds the frame gives it the height of what it draws.
function useFitFrame(content: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const frame = window.frameElement as HTMLElement | null;
    const target = content.current;
    if (!frame || !target) return;
    const observer = new ResizeObserver(() => {
      frame.style.height = `${target.offsetHeight}px`;
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [content]);
}

// The page sends a new choice when the reader switches it.
function useChoice(choices: Choice[]): Picked {
  const [choice, setChoice] = useState(() => choiceIn(location.search, choices));
  useEffect(() => {
    const onMessage = (event: MessageEvent<{ choice?: Picked }>) => {
      if (event.origin !== location.origin || !event.data?.choice) return;
      setChoice(choiceIn(`?${new URLSearchParams(event.data.choice)}`, choices));
    };
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [choices]);
  return choice;
}

/** Draws the entry the address names (`?family=…&entry=…`, with the choice of each prop). */
export default function Stage({ choices }: { choices: Choice[] }) {
  const [entry, setEntry] = useState<GalleryEntry>();
  const choice = useChoice(choices);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    loadEntry(new URLSearchParams(location.search)).then(setEntry);
  }, []);
  useFitFrame(content);
  // Each choice draws the states again from scratch, so that each forced state is forced again.
  return (
    <div id="stage" ref={content}>
      {entry && <Panels key={Object.values(choice).join(" ")} entry={entry} choice={choice} />}
    </div>
  );
}
