// The browser's own copy of the project, so that a reload keeps the work. A copy that does not
// open is set aside rather than written over, and the Studio offers it as a file.
import { quickSettings } from "../examples/examples.ts";
import { parseProject } from "../model/load.ts";
import type { StudioProject } from "../model/project.ts";
import { UI_VERSION } from "./versions.ts";

const PROJECT_KEY = "shelveslabs-ui-studio/project";
const ASIDE_KEY = "shelveslabs-ui-studio/not-opened";

export interface Restored {
  project: StudioProject;
  /** Why the browser's copy did not open, with its text. */
  aside?: { reason: string; text: string };
  /** What opening it changed. */
  notes: string[];
}

/** The text and why it does not open, or nothing when it does. */
function asideOf(text: string | null): Restored["aside"] {
  const loaded = text ? parseProject(text) : undefined;
  return text && loaded && !loaded.ok ? { reason: loaded.errors.join(" "), text } : undefined;
}

/**
 * The browser's copy, or the first example when there is none or it does not open; with the copy
 * set aside before, until the user is done with it.
 */
export function restoreFrom(text: string | null, before: string | null = null): Restored {
  const aside = asideOf(text) ?? asideOf(before);
  const loaded = text ? parseProject(text, UI_VERSION) : undefined;
  if (loaded?.ok) return { project: loaded.project, notes: loaded.notes, aside };
  return { project: quickSettings(UI_VERSION), notes: [], aside };
}

export function restore(): Restored {
  try {
    const kept = [PROJECT_KEY, ASIDE_KEY].map((key) => localStorage.getItem(key));
    const restored = restoreFrom(kept[0] ?? null, kept[1]);
    if (restored.aside) localStorage.setItem(ASIDE_KEY, restored.aside.text);
    return restored;
  } catch {
    // A frame that keeps no storage starts from the example.
    return restoreFrom(null);
  }
}

/** Drops the copy set aside. */
export function dropAside() {
  try {
    localStorage.removeItem(ASIDE_KEY);
  } catch {
    // No storage, no copy.
  }
}

export function keep(project: StudioProject) {
  try {
    localStorage.setItem(PROJECT_KEY, JSON.stringify(project));
  } catch {
    // Nothing to keep the copy in.
  }
}
