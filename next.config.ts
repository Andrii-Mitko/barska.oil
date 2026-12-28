import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { getSecurityHeaders } from "./src/lib/security/securityHeaders";

const nextConfig: NextConfig = {
  reactCompiler: true,

  // Не створювати AGENTS.md (підказки для ШІ-асистентів) при npm run dev
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: getSecurityHeaders({
          isDev: process.env.NODE_ENV === "development",
          sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
        }),
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Без токена збірка працює як завжди, просто без зрозумілих назв рядків у Sentry
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  buildTimeInstrumentation: false,
  suppressOnRouterTransitionStartWarning: true,
});
