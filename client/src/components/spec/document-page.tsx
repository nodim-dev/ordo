import type { Root } from "hast";
import type { ReactNode } from "react";
import type { Rule, SectionEntry } from "@/core/spec/entity.ts";
import { SpecContent } from "./content.tsx";
import { SpecOutline } from "./outline.tsx";

/** The common page shape: a header, the rendered content, and an outline. */
export function SpecDocumentPage({
  eyebrow,
  title,
  header,
  body,
  sections = [],
  rules = [],
  footer,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  header?: ReactNode;
  body: Root;
  sections?: SectionEntry[];
  rules?: Rule[];
  footer?: ReactNode;
}) {
  return (
    <div className="flex gap-10">
      <article className="max-w-4xl min-w-0 flex-1">
        {eyebrow && <p className="text-muted-foreground ordo-label mb-3 text-xs">{eyebrow}</p>}
        <h1 className="ordo-display text-3xl leading-tight md:text-4xl">{title}</h1>
        <p className="ordo-flourish mt-4 text-sm" aria-hidden="true">
          ✦
        </p>
        {header && <div className="mt-4">{header}</div>}
        <SpecContent root={body} className="mt-8" />
        {footer && (
          <div className="mt-14">
            <p className="ordo-flourish mb-6" aria-hidden="true">
              ❦
            </p>
            {footer}
          </div>
        )}
      </article>
      <aside className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-70 shrink-0 overflow-y-auto xl:block">
        <SpecOutline sections={sections} rules={rules} />
      </aside>
    </div>
  );
}
