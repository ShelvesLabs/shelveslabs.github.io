import { describe, expect, it } from "vitest";
import { excerpt, find } from "./find.ts";
import { placesOf } from "./places.ts";

const MARKDOWN = `# Alerts

An [alert](/a/) follows a **shelf**.

## New alert {#new}

Asks for a name.

\`\`\`ts
const hidden = 1;
\`\`\`

## Its state

| Column |
|---|
| \`behind\` |
`;

const places = placesOf("/guide/", "Alerts", MARKDOWN);

describe("placesOf", () => {
  it("gives the page and each heading its address and its text", () => {
    expect(places.map(({ to, heading, text }) => [to, heading, text])).toEqual([
      ["/guide/", "", "An alert follows a shelf."],
      ["/guide/#new", "New alert", "Asks for a name."],
      ["/guide/#its-state", "Its state", "Column behind"],
    ]);
  });
});

describe("find", () => {
  it("wants every word, in any part of the place", () => {
    expect(find(places, "alert name").map(({ to }) => to)).toEqual(["/guide/#new"]);
    expect(find(places, "alert missing")).toEqual([]);
  });

  it("puts a heading above the text, without case or accents", () => {
    expect(find(places, "NÉW")[0]?.to).toBe("/guide/#new");
  });

  it("finds nothing for an empty query", () => {
    expect(find(places, "  ")).toEqual([]);
  });
});

describe("excerpt", () => {
  it("cuts a long text around the word found", () => {
    const text = `${"one two three ".repeat(20)}needle ${"four five ".repeat(20)}`;
    const cut = excerpt(text, "needle");
    expect(cut).toContain("needle");
    expect(cut.length).toBeLessThan(125);
  });
});
