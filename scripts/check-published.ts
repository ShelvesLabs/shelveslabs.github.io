// Fails when a package or a plugin the site documents has a release the site does not show yet.
// The packages' versions are the ones in src/versions.ts (the UI library as installed, the others
// as the pages state them), compared with the registry; the plugins' are in src/releases.json,
// compared with each repository's GitHub releases.
import { gapsOf, type Pin, type Release, type Tags, tagsFromReleases } from "../src/published.ts";
import { RELEASES } from "../src/releases.ts";
import { VERSIONS } from "../src/versions.ts";

const pinsOf = (listed: Readonly<Record<string, string>>): Pin[] =>
  Object.entries(listed).map(([name, pinned]) => ({ name, pinned }));

const packages = pinsOf(VERSIONS);
const plugins = pinsOf(RELEASES);

const REGISTRY = "https://registry.npmjs.org";
const GITHUB = "https://api.github.com";

async function tagsOf(name: string): Promise<[string, Tags]> {
  const response = await fetch(`${REGISTRY}/-/package/${name}/dist-tags`);
  if (!response.ok) throw new Error(`${name}: the registry answered ${response.status}`);
  return [name, (await response.json()) as Tags];
}

// The workflow passes its own token, which only raises the rate limit; the repositories are public.
const token = process.env.GITHUB_TOKEN;
const headers: Record<string, string> = {
  accept: "application/vnd.github+json",
  ...(token ? { authorization: `Bearer ${token}` } : {}),
};

async function releasesOf(repo: string): Promise<[string, Tags]> {
  const response = await fetch(`${GITHUB}/repos/${repo}/releases?per_page=100`, { headers });
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`);
  return [repo, tagsFromReleases((await response.json()) as Release[])];
}

const published = new Map([
  ...(await Promise.all(packages.map((pin) => tagsOf(pin.name)))),
  ...(await Promise.all(plugins.map((pin) => releasesOf(pin.name)))),
]);
const pins = [...packages, ...plugins];
const gaps = gapsOf(pins, (name) => published.get(name));

for (const pin of pins) console.log(`${pin.name}: ${pin.pinned}`);
for (const gap of gaps) {
  console.error(
    `${gap.name}: the site shows ${gap.pinned}, the latest release is ${gap.published}`,
  );
}
console.log(
  `Published: ${packages.length} packages, ${plugins.length} plugins, ${gaps.length} behind.`,
);
process.exitCode = gaps.length > 0 ? 1 : 0;
