import { defineConfig } from "vite";

const isolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export default defineConfig({
  server: {
    port: 5173,
    allowedHosts: [".ts.net"],
    headers: isolationHeaders,
  },
  preview: {
    port: 4173,
    allowedHosts: [".ts.net"],
    headers: isolationHeaders,
  },
  build: {
    target: "es2022",
    sourcemap: "hidden",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/src/i18n/locales/ko/templateMatcher.ts")) {
            return "ko-matcher";
          }
          if (id.includes("/src/i18n/locales/ko/messages/") && !id.endsWith("/index.ts")) {
            if (
              id.includes("combat.ts") ||
              id.includes("traps_dungeon.ts") ||
              id.includes("items_tools.ts")
            ) {
              return "ko-msg-action";
            }
            return "ko-msg-world";
          }
          if (id.includes("/src/i18n/locales/ko/")) {
            return "ko-core";
          }
          return undefined;
        },
      },
    },
  },
  worker: {
    format: "es",
  },
});
