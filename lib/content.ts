import raw from '@/content/site.json';
import { siteSchema, type SiteContent } from './schema';

/**
 * The content bundled into this build. The public site is fully static: when the
 * admin saves, the JSON is committed to GitHub and Vercel rebuilds with the new data.
 */
export const content: SiteContent = siteSchema.parse(raw);
