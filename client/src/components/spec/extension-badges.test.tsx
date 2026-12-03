import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { SpecExtensionBadges } from "./extension-badges.tsx";

afterEach(() => {
  cleanup();
});

function renderBadges(requires: string[], worksWith: string[]) {
  render(
    <MemoryRouter>
      <SpecExtensionBadges extension={{ name: "x", kind: "library", requires, worksWith }} />
    </MemoryRouter>,
  );
}

function listAfter(label: string) {
  return screen.getByText(label).nextElementSibling?.textContent;
}

describe("SpecExtensionBadges", () => {
  it("separates the extensions by commas, outside the links", () => {
    renderBadges([], ["ts", "tauri"]);
    expect(listAfter("Works with")).toBe("ts,tauri");
    expect(screen.getByRole("link", { name: "ts" }).textContent).toBe("ts");
  });

  it("adds no comma after a single extension", () => {
    renderBadges(["rust"], ["lan"]);
    expect(listAfter("Requires")).toBe("rust");
    expect(listAfter("Works with")).toBe("lan");
  });

  it("leaves out Requires and Works with when there's nothing to list", () => {
    renderBadges([], []);
    expect(screen.queryByText("Requires")).toBeNull();
    expect(screen.queryByText("Works with")).toBeNull();
    expect(screen.queryByText("core")).toBeNull();
  });
});
