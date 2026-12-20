---
nav: Settings from the manifest
description: "How ShDeclaredSettings draws the settings a plugin lists in its manifest, with fields that show only while another holds a value, and the hooks to draw them yourself."
---

# Settings from the manifest

A plugin that lists its settings in its manifest gets them drawn by `ShDeclaredSettings`: sections, labels and a row for each field type, read from and written to the host's settings port.

```tsx
<ShDeclaredSettings declaration={manifest.settings} port={host.settings} locale={host.locale?.current()} />
```

## Fields that depend on another {#shown-when}

A field with `shownWhen` is drawn only while another field holds one of the values it names, or while every one of several conditions holds, so a setting that means nothing in one mode stays out of the way. A field's default counts while nothing is stored.

```ts
const settings = {
  sections: [
    {
      id: "sync",
      label: "Sync",
      fields: [
        { id: "mode", type: "select", label: "Mode", default: "auto",
          options: [{ value: "auto", label: "Automatic" }, { value: "manual", label: "Manual" }] },
        { id: "interval", type: "slider", label: "Interval", default: 10, min: 1, max: 60,
          shownWhen: { field: "mode", is: ["auto"] } },
      ],
    },
  ],
};
```

## Drawing them yourself {#hooks}

A plugin that draws its settings itself uses `useShShownSections(declaration, port)` for the sections with their visible fields, or `useShHiddenSettings(declaration, port)` for the ids of the fields to leave out. Both draw again when a stored value changes.
