import type { Problem, Spec } from "./entity.ts";

/**
 * Every problem in the spec: the ones found while parsing (broken links, unknown
 * references, duplicate rules), plus checks across documents.
 */
export function checkSpec(spec: Spec): Problem[] {
  const problems = [...spec.problems];
  const extensions = spec.documents.flatMap((document) =>
    document.extension ? [document.extension] : [],
  );
  const names = new Set(extensions.map((extension) => extension.name));

  for (const extension of extensions) {
    const path = `ext/${extension.name}.md`;
    for (const name of [...extension.requires, ...extension.worksWith]) {
      if (names.has(name)) continue;
      problems.push({
        kind: "unknown-extension",
        path,
        message: `${extension.name} refers to extension "${name}", which doesn't exist.`,
      });
    }
  }

  const listed = new Set(spec.listedExtensions);
  for (const name of names) {
    if (listed.has(name)) continue;
    problems.push({
      kind: "extension-table",
      path: "ORDO.md",
      message: `Extension "${name}" is missing from the extension table.`,
    });
  }
  for (const name of listed) {
    if (names.has(name)) continue;
    problems.push({
      kind: "extension-table",
      path: "ORDO.md",
      message: `The extension table lists "${name}", which has no file.`,
    });
  }

  return problems;
}
