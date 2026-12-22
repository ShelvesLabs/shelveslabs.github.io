// Projects to start from. Their data is test data, made up for the examples.
import {
  blankProject,
  PROJECT_FORMAT,
  PROJECT_VERSION,
  type StudioProject,
} from "../model/project.ts";

export const quickSettings = (ui: string): StudioProject => ({
  format: PROJECT_FORMAT,
  version: PROJECT_VERSION,
  revision: 0,
  name: "Quick settings",
  ui,
  start: "main",
  display: { density: "native", look: "client", input: "gamepad" },
  state: {
    showShelves: { initial: true },
    shelves: { initial: 4 },
    view: { initial: "list" },
    query: { initial: "" },
    game: { initial: "g1" },
  },
  testData: {
    plugin: { name: "Example plugin", version: "0.3.0" },
    games: [
      { id: "g1", title: "Northern Lights", hours: "12 h" },
      { id: "g2", title: "Harbor Tales", hours: "3 h" },
      { id: "g3", title: "Clockwork Garden", hours: "41 h" },
    ],
  },
  screens: [
    {
      id: "main",
      name: "Main",
      surface: "qam",
      nodes: [
        {
          id: "sec-display",
          type: "ShSection",
          props: { title: { lit: "Display" } },
          events: {},
          slots: {
            children: [
              {
                id: "tog-shelves",
                type: "ShToggleRow",
                props: { label: { lit: "Shelves on Home" }, checked: { state: "showShelves" } },
                events: { onChange: [{ do: "set-from-event", state: "showShelves" }] },
                slots: {
                  children: [
                    {
                      id: "sld-count",
                      type: "ShSliderRow",
                      props: {
                        label: { lit: "Shelves shown" },
                        value: { state: "shelves" },
                        min: { lit: 1 },
                        max: { lit: 8 },
                        step: { lit: 1 },
                      },
                      events: { onChange: [{ do: "set-from-event", state: "shelves" }] },
                      slots: {},
                    },
                  ],
                },
              },
              {
                id: "seg-view",
                type: "ShSegmented",
                props: {
                  ariaLabel: { lit: "View" },
                  value: { state: "view" },
                  options: {
                    lit: [
                      { value: "list", label: "List" },
                      { value: "grid", label: "Grid" },
                    ],
                  },
                },
                events: { onChange: [{ do: "set-from-event", state: "view" }] },
                slots: {},
              },
            ],
          },
        },
        {
          id: "sec-games",
          type: "ShSection",
          props: { title: { lit: "Recent games" } },
          events: {},
          slots: {
            children: [
              {
                id: "search",
                type: "ShSearchField",
                props: {
                  label: { lit: "Search games" },
                  placeholder: { lit: "Search" },
                  clearLabel: { lit: "Clear" },
                  value: { state: "query" },
                },
                events: { onChange: [{ do: "set-from-event", state: "query" }] },
                slots: {},
              },
              {
                id: "row-game",
                type: "ShNavRow",
                props: { label: { data: "game.title" }, meta: { data: "game.hours" } },
                events: {
                  onActivate: [
                    { do: "set-from-data", state: "game", data: "game.id" },
                    { do: "go", screen: "details" },
                  ],
                },
                slots: {},
                repeat: { data: "games", as: "game" },
                when: {
                  source: { data: "game.title" },
                  test: "contains",
                  against: { state: "query" },
                },
              },
              {
                id: "empty-games",
                type: "ShEmptyState",
                props: {
                  title: { lit: "No games yet" },
                  body: { lit: "Play something and it shows here." },
                },
                events: {},
                slots: {},
                when: { source: { data: "games" }, test: "empty" },
              },
            ],
          },
        },
        {
          id: "row-about",
          type: "ShNavRow",
          props: { label: { lit: "About" }, icon: { icon: "notes" } },
          events: { onActivate: [{ do: "go", screen: "about" }] },
          slots: {},
        },
      ],
    },
    {
      id: "details",
      name: "Game details",
      surface: "page",
      nodes: [
        {
          id: "sec-game",
          type: "ShSection",
          props: { title: { data: "game.title" }, variant: { lit: "page" } },
          events: {},
          repeat: { data: "games", as: "game" },
          when: { source: { data: "game.id" }, test: "equals", against: { state: "game" } },
          slots: {
            children: [
              {
                id: "val-hours",
                type: "ShValueRow",
                props: { label: { lit: "Played" }, value: { data: "game.hours" } },
                events: {},
                slots: {},
              },
            ],
          },
        },
        {
          id: "btn-list",
          type: "ShButton",
          props: { children: { lit: "Back to the list" }, icon: { icon: "back" } },
          events: { onActivate: [{ do: "go", screen: "main" }] },
          slots: {},
        },
      ],
    },
    {
      id: "about",
      name: "About",
      surface: "page",
      nodes: [
        {
          id: "sec-about",
          type: "ShSection",
          props: { title: { lit: "About" }, variant: { lit: "page" } },
          events: {},
          slots: {
            children: [
              {
                id: "val-name",
                type: "ShValueRow",
                props: { label: { lit: "Plugin" }, value: { data: "plugin.name" } },
                events: {},
                slots: {},
              },
              {
                id: "val-version",
                type: "ShValueRow",
                props: {
                  label: { lit: "Version" },
                  value: { data: "plugin.version" },
                  mono: { lit: true },
                },
                events: {},
                slots: {},
              },
            ],
          },
        },
        {
          id: "set-back",
          type: "ShButtonSet",
          props: {},
          events: {},
          slots: {
            children: [
              {
                id: "btn-back",
                type: "ShButton",
                props: { children: { lit: "Back" }, icon: { icon: "back" } },
                events: { onActivate: [{ do: "go", screen: "main" }] },
                slots: {},
              },
            ],
          },
        },
      ],
    },
  ],
});

export const renameDialog = (ui: string): StudioProject => ({
  ...blankProject(ui, "Rename dialog"),
  state: { name: { initial: "My shelf" }, open: { initial: true } },
  testData: {},
  screens: [
    {
      id: "main",
      name: "Main",
      surface: "modal",
      nodes: [
        {
          id: "modal",
          type: "ShModal",
          props: {
            title: { lit: "Rename the shelf" },
            description: { lit: "The name shows on Home." },
          },
          events: { onCancel: [{ do: "set", state: "open", value: false }] },
          when: { source: { state: "open" }, test: "truthy" },
          slots: {
            children: [
              {
                id: "field",
                type: "ShTextField",
                props: { label: { lit: "Name" }, value: { state: "name" } },
                events: { onChange: [{ do: "set-from-event", state: "name" }] },
                slots: {},
              },
            ],
            actions: [
              {
                id: "pair",
                type: "ShButtonSet",
                props: { fill: { lit: true } },
                events: {},
                slots: {
                  children: [
                    {
                      id: "cancel",
                      type: "ShButton",
                      props: { children: { lit: "Cancel" }, shape: { lit: "wide" } },
                      events: { onActivate: [{ do: "set", state: "open", value: false }] },
                      slots: {},
                    },
                    {
                      id: "save",
                      type: "ShButton",
                      props: {
                        children: { lit: "Save" },
                        shape: { lit: "wide" },
                        variant: { lit: "primary" },
                      },
                      events: { onActivate: [{ do: "set", state: "open", value: false }] },
                      slots: {},
                    },
                  ],
                },
              },
            ],
          },
        },
        {
          id: "reopen",
          type: "ShButton",
          props: { children: { lit: "Open the dialog again" } },
          events: { onActivate: [{ do: "set", state: "open", value: true }] },
          when: { source: { state: "open" }, test: "falsy" },
          slots: {},
        },
      ],
    },
  ],
});

export const EXAMPLES = [
  {
    id: "quick-settings",
    label: "Quick settings (a list with a search and the details of each item)",
    make: quickSettings,
  },
  { id: "rename-dialog", label: "Rename dialog (a modal with a field)", make: renameDialog },
  { id: "blank", label: "Blank project", make: (ui: string) => blankProject(ui) },
] as const;
