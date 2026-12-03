import type { Root } from "hast";
import { Link, useLoaderData } from "react-router";
import { SpecDocumentPage } from "@/client/components/spec/document-page.tsx";
import { getDocument, spec } from "@/client/state/spec/index.ts";
import { NotFound } from "./not-found.tsx";

export function Templates() {
  const document = getDocument("templates/README");
  const body = useLoaderData<Root | null>();
  if (!document || !body) return <NotFound />;
  const files = spec.sources.filter((source) => source.path.startsWith("templates/"));
  return (
    <SpecDocumentPage
      title={document.title}
      body={body}
      sections={document.sections}
      footer={
        <div>
          <h2 className="mb-3 font-semibold">Files</h2>
          <ul className="space-y-1 font-mono text-sm">
            {files.map((file) => (
              <li key={file.path}>
                <Link to={file.route} className="text-primary hover:underline">
                  {file.path.replace(/^templates\//, "")}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      }
    />
  );
}
