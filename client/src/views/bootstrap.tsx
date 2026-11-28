import { SpecDocumentPage } from "@/client/components/spec/document-page";
import { getDocument } from "@/client/state/spec";
import { NotFound } from "./not-found";

export function Bootstrap() {
  const document = getDocument("bootstrap/SKILL");
  if (!document) return <NotFound />;
  const description = document.frontmatter.description;
  return (
    <SpecDocumentPage
      eyebrow="Agent skill"
      title="Bootstrapping ZSORG"
      header={
        typeof description === "string" && <p className="text-muted-foreground">{description}</p>
      }
      body={document.body}
      sections={document.sections}
    />
  );
}
