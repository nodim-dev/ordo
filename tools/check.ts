import { checkSpec } from "../core/src/spec/checker.ts";
import { parseSpec } from "../core/src/spec/parser/index.ts";
import { readContentFiles } from "./content.ts";

/** Fails when the content has broken links, unknown rule references or other drift. */
const spec = parseSpec(readContentFiles());
const problems = checkSpec(spec);

for (const problem of problems) {
  console.error(`${problem.path}: [${problem.kind}] ${problem.message}`);
}
console.log(
  `${spec.documents.length} documents, ${spec.rules.length} rules, ${spec.opinions.length} opinions, ${problems.length} problems.`,
);
process.exit(problems.length > 0 ? 1 : 0);
