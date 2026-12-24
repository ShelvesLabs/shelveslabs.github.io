// The library's color tokens the project sets for all its screens; the others keep the look's own.
import { COLOR_TOKENS, type ColorToken } from "../catalog/tokens.ts";
import type { Studio } from "./store.ts";

const TOKENS = Object.keys(COLOR_TOKENS) as ColorToken[];

function Color({ token, studio }: { token: ColorToken; studio: Studio }) {
  const value = studio.project.tokens?.[token];
  const set = (next?: string) =>
    studio.change((p) => {
      const { [token]: _old, ...rest } = p.tokens ?? {};
      return { ...p, tokens: next ? { ...rest, [token]: next } : rest };
    });
  return (
    <tr>
      <th scope="row">
        {COLOR_TOKENS[token]}
        <br />
        <code className="st-prop-name">{token}</code>
      </th>
      <td>
        <input
          type="color"
          aria-label={COLOR_TOKENS[token]}
          value={value ?? "#808080"}
          data-unset={value ? undefined : ""}
          onChange={(e) => set(e.target.value)}
        />
      </td>
      <td>
        {value ? (
          <button type="button" className="st-link" onClick={() => set()}>
            Use the look's own
          </button>
        ) : (
          <span className="st-muted">the look's own</span>
        )}
      </td>
    </tr>
  );
}

export function ColorsPanel({ studio }: { studio: Studio }) {
  return (
    <section className="st-data">
      <h3>Colors</h3>
      <p className="st-hint">
        Tokens of the library, set for every screen. The export writes them in{" "}
        <code>src/theme.css</code>.
      </p>
      <table className="st-table">
        <tbody>
          {TOKENS.map((token) => (
            <Color key={token} token={token} studio={studio} />
          ))}
        </tbody>
      </table>
    </section>
  );
}
