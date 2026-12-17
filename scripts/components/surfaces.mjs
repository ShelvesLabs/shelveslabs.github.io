// The gallery's surfaces: the name a sample shows under, its width on the Steam Deck in pixels, and
// the library surface its root takes. Read by the page builder and by the samples in the browser,
// as are the choices the samples can be drawn with.
export const SURFACES = {
  qam: { label: "Quick Access panel", width: 300, library: "qam" },
  sidecar: { label: "Side panel", width: 506, library: "sidecar" },
  nav: { label: "Settings navigation", width: 288, library: "page" },
  page: { label: "Page", width: 566, library: "page" },
  screen: { label: "Screen", width: 854, library: "page" },
  wide: { label: "Wide screen", width: 1100, library: "page" },
  modal: { label: "Dialog on the screen", width: 854, library: "modal" },
  inline: { label: "Inline", width: null, library: undefined },
};

/**
 * The provider props a reader can switch on the samples: the type that lists the values, read from
 * the published declarations, and the one the samples start with.
 */
export const CHOICES = [
  { key: "density", type: "ShDensity", initial: "native" },
  { key: "look", type: "ShLook", initial: "client" },
];

/**
 * The choice an address asks for, from `choices` with the values the types allow: a value outside
 * them gives the initial one.
 */
export function choiceIn(query, choices) {
  return Object.fromEntries(
    choices.map(({ key, values, initial }) => {
      const asked = query.get(key);
      return [key, values.includes(asked) ? asked : initial];
    }),
  );
}

/** "Quick Access panel, 300 px", or the bare name for a surface with no width of its own. */
export function surfaceCaption(surface) {
  const { label, width } = SURFACES[surface];
  return width ? `${label}, ${width} px` : label;
}
