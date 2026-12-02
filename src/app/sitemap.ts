import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://DOMAIN.com';
  return (
    [
      { url: baseUrl, changeFrequency: 'weekly', priority: 1.0 },
      { url: `${baseUrl}/wedding-party`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/registry`, changeFrequency: 'weekly', priority: 0.8 },
    ] as const
  ).map(page => ({ ...page, lastModified: new Date() }));
}
