// The site's Markdown subset. Raw HTML never passes through: every character of text is escaped.
import { standardDirectives } from "./directives.mjs";
import { escapeHtml, plainText, slugify } from "./text.mjs";

export { escapeHtml, slugify, standardDirectives };

const CALLOUTS = new Set(["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"]);
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w+-]*)\s*$/;
const HEADING = /^(#{1,6})\s+(.*?)\s*$/;
const HR = /^ {0,3}([-*_])(\s*\1){2,}\s*$/;
const LIST_ITEM = /^( *)([-*+]|\d{1,9}[.)])( +|$)/;
const TABLE_SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const DIRECTIVE_OPEN = /^:::\s*([a-z][a-z0-9-]*)\s*$/;
const DIRECTIVE_CLOSE = /^:::\s*$/;
const QUOTE = /^ {0,3}>/;

function indentOf(line) {
  return line.length - line.trimStart().length;
}

function isBlank(line) {
  return line.trim() === "";
}

function startsBlock(line) {
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    HR.test(line) ||
    QUOTE.test(line) ||
    DIRECTIVE_OPEN.test(line) ||
    LIST_ITEM.test(line)
  );
}

class Renderer {
  constructor(options = {}) {
    this.resolveLink = options.resolveLink ?? ((href) => href);
    this.expand = options.expand ?? ((text) => text);
    this.labels = {
      copy: "Copy",
      NOTE: "Note",
      TIP: "Tip",
      IMPORTANT: "Important",
      WARNING: "Warning",
      CAUTION: "Caution",
      anchor: "Link to this section",
      ...options.labels,
    };
    this.inlineTokens = options.inlineTokens ?? {};
    this.directives = options.directives ?? {};
    this.headings = [];
    this.ids = new Map();
    this.codeBlocks = 0;
  }

  inline(raw) {
    const stash = [];
    const keep = (html) => `\u0000${stash.push(html) - 1}\u0000`;
    let s = this.expand(raw);
    s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, _ticks, code) =>
      keep(
        `<code>${escapeHtml(code.trim() === "" ? code : code.replace(/^ (.*) $/, "$1"))}</code>`,
      ),
    );
    s = s.replace(/\\([\\`*_[\]{}()#+\-.!|<>])/g, (_, ch) => keep(escapeHtml(ch)));
    s = s.replace(/\[\[([a-z]+):([a-z0-9-]+)\]\]/g, (whole, kind, value) => {
      const fn = this.inlineTokens[kind];
      if (!fn) throw new Error(`unknown inline token ${whole}`);
      return keep(fn(value));
    });
    s = s.replace(/<(https?:\/\/[^\s>]+)>/g, (_, url) =>
      keep(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`),
    );
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) =>
      keep(`<img src="${escapeHtml(this.resolveLink(src))}" alt="${escapeHtml(alt)}">`),
    );
    s = s.replace(/\[((?:[^\][]|\[[^\]]*\])+)\]\(([^)\s]+)\)/g, (_, text, href) => {
      const url = this.resolveLink(href);
      const external = /^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith("mailto:");
      const rel = external ? ' rel="noopener"' : "";
      return keep(
        `<a href="${escapeHtml(url)}"${rel}>${this.inlineFormat(escapeHtml(text), stash)}</a>`,
      );
    });
    s = escapeHtml(s);
    s = this.inlineFormat(s, stash);
    // oxlint-disable-next-line no-control-regex -- NUL is the stash placeholder (see keep()).
    return s.replace(/\u0000(\d+)\u0000/g, (_, n) => stash[Number(n)]);
  }

  inlineFormat(s) {
    return s
      .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*(?=\S)([^*]*?\S)\*(?!\w)/g, "$1<em>$2</em>")
      .replace(/(^|[^\w])_(?=\S)([^_]*?\S)_(?!\w)/g, "$1<em>$2</em>")
      .replace(/ {2,}\n/g, "<br>\n");
  }

  heading(level, rawText) {
    const explicit = /\s*\{#([a-z0-9][a-z0-9-]*)\}\s*$/.exec(rawText);
    const text = explicit ? rawText.slice(0, explicit.index) : rawText;
    const html = this.inline(text);
    let id = explicit ? explicit[1] : slugify(html);
    if (!id) id = `section-${this.headings.length + 1}`;
    const seen = this.ids.get(id) ?? 0;
    this.ids.set(id, seen + 1);
    if (seen) id = `${id}-${seen}`;
    this.headings.push({ level, id, text: plainText(html) });
    if (level === 1) return `<h1 id="${id}">${html}</h1>`;
    return `<h${level} id="${id}">${html}<a class="anchor" href="#${id}" aria-label="${escapeHtml(this.labels.anchor)}">#</a></h${level}>`;
  }

  code(lang, lines) {
    this.codeBlocks += 1;
    const cls = lang ? ` class="language-${escapeHtml(lang)}"` : "";
    let body;
    if (lang === "diff") {
      body = lines
        .map((l) => {
          const e = escapeHtml(l);
          if (l.startsWith("+")) return `<span class="d-add">${e}</span>`;
          if (l.startsWith("-")) return `<span class="d-del">${e}</span>`;
          return e;
        })
        .join("\n");
    } else {
      body = escapeHtml(lines.join("\n"));
    }
    return `<div class="code"><button type="button" class="copy" data-copy>${escapeHtml(this.labels.copy)}</button><pre><code${cls}>${body}</code></pre></div>`;
  }

  splitRow(line) {
    let row = line.trim();
    if (row.startsWith("|")) row = row.slice(1);
    if (row.endsWith("|") && !row.endsWith("\\|")) row = row.slice(0, -1);
    const cells = [];
    let cur = "";
    let inCode = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === "\\" && row[i + 1] === "|") {
        cur += "|";
        i++;
        continue;
      }
      if (ch === "`") inCode = !inCode;
      if (ch === "|" && !inCode) {
        cells.push(cur.trim());
        cur = "";
        continue;
      }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  table(lines) {
    const head = this.splitRow(lines[0]);
    const aligns = this.splitRow(lines[1]).map((c) =>
      c.endsWith(":") ? (c.startsWith(":") ? "center" : "right") : "",
    );
    const th = head
      .map(
        (c, i) =>
          `<th${aligns[i] ? ` style="text-align:${aligns[i]}"` : ""}>${this.inline(c)}</th>`,
      )
      .join("");
    const rows = lines.slice(2).map((l) => {
      const cells = this.splitRow(l);
      return `<tr>${head.map((_, i) => `<td${aligns[i] ? ` style="text-align:${aligns[i]}"` : ""}>${this.inline(cells[i] ?? "")}</td>`).join("")}</tr>`;
    });
    return `<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  }

  blockquote(lines) {
    const inner = lines.map((l) => l.replace(/^ {0,3}> ?/, ""));
    const m = /^\[!([A-Z]+)\]\s*$/.exec(inner[0] ?? "");
    if (m && CALLOUTS.has(m[1])) {
      const kind = m[1].toLowerCase();
      const label = escapeHtml(this.labels[m[1]]);
      return `<div class="callout callout-${kind}" role="note"><p class="callout-title">${label}</p>${this.blocks(inner.slice(1))}</div>`;
    }
    return `<blockquote>${this.blocks(inner)}</blockquote>`;
  }

  /** A `::: name` block: the registered directive, or a generic block carrying the name. */
  directive(name, lines) {
    const fn = this.directives[name];
    if (fn) return fn(lines, this);
    return `<div class="blk-${name}">${this.blocks(lines)}</div>`;
  }

  /** Collects one list (same marker type at the base indent) starting at `start`. */
  collectList(lines, start) {
    const first = LIST_ITEM.exec(lines[start]);
    const st = {
      base: first[1].length,
      ordered: /\d/.test(first[2]),
      items: [],
      loose: false,
      current: null,
      sawBlank: false,
      i: start,
    };
    while (st.i < lines.length && this.listStep(st, lines)) {
      // listStep advances st.i and returns false at the end of the list
    }
    const tag = st.ordered ? "ol" : "ul";
    const firstStart = st.items[0].start;
    const startAttr = st.ordered && firstStart !== 1 ? ` start="${firstStart}"` : "";
    const lis = st.items.map((it) => this.listItem(it, st.loose));
    return { html: `<${tag}${startAttr}>${lis.join("")}</${tag}>`, next: st.i };
  }

  /** Consumes one line of a list; returns false when the line ends the list. */
  listStep(st, lines) {
    const line = lines[st.i];
    const m = LIST_ITEM.exec(line);
    if (m && isSibling(st, m)) return startItem(st, line, m);
    if (isBlank(line)) return listBlank(st, lines);
    if (indentOf(line) >= st.current.indent) {
      if (st.sawBlank && !/^\s*$/.test(st.current.lines.at(-2) ?? "x")) st.loose = true;
      st.current.lines.push(line.slice(st.current.indent));
      st.i++;
      return true;
    }
    if (isLazyIndented(st, line) || isLazyContinuation(st, line)) {
      st.current.lines.push(paragraphLine(line));
      st.i++;
      return true;
    }
    return false;
  }

  listItem(it, loose) {
    const task = /^\[([ xX])\]\s+/.exec(it.lines[0]);
    if (task) it.lines[0] = it.lines[0].slice(task[0].length);
    const body = this.blocks(it.lines, { tight: !loose });
    if (!task) return `<li>${body}</li>`;
    const checked = task[1] === " " ? "" : " checked";
    return `<li class="task"><input type="checkbox" disabled${checked}> ${body}</li>`;
  }

  // Block readers: each returns { html, next } when the block at lines[i] is theirs, else null.

  readFence(lines, i) {
    const fence = FENCE.exec(lines[i]);
    if (!fence) return null;
    const indent = indentOf(lines[i]);
    const close = new RegExp(`^ {0,3}${fence[1][0]}{${fence[1].length},}\\s*$`);
    const body = [];
    let j = i + 1;
    while (j < lines.length && !close.test(lines[j])) {
      body.push(lines[j].slice(Math.min(indent, indentOf(lines[j]))));
      j++;
    }
    return { html: this.code(fence[2], body), next: j + 1 };
  }

  readHeading(lines, i) {
    const h = HEADING.exec(lines[i]);
    if (!h) return null;
    return { html: this.heading(h[1].length, h[2].replace(/\s+#+\s*$/, "")), next: i + 1 };
  }

  readRule(lines, i) {
    return HR.test(lines[i]) ? { html: "<hr>", next: i + 1 } : null;
  }

  readDirective(lines, i) {
    const dir = DIRECTIVE_OPEN.exec(lines[i]);
    if (!dir) return null;
    const body = [];
    let j = i + 1;
    let depth = 1;
    while (j < lines.length) {
      if (DIRECTIVE_OPEN.test(lines[j])) depth++;
      else if (DIRECTIVE_CLOSE.test(lines[j]) && --depth === 0) break;
      body.push(lines[j++]);
    }
    if (j >= lines.length) throw new Error(`unclosed ::: ${dir[1]} block`);
    return { html: this.directive(dir[1], body), next: j + 1 };
  }

  readQuote(lines, i) {
    if (!QUOTE.test(lines[i])) return null;
    const body = [];
    let j = i;
    while (j < lines.length && QUOTE.test(lines[j])) body.push(lines[j++]);
    return { html: this.blockquote(body), next: j };
  }

  readTable(lines, i) {
    if (!startsTable(lines, i)) return null;
    const body = [lines[i], lines[i + 1]];
    let j = i + 2;
    while (j < lines.length && !isBlank(lines[j]) && lines[j].includes("|")) body.push(lines[j++]);
    return { html: this.table(body), next: j };
  }

  readList(lines, i) {
    return LIST_ITEM.test(lines[i]) ? this.collectList(lines, i) : null;
  }

  readParagraph(lines, i, tight) {
    const para = [paragraphLine(lines[i])];
    let j = i + 1;
    while (
      j < lines.length &&
      !isBlank(lines[j]) &&
      !startsBlock(lines[j]) &&
      !startsTable(lines, j)
    ) {
      para.push(paragraphLine(lines[j++]));
    }
    // The last line's trailing spaces end the paragraph, never a line break.
    const html = this.inline(para.join("\n").trimEnd());
    return { html: tight ? html : `<p>${html}</p>`, next: j };
  }

  readBlock(lines, i, tight) {
    for (const read of BLOCK_READERS) {
      const block = this[read](lines, i);
      if (block) return block;
    }
    return this.readParagraph(lines, i, tight);
  }

  blocks(lines, { tight = false } = {}) {
    const out = [];
    let i = 0;
    while (i < lines.length) {
      if (isBlank(lines[i])) {
        i++;
        continue;
      }
      const block = this.readBlock(lines, i, tight);
      out.push(block.html);
      i = block.next;
    }
    return out.join("\n");
  }
}

const BLOCK_READERS = [
  "readFence",
  "readHeading",
  "readRule",
  "readDirective",
  "readQuote",
  "readTable",
  "readList",
];

/** A paragraph line without its indentation; two or more trailing spaces stay, as a hard break. */
function paragraphLine(line) {
  const text = line.trim();
  return / {2,}$/.test(line) && text !== "" ? `${text}  ` : text;
}

function startsTable(lines, i) {
  return lines[i].includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1]);
}

function isSibling(st, m) {
  return m[1].length === st.base && /\d/.test(m[2]) === st.ordered;
}

function startItem(st, line, m) {
  if (st.current && st.sawBlank) st.loose = true;
  const indent = st.base + m[2].length + Math.max(1, Math.min(m[3].length, 4));
  st.current = {
    indent,
    lines: [line.slice(Math.min(line.length, indent))],
    start: st.ordered ? Number.parseInt(m[2], 10) : null,
  };
  st.items.push(st.current);
  st.sawBlank = false;
  st.i++;
  return true;
}

/** Blank lines stay in the item when the list goes on after them. */
function listBlank(st, lines) {
  let j = st.i + 1;
  while (j < lines.length && isBlank(lines[j])) j++;
  if (j >= lines.length) return false;
  const nm = LIST_ITEM.exec(lines[j]);
  const sibling = nm && isSibling(st, nm);
  if (!sibling && indentOf(lines[j]) < st.current.indent) return false;
  for (let k = st.i; k < j; k++) st.current.lines.push("");
  st.sawBlank = true;
  st.i = j;
  return true;
}

function isLazyIndented(st, line) {
  return !st.sawBlank && indentOf(line) > st.base && !startsBlock(line.trimStart());
}

function isLazyContinuation(st, line) {
  if (st.sawBlank || startsBlock(line) || indentOf(line) > st.base) return false;
  const last = st.current.lines.at(-1);
  return st.current.lines.length > 0 && !isBlank(last) && !/^\s*```/.test(line);
}

/**
 * Renders Markdown to HTML. Options: `resolveLink`, `expand` (build-time text), `labels`,
 * `inlineTokens` (`[[kind:value]]` by kind) and `directives` (`::: name` blocks by name).
 */
export function renderMarkdown(src, options = {}) {
  const r = new Renderer(options);
  const html = r.blocks(src.replace(/\r\n?/g, "\n").split("\n"));
  return { html, headings: r.headings, codeBlocks: r.codeBlocks };
}
