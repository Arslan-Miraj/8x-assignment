import { z } from 'zod';

const moneySchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/, 'Enter a price such as 850 or 850.50.');

const imageUrlSchema = z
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

const variantSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  price: moneySchema,
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

const choiceSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  priceAdjustment: moneySchema,
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

const groupSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  selectionType: z.enum(['SINGLE', 'MULTIPLE']),
  isRequired: z.boolean().default(false),
  minSelections: z.number().int().min(0).max(100).default(0),
  maxSelections: z.number().int().min(1).max(100).nullable().default(null),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
  choices: z.array(choiceSchema).min(1).max(30),
});

export const productBodySchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(''),
  collectionId: z.uuid(),
  imageUrls: z.array(imageUrlSchema).max(12).default([]),
  isAvailable: z.boolean().default(true),
  featured: z.boolean().default(false),
  price: moneySchema,
  variants: z.array(variantSchema).max(20).default([]),
  groups: z.array(groupSchema).max(20).default([]),
});

export type ProductBody = z.infer<typeof productBodySchema>;

export const productIdSchema = z.uuid();

export const listProductsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

export function productSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
