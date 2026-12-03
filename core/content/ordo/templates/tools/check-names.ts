import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * MODULE-4: paths and names mirror the concept. This checks the exports agents most
 * often name by feel:
 *
 * - components: every export starts with the path, `components/auth/sign-in/form.tsx` → `AuthSignInForm…`
 * - state: stores and hooks start with the path, `state/user/index.ts` → `$user…`, `useUser…`
 * - services and repos: the factory is `create<Path>Service` / `create<Path>Repo`
 * - libs: factories start with `create<Path>`, `lib/ai-agent/gate.ts` → `createAiAgentGate…`
 *
 * MODULE-8: no grab-bag file or folder names (`utils`, `helpers`, `common`, `misc`).
 *
 * TEST-6: fakes (`*.fake.ts`) export `createFake…`, fixtures (`*.fixture.ts`) export `build…`.
 *
 * A deviation is an `ordo-ignore` comment in the file that names the rule and the
 * reason, like `// ordo-ignore MODULE-8: shadcn's generated cn() helper`. It covers
 * that file's own name and its exports, not its folders. Without a reason it
 * doesn't count. Comments for other rules are left to their own checks.
 *
 * Tests and generated code are skipped. Run: `bun tools/check-names.ts`.
 */

export type SourceFile = {
  /** Relative to the project root, with `/` separators. */
  path: string;
  text: string;
};

export type NameProblem = {
  path: string;
  name: string;
  expected: string;
  rule: "MODULE-4" | "MODULE-8" | "TEST-6";
};

const GRAB_BAG_NAMES = new Set(["utils", "util", "helpers", "helper", "common", "misc"]);

export function checkNames(files: SourceFile[]): NameProblem[] {
  const problems: NameProblem[] = [];
  const grabBags = new Set<string>();
  for (const file of files) {
    if (isSkipped(file.path)) continue;
    const ignored = getIgnoredRules(file.text);
    const segments = file.path.split("/");
    for (const [index, segment] of segments.entries()) {
      const name = segment.replace(/\.[^/]*$/, "");
      const path = segments.slice(0, index + 1).join("/");
      if (!GRAB_BAG_NAMES.has(name) || grabBags.has(path)) continue;
      if (path === file.path && ignored.has("MODULE-8")) continue;
      grabBags.add(path);
      problems.push({ path, name, expected: "a noun for what it holds", rule: "MODULE-8" });
    }
    const role = getTestSupportPrefix(file.path);
    if (role) {
      if (ignored.has("TEST-6")) continue;
      for (const name of getExportNames(file.text)) {
        if (!name.startsWith(role)) {
          problems.push({ path: file.path, name, expected: `${role}…`, rule: "TEST-6" });
        }
      }
      continue;
    }
    const check = getNameCheck(file.path);
    if (!check || ignored.has("MODULE-4")) continue;
    for (const name of getExportNames(file.text)) {
      const expected = check(name);
      if (expected) problems.push({ path: file.path, name, expected, rule: "MODULE-4" });
    }
  }
  return problems;
}

function getIgnoredRules(text: string): Set<NameProblem["rule"]> {
  const ignored = new Set<NameProblem["rule"]>();
  for (const match of text.matchAll(/^\s*\/\/\s*ordo-ignore\s+([A-Z]+-\d+):[ \t]*\S/gm)) {
    if (match[1] === "MODULE-4" || match[1] === "MODULE-8" || match[1] === "TEST-6") {
      ignored.add(match[1]);
    }
  }
  return ignored;
}

/** Fakes and fixtures name their role, not their path (TEST-6). */
function getTestSupportPrefix(path: string): string | null {
  if (/\.fake\.tsx?$/.test(path)) return "createFake";
  if (/\.fixture\.tsx?$/.test(path)) return "build";
  return null;
}

/** Returns what the name should look like, or null when it's fine or not checked. */
type NameCheck = (name: string) => string | null;

function getNameCheck(path: string): NameCheck | null {
  const component = /^client\/(?:[^/]+\/)?src\/components\/(.+)\.tsx?$/.exec(path);
  if (component?.[1]) {
    const prefix = toPascal(component[1]);
    return (name) => (name.startsWith(prefix) ? null : `${prefix}…`);
  }

  const state = /^client\/(?:[^/]+\/)?src\/state\/(.+)\.tsx?$/.exec(path);
  if (state?.[1]) {
    const pascal = toPascal(state[1]);
    const store = `$${pascal.charAt(0).toLowerCase()}${pascal.slice(1)}`;
    const hook = `use${pascal}`;
    return (name) => {
      if (name.startsWith("$")) return name.startsWith(store) ? null : `${store}…`;
      if (/^use[A-Z]/.test(name)) return name.startsWith(hook) ? null : `${hook}…`;
      return null;
    };
  }

  const service = /^server\/src\/services\/(.+)\.ts$/.exec(path);
  if (service?.[1] && service[1] !== "index") {
    return exactFactory(`create${toPascal(service[1])}Service`);
  }

  const repo = /^server\/src\/repos\/(.+)\.ts$/.exec(path);
  if (repo?.[1]) return exactFactory(`create${toPascal(repo[1])}Repo`);

  const lib = /^(?:client\/(?:[^/]+\/)?|server\/|core\/)src\/lib\/(.+)\.tsx?$/.exec(path);
  if (lib?.[1]) {
    const prefix = `create${toPascal(lib[1])}`;
    return (name) => (!isFactory(name) || name.startsWith(prefix) ? null : `${prefix}…`);
  }

  return null;
}

function exactFactory(expected: string): NameCheck {
  return (name) => (!isFactory(name) || name === expected ? null : expected);
}

function isFactory(name: string): boolean {
  return /^create[A-Z]/.test(name);
}

function isSkipped(path: string): boolean {
  return (
    /\.test\.tsx?$/.test(path) ||
    /\.d\.ts$/.test(path) ||
    path.split("/").includes("generated")
  );
}

/** `auth/sign-in/form` → `AuthSignInForm`. An `index` file adds no segment. */
function toPascal(path: string): string {
  return path
    .split("/")
    .filter((segment, index, all) => !(segment === "index" && index === all.length - 1))
    .flatMap((segment) => segment.split(/[-_.]/))
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}

/** Named exports: declarations and `export { a, b as c }` lists. */
function getExportNames(text: string): string[] {
  const names: string[] = [];
  const declaration =
    /^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum)\s+([$\w]+)/gm;
  for (const match of text.matchAll(declaration)) if (match[1]) names.push(match[1]);
  const list = /^export\s+(?:type\s+)?\{([^}]*)\}(?!\s*from)/gm;
  for (const match of text.matchAll(list)) {
    for (const part of (match[1] ?? "").split(",")) {
      const name = part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .pop();
      if (name) names.push(name);
    }
  }
  return names;
}

function readSourceFiles(root: string): SourceFile[] {
  const files: SourceFile[] = [];
  for (const top of ["client", "core", "server"]) {
    let entries: string[] = [];
    try {
      entries = readdirSync(join(root, top), { recursive: true, encoding: "utf8" });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!/\.tsx?$/.test(entry) || entry.includes("node_modules")) continue;
      const full = join(root, top, entry);
      files.push({
        path: relative(root, full).split("\\").join("/"),
        text: readFileSync(full, "utf8"),
      });
    }
  }
  return files;
}

if (import.meta.main) {
  const problems = checkNames(readSourceFiles(process.cwd()));
  for (const problem of problems) {
    console.error(`${problem.path}: ${problem.name} should be named ${problem.expected} (${problem.rule})`);
  }
  console.log(`check-names: ${problems.length} problems.`);
  process.exit(problems.length > 0 ? 1 : 0);
}
