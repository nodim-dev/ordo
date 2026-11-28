/**
 * Rule IDs come in two forms: a single letter and a number (`L1`, `S2`), or an
 * extension prefix, a hyphen and a number (`RS-9`, `TAURI-2`). A token only counts
 * as a reference when its prefix is used by a real rule in the same form, so
 * `P-256` or `D1` are never mistaken for rule IDs.
 */
const TOKEN_PATTERN = /\b(?:[A-Z]+-\d+|[A-Z]\d+)\b|§\d+/g;

export interface ReferenceToken {
  text: string;
  start: number;
  end: number;
  kind: "rule" | "section";
}

export interface ReferencePrefixes {
  plain: Set<string>;
  hyphenated: Set<string>;
}

export function getReferencePrefixes(ruleIds: Iterable<string>): ReferencePrefixes {
  const plain = new Set<string>();
  const hyphenated = new Set<string>();
  for (const id of ruleIds) {
    const prefix = getPrefix(id);
    if (id.includes("-")) hyphenated.add(prefix);
    else plain.add(prefix);
  }
  return { plain, hyphenated };
}

export function findReferenceTokens(text: string, prefixes: ReferencePrefixes): ReferenceToken[] {
  const tokens: ReferenceToken[] = [];
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const token = match[0];
    const start = match.index;
    const end = start + token.length;
    if (token.startsWith("§")) {
      tokens.push({ text: token, start, end, kind: "section" });
      continue;
    }
    const prefix = getPrefix(token);
    const known = token.includes("-")
      ? prefixes.hyphenated.has(prefix)
      : prefixes.plain.has(prefix);
    if (known) tokens.push({ text: token, start, end, kind: "rule" });
  }
  return tokens;
}

function getPrefix(id: string): string {
  return id.replace(/-?\d+$/, "");
}
