// The editor's state: the project with its undo history, what is selected and how the canvas
// draws. The project is the only thing saved; the rest belongs to this session in the browser.
import { useCallback, useEffect, useMemo, useState } from "react";
import { quickSettings } from "../examples/examples.ts";
import { loadProject } from "../model/load.ts";
import type { StudioProject } from "../model/project.ts";
import { applyActions, initialState, type StateValues } from "../render/render.ts";
import { UI_VERSION } from "./versions.ts";

const STORAGE_KEY = "shelveslabs-ui-studio/project";
const HISTORY_LIMIT = 100;

export type Mode = "edit" | "interact";

function restore(): StudioProject {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text) {
      const loaded = loadProject(JSON.parse(text));
      if (loaded.ok) return loaded.project;
    }
  } catch {
    // A broken copy in the browser is left for the example.
  }
  return quickSettings(UI_VERSION);
}

/** The browser's copy; a frame that keeps no storage just goes without it. */
function keep(project: StudioProject) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Nothing to keep the copy in.
  }
}

/** The preview's current values, for the keys the project still has with the same type. */
function keepValues(current: StateValues, fresh: StateValues): StateValues {
  const kept = Object.entries(current).filter(
    ([key, value]) => key in fresh && typeof value === typeof fresh[key],
  );
  return { ...fresh, ...Object.fromEntries(kept) };
}

export function useStudio() {
  const [history, setHistory] = useState(() => ({
    past: [] as StudioProject[],
    now: restore(),
    future: [] as StudioProject[],
  }));
  const project = history.now;
  const [selected, setSelected] = useState<string>();
  const [screen, setScreen] = useState(project.start);
  const [mode, setMode] = useState<Mode>("edit");
  const [showFocus, setShowFocus] = useState(false);
  const [values, setValues] = useState<StateValues>(() => initialState(project));

  // The copy in the browser, so that a reload keeps the work.
  useEffect(() => {
    const timer = setTimeout(() => keep(project), 300);
    return () => clearTimeout(timer);
  }, [project]);

  // A state value added or removed in the project shows in the preview at once.
  useEffect(() => {
    setValues((current) => keepValues(current, initialState(project)));
  }, [project]);

  useEffect(() => {
    if (!project.screens.some((s) => s.id === screen)) setScreen(project.start);
  }, [project, screen]);

  /** A change that undo can take back. */
  const change = useCallback((fn: (p: StudioProject) => StudioProject) => {
    setHistory((h) => {
      const next = fn(h.now);
      if (next === h.now) return h;
      return { past: [...h.past, h.now].slice(-HISTORY_LIMIT), now: next, future: [] };
    });
  }, []);

  /** A whole new project: opened, made from an example or blank. Undo history starts over. */
  const replace = useCallback((next: StudioProject) => {
    setHistory({ past: [], now: next, future: [] });
    setSelected(undefined);
    setScreen(next.start);
    setValues(initialState(next));
  }, []);

  const undo = useCallback(
    () =>
      setHistory((h) => {
        const before = h.past.at(-1);
        return before
          ? { past: h.past.slice(0, -1), now: before, future: [h.now, ...h.future] }
          : h;
      }),
    [],
  );
  const redo = useCallback(
    () =>
      setHistory((h) => {
        const [after, ...rest] = h.future;
        return after ? { past: [...h.past, h.now], now: after, future: rest } : h;
      }),
    [],
  );

  const run = useCallback((actions: Parameters<typeof applyActions>[1], value?: unknown) => {
    setValues((current) => {
      const result = applyActions(current, actions, value);
      if (result.screen) setScreen(result.screen);
      return result.state;
    });
  }, []);

  return useMemo(
    () => ({
      project,
      change,
      replace,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      selected,
      select: setSelected,
      screen,
      setScreen,
      mode,
      setMode,
      showFocus,
      setShowFocus,
      values,
      setValues,
      resetValues: () => setValues(initialState(project)),
      run,
    }),
    [project, change, replace, undo, redo, history, selected, screen, mode, showFocus, values, run],
  );
}

export type Studio = ReturnType<typeof useStudio>;
