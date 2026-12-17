/* Shelves Labs site: the components area. The sidebar list filters as you type and the arrow
   keys move through it; a component's samples load in a frame of their own. */

const normalized = (text) => text.trim().toLowerCase();

/** Whether an entry shows for `query`: its names or its family hold the text. */
export function matches(query, entry) {
  const q = normalized(query);
  return q === "" || entry.terms.includes(q) || entry.family.includes(q);
}

/** The entries of `groups` that show for `query`, group by group; empty groups are left out. */
export function filtered(groups, query) {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => matches(query, { ...item, family: group.family })),
    }))
    .filter((group) => group.items.length > 0);
}

function listOf(root) {
  return [...root.querySelectorAll(".cmp-group")].map((el) => ({
    el,
    family: el.dataset.family,
    items: [...el.querySelectorAll("a")].map((a) => ({ el: a, terms: a.dataset.terms })),
  }));
}

function show(groups, query, none) {
  const shown = new Set(filtered(groups, query).flatMap((g) => g.items.map((item) => item.el)));
  for (const group of groups) {
    for (const item of group.items) item.el.parentElement.hidden = !shown.has(item.el);
    group.el.hidden = !group.items.some((item) => shown.has(item.el));
  }
  none.hidden = shown.size > 0;
  return [...shown];
}

const MOVES = {
  ArrowDown: (at, count) => (at + 1) % count,
  ArrowUp: (at, count) => (at - 1 + count) % count,
  Home: () => 0,
  End: (_at, count) => count - 1,
};

/** Marks the option at `at` as the active one; out of range, none is. */
function select(state, at) {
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

function onKey(state, event) {
  const move = MOVES[event.key];
  const count = state.options.length;
  if (event.key === "Enter") state.options[state.active]?.click();
  else if (move && count) select(state, move(state.active, count));
  else return;
  event.preventDefault();
}

function onInput(state) {
  select(state, -1);
  state.options = show(state.groups, state.input.value, state.none);
  if (state.input.value.trim()) select(state, 0);
}

// The list works without the script as plain links; with it, the field drives it as a listbox.
function wireFilter(box) {
  const input = box.querySelector(".cmp-filter");
  const list = box.querySelector(".cmp-list");
  const groups = listOf(list);
  const options = groups.flatMap((g) => g.items.map((item) => item.el));
  const state = { input, groups, options, active: -1, none: box.querySelector(".cmp-none") };
  input.addEventListener("input", () => onInput(state));
  input.addEventListener("keydown", (event) => onKey(state, event));

  list.setAttribute("role", "listbox");
  for (const group of groups) group.el.setAttribute("role", "group");
  for (const option of options) {
    option.setAttribute("role", "option");
    option.tabIndex = -1;
    option.parentElement.setAttribute("role", "none");
  }
  input.hidden = false;
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-controls", list.id);
  input.setAttribute("aria-expanded", "true");
  input.setAttribute("aria-autocomplete", "list");
}

/** The choice an address asks for, each value kept only when the group allows it. */
export function choiceFrom(search, allowed, initial) {
  const query = new URLSearchParams(search);
  return Object.fromEntries(
    Object.entries(initial).map(([key, value]) => {
      const asked = query.get(key);
      return [key, allowed[key].includes(asked) ? asked : value];
    }),
  );
}

/** `href` with the choice in its query, leaving out what is still the initial value. */
export function addressFor(href, picked, initial) {
  const url = new URL(href);
  for (const [key, value] of Object.entries(picked)) {
    if (value === initial[key]) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  return url.href;
}

function choicesOf(box) {
  const groups = [...box.querySelectorAll(".cmp-choice")].map((group) => ({
    key: group.dataset.choice,
    radios: [...group.querySelectorAll("input")],
  }));
  const allowed = Object.fromEntries(groups.map((g) => [g.key, g.radios.map((r) => r.value)]));
  const initial = Object.fromEntries(
    groups.map((g) => [g.key, g.radios.find((r) => r.defaultChecked)?.value]),
  );
  return { groups, allowed, initial };
}

const checkedIn = (groups) =>
  Object.fromEntries(groups.map((g) => [g.key, g.radios.find((r) => r.checked)?.value]));

function check(groups, picked) {
  for (const g of groups)
    for (const radio of g.radios) radio.checked = radio.value === picked[g.key];
}

// A drawn frame redraws in place; one still loading takes the choice from its address.
function redraw(frame, choices) {
  const picked = checkedIn(choices.groups);
  history.replaceState(history.state, "", addressFor(location.href, picked, choices.initial));
  if (frame.dataset.drawn) frame.contentWindow.postMessage({ choice: picked }, location.origin);
  else frame.src = addressFor(frame.src, picked, {});
}

// The frame draws the states with the library's own styles, apart from the page's.
function wireSamples(box) {
  const { family, entry, title, stage } = box.dataset;
  const choices = choicesOf(box);
  const picked = choiceFrom(location.search, choices.allowed, choices.initial);
  check(choices.groups, picked);
  const frame = document.createElement("iframe");
  frame.className = "cmp-frame";
  frame.title = title;
  frame.loading = "lazy";
  frame.src = `${stage}?${new URLSearchParams({ family, entry, ...picked })}`;
  frame.addEventListener("load", () => {
    frame.dataset.drawn = "true";
    box.querySelector(".cmp-states").hidden = true;
  });
  box.addEventListener("change", () => redraw(frame, choices));
  box.append(frame);
  const options = box.querySelector(".cmp-options");
  if (options) options.hidden = false;
}

if (typeof document !== "undefined") {
  for (const box of document.querySelectorAll(".cmp-search")) wireFilter(box);
  for (const box of document.querySelectorAll(".cmp-samples")) wireSamples(box);
}
