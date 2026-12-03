import type { ComponentProps } from "react";
import { Link } from "react-router";
import { SpecRuleReference } from "./rule-reference.tsx";

/** Internal links use the router; rule references get a preview card. */
export function SpecLink({
  href = "",
  children,
  "data-ref": ruleId,
  ...props
}: ComponentProps<"a"> & { "data-ref"?: string }) {
  if (ruleId) return <SpecRuleReference ruleId={ruleId} href={href} />;
  if (href.startsWith("/")) {
    return (
      <Link to={href} {...props}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}
