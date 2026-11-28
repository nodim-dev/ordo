import { describe, expect, it } from "vitest";
import { findReferenceTokens, getReferencePrefixes } from "./reference";

describe("findReferenceTokens", () => {
  const prefixes = getReferencePrefixes(["L1", "S2", "RS-9", "TAURI-2"]);

  it("finds rule IDs whose prefix is used by a real rule, in the same form", () => {
    const tokens = findReferenceTokens("See L1, RS-9 and TAURI-12 (S3).", prefixes);
    expect(tokens.map((token) => token.text)).toEqual(["L1", "RS-9", "TAURI-12", "S3"]);
  });

  it("ignores lookalikes: other prefixes, and a known letter in hyphenated form", () => {
    const tokens = findReferenceTokens("ECDSA P-256, D1, SHA256, L-3, UUIDv7, RS9", prefixes);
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
    const [token] = findReferenceTokens("Use L1.", prefixes);
    expect(token).toMatchObject({ start: 4, end: 6 });
  });
});
