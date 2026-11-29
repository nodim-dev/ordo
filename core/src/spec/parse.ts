import GithubSlugger from "github-slugger";
import type { Root as HastRoot } from "hast";
import type {
  Blockquote,
  Link,
  List,
  Heading as MdastHeading,
  Paragraph,
  PhrasingContent,
  Root,
  RootContent,
  Strong,
  Text,
} from "mdast";
import { toHast } from "mdast-util-to-hast";
import { toString as toPlainText } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { parse as parseYaml } from "yaml";
import {
  type ContentFile,
  type DocumentKind,
  type ExtensionMeta,
  type Heading,
  isRuleCheck,
  type Opinion,
  type Problem,
  RULE_CHECKS,
  type Rule,
  type RuleCheck,
  type Section,
  type SourceFile,
  type Spec,
  type SpecDocument,
} from "./entity";
import { findReferenceTokens, getReferencePrefixes, type ReferencePrefixes } from "./reference";
import {
  getCoreSectionRoute,
  getDocumentId,
  getDocumentRoute,
  getRuleAnchor,
  getSourceRoute,
} from "./route";

const RULE_ID_PATTERN = /^([A-Z]+-\d+)\.(?:\s+|$)/;
const CHECK_PATTERN = /^Checked by: (.+)\.$/;
const PREVIEW_LENGTH = 420;

const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkFrontmatter, ["yaml"]);

/** Everything known about one Markdown file while the spec is being built. */
interface Draft {
  document: Omit<SpecDocument, "body" | "sections">;
  tree: Root;
  /** Heading anchor → the core section anchor that contains it. */
  sectionOfAnchor: Map<string, string>;
  anchors: Set<string>;
}

/**
 * Builds the spec from the files in `core/content/zsorg/`. Pure: the caller reads
 * the files. Problems (broken links, unknown references) are collected, not thrown,
 * so the site can still render while the check tool reports them.
 */
export function parseSpec(files: ContentFile[]): Spec {
  const problems: Problem[] = [];
  const pages = files.filter((file) => isPage(file.path));
  const sources = files
    .filter((file) => !isPage(file.path))
    .map((file) => toSourceFile(file))
    .sort((a, b) => a.path.localeCompare(b.path));

  const drafts = pages.map((file) => createDraft(file));
  const core = drafts.find((draft) => draft.document.kind === "core");

  const coreSections = core ? splitCoreSections(core) : [];
  const rules: Rule[] = [];
  const opinions: Opinion[] = [];
  for (const draft of drafts) {
    collectRulesAndOpinions(draft, coreSections, rules, opinions, problems);
  }

  const rulesById = new Map(rules.map((rule) => [rule.id, rule]));
  const prefixes = getReferencePrefixes(rulesById.keys());
  const context: LinkContext = { drafts, coreSections, sources, rulesById, prefixes, problems };
  for (const draft of drafts) {
    rewriteLinks(draft, context);
    insertReferences(draft.tree, draft.document.path, context);
  }
  for (const source of sources) checkSourceReferences(source, context);

  const documents = drafts.map((draft) => finishDocument(draft, coreSections));
  const listedExtensions = core ? findListedExtensions(core.tree) : [];

  return {
    version: core?.document.version ?? null,
    documents,
    rules,
    opinions,
    sources,
    listedExtensions,
    problems,
  };
}

function isPage(path: string): boolean {
  if (!path.endsWith(".md")) return false;
  return !path.startsWith("templates/") || path === "templates/README.md";
}

function toSourceFile(file: ContentFile): SourceFile {
  const extension = file.path.split(".").pop() ?? "";
  const language = extension === "mdc" || extension === "md" ? "markdown" : extension;
  return { path: file.path, route: getSourceRoute(file.path), text: file.text, language };
}

function getDocumentKind(path: string): DocumentKind {
  if (path === "ZSORG.md") return "core";
  if (path.startsWith("ext/")) return "extension";
  return "page";
}

function createDraft(file: ContentFile): Draft {
  const tree = markdown.parse(file.text);
  const kind = getDocumentKind(file.path);

  let frontmatter: Record<string, unknown> = {};
  const first = tree.children[0];
  if (first?.type === "yaml") {
    frontmatter = (parseYaml(first.value) as Record<string, unknown> | null) ?? {};
    tree.children.shift();
  }

  let title = typeof frontmatter.name === "string" ? frontmatter.name : file.path;
  const titleIndex = tree.children.findIndex((node) => node.type === "heading" && node.depth === 1);
  if (titleIndex !== -1) {
    title = toPlainText(tree.children[titleIndex]);
    tree.children.splice(titleIndex, 1);
  }

  let version: string | null = null;
  let extension: ExtensionMeta | null = null;
  const header = tree.children[0];
  if (header?.type === "paragraph" && /^Version /.test(toPlainText(header.children[0]))) {
    version = /Version ([\d.]+(?: \(draft\))?)/.exec(toPlainText(header))?.[1] ?? null;
    if (kind === "extension") extension = parseExtensionHeader(file.path, header);
    tree.children.shift();
  }

  // Section breaks are a Markdown reading aid; the site separates sections itself.
  tree.children = tree.children.filter((node) => node.type !== "thematicBreak");

  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  const anchors = new Set<string>();
  for (const node of tree.children) {
    if (node.type !== "heading") continue;
    const text = toPlainText(node);
    const anchor = slugger.slug(text);
    setProperties(node, { id: anchor });
    headings.push({ depth: node.depth, text, anchor });
    anchors.add(anchor);
  }

  return {
    document: {
      id: getDocumentId(file.path),
      kind,
      path: file.path,
      route: getDocumentRoute(file.path),
      title,
      version,
      frontmatter,
      extension,
      headings,
    },
    tree,
    sectionOfAnchor: new Map(),
    anchors,
  };
}

/** `Kind: platform · Requires: ZSORG core + [rust](rust.md) · Works with [lan](lan.md)` */
function parseExtensionHeader(path: string, header: Paragraph): ExtensionMeta {
  const name = /^ext\/(.+)\.md$/.exec(path)?.[1] ?? path;
  const segments: PhrasingContent[][] = [[]];
  for (const node of header.children) {
    if (node.type === "text" && node.value.includes("·")) {
      const parts = node.value.split("·");
      parts.forEach((part, index) => {
        if (index > 0) segments.push([]);
        segments[segments.length - 1]?.push({ type: "text", value: part });
      });
    } else {
      segments[segments.length - 1]?.push(node);
    }
  }

  let kind = "";
  let requires: string[] = [];
  let worksWith: string[] = [];
  for (const segment of segments) {
    const text = segment
      .map((node) => toPlainText(node))
      .join("")
      .trim();
    const linked = segment
      .filter((node): node is Link => node.type === "link")
      .map((link) => /([^/]+)\.md$/.exec(link.url)?.[1])
      .filter((value): value is string => Boolean(value));
    if (text.startsWith("Kind:")) kind = text.slice("Kind:".length).trim();
    else if (text.startsWith("Requires:")) requires = linked;
    else if (text.startsWith("Works with")) worksWith = linked;
  }
  return { name, kind, requires, worksWith };
}

interface CoreSection {
  section: Omit<Section, "body">;
  nodes: RootContent[];
}

/** Splits core at its `##` headings. The part before the first one stays as the intro. */
function splitCoreSections(core: Draft): CoreSection[] {
  const slugger = new GithubSlugger();
  const sections: CoreSection[] = [];
  const intro: RootContent[] = [];
  for (const node of core.tree.children) {
    if (node.type === "heading" && node.depth === 2) {
      const text = toPlainText(node);
      const match = /^(\d+)\.\s+(.*)$/.exec(text);
      const title = match?.[2] ?? text;
      const slug = slugger.slug(title);
      const anchor = getAnchor(node);
      sections.push({
        section: {
          number: match ? Number(match[1]) : null,
          title,
          anchor,
          slug,
          route: getCoreSectionRoute(slug),
          ruleIds: [],
        },
        nodes: [],
      });
    }
    const current = sections[sections.length - 1];
    if (current) {
      current.nodes.push(node);
      if (node.type === "heading")
        core.sectionOfAnchor.set(getAnchor(node), current.section.anchor);
    } else {
      intro.push(node);
    }
  }
  core.tree.children = intro;
  return sections;
}

function collectRulesAndOpinions(
  draft: Draft,
  coreSections: CoreSection[],
  rules: Rule[],
  opinions: Opinion[],
  problems: Problem[],
): void {
  const { document } = draft;
  const blocks: { nodes: RootContent[]; section: CoreSection | null; route: string }[] =
    document.kind === "core"
      ? coreSections.map((entry) => ({
          nodes: entry.nodes,
          section: entry,
          route: entry.section.route,
        }))
      : [{ nodes: draft.tree.children, section: null, route: document.route }];

  const seen = new Set(rules.map((rule) => rule.id));
  for (const block of blocks) {
    let sectionAnchor = block.section?.section.anchor ?? null;
    let lastRuleId: string | null = null;

    const addRule = (
      id: string,
      title: string,
      preview: string,
      node: RootContent,
      checks: RuleCheck[],
    ) => {
      if (seen.has(id)) {
        problems.push({
          kind: "duplicate-rule",
          path: document.path,
          message: `Rule ${id} is defined more than once.`,
        });
        return;
      }
      seen.add(id);
      const anchor = getRuleAnchor(id);
      setProperties(node, { id: anchor, dataRule: id });
      const label = node.type === "paragraph" ? node.children[0] : undefined;
      // The rule's own `**LAYER-1.**` label must not become a link to itself.
      if (label) markRuleLabel(label);
      draft.anchors.add(anchor);
      if (block.section) draft.sectionOfAnchor.set(anchor, block.section.section.anchor);
      rules.push({
        id,
        title,
        checks,
        preview,
        documentId: document.id,
        sectionAnchor,
        anchor,
        route: `${block.route}#${anchor}`,
      });
      block.section?.section.ruleIds.push(id);
      lastRuleId = id;
    };

    block.nodes.forEach((node, index) => {
      if (node.type === "heading") {
        if (node.depth === 2) sectionAnchor = getAnchor(node);
        return;
      }
      if (node.type === "paragraph") {
        const id = getRuleId(node);
        if (!id) return;
        const checks = readChecks(id, node, document.path, problems);
        addRule(id, getRuleTitle(node), getPreview(block.nodes, index), node, checks);
        return;
      }
      if (node.type === "list" && node.ordered && block.section?.section.number === 1) {
        collectPrinciples(node, addRule);
        return;
      }
      if (node.type === "blockquote") {
        const opinion = getOpinionTitle(node);
        if (!opinion) return;
        const ruleId = opinion.ruleId ?? lastRuleId;
        const base = `opinion-${(ruleId ?? "intro").toLowerCase()}`;
        let anchor = base;
        for (let n = 2; draft.anchors.has(anchor); n++) anchor = `${base}-${n}`;
        setProperties(node, { id: anchor, dataOpinion: ruleId ?? "" }, "aside");
        draft.anchors.add(anchor);
        if (block.section) draft.sectionOfAnchor.set(anchor, block.section.section.anchor);
        opinions.push({
          title: opinion.title,
          ruleId,
          documentId: document.id,
          anchor,
          route: `${block.route}#${anchor}`,
          preview: truncate(toBlockText(node).replace(/^Opinion[^:]*:\s*/, "")),
        });
      }
    });
  }
}

/** Core §1 is a numbered list; item N is principle PN. */
function collectPrinciples(
  list: List,
  addRule: (
    id: string,
    title: string,
    preview: string,
    node: RootContent,
    checks: RuleCheck[],
  ) => void,
): void {
  list.children.forEach((item, index) => {
    const paragraph = item.children[0];
    if (paragraph?.type !== "paragraph") return;
    const strong = paragraph.children[0];
    const title = strong?.type === "strong" ? cleanTitle(toPlainText(strong)) : "";
    const preview = truncate(toBlockText({ ...paragraph, children: paragraph.children.slice(1) }));
    addRule(`PRIN-${index + 1}`, title, preview, item as unknown as RootContent, []);
  });
}

function getRuleId(paragraph: Paragraph): string | null {
  const strong = paragraph.children[0];
  if (strong?.type !== "strong") return null;
  return RULE_ID_PATTERN.exec(toPlainText(strong))?.[1] ?? null;
}

function getRuleTitle(paragraph: Paragraph): string {
  const strong = paragraph.children[0] as Strong;
  const inStrong = cleanTitle(toPlainText(strong).replace(RULE_ID_PATTERN, ""));
  if (inStrong) return inStrong;
  const rest = toPlainText({ ...paragraph, children: getRuleText(paragraph) }).trim();
  return truncate(firstSentence(rest), 90);
}

/**
 * The `*Checked by: lint, review.*` marker: at the end of a rule's first paragraph,
 * or right after its label when the paragraph leads into a list.
 */
function findCheckMarker(paragraph: Paragraph): PhrasingContent | null {
  const text = paragraph.children
    .slice(1)
    .filter((node) => node.type !== "text" || node.value.trim() !== "");
  for (const node of [text[0], text[text.length - 1]]) {
    if (node?.type === "emphasis" && CHECK_PATTERN.test(toPlainText(node))) return node;
  }
  return null;
}

/** A rule paragraph's text without its label and check marker. */
function getRuleText(paragraph: Paragraph): PhrasingContent[] {
  const marker = findCheckMarker(paragraph);
  return paragraph.children.slice(1).filter((node) => node !== marker);
}

/** Reads the check marker, marks it for the site, and reports missing or unknown checks. */
function readChecks(
  id: string,
  paragraph: Paragraph,
  path: string,
  problems: Problem[],
): RuleCheck[] {
  const marker = findCheckMarker(paragraph);
  if (!marker) {
    problems.push({
      kind: "missing-check",
      path,
      message: `Rule ${id} doesn't say how it's checked (*Checked by: …* in its first paragraph).`,
    });
    return [];
  }
  const names = (CHECK_PATTERN.exec(toPlainText(marker))?.[1] ?? "").split(/,\s*/);
  const checks: RuleCheck[] = [];
  for (const name of names) {
    if (isRuleCheck(name)) checks.push(name);
    else
      problems.push({
        kind: "unknown-check",
        path,
        message: `Rule ${id} is checked by "${name}", which isn't one of ${RULE_CHECKS.join(", ")}.`,
      });
  }
  setProperties(marker as RootContent, { dataCheck: checks.join(" ") }, "span");
  return checks;
}

/** The rule's paragraph plus what follows it, up to the next rule, heading or opinion. */
function getPreview(nodes: RootContent[], index: number): string {
  const parts: string[] = [];
  for (let i = index; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node) break;
    if (i > index) {
      if (node.type === "heading" || node.type === "blockquote") break;
      if (node.type === "paragraph" && getRuleId(node)) break;
    }
    const withoutLabel =
      i === index && node.type === "paragraph" ? { ...node, children: getRuleText(node) } : node;
    parts.push(toBlockText(withoutLabel));
    if (parts.join(" ").length > PREVIEW_LENGTH) break;
  }
  return truncate(parts.join(" "));
}

function getOpinionTitle(blockquote: Blockquote): { title: string; ruleId: string | null } | null {
  const paragraph = blockquote.children[0];
  if (paragraph?.type !== "paragraph") return null;
  const strong = paragraph.children[0];
  if (strong?.type !== "strong") return null;
  const text = toPlainText(strong);
  const match = /^Opinion(?:\s*\(([A-Z]+-\d+|[A-Z]\d+)\))?:\s*(.*)$/.exec(text);
  if (!match) return null;
  return { title: capitalize(cleanTitle(match[2] ?? "")), ruleId: match[1] ?? null };
}

interface LinkContext {
  drafts: Draft[];
  coreSections: CoreSection[];
  sources: SourceFile[];
  rulesById: Map<string, Rule>;
  prefixes: ReferencePrefixes;
  problems: Problem[];
}

/** Turns links between content files into site routes, and reports the broken ones. */
function rewriteLinks(draft: Draft, context: LinkContext): void {
  const roots: { children: RootContent[] }[] = [draft.tree];
  if (draft.document.kind === "core") {
    for (const entry of context.coreSections) roots.push({ children: entry.nodes });
  }
  for (const root of roots) {
    walk(root, (node) => {
      if (node.type !== "link") return;
      const route = resolveLink(draft.document.path, node.url, context);
      if (route) node.url = route;
    });
  }
}

function resolveLink(fromPath: string, url: string, context: LinkContext): string | null {
  if (/^[a-z]+:/i.test(url) || url.startsWith("/")) return null;
  const [pathPart = "", hash = ""] = url.split("#");
  const targetPath = pathPart ? joinPath(dirname(fromPath), pathPart) : fromPath;

  const report = (message: string) => {
    context.problems.push({ kind: "broken-link", path: fromPath, message });
    return null;
  };

  const target = context.drafts.find((draft) => draft.document.path === targetPath);
  if (!target) {
    const source = context.sources.find((file) => file.path === targetPath);
    if (source && !hash) return source.route;
    return report(`Link to ${url}: no such file.`);
  }
  if (!hash) return target.document.route;
  if (!target.anchors.has(hash)) return report(`Link to ${url}: no such heading or rule.`);
  if (target.document.kind !== "core") return `${target.document.route}#${hash}`;

  const sectionAnchor = target.sectionOfAnchor.get(hash);
  const entry = context.coreSections.find((item) => item.section.anchor === sectionAnchor);
  if (!entry) return `/#${hash}`;
  return hash === entry.section.anchor ? entry.section.route : `${entry.section.route}#${hash}`;
}

/** Replaces rule IDs (`LAYER-1`, `RS-9`) and `§3` in text with links. */
function insertReferences(tree: Root, path: string, context: LinkContext): void {
  const roots: { children: RootContent[] }[] = [tree];
  if (path === "ZSORG.md") {
    for (const entry of context.coreSections) roots.push({ children: entry.nodes });
  }
  for (const root of roots) transformText(root, path, context);
}

function transformText(parent: { children: RootContent[] }, path: string, context: LinkContext) {
  const next: RootContent[] = [];
  for (const child of parent.children) {
    if (child.type === "text") {
      next.push(...splitReferences(child, path, context));
      continue;
    }
    const isRuleLabel = RULE_LABELS.has(child);
    const skip =
      isRuleLabel ||
      child.type === "link" ||
      child.type === "heading" ||
      child.type === "inlineCode" ||
      child.type === "code";
    if (!skip && "children" in child) {
      transformText(child as { children: RootContent[] }, path, context);
    }
    next.push(child);
  }
  parent.children = next;
}

function splitReferences(node: Text, path: string, context: LinkContext): RootContent[] {
  const tokens = findReferenceTokens(node.value, context.prefixes);
  if (tokens.length === 0) return [node];
  const result: RootContent[] = [];
  let position = 0;
  for (const token of tokens) {
    const route = getReferenceRoute(token.text, token.kind, context);
    if (!route) {
      context.problems.push({
        kind: "unknown-reference",
        path,
        message: `${token.text} doesn't exist.`,
      });
      continue;
    }
    if (token.start > position) {
      result.push({ type: "text", value: node.value.slice(position, token.start) });
    }
    const link: Link = {
      type: "link",
      url: route,
      children: [{ type: "text", value: token.text }],
      data: { hProperties: { dataRef: token.kind === "rule" ? token.text : "" } },
    };
    result.push(link);
    position = token.end;
  }
  if (position < node.value.length)
    result.push({ type: "text", value: node.value.slice(position) });
  return result;
}

/**
 * Template files (rule files, configs, scripts) cite rule IDs too, but aren't pages.
 * A reference there that doesn't exist is reported like one in a page.
 */
function checkSourceReferences(source: SourceFile, context: LinkContext): void {
  for (const token of findReferenceTokens(source.text, context.prefixes)) {
    if (getReferenceRoute(token.text, token.kind, context)) continue;
    context.problems.push({
      kind: "unknown-reference",
      path: source.path,
      message: `${token.text} doesn't exist.`,
    });
  }
}

function getReferenceRoute(text: string, kind: "rule" | "section", context: LinkContext) {
  if (kind === "rule") return context.rulesById.get(text)?.route ?? null;
  const number = Number(text.slice(1));
  const entry = context.coreSections.find((item) => item.section.number === number);
  return entry?.section.route ?? null;
}

function finishDocument(draft: Draft, coreSections: CoreSection[]): SpecDocument {
  const sections: Section[] =
    draft.document.kind === "core"
      ? coreSections.map((entry) => ({
          ...entry.section,
          // The page shows the title itself, so the body starts after the `##` heading.
          body: toHastRoot({ type: "root", children: entry.nodes.slice(1) }),
        }))
      : draft.document.headings
          .filter((heading) => heading.depth === 2)
          .map((heading) => ({
            number: null,
            title: heading.text,
            anchor: heading.anchor,
            slug: heading.anchor,
            route: `${draft.document.route}#${heading.anchor}`,
            ruleIds: [],
            body: null,
          }));
  return { ...draft.document, body: toHastRoot(draft.tree), sections };
}

/** The extension names linked from core's extension table. */
function findListedExtensions(tree: Root): string[] {
  const names: string[] = [];
  for (const node of tree.children) {
    if (node.type !== "table") continue;
    walk(node, (child) => {
      if (child.type !== "link") return;
      const name =
        /\/ext\/([^/#]+)$/.exec(child.url)?.[1] ?? /ext\/([^/]+)\.md$/.exec(child.url)?.[1];
      if (name) names.push(name);
    });
  }
  return names;
}

function toHastRoot(tree: Root): HastRoot {
  const root = toHast(tree) as HastRoot;
  removePositions(root);
  return root;
}

/** Source positions are only useful while parsing, and make the site's data 3× larger. */
function removePositions(node: { position?: unknown; children?: unknown }): void {
  delete node.position;
  if (Array.isArray(node.children)) for (const child of node.children) removePositions(child);
}

/** Plain text with a space between blocks, so list items don't run together. */
function toBlockText(node: RootContent | Root): string {
  if (node.type === "paragraph" || node.type === "heading" || node.type === "tableCell") {
    return toPlainText(node);
  }
  if ("children" in node) {
    return (node.children as RootContent[]).map((child) => toBlockText(child)).join(" ");
  }
  return toPlainText(node);
}

function walk(node: { children?: unknown }, visit: (node: RootContent) => void): void {
  if (!Array.isArray(node.children)) return;
  for (const child of node.children as RootContent[]) {
    visit(child);
    walk(child as { children?: unknown }, visit);
  }
}

const RULE_LABELS = new WeakSet<object>();

function markRuleLabel(node: RootContent): void {
  RULE_LABELS.add(node);
}

function setProperties(node: RootContent, properties: Record<string, string>, tagName?: string) {
  const data = (node.data ?? {}) as { hName?: string; hProperties?: Record<string, unknown> };
  data.hProperties = { ...data.hProperties, ...properties };
  if (tagName) data.hName = tagName;
  node.data = data as RootContent["data"];
}

function getAnchor(node: MdastHeading): string {
  const properties = (node.data as { hProperties?: { id?: string } } | undefined)?.hProperties;
  return properties?.id ?? "";
}

function cleanTitle(text: string): string {
  return text.trim().replace(/[.:]$/, "").trim();
}

function firstSentence(text: string): string {
  const match = /^(.+?[.:])(\s|$)/.exec(text);
  return cleanTitle(match?.[1] ?? text);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function truncate(text: string, length = PREVIEW_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length).replace(/\s+\S*$/, "")}…`;
}

function dirname(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index);
}

function joinPath(base: string, relative: string): string {
  const parts = base ? base.split("/") : [];
  for (const part of relative.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "." && part !== "") parts.push(part);
  }
  return parts.join("/");
}
