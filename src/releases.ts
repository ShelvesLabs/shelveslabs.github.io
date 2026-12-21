// The plugin releases the Deck Shelves and QuickLayer pages name. The versions live in
// src/releases.json, which Renovate keeps on each repository's GitHub releases, so the banners and
// the release notes follow a new release without an edit by hand.
import listed from "./releases.json" with { type: "json" };

export const RELEASES: Readonly<Record<string, string>> = listed;

export const PLUGINS = {
  "deck-shelves": { name: "Deck Shelves", repo: "santojon/Deck-Shelves" },
  quicklayer: { name: "QuickLayer", repo: "santojon/QuickLayer" },
} as const;

export type Plugin = keyof typeof PLUGINS;

/** The version of a plugin's newest release the site follows. */
export function versionOf(plugin: Plugin, releases = RELEASES): string {
  const { repo } = PLUGINS[plugin];
  const version = releases[repo];
  if (!version) throw new Error(`src/releases.json has no version of ${repo}`);
  return version;
}

/** A version with a pre-release part, such as `3.5.0-rc.2`. */
export const isPreRelease = (version: string) => version.includes("-");

/** The release's own page on GitHub. */
export function releasePage(plugin: Plugin, releases = RELEASES): string {
  return `https://github.com/${PLUGINS[plugin].repo}/releases/tag/v${versionOf(plugin, releases)}`;
}

/** The line at the top of a plugin's pages. */
export function bannerOf(plugin: Plugin, releases = RELEASES): string {
  const version = versionOf(plugin, releases);
  const pre = isPreRelease(version);
  if (plugin === "deck-shelves") {
    return pre
      ? `Deck Shelves ${version} is a pre-release and needs a Steam client build that runs ES modules.`
      : `Deck Shelves ${version} is out and needs a Steam client build that runs ES modules.`;
  }
  return pre
    ? `QuickLayer ${version} is a pre-release: these pages describe how it works.`
    : `QuickLayer ${version} is out: these pages describe how it works.`;
}

/** The note on a plugin's overview, as Markdown: the release, its page and what it needs. */
export function releaseNoteOf(plugin: Plugin, releases = RELEASES): string {
  const version = versionOf(plugin, releases);
  const page = releasePage(plugin, releases);
  const pre = isPreRelease(version);
  if (plugin === "deck-shelves") {
    const state = pre ? "is a pre-release, on its page in the" : "is out, on its page in the";
    return `Deck Shelves ${version} ${state} [releases](${page}). It needs a Steam client build that runs its interface as ES modules; on an earlier build, keep 3.4.2.`;
  }
  const state = pre ? "is a pre-release, on its page in the" : "is out, on its page in the";
  return `QuickLayer ${version} ${state} [releases](${page}). It needs a Steam client build that runs its interface as ES modules.`;
}
