import type { MetadataRoute } from 'next';
import { content } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = content.profile.website;
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'monthly', priority: 1 },
    { url: `${base}/cv`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  ];
}
