import { Link } from "react-router";
import type { ExtensionMeta } from "@/core/spec/entity.ts";

export function SpecExtensionBadges({ extension }: { extension: ExtensionMeta }) {
  return (
    <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm">
      <div className="flex items-baseline gap-2">
        <dt className="text-muted-foreground">Kind</dt>
        <dd className="font-medium">{extension.kind}</dd>
      </div>
      <div className="flex items-baseline gap-2">
        <dt className="text-muted-foreground">Requires</dt>
        <dd className="flex items-baseline gap-1.5">
          <span className="font-medium">core</span>
          {extension.requires.map((name) => (
            <Link key={name} to={`/ext/${name}`} className="text-primary font-mono font-medium">
              + {name}
            </Link>
          ))}
        </dd>
      </div>
      {extension.worksWith.length > 0 && (
        <div className="flex items-baseline gap-2">
          <dt className="text-muted-foreground">Works with</dt>
          <dd className="flex items-baseline gap-1.5">
            {extension.worksWith.map((name) => (
              <Link key={name} to={`/ext/${name}`} className="text-primary font-mono font-medium">
                {name}
              </Link>
            ))}
          </dd>
        </div>
      )}
    </dl>
  );
}
