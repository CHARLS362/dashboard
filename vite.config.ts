import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Genera un único HTML autocontenido (dist/index.html) que se abre con doble clic.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: "./",
  build: { chunkSizeWarningLimit: 2000 },
});
