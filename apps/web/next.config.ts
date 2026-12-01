import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@tsukumogami/core"],
  // Resolve .js extensions to .ts when bundling source-only packages.
  // @tsukumogami/core uses ESM-style imports (foo.js → foo.ts).
  webpack(config) {
    config.resolve = config.resolve ?? {};
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};

export default nextConfig;
