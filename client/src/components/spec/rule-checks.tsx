import { cn } from "@/client/ui/utils.ts";
import type { RuleCheck } from "@/core/spec/entity.ts";

const DESCRIPTIONS: Record<RuleCheck, string> = {
  lint: "The linter or the build fails on a violation.",
  type: "The type checker fails on a violation.",
  check: "A check script or a drift check in CI fails on a violation.",
  test: "The tests §10 asks for catch a violation.",
  review: "The part no tool catches: agents and reviewers check it themselves.",
};

/** How a rule is checked, shown as small labels: the `*Checked by: …*` marker. */
export function SpecRuleChecks({ checks, className }: { checks: RuleCheck[]; className?: string }) {
  return (
    <span className={cn("spec-rule-checks", className)}>
      <span className="sr-only">Checked by: </span>
      {checks.map((check) => (
        <span
          key={check}
          title={DESCRIPTIONS[check]}
          className={cn("spec-rule-check", check === "review" && "spec-rule-check-review")}
        >
          {check}
        </span>
      ))}
    </span>
  );
}
