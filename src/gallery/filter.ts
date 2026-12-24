// The components list in the sidebar: it filters as you type and the arrow keys move through it.
// Without the script it is a plain list of links.

export interface Listed<T = unknown> {
  terms: string;
  el?: T;
}

export interface ListedGroup<T = unknown> {
  family: string;
  items: Listed<T>[];
  el?: T;
}

const normalized = (text: string) => text.trim().toLowerCase();

/** Whether an entry shows for `query`: its names or its family hold the text. */
export function matches(query: string, terms: string, family: string): boolean {
  const q = normalized(query);
  return q === "" || terms.includes(q) || family.includes(q);
}

/** The entries of `groups` that show for `query`, group by group; empty groups are left out. */
export function filtered<T>(groups: ListedGroup<T>[], query: string): ListedGroup<T>[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => matches(query, item.terms, group.family)),
    }))
    .filter((group) => group.items.length > 0);
}

interface State {
  input: HTMLInputElement;
  groups: ListedGroup<HTMLElement>[];
  all: HTMLElement[];
  options: HTMLElement[];
  active: number;
  none: HTMLElement;
}

function listOf(root: HTMLElement): ListedGroup<HTMLElement>[] {
  return [...root.querySelectorAll<HTMLElement>(".cmp-group")].map((el) => ({
    el,
    family: el.dataset.family ?? "",
    items: [...el.querySelectorAll("a")].map((a) => ({ el: a, terms: a.dataset.terms ?? "" })),
  }));
}

function show(state: State, query: string): HTMLElement[] {
  const shown = new Set(filtered(state.groups, query).flatMap((g) => g.items.map((i) => i.el)));
  for (const group of state.groups) {
    for (const item of group.items)
      item.el?.parentElement?.toggleAttribute("hidden", !shown.has(item.el));
    group.el?.toggleAttribute("hidden", !group.items.some((item) => shown.has(item.el)));
  }
  state.none.hidden = shown.size > 0;
  return state.all.filter((option) => shown.has(option));
}

const MOVES: Record<string, (at: number, count: number) => number> = {
  ArrowDown: (at, count) => (at + 1) % count,
  ArrowUp: (at, count) => (at - 1 + count) % count,
  Home: () => 0,
  End: (_at, count) => count - 1,
};

/** Marks the option at `at` as the active one; out of range, none is. */
function select(state: State, at: number) {
  state.options[state.active]?.removeAttribute("aria-selected");
  state.active = at;
  const option = state.options[at];
  if (!option) {
    state.input.removeAttribute("aria-activedescendant");
    return;
  }
  option.setAttribute("aria-selected", "true");
  state.input.setAttribute("aria-activedescendant", option.id);
  option.scrollIntoView({ block: "nearest" });
}

function onKey(state: State, event: KeyboardEvent) {
  const move = MOVES[event.key];
  const count = state.options.length;
  if (event.key === "Enter") state.options[state.active]?.click();
  else if (move && count) select(state, move(state.active, count));
  else return;
  event.preventDefault();
}

function onInput(state: State) {
  select(state, -1);
  state.options = show(state, state.input.value);
  if (state.input.value.trim()) select(state, 0);
}

// The options sit straight in their group for a screen reader, so the list between them steps out.
function asGroup(el: HTMLElement) {
  const list = el.querySelector("ul");
  el.setAttribute("role", "group");
  el.setAttribute("aria-labelledby", list?.getAttribute("aria-labelledby") ?? "");
  list?.removeAttribute("aria-labelledby");
  list?.setAttribute("role", "none");
}

function asListbox(list: HTMLElement, state: State) {
  list.setAttribute("role", "listbox");
  for (const group of state.groups) if (group.el) asGroup(group.el);
  for (const option of state.options) {
    option.setAttribute("role", "option");
    option.tabIndex = -1;
    option.parentElement?.setAttribute("role", "none");
  }
  state.input.hidden = false;
  state.input.setAttribute("role", "combobox");
  list.setAttribute("aria-labelledby", "cmp-title");
  state.input.setAttribute("aria-controls", list.id);
  state.input.setAttribute("aria-expanded", "true");
  state.input.setAttribute("aria-autocomplete", "list");
}

/** With the script, the field drives the list as a listbox. */
export function wireFilter(box: HTMLElement) {
  const input = box.querySelector<HTMLInputElement>(".cmp-filter");
  const list = box.querySelector<HTMLElement>(".cmp-list");
  const none = box.querySelector<HTMLElement>(".cmp-none");
  if (!input || !list || !none) return;
  const groups = listOf(list);
  const all = groups.flatMap((g) => g.items.flatMap((item) => (item.el ? [item.el] : [])));
  const state: State = { input, groups, all, options: all, active: -1, none };
  input.addEventListener("input", () => onInput(state));
  input.addEventListener("keydown", (event) => onKey(state, event));
  asListbox(list, state);
}
