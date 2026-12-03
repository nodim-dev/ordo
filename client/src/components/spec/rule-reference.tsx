import { Link } from "react-router";
import { getOpinionOfRule, getRule, getRuleLocation } from "@/client/state/spec/index.ts";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/client/ui/hover-card.tsx";

/** A mention of a rule (`SERVER-2`, `RUST-9`): a link with a preview on hover. */
export function SpecRuleReference({ ruleId, href }: { ruleId: string; href: string }) {
  const rule = getRule(ruleId);
  if (!rule) return <span>{ruleId}</span>;
  const opinion = getOpinionOfRule(ruleId);
  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>
        <Link to={href} className="spec-ref" data-ref={ruleId}>
          {ruleId}
        </Link>
      </HoverCardTrigger>
      <HoverCardContent>
        <p className="text-muted-foreground text-xs">{getRuleLocation(rule)}</p>
        <p className="mt-1 font-semibold">
          <span className="text-primary font-mono">{rule.id}</span> {rule.title}
        </p>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{rule.preview}</p>
        {opinion && (
          <p className="border-border mt-3 border-t pt-2 text-xs">
            <span className="text-opinion font-medium">Opinion:</span> {opinion.title}
          </p>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
