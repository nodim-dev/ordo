import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { ContentFile } from "../core/src/spec/entity.ts";

export const CONTENT_DIR = resolve(import.meta.dirname, "../core/content/ordo");

/** Reads every file under the content folder, with paths relative to it. */
export function readContentFiles(dir = CONTENT_DIR): ContentFile[] {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return { path: relative(dir, path).split("\\").join("/"), text: readFileSync(path, "utf8") };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}
