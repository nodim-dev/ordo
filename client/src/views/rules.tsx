import { MessageSquareQuote } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { SpecRuleChecks } from "@/client/components/spec/rule-checks.tsx";
import { getOpinionOfRule, getRuleLocation, spec } from "@/client/state/spec/index.ts";
import { cn } from "@/client/ui/utils.ts";
import { RULE_CHECKS, type RuleCheck } from "@/core/spec/entity.ts";

export function Rules() {
  const [filter, setFilter] = useState("");
  const [check, setCheck] = useState<RuleCheck | null>(null);
  const query = filter.trim().toLowerCase();
  const rules = spec.rules.filter(
    (rule) =>
      (!check || rule.checks.includes(check)) &&
      (!query ||
        rule.id.toLowerCase().includes(query) ||
        rule.title.toLowerCase().includes(query) ||
        rule.preview.toLowerCase().includes(query)),
  );
  const groups = Map.groupBy(rules, (rule) => getRuleLocation(rule));

  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight">All rules</h1>
      <p className="text-muted-foreground mt-2">
        {spec.rules.length} rules in core and the extensions.
      </p>
      <input
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        placeholder="Filter by ID or text"
        className="border-border focus:border-primary mt-6 w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Checked by</span>
        {RULE_CHECKS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={check === item}
            onClick={() => setCheck(check === item ? null : item)}
            className={cn(
              "border-border hover:bg-muted rounded-full border px-2.5 py-0.5 font-mono text-xs",
              check === item && "border-primary text-primary",
            )}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="mt-8 space-y-8">
        {[...groups].map(([location, items]) => (
          <section key={location}>
            <h2 className="text-muted-foreground mb-2 text-sm font-semibold">{location}</h2>
            <ul className="divide-border border-border divide-y rounded-lg border">
              {items.map((rule) => (
                <li key={rule.id}>
                  <Link
                    to={rule.route}
                    className="hover:bg-muted flex items-baseline gap-4 px-4 py-2.5"
                  >
                    {/* Fits the longest ID the content check allows (MAX_PREFIX_LENGTH + "-12"). */}
                    <span className="text-primary w-[11ch] shrink-0 font-mono text-sm">
                      {rule.id}
                    </span>
                    <span className="flex-1 text-sm">{rule.title}</span>
                    {rule.checks.length > 0 && <SpecRuleChecks checks={rule.checks} />}
                    {getOpinionOfRule(rule.id) && (
                      <MessageSquareQuote
                        className="text-opinion size-4 shrink-0"
                        aria-label="Has an opinion"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
