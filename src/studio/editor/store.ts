// The editor's state: the project with its undo history, what is selected and how the canvas
// draws. The project is the only thing saved; the rest belongs to this session in the browser.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Selection } from "../model/create.ts";
import type { StudioProject } from "../model/project.ts";
import { applyActions, initialState, type StateValues } from "../render/render.ts";
import { keep, restore } from "./kept.ts";

const HISTORY_LIMIT = 100;

export type Mode = "edit" | "interact";

/**
 * The preview's current values, for the keys the project still has with the same type; one whose
 * first value changed starts from the new one.
 */
function keepValues(current: StateValues, before: StateValues, fresh: StateValues): StateValues {
  const kept = Object.entries(current).filter(
    ([key, value]) => typeof value === typeof fresh[key] && before[key] === fresh[key],
  );
  return { ...fresh, ...Object.fromEntries(kept) };
}

interface History {
  past: StudioProject[];
  now: StudioProject;
  future: StudioProject[];
}

/** `project` as it was, still counted as saved the last time it was: undo does not undo a save. */
const withSave = (project: StudioProject, { revision, savedAt }: StudioProject): StudioProject => ({
  ...project,
  revision,
  savedAt,
});

function back(h: History): History {
  const before = h.past.at(-1);
  if (!before) return h;
  return { past: h.past.slice(0, -1), now: withSave(before, h.now), future: [h.now, ...h.future] };
}

function forward(h: History): History {
  const [after, ...rest] = h.future;
  return after ? { past: [...h.past, h.now], now: withSave(after, h.now), future: rest } : h;
}

export function useStudio() {
  const [restored] = useState(restore);
  const [history, setHistory] = useState<History>({ past: [], now: restored.project, future: [] });
  const project = history.now;
  const [selection, setSelection] = useState<Selection>({});
  const [screen, showScreen] = useState(project.start);
  const [mode, setMode] = useState<Mode>("edit");
  const [showFocus, setShowFocus] = useState(false);
  const [emptyLists, setEmptyLists] = useState(false);
  const [fit, setFit] = useState(false);
  const [values, setValues] = useState<StateValues>(() => initialState(project));

  const select = useCallback((node?: string, slot?: string) => setSelection({ node, slot }), []);
  const setScreen = useCallback((id: string) => {
    showScreen(id);
    setSelection({});
  }, []);

  // The copy in the browser, so that a reload keeps the work.
  useEffect(() => {
    const timer = setTimeout(() => keep(project), 300);
    return () => clearTimeout(timer);
  }, [project]);

  // A state value added or removed in the project shows in the preview at once.
  const before = useRef(initialState(project));
  useEffect(() => {
    const fresh = initialState(project);
    const last = before.current;
    before.current = fresh;
    setValues((current) => keepValues(current, last, fresh));
  }, [project]);

  useEffect(() => {
    if (!project.screens.some((s) => s.id === screen)) setScreen(project.start);
  }, [project, screen, setScreen]);

  /** A change that undo can take back. */
  const change = useCallback((fn: (p: StudioProject) => StudioProject) => {
    setHistory((h) => {
      const next = fn(h.now);
      if (next === h.now) return h;
      return { past: [...h.past, h.now].slice(-HISTORY_LIMIT), now: next, future: [] };
    });
  }, []);

  /** A whole new project: opened, made from an example or blank. Undo history starts over. */
  const replace = useCallback(
    (next: StudioProject) => {
      setHistory({ past: [], now: next, future: [] });
      setScreen(next.start);
      setValues(initialState(next));
    },
    [setScreen],
  );

  const undo = useCallback(() => setHistory(back), []);
  const redo = useCallback(() => setHistory(forward), []);

  /** The project as just saved to a file; not a change, so undo has nothing to take back. */
  const markSaved = useCallback(
    (saved: StudioProject) => setHistory((h) => ({ ...h, now: withSave(h.now, saved) })),
    [],
  );

  const run = useCallback(
    (actions: Parameters<typeof applyActions>[1], value?: unknown) => {
      setValues((current) => {
        const result = applyActions(current, actions, value);
        if (result.screen) setScreen(result.screen);
        return result.state;
      });
    },
    [setScreen],
  );

  return useMemo(
    () => ({
      project,
      restored,
      change,
      replace,
      markSaved,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      selection,
      selected: selection.node,
      select,
      screen,
      setScreen,
      mode,
      setMode,
      showFocus,
      setShowFocus,
      emptyLists,
      setEmptyLists,
      fit,
      setFit,
      values,
      setValues,
      resetValues: () => setValues(initialState(project)),
      run,
    }),
    [
      project,
      restored,
      change,
      replace,
      markSaved,
      undo,
      redo,
      history,
      selection,
      select,
      screen,
      setScreen,
      mode,
      showFocus,
      emptyLists,
      fit,
      values,
      run,
    ],
  );
}

export type Studio = ReturnType<typeof useStudio>;
