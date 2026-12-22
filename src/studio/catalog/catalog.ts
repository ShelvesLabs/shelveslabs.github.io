// The components the Studio offers, from the published @shelveslabs/ui. Each one is drawn by the
// package itself; this file only says which props the inspector edits and how a new one starts.
import {
  ShBadge,
  ShBanner,
  ShButton,
  ShButtonSet,
  ShChip,
  ShDropdownRow,
  ShEmptyState,
  ShHairline,
  ShIndent,
  ShModal,
  ShNavRow,
  ShPillTabs,
  ShProgress,
  ShRow,
  ShSearchField,
  ShSection,
  ShSegmented,
  ShSliderRow,
  ShSpinner,
  ShTextBlock,
  ShTextField,
  ShTickRow,
  ShToggleRow,
  ShValueRow,
} from "@shelveslabs/ui";
import { type CatalogEntry, type Category, defineComponent, lit } from "./spec.ts";

const STATES = ["ok", "warning", "danger", "off", "update"] as const;
const LINES = ["thin", "thick", "none", "top"] as const;

/** The row props most rows share, in the order the inspector lists them. */
const rowProps = {
  label: { label: "Label", kind: "text", required: true },
  description: { label: "Description", kind: "text" },
  icon: { label: "Icon", kind: "icon" },
  line: { label: "Line under", kind: "enum", values: LINES },
  dim: { label: "Dimmed", kind: "bool" },
  disabled: { label: "Disabled", kind: "bool" },
} as const;

export const CATALOG: readonly CatalogEntry[] = [
  // Structure
  defineComponent({
    name: "ShSection",
    entry: "@shelveslabs/ui",
    component: ShSection,
    category: "Structure",
    summary: "A titled group of rows: a Quick Access group or a settings page's subheader.",
    props: {
      title: { label: "Title", kind: "text" },
      variant: { label: "Variant", kind: "enum", values: ["panel", "page", "list", "detail"] },
      count: { label: "Count", kind: "text" },
      note: { label: "Note under", kind: "text" },
      loading: { label: "Loading", kind: "bool" },
      icon: { label: "Icon", kind: "icon" },
    },
    slots: [
      { name: "children", label: "Rows" },
      { name: "headerControl", label: "Header control" },
    ],
    seed: { props: { title: lit("Section") } },
  }),
  defineComponent({
    name: "ShButtonSet",
    entry: "@shelveslabs/ui",
    component: ShButtonSet,
    category: "Structure",
    summary: "Buttons side by side, as under a list or in a dialog's footer.",
    props: {
      align: { label: "Align", kind: "enum", values: ["start", "center", "end"] },
      gap: { label: "Gap", kind: "enum", values: ["normal", "wide"] },
      fill: { label: "Share the width", kind: "bool" },
    },
    slots: [{ name: "children", label: "Buttons" }],
    seed: {},
  }),
  defineComponent({
    name: "ShIndent",
    entry: "@shelveslabs/ui",
    component: ShIndent,
    category: "Structure",
    summary: "Rows drawn one or more levels deeper.",
    props: { level: { label: "Level", kind: "number", min: 0, max: 4, step: 1, required: true } },
    slots: [{ name: "children", label: "Rows" }],
    seed: { props: { level: lit(1) } },
  }),
  defineComponent({
    name: "ShHairline",
    entry: "@shelveslabs/ui",
    component: ShHairline,
    category: "Structure",
    summary: "A thin line between pieces.",
    props: {
      weight: { label: "Weight", kind: "enum", values: ["thin", "thick"] },
      inset: { label: "Inset", kind: "bool" },
    },
    seed: {},
  }),
  defineComponent({
    name: "ShTextBlock",
    entry: "@shelveslabs/ui",
    component: ShTextBlock,
    category: "Structure",
    summary: "A heading, subheading or paragraph of text.",
    props: {
      children: { label: "Text", kind: "text" },
      kind: { label: "Kind", kind: "enum", values: ["heading", "subheading", "paragraph"] },
    },
    seed: { props: { children: lit("Some text") } },
  }),
  defineComponent({
    name: "ShModal",
    entry: "@shelveslabs/ui",
    component: ShModal,
    category: "Structure",
    summary: "A dialog: title, free content and wide buttons at the bottom.",
    props: {
      title: { label: "Title", kind: "text", required: true },
      description: { label: "Description", kind: "text" },
      size: { label: "Size", kind: "enum", values: ["narrow", "regular", "wide", "full"] },
      onCancel: { label: "On cancel", kind: "event" },
      onConfirm: { label: "On confirm", kind: "event" },
    },
    slots: [
      { name: "children", label: "Content" },
      { name: "actions", label: "Buttons" },
      { name: "tabs", label: "Tabs" },
    ],
    seed: { props: { title: lit("Dialog") } },
  }),

  // Rows
  defineComponent({
    name: "ShRow",
    entry: "@shelveslabs/ui",
    component: ShRow,
    category: "Rows",
    summary: "The base row: a label, a description and an action.",
    props: {
      ...rowProps,
      state: { label: "State", kind: "enum", values: STATES },
      selected: { label: "Selected", kind: "bool" },
      focusable: { label: "Focusable", kind: "bool" },
      onActivate: { label: "On activate", kind: "event" },
    },
    slots: [{ name: "children", label: "Under the row" }],
    seed: { props: { label: lit("Row") } },
  }),
  defineComponent({
    name: "ShNavRow",
    entry: "@shelveslabs/ui",
    component: ShNavRow,
    category: "Rows",
    summary: "A row that opens another page, with a chevron and an optional state dot.",
    props: {
      ...rowProps,
      meta: { label: "Meta", kind: "text" },
      state: { label: "State dot", kind: "enum", values: STATES },
      stateLabel: { label: "State in words", kind: "text" },
      onActivate: { label: "On activate", kind: "event" },
    },
    seed: { props: { label: lit("Open a page") } },
  }),
  defineComponent({
    name: "ShValueRow",
    entry: "@shelveslabs/ui",
    component: ShValueRow,
    category: "Rows",
    summary: "A row with a value at its end.",
    props: {
      ...rowProps,
      value: { label: "Value", kind: "text", required: true },
      pill: { label: "In a box", kind: "bool" },
      mono: { label: "Monospaced", kind: "bool" },
      focusable: { label: "Focusable", kind: "bool" },
      onActivate: { label: "On activate", kind: "event" },
    },
    seed: { props: { label: lit("Version"), value: lit("1.0.0") } },
  }),
  defineComponent({
    name: "ShToggleRow",
    entry: "@shelveslabs/ui",
    component: ShToggleRow,
    category: "Rows",
    summary: "A row with a switch; the rows inside show while it is on.",
    props: {
      ...rowProps,
      checked: { label: "On", kind: "bool", required: true },
      onChange: { label: "On change", kind: "value-event", gives: "boolean", required: true },
    },
    slots: [{ name: "children", label: "Shown while on" }],
    seed: { props: { label: lit("Setting") } },
    controlled: { value: "checked", event: "onChange", initial: false, base: "setting" },
  }),
  defineComponent({
    name: "ShTickRow",
    entry: "@shelveslabs/ui",
    component: ShTickRow,
    category: "Rows",
    summary: "A row with a tick box.",
    props: {
      ...rowProps,
      checked: { label: "Ticked", kind: "bool", required: true },
      onChange: { label: "On change", kind: "value-event", gives: "boolean", required: true },
    },
    seed: { props: { label: lit("Option") } },
    controlled: { value: "checked", event: "onChange", initial: false, base: "ticked" },
  }),
  defineComponent({
    name: "ShSliderRow",
    entry: "@shelveslabs/ui",
    component: ShSliderRow,
    category: "Rows",
    summary: "A row with a slider from a lowest to a highest value.",
    props: {
      label: { label: "Label", kind: "text", required: true },
      description: { label: "Description", kind: "text" },
      value: { label: "Value", kind: "number", required: true },
      min: { label: "Lowest", kind: "number", required: true },
      max: { label: "Highest", kind: "number", required: true },
      step: { label: "Step", kind: "number" },
      valueBox: { label: "Value in a box", kind: "bool" },
      scale: { label: "Ends", kind: "enum", values: ["ends", "none"] },
      layout: { label: "Layout", kind: "enum", values: ["inline"] },
      line: { label: "Line under", kind: "enum", values: LINES },
      disabled: { label: "Disabled", kind: "bool" },
      onChange: { label: "On change", kind: "value-event", gives: "number", required: true },
    },
    seed: { props: { label: lit("Level"), min: lit(0), max: lit(100), step: lit(5) } },
    controlled: { value: "value", event: "onChange", initial: 50, base: "level" },
  }),
  defineComponent({
    name: "ShDropdownRow",
    entry: "@shelveslabs/ui",
    component: ShDropdownRow,
    category: "Rows",
    summary: "A row that picks one of many options from a list.",
    props: {
      ...rowProps,
      menuTitle: { label: "List title", kind: "text", required: true },
      options: { label: "Options", kind: "options", keys: ["value", "label"], required: true },
      value: { label: "Value", kind: "text", required: true },
      onChange: { label: "On change", kind: "value-event", gives: "string", required: true },
    },
    seed: {
      props: {
        label: lit("Sort by"),
        menuTitle: lit("Sort by"),
        options: lit([
          { value: "name", label: "Name" },
          { value: "recent", label: "Recently played" },
          { value: "size", label: "Size on disk" },
          { value: "added", label: "Date added" },
          { value: "rating", label: "Rating" },
        ]),
      },
    },
    controlled: { value: "value", event: "onChange", initial: "name", base: "choice" },
  }),

  // Controls
  defineComponent({
    name: "ShButton",
    entry: "@shelveslabs/ui",
    component: ShButton,
    category: "Controls",
    summary: "A button; primary and danger show their color when focused.",
    props: {
      children: { label: "Text", kind: "text" },
      variant: {
        label: "Variant",
        kind: "enum",
        values: ["secondary", "primary", "danger", "ghost"],
      },
      shape: { label: "Shape", kind: "enum", values: ["default", "square", "wide"] },
      icon: { label: "Icon", kind: "icon" },
      ariaLabel: { label: "Accessible name", kind: "text" },
      disabled: { label: "Disabled", kind: "bool" },
      busy: { label: "Busy text", kind: "text" },
      count: { label: "Count", kind: "number" },
      onActivate: { label: "On activate", kind: "event", required: true },
    },
    seed: { props: { children: lit("Button") }, events: { onActivate: [] } },
  }),
  defineComponent({
    name: "ShSegmented",
    entry: "@shelveslabs/ui",
    component: ShSegmented,
    category: "Controls",
    summary: "Two to four options side by side, one chosen.",
    props: {
      ariaLabel: { label: "Accessible name", kind: "text", required: true },
      options: { label: "Options", kind: "options", keys: ["value", "label"], required: true },
      value: { label: "Value", kind: "text", required: true },
      disabled: { label: "Disabled", kind: "bool" },
      onChange: { label: "On change", kind: "value-event", gives: "string", required: true },
    },
    seed: {
      props: {
        ariaLabel: lit("View"),
        options: lit([
          { value: "list", label: "List" },
          { value: "grid", label: "Grid" },
        ]),
      },
    },
    controlled: { value: "value", event: "onChange", initial: "list", base: "view" },
  }),
  defineComponent({
    name: "ShPillTabs",
    entry: "@shelveslabs/ui",
    component: ShPillTabs,
    category: "Controls",
    summary: "Tabs as pills, always on one line; L1 and R1 switch them.",
    props: {
      ariaLabel: { label: "Accessible name", kind: "text" },
      tabs: { label: "Tabs", kind: "options", keys: ["id", "label"], required: true },
      active: { label: "Active tab", kind: "text", required: true },
      bumperMarks: { label: "L1 and R1 marks", kind: "bool" },
      onChange: { label: "On change", kind: "value-event", gives: "string", required: true },
    },
    seed: {
      props: {
        tabs: lit([
          { id: "general", label: "General" },
          { id: "about", label: "About" },
        ]),
      },
    },
    controlled: { value: "active", event: "onChange", initial: "general", base: "tab" },
  }),
  defineComponent({
    name: "ShChip",
    entry: "@shelveslabs/ui",
    component: ShChip,
    category: "Controls",
    summary: "A small pill, as in a filter bar.",
    props: {
      label: { label: "Label", kind: "text", required: true },
      icon: { label: "Icon", kind: "icon" },
      caret: { label: "Opens a choice", kind: "bool" },
      selected: { label: "Selected", kind: "bool" },
      onActivate: { label: "On activate", kind: "event" },
    },
    seed: { props: { label: lit("Filter") } },
  }),
  defineComponent({
    name: "ShTextField",
    entry: "@shelveslabs/ui",
    component: ShTextField,
    category: "Controls",
    summary: "A labelled text box.",
    props: {
      label: { label: "Label", kind: "text", required: true },
      value: { label: "Value", kind: "text", required: true },
      placeholder: { label: "Placeholder", kind: "text" },
      type: { label: "Type", kind: "enum", values: ["text", "url"] },
      inline: { label: "Box alone", kind: "bool" },
      disabled: { label: "Disabled", kind: "bool" },
      onChange: { label: "On change", kind: "value-event", gives: "string", required: true },
      onSubmit: { label: "On submit", kind: "value-event", gives: "string" },
    },
    seed: { props: { label: lit("Name") } },
    controlled: { value: "value", event: "onChange", initial: "", base: "text" },
    uniqueId: "id",
  }),
  defineComponent({
    name: "ShSearchField",
    entry: "@shelveslabs/ui",
    component: ShSearchField,
    category: "Controls",
    summary: "A search box with a clear button.",
    props: {
      label: { label: "Accessible name", kind: "text", required: true },
      value: { label: "Value", kind: "text", required: true },
      placeholder: { label: "Placeholder", kind: "text" },
      clearLabel: { label: "Clear button name", kind: "text" },
      onChange: { label: "On change", kind: "value-event", gives: "string", required: true },
      onSubmit: { label: "On submit", kind: "value-event", gives: "string" },
    },
    seed: { props: { label: lit("Search"), placeholder: lit("Search"), clearLabel: lit("Clear") } },
    controlled: { value: "value", event: "onChange", initial: "", base: "query" },
  }),

  // Feedback
  defineComponent({
    name: "ShBanner",
    entry: "@shelveslabs/ui",
    component: ShBanner,
    category: "Feedback",
    summary: "What happened and what was done about it, with an optional action.",
    props: {
      title: { label: "Title", kind: "text", required: true },
      children: { label: "Text", kind: "text" },
      state: { label: "Tone", kind: "enum", values: [...STATES, "info"] },
      icon: { label: "Icon", kind: "icon" },
      action: { label: "Button", kind: "action" },
      focusable: { label: "Focusable", kind: "bool" },
    },
    seed: { props: { title: lit("Something happened"), state: lit("info") } },
  }),
  defineComponent({
    name: "ShEmptyState",
    entry: "@shelveslabs/ui",
    component: ShEmptyState,
    category: "Feedback",
    summary: "What is empty, why, and what to do next.",
    props: {
      title: { label: "Title", kind: "text", required: true },
      body: { label: "Body", kind: "text" },
      icon: { label: "Icon", kind: "icon" },
      action: { label: "Button", kind: "action" },
    },
    seed: { props: { title: lit("Nothing here yet") } },
  }),
  defineComponent({
    name: "ShProgress",
    entry: "@shelveslabs/ui",
    component: ShProgress,
    category: "Feedback",
    summary: "A progress bar; indeterminate without a value.",
    props: {
      label: { label: "Accessible name", kind: "text", required: true },
      status: { label: "Status", kind: "text" },
      timeLeft: { label: "Time left", kind: "text" },
      value: { label: "Value", kind: "number" },
      max: { label: "Highest", kind: "number" },
      valueText: { label: "Spoken value", kind: "text" },
    },
    seed: { props: { label: lit("Download"), status: lit("Downloading"), value: lit(40) } },
  }),
  defineComponent({
    name: "ShSpinner",
    entry: "@shelveslabs/ui",
    component: ShSpinner,
    category: "Feedback",
    summary: "A loading ring.",
    props: {
      size: { label: "Size", kind: "enum", values: ["xs", "sm", "md", "lg"] },
      label: { label: "Accessible name", kind: "text" },
    },
    seed: {},
  }),
  defineComponent({
    name: "ShBadge",
    entry: "@shelveslabs/ui",
    component: ShBadge,
    category: "Feedback",
    summary: "A compatibility or trust badge.",
    props: {
      kind: {
        label: "Kind",
        kind: "enum",
        values: ["native", "extension", "system", "verified", "community", "unverified", "factory"],
        required: true,
      },
      label: { label: "Label", kind: "text", required: true },
      title: { label: "Hover text", kind: "text" },
    },
    seed: { props: { kind: lit("verified"), label: lit("Verified") } },
  }),
];

export const CATEGORIES: readonly Category[] = ["Structure", "Rows", "Controls", "Feedback"];

const BY_NAME = new Map(CATALOG.map((entry) => [entry.name, entry]));

export function catalogEntry(name: string): CatalogEntry | undefined {
  return BY_NAME.get(name);
}

/** The built-in icons of the library's `ShIcon`, checked against its `name` prop in the tests. */
export const ICONS = [
  "back",
  "chevron",
  "close",
  "eye",
  "eye-off",
  "search",
  "plus",
  "arrow-up",
  "arrow-down",
  "copy",
  "refresh",
  "trash",
  "more",
  "logs",
  "bell",
  "sliders",
  "download",
  "notes",
  "link",
] as const;

// The list above must be names `ShIcon` takes; the type check fails otherwise.
import type { ShIcon } from "@shelveslabs/ui";
type IconName = Parameters<typeof ShIcon>[0]["name"];
const iconsAreNames: readonly IconName[] = ICONS;
void iconsAreNames;
