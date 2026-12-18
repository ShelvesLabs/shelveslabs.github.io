// The site's Markdown: the parser's features and the plugins every page goes through.
import { type Features, type HastPluginList, markdownToHtml } from "satteri";
import { STRINGS } from "../site.ts";
import { codeBlocks, tables } from "./blocks.ts";
import { headings } from "./headings.ts";

// `{#id}` sets a heading's id; quotes and dashes stay as written.
export const features: Features = { gfm: true, attributes: true, smartPunctuation: false };

export const hastPlugins = [
  headings(STRINGS.anchor),
  codeBlocks(STRINGS.copy),
  tables,
] satisfies HastPluginList;

/** Markdown written at build time, rendered like the pages. */
export function renderMarkdown(text: string): string {
  return markdownToHtml(text, { features, hastPlugins }).html;
}

/** One paragraph of Markdown, without the paragraph around it. */
export function renderInline(text: string): string {
  return renderMarkdown(text)
    .trim()
    .replace(/^<p>([\s\S]*)<\/p>$/, "$1");
}
