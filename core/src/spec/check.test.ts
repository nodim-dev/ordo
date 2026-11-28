import { describe, expect, it } from "vitest";
import { checkSpec } from "./check";
import { buildContentFiles } from "./fixture";
import { parseSpec } from "./parse";

describe("checkSpec", () => {
  it("passes consistent content", () => {
    expect(checkSpec(parseSpec(buildContentFiles()))).toEqual([]);
  });

  it("reports extensions that require or mention unknown extensions", () => {
    const spec = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# ZSORG extension: `beta`\n\n**Version 0.1 (draft), for ZSORG 0.1** · Kind: platform · Requires: ZSORG core + [`gamma`](gamma.md)\n",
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
      text: "# ZSORG extension: `delta`\n\n**Version 0.1 (draft), for ZSORG 0.1** · Kind: x · Requires: ZSORG core\n",
    });
    const messages = checkSpec(parseSpec(files))
      .filter((problem) => problem.kind === "extension-table" || problem.kind === "broken-link")
      .map((problem) => problem.message);
    expect(messages).toContainEqual('Extension "delta" is missing from the extension table.');
    expect(messages).toContainEqual('The extension table lists "beta", which has no file.');
  });
});
