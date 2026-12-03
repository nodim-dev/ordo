import type { Link, Root, RootContent, Text } from "mdast";
import type { SourceFile } from "../entity.ts";
import { findReferenceTokens } from "../reference.ts";
import type { LinkContext } from "./links.ts";
import { isRuleLabel } from "./tree.ts";

/** Replaces rule IDs (`LAYER-1`, `RUST-9`) and `§3` in text with links. */
export function insertReferences(tree: Root, path: string, context: LinkContext): void {
  const roots: { children: RootContent[] }[] = [tree];
  if (path === "ORDO.md") {
    for (const entry of context.coreSections) roots.push({ children: entry.nodes });
  }
  for (const root of roots) transformText(root, path, context);
}

/**
 * Template files (rule files, configs, scripts) cite rule IDs too, but aren't pages.
 * A reference there that doesn't exist is reported like one in a page.
 */
export function checkSourceReferences(source: SourceFile, context: LinkContext): void {
  for (const token of findReferenceTokens(source.text, context.prefixes)) {
    if (getReferenceRoute(token.text, token.kind, context)) continue;
    context.problems.push({
      kind: "unknown-reference",
      path: source.path,
      message: `${token.text} doesn't exist.`,
    });
  }
}

function transformText(parent: { children: RootContent[] }, path: string, context: LinkContext) {
  const next: RootContent[] = [];
  for (const child of parent.children) {
    if (child.type === "text") {
      next.push(...splitReferences(child, path, context));
      continue;
    }
    const skip =
      isRuleLabel(child) ||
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

function getReferenceRoute(text: string, kind: "rule" | "section", context: LinkContext) {
  if (kind === "rule") return context.rulesById.get(text)?.route ?? null;
  const number = Number(text.slice(1));
  const entry = context.coreSections.find((item) => item.section.number === number);
  return entry?.section.route ?? null;
}
