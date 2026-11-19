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

/** The registry the site renders with. */
export const standardDirectives = { cards, buttons };
