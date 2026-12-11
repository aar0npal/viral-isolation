import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  build: {
    // three.js alone is larger than the limit, and it loads after the menu.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Libraries change less often than the game, so returning players keep them cached.
          groups: [
            { name: "react", test: /node_modules\/(react|react-dom|react-router|scheduler)\//, priority: 2 },
            { name: "three", test: /node_modules\/three\//, priority: 2 },
          ],
        },
      },
    },
  },
});
