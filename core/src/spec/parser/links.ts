import type { RootContent } from "mdast";
import type { Problem, Rule, SourceFile } from "../entity.ts";
import type { ReferencePrefixes } from "../reference.ts";
import type { Draft } from "./documents.ts";
import type { CoreSection } from "./sections.ts";
import { walk } from "./tree.ts";

/** What link and reference resolution needs to know about the whole spec. */
export interface LinkContext {
  drafts: Draft[];
  coreSections: CoreSection[];
  sources: SourceFile[];
  rulesById: Map<string, Rule>;
  prefixes: ReferencePrefixes;
  problems: Problem[];
}

/** Turns links between content files into site routes, and reports the broken ones. */
export function rewriteLinks(draft: Draft, context: LinkContext): void {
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
  let targetPath = fromPath;
  if (pathPart) {
    // Content paths are relative to the content folder and always use `/`.
    const parts = fromPath.split("/").slice(0, -1);
    for (const part of pathPart.split("/")) {
      if (part === "..") parts.pop();
      else if (part !== "." && part !== "") parts.push(part);
    }
    targetPath = parts.join("/");
  }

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
