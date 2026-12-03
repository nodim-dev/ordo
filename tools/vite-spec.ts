import type { Plugin } from "vite";
import { parseSpec } from "../core/src/spec/parser/index.ts";
import { type SplitSpec, splitSpec } from "../core/src/spec/split.ts";
import { CONTENT_DIR, readContentFiles } from "./content.ts";

const PREFIX = "virtual:ordo/";
const INDEX_ID = `${PREFIX}spec`;
const BODY_PREFIX = `${PREFIX}body/`;
const SOURCE_PREFIX = `${PREFIX}source/`;

/**
 * Serves the parsed spec as virtual modules: `virtual:ordo/spec` holds the index,
 * and maps each route to a lazily imported module with its page body or source
 * text, so the bundler puts each in a chunk of its own. In development, any change
 * under the content folder rebuilds them and reloads the page.
 */
export function ordoSpec(): Plugin {
  let cache:
    | { split: SplitSpec; bodyIds: Map<string, string>; sourceIds: Map<string, string> }
    | undefined;

  const load = () => {
    if (cache) return cache;
    const split = splitSpec(parseSpec(readContentFiles()));
    cache = {
      split,
      bodyIds: moduleIds(BODY_PREFIX, split.bodies.keys()),
      sourceIds: moduleIds(SOURCE_PREFIX, split.sourceTexts.keys()),
    };
    return cache;
  };

  return {
    name: "ordo-spec",
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : undefined;
    },
    load(resolved) {
      if (!resolved.startsWith(`\0${PREFIX}`)) return undefined;
      const id = resolved.slice(1);
      const { split, bodyIds, sourceIds } = load();

      if (id === INDEX_ID) {
        for (const file of readContentFiles()) this.addWatchFile(`${CONTENT_DIR}/${file.path}`);
        return [
          `export default JSON.parse(${JSON.stringify(JSON.stringify(split.index))});`,
          `export const bodies = ${importMap(bodyIds)};`,
          `export const sourceTexts = ${importMap(sourceIds)};`,
        ].join("\n");
      }
      const bodyRoute = findRoute(bodyIds, id);
      if (bodyRoute !== undefined) {
        const body = split.bodies.get(bodyRoute);
        return `export default JSON.parse(${JSON.stringify(JSON.stringify(body))});`;
      }
      const sourceRoute = findRoute(sourceIds, id);
      if (sourceRoute !== undefined) {
        return `export default ${JSON.stringify(split.sourceTexts.get(sourceRoute))};`;
      }
      return undefined;
    },
    configureServer(server) {
      server.watcher.add(CONTENT_DIR);
      server.watcher.on("all", (_event, path) => {
        if (!path.startsWith(CONTENT_DIR)) return;
        cache = undefined;
        for (const module of server.moduleGraph.idToModuleMap.values()) {
          if (module.id?.startsWith(`\0${PREFIX}`)) server.moduleGraph.invalidateModule(module);
        }
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}

/** A readable, unique module ID per route: `virtual:ordo/body/3-core-layers`. */
function moduleIds(prefix: string, routes: Iterable<string>): Map<string, string> {
  return new Map(
    [...routes].map((route, index) => {
      const name = route.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "index";
      return [route, `${prefix}${index}-${name}`];
    }),
  );
}

function findRoute(ids: Map<string, string>, id: string): string | undefined {
  for (const [route, moduleId] of ids) if (moduleId === id) return route;
  return undefined;
}

function importMap(ids: Map<string, string>): string {
  const entries = [...ids].map(
    ([route, id]) => `${JSON.stringify(route)}: () => import(${JSON.stringify(id)})`,
  );
  return `{\n${entries.join(",\n")}\n}`;
}
