import spec, { bodies, sourceTexts } from "virtual:ordo/spec";
import type { Root } from "hast";
import type { DocumentEntry, Opinion, Rule, SectionEntry } from "@/core/spec/entity.ts";

/**
 * The spec's index is built into the bundle at build time, so lookups are
 * synchronous. Page bodies and source texts are loaded per page, by route.
 */
export { spec };

const documentsById = new Map(spec.documents.map((document) => [document.id, document]));
const rulesById = new Map(spec.rules.map((rule) => [rule.id, rule]));

export function getDocument(id: string): DocumentEntry | undefined {
  return documentsById.get(id);
}

export function getCore(): DocumentEntry {
  const core = documentsById.get("core");
  if (!core) throw new Error("The content has no ORDO.md.");
  return core;
}

export function getCoreSection(slug: string): SectionEntry | undefined {
  return getCore().sections.find((section) => section.slug === slug);
}

export function getExtensions(): DocumentEntry[] {
  return spec.documents.filter((document) => document.kind === "extension");
}

export function getRule(id: string): Rule | undefined {
  return rulesById.get(id);
}

export function getRulesOfDocument(documentId: string): Rule[] {
  return spec.rules.filter((rule) => rule.documentId === documentId);
}

export function getOpinionOfRule(ruleId: string): Opinion | undefined {
  return spec.opinions.find((opinion) => opinion.ruleId === ruleId);
}

export function getSource(path: string) {
  return spec.sources.find((source) => source.path === path);
}

/** The body of the page at a route: a document, or a core section. */
export async function loadBody(route: string): Promise<Root | null> {
  const load = bodies[route];
  return load ? (await load()).default : null;
}

/** The text of the source file at a route. */
export async function loadSourceText(route: string): Promise<string | null> {
  const load = sourceTexts[route];
  return load ? (await load()).default : null;
}

/** The document a rule lives in, with a readable label ("Core §3", "rust"). */
export function getRuleLocation(rule: Rule): string {
  if (rule.documentId === "core") {
    const section = getCore().sections.find((item) => item.ruleIds.includes(rule.id));
    return section?.number ? `Core §${section.number} ${section.title}` : "Core";
  }
  const document = documentsById.get(rule.documentId);
  return document?.extension ? `Extension: ${document.extension.name}` : (document?.title ?? "");
}
