// The export: every file of the React and TypeScript app, to read here and to download as a zip.
import { useEffect, useMemo, useRef, useState } from "react";
import { type ExportFile, exportProject, slug } from "../export/generate.ts";
import { checkProject } from "../model/load.ts";
import type { Studio } from "./store.ts";
import { VERSIONS } from "./versions.ts";
import { zipFiles } from "./zip.ts";

export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Problems({ problems }: { problems: string[] }) {
  if (!problems.length) return null;
  return (
    <div className="st-warn">
      <p>The project has problems that can make the export fail to compile:</p>
      <ul>
        {problems.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </div>
  );
}

function FileView({ file }: { file: ExportFile | undefined }) {
  if (!file) return null;
  return (
    <div className="st-file">
      <div className="st-file-head">
        <code>{file.path}</code>
        <button
          type="button"
          className="st-link"
          onClick={() => navigator.clipboard?.writeText(file.content).catch(() => undefined)}
        >
          Copy
        </button>
      </div>
      <pre>
        <code>{file.content}</code>
      </pre>
    </div>
  );
}

function openDialog(dialog: HTMLDialogElement | null) {
  if (typeof dialog?.showModal === "function") dialog.showModal();
  else dialog?.setAttribute("open", "");
}

const firstScreenFile = (files: ExportFile[]) =>
  files.find((f) => f.path.startsWith("src/screens/"))?.path ?? files[0]?.path;

export function ExportDialog({ studio, onClose }: { studio: Studio; onClose: () => void }) {
  const files = useMemo(() => exportProject(studio.project, VERSIONS), [studio.project]);
  const problems = useMemo(() => checkProject(studio.project), [studio.project]);
  const [open, setOpen] = useState(() => firstScreenFile(files));
  const dialog = useRef<HTMLDialogElement>(null);
  // A dialog of the browser's own: it holds the focus and closes with Escape. Where the browser
  // has no modal dialogs, it opens in place.
  useEffect(() => openDialog(dialog.current), []);
  const name = slug(studio.project.name);
  const zip = () => {
    const named = files.map((f) => ({ path: `${name}/${f.path}`, content: f.content }));
    download(`${name}.zip`, zipFiles(named) as BlobPart, "application/zip");
  };
  return (
    <dialog ref={dialog} className="st-dialog" aria-labelledby="st-export-title" onClose={onClose}>
      <header className="st-dialog-head">
        <h2 id="st-export-title">Export as React and TypeScript</h2>
        <button type="button" className="st-button" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="st-hint">
        A small app on <code>@shelveslabs/ui</code> {studio.project.ui}, with every dependency
        pinned. It does not use the Studio: <code>npm install</code> and <code>npm run build</code>{" "}
        are enough. The test data goes in <code>src/test-data.ts</code>, marked as such.
      </p>
      <Problems problems={problems} />
      <div className="st-export">
        <ul className="st-files" aria-label="Files">
          {files.map((f) => (
            <li key={f.path}>
              <button
                type="button"
                aria-current={f.path === open || undefined}
                onClick={() => setOpen(f.path)}
              >
                {f.path}
              </button>
            </li>
          ))}
        </ul>
        <FileView file={files.find((f) => f.path === open)} />
      </div>
      <footer className="st-dialog-foot">
        <button type="button" className="st-button st-primary" onClick={zip}>
          Download {name}.zip
        </button>
      </footer>
    </dialog>
  );
}
