import type { Root } from "hast";
import { Link, useLoaderData, useParams } from "react-router";
import { SpecDocumentPage } from "@/client/components/spec/document-page.tsx";
import { getCore, getCoreSection, getRule } from "@/client/state/spec/index.ts";
import type { Rule } from "@/core/spec/entity.ts";
import { NotFound } from "../not-found.tsx";

export function CoreSection() {
  const { slug = "" } = useParams();
  const section = getCoreSection(slug);
  const body = useLoaderData<Root | null>();
  if (!section || !body) return <NotFound />;

  const sections = getCore().sections;
  const index = sections.indexOf(section);
  const previous = sections[index - 1];
  const next = sections[index + 1];
  const rules = section.ruleIds
    .map((id) => getRule(id))
    .filter((rule): rule is Rule => Boolean(rule));

  return (
    <SpecDocumentPage
      eyebrow={`Core §${section.number}`}
      title={section.title}
      body={body}
      rules={rules}
      footer={
        <div className="flex justify-between gap-4 text-sm">
          {previous ? (
            <Link to={previous.route} className="text-muted-foreground hover:text-foreground">
              ← §{previous.number} {previous.title}
            </Link>
          ) : (
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              ← Introduction
            </Link>
          )}
          {next && (
            <Link
              to={next.route}
              className="text-muted-foreground hover:text-foreground text-right"
            >
              §{next.number} {next.title} →
            </Link>
          )}
        </div>
      }
    />
  );
}
