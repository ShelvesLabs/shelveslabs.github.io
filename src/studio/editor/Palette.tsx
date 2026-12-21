// The components the Studio offers, by category, with a search. A click adds one.
import { useState } from "react";
import { CATALOG, CATEGORIES } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";

export function Palette({ onAdd }: { onAdd: (entry: CatalogEntry) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = CATALOG.filter(
    (entry) =>
      !q || entry.name.toLowerCase().includes(q) || entry.summary.toLowerCase().includes(q),
  );
  return (
    <section className="st-panel st-palette" aria-labelledby="st-palette-title">
      <h2 id="st-palette-title">Components</h2>
      <input
        className="st-input"
        type="search"
        placeholder="Search components"
        aria-label="Search components"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="st-scroll">
        {CATEGORIES.map((category) => {
          const entries = matches.filter((e) => e.category === category);
          if (!entries.length) return null;
          return (
            <div key={category} className="st-group">
              <h3>{category}</h3>
              <ul>
                {entries.map((entry) => (
                  <li key={entry.name}>
                    <button
                      type="button"
                      className="st-item"
                      title={entry.summary}
                      onClick={() => onAdd(entry)}
                    >
                      <code>{entry.name}</code>
                      <span>{entry.summary}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {!matches.length && <p className="st-muted">No component matches “{query}”.</p>}
      </div>
    </section>
  );
}
