import { BUILT_PAGES, publishedPages } from "../docs.ts";
import { families } from "../gallery/library.ts";
import { entryRoute } from "../gallery/area.ts";
import { SITE } from "../site.ts";

/** One entry per page at the site's address. */
export async function GET() {
  const pages = await publishedPages();
  const routes = [
    ...pages.map((page) => page.route),
    ...BUILT_PAGES.map((page) => page.route),
    ...families.flatMap((family) => family.entries.map((entry) => entryRoute(entry.name))),
  ].sort();
  const urls = routes.map((route) => `<url><loc>${new URL(route, SITE.url).href}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "content-type": "application/xml" } });
}
