import nextra from "nextra";
import path from "path";
import remarkCodeImport from "remark-code-import";
import { fileURLToPath } from "url";

import {
  inkShikiLightTheme,
  inkShikiTheme,
} from "./src/utils/shiki-ink-theme.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const withNextra = nextra({
  theme: "nextra-theme-docs",
  themeConfig: "./theme.config.tsx",
  defaultShowCopyCode: true,
  mdxOptions: {
    remarkPlugins: [remarkCodeImport],
    rehypePrettyCodeOptions: {
      theme: { light: inkShikiLightTheme, dark: inkShikiTheme },
    },
  },
});

const config = withNextra({
  // Vercel supplies Strict-Transport-Security for this domain already
  // (max-age=63072000), so it is deliberately not repeated here.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        // Kraken Verify is no longer available. Temporary redirect so the
        // published URL keeps resolving instead of 404ing.
        source: "/build/verify",
        destination: "/",
        permanent: false,
      },
      // Spark, Forge and Echo are closed and their pages are gone. Send the
      // published URLs to the overview, which says what is still on offer.
      ...["spark-program", "forge-program", "echo-program"].map((page) => ({
        source: `/ink-builder-program/${page}`,
        destination: "/ink-builder-program/overview",
        permanent: false,
      })),
    ];
  },
  // Keep plain .ts out of pageExtensions so Next's route-export validation
  // doesn't treat Nextra's _meta.ts files as pages (Nextra discovers them itself).
  pageExtensions: ["tsx"],
  images: {
    unoptimized: true,
  },
  // Don't let `next dev` generate AGENTS.md: remark lints every markdown
  // file in the repo as MDX and chokes on the HTML comments it contains.
  agentRules: false,
  // Nextra 3 is webpack-only (its page-map and search index are webpack
  // plugins), so `dev`/`build` opt out of Next 16's default Turbopack with
  // `--webpack`. Without the flag Next 16 refuses to build when a webpack
  // config is present.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@": path.join(__dirname, "src"),
    };
    // webpack's persistent cache treats everything under node_modules as
    // immutable per name@version, so a pnpm patch to an already-cached
    // package is silently ignored whenever .next/cache exists (locally and on
    // Vercel, which restores the cache between builds). Hash the patches into
    // the cache key so a patch change rebuilds from scratch.
    if (config.cache && typeof config.cache === "object") {
      config.cache.buildDependencies = {
        ...config.cache.buildDependencies,
        patches: [path.join(__dirname, "patches/")],
      };
    }
    return config;
  },
  experimental: {
    mdxRs: true,
  },
});

export default config;
