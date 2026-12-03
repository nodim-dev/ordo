import MiniSearch from "minisearch";
import { spec } from "@/client/state/spec/index.ts";

export const SEARCH_RESULT_KINDS = ["rule", "section", "opinion", "page"] as const;
export type SearchResultKind = (typeof SEARCH_RESULT_KINDS)[number];

export interface SearchEntry {
  id: string;
  kind: SearchResultKind;
  label: string;
  title: string;
  text: string;
  route: string;
}

let index: MiniSearch<SearchEntry> | null = null;
let entries: Map<string, SearchEntry> | null = null;

function getEntries(): SearchEntry[] {
  const rules = spec.rules.map<SearchEntry>((rule) => ({
    id: `rule:${rule.id}`,
    kind: "rule",
    label: rule.id,
    title: rule.title,
    text: rule.preview,
    route: rule.route,
  }));
  const opinions = spec.opinions.map<SearchEntry>((opinion) => ({
    id: `opinion:${opinion.anchor}:${opinion.documentId}`,
    kind: "opinion",
    label: opinion.ruleId ? `Opinion · ${opinion.ruleId}` : "Opinion",
    title: opinion.title,
    text: opinion.preview,
    route: opinion.route,
  }));
  const sections = spec.documents.flatMap((document) =>
    document.sections.map<SearchEntry>((section) => ({
      id: `section:${document.id}:${section.anchor}`,
      kind: "section",
      label: section.number ? `§${section.number}` : (document.extension?.name ?? document.title),
      title: section.title,
      text: "",
      route: section.route,
    })),
  );
  const pages = spec.documents.map<SearchEntry>((document) => ({
    id: `page:${document.id}`,
    kind: "page",
    label: document.kind === "extension" ? "Extension" : "Page",
    title: document.title,
    text: "",
    route: document.route,
  }));
  return [...rules, ...opinions, ...sections, ...pages];
}

/** Searches rules, opinions, sections and pages. The index is built on first use. */
export function searchSpec(query: string, limit = 20): SearchEntry[] {
  if (!index || !entries) {
    const all = getEntries();
    entries = new Map(all.map((entry) => [entry.id, entry]));
    index = new MiniSearch<SearchEntry>({
      fields: ["label", "title", "text"],
      storeFields: ["id"],
      searchOptions: { boost: { label: 4, title: 2 }, prefix: true, fuzzy: 0.15 },
    });
    index.addAll(all);
  }
  const trimmed = query.trim();
  if (!trimmed) return [];
  const exact = entries.get(`rule:${trimmed.toUpperCase()}`);
  const results = index
    .search(trimmed)
    .map((result) => entries?.get(String(result.id)))
    .filter((entry): entry is SearchEntry => Boolean(entry) && entry !== exact);
  return (exact ? [exact, ...results] : results).slice(0, limit);
}
