// Fails when a package the site documents has a release the site does not show yet. The versions
// are the ones in src/versions.ts: the UI library as installed, the others as the pages state them.
import { gapsOf, type Pin, type Tags } from "../src/published.ts";
import { VERSIONS } from "../src/versions.ts";

const pins: Pin[] = Object.entries(VERSIONS).map(([name, pinned]) => ({ name, pinned }));

const REGISTRY = "https://registry.npmjs.org";

async function tagsOf(name: string): Promise<[string, Tags]> {
  const response = await fetch(`${REGISTRY}/-/package/${name}/dist-tags`);
  if (!response.ok) throw new Error(`${name}: the registry answered ${response.status}`);
  return [name, (await response.json()) as Tags];
}

const registry = new Map(await Promise.all(pins.map((pin) => tagsOf(pin.name))));
const gaps = gapsOf(pins, (name) => registry.get(name));

for (const pin of pins) console.log(`${pin.name}: ${pin.pinned}`);
for (const gap of gaps) {
  console.error(`${gap.name}: the site shows ${gap.pinned}, the registry serves ${gap.published}`);
}
const counted = `${pins.length} ${pins.length === 1 ? "package" : "packages"}`;
console.log(`Published: ${counted}, ${gaps.length} behind.`);
process.exitCode = gaps.length > 0 ? 1 : 0;
