import type { Root } from "hast";
import { type Components, toJsxRuntime } from "hast-util-to-jsx-runtime";
import { type ComponentProps, useMemo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { cn } from "@/client/ui/utils";
import { SpecLink } from "./link";
import { SpecOpinionCallout } from "./opinion-callout";
import { SpecRuleBlock } from "./rule-block";

const components: Partial<Components> = {
  a: SpecLink,
  aside: SpecOpinionCallout,
  p: ({ "data-rule": ruleId, ...props }: ComponentProps<"p"> & { "data-rule"?: string }) =>
    ruleId ? (
      <SpecRuleBlock as="p" id={props.id} ruleId={ruleId}>
        {props.children}
      </SpecRuleBlock>
    ) : (
      <p {...props} />
    ),
  li: ({ "data-rule": ruleId, ...props }: ComponentProps<"li"> & { "data-rule"?: string }) =>
    ruleId ? (
      <SpecRuleBlock as="li" id={props.id} ruleId={ruleId}>
        {props.children}
      </SpecRuleBlock>
    ) : (
      <li {...props} />
    ),
  table: (props: ComponentProps<"table">) => (
    <div className="spec-table">
      <table {...props} />
    </div>
  ),
};

/** Renders a part of the spec, with rule anchors, references and opinion callouts. */
export function SpecContent({ root, className }: { root: Root; className?: string }) {
  const content = useMemo(() => toJsxRuntime(root, { Fragment, jsx, jsxs, components }), [root]);
  return <div className={cn("spec-prose", className)}>{content}</div>;
}
