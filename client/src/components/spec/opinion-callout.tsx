import type { ComponentProps } from "react";
import { useSettings } from "@/client/state/settings/index.ts";
import { spec } from "@/client/state/spec/index.ts";

/** An `Opinion` blockquote: why Ordo makes a choice. Collapsible site-wide. */
export function SpecOpinionCallout({
  id,
  children,
  "data-opinion": _ruleId,
  ...props
}: ComponentProps<"aside"> & { "data-opinion"?: string }) {
  const mode = useSettings().opinions;
  const opinion = spec.opinions.find((item) => item.anchor === id);
  if (mode === "collapsed") {
    return (
      <details id={id} className="spec-opinion spec-opinion-collapsed">
        <summary>
          <span className="spec-opinion-label">Opinion</span> {opinion?.title}
        </summary>
        {children}
      </details>
    );
  }
  return (
    <aside id={id} className="spec-opinion" {...props}>
      {children}
    </aside>
  );
}
