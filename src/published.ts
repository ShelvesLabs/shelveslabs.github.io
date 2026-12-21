// Compares the versions the site is built from with the ones the registry serves, so that a release
// the site has not taken yet shows up as a failed check instead of an out-of-date page.

export interface Pin {
  name: string;
  /** The exact version the site installs. */
  pinned: string;
}

/** The registry's dist-tags of a package, such as `{ latest: "0.5.0", next: "0.6.0-rc.1" }`. */
export type Tags = Readonly<Record<string, string>>;

export interface Gap {
  name: string;
  pinned: string;
  published: string;
}

const partsOf = (version: string) => {
  const [core = "", pre] = version.split("-", 2);
  return { core: core.split(".").map(Number), pre: pre?.split(".") ?? [] };
};

// One identifier of a pre-release: numbers by value, below any text.
const compareId = (x: string, y: string): number => {
  const [a, b] = [/^\d+$/.test(x), /^\d+$/.test(y)];
  if (a && b) return Number(x) - Number(y);
  if (a !== b) return a ? -1 : 1;
  return x.localeCompare(y);
};

// A release is above its pre-releases; a shorter pre-release is below a longer one it begins.
const comparePre = (a: string[], b: string[]): number => {
  if (!a.length || !b.length) return b.length - a.length;
  const order = a.map((id, at) => (at < b.length ? compareId(id, b[at] as string) : 0));
  return order.find((each) => each !== 0) ?? a.length - b.length;
};

/** Semantic version order: negative when `a` is older than `b`. */
export function compare(a: string, b: string): number {
  const [x, y] = [partsOf(a), partsOf(b)];
  for (let at = 0; at < 3; at++) {
    const order = (x.core[at] ?? 0) - (y.core[at] ?? 0);
    if (order) return order;
  }
  return comparePre(x.pre, y.pre);
}

/**
 * The version the site should show: `latest`, or `next` when the site already follows a
 * pre-release and `next` is newer.
 */
export function wanted(pinned: string, tags: Tags): string | undefined {
  const { latest, next } = tags;
  const follows = pinned.includes("-") && next !== undefined;
  if (follows && (latest === undefined || compare(next, latest) > 0)) return next;
  return latest;
}

/** The pins that are behind what the registry serves. */
export function gapsOf(pins: Pin[], tagsOf: (name: string) => Tags | undefined): Gap[] {
  return pins.flatMap(({ name, pinned }) => {
    const tags = tagsOf(name);
    const published = tags && wanted(pinned, tags);
    return published && compare(pinned, published) < 0 ? [{ name, pinned, published }] : [];
  });
}

/** A GitHub release as the releases API lists it. */
export interface Release {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
}

/**
 * The newest release and the newest pre-release of a repository, as tags like the registry's: the
 * `v` of the tag left out, drafts ignored.
 */
export function tagsFromReleases(releases: Release[]): Tags {
  const newest = (list: Release[]) =>
    list
      .map((release) => release.tag_name.replace(/^v/, ""))
      .sort(compare)
      .at(-1);
  const shown = releases.filter((release) => !release.draft);
  const latest = newest(shown.filter((release) => !release.prerelease));
  const next = newest(shown.filter((release) => release.prerelease));
  return { ...(latest ? { latest } : {}), ...(next ? { next } : {}) };
}
