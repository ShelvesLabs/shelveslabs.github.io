// Where the UI Studio lives on the site, and the words its page shows around it.

export const STUDIO = {
  key: "packages/ui/studio/index",
  route: "/packages/ui/studio/",
  label: "UI Studio",
  // The editor itself, in a page of its own so that the site's styles stay out of it.
  app: "/packages/ui/studio/app/",
};

export const STUDIO_STRINGS = {
  title: "UI Studio",
  description:
    "Build screens out of the real @shelveslabs/ui components, with made-up test data and local interactions, and export them as a readable React and TypeScript app.",
  intro:
    "Put the library's own components together on a Quick Access panel, a side panel, a page or a dialog at the Steam Deck's size, feed them test data, try them, and export the result as a small React and TypeScript app that builds without the Studio. Nothing here talks to Steam, a host or a server, and the project stays in your browser until you save it to a file.",
  open: "Open the Studio in a window of its own",
  frame: "UI Studio",
  noscript: "The UI Studio needs JavaScript: it draws the library's components in the browser.",
};
