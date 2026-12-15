import { z } from 'zod';

/** Accepts "", a site path ("/projects/x.webp") or an absolute http(s) URL. */
const urlish = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || (v.startsWith('/') && !v.startsWith('//')) || /^https?:\/\//i.test(v), {
    message: 'Use a path starting with / or a full https:// link',
  });

const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #c9a45c');

export const projectSchema = z.object({
  id: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only'),
  title: z.string().trim().min(1).max(120),
  category: z.string().trim().max(120).default(''),
  year: z.string().trim().max(20).default(''),
  role: z.string().trim().max(120).default(''),
  status: z.enum(['live', 'in-production', 'concept']).default('live'),
  description: z.string().trim().min(1).max(800),
  highlights: z.array(z.string().trim().min(1).max(400)).max(10).default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  link: urlish.default(''),
  github: urlish.default(''),
  image: urlish.default(''),
  video: urlish.default(''),
  mobileVideo: urlish.default(''),
  accent: hex.default('#c9a45c'),
  planet: hex.default('#1b1b24'),
  featured: z.boolean().default(true),
});

export const certificateSchema = z.object({
  id: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only'),
  title: z.string().trim().min(1).max(160),
  issuer: z.string().trim().min(1).max(120),
  date: z.string().trim().max(40).default(''),
  category: z.enum(['professional', 'development', 'ai', 'language', 'other']).default('other'),
  note: z.string().trim().max(200).default(''),
  link: urlish.default(''),
  image: urlish.default(''),
});

export const brandWorkSchema = z.object({
  id: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only'),
  title: z.string().trim().min(1).max(120),
  client: z.string().trim().max(120).default(''),
  kind: z.enum(['identity', 'package', 'product', 'film', 'tutorial']).default('identity'),
  description: z.string().trim().max(400).default(''),
  image: urlish.default(''),
  video: urlish.default(''),
  preview: urlish.default(''),
  orientation: z.enum(['landscape', 'portrait']).default('landscape'),
});

const profileSchema = z.object({
  name: z.string(),
  fullName: z.string(),
  title: z.string(),
  tagline: z.string(),
  summary: z.string(),
  location: z.string(),
  email: z.string(),
  phone: z.string(),
  whatsapp: z.string(),
  linkedin: z.string(),
  github: z.string(),
  website: z.string(),
  cv: z.string(),
  languages: z.array(z.string()),
  focus: z.array(z.string()),
});

export const siteSchema = z.object({
  profile: profileSchema,
  services: z.array(z.object({ id: z.string(), title: z.string(), description: z.string(), deliverables: z.array(z.string()) })),
  process: z.array(z.object({ title: z.string(), description: z.string() })),
  projects: z.array(projectSchema).max(60),
  brandWork: z.array(brandWorkSchema).max(60),
  certificates: z.array(certificateSchema).max(120),
  experience: z.array(
    z.object({
      id: z.string(),
      role: z.string(),
      company: z.string(),
      location: z.string(),
      period: z.string(),
      points: z.array(z.string()),
    })
  ),
  education: z.array(
    z.object({
      id: z.string(),
      degree: z.string(),
      school: z.string(),
      period: z.string(),
      detail: z.string(),
      image: z.string(),
      logo: z.string(),
    })
  ),
  skills: z.array(z.object({ category: z.string(), items: z.array(z.string()) })),
});

export type SiteContent = z.infer<typeof siteSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Certificate = z.infer<typeof certificateSchema>;
export type BrandWork = z.infer<typeof brandWorkSchema>;
export type Profile = SiteContent['profile'];

export { BRAND_KINDS, CERT_CATEGORIES } from './constants';
