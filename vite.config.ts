import { readdirSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare(), offlineList()],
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

/** Files of the site that a game never asks for. */
const NOT_PLAYED = /^(_headers|robots\.txt|preview\.jpg|sw\.js)$/;

/** Lists every file of the finished game, so that `public/sw.js` can keep them all. */
function offlineList(): Plugin {
  return {
    name: "offline-list",
    applyToEnvironment: ({ name }) => name === "client",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const still = readdirSync("public", { recursive: true, withFileTypes: true })
          .filter((file) => file.isFile())
          .map((file) => `${file.parentPath}/${file.name}`.slice("public/".length))
          .filter((file) => !NOT_PLAYED.test(file) && !file.split("/").some((part) => part.startsWith(".")));
        const built = Object.keys(bundle).filter((file) => !file.endsWith(".html"));
        const files = ["", ...built, ...still].map((file) => `/${file}`);
        this.emitFile({ type: "asset", fileName: "offline.json", source: JSON.stringify(files) });
      },
    },
  };
}
