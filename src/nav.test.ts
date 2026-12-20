import { describe, expect, it } from "vitest";
import {
  checkNav,
  homeOf,
  isHeld,
  navOrder,
  routeOf,
  type Section,
  sectionOf,
  sections,
} from "./nav.ts";

const listed = () => new Set(sections.flatMap(navOrder));

describe("routeOf", () => {
  it("derives the route from the page key, an index page being its folder", () => {
    expect(routeOf("index")).toBe("/");
    expect(routeOf("packages/index")).toBe("/packages/");
    expect(routeOf("packages/ui")).toBe("/packages/ui/");
    expect(routeOf("packages/ui/components/index")).toBe("/packages/ui/components/");
  });
});

describe("sections", () => {
  it("builds only the published sections", () => {
    expect(sections.map((section) => section.id)).toEqual([
      "packages",
      "ui",
      "deck-shelves",
      "quicklayer",
    ]);
    expect(isHeld("developers/concepts")).toBe(true);
    expect(isHeld("packages/ui")).toBe(false);
    expect(isHeld("index")).toBe(false);
  });

  it("finds a page's section by its first folder", () => {
    expect(sectionOf("quicklayer/ranking")?.label).toBe("QuickLayer");
    expect(sectionOf("index")).toBeUndefined();
  });

  it("gives a section that owns a subfolder the pages under it", () => {
    expect(sectionOf("packages/ui")?.id).toBe("ui");
    expect(sectionOf("packages/ui/guides/surfaces")?.id).toBe("ui");
    expect(sectionOf("packages/ui/components/index")?.id).toBe("ui");
    expect(sectionOf("packages/data")?.id).toBe("packages");
    expect(sectionOf("packages/uikit")?.id).toBe("packages");
  });

  it("links each section from the top bar to its first page", () => {
    const home = (id: string) => sections.find((section) => section.id === id);
    expect(homeOf(home("ui") as Section)).toBe("/packages/ui/");
    expect(homeOf(home("packages") as Section)).toBe("/packages/");
  });
});

describe("checkNav", () => {
  it("passes when the sidebars and the pages agree", () => {
    expect(() => checkNav(listed())).not.toThrow();
  });

  it("fails on a listed page that is missing", () => {
    const keys = listed();
    keys.delete("quicklayer/ranking");
    expect(() => checkNav(keys)).toThrow(
      "the quicklayer sidebar lists missing pages: quicklayer/ranking",
    );
  });

  it("fails on a page its section does not list", () => {
    const keys = listed().add("packages/extra");
    expect(() => checkNav(keys)).toThrow("pages missing in the packages sidebar: packages/extra");
  });

  it("asks a page under a subfolder section to be listed there", () => {
    const keys = listed().add("packages/ui/guides/extra");
    expect(() => checkNav(keys)).toThrow(
      "pages missing in the ui sidebar: packages/ui/guides/extra",
    );
  });
});
