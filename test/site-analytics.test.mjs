import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { counter } from "../scripts/analytics.mjs";
import { assemble } from "../scripts/site.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const strings = JSON.parse(readFileSync(join(ROOT, "content/strings.json"), "utf8"));
const site = JSON.parse(readFileSync(join(ROOT, "content/site.json"), "utf8"));

const ON = { provider: "goatcounter", code: "shelveslabs", publicStats: true };
const labels = { text: strings.analytics, stats: strings["analytics.stats"] };
const SNIPPET =
  '<script data-goatcounter="https://shelveslabs.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>';
const NAV = {
  developers: [{ title: "Overview", pages: ["developers/index"] }],
  footer: { guides: [] },
};
const PAGES = [
  { rel: "index.md", text: "# Home\n" },
  { rel: "developers/index.md", text: "# Guides\n" },
];

function assembled(analytics) {
  const result = assemble({ nav: NAV, strings, site, pages: PAGES, assets: [], analytics });
  return { files: new Map(result.files), counting: result.counting };
}

describe("Site analytics", () => {
  it("builds a non-blocking snippet for the site code", () => {
    assert.equal(counter.render(ON, labels).snippet, SNIPPET);
  });

  it("turns counting off for a missing or bad configuration", () => {
    const off = [
      null,
      undefined,
      { ...ON, code: "" },
      { provider: "goatcounter" },
      { ...ON, provider: "other" },
      { ...ON, code: "a.b" },
      { ...ON, code: "a/b" },
    ];
    for (const cfg of off) {
      assert.deepEqual(counter.render(cfg, labels), { snippet: "", notice: "", summary: "off" });
    }
  });

  it("writes the notice with a link to the public statistics", () => {
    assert.equal(
      counter.render(ON, labels).notice,
      `<p class="foot-bottom analytics-note">${strings.analytics} (GoatCounter) · <a href="https://shelveslabs.goatcounter.com">${strings["analytics.stats"]}</a>.</p>`,
    );
  });

  it("writes the notice without a link when the statistics are not public", () => {
    assert.equal(
      counter.render({ ...ON, publicStats: false }, labels).notice,
      `<p class="foot-bottom analytics-note">${strings.analytics} (GoatCounter).</p>`,
    );
  });

  it("summarizes counting as on with the site code", () => {
    assert.equal(counter.render(ON, labels).summary, "on (shelveslabs)");
  });

  it("puts the snippet in every head and the notice in the footer only", () => {
    const { files, counting } = assembled(ON);
    assert.equal(counting, "on (shelveslabs)");
    const page = String(files.get("developers/index.html"));
    const notFound = String(files.get("404.html"));
    assert.ok(page.includes(`${SNIPPET}\n</head>`));
    assert.ok(notFound.includes(`${SNIPPET}\n</head>`));
    const notice = counter.render(ON, labels).notice;
    assert.ok(page.includes(`${notice}\n</div></footer>`));
    assert.ok(!notFound.includes("analytics-note"));
    const rest = page.replace(SNIPPET, "").replace(notice, "");
    assert.doesNotMatch(rest, /goatcounter/i);
  });

  it("leaves out the snippet and the notice when counting is off", () => {
    const { files, counting } = assembled(null);
    assert.equal(counting, "off");
    for (const [path, data] of files) {
      if (!path.endsWith(".html")) continue;
      assert.doesNotMatch(String(data), /goatcounter|analytics-note/i, path);
    }
  });

  it("keeps the counter's name out of the interface strings", () => {
    for (const [key, value] of Object.entries(strings)) {
      assert.doesNotMatch(value, /goatcounter/i, key);
    }
  });
});
