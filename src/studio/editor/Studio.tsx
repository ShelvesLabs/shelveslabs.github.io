// The Studio's page: the project's bar on top; the palette and the hierarchy on the left; the
// canvas in the middle; the inspector, the screens and the data on the right.
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { EXAMPLES } from "../examples/examples.ts";
import type { StudioProject } from "../model/project.ts";
import {
  addComponent,
  commandFor,
  type Message,
  openProject,
  restoredMessage,
  saveProject,
} from "./actions.ts";
import { Canvas } from "./Canvas.tsx";
import { DataPanel } from "./DataPanel.tsx";
import { download, ExportDialog } from "./ExportDialog.tsx";
import { Inspector } from "./Inspector.tsx";
import { dropAside } from "./kept.ts";
import { Palette } from "./Palette.tsx";
import { ScreensPanel } from "./ScreensPanel.tsx";
import { Segments } from "./Segments.tsx";
import { type Studio as StudioState, useStudio } from "./store.ts";
import { Tree } from "./Tree.tsx";
import { UI_VERSION, VERSIONS } from "./versions.ts";

type Tab = "inspector" | "screens" | "data";
const TABS: { id: Tab; label: string }[] = [
  { id: "inspector", label: "Inspector" },
  { id: "screens", label: "Screens" },
  { id: "data", label: "Data" },
];

const MODES = [
  { id: "edit", label: "Edit" },
  { id: "interact", label: "Interact" },
] as const;

type Display = StudioProject["display"];

/** The display choices every screen shares, each with its options. */
const DISPLAY: { key: keyof Display; label: string; options: [string, string][] }[] = [
  {
    key: "density",
    label: "Density",
    options: [
      ["native", "Native density"],
      ["compact", "Compact density"],
    ],
  },
  {
    key: "look",
    label: "Look",
    options: [
      ["client", "Client's look"],
      ["own", "Own look"],
    ],
  },
  {
    key: "input",
    label: "Input",
    options: [
      ["gamepad", "Gamepad"],
      ["pointer", "Pointer"],
    ],
  },
];

interface BarProps {
  studio: StudioState;
  onNew: (id: string) => void;
  onMessage: (message: Message) => void;
  onExport: () => void;
}

function ProjectBar({ studio, onNew, onMessage, onExport }: BarProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const open = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onMessage(await openProject(studio, file));
  };
  return (
    <header className="st-bar">
      <h1>
        UI Studio <span className="st-version">0.1 · @shelveslabs/ui {UI_VERSION}</span>
      </h1>
      <span className="st-project-name" title="Project name">
        {studio.project.name}
      </span>
      <div className="st-bar-actions">
        <button
          type="button"
          className="st-button"
          disabled={!studio.canUndo}
          onClick={studio.undo}
          title="Undo (Ctrl+Z)"
        >
          Undo
        </button>
        <button
          type="button"
          className="st-button"
          disabled={!studio.canRedo}
          onClick={studio.redo}
          title="Redo (Ctrl+Shift+Z)"
        >
          Redo
        </button>
        <select
          className="st-input"
          aria-label="New project"
          value=""
          onChange={(e) => onNew(e.target.value)}
        >
          <option value="">New…</option>
          {EXAMPLES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
        <button type="button" className="st-button" onClick={() => fileInput.current?.click()}>
          Open
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={open} />
        <button type="button" className="st-button" onClick={() => onMessage(saveProject(studio))}>
          Save
        </button>
        <button type="button" className="st-button st-primary" onClick={onExport}>
          Export
        </button>
      </div>
    </header>
  );
}

/** Asks before a new project takes the current one's place. */
function NewProjectNotice({
  studio,
  id,
  onDone,
}: {
  studio: StudioState;
  id?: string;
  onDone: () => void;
}) {
  const example = EXAMPLES.find((x) => x.id === id);
  if (!example) return null;
  const start = () => {
    studio.replace(example.make(UI_VERSION));
    onDone();
  };
  return (
    <p className="st-message st-warn" role="alert">
      Start a new project from “{example.label}”? The current one stays only if you saved it to a
      file.{" "}
      <button type="button" className="st-link" onClick={start}>
        Start it
      </button>{" "}
      <button type="button" className="st-link" onClick={onDone}>
        Keep the current one
      </button>
    </p>
  );
}

function Notice({ message, onDismiss }: { message?: Message; onDismiss: () => void }) {
  if (!message) return null;
  const { file } = message;
  return (
    <p className={`st-message${message.tone === "ok" ? "" : " st-warn"}`} role="status">
      {message.text}{" "}
      {file && (
        <button
          type="button"
          className="st-link"
          onClick={() => download(file.name, file.text, "application/json")}
        >
          Download it
        </button>
      )}{" "}
      <button type="button" className="st-link" onClick={onDismiss}>
        Dismiss
      </button>
    </p>
  );
}

function PreviewBar({ studio }: { studio: StudioState }) {
  const { project } = studio;
  const setDisplay = (key: keyof Display, value: string) =>
    studio.change((p) => ({ ...p, display: { ...p.display, [key]: value } }));
  return (
    <div className="st-preview-bar" role="toolbar" aria-label="Preview">
      <select
        className="st-input"
        aria-label="Screen to show"
        value={studio.screen}
        onChange={(e) => studio.setScreen(e.target.value)}
      >
        {project.screens.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <Segments legend="Mode" options={MODES} value={studio.mode} onChange={studio.setMode} />
      {DISPLAY.map(({ key, label, options }) => (
        <select
          key={key}
          className="st-input"
          aria-label={label}
          value={project.display[key]}
          onChange={(e) => setDisplay(key, e.target.value)}
        >
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ))}
      <label className="st-check">
        <input
          type="checkbox"
          checked={studio.showFocus}
          onChange={(e) => studio.setShowFocus(e.target.checked)}
        />{" "}
        Focus on selection
      </label>
      <label className="st-check">
        <input
          type="checkbox"
          checked={studio.emptyLists}
          onChange={(e) => studio.setEmptyLists(e.target.checked)}
        />{" "}
        Empty lists
      </label>
      <label className="st-check">
        <input
          type="checkbox"
          checked={studio.fit}
          onChange={(e) => studio.setFit(e.target.checked)}
        />{" "}
        Fit to window
      </label>
    </div>
  );
}

const PANELS: Record<Tab, (props: { studio: StudioState }) => ReturnType<typeof Inspector>> = {
  inspector: Inspector,
  screens: ScreensPanel,
  data: DataPanel,
};

function SidePanels({
  studio,
  tab,
  onTab,
}: {
  studio: StudioState;
  tab: Tab;
  onTab: (tab: Tab) => void;
}) {
  const Panel = PANELS[tab];
  return (
    <aside className="st-right">
      <div className="st-tabs" role="tablist" aria-label="Panels">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => onTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="st-scroll" role="tabpanel">
        <Panel studio={studio} />
      </div>
    </aside>
  );
}

/** The editor's keys, away from text boxes: undo, redo, delete and duplicate. */
function useKeys(studio: StudioState) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const command = commandFor(e);
      if (!command) return;
      e.preventDefault();
      command(studio);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [studio]);
}

export function Studio() {
  const studio = useStudio();
  const [tab, setTab] = useState<Tab>("inspector");
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(() => restoredMessage(studio.restored));
  const [starting, setStarting] = useState<string>();
  useKeys(studio);
  return (
    <div className="st-app">
      <ProjectBar
        studio={studio}
        onNew={setStarting}
        onMessage={setMessage}
        onExport={() => setExporting(true)}
      />
      <NewProjectNotice studio={studio} id={starting} onDone={() => setStarting(undefined)} />
      <Notice
        message={message}
        onDismiss={() => {
          if (message?.file) dropAside();
          setMessage(undefined);
        }}
      />
      <div className="st-main">
        <aside className="st-left">
          <Palette
            studio={studio}
            onAdd={(entry) => {
              addComponent(studio, entry);
              setTab("inspector");
            }}
          />
          <Tree studio={studio} />
        </aside>
        <main className="st-center">
          <PreviewBar studio={studio} />
          <Canvas studio={studio} />
          <p className="st-hint st-center-note">
            Drawn by the published <code>@shelveslabs/ui</code> {UI_VERSION} with no host: the
            library's own pieces, as a plugin gets them when the client lends none. Test data is
            made up.
          </p>
        </main>
        <SidePanels studio={studio} tab={tab} onTab={setTab} />
      </div>
      {exporting && <ExportDialog studio={studio} onClose={() => setExporting(false)} />}
      <footer className="st-foot">
        UI Studio {VERSIONS.studio}. The project stays in this browser until you save it to a file;
        nothing is sent anywhere.
      </footer>
    </div>
  );
}
