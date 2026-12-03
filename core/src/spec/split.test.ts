import { describe, expect, it } from "vitest";
import { buildContentFiles } from "./entity.fixture.ts";
import { parseSpec } from "./parser/index.ts";
import { splitSpec } from "./split.ts";

describe("splitSpec", () => {
  const spec = parseSpec(buildContentFiles());
  const { index, bodies, sourceTexts } = splitSpec(spec);

  it("keeps bodies and source texts out of the index", () => {
    const json = JSON.stringify(index);
    expect(json).not.toContain('"body"');
    expect(json).not.toContain('"text":"# AGENTS.md');
    expect(index.rules).toEqual(spec.rules);
    expect(index.documents.map((document) => document.route)).toEqual(
      spec.documents.map((document) => document.route),
    );
  });

  it("keys each page body by its route, core sections included", () => {
    expect([...bodies.keys()].sort()).toEqual(
      ["/", "/core/layers", "/core/principles", "/ext/alpha", "/ext/beta", "/templates"].sort(),
    );
    const core = spec.documents.find((document) => document.id === "core");
    expect(bodies.get("/")).toBe(core?.body);
    expect(bodies.get("/core/layers")).toBe(core?.sections[1]?.body);
  });

  it("keys each source text by its route", () => {
    for (const source of spec.sources) expect(sourceTexts.get(source.route)).toBe(source.text);
    expect(index.sources.map((source) => source.route)).toEqual(
      spec.sources.map((source) => source.route),
    );
  });
});
