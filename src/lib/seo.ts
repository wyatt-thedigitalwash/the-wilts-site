import type { Metadata } from "next";

/**
 * Search and sharing metadata, in one place so every page reads the same way.
 *
 * thewilts.com redirects to www (set in Vercel), so www is the canonical
 * address everywhere.
 */
export const SITE_URL = "https://www.thewilts.com";
export const SITE_NAME = "The Wilts";
export const LOCATION = "Galloway, Ohio";

const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: "Olivia & Tucker, October 1, 2027, The Darby House, Galloway, Ohio" };

/**
 * Title, description, canonical, Open Graph and Twitter card for a page.
 * `title` is used as given: pages pass "[Page] | The Wilts, Galloway, Ohio".
 */
export function pageMeta({
  title,
  description,
  path,
  image = OG_IMAGE,
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width: number; height: number; alt: string };
  index?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export const SAVE_THE_DATE_IMAGE = {
  url: "/og-save-the-date.png",
  width: 1200,
  height: 630,
  alt: "Save the Date, Olivia & Tucker, October 1, 2027, Galloway, Ohio",
};

/** BreadcrumbList for an inner page: Home > [Page]. */
export const breadcrumbs = (name: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name, item: `${SITE_URL}${path}` },
  ],
});
