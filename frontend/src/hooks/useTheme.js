// Light-only theme state.
export function getTheme() {
  return "light";
}

export function setTheme() {
  document.documentElement.setAttribute("data-theme", "light");
}

export function useTheme() {
  return { theme: "light", toggleTheme: () => {} };
}
