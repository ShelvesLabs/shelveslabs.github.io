// The search dialog: the index is fetched the first time it opens.
import { excerpt, find, type Place } from "./find.ts";

let loading: Promise<Place[]> | undefined;

const load = () => {
  loading ??= fetch("/search.json").then((response) => response.json());
  loading.catch(() => {
    loading = undefined;
  });
  return loading;
};

function resultOf(place: Place, query: string): HTMLLIElement {
  const link = document.createElement("a");
  link.href = place.to;
  const title = document.createElement("strong");
  title.textContent = place.heading ? `${place.page} › ${place.heading}` : place.page;
  const text = document.createElement("span");
  text.textContent = excerpt(place.text, query);
  link.append(title, text);
  const item = document.createElement("li");
  item.append(link);
  return item;
}

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** The arrows go through the field and the results, and stop at both ends. */
function step(event: KeyboardEvent, stops: HTMLElement[]) {
  const by = STEPS[event.key];
  if (!by) return;
  event.preventDefault();
  stops[stops.indexOf(document.activeElement as HTMLElement) + by]?.focus();
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable]");

const isShortcut = (event: KeyboardEvent) =>
  (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
  (event.key === "/" && !isTyping(event.target));

export function wireSearch(button: HTMLButtonElement, dialog: HTMLDialogElement) {
  const input = dialog.querySelector("input") as HTMLInputElement;
  const list = dialog.querySelector("ul") as HTMLUListElement;
  const status = dialog.querySelector("[role=status]") as HTMLElement;
  const { none = "", failed = "" } = status.dataset;
  const links = () => [...list.querySelectorAll("a")];

  async function show() {
    const query = input.value;
    const places = await load();
    if (query !== input.value) return;
    const found = find(places, query);
    list.replaceChildren(...found.map((place) => resultOf(place, query)));
    status.textContent = query.trim() && !found.length ? none : "";
  }

  const update = () =>
    show().catch(() => {
      status.textContent = failed;
    });

  const open = () => {
    dialog.showModal();
    input.select();
    void update();
  };

  button.hidden = false;
  button.addEventListener("click", open);
  input.addEventListener("input", update);
  dialog.addEventListener("keydown", (event) => step(event, [input, ...links()]));
  dialog.addEventListener("click", (event) => {
    const closes = (event.target as Element).closest("a, [data-close]");
    if (event.target === dialog || closes) dialog.close();
  });
  dialog.querySelector("form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    links()[0]?.click();
  });
  document.addEventListener("keydown", (event) => {
    if (dialog.open || !isShortcut(event)) return;
    event.preventDefault();
    open();
  });
}
