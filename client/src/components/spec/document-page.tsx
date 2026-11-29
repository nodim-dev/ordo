import type { Root } from "hast";
import type { ReactNode } from "react";
import type { Rule, Section } from "@/core/spec/entity";
import { SpecContent } from "./content";
import { SpecOutline } from "./outline";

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
  sections?: Section[];
  rules?: Rule[];
  footer?: ReactNode;
}) {
  return (
    <div className="flex gap-10">
      <article className="max-w-3xl min-w-0 flex-1">
        {eyebrow && (
          <p className="text-muted-foreground ordo-display mb-3 text-xs tracking-[0.14em] uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="ordo-display text-3xl leading-tight font-semibold md:text-4xl">{title}</h1>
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
      <aside className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-64 shrink-0 overflow-y-auto xl:block">
        <SpecOutline sections={sections} rules={rules} />
      </aside>
    </div>
  );
}
