import { useParams } from "react-router";
import { SpecDocumentPage } from "@/client/components/spec/document-page.tsx";
import { SpecExtensionBadges } from "@/client/components/spec/extension-badges.tsx";
import { getDocument, getRulesOfDocument } from "@/client/state/spec/index.ts";
import { NotFound } from "../not-found.tsx";

export function Extension() {
  const { name = "" } = useParams();
  const document = getDocument(`ext/${name}`);
  if (!document?.extension) return <NotFound />;
  return (
    <SpecDocumentPage
      eyebrow={document.version && `Extension · version ${document.version}`}
      title={document.title.replace(/^Ordo extension:\s*/, "")}
      header={<SpecExtensionBadges extension={document.extension} />}
      body={document.body}
      sections={document.sections}
      rules={getRulesOfDocument(document.id)}
    />
  );
}
