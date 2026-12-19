// The components area under the UI library's pages: one page per gallery entry.

export const UI_PACKAGE = "@shelveslabs/ui";

export const AREA = {
  key: "packages/ui/components/index",
  route: "/packages/ui/components/",
  label: "Components",
  // The page the samples draw in, apart from the site's styles.
  samples: "/packages/ui/samples/",
};

export const AREA_STRINGS = {
  title: "Components",
  description:
    "Every component and helper of @shelveslabs/ui, with live samples, props read from its types and uses to copy.",
  intro:
    "Every public value of `@shelveslabs/ui`, family by family: live samples of each state at the Steam Deck's size, the props read from the published types, and uses to copy. Pick one in the list, or type in the field above it to filter by name or family.",
  list: "Components",
  filter: "Filter components",
  none: "No component matches.",
  samples: "Samples",
  samplesOf: "Live samples of",
  samplesPage: "Component samples",
  props: "Props",
  noProps: "It takes no props.",
  signature: "Signature",
  parameters: "Parameters",
  types: "Types",
  usage: "Usage",
  example: "Example",
  with: "Used with",
  related: "In the same family",
  columns: ["Name", "Type", "Optional", "Default", "Description"],
  yes: "Yes",
};

/** `ShToggleRow` -> `sh-toggle-row`, the page's address in the area. */
export function slugOf(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

export const entryRoute = (name: string) => `${AREA.route}${slugOf(name)}/`;
