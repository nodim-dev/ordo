import type { Plugin } from "vite";
import { parseSpec } from "../core/src/spec/parser/index.ts";
import { CONTENT_DIR, readContentFiles } from "./content.ts";

const MODULE_ID = "virtual:ordo/spec";
const RESOLVED_ID = `\0${MODULE_ID}`;

/**
 * Serves the parsed spec as a virtual module. In development, any change under
 * the content folder rebuilds it and reloads the page.
 */
export function ordoSpec(): Plugin {
  return {
    name: "ordo-spec",
    resolveId(id) {
      return id === MODULE_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      for (const file of readContentFiles()) this.addWatchFile(`${CONTENT_DIR}/${file.path}`);
      const spec = parseSpec(readContentFiles());
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(spec))});`;
    },
    configureServer(server) {
      server.watcher.add(CONTENT_DIR);
      server.watcher.on("all", (_event, path) => {
        if (!path.startsWith(CONTENT_DIR)) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
