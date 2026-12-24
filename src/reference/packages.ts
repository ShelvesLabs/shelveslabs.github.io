// The packages with a reference page of their own, written by the build from their published types.

export interface ReferencePage {
  package: string;
  /** The package's folder under `packages/`, and the page's place in the navigation. */
  slug: string;
  key: string;
  route: string;
  label: string;
}

const pageOf = (name: string, slug: string): ReferencePage => ({
  package: name,
  slug,
  key: `packages/${slug}/reference`,
  route: `/packages/${slug}/reference/`,
  label: "Reference",
});

export const REFERENCES = [
  pageOf("@deck-shelves/api", "deck-shelves-api"),
  pageOf("@shelveslabs/data", "data"),
];
