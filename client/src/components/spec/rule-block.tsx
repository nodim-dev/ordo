import type { ReactNode } from "react";

/** A paragraph or list item that defines a rule, with a link to its anchor. */
export function SpecRuleBlock({
  as: Element,
  id,
  ruleId,
  children,
}: {
  as: "p" | "li";
  id?: string;
  ruleId: string;
  children?: ReactNode;
}) {
  return (
    <Element id={id} className="spec-rule" data-rule={ruleId}>
      <a href={`#${id}`} className="spec-rule-anchor" aria-label={`Link to ${ruleId}`}>
        #
      </a>
      {children}
    </Element>
  );
}
