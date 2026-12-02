import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    exclude: ["vendor/**", "**/node_modules/**"],
  },
  resolve: {
    alias: [
      // Order matters: the first matching entry wins, so *.svg must come
      // before the bare "@" prefix alias.
      { find: /^.*\.svg$/, replacement: resolve(__dirname, "test/svg-stub.tsx") },
      { find: /^@tsukumogami\/core$/, replacement: resolve(__dirname, "vendor/core/src/index.ts") },
      { find: /^@tsukumogami\/core\/(.*)$/, replacement: resolve(__dirname, "vendor/core/src/$1") },
      { find: "@", replacement: resolve(__dirname, ".") },
    ],
  },
});
