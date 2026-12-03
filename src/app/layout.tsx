import { Source_Sans_3, Roboto_Mono, Bad_Script } from "next/font/google";
import localFont from "next/font/local";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION } from "@/lib/seo/config";

import "./globals.css";

const headingFont = localFont({
  src: [
    {
      path: "./fonts/Zakon-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Zakon-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-heading",
  display: "swap",
});

const bodyFont = Source_Sans_3({
  variable: "--font-body",
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
});

const numberFont = Roboto_Mono({
  variable: "--font-number",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const navFont = Bad_Script({
  variable: "--font-nav",
  subsets: ["cyrillic", "latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: `${SITE_NAME} — соняшникова олія власного виробництва`,
    template: `%s — ${SITE_NAME}`,
  },

  description: DEFAULT_DESCRIPTION,

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="uk">
      <body
        className={`${headingFont.variable} ${bodyFont.variable} ${numberFont.variable} ${navFont.variable}`}
      >
        {children}

        <Analytics />

        {gaId && <GoogleAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
