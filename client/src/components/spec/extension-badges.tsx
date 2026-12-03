import { Link } from "react-router";
import type { ExtensionMeta } from "@/core/spec/entity.ts";

/** Kind, and the other extensions it requires or works with. Core is always required. */
export function SpecExtensionBadges({ extension }: { extension: ExtensionMeta }) {
  return (
    <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm">
      <div className="flex items-baseline gap-2">
        <dt className="text-muted-foreground">Kind</dt>
        <dd className="font-medium">{extension.kind}</dd>
      </div>
      {extension.requires.length > 0 && (
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Requires</dt>
          <ExtensionLinks names={extension.requires} />
        </div>
      )}
      {extension.worksWith.length > 0 && (
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Works with</dt>
          <ExtensionLinks names={extension.worksWith} />
        </div>
      )}
    </dl>
  );
}

/** Links to extensions, with a muted comma between them, outside the links. */
function ExtensionLinks({ names }: { names: string[] }) {
  return (
    <dd className="flex items-baseline gap-1.5">
      {names.map((name, index) => (
        <span key={name} className="flex items-baseline">
          <Link to={`/ext/${name}`} className="text-primary font-mono font-medium">
            {name}
          </Link>
          {index < names.length - 1 && <span className="text-muted-foreground">,</span>}
        </span>
      ))}
    </dd>
  );
}
