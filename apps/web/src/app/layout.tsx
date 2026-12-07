import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Archivo } from "next/font/google";
import { siteBrand } from "@/lib/brand";
import "../styles/site.css";

const display = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-display",
});
const sans = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteBrand.title,
  description: siteBrand.description,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  manifest: "/site.webmanifest",
  openGraph: {
    locale: "es_AR",
    type: "website",
    siteName: siteBrand.name,
    images: [siteBrand.ogImage],
  },
  twitter: { card: "summary_large_image", images: [siteBrand.ogImage.url] },
};

export const viewport: Viewport = { themeColor: "#f7fafc" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
