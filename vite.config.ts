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
  },
  server: { port: 9301 },
});
