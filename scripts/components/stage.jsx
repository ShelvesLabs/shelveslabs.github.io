// The samples' frame: draws one gallery entry's states, each in its own library root on the
// surface it lives on, then forces the state the gallery describes.
import { ShErrorGuard, ShProvider } from "@shelveslabs/ui";
import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { choiceIn, SURFACES, surfaceCaption } from "./surfaces.mjs";

function focusAll(root, selector) {
  for (const el of root.querySelectorAll(selector)) {
    el.classList.add("sh-focus");
    for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
      up.classList.add("sh-focus-within");
    }
  }
}

function force(root, state) {
  if (state.open) root.querySelector(state.open)?.click();
  if (state.mark) {
    const [selector, name, value] = state.mark;
    root.querySelector(selector)?.setAttribute(name, value);
  }
  // After the opened list has drawn, so that its items can be the focused ones.
  if (state.focus) setTimeout(() => focusAll(root, state.focus));
}

const Drawn = ({ render }) => render();

function State({ surface, state, choice }) {
  const frame = useRef(null);
  useLayoutEffect(() => force(frame.current, state), [state]);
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
          density={choice.density}
          look={choice.look}
        >
          <ShErrorGuard title={`${state.label} did not draw`}>
            <Drawn render={state.render} />
          </ShErrorGuard>
        </ShProvider>
      </div>
    </figure>
  );
}

function Stage({ entry, choice }) {
  return entry.panels.map((panel, at) => (
    <section key={`${panel.surface}-${at}`} className="stage-panel">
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
function fitFrame(content) {
  const frame = window.frameElement;
  if (!frame) return;
  const fit = () => {
    frame.style.height = `${content.offsetHeight}px`;
  };
  new ResizeObserver(fit).observe(content);
}

const familyIn = (module, id) => Object.values(module).find((value) => value?.id === id);

// The page sends a new choice when the reader switches it; the states draw again from scratch so
// that each forced state is forced on the new drawing too.
function drawOnChoice(draw, choices) {
  addEventListener("message", (event) => {
    if (event.origin !== location.origin || !event.data?.choice) return;
    draw(choiceIn(new URLSearchParams(event.data.choice), choices));
  });
}

/**
 * Draws the entry the address names (`?family=…&entry=…`, with `density` and `look` when they
 * differ from the initial ones) from the family loaders given; `choices` holds the values the
 * library's types allow, the same the page offers.
 */
export async function mountStage(families, choices) {
  const query = new URLSearchParams(location.search);
  const id = query.get("family");
  const load = Object.hasOwn(families, id) ? families[id] : null;
  const family = load && familyIn(await load(), id);
  const entry = family?.entries.find((e) => e.name === query.get("entry"));
  if (!entry) return;
  const content = document.getElementById("stage");
  const root = createRoot(content);
  const draw = (choice) =>
    root.render(<Stage key={Object.values(choice).join(" ")} entry={entry} choice={choice} />);
  draw(choiceIn(query, choices));
  drawOnChoice(draw, choices);
  fitFrame(content);
}
