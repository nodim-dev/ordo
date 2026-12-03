import type { Root } from "mdast";
import type {
  ContentFile,
  Opinion,
  Problem,
  Rule,
  Section,
  SourceFile,
  Spec,
  SpecDocument,
} from "../entity.ts";
import { getReferencePrefixes } from "../reference.ts";
import { getSourceRoute } from "../route.ts";
import { createDraft, type Draft } from "./documents.ts";
import { type LinkContext, rewriteLinks } from "./links.ts";
import { checkSourceReferences, insertReferences } from "./references.ts";
import { collectRulesAndOpinions } from "./rules.ts";
import { type CoreSection, splitCoreSections } from "./sections.ts";
import { toHastRoot, walk } from "./tree.ts";

/**
 * Builds the spec from the files in `core/content/ordo/`. Pure: the caller reads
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
