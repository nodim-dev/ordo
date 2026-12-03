import type { Blockquote, List, Paragraph, PhrasingContent, RootContent, Strong } from "mdast";
import { toString as toPlainText } from "mdast-util-to-string";
import {
  isRuleCheck,
  type Opinion,
  type Problem,
  RULE_CHECKS,
  type Rule,
  type RuleCheck,
} from "../entity.ts";
import { getRuleAnchor } from "../route.ts";
import type { Draft } from "./documents.ts";
import type { CoreSection } from "./sections.ts";
import { getAnchor, markRuleLabel, setProperties, toBlockText } from "./tree.ts";

const RULE_ID_PATTERN = /^([A-Z]+-\d+)\.(?:\s+|$)/;
const CHECK_PATTERN = /^Checked by: (.+)\.$/;
const PREVIEW_LENGTH = 420;

type AddRule = (
  id: string,
  title: string,
  preview: string,
  node: RootContent,
  checks: RuleCheck[],
) => void;

/**
 * Finds a document's rules (`**LAYER-1.**` labels, and core §1's principles) and
 * opinion callouts, gives them anchors, and adds them to `rules` and `opinions`.
 */
export function collectRulesAndOpinions(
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

    const addRule: AddRule = (id, title, preview, node, checks) => {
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

/** Core §1 is a numbered list; item N is principle PRIN-N. */
function collectPrinciples(list: List, addRule: AddRule): void {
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

/** The title in the label, or the first sentence of a rule with a bare label. */
function getRuleTitle(paragraph: Paragraph): string {
  const strong = paragraph.children[0] as Strong;
  const inStrong = cleanTitle(toPlainText(strong).replace(RULE_ID_PATTERN, ""));
  if (inStrong) return inStrong;
  const rest = toPlainText({ ...paragraph, children: getRuleText(paragraph) }).trim();
  const firstSentence = /^(.+?[.:])(\s|$)/.exec(rest)?.[1] ?? rest;
  return truncate(cleanTitle(firstSentence), 90);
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
  const title = cleanTitle(match[2] ?? "");
  return { title: title.charAt(0).toUpperCase() + title.slice(1), ruleId: match[1] ?? null };
}

/** A label without its trailing `.` or `:`. */
function cleanTitle(text: string): string {
  return text.trim().replace(/[.:]$/, "").trim();
}

/** Collapses whitespace and cuts at a word boundary, for titles and previews. */
function truncate(text: string, length = PREVIEW_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length).replace(/\s+\S*$/, "")}…`;
}
