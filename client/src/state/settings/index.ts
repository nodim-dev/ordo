import { persistentMap } from "@nanostores/persistent";
import { useStore } from "@nanostores/react";

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const OPINION_MODES = ["shown", "collapsed"] as const;
export type OpinionMode = (typeof OPINION_MODES)[number];

// A type, not an interface: persistentMap needs an index signature.
export type Settings = {
  theme: Theme;
  opinions: OpinionMode;
};

// Each key is stored as `ordo:<key>`, and the map loads every `ordo:` key, so
// all of the site's stored values belong here. client/public/theme.js reads
// `ordo:theme` before the first paint; keep them in sync.
export const $settings = persistentMap<Settings>("ordo:", { theme: "system", opinions: "shown" });

export function useSettings(): Settings {
  return useStore($settings);
}

export function cycleTheme(): void {
  const theme = $settings.get().theme;
  $settings.setKey("theme", THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? "system");
}

export function toggleOpinionMode(): void {
  $settings.setKey("opinions", $settings.get().opinions === "shown" ? "collapsed" : "shown");
}
