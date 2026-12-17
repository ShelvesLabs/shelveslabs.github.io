// The gallery's families as plain data: what the pages are written from. The samples themselves
// draw only in the browser.
import { join } from "node:path";
import { build } from "esbuild";
import { UI_PACKAGE } from "./source.mjs";

/**
 * esbuild options shared by the build-time and the browser bundles. The gallery sits outside the
 * site, so its imports of React and the library are resolved from the site's own install: one copy
 * of each in every bundle.
 */
export function bundleOptions(root) {
  return {
    absWorkingDir: root,
    bundle: true,
    write: false,
    format: "esm",
    jsx: "automatic",
    alias: { react: "react", "react-dom": "react-dom", [UI_PACKAGE]: UI_PACKAGE },
    define: { "process.env.NODE_ENV": '"production"' },
    logLevel: "silent",
  };
}

const stateOf = (state) => state.label;

const panelOf = (panel) => ({ surface: panel.surface, states: panel.states.map(stateOf) });

function entryOf(entry) {
  return {
    name: entry.name,
    entry: entry.entry,
    with: entry.with ?? [],
    parts: entry.parts ?? [],
    summary: entry.summary,
    panels: entry.panels.map(panelOf),
    examples: entry.examples,
  };
}

const familyOf = (family) => ({
  id: family.id,
  title: family.title,
  summary: family.summary,
  entries: family.entries.map(entryOf),
});

/** The families of `ui/gallery/index.ts`, in its order. */
export async function readGallery(root, galleryDir) {
  const result = await build({
    ...bundleOptions(root),
    entryPoints: [join(galleryDir, "index.ts")],
    platform: "neutral",
    mainFields: ["module", "main"],
  });
  const code = Buffer.from(result.outputFiles[0].contents).toString("base64");
  const { FAMILIES } = await import(`data:text/javascript;base64,${code}`);
  return FAMILIES.map(familyOf);
}
