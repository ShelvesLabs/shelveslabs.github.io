import { SITE } from "../site.ts";

export function GET() {
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${SITE.url}sitemap.xml\n`);
}
