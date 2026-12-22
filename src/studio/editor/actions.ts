// The editor's commands, shared by its buttons and its keys.
import { catalogEntry } from "../catalog/catalog.ts";
import type { CatalogEntry } from "../catalog/spec.ts";
import { slug } from "../export/generate.ts";
import { createNode, slotFor } from "../model/create.ts";
import { duplicateNode, insertNode, locate, type Place, removeNode } from "../model/edit.ts";
import { parseProject, serializeProject } from "../model/load.ts";
import { findNode, type StudioProject } from "../model/project.ts";
import { download } from "./ExportDialog.tsx";
import type { Restored } from "./kept.ts";
import type { Studio } from "./store.ts";
import { UI_VERSION } from "./versions.ts";

const END = Number.POSITIVE_INFINITY;

/** Where a new node goes: into the selected node when it holds others, else right after it. */
export function placeForNew(project: StudioProject, screen: string, selected?: string): Place {
  const node = selected ? findNode(project, selected) : undefined;
  if (!node) return { screen, slot: "children", index: END };
  const slot = slotFor(catalogEntry(node.type));
  if (slot) return { screen, parent: node.id, slot, index: END };
  return afterNode(project, screen, node.id);
}

function afterNode(project: StudioProject, screen: string, id: string): Place {
  const place = locate(project, id);
  if (place?.screen === screen) return { ...place, index: place.index + 1 };
  return { screen, slot: "children", index: END };
}

export function addComponent(studio: Studio, entry: CatalogEntry) {
  const created = createNode(entry, studio.project);
  const place = placeForNew(studio.project, studio.screen, studio.selected);
  studio.change(() => insertNode(created.project, place, created.node));
  studio.select(created.node.id);
}

export function duplicateSelected(studio: Studio) {
  if (!studio.selected) return;
  const result = duplicateNode(studio.project, studio.selected);
  if (!result.id) return;
  studio.change(() => result.project);
  studio.select(result.id);
}

export function deleteSelected(studio: Studio) {
  const id = studio.selected;
  if (!id) return;
  studio.change((p) => removeNode(p, id));
  studio.select(undefined);
}

export interface Message {
  text: string;
  tone: "ok" | "warn";
  /** A file the message offers. */
  file?: { name: string; text: string };
}

/** What to say about the project the browser kept, when there is something to say. */
export function restoredMessage({ aside, notes }: Restored): Message | undefined {
  if (aside) {
    return {
      text: `The project this browser kept did not open: ${aside.reason} It is still here as a file.`,
      tone: "warn",
      file: { name: "not-opened.studio.json", text: aside.text },
    };
  }
  return notes.length
    ? { text: `Your project is open. ${notes.join(" ")}`, tone: "ok" }
    : undefined;
}

export function saveProject(studio: Studio): Message {
  const { text, project } = serializeProject(studio.project);
  const file = `${slug(project.name)}.studio.json`;
  studio.markSaved(project);
  download(file, text, "application/json");
  return { text: `Saved revision ${project.revision} as ${file}.`, tone: "ok" };
}

export async function openProject(studio: Studio, file: File): Promise<Message> {
  const loaded = parseProject(await file.text(), UI_VERSION);
  if (!loaded.ok)
    return { text: `${file.name} did not open: ${loaded.errors.join(" ")}`, tone: "warn" };
  studio.replace(loaded.project);
  const opened = `Opened ${file.name}, revision ${loaded.project.revision}.`;
  const text = [opened, ...loaded.notes, ...loaded.problems].join(" ");
  return { text, tone: loaded.problems.length ? "warn" : "ok" };
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** The editor's keys with Ctrl or ⌘, by the key's letter. */
const WITH_MOD: Record<string, (studio: Studio, shift: boolean) => void> = {
  z: (studio, shift) => (shift ? studio.redo() : studio.undo()),
  y: (studio) => studio.redo(),
  d: duplicateSelected,
};

/** The command a key press runs, if any; text boxes keep their own keys. */
export function commandFor(e: KeyboardEvent): ((studio: Studio) => void) | undefined {
  if (typing(e.target)) return undefined;
  const run = e.ctrlKey || e.metaKey ? WITH_MOD[e.key.toLowerCase()] : undefined;
  if (run) return (studio) => run(studio, e.shiftKey);
  return ERASE.has(e.key) ? deleteInEditMode : undefined;
}

const ERASE = new Set(["Delete", "Backspace"]);

function deleteInEditMode(studio: Studio) {
  if (studio.mode === "edit") deleteSelected(studio);
}
