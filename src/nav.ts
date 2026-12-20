// The sections, their sidebars and the footer links. A page under a section's folder is listed in
// its sidebar; a section left out of `PUBLISHED` keeps its pages in the content but is not built.

export interface NavGroup {
  title: string;
  pages: string[];
}

export interface Section {
  id: string;
  /** The folder its pages sit under, when it is not the id: a section can own a subfolder. */
  folder?: string;
  label: string;
  banner: string;
  groups: NavGroup[];
}

const PREVIEW =
  "Developer preview: the spec, the host contract and the tools in these guides are drafts and may still change.";

// In the order of the top bar.
const SECTIONS: Section[] = [
  {
    id: "developers",
    label: "Developers",
    banner: PREVIEW,
    groups: [
      {
        title: "Overview",
        pages: ["developers/index", "developers/concepts", "developers/migrating-from-host-1x"],
      },
      {
        title: "Start a new plugin",
        pages: [
          "developers/new-plugin/index",
          "developers/new-plugin/project-layout",
          "developers/new-plugin/registering",
          "developers/new-plugin/ui-and-settings",
          "developers/new-plugin/surfaces",
          "developers/new-plugin/languages",
          "developers/new-plugin/backend",
          "developers/new-plugin/own-integrations",
          "developers/new-plugin/platforms",
          "developers/new-plugin/testing",
          "developers/new-plugin/packaging",
          "developers/new-plugin/releasing",
          "developers/new-plugin/checklist",
        ],
      },
      {
        title: "Distribute",
        pages: [
          "developers/publish",
          "developers/licensing",
          "developers/conformance",
          "developers/reference",
        ],
      },
    ],
  },
  {
    id: "packages",
    label: "Packages",
    banner:
      "Pre-release: the UI library is in beta and installs from the next tag; the other packages are stable.",
    groups: [
      {
        title: "Packages",
        pages: [
          "packages/index",
          "packages/deck-shelves-api",
          "packages/data",
          "packages/deck-shelves-core",
          "packages/quicklayer-core",
        ],
      },
      {
        title: "Guides",
        pages: ["packages/side-tab-for-a-plugin", "packages/migrating-api-4-to-5"],
      },
    ],
  },
  {
    id: "ui",
    folder: "packages/ui",
    label: "UI library",
    banner:
      "Pre-release: @shelveslabs/ui is in beta and installs from the next tag; the guides follow the published version.",
    groups: [
      {
        title: "UI library",
        pages: [
          "packages/ui",
          "packages/ui/catalog/index",
          "packages/ui/components/index",
          "packages/ui/studio/index",
        ],
      },
      {
        title: "Guides",
        pages: [
          "packages/ui/guides/looks-and-theming",
          "packages/ui/guides/focus-and-the-gamepad",
          "packages/ui/guides/client-pieces-first",
          "packages/ui/guides/surfaces",
          "packages/ui/guides/declared-settings",
          "packages/ui/guides/without-react",
        ],
      },
    ],
  },
  {
    id: "deck-shelves",
    label: "Deck Shelves",
    banner:
      "Beta notes: Deck Shelves 3.5.0-beta.1 is a pre-release and needs a Steam client build that runs ES modules.",
    groups: [
      {
        title: "Deck Shelves",
        pages: [
          "deck-shelves/index",
          "deck-shelves/screenshots",
          "deck-shelves/shelves",
          "deck-shelves/filters",
          "deck-shelves/profiles-and-backup",
        ],
      },
    ],
  },
  {
    id: "quicklayer",
    label: "QuickLayer",
    banner: "QuickLayer 0.1.0 is out: these pages describe how it works.",
    groups: [
      {
        title: "QuickLayer",
        pages: [
          "quicklayer/index",
          "quicklayer/screenshots",
          "quicklayer/sessions",
          "quicklayer/ranking",
          "quicklayer/capture",
        ],
      },
    ],
  },
];

const PUBLISHED = new Set(["packages", "ui", "deck-shelves", "quicklayer"]);

export const FOOTER_LINKS = [
  { page: "packages/index", label: "Packages" },
  { page: "packages/ui", label: "UI library" },
  { page: "deck-shelves/index", label: "Deck Shelves 3.5 beta" },
  { page: "quicklayer/index", label: "QuickLayer" },
];

export const sections = SECTIONS.filter((section) => PUBLISHED.has(section.id));

/** The spec and the catalog are built elsewhere and belong with the developer guides. */
export const guidesPublished = PUBLISHED.has("developers");

/** The folder a section's pages sit under. */
export const folderOfSection = (section: Section) => section.folder ?? section.id;

/** The section a page sits in, by the longest section folder that holds it, published or not. */
function ownerOf(key: string): Section | undefined {
  const holds = (section: Section) => {
    const folder = folderOfSection(section);
    return key === folder || key.startsWith(`${folder}/`);
  };
  return SECTIONS.filter(holds).sort(
    (a, b) => folderOfSection(b).length - folderOfSection(a).length,
  )[0];
}

/** The published section a page belongs to. */
export function sectionOf(key: string): Section | undefined {
  const owner = ownerOf(key);
  return owner && PUBLISHED.has(owner.id) ? owner : undefined;
}

/** Whether a page sits in a section that is not published. */
export function isHeld(key: string): boolean {
  const owner = ownerOf(key);
  return owner !== undefined && !PUBLISHED.has(owner.id);
}

/** `developers/concepts` -> `/developers/concepts/`; an index page is its folder. */
export function routeOf(key: string): string {
  if (key === "index") return "/";
  return `/${key.replace(/\/index$/, "")}/`;
}

export function navOrder(section: Section): string[] {
  return section.groups.flatMap((group) => group.pages);
}

/** The address of a section's first page, which the top bar links to. */
export const homeOf = (section: Section) => routeOf(navOrder(section)[0] ?? "index");

/** Fails when a published section lists a missing page, or leaves out one under its folder. */
export function checkNav(keys: ReadonlySet<string>): void {
  for (const section of sections) {
    const listed = new Set(navOrder(section));
    const missing = [...listed].filter((key) => !keys.has(key));
    if (missing.length)
      throw new Error(`the ${section.id} sidebar lists missing pages: ${missing}`);
    const unlisted = [...keys].filter((key) => sectionOf(key) === section && !listed.has(key));
    if (unlisted.length) throw new Error(`pages missing in the ${section.id} sidebar: ${unlisted}`);
  }
}
