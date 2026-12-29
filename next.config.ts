import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The embedded Postgres used by local mode loads its own WASM from disk.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Pages live in app/archive because Next treats a route called "index" specially.
  // Visitors only ever see /index.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/index", destination: "/archive" },
        { source: "/index/:slug", destination: "/archive/:slug" },
        { source: "/index/:slug/opengraph-image", destination: "/archive/:slug/opengraph-image" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/archive", destination: "/index", permanent: true },
      { source: "/archive/:slug", destination: "/index/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
