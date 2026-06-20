import { defineConfig } from "vite";

// GitHub Pages serves from /<repo>/, so set base when deploying.
// Override with VITE_BASE env var (e.g. "/aurorascope/") in the deploy action.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  test: {
    globals: true,
    environment: "node",
  },
});
