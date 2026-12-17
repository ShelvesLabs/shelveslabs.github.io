import type { Element } from "hast";
import { defineHastPlugin } from "satteri";
import { slugify } from "./slug.ts";

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

function anchor(id: string, label: string): Element {
  return {
    type: "element",
    tagName: "a",
    properties: { className: ["anchor"], href: `#${id}`, ariaLabel: label },
    children: [{ type: "text", value: "#" }],
  };
}

function idOf(node: Element, text: string): string {
  const given = node.properties?.id;
  return typeof given === "string" ? given : slugify(text);
}

/**
 * Gives every heading an id, the one written as `{#id}` or its slug, numbered when it repeats, and
 * every heading below the title a link to itself.
 */
export function headings(anchorLabel: string) {
  return () => {
    const seen = new Map<string, number>();
    const unique = (id: string) => {
      const count = seen.get(id) ?? 0;
      seen.set(id, count + 1);
      return count ? `${id}-${count}` : id;
    };
    return defineHastPlugin({
      name: "headings",
      element: {
        filter: HEADINGS,
        visit(node, ctx) {
          const id = unique(idOf(node, ctx.textContent(node)) || `section-${seen.size + 1}`);
          ctx.setProperty(node, "id", id);
          if (node.tagName !== "h1") ctx.appendChild(node, anchor(id, anchorLabel));
        },
      },
    });
  };
}
