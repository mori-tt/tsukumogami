import { dirname } from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep the standalone layout flat (server.js at its top) even when a
  // lockfile exists at the monorepo root — lolipop deploy now serves this dir.
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
  transpilePackages: ["@tsukumogami/core"],
  webpack(config) {
    // 1. Resolve .js → .ts for source-only packages (e.g. @tsukumogami/core).
    config.resolve = config.resolve ?? {};
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };

    // 2. Remove Next.js's default SVG → image rule so we can handle SVGs ourselves.
    //    Next.js adds a rule that matches *.svg as a static asset/image; we need
    //    to strip it for files under public/yokai/ so @svgr/webpack takes over.
    const rules = config.module?.rules as Array<{
      test?: RegExp | unknown;
      oneOf?: Array<{ test?: RegExp; issuer?: unknown; use?: unknown }>;
    }>;
    if (rules) {
      for (const rule of rules) {
        if (rule.oneOf) {
          // Find and remove any oneOf entry whose test matches .svg
          rule.oneOf = rule.oneOf.filter(
            (r) => !(r.test instanceof RegExp && r.test.test(".svg"))
          );
        }
      }
    }

    // 3. Add @svgr/webpack for all SVG files under public/yokai/.
    //    Non-yokai SVGs (e.g. public/next.svg) fall back to url-loader below.
    config.module = config.module ?? { rules: [] };
    config.module.rules.push(
      {
        // Yokai SVGs: import as React components (currentColor works)
        test: /[\\/]public[\\/]yokai[\\/][^/]+\.svg$/,
        issuer: /\.[jt]sx?$/,
        use: [
          {
            loader: "@svgr/webpack",
            options: {
              svgo: true,
              svgoConfig: {
                plugins: [
                  {
                    name: "preset-default",
                    params: {
                      overrides: {
                        removeViewBox: false,
                        convertShapeToPath: false,
                      },
                    },
                  },
                ],
              },
              titleProp: false,
              ref: false,
            },
          },
        ],
      },
      {
        // All other SVGs: treat as static URL (original Next.js behaviour)
        test: /\.svg$/,
        issuer: /\.[jt]sx?$/,
        exclude: /[\\/]public[\\/]yokai[\\/]/,
        type: "asset/resource",
      }
    );

    return config;
  },
};

export default nextConfig;
