import { Link } from "react-router";
import { getDocument, spec } from "@/client/state/spec/index.ts";

export function Opinions() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">All opinions</h1>
      <p className="text-muted-foreground mt-2">
        Where Ordo makes a choice that reasonable projects make differently, and why.
      </p>
      <ul className="mt-8 space-y-4">
        {spec.opinions.map((opinion) => (
          <li key={`${opinion.documentId}:${opinion.anchor}`} className="spec-opinion">
            <Link to={opinion.route} className="block">
              <p className="text-muted-foreground text-xs">
                {getDocument(opinion.documentId)?.extension?.name ?? "core"}
                {opinion.ruleId && ` · ${opinion.ruleId}`}
              </p>
              <p className="mt-1 font-semibold">{opinion.title}</p>
              <p className="text-muted-foreground mt-1 text-sm">{opinion.preview}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
