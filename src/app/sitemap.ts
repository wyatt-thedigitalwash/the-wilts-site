import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

/**
 * Every public page. Left out on purpose: /dashboard (private), /rsvp/[token]
 * (each household's private link) and /std (a redirect to /save-the-date).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; changeFrequency: "weekly" | "monthly"; priority: number }[] = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/save-the-date", changeFrequency: "monthly", priority: 0.8 },
    { path: "/registry", changeFrequency: "weekly", priority: 0.8 },
    { path: "/rsvp", changeFrequency: "weekly", priority: 0.7 },
    { path: "/wedding-party", changeFrequency: "monthly", priority: 0.6 },
  ];
  return pages.map(({ path, ...rest }) => ({ url: `${SITE_URL}${path}`, lastModified: new Date(), ...rest }));
}
