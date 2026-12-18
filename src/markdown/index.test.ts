import { describe, expect, it } from "vitest";
import { renderInline, renderMarkdown } from "./index.ts";

describe("renderMarkdown", () => {
  it("gives headings ids and anchor links below the title, explicit ids first", () => {
    const html = renderMarkdown("# Title\n\n## Install it {#get}\n\n## Usage\n\n## Usage");
    expect(html).toContain('<h1 id="title">Title</h1>');
    expect(html).toContain(
      '<h2 id="get">Install it<a class="anchor" href="#get" aria-label="Link to this section">#</a></h2>',
    );
    expect(html).toContain('<h2 id="usage">');
    expect(html).toContain('<h2 id="usage-1">');
  });

  it("gives fenced code a copy button and keeps it verbatim", () => {
    const html = renderMarkdown("```ts\nconst a = 1 < 2;\n```");
    expect(html.trim()).toBe(
      '<div class="code"><button type="button" class="copy" data-copy="">Copy</button><pre><code class="language-ts">const a = 1 &lt; 2;</code></pre></div>',
    );
  });

  it("marks added and removed lines of a diff block", () => {
    const html = renderMarkdown("```diff\n-old\n+new\n same\n```");
    expect(html).toContain(
      '<span class="d-del">-old</span>\n<span class="d-add">+new</span>\n same',
    );
  });

  it("lets a wide table scroll on its own, keeping pipes in code", () => {
    const html = renderMarkdown("| Type |\n| --- |\n| `a \\| b` |");
    expect(html).toMatch(/^<div class="table-wrap"><table>/);
    expect(html).toContain("<code>a | b</code>");
  });

  it("renders task items and keeps quotes and dashes as written", () => {
    const html = renderMarkdown('- [x] done -- "yes"');
    expect(html).toContain('<li class="task-list-item">');
    expect(html).toContain('done -- "yes"');
  });
});

describe("renderInline", () => {
  it("drops the paragraph around one line", () => {
    expect(renderInline("Uses `ShRow`.")).toBe("Uses <code>ShRow</code>.");
  });
});
