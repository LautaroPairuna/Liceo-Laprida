import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Archivo } from "next/font/google";
import { siteBrand } from "@/lib/brand";
import { resolveSeo } from "@/lib/seo";
import { getSite } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";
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

async function seoTexts() {
  const fallback = { title: siteBrand.title, description: siteBrand.description };
  try {
    return resolveSeo((await getSite()).content.seo, fallback);
  } catch {
    return fallback;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { title, description } = await seoTexts();
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    icons: {
      icon: [
        { url: `/icons/${siteBrand.icons}/favicon.ico`, sizes: "any" },
        { url: `/icons/${siteBrand.icons}/icon-32.png`, sizes: "32x32", type: "image/png" },
        { url: `/icons/${siteBrand.icons}/icon-16.png`, sizes: "16x16", type: "image/png" },
      ],
      apple: {
        url: `/icons/${siteBrand.icons}/apple-touch-icon.png`,
        sizes: "180x180",
        type: "image/png",
      },
    },
    openGraph: {
      locale: "es_AR",
      type: "website",
      siteName: siteBrand.name,
      images: [siteBrand.ogImage],
    },
    twitter: { card: "summary_large_image", images: [siteBrand.ogImage.url] },
  };
}

export const viewport: Viewport = { themeColor: "#f7fafc" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" data-brand={siteBrand.icons} className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
