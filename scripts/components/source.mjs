// Where the UI library comes from: the installed package for its types and stylesheets, and its
// gallery, which is not published with it and is read from a clone of the library at the same tag.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

export const UI_PACKAGE = "@shelveslabs/ui";

/** The folder the library's repository is cloned into, at the tag of the installed version. */
export const UI_CLONE = ".ui-gallery";

/** The package folder and the gallery folder, for the site at `root`. */
export function uiSource(root) {
  const packageDir = realpathSync(join(root, "node_modules", UI_PACKAGE));
  const galleryDir = join(root, UI_CLONE, "gallery");
  if (!existsSync(galleryDir)) {
    const { version } = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
    throw new Error(`${UI_CLONE}/gallery is missing: clone the ui repository at v${version} there`);
  }
  return { packageDir, galleryDir };
}
