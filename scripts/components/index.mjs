// The components area of the UI library's pages: its Markdown, the samples' files and the list
// its sidebar filters.
import { navOrder, publishedOnly, sectionsOf } from "../content.mjs";
import { stageFiles } from "./client.mjs";
import { readGallery } from "./gallery.mjs";
import { AREA, FOLDER, areaGroups, entryPage, indexPage, slugOf } from "./pages.mjs";
import { uiSource } from "./source.mjs";
import { CHOICES } from "./surfaces.mjs";
import { typeReader } from "./types.mjs";

export const AREA_INDEX = `${FOLDER}/index`;

/** Whether a published section of the navigation lists the area. */
export function listsArea(nav) {
  const { nav: live } = publishedOnly(nav, []);
  return sectionsOf(live).some((section) => navOrder(live, section).includes(AREA_INDEX));
}

/** The area's pages and files, read from the library installed in the site at `root`. */
export async function componentsArea(root, strings) {
  const { packageDir, galleryDir } = uiSource(root);
  const families = await readGallery(root, galleryDir);
  const { describe, literals } = typeReader(packageDir);
  const choices = CHOICES.map((choice) => ({ ...choice, values: literals(choice.type) }));
  const pages = [{ rel: `${AREA_INDEX}.md`, text: indexPage(families, strings) }];
  for (const family of families) {
    for (const entry of family.entries) {
      pages.push({
        rel: `${FOLDER}/${slugOf(entry.name)}.md`,
        text: entryPage(entry, family, describe, strings, choices),
      });
    }
  }
  const assets = await stageFiles(root, { packageDir, galleryDir }, families, strings, choices);
  return { pages, assets, groups: areaGroups(families) };
}

/** The site's input with the area's pages, files and sidebar list added. */
export function withArea(input, area) {
  return {
    ...input,
    pages: [...input.pages, ...area.pages],
    assets: [...input.assets, ...area.assets],
    areas: { [AREA]: { groups: area.groups, script: "assets/components.js" } },
  };
}
