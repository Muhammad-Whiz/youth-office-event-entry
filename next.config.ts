import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // keep the canvas clean — no dev badge over the design
  devIndicators: false,
  // do not advertise the framework version (security posture)
  poweredByHeader: false,
  // Keep output file tracing from chasing local-only artifacts
  // (env files, local libSQL databases) that never exist in the
  // clean build image — their absence failed readlink at deploy.
  outputFileTracingExcludes: {
    "*": [
      ".env*",
      "**/.env*",
      "db/**",
      "**/*.db",
      "**/*.db-*",
      ".vercel/**",
      "docs/**",
      "planning/**",
      "audits/**",
      "research/**",
      "download/**",
      "upload/**",
      "tests/**",
      "scripts/**",
      "examples/**",
      "mini-services/**",
      "humaneos-site/**",
      "agent-ctx/**",
      "tool-results/**",
      "**/*.md",
    ],
  },
};

export default nextConfig;
