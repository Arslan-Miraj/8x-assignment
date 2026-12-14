import { z } from 'zod';

const reservedSlugs = new Set(['admin', 'api', 'assets']);

const httpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Use an uploaded image.');

const colorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a 6-digit color.');

const optionalLinkSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    if (value === '') return true;
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Use a full link.')
  .transform((value) => (value === '' ? null : value));

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letters, numbers, and hyphens.')
  .refine((slug) => !reservedSlugs.has(slug), 'That address is reserved.');

export const createStoreSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  businessName: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000).optional(),
  logoUrl: httpUrlSchema.optional(),
  primaryColor: colorSchema.optional(),
  slug: slugSchema,
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;

export const updateStoreSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  businessName: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000),
  logoUrl: httpUrlSchema.nullable(),
  faviconUrl: httpUrlSchema.nullable(),
  adminName: z.string().trim().max(80),
  adminLogoUrl: httpUrlSchema.nullable(),
  primaryColor: colorSchema.nullable(),
  slug: slugSchema,
  heroHeading: z.string().trim().max(80),
  heroSubtext: z.string().trim().max(240),
  brandStory: z.string().trim().max(4000),
  whatsappNumber: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === '' || /^\+?[0-9][0-9\s-]{6,18}$/.test(value), 'Enter a WhatsApp number.'),
  address: z.string().trim().max(300),
  operatingHours: z.string().trim().max(240),
  pickupAvailable: z.boolean(),
  deliveryAvailable: z.boolean(),
  instagramUrl: optionalLinkSchema,
  facebookUrl: optionalLinkSchema,
  tiktokUrl: optionalLinkSchema,
  isOpen: z.boolean(),
});

export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;

export const slugAvailabilityQuerySchema = z.strictObject({
  slug: slugSchema,
});

export type SlugAvailabilityQuery = z.infer<typeof slugAvailabilityQuerySchema>;
