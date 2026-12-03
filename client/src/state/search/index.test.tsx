import { describe, expect, it } from "vitest";
import { spec } from "@/client/state/spec/index.ts";
import { searchSpec } from "./index.ts";

describe("searchSpec", () => {
  it("puts an exact rule ID first", () => {
    const rule = spec.rules[0];
    if (!rule) throw new Error("The content has no rules.");
    expect(searchSpec(rule.id.toLowerCase())[0]?.label).toBe(rule.id);
  });

  it("returns nothing for an empty query", () => {
    expect(searchSpec("   ")).toEqual([]);
  });
});
