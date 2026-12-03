import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link, useLoaderData, useParams } from "react-router";
import { getSource } from "@/client/state/spec/index.ts";
import { Button } from "@/client/ui/button.tsx";
import { NotFound } from "./not-found.tsx";

export function Source() {
  const path = useParams()["*"] ?? "";
  const source = getSource(path);
  const text = useLoaderData<string | null>();
  const [copied, setCopied] = useState(false);
  if (!source || text === null) return <NotFound />;

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="max-w-4xl">
      <p className="text-muted-foreground mb-2 text-sm">
        <Link to="/templates" className="hover:text-foreground">
          Templates
        </Link>
      </p>
      <div className="flex items-center gap-4">
        <h1 className="font-mono text-2xl font-bold tracking-tight">
          {path.replace(/^templates\//, "")}
        </h1>
        <Button variant="outline" size="sm" className="ml-auto" onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="border-border bg-muted mt-6 overflow-x-auto rounded-lg border p-4 text-sm leading-relaxed">
        <code>{text}</code>
      </pre>
    </div>
  );
}
