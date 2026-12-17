// The files of the samples' frame: its page, its stylesheet and the script that draws a gallery
// entry's states with React and the library, one chunk per family.
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { escapeHtml } from "../text.mjs";
import { bundleOptions } from "./gallery.mjs";
import { STAGE } from "./pages.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = dirname(STAGE);

/** The frame script's entry: a loader per family, and the choices the pages offer. */
export function entryCode(galleryDir, families, choices) {
  const loaders = families.map(
    ({ id }) =>
      `  ${JSON.stringify(id)}: () => import(${JSON.stringify(join(galleryDir, `${id}.tsx`))}),`,
  );
  const call = `mountStage({\n${loaders.join("\n")}\n}, ${JSON.stringify(choices)});`;
  return `import { mountStage } from "./stage.jsx";\n${call}\n`;
}

async function scripts(root, galleryDir, families, choices) {
  const result = await build({
    ...bundleOptions(root),
    stdin: {
      contents: entryCode(galleryDir, families, choices),
      resolveDir: here,
      sourcefile: "stage.js",
    },
    outdir: join(root, OUT),
    entryNames: "stage",
    chunkNames: "[name]-[hash]",
    splitting: true,
    minify: true,
    platform: "browser",
    target: "es2022",
  });
  return result.outputFiles.map((file) => ({
    path: `${OUT}/${basename(file.path)}`,
    data: Buffer.from(file.contents),
  }));
}

/** The library's two sheets, the gallery's layout and the frame's own rules, in that order. */
function stylesheet({ packageDir, galleryDir }) {
  const { exports } = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
  const sheets = [
    join(packageDir, exports["./tokens.css"]),
    join(packageDir, exports["./base.css"]),
    join(galleryDir, "samples.css"),
    join(here, "stage.css"),
  ];
  return sheets.map((path) => readFileSync(path, "utf8")).join("\n");
}

const stagePage = (t) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="dark">
<title>${escapeHtml(t["components.stage"])}</title>
<link rel="stylesheet" href="stage.css">
<script type="module" src="stage.js"></script>
</head>
<body><div id="stage"></div></body>
</html>
`;

/**
 * The frame's files as `{ path, data }`, with paths from the site's root; `choices` are the ones
 * the pages offer, each with the values the types allow.
 */
export async function stageFiles(root, source, families, t, choices) {
  return [
    { path: STAGE, data: Buffer.from(stagePage(t)) },
    { path: `${OUT}/stage.css`, data: Buffer.from(stylesheet(source)) },
    ...(await scripts(root, source.galleryDir, families, choices)),
  ];
}
