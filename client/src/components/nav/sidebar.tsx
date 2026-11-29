import { NavLink } from "react-router";
import { getCore, getExtensions } from "@/client/state/spec";
import { cn } from "@/client/ui/utils";

function linkClass({ isActive }: { isActive: boolean }) {
  return cn(
    "flex gap-2 rounded-md px-2 py-1 text-sm transition-colors",
    isActive ? "bg-muted text-primary font-medium" : "text-muted-foreground hover:text-foreground",
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="ordo-flourish ordo-display mb-2 px-2 text-xs font-semibold tracking-[0.14em] uppercase">
        <span className="text-muted-foreground">{title}</span>
      </p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

export function NavSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const core = getCore();
  return (
    <nav aria-label="Main" className="space-y-6">
      <Group title="Core">
        <li>
          <NavLink to="/" end className={linkClass} onClick={onNavigate}>
            Introduction
          </NavLink>
        </li>
        {core.sections.map((section) => (
          <li key={section.slug}>
            <NavLink to={section.route} className={linkClass} onClick={onNavigate}>
              <span className="w-5 shrink-0 text-right font-mono text-xs leading-5">
                {section.number}
              </span>
              <span>{section.title}</span>
            </NavLink>
          </li>
        ))}
      </Group>
      <Group title="Extensions">
        {getExtensions().map((document) => (
          <li key={document.id}>
            <NavLink to={document.route} className={linkClass} onClick={onNavigate}>
              <span className="font-mono">{document.extension?.name}</span>
              <span className="text-xs leading-5 opacity-70">{document.extension?.kind}</span>
            </NavLink>
          </li>
        ))}
      </Group>
      <Group title="Reference">
        <li>
          <NavLink to="/rules" className={linkClass} onClick={onNavigate}>
            All rules
          </NavLink>
        </li>
        <li>
          <NavLink to="/opinions" className={linkClass} onClick={onNavigate}>
            All opinions
          </NavLink>
        </li>
      </Group>
      <Group title="Use it">
        <li>
          <NavLink to="/templates" className={linkClass} onClick={onNavigate}>
            Templates
          </NavLink>
        </li>
        <li>
          <NavLink to="/bootstrap" className={linkClass} onClick={onNavigate}>
            Bootstrap skill
          </NavLink>
        </li>
      </Group>
    </nav>
  );
}
