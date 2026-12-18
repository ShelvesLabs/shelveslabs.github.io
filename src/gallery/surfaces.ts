// The gallery's surfaces: the name a sample shows under, its width on the Steam Deck in pixels,
// and the library surface its root takes. Read by the pages and by the samples in the browser.
import type { Choice, Surface } from "./types.ts";

type LibrarySurface = "qam" | "sidecar" | "page" | "modal" | undefined;

export const SURFACES: Record<Surface, { label: string; width?: number; library: LibrarySurface }> =
  {
    qam: { label: "Quick Access panel", width: 300, library: "qam" },
    sidecar: { label: "Side panel", width: 506, library: "sidecar" },
    nav: { label: "Settings navigation", width: 288, library: "page" },
    page: { label: "Page", width: 566, library: "page" },
    screen: { label: "Screen", width: 854, library: "page" },
    wide: { label: "Wide screen", width: 1100, library: "page" },
    modal: { label: "Dialog on the screen", width: 854, library: "modal" },
    inline: { label: "Inline", library: undefined },
  };

/** "Quick Access panel, 300 px", or the bare name for a surface with no width of its own. */
export function surfaceCaption(surface: Surface): string {
  const { label, width } = SURFACES[surface];
  return width ? `${label}, ${width} px` : label;
}

export type Picked = Record<string, string>;

/** The initial value of each choice. */
export function initialOf(choices: Choice[]): Picked {
  return Object.fromEntries(choices.map((choice) => [choice.key, choice.initial]));
}

/** The choice an address asks for; a value its type does not allow gives the initial one. */
export function choiceIn(search: string, choices: Choice[]): Picked {
  const query = new URLSearchParams(search);
  return Object.fromEntries(
    choices.map(({ key, values, initial }) => {
      const asked = query.get(key) ?? "";
      return [key, values.includes(asked) ? asked : initial];
    }),
  );
}

/** `href` with the choice in its query, leaving out what is still the initial value. */
export function addressFor(href: string, picked: Picked, initial: Picked): string {
  const url = new URL(href);
  for (const [key, value] of Object.entries(picked)) {
    if (value === initial[key]) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  return url.href;
}
