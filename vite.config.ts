import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* páginas do site: landing do CIEQ na raiz (/), plataforma React em /plataforma/,
 * página do workshop em /workshop/ e a lista de inscrições (somente ADM) em /inscricoes/.
 * Os arquivos estáticos do workshop ficam em public/workshop/assets/. */
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        landing: "index.html",
        plataforma: "plataforma/index.html",
        workshop: "workshop/index.html",
        inscricoes: "inscricoes/index.html",
      },
    },
  },
});
