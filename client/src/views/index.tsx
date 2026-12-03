import type { Root } from "hast";
import { Link, useLoaderData } from "react-router";
import { SpecDocumentPage } from "@/client/components/spec/document-page.tsx";
import { getCore } from "@/client/state/spec/index.ts";

export function Home() {
  const core = getCore();
  const body = useLoaderData<Root | null>();
  if (!body) return null;
  return (
    <SpecDocumentPage
      eyebrow={core.version && `Version ${core.version}`}
      title={core.title}
      body={body}
      footer={
        <ol className="grid gap-2 sm:grid-cols-2">
          {core.sections.map((section) => (
            <li key={section.slug}>
              <Link
                to={section.route}
                className="border-border hover:bg-muted hover:border-ornament flex gap-3 rounded-sm border p-3 transition-colors"
              >
                <span className="text-primary ordo-display w-5 text-right">{section.number}</span>
                <span className="font-medium">{section.title}</span>
                {section.ruleIds.length > 0 && (
                  <span className="text-muted-foreground ml-auto text-xs leading-6">
                    {section.ruleIds.length} rules
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ol>
      }
    />
  );
}
