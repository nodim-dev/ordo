import { useState } from "react";
import { useNavigate } from "react-router";
import { searchSpec } from "@/client/state/search/index.ts";
import { Dialog, DialogContent, DialogTitle } from "@/client/ui/dialog.tsx";
import { cn } from "@/client/ui/utils.ts";

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const results = searchSpec(query);

  const go = (route: string) => {
    onOpenChange(false);
    setQuery("");
    navigate(route);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle className="sr-only">Search</DialogTitle>
        <input
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown")
              setActive((value) => Math.min(value + 1, results.length - 1));
            if (event.key === "ArrowUp") setActive((value) => Math.max(value - 1, 0));
            const result = results[active];
            if (event.key === "Enter" && result) go(result.route);
          }}
          placeholder="Search rules, sections and opinions (try “SERVER-2” or “migrations”)"
          className="border-border w-full border-b bg-transparent px-4 py-3 outline-none"
        />
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {results.map((result, index) => (
            <li key={result.id}>
              <button
                type="button"
                onClick={() => go(result.route)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-md px-3 py-2 text-left",
                  index === active && "bg-muted",
                )}
              >
                <span className="flex items-baseline gap-2 text-sm">
                  <span className="text-primary shrink-0 font-mono">{result.label}</span>
                  <span className="font-medium">{result.title}</span>
                </span>
                {result.text && (
                  <span className="text-muted-foreground line-clamp-1 text-xs">{result.text}</span>
                )}
              </button>
            </li>
          ))}
          {query.trim() && results.length === 0 && (
            <li className="text-muted-foreground px-3 py-6 text-center text-sm">No results.</li>
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
