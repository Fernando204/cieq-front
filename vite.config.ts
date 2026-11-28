import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* duas páginas: a landing do CIEQ na raiz (/) e a plataforma React em /plataforma/ */
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        landing: "index.html",
        plataforma: "plataforma/index.html",
      },
    },
  },
});
