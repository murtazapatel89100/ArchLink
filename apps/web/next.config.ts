import path from "node:path";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const withMDX = createMDX();

// The Docker image sets NEXT_OUTPUT=standalone (a self-contained server.js); Vercel and `next start`
// use the default output. Tracing starts at the repo root so packages/api-client is included.
const standalone = process.env.NEXT_OUTPUT === "standalone";

const nextConfig: NextConfig = {
  ...(standalone && {
    output: "standalone",
    outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  }),
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // The generated API client ships TypeScript source.
  transpilePackages: ["@archlink/api-client"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withMDX(nextConfig);
