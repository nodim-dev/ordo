import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { ordoSpec } from "./tools/vite-spec.ts";

const alias = {
  "@/core": resolve(import.meta.dirname, "core/src"),
  "@/client": resolve(import.meta.dirname, "client/src"),
  "@/tools": resolve(import.meta.dirname, "tools"),
};

// Plain environment by default; only UI tests get a DOM (STACK-4).
export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "plain",
          environment: "node",
          include: ["core/**/*.test.ts", "tools/**/*.test.ts", "client/**/*.test.ts"],
        },
      },
      {
        plugins: [react(), ordoSpec()],
        resolve: { alias },
        test: {
          name: "ui",
          environment: "happy-dom",
          include: ["client/**/*.test.tsx"],
        },
      },
    ],
  },
});
