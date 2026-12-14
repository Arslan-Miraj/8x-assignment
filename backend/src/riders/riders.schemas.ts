import { z } from 'zod';

export const riderIdSchema = z.uuid();
export const riderAvailabilitySchema = z.enum([
  'available',
  'busy',
  'inactive',
]);
export const riderAccountStatusSchema = z.enum(['active', 'inactive']);

export const createRiderSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  phone: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[\d+\s()-]+$/)
    .refine((value) => /\d/.test(value)),
  profileImageUrl: z.string().url().max(2048).nullable().optional(),
});
export type CreateRiderInput = z.infer<typeof createRiderSchema>;

export const updateRiderSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(80).optional(),
    phone: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .regex(/^[\d+\s()-]+$/)
      .refine((value) => /\d/.test(value))
      .optional(),
    profileImageUrl: z.string().url().max(2048).nullable().optional(),
    availability: riderAvailabilitySchema.optional(),
    accountStatus: riderAccountStatusSchema.optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    'Provide at least one field to update.',
  );
export type UpdateRiderInput = z.infer<typeof updateRiderSchema>;
