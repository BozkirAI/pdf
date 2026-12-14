import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [preact(), tailwindcss()],
  optimizeDeps: {
    exclude: ["pdfjs-dist"],
  },
  build: {
    target: "es2022",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/pdf-lib") || id.includes("node_modules/@pdf-lib")) {
            return "pdf-lib-vendor";
          }
          if (id.includes("node_modules/pdfjs-dist")) {
            return "pdfjs-vendor";
          }
          if (id.includes("node_modules/fflate")) {
            return "zip-vendor";
          }
        },
      },
    },
  },
});
