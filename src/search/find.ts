// Finds the places of the site that hold every word typed, the best first.

/** One place of the site: a page, or a heading of it. */
export interface Place {
  /** Its address, with the heading's fragment. */
  to: string;
  page: string;
  heading: string;
  text: string;
}

const WEIGHTS = { heading: 6, page: 4, text: 1 } as const;
type Part = keyof typeof WEIGHTS;
const PARTS = Object.keys(WEIGHTS) as Part[];

/** Lowercase, without accents. */
export const plain = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

export const wordsOf = (query: string) => plain(query).split(/\s+/).filter(Boolean);

// A match at the start of a word counts twice as much as one inside it.
function matchOf(text: string, word: string): number {
  const at = text.indexOf(word);
  if (at === -1) return 0;
  return at === 0 || /[^\p{L}\p{N}]/u.test(text[at - 1] ?? "") ? 2 : 1;
}

function scoreOf(place: Place, words: string[]): number {
  const texts = PARTS.map((part) => [WEIGHTS[part], plain(place[part])] as const);
  const each = words.map((word) =>
    texts.reduce((sum, [weight, text]) => sum + weight * matchOf(text, word), 0),
  );
  return each.includes(0) ? 0 : each.reduce((sum, score) => sum + score, 0);
}

export function find(places: readonly Place[], query: string, limit = 12): Place[] {
  const words = wordsOf(query);
  if (!words.length) return [];
  return places
    .map((place) => ({ place, score: scoreOf(place, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ place }) => place);
}

/** The part of the text around the first word found, for the result's second line. */
export function excerpt(text: string, query: string, length = 120): string {
  const at = Math.max(0, ...wordsOf(query).map((word) => plain(text).indexOf(word)));
  const from = at < length / 2 ? 0 : text.lastIndexOf(" ", at - length / 4) + 1;
  const cut = text.slice(from, from + length);
  return `${from ? "…" : ""}${cut.trim()}${from + length < text.length ? "…" : ""}`;
}
