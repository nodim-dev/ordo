import { MessageSquareQuote } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { getOpinionOfRule, getRuleLocation, spec } from "@/client/state/spec";

export function Rules() {
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const rules = spec.rules.filter(
    (rule) =>
      !query ||
      rule.id.toLowerCase().includes(query) ||
      rule.title.toLowerCase().includes(query) ||
      rule.preview.toLowerCase().includes(query),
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
      <div className="mt-8 space-y-8">
        {[...groups].map(([location, items]) => (
          <section key={location}>
            <h2 className="text-muted-foreground mb-2 text-sm font-semibold">{location}</h2>
            <ul className="divide-border border-border divide-y rounded-lg border">
              {items.map((rule) => (
                <li key={rule.id}>
                  <Link to={rule.route} className="hover:bg-muted flex gap-4 px-4 py-2.5">
                    <span className="text-primary w-20 shrink-0 font-mono text-sm">{rule.id}</span>
                    <span className="flex-1 text-sm">{rule.title}</span>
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
