import GithubSlugger from "github-slugger";
import type { Link, Paragraph, PhrasingContent, Root } from "mdast";
import { toString as toPlainText } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { parse as parseYaml } from "yaml";
import type { ContentFile, DocumentKind, ExtensionMeta, Heading, SpecDocument } from "../entity.ts";
import { getDocumentId, getDocumentRoute } from "../route.ts";
import { setProperties } from "./tree.ts";

const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkFrontmatter, ["yaml"]);

/** Everything known about one Markdown file while the spec is being built. */
export interface Draft {
  document: Omit<SpecDocument, "body" | "sections">;
  tree: Root;
  /** Heading anchor → the core section anchor that contains it. */
  sectionOfAnchor: Map<string, string>;
  anchors: Set<string>;
}

/**
 * Parses a page and takes its header apart: frontmatter, the `#` title, and the
 * version line (with an extension's kind and requirements). Headings get anchors.
 */
export function createDraft(file: ContentFile): Draft {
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

function getDocumentKind(path: string): DocumentKind {
  if (path === "ORDO.md") return "core";
  if (path.startsWith("ext/")) return "extension";
  return "page";
}

/** `Kind: platform · Requires: Ordo core + [rust](rust.md) · Works with [lan](lan.md)` */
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
