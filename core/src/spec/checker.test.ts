import { describe, expect, it } from "vitest";
import { checkSpec } from "./checker.ts";
import { buildContentFiles } from "./entity.fixture.ts";
import type { Problem, Spec } from "./entity.ts";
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

  it("reports extension rules that don't use the extension's name as prefix", () => {
    const spec = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# Ordo extension: `beta`\n\n**BETA-1.** Fine. *Checked by: review.*\n\n**GAMMA-1.** Wrong. *Checked by: review.*\n",
      }),
    );
    expect(messagesOf(spec, "rule-prefix")).toEqual([
      'Rule GAMMA-1 in extension "beta" must use the prefix BETA.',
    ]);
  });

  it("reports extension names that aren't one lowercase word, or collide with core", () => {
    const files = buildContentFiles();
    files.push(
      {
        path: "ext/layer.md",
        text: "# Ordo extension: `layer`\n\n**LAYER-9.** X. *Checked by: review.*\n",
      },
      { path: "ext/b2.md", text: "# Ordo extension: `b2`\n" },
      { path: "ext/longnamed.md", text: "# Ordo extension: `longnamed`\n" },
    );
    expect(messagesOf(parseSpec(files), "extension-name")).toEqual([
      'Extension "layer" collides with core\'s LAYER prefix.',
      'Extension "b2" must be named with one lowercase word, letters only.',
      'Extension "longnamed" is longer than 8 letters, the longest rule prefix.',
    ]);
  });

  it("reports core sections that mix prefixes or share one", () => {
    const core = buildContentFiles().find((file) => file.path === "ORDO.md")?.text ?? "";
    const spec = parseSpec(
      buildContentFiles({
        "ORDO.md": core.replace("**LAYER-2. Edges are thin.**", "**PRIN-9. Edges are thin.**"),
      }),
    );
    expect(messagesOf(spec, "rule-prefix")).toEqual([
      'Section "Layers" mixes rule prefixes: LAYER, PRIN.',
      'Sections "Principles" and "Layers" both use the prefix PRIN.',
    ]);
  });

  it("reports core prefixes longer than the site lays out", () => {
    const core = buildContentFiles().find((file) => file.path === "ORDO.md")?.text ?? "";
    const spec = parseSpec(
      buildContentFiles({
        "ORDO.md": core
          .replace("**LAYER-1.**", "**LAYERINGS-1.**")
          .replace("**LAYER-2. Edges are thin.**", "**LAYERINGS-2. Edges are thin.**"),
      }),
    );
    expect(messagesOf(spec, "rule-prefix")).toEqual(["Prefix LAYERINGS is longer than 8 letters."]);
  });
});

function messagesOf(spec: Spec, kind: Problem["kind"]): string[] {
  return checkSpec(spec)
    .filter((problem) => problem.kind === kind)
    .map((problem) => problem.message);
}
