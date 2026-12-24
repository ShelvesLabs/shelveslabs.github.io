// The project's screens: their names, where each is drawn, which comes first; and the display
// settings every screen shares.
import { useState } from "react";
import { pascalCase } from "../export/generate.ts";
import type { ScreenSurface, StudioProject } from "../model/project.ts";
import { freeName } from "../model/state.ts";
import { SURFACE_LABELS } from "./Canvas.tsx";
import { ColorsPanel } from "./ColorsPanel.tsx";
import { ConfirmButton } from "./ConfirmButton.tsx";
import { Field, LazyText } from "./inspector/fields.tsx";
import type { Studio } from "./store.ts";

const SURFACES = Object.keys(SURFACE_LABELS) as ScreenSurface[];

/** `Delete everything` gives `deleteEverything`, numbered when another screen has it. */
function freeScreenId(project: StudioProject, name: string): string {
  const words = pascalCase(name) || "Screen";
  const taken = Object.fromEntries(project.screens.map((screen) => [screen.id, true]));
  return freeName((words[0] ?? "").toLowerCase() + words.slice(1), taken);
}

export function ScreensPanel({ studio }: { studio: Studio }) {
  const { project } = studio;
  const [name, setName] = useState("");
  const update = (id: string, change: Partial<StudioProject["screens"][number]>) =>
    studio.change((p) => ({
      ...p,
      screens: p.screens.map((s) => (s.id === id ? { ...s, ...change } : s)),
    }));
  return (
    <div className="st-inspector">
      <section className="st-data">
        <h3>Screens</h3>
        <table className="st-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Drawn on</th>
              <th>First</th>
              <th>
                <span className="st-visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {project.screens.map((screen) => (
              <tr key={screen.id} aria-current={screen.id === studio.screen || undefined}>
                <td>
                  <LazyText
                    label="Screen name"
                    value={screen.name}
                    onCommit={(name) => update(screen.id, { name })}
                  />
                  <code className="st-prop-name">{screen.id}</code>
                </td>
                <td>
                  <select
                    className="st-input"
                    aria-label="Drawn on"
                    value={screen.surface}
                    onChange={(e) =>
                      update(screen.id, { surface: e.target.value as ScreenSurface })
                    }
                  >
                    {SURFACES.map((s) => (
                      <option key={s} value={s}>
                        {SURFACE_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="radio"
                    name="st-start"
                    aria-label="The first screen"
                    checked={project.start === screen.id}
                    onChange={() => studio.change((p) => ({ ...p, start: screen.id }))}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="st-link"
                    onClick={() => studio.setScreen(screen.id)}
                  >
                    Show
                  </button>{" "}
                  <ConfirmButton
                    label="Remove"
                    disabled={project.screens.length === 1}
                    ask={
                      JSON.stringify(project).includes(`"screen":"${screen.id}"`)
                        ? `Some buttons go to ${screen.name}. Remove it?`
                        : `Remove ${screen.name}?`
                    }
                    onConfirm={() =>
                      studio.change((p) => {
                        const screens = p.screens.filter((s) => s.id !== screen.id);
                        return {
                          ...p,
                          screens,
                          start: p.start === screen.id ? (screens[0]?.id ?? "") : p.start,
                        };
                      })
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="st-row">
          <input
            className="st-input"
            aria-label="New screen name"
            placeholder="Screen name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            type="button"
            className="st-button"
            disabled={!name.trim()}
            onClick={() => {
              const id = freeScreenId(project, name);
              studio.change((p) => ({
                ...p,
                screens: [...p.screens, { id, name: name.trim(), surface: "page", nodes: [] }],
              }));
              studio.setScreen(id);
              setName("");
            }}
          >
            Add a screen
          </button>
        </div>
      </section>
      <section className="st-data">
        <h3>Project</h3>
        <Field label="Name">
          <LazyText
            label="Project name"
            value={project.name}
            onCommit={(next) => studio.change((p) => ({ ...p, name: next }))}
          />
        </Field>
        <p className="st-hint">
          Made with <code>@shelveslabs/ui</code> {project.ui}, format {project.version}, revision{" "}
          {project.revision}
          {project.savedAt
            ? `, saved ${new Date(project.savedAt).toLocaleString()}`
            : ", not saved to a file yet"}
          .
        </p>
      </section>
      <ColorsPanel studio={studio} />
    </div>
  );
}
