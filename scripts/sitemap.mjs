// The sitemap, the robots file and the marker that keeps the page host from processing the tree.

/** The file whose presence tells the page host to serve the tree as it is. */
export const MARKER = ".nojekyll";

/** One entry per page at the site address. */
export function sitemap(pages, siteUrl) {
  const urls = pages.map((p) => `<url><loc>${siteUrl}${p.outDir}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** Everything allowed, the sitemap named. */
export function robots(siteUrl) {
  return `User-agent: *\nAllow: /\nSitemap: ${siteUrl}sitemap.xml\n`;
}
