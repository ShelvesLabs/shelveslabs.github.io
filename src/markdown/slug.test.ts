import { describe, expect, it } from "vitest";
import { slugify } from "./slug.ts";

describe("slugify", () => {
  it("slugs headings like the code host", () => {
    expect(slugify("Start a new plugin")).toBe("start-a-new-plugin");
    expect(slugify("What `shps dev` does")).toBe("what-shps-dev-does");
    expect(slugify("Ação rápida: 2.0!")).toBe("acao-rapida-20");
  });

  it("keeps dashes and joins runs of space", () => {
    expect(slugify("API 4 -> 5   guide")).toBe("api-4-5-guide");
  });
});
