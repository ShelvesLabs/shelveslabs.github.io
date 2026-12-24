// Copy buttons on code blocks, the search and the theme.
import { wireSearch } from "../search/dialog.ts";
import { wireTheme } from "./theme.ts";

function copied(button: HTMLElement) {
  const { copyLabel = "Copy", copiedLabel = "Copied" } = document.body.dataset;
  button.textContent = copiedLabel;
  button.classList.add("done");
  setTimeout(() => {
    button.textContent = copyLabel;
    button.classList.remove("done");
  }, 1500);
}

for (const button of document.querySelectorAll<HTMLElement>("[data-copy]")) {
  button.addEventListener("click", () => {
    const text = button.parentElement?.querySelector("code")?.textContent ?? "";
    navigator.clipboard?.writeText(text).then(
      () => copied(button),
      () => undefined,
    );
  });
}

// What scrolls sideways takes the focus, so the arrow keys can move it.
function reachScrollers() {
  for (const box of document.querySelectorAll<HTMLElement>(".code pre, .table-wrap")) {
    if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
    else box.removeAttribute("tabindex");
  }
}

reachScrollers();
addEventListener("resize", reachScrollers);

const searchButton = document.querySelector<HTMLButtonElement>("#search-open");
const searchDialog = document.querySelector<HTMLDialogElement>("#search");
if (searchButton && searchDialog) wireSearch(searchButton, searchDialog);

const themeButton = document.querySelector<HTMLButtonElement>("#theme");
if (themeButton) wireTheme(themeButton);
