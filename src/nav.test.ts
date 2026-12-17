import { describe, expect, it } from "vitest";
import { checkNav, isHeld, navOrder, routeOf, sectionOf, sections } from "./nav.ts";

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
});
