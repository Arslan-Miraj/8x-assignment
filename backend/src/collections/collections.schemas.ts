import { z } from 'zod';

export const collectionNameSchema = z.string().trim().min(1).max(40);

export const collectionIdSchema = z.uuid();

export const listCollectionsQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListCollectionsQuery = z.infer<typeof listCollectionsQuerySchema>;

const imageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((value) => isHttpUrl(value), 'Use an uploaded image.');

export const createCollectionSchema = z.strictObject({
  name: collectionNameSchema,
  parentId: z.uuid().optional(),
  imageUrl: imageUrlSchema.optional(),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;

export const updateCollectionSchema = z
  .strictObject({
    name: collectionNameSchema.optional(),
    parentId: z.uuid().nullable().optional(),
    imageUrl: imageUrlSchema.nullable().optional(),
  })
  .refine(
    (body) => body.name !== undefined || body.parentId !== undefined || body.imageUrl !== undefined,
    { message: 'Send a name, a parent collection, or an image.' },
  );

export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function collectionSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
