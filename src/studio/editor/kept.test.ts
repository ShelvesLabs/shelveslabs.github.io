import { expect, it } from "vitest";
import { renameDialog } from "../examples/examples.ts";
import { restoreFrom } from "./kept.ts";
import { UI_VERSION } from "./versions.ts";

it("takes up the browser's copy, a broken link included", () => {
  const project = { ...renameDialog(UI_VERSION), state: {} };
  const restored = restoreFrom(JSON.stringify(project));
  expect(restored.project).toEqual(project);
  expect(restored.aside).toBeUndefined();
});

it("sets a copy that does not open aside, with its text", () => {
  const restored = restoreFrom('{"format":"other"}');
  expect(restored.project.name).toBe("Quick settings");
  expect(restored.aside?.text).toBe('{"format":"other"}');
  expect(restored.aside?.reason).toContain("not a UI Studio project");
  const later = restoreFrom(JSON.stringify(renameDialog(UI_VERSION)), restored.aside?.text);
  expect(later).toMatchObject({ project: { name: "Rename dialog" }, aside: restored.aside });
});
