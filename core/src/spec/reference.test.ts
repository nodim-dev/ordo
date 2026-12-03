import { describe, expect, it } from "vitest";
import { findReferenceTokens, getReferencePrefixes } from "./reference.ts";

describe("findReferenceTokens", () => {
  const prefixes = getReferencePrefixes(["LAYER-1", "SERVER-2", "RUST-9", "TAURI-2"]);

  it("finds rule IDs whose prefix is used by a real rule, in the same form", () => {
    const tokens = findReferenceTokens("See LAYER-1, RUST-9 and TAURI-12 (SERVER-3).", prefixes);
    expect(tokens.map((token) => token.text)).toEqual([
      "LAYER-1",
      "RUST-9",
      "TAURI-12",
      "SERVER-3",
    ]);
  });

  it("ignores lookalikes: other prefixes, and known prefixes without a hyphen", () => {
    const tokens = findReferenceTokens("ECDSA P-256, SHA-256, L1, UUIDv7, RS9, LAYER1", prefixes);
    expect(tokens).toEqual([]);
  });

  it("finds section references", () => {
    const tokens = findReferenceTokens("see §3 and §16", prefixes);
    expect(tokens.map((token) => [token.text, token.kind])).toEqual([
      ["§3", "section"],
      ["§16", "section"],
    ]);
  });

  it("reports positions so the text can be split around tokens", () => {
    const [token] = findReferenceTokens("Use LAYER-1.", prefixes);
    expect(token).toMatchObject({ start: 4, end: 11 });
  });
});
