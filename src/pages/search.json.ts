import { publishedPages } from "../docs.ts";
import { AREA, entryRoute } from "../gallery/area.ts";
import { CATALOG, CATALOG_STRINGS } from "../gallery/catalog.ts";
import { firstSentence } from "../gallery/entry-page.ts";
import { families } from "../gallery/library.ts";
import { referencePlaces } from "../reference/read.ts";
import type { Place } from "../search/find.ts";
import { placesOf, textOf } from "../search/places.ts";
import { STUDIO, STUDIO_STRINGS } from "../studio/route.ts";

const placeOf = (to: string, page: string, text: string): Place => ({
  to,
  page,
  heading: "",
  text: textOf(text),
});

/** What the search looks through, fetched when it opens. */
export async function GET() {
  const pages = await publishedPages();
  const places = [
    ...pages.flatMap(({ route, title, entry }) => placesOf(route, title, entry.body ?? "")),
    placeOf(CATALOG.route, CATALOG_STRINGS.title, CATALOG_STRINGS.intro),
    placeOf(STUDIO.route, STUDIO_STRINGS.title, STUDIO_STRINGS.intro),
    placeOf(AREA.route, AREA.label, ""),
    ...families.flatMap((family) =>
      family.entries.map((entry) =>
        placeOf(entryRoute(entry.name), entry.name, firstSentence(entry.summary)),
      ),
    ),
    ...referencePlaces(),
  ];
  return new Response(JSON.stringify(places), { headers: { "content-type": "application/json" } });
}
