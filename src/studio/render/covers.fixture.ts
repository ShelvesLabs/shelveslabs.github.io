// A page with a shelf of cards and a grid of the same cards, one for each game of the test data.
import { blankProject, emptyNode, type StudioNode, type StudioProject } from "../model/project.ts";

const card = (id: string): StudioNode => ({
  ...emptyNode("ShMediaCard", id),
  props: { title: { data: "game.title" }, fill: { data: "game.color" } },
  events: { onActivate: [{ do: "set-from-data", state: "game", data: "game.id" }] },
  repeat: { data: "games", as: "game" },
});

export function covers(ui: string): StudioProject {
  const shelf: StudioNode = {
    ...emptyNode("ShShelf", "shelf"),
    props: { label: { lit: "Games" }, itemHeight: { lit: 180 } },
    events: { onItemFocus: [{ do: "set-from-event", state: "place" }] },
    slots: { children: [card("shelf-card")] },
  };
  const grid: StudioNode = {
    ...emptyNode("ShTileGrid", "grid"),
    slots: { children: [card("grid-card")] },
  };
  const project = blankProject(ui, "Covers");
  return {
    ...project,
    state: { game: { initial: "g1" }, place: { initial: 0 } },
    testData: {
      games: [
        { id: "g1", title: "Northern Lights", color: "#2f5d8a" },
        { id: "g2", title: "Harbor Tales", color: "#8a5a2f" },
        { id: "g3", title: "Clockwork Garden", color: "#3f7a52" },
      ],
    },
    screens: project.screens.map((screen) => ({ ...screen, nodes: [shelf, grid] })),
  };
}
