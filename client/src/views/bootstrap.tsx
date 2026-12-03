import type { Root } from "hast";
import { useLoaderData } from "react-router";
import { SpecDocumentPage } from "@/client/components/spec/document-page.tsx";
import { getDocument } from "@/client/state/spec/index.ts";
import { NotFound } from "./not-found.tsx";

export function Bootstrap() {
  const document = getDocument("bootstrap/SKILL");
  const body = useLoaderData<Root | null>();
  if (!document || !body) return <NotFound />;
  const description = document.frontmatter.description;
  return (
    <SpecDocumentPage
      eyebrow="Agent skill"
      title="Bootstrapping Ordo"
      header={
        typeof description === "string" && <p className="text-muted-foreground">{description}</p>
      }
      body={body}
      sections={document.sections}
    />
  );
}
