// Applies the dark theme before the first paint, so the page doesn't flash light.
// A plain script, not bundled, because it must block rendering; the CSP forbids
// inline scripts. It mirrors the $theme setting (client/src/state/settings) and
// the effect in client/src/views/layout.tsx, which takes over once React runs.
try {
  const theme = localStorage.getItem("ordo:theme");
  const dark =
    theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
} catch {
  // Storage can be blocked; React applies the theme once it runs.
}
