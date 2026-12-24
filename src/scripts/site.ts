// Copy buttons on code blocks, the search and the guides menu collapsed on narrow screens.
import { wireSearch } from "../search/dialog.ts";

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

const menu = document.querySelector(".side-menu");
if (menu && matchMedia("(max-width: 900px)").matches) menu.removeAttribute("open");

const searchButton = document.querySelector<HTMLButtonElement>("#search-open");
const searchDialog = document.querySelector<HTMLDialogElement>("#search");
if (searchButton && searchDialog) wireSearch(searchButton, searchDialog);
