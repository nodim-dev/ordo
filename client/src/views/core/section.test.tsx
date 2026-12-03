import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { routes } from "@/client/app.tsx";
import { $settings } from "@/client/state/settings/index.ts";
import { getCore, getOpinionOfRule, spec } from "@/client/state/spec/index.ts";

/** Renders the page at a path, once its body has loaded. */
async function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { level: 1 });
  return router;
}

afterEach(() => {
  cleanup();
  $settings.setKey("opinions", "shown");
});

describe("core section page", () => {
  const section = getCore().sections.find((item) => item.ruleIds.length > 0);
  if (!section) throw new Error("The content has no core section with rules.");

  it("renders the section with an anchor for each of its rules", async () => {
    await renderAt(section.route);
    expect(screen.getByRole("heading", { level: 1, name: section.title })).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 2, name: new RegExp(section.title) })).toBeNull();
    for (const id of section.ruleIds) {
      expect(document.querySelector(`[data-rule="${id}"]`)?.id).toBe(id.toLowerCase());
    }
  });

  it("shows how each rule is checked", async () => {
    await renderAt(section.route);
    for (const id of section.ruleIds) {
      const rule = spec.rules.find((item) => item.id === id);
      if (!rule || rule.checks.length === 0) continue;
      const labels = document.querySelectorAll(`[data-rule="${id}"] .spec-rule-check`);
      expect(
        [...labels].map((label) => label.textContent),
        id,
      ).toEqual(rule.checks);
    }
  });

  it("links rule references to the rule", async () => {
    const rule = spec.rules.find((item) => item.route.startsWith(section.route));
    await renderAt(section.route);
    const references = [...document.querySelectorAll<HTMLAnchorElement>("a[data-ref]")];
    for (const reference of references) {
      const target = spec.rules.find((item) => item.id === reference.dataset.ref);
      expect(target, `reference ${reference.dataset.ref}`).toBeTruthy();
      expect(reference.getAttribute("href")).toBe(target?.route);
    }
    expect(rule).toBeTruthy();
  });

  it("collapses opinions from the header toggle", async () => {
    const withOpinion = getCore().sections.find((item) =>
      item.ruleIds.some((id) => getOpinionOfRule(id)),
    );
    if (!withOpinion) return;
    await renderAt(withOpinion.route);
    expect(document.querySelector("aside.spec-opinion")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Collapse opinions" }));
    await act(async () => {});
    expect(document.querySelector("aside.spec-opinion")).toBeNull();
    expect(document.querySelector("details.spec-opinion summary")?.textContent).toContain(
      "Opinion",
    );
  });
});
