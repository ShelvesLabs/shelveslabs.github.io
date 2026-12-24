// The button that turns the page light or dark, kept for the next visit.

const system = matchMedia("(prefers-color-scheme: dark)");

const current = () => document.documentElement.dataset.theme ?? (system.matches ? "dark" : "light");

function keep(theme: string) {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Without storage, the choice lasts for the page.
  }
}

export function wireTheme(button: HTMLButtonElement) {
  const label = () => {
    const { toLight = "", toDark = "" } = button.dataset;
    button.textContent = current() === "dark" ? toLight : toDark;
  };
  button.addEventListener("click", () => {
    const theme = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    keep(theme);
    label();
  });
  system.addEventListener("change", label);
  label();
}
