import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { ordoSpec } from "./tools/vite-spec.ts";

export default defineConfig({
  root: resolve(import.meta.dirname, "client"),
  publicDir: resolve(import.meta.dirname, "client/public"),
  plugins: [react(), tailwindcss(), ordoSpec()],
  resolve: {
    alias: {
      "@/core": resolve(import.meta.dirname, "core/src"),
      "@/client": resolve(import.meta.dirname, "client/src"),
      "@/tools": resolve(import.meta.dirname, "tools"),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        // Libraries change less often than the content and the site's code, so
        // they get their own chunk that stays cached across those deploys.
        codeSplitting: { groups: [{ name: "vendor", test: /node_modules/ }] },
      },
    },
  },
  server: { port: 9301 },
});
