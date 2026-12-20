import { describe, expect, it } from "vitest";
import { catalogMarkdown, importPath } from "./catalog.ts";
import type { GalleryEntry, GalleryFamily } from "./types.ts";

const entry = (name: string, extra: Partial<GalleryEntry> = {}): GalleryEntry => ({
  name,
  entry: ".",
  summary: `${name} does one thing. And more.`,
  panels: [{ surface: "qam", states: [] }],
  examples: [],
  ...extra,
});

const families: GalleryFamily[] = [
  {
    id: "controls",
    title: "rows and controls",
    summary: "",
    entries: [
      entry("ShToggleRow", { client: "controls.ToggleRow" }),
      entry("ShTickRow"),
      entry("ShMeter", { entry: "./charts", panels: [{ surface: "page", states: [] }] }),
    ],
  },
  {
    id: "utilities",
    title: "utilities",
    summary: "",
    entries: [entry("useSh", { panels: [] })],
  },
];

describe("the UX catalog", () => {
  const page = catalogMarkdown(families);

  it("lists each piece under the surfaces it has samples for", () => {
    const qam = page.split("### Quick Access panel, 300 px")[1]?.split("###")[0] ?? "";
    expect(qam).toContain("[`ShToggleRow`](/packages/ui/components/sh-toggle-row/)");
    expect(qam).not.toContain("ShMeter");
    expect(page).toContain("### Page, 566 px");
    expect(page).not.toContain("### Inline");
  });

  it("puts the pieces that follow the client in a table with the client's component", () => {
    expect(page).toContain(
      "| [`ShToggleRow`](/packages/ui/components/sh-toggle-row/) | `controls.ToggleRow` |",
    );
    const own = page.split("### The library's own design")[1]?.split("## ")[0] ?? "";
    expect(own).toContain("ShTickRow");
    expect(own).not.toContain("ShToggleRow");
    expect(own).not.toContain("useSh");
  });

  it("groups the pieces by the entry they are imported from", () => {
    expect(page).toContain("- `@shelveslabs/ui/charts`: [`ShMeter`]");
    expect(page).toContain("- **Rows and controls**: ");
    expect(importPath(".")).toBe("@shelveslabs/ui");
  });

  it("lists what draws nothing apart, with its first sentence", () => {
    expect(page).toContain("- [`useSh`](/packages/ui/components/use-sh/): useSh does one thing.");
  });
});
