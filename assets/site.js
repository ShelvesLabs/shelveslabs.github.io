/* Shelves Labs site: copy buttons on code blocks and the guides menu. */
(function () {
  "use strict";

  function wireCopy() {
    const body = document.body;
    const copyLabel = body.getAttribute("data-copy-label") || "Copy";
    const copiedLabel = body.getAttribute("data-copied-label") || "Copied";
    const buttons = document.querySelectorAll("[data-copy]");
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        const btn = this;
        const code = btn.parentNode.querySelector("code");
        const text = code ? code.textContent : "";
        const done = function () {
          btn.textContent = copiedLabel;
          btn.classList.add("done");
          setTimeout(function () {
            btn.textContent = copyLabel;
            btn.classList.remove("done");
          }, 1500);
        };
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {
            /* clipboard refused */
          });
        }
      });
    }
  }

  // The guides menu starts collapsed on narrow screens, open on wide ones.
  function collapseMenu() {
    const menu = document.querySelector(".side-menu");
    if (menu && window.matchMedia?.("(max-width: 900px)").matches) menu.removeAttribute("open");
  }

  collapseMenu();
  wireCopy();
})();
