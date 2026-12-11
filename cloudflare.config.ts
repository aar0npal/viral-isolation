import { bindings, defineConfig, exports } from "cf/config";

const name = "viral-isolation";

export default defineConfig({
  worker: {
    name,
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-01",
    assets: { notFoundHandling: "single-page-application", runWorkerFirst: ["/api/*"] },
    env: {
      ROOM: bindings.durableObject({ worker: name, exportName: "Room" }),
      NEW_ROOMS: bindings.rateLimit({ namespace: "2023", simple: { limit: 10, period: 60 } }),
    },
    exports: { Room: exports.durableObject({ storage: "sqlite" }) },
  },
});
