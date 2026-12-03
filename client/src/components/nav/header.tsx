import { Menu, MessageSquareQuote, Monitor, Moon, Search, Sun } from "lucide-react";
import { Link } from "react-router";
import { config } from "@/client/config.ts";
import { cycleTheme, toggleOpinionMode, useSettings } from "@/client/state/settings/index.ts";
import { spec } from "@/client/state/spec/index.ts";
import { Button } from "@/client/ui/button.tsx";
import { NavSigil } from "./sigil.tsx";

/** GitHub's mark; lucide no longer ships brand icons. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

export function NavHeader({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const { theme, opinions: opinionMode } = useSettings();
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <header className="border-border bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-3 px-4">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenu}
          aria-label="Menu"
        >
          <Menu />
        </Button>
        <Link to="/" className="flex items-center gap-2.5">
          <NavSigil className="text-primary size-7" />
          <span className="ordo-display text-primary text-2xl leading-none">{config.siteName}</span>
          {spec.version && (
            <span className="text-muted-foreground self-end pb-0.5 text-xs">v{spec.version}</span>
          )}
        </Link>
        <span className="text-muted-foreground hidden italic md:inline">{config.tagline}</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onSearch}
            className="text-muted-foreground w-44 justify-start"
          >
            <Search />
            <span>Search</span>
            <kbd className="border-border ml-auto rounded border px-1 font-mono text-[10px] not-italic">
              /
            </kbd>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleOpinionMode}
            aria-pressed={opinionMode === "collapsed"}
            aria-label={opinionMode === "shown" ? "Collapse opinions" : "Expand opinions"}
            title={opinionMode === "shown" ? "Collapse opinions" : "Expand opinions"}
            className={opinionMode === "collapsed" ? "text-muted-foreground" : "text-opinion"}
          >
            <MessageSquareQuote />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={cycleTheme}
            aria-label={`Theme: ${theme}`}
            title={`Theme: ${theme}`}
          >
            <ThemeIcon />
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <a
              href={config.repositoryUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Source on GitHub"
              title="Source on GitHub"
            >
              <GitHubMark />
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}
