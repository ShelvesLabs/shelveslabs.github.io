// What the site reads from the library's gallery (`gallery/` in the `ui` repository), which is
// not published with the package and is read from a clone of it at the installed version's tag.
import type { ReactNode } from "react";

export type Surface = "qam" | "sidecar" | "nav" | "page" | "screen" | "wide" | "modal" | "inline";

export interface GalleryState {
  label: string;
  render: () => ReactNode;
  focus?: string;
  open?: string;
  mark?: [string, string, string];
  inset?: boolean;
  room?: number;
}

export interface GalleryPanel {
  surface: Surface;
  states: GalleryState[];
}

export interface GalleryEntry {
  name: string;
  with?: string[];
  parts?: { name: string; entry: string }[];
  entry: string;
  /** The client's component it follows; absent for a piece of the library's own design. */
  client?: string;
  summary: string;
  panels: GalleryPanel[];
  examples: { title: string; code: string }[];
}

export interface GalleryFamily {
  id: string;
  title: string;
  summary: string;
  entries: GalleryEntry[];
}

/** A provider prop the reader can switch the samples to, with the values its type allows. */
export interface Choice {
  key: "density" | "look";
  legend: string;
  values: string[];
  initial: string;
}
