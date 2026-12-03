import spec from "virtual:ordo/spec";
import type { Opinion, Rule, Section, SpecDocument } from "@/core/spec/entity.ts";

/** The spec is built into the bundle at build time, so lookups are synchronous. */
export { spec };

const documentsById = new Map(spec.documents.map((document) => [document.id, document]));
const rulesById = new Map(spec.rules.map((rule) => [rule.id, rule]));

export function getDocument(id: string): SpecDocument | undefined {
  return documentsById.get(id);
}

export function getCore(): SpecDocument {
  const core = documentsById.get("core");
  if (!core) throw new Error("The content has no ORDO.md.");
  return core;
}

export function getCoreSection(slug: string): Section | undefined {
  return getCore().sections.find((section) => section.slug === slug);
}

export function getExtensions(): SpecDocument[] {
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

/** The document a rule lives in, with a readable label ("Core §3", "rust"). */
export function getRuleLocation(rule: Rule): string {
  if (rule.documentId === "core") {
    const section = getCore().sections.find((item) => item.ruleIds.includes(rule.id));
    return section?.number ? `Core §${section.number} ${section.title}` : "Core";
  }
  const document = documentsById.get(rule.documentId);
  return document?.extension ? `Extension: ${document.extension.name}` : (document?.title ?? "");
}
