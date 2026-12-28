import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { optimizePublicAssets } from "../game/vite-optimize-assets.ts";

export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [solid(), tailwindcss(), optimizePublicAssets()],
  publicDir: "../game/public",
  server: {
    port: 8081,
    strictPort: true,
  },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
  },
});
