import type { Root } from "hast";
import { type Components, toJsxRuntime } from "hast-util-to-jsx-runtime";
import { type ComponentProps, useMemo } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { cn } from "@/client/ui/utils.ts";
import { isRuleCheck } from "@/core/spec/entity.ts";
import { SpecLink } from "./link.tsx";
import { SpecOpinionCallout } from "./opinion-callout.tsx";
import { SpecRuleBlock } from "./rule-block.tsx";
import { SpecRuleChecks } from "./rule-checks.tsx";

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
  span: ({ "data-check": checks, ...props }: ComponentProps<"span"> & { "data-check"?: string }) =>
    checks === undefined ? (
      <span {...props} />
    ) : (
      <SpecRuleChecks checks={checks.split(" ").filter(isRuleCheck)} />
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
