// The packages with a reference page of their own, written by the build from their published types.

export interface ReferencePage {
  package: string;
  /** The package's folder under `packages/`, and the page's place in the navigation. */
  slug: string;
  key: string;
  route: string;
  label: string;
  /** What to know before reading it, as Markdown. */
  note?: string;
}

const pageOf = (name: string, slug: string): ReferencePage => ({
  package: name,
  slug,
  key: `packages/${slug}/reference`,
  route: `/packages/${slug}/reference/`,
  label: "Reference",
});

export const REFERENCES = [
  {
    ...pageOf("@deck-shelves/api", "deck-shelves-api"),
    note: "Deck Shelves 3.5 runs contract 5.0, and no release of Deck Shelves runs 5.1 or 5.2 yet: what is marked *Since 5.1.0* or *Since 5.2.0* is missing there. [The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/) says how one build works on all of them.",
  },
  pageOf("@shelveslabs/data", "data"),
];
