import { describe, expect, it } from "vitest";
import { buildContentFiles } from "./fixture";
import { parseSpec } from "./parse";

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
    expect(core?.title).toBe("ZSORG: test");
    expect(core?.sections.map((section) => [section.number, section.slug, section.route])).toEqual([
      [1, "principles", "/core/principles"],
      [2, "layers", "/core/layers"],
    ]);
  });

  it("finds rules, principles included, with routes to their anchors", () => {
    expect(spec.rules.map((rule) => rule.id)).toEqual([
      "P1",
      "P2",
      "L1",
      "L2",
      "ALPHA-1",
      "BETA-1",
    ]);
    const l2 = spec.rules.find((rule) => rule.id === "L2");
    expect(l2).toMatchObject({
      title: "Edges are thin",
      route: "/core/layers#l2",
      documentId: "core",
    });
    expect(l2?.preview).toContain("Handlers delegate");
    expect(l2?.preview).toContain("a list item");
  });

  it("titles a rule with a bare label by its first sentence", () => {
    expect(spec.rules.find((rule) => rule.id === "L1")?.title).toBe(
      "Imports must follow the table",
    );
  });

  it("finds opinions and the rule each one explains", () => {
    expect(spec.opinions.map((opinion) => [opinion.ruleId, opinion.title])).toEqual([
      ["P2", "One place is enough"],
      ["L2", "Thin edges are testable"],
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
    expect(refs).toContainEqual(["/core/principles#p1", "P1"]);
    expect(refs).toContainEqual(["/core/principles", ""]);
    expect(refs).toContainEqual(["/core/layers#l1", "L1"]);
    expect(refs.filter(([, id]) => id === "L2")).toEqual([]);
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
          "# ZSORG extension: `beta`\n\n**BETA-1.** See L9, §9, [x](nope.md), [y](alpha.md#nope).\n\n**BETA-1.** Again.\n",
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
});
