import type { Problem, Spec } from "./entity.ts";

/**
 * The longest rule prefix this site lays out without wrapping: the ID columns in
 * the outline and on the rules page are 11ch wide, for `SECURITY-12`. A site
 * limit, not an Ordo rule.
 */
const MAX_PREFIX_LENGTH = 8;

/**
 * Every problem in the spec: the ones found while parsing (broken links, unknown
 * references, duplicate rules), plus checks across documents.
 */
export function checkSpec(spec: Spec): Problem[] {
  const problems = [...spec.problems, ...checkRulePrefixes(spec)];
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

/**
 * Core rules use one prefix per section, and no two sections share one. An
 * extension is named with one lowercase word that isn't a core prefix, and its
 * rules use that name in uppercase (`ext/rust.md` → `RUST-1`).
 */
function checkRulePrefixes(spec: Spec): Problem[] {
  const problems: Problem[] = [];
  const prefixOf = (ruleId: string) => ruleId.slice(0, ruleId.lastIndexOf("-"));

  const sectionOfPrefix = new Map<string, string>();
  for (const document of spec.documents.filter((item) => item.kind === "core")) {
    for (const section of document.sections) {
      const prefixes = new Set(section.ruleIds.map(prefixOf));
      for (const prefix of prefixes) {
        if (prefix.length <= MAX_PREFIX_LENGTH) continue;
        problems.push({
          kind: "rule-prefix",
          path: document.path,
          message: `Prefix ${prefix} is longer than ${MAX_PREFIX_LENGTH} letters.`,
        });
      }
      if (prefixes.size > 1) {
        problems.push({
          kind: "rule-prefix",
          path: document.path,
          message: `Section "${section.title}" mixes rule prefixes: ${[...prefixes].join(", ")}.`,
        });
      }
      for (const prefix of prefixes) {
        const other = sectionOfPrefix.get(prefix);
        if (other && other !== section.title) {
          problems.push({
            kind: "rule-prefix",
            path: document.path,
            message: `Sections "${other}" and "${section.title}" both use the prefix ${prefix}.`,
          });
        }
        sectionOfPrefix.set(prefix, section.title);
      }
    }
  }

  for (const document of spec.documents) {
    if (document.kind !== "extension") continue;
    // From the path, so a file whose header can't be read is still checked.
    const name = /^ext\/(.+)\.md$/.exec(document.path)?.[1] ?? document.path;
    const prefix = name.toUpperCase();
    if (!/^[a-z]+$/.test(name)) {
      problems.push({
        kind: "extension-name",
        path: document.path,
        message: `Extension "${name}" must be named with one lowercase word, letters only.`,
      });
    } else if (prefix.length > MAX_PREFIX_LENGTH) {
      problems.push({
        kind: "extension-name",
        path: document.path,
        message: `Extension "${name}" is longer than ${MAX_PREFIX_LENGTH} letters, the longest rule prefix.`,
      });
    } else if (sectionOfPrefix.has(prefix)) {
      problems.push({
        kind: "extension-name",
        path: document.path,
        message: `Extension "${name}" collides with core's ${prefix} prefix.`,
      });
    }
    for (const rule of spec.rules.filter((item) => item.documentId === document.id)) {
      if (prefixOf(rule.id) === prefix) continue;
      problems.push({
        kind: "rule-prefix",
        path: document.path,
        message: `Rule ${rule.id} in extension "${name}" must use the prefix ${prefix}.`,
      });
    }
  }
  return problems;
}
