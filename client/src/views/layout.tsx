import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { NavHeader } from "@/client/components/nav/header.tsx";
import { NavSidebar } from "@/client/components/nav/sidebar.tsx";
import { SearchDialog } from "@/client/components/search/dialog.tsx";
import { useSettings } from "@/client/state/settings/index.ts";
import { cn } from "@/client/ui/utils.ts";

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const { theme } = useSettings();

  useEffect(() => {
    const dark =
      theme === "dark" ||
      (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);

  // The router doesn't scroll to anchors; do it after each navigation.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) {
      window.scrollTo(0, 0);
      return;
    }
    requestAnimationFrame(() => {
      const element = document.getElementById(id);
      element?.scrollIntoView({ block: "start" });
      element?.classList.add("spec-target");
      setTimeout(() => element?.classList.remove("spec-target"), 1600);
    });
  }, [location.hash]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
      if (
        (event.key === "/" && !typing) ||
        (event.key === "k" && (event.metaKey || event.ctrlKey))
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="bg-background text-foreground ordo-page min-h-screen">
      <NavHeader onMenu={() => setMenuOpen((open) => !open)} onSearch={() => setSearchOpen(true)} />
      <div className="mx-auto flex max-w-screen-2xl gap-8 px-4">
        <aside
          className={cn(
            "bg-background fixed inset-x-0 top-14 bottom-0 z-30 overflow-y-auto px-4 py-6 lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:w-64 lg:shrink-0 lg:bg-transparent lg:px-0",
            menuOpen ? "block" : "hidden",
          )}
        >
          <NavSidebar onNavigate={() => setMenuOpen(false)} />
        </aside>
        <main className="min-w-0 flex-1 py-10">
          <Outlet />
        </main>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
