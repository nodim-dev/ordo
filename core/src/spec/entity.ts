import type { Root as HastRoot } from "hast";

/** A file under `core/content/ordo/`, with its path relative to that folder. */
export type ContentFile = {
  path: string;
  text: string;
};

export const DOCUMENT_KINDS = ["core", "extension", "page"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type Heading = {
  depth: number;
  text: string;
  /** GitHub-compatible anchor, so links written for GitHub keep working. */
  anchor: string;
};

/** A `##` section. Core sections are pages of their own; others are outline entries. */
export type Section = {
  /** The section number in core (`3` for "## 3. Layers …"), if it has one. */
  number: number | null;
  title: string;
  anchor: string;
  /** URL slug for core section pages: the title without its number. */
  slug: string;
  route: string;
  ruleIds: string[];
  /** Rendered body. Only filled for core sections. */
  body: HastRoot | null;
};

export type ExtensionMeta = {
  name: string;
  kind: string;
  requires: string[];
  worksWith: string[];
};

export type SpecDocument = {
  /** `core`, `ext/<name>`, or the path without `.md` for other pages. */
  id: string;
  kind: DocumentKind;
  path: string;
  route: string;
  title: string;
  version: string | null;
  frontmatter: Record<string, unknown>;
  extension: ExtensionMeta | null;
  /** Core: the part before the first section. Others: the whole document. */
  body: HastRoot;
  headings: Heading[];
  sections: Section[];
};

/**
 * How a project checks a rule, from the rule's `*Checked by: …*` marker. Every
 * check but `review` is automatic once the project's setup follows the templates.
 */
export const RULE_CHECKS = ["lint", "type", "check", "test", "review"] as const;
export type RuleCheck = (typeof RULE_CHECKS)[number];

export function isRuleCheck(value: string): value is RuleCheck {
  return (RULE_CHECKS as readonly string[]).includes(value);
}

export type Rule = {
  id: string;
  title: string;
  /** Empty for principles, which other rules make concrete. */
  checks: RuleCheck[];
  /** Plain-text preview of the rule, for hover cards and search. */
  preview: string;
  documentId: string;
  sectionAnchor: string | null;
  anchor: string;
  route: string;
};

export type Opinion = {
  title: string;
  /** The rule it explains: named in the title (`Opinion (ORDO-6)`), or the rule before it. */
  ruleId: string | null;
  documentId: string;
  anchor: string;
  route: string;
  preview: string;
};

/** A non-Markdown file shown as source, such as a template rule file. */
export type SourceFile = {
  path: string;
  route: string;
  text: string;
  language: string;
};

export const PROBLEM_KINDS = [
  "duplicate-rule",
  "unknown-reference",
  "broken-link",
  "unknown-extension",
  "extension-table",
  "missing-check",
  "unknown-check",
  "rule-prefix",
  "extension-name",
] as const;
export type ProblemKind = (typeof PROBLEM_KINDS)[number];

export type Problem = {
  kind: ProblemKind;
  path: string;
  message: string;
};

export type Spec = {
  version: string | null;
  documents: SpecDocument[];
  rules: Rule[];
  opinions: Opinion[];
  sources: SourceFile[];
  /** Extension names linked from core's extension table. */
  listedExtensions: string[];
  problems: Problem[];
};

/** A section without its body, for the site's index. */
export type SectionEntry = Omit<Section, "body">;

/** A document without its bodies, for the site's index. */
export type DocumentEntry = Omit<SpecDocument, "body" | "sections"> & {
  sections: SectionEntry[];
};

/** A source file without its text, for the site's index. */
export type SourceEntry = Omit<SourceFile, "text">;

/**
 * What the site loads up front: everything but page bodies and source texts,
 * which it loads per page, by route.
 */
export type SpecIndex = Omit<Spec, "documents" | "sources"> & {
  documents: DocumentEntry[];
  sources: SourceEntry[];
};
