import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";

export function getLegalMetadata(
  page: { href: string; label: string },
  description: string,
): Metadata {
  const url = `${SITE_URL}${page.href}`;

  return {
    title: page.label,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "uk_UA",
      siteName: SITE_NAME,
      title: page.label,
      description,
      url,
    },
  };
}
