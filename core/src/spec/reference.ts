/**
 * A rule ID is a prefix, a hyphen and a number (`LAYER-1`, `RUST-9`, `TAURI-2`).
 * A token only counts as a reference when a real rule uses its prefix, so
 * `P-256` or `SHA-256` are never mistaken for rule IDs.
 */
const TOKEN_PATTERN = /\b[A-Z]+-\d+\b|§\d+/g;

export type ReferenceToken = {
  text: string;
  start: number;
  end: number;
  kind: "rule" | "section";
};

/** The prefixes real rules use (`LAYER`, `RUST`). */
export type ReferencePrefixes = ReadonlySet<string>;

export function getReferencePrefixes(ruleIds: Iterable<string>): ReferencePrefixes {
  return new Set(Array.from(ruleIds, (id) => id.replace(/-\d+$/, "")));
}

export function findReferenceTokens(text: string, prefixes: ReferencePrefixes): ReferenceToken[] {
  const tokens: ReferenceToken[] = [];
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const token = match[0];
    const start = match.index;
    const end = start + token.length;
    if (token.startsWith("§")) tokens.push({ text: token, start, end, kind: "section" });
    else if (prefixes.has(token.replace(/-\d+$/, ""))) {
      tokens.push({ text: token, start, end, kind: "rule" });
    }
  }
  return tokens;
}
