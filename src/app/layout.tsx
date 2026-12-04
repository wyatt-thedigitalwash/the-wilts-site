import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import JsonLd from "@/components/JsonLd";
import { jost, parisienne } from "@/lib/fonts";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Olivia and Tucker are getting married on Friday, October 1st, 2027 at The Darby House in Galloway, Ohio. The schedule, travel, hotels, registry and RSVP.";

/** Defaults for every page; each page sets its own title, description and canonical (lib/seo). */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Olivia and Tucker's Wedding | The Wilts, Galloway, Ohio",
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "16x16 32x32 48x48" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Olivia & Tucker, October 1, 2027, The Darby House, Galloway, Ohio" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
  robots: { index: true, follow: true },
};

/** Thyme, the site's dark surface, for the browser bar on phones. */
export const viewport: Viewport = {
  themeColor: "#2B2F25",
};

/** On every page: what the site is, for search engines. */
const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: "Olivia and Tucker's Wedding",
  url: `${SITE_URL}/`,
  description: DESCRIPTION,
  inLanguage: "en-US",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${jost.variable} ${parisienne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <JsonLd data={WEBSITE} />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
