import path from "node:path";
import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const withMDX = createMDX();

// The Docker image sets NEXT_OUTPUT=standalone (a self-contained server.js); Vercel and `next start`
// use the default output. Tracing starts at the repo root so packages/api-client is included.
const standalone = process.env.NEXT_OUTPUT === "standalone";

// Same values as the API (apps/api/app/main.py), plus browser features this app never uses.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  ...(standalone && {
    output: "standalone",
    outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  }),
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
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
