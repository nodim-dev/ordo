import { persistentAtom } from "@nanostores/persistent";
import { useStore } from "@nanostores/react";

export const OPINION_MODES = ["shown", "collapsed"] as const;
export type OpinionMode = (typeof OPINION_MODES)[number];

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const $opinionMode = persistentAtom<OpinionMode>("ordo:opinions", "shown");
// client/public/theme.js reads this key before the first paint; keep them in sync.
export const $theme = persistentAtom<Theme>("ordo:theme", "system");

export function useOpinionMode(): OpinionMode {
  return useStore($opinionMode);
}

export function useTheme(): Theme {
  return useStore($theme);
}

export function toggleOpinionMode(): void {
  $opinionMode.set($opinionMode.get() === "shown" ? "collapsed" : "shown");
}

export function cycleTheme(): void {
  const next = THEMES[(THEMES.indexOf($theme.get()) + 1) % THEMES.length] ?? "system";
  $theme.set(next);
}
