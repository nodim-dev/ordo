import {
  cleanTestStorage,
  getTestStorage,
  setTestStorageKey,
  useTestStorageEngine,
} from "@nanostores/persistent";
import { cleanStores } from "nanostores";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { $settings, cycleTheme, toggleOpinionMode } from "@/client/state/settings/index.ts";

beforeAll(() => {
  useTestStorageEngine();
});

afterEach(() => {
  cleanStores($settings);
  cleanTestStorage();
});

describe("settings", () => {
  it("defaults to the system theme with opinions shown", () => {
    const stop = $settings.listen(() => {});
    expect($settings.get()).toEqual({ theme: "system", opinions: "shown" });
    stop();
  });

  // client/public/theme.js and earlier visits use these keys.
  it("reads the saved ordo:theme and ordo:opinions keys", () => {
    setTestStorageKey("ordo:theme", "dark");
    setTestStorageKey("ordo:opinions", "collapsed");
    const stop = $settings.listen(() => {});
    expect($settings.get()).toEqual({ theme: "dark", opinions: "collapsed" });
    stop();
  });

  it("cycles the theme and toggles opinions into the same keys", () => {
    const stop = $settings.listen(() => {});
    cycleTheme();
    toggleOpinionMode();
    expect(getTestStorage()).toEqual({ "ordo:theme": "light", "ordo:opinions": "collapsed" });
    cycleTheme();
    cycleTheme();
    toggleOpinionMode();
    expect(getTestStorage()).toEqual({ "ordo:theme": "system", "ordo:opinions": "shown" });
    stop();
  });
});
