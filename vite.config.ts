import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative asset URLs keep the GitHub Pages demo working under /accessible-campus-navigator/.
  base: "./",
  server: {
    port: 5174,
    proxy: {
      "/api": "http://127.0.0.1:4311",
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
