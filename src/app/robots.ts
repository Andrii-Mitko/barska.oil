import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/cart", "/account", "/review/"],
      },
      {
        userAgent: "SentryUptimeBot",
        allow: "/api/health",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
