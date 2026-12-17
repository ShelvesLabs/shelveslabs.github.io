import type { Element, ElementContent } from "hast";
import { defineHastPlugin } from "satteri";

const isCode = (node: ElementContent): node is Element =>
  node.type === "element" && node.tagName === "code";

function languageOf(code: Element): string {
  const classes = code.properties?.className;
  const found = Array.isArray(classes)
    ? classes.find((c) => String(c).startsWith("language-"))
    : "";
  return String(found ?? "").slice("language-".length);
}

const LINE_CLASS: Record<string, string> = { "+": "d-add", "-": "d-del" };

// A diff block marks its added and removed lines.
function diffLines(text: string): ElementContent[] {
  return text.split("\n").flatMap((line, i): ElementContent[] => {
    const className = LINE_CLASS[line[0] ?? ""];
    const content: ElementContent = className
      ? {
          type: "element",
          tagName: "span",
          properties: { className: [className] },
          children: [{ type: "text", value: line }],
        }
      : { type: "text", value: line };
    return i === 0 ? [content] : [{ type: "text", value: "\n" }, content];
  });
}

/** Puts a copy button on every code block. */
export function codeBlocks(copyLabel: string) {
  return defineHastPlugin({
    name: "code-blocks",
    element: {
      filter: ["pre"],
      visit(pre, ctx) {
        const code = pre.children.find(isCode);
        if (!code) return;
        const text = ctx.textContent(code).replace(/\n$/, "");
        const children =
          languageOf(code) === "diff" ? diffLines(text) : [{ type: "text" as const, value: text }];
        const button: Element = {
          type: "element",
          tagName: "button",
          properties: { type: "button", className: ["copy"], dataCopy: "" },
          children: [{ type: "text", value: copyLabel }],
        };
        const block: Element = {
          type: "element",
          tagName: "div",
          properties: { className: ["code"] },
          children: [button, { ...pre, children: [{ ...code, children }] }],
        };
        ctx.replaceNode(pre, block);
      },
    },
  });
}

/** Lets a wide table scroll on its own. */
export const tables = defineHastPlugin({
  name: "tables",
  element: {
    filter: ["table"],
    visit(table, ctx) {
      ctx.wrapNode(table, {
        type: "element",
        tagName: "div",
        properties: { className: ["table-wrap"] },
        children: [],
      });
    },
  },
});
