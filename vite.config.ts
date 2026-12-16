import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler")) {
            return "vendor-react";
          }
          // Tách từ vựng HSK 3.0 theo từng bậc để mỗi gói dưới 500 kB và tải song song.
          const band = id.match(/src\/shared\/hsk30Band(\d)/);
          if (band) {
            return `data-hsk30-band${band[1]}`;
          }
          if (id.includes("src/shared/thematicVocab")) {
            return "data-thematic-vocab";
          }
          if (id.includes("src/shared/readers")) {
            return "data-readers";
          }
          if (id.includes("src/shared/grammar")) {
            return "data-grammar";
          }
          if (id.includes("src/shared/pronunciation") || id.includes("src/shared/dialoguesQwen")) {
            return "data-pronunciation";
          }
          return undefined;
        },
      },
    },
  },
});
