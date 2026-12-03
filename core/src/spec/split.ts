import type { Root as HastRoot } from "hast";
import type { Spec, SpecIndex } from "./entity.ts";

export type SplitSpec = {
  index: SpecIndex;
  /** Page bodies by route: documents, and core sections, which are pages of their own. */
  bodies: Map<string, HastRoot>;
  /** Source file texts by route. */
  sourceTexts: Map<string, string>;
};

/**
 * Splits the spec so the site can load page bodies and source texts per page,
 * instead of all of them up front.
 */
export function splitSpec(spec: Spec): SplitSpec {
  const bodies = new Map<string, HastRoot>();
  const sourceTexts = new Map<string, string>();

  const documents = spec.documents.map(({ body, sections, ...document }) => {
    bodies.set(document.route, body);
    return {
      ...document,
      sections: sections.map(({ body: sectionBody, ...section }) => {
        if (sectionBody) bodies.set(section.route, sectionBody);
        return section;
      }),
    };
  });
  const sources = spec.sources.map(({ text, ...source }) => {
    sourceTexts.set(source.route, text);
    return source;
  });

  return { index: { ...spec, documents, sources }, bodies, sourceTexts };
}
