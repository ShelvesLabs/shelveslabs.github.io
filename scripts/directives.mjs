// The site's directives. A directive takes its block's lines and the renderer and returns HTML.
import { escapeHtml } from "./text.mjs";

function listItemsOf(lines) {
  return lines.filter((l) => /^[-*]\s+/.test(l)).map((l) => l.replace(/^[-*]\s+/, ""));
}

/** `- [Title](page.md): text` or `- **Title**: text`, one card each. */
export function cards(lines, r) {
  const items = listItemsOf(lines).map((item) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)\s*(?::|—)?\s*([\s\S]*)$/.exec(item);
    if (link) {
      const href = escapeHtml(r.resolveLink(link[2]));
      return `<a class="card card-link" href="${href}"><h3>${r.inline(link[1])}</h3><p>${r.inline(link[3])}</p></a>`;
    }
    const plain = /^\*\*(.+?)\*\*\s*(?::|—)?\s*([\s\S]*)$/.exec(item);
    if (!plain) throw new Error(`card item must start with a link or **title**: ${item}`);
    return `<div class="card"><h3>${r.inline(plain[1])}</h3><p>${r.inline(plain[2])}</p></div>`;
  });
  return `<div class="grid">${items.join("")}</div>`;
}

/** `- [Label](page.md)`, one button each; the first one is primary. */
export function buttons(lines, r) {
  const items = listItemsOf(lines).map((item, i) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(item.trim());
    if (!link) throw new Error(`button item must be a single link: ${item}`);
    const cls = i === 0 ? "btn primary" : "btn";
    return `<a class="${cls}" href="${escapeHtml(r.resolveLink(link[2]))}">${r.inline(link[1])}</a>`;
  });
  return `<div class="cta">${items.join("")}</div>`;
}

function choiceRadio(key, value, initial) {
  const checked = value === initial ? " checked" : "";
  const input = `<input type="radio" name="cmp-${escapeHtml(key)}" value="${escapeHtml(value)}"${checked}>`;
  return `<label>${input} ${escapeHtml(value)}</label>`;
}

// `choice: key | Legend | value value | initial`: a group of radios the script shows.
function choiceGroup(line) {
  const [key, legend, values, initial] = line.slice("choice: ".length).split(" | ");
  const radios = values.split(" ").map((value) => choiceRadio(key, value, initial));
  return `<fieldset class="cmp-choice" data-choice="${escapeHtml(key)}"><legend>${escapeHtml(legend)}</legend>${radios.join("")}</fieldset>`;
}

/**
 * A component's live samples: `family:`, `entry:`, `title:` and `stage:` lines, `choice:` lines
 * for the props the reader can switch, then one `- Surface: state; state` item per panel. The
 * list is what shows without the script, which puts the frame that draws the states in its place
 * and shows the choices.
 */
export function samples(lines, r) {
  const field = (key) => lines.find((l) => l.startsWith(`${key}: `))?.slice(key.length + 2) ?? "";
  const panels = listItemsOf(lines).map((item) => `<li>${r.inline(item)}</li>`);
  const data = ["family", "entry", "title"].map((key) => `data-${key}="${escapeHtml(field(key))}"`);
  const stage = escapeHtml(r.resolveLink(field("stage")));
  const choices = lines.filter((l) => l.startsWith("choice: ")).map(choiceGroup);
  const options = choices.length ? `<div class="cmp-options" hidden>${choices.join("")}</div>` : "";
  const states = `<ul class="cmp-states">${panels.join("")}</ul>`;
  return `<div class="cmp-samples" ${data.join(" ")} data-stage="${stage}">${options}${states}</div>`;
}

/** The registry the site renders with. */
export const standardDirectives = { cards, buttons, samples };
