import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
  },
  resolve: {
    alias: [
      // Order matters: the first matching entry wins, so *.svg must come
      // before the bare "@" prefix alias.
      { find: /^.*\.svg$/, replacement: resolve(__dirname, "test/svg-stub.tsx") },
      { find: "@", replacement: resolve(__dirname, ".") },
    ],
  },
});
