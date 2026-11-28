import { Menu, MessageSquareQuote, Monitor, Moon, Search, Sun } from "lucide-react";
import { Link } from "react-router";
import { config } from "@/client/config";
import { cycleTheme, toggleOpinionMode, useOpinionMode, useTheme } from "@/client/state/settings";
import { spec } from "@/client/state/spec";
import { Button } from "@/client/ui/button";

export function NavHeader({ onMenu, onSearch }: { onMenu: () => void; onSearch: () => void }) {
  const theme = useTheme();
  const opinionMode = useOpinionMode();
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
        <Link to="/" className="flex items-baseline gap-2">
          <span className="font-bold tracking-tight">{config.siteName}</span>
          {spec.version && <span className="text-muted-foreground text-xs">v{spec.version}</span>}
        </Link>
        <span className="text-muted-foreground hidden text-sm md:inline">{config.tagline}</span>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onSearch}
            className="text-muted-foreground w-44 justify-start"
          >
            <Search />
            <span>Search</span>
            <kbd className="border-border ml-auto rounded border px-1 font-mono text-[10px]">/</kbd>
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
        </div>
      </div>
    </header>
  );
}
