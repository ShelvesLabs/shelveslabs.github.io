// Link resolution from source paths, and the checker of the built site.

/** Segments of a posix path with `.` and `..` resolved; a leading `..` is kept. */
function segmentsOf(path) {
  const out = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === ".." && out.length && out.at(-1) !== "..") out.pop();
    else out.push(seg);
  }
  return out;
}

/** `developers/x` + `../publish.md` -> `developers/publish.md`. */
export function joinPath(dir, path) {
  return segmentsOf(`${dir}/${path}`).join("/");
}

/** The folder of a posix path; empty for a file at the root. */
export function dirOf(path) {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}

/** Relative URL from one output directory (`a/b/`) to another path (`c/` or `assets/x.css`). */
export function relUrl(fromDir, to) {
  const from = segmentsOf(fromDir);
  const target = segmentsOf(to);
  let i = 0;
  while (i < from.length && i < target.length && from[i] === target[i]) i++;
  const rel = [...from.slice(i).map(() => ".."), ...target.slice(i)].join("/");
  const isDir = to === "" || to.endsWith("/");
  if (rel === "") return isDir ? "./" : (target.at(-1) ?? "");
  return isDir ? `${rel}/` : rel;
}

/** One page's link resolver: a `.md` path becomes the target's relative route. */
export function linkResolver(page, byKey) {
  return (href) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//") || href.startsWith("#"))
      return href;
    const [path, hash = ""] = href.split("#");
    const suffix = hash ? `#${hash}` : "";
    if (path.startsWith("/")) return relUrl(page.outDir, path.slice(1)) + suffix;
    if (!path.endsWith(".md"))
      throw new Error(`${page.rel}: relative link must point at a .md page: ${href}`);
    const targetRel = joinPath(dirOf(page.rel), path);
    const target = byKey.get(targetRel.replace(/\.md$/, ""));
    if (!target) throw new Error(`${page.rel}: link to a missing page: ${href}`);
    return relUrl(page.outDir, target.outDir) + suffix;
  };
}

/** Every element id of a page. */
export function idsOf(html) {
  const ids = new Set();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
  return ids;
}

/** Every link and resource address of a page, outside code blocks. */
export function linksOf(html) {
  const links = [];
  const stripped = html.replace(/<pre[\s\S]*?<\/pre>/g, "");
  for (const m of stripped.matchAll(/\s(href|src)="([^"]*)"/g))
    links.push(m[2].replace(/&amp;/g, "&"));
  return links;
}

export function isExternal(url) {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//");
}

function targetOf(site, fromFile, path) {
  const base = path.startsWith("/") ? joinPath("", path) : joinPath(dirOf(fromFile), path);
  if (site.exists(base) && site.isDirectory(base)) return joinPath(base, "index.html");
  return base;
}

/** `decode(text)`, or null when the text holds a malformed escape. */
function decoded(decode, text) {
  try {
    return decode(text);
  } catch {
    return null;
  }
}

function checkLink(site, file, url, ids) {
  const [path, hash] = url.split("#");
  const decodedPath = path === "" ? "" : decoded(decodeURI, path);
  if (decodedPath === null) return `broken link ${url}`;
  const target = path === "" ? file : targetOf(site, file, decodedPath);
  if (!site.exists(target)) return `broken link ${url}`;
  if (hash && target.endsWith(".html") && !ids(target).has(decoded(decodeURIComponent, hash))) {
    return `missing anchor ${url}`;
  }
  return null;
}

/** The problems of a built tree, as `file: message`, with the counts of pages and links. */
export function checkLinks(site) {
  const problems = [];
  const files = site.pages();
  const cache = new Map();
  const ids = (file) => {
    if (!cache.has(file)) cache.set(file, idsOf(site.read(file)));
    return cache.get(file);
  };
  let count = 0;
  for (const file of files) {
    if (file === "404.html") continue;
    const internal = linksOf(site.read(file)).filter((u) => u !== "" && !isExternal(u));
    count += internal.length;
    for (const url of internal) {
      const problem = checkLink(site, file, url, ids);
      if (problem) problems.push(`${file}: ${problem}`);
    }
  }
  return { problems, files: files.length, links: count };
}
