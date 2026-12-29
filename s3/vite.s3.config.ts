import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

/* v2.3.107 Prime port: plain SPA build (no TanStack Start SSR/Nitro), served by
   Prime statically at /s3/. Build: npx vite build --config vite.s3.config.ts --base=/s3/ */
export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
