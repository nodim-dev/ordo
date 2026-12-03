import { describe, expect, it } from "vitest";
import { buildContentFiles } from "../entity.fixture.ts";
import { parseSpec } from "./index.ts";

function findInHast(
  node: unknown,
  predicate: (node: Record<string, unknown>) => boolean,
): Record<string, unknown>[] {
  const found: Record<string, unknown>[] = [];
  const visit = (current: unknown) => {
    if (!current || typeof current !== "object") return;
    const record = current as Record<string, unknown>;
    if (predicate(record)) found.push(record);
    if (Array.isArray(record.children)) for (const child of record.children) visit(child);
  };
  visit(node);
  return found;
}

describe("parseSpec", () => {
  const spec = parseSpec(buildContentFiles());
  const core = spec.documents.find((document) => document.id === "core");

  it("reads the title and version, and splits core into section pages", () => {
    expect(spec.version).toBe("0.1 (draft)");
    expect(core?.title).toBe("Ordo: test");
    expect(core?.sections.map((section) => [section.number, section.slug, section.route])).toEqual([
      [1, "principles", "/core/principles"],
      [2, "layers", "/core/layers"],
    ]);
  });

  it("finds rules, principles included, with routes to their anchors", () => {
    expect(spec.rules.map((rule) => rule.id)).toEqual([
      "PRIN-1",
      "PRIN-2",
      "LAYER-1",
      "LAYER-2",
      "ALPHA-1",
      "BETA-1",
    ]);
    const l2 = spec.rules.find((rule) => rule.id === "LAYER-2");
    expect(l2).toMatchObject({
      title: "Edges are thin",
      route: "/core/layers#layer-2",
      documentId: "core",
    });
    expect(l2?.preview).toContain("Handlers delegate");
    expect(l2?.preview).toContain("a list item");
  });

  it("titles a rule with a bare label by its first sentence", () => {
    expect(spec.rules.find((rule) => rule.id === "LAYER-1")?.title).toBe(
      "Imports must follow the table",
    );
  });

  it("reads how each rule is checked, and leaves the marker out of titles and previews", () => {
    expect(spec.rules.map((rule) => [rule.id, rule.checks])).toEqual([
      ["PRIN-1", []],
      ["PRIN-2", []],
      ["LAYER-1", ["lint"]],
      ["LAYER-2", ["review"]],
      ["ALPHA-1", ["lint", "review"]],
      ["BETA-1", ["review"]],
    ]);
    const l1 = spec.rules.find((rule) => rule.id === "LAYER-1");
    expect(l1?.preview).not.toContain("Checked by");
    expect(spec.rules.find((rule) => rule.id === "LAYER-2")?.preview).not.toContain("Checked by");
    const markers = findInHast(core?.sections[1]?.body, (node) => node.tagName === "span").map(
      (node) => (node.properties as Record<string, string>).dataCheck,
    );
    expect(markers).toEqual(["lint", "review"]);
  });

  it("finds opinions and the rule each one explains", () => {
    expect(spec.opinions.map((opinion) => [opinion.ruleId, opinion.title])).toEqual([
      ["PRIN-2", "One place is enough"],
      ["LAYER-2", "Thin edges are testable"],
    ]);
  });

  it("reads extension headers", () => {
    const beta = spec.documents.find((document) => document.id === "ext/beta");
    expect(beta?.extension).toEqual({
      name: "beta",
      kind: "platform",
      requires: ["alpha"],
      worksWith: [],
    });
    const alpha = spec.documents.find((document) => document.id === "ext/alpha");
    expect(alpha?.extension?.worksWith).toEqual(["beta"]);
    expect(spec.listedExtensions).toEqual(["alpha", "beta"]);
  });

  it("links rule and section references, but not lookalikes or a rule's own label", () => {
    const layers = core?.sections.find((section) => section.slug === "layers");
    const refs = findInHast(layers?.body, (node) => node.tagName === "a").map((node) => [
      (node.properties as Record<string, string>).href,
      (node.properties as Record<string, string>).dataRef,
    ]);
    expect(refs).toContainEqual(["/core/principles#prin-1", "PRIN-1"]);
    expect(refs).toContainEqual(["/core/principles", ""]);
    expect(refs).toContainEqual(["/core/layers#layer-1", "LAYER-1"]);
    expect(refs.filter(([, id]) => id === "LAYER-2")).toEqual([]);
  });

  it("rewrites links between files to site routes", () => {
    const layers = core?.sections.find((section) => section.slug === "layers");
    const hrefs = findInHast(layers?.body, (node) => node.tagName === "a").map(
      (node) => (node.properties as Record<string, string>).href,
    );
    expect(hrefs).toContain("/ext/alpha#alpha-1");
    expect(hrefs).toContain("/core/principles");
    const readme = spec.documents.find((document) => document.id === "templates/README");
    const readmeLinks = findInHast(readme?.body, (node) => node.tagName === "a");
    expect((readmeLinks[0]?.properties as Record<string, string> | undefined)?.href).toBe(
      "/source/templates/AGENTS.md",
    );
  });

  it("shows templates other than the README as source files", () => {
    expect(spec.sources.map((source) => [source.path, source.language])).toEqual([
      ["templates/.agents/rules/layers.mdc", "markdown"],
      ["templates/AGENTS.md", "markdown"],
    ]);
  });

  it("has no problems for consistent content", () => {
    expect(spec.problems).toEqual([]);
  });

  it("reports broken links, unknown references and duplicate rules", () => {
    const broken = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# Ordo extension: `beta`\n\n**BETA-1.** See LAYER-9, §9, [x](nope.md), [y](alpha.md#nope). *Checked by: review.*\n\n**BETA-1.** Again. *Checked by: review.*\n",
      }),
    );
    expect(broken.problems.map((problem) => problem.kind).sort()).toEqual([
      "broken-link",
      "broken-link",
      "duplicate-rule",
      "unknown-reference",
      "unknown-reference",
    ]);
  });

  it("reads a check marker right after the label, for rules that lead into a list", () => {
    const leadIn = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# Ordo extension: `beta`\n\n**BETA-1.** *Checked by: test.* Two kinds:\n- one\n- two\n",
      }),
    );
    const beta = leadIn.rules.find((rule) => rule.id === "BETA-1");
    expect(beta?.checks).toEqual(["test"]);
    expect(beta?.title).toBe("Two kinds");
    expect(beta?.preview).not.toContain("Checked by");
  });

  it("reports rules without a check marker, and unknown checks", () => {
    const unchecked = parseSpec(
      buildContentFiles({
        "ext/beta.md":
          "# Ordo extension: `beta`\n\n**BETA-1.** No marker.\n\n**BETA-2.** Odd. *Checked by: lint, vibes.*\n",
      }),
    );
    expect(unchecked.problems.map((problem) => [problem.kind, problem.message])).toEqual([
      ["missing-check", expect.stringContaining("BETA-1")],
      ["unknown-check", expect.stringContaining('"vibes"')],
    ]);
    expect(unchecked.rules.find((rule) => rule.id === "BETA-2")?.checks).toEqual(["lint"]);
  });

  it("reports unknown rule and section references in template files", () => {
    const stale = parseSpec(
      buildContentFiles({
        "templates/.agents/rules/layers.mdc":
          "# Layers\n\nFollow LAYER-1 and LAYER-7 (§2, §8). P-256 is fine.\n",
      }),
    );
    expect(stale.problems).toEqual([
      {
        kind: "unknown-reference",
        path: "templates/.agents/rules/layers.mdc",
        message: "LAYER-7 doesn't exist.",
      },
      {
        kind: "unknown-reference",
        path: "templates/.agents/rules/layers.mdc",
        message: "§8 doesn't exist.",
      },
    ]);
  });
});
