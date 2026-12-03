import GithubSlugger from "github-slugger";
import type { RootContent } from "mdast";
import { toString as toPlainText } from "mdast-util-to-string";
import type { Section } from "../entity.ts";
import { getCoreSectionRoute } from "../route.ts";
import type { Draft } from "./documents.ts";
import { getAnchor } from "./tree.ts";

/** A core section while the spec is built: its metadata and its Markdown nodes. */
export interface CoreSection {
  section: Omit<Section, "body">;
  nodes: RootContent[];
}

/** Splits core at its `##` headings. The part before the first one stays as the intro. */
export function splitCoreSections(core: Draft): CoreSection[] {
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
