import type { Root as HastRoot } from "hast";
import type { Heading, Root, RootContent } from "mdast";
import { toHast } from "mdast-util-to-hast";
import { toString as toPlainText } from "mdast-util-to-string";

/** Sets the HTML properties (and optionally the tag) a node renders with. */
export function setProperties(
  node: RootContent,
  properties: Record<string, string>,
  tagName?: string,
): void {
  const data = (node.data ?? {}) as { hName?: string; hProperties?: Record<string, unknown> };
  data.hProperties = { ...data.hProperties, ...properties };
  if (tagName) data.hName = tagName;
  node.data = data as RootContent["data"];
}

/** The anchor a heading was given when its document was read. */
export function getAnchor(node: Heading): string {
  const properties = (node.data as { hProperties?: { id?: string } } | undefined)?.hProperties;
  return properties?.id ?? "";
}

const RULE_LABELS = new WeakSet<object>();

/** Marks a rule's own `**LAYER-1.**` label, so it doesn't become a link to itself. */
export function markRuleLabel(node: RootContent): void {
  RULE_LABELS.add(node);
}

export function isRuleLabel(node: RootContent): boolean {
  return RULE_LABELS.has(node);
}

/** Plain text with a space between blocks, so list items don't run together. */
export function toBlockText(node: RootContent | Root): string {
  if (node.type === "paragraph" || node.type === "heading" || node.type === "tableCell") {
    return toPlainText(node);
  }
  if ("children" in node) {
    return (node.children as RootContent[]).map((child) => toBlockText(child)).join(" ");
  }
  return toPlainText(node);
}

/** Visits every node below `node`, depth first. */
export function walk(node: { children?: unknown }, visit: (node: RootContent) => void): void {
  if (!Array.isArray(node.children)) return;
  for (const child of node.children as RootContent[]) {
    visit(child);
    walk(child as { children?: unknown }, visit);
  }
}

export function toHastRoot(tree: Root): HastRoot {
  const root = toHast(tree) as HastRoot;
  removePositions(root);
  return root;
}

/** Source positions are only useful while parsing, and make the site's data 3× larger. */
function removePositions(node: { position?: unknown; children?: unknown }): void {
  delete node.position;
  if (Array.isArray(node.children)) for (const child of node.children) removePositions(child);
}
