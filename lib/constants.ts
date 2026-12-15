import type { BrandWork, Certificate } from './schema';

/* Plain label lists, kept apart from the zod schema so the public page doesn't ship zod. */
export const BRAND_KINDS: { key: BrandWork['kind']; label: string }[] = [
  { key: 'identity', label: 'Brand identity' },
  { key: 'package', label: 'Brand package' },
  { key: 'product', label: 'Product design' },
  { key: 'film', label: 'Promotional video' },
  { key: 'tutorial', label: 'Tutorial video' },
];

export const CERT_CATEGORIES: { key: Certificate['category']; label: string }[] = [
  { key: 'professional', label: 'Professional' },
  { key: 'development', label: 'Development' },
  { key: 'ai', label: 'AI' },
  { key: 'language', label: 'Language' },
  { key: 'other', label: 'Other' },
];
