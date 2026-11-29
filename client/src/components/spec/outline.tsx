import type { Rule, Section } from "@/core/spec/entity";

/** The right-hand outline: a page's sections and the rules it defines. */
export function SpecOutline({ sections, rules }: { sections: Section[]; rules: Rule[] }) {
  if (sections.length === 0 && rules.length === 0) return null;
  return (
    <nav aria-label="On this page" className="space-y-4 text-sm">
      {sections.length > 0 && (
        <div>
          <p className="text-muted-foreground ordo-display mb-2 text-xs font-semibold tracking-[0.14em] uppercase">
            Sections
          </p>
          <ul className="space-y-1">
            {sections.map((section) => (
              <li key={section.anchor}>
                <a
                  href={`#${section.anchor}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {rules.length > 0 && (
        <div>
          <p className="text-muted-foreground ordo-display mb-2 text-xs font-semibold tracking-[0.14em] uppercase">
            Rules
          </p>
          <ul className="space-y-1">
            {rules.map((rule) => (
              <li key={rule.id}>
                <a
                  href={`#${rule.anchor}`}
                  className="text-muted-foreground hover:text-foreground flex gap-2"
                >
                  <span className="w-14 shrink-0 font-mono text-xs leading-5">{rule.id}</span>
                  <span className="line-clamp-2">{rule.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}
