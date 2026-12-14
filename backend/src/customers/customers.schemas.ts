import { z } from 'zod';

export const customerIdSchema = z.uuid();

export const createCustomerSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  whatsappNumber: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[\d+\s()-]+$/)
    .refine((value) => /\d/.test(value), 'Enter a valid phone number.'),
  address: z.string().trim().min(1).max(300),
});
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = createCustomerSchema;
export type UpdateCustomerInput = CreateCustomerInput;
