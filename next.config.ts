import type { NextConfig } from "next";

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
};

export default nextConfig;
