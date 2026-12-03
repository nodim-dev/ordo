import { describe, expect, it } from "vitest";
import { checkSpec } from "./checker.ts";
import { buildContentFiles } from "./entity.fixture.ts";
import { parseSpec } from "./parser/index.ts";

describe("checkSpec", () => {
  it("passes consistent content", () => {
    expect(checkSpec(parseSpec(buildContentFiles()))).toEqual([]);
  });

  it("reports extensions that require or mention unknown extensions", () => {
    const spec = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# Ordo extension: `beta`\n\n**Version 0.1 (draft), for Ordo 0.1** · Kind: platform · Requires: Ordo core + [`gamma`](gamma.md)\n",
      }),
    );
    const problems = checkSpec(spec).filter((problem) => problem.kind === "unknown-extension");
    expect(problems).toHaveLength(1);
    expect(problems[0]?.message).toContain('"gamma"');
  });

  it("reports extensions missing from core's table, and table rows without a file", () => {
    const files = buildContentFiles().filter((file) => file.path !== "ext/beta.md");
    files.push({
      path: "ext/delta.md",
      text: "# Ordo extension: `delta`\n\n**Version 0.1 (draft), for Ordo 0.1** · Kind: x · Requires: Ordo core\n",
    });
    const messages = checkSpec(parseSpec(files))
      .filter((problem) => problem.kind === "extension-table" || problem.kind === "broken-link")
      .map((problem) => problem.message);
    expect(messages).toContainEqual('Extension "delta" is missing from the extension table.');
    expect(messages).toContainEqual('The extension table lists "beta", which has no file.');
  });
});
