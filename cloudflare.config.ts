import { bindings, defineConfig, exports } from "cf/config";

const name = "viral-isolation";

export default defineConfig({
  worker: {
    name,
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-01",
    domains: ["viral-isolation.aaronpal.me"],
    // Links shared before the game had its own address still work.
    workersDev: true,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/", "/api/*", "/daily", "/changes", "/room/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      ROOM: bindings.durableObject({ worker: name, exportName: "Room" }),
      NEW_ROOMS: bindings.rateLimit({ namespace: "2023", simple: { limit: 10, period: 60 } }),
      DAILY: bindings.durableObject({ worker: name, exportName: "DailyCount" }),
      COUNTED_GAMES: bindings.rateLimit({ namespace: "2024", simple: { limit: 5, period: 60 } }),
      FEEDBACK: bindings.rateLimit({ namespace: "2025", simple: { limit: 3, period: 60 } }),
      ALL_FEEDBACK: bindings.rateLimit({ namespace: "2026", simple: { limit: 10, period: 60 } }),
      DISCORD_WEBHOOK: bindings.secret(),
      TURNSTILE_SECRET: bindings.secret(),
      TABLES: bindings.durableObject({ worker: name, exportName: "Tables" }),
    },
    exports: {
      Room: exports.durableObject({ storage: "sqlite" }),
      Tables: exports.durableObject({ storage: "sqlite" }),
      DailyCount: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
