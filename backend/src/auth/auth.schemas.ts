import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(255);
const name = z.string().trim().min(1).max(120);

export const registerSchema = z.strictObject({
  name,
  email,
  password: z.string().min(8).max(4096),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(4096),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const emailCodeSchema = z.strictObject({ email });

export type EmailCodeInput = z.infer<typeof emailCodeSchema>;

export const verifyEmailCodeSchema = z.strictObject({
  email,
  code: z.string().regex(/^\d{6}$/),
});

export type VerifyEmailCodeInput = z.infer<typeof verifyEmailCodeSchema>;

export const resetPasswordSchema = z.strictObject({
  email,
  password: z.string().min(8).max(4096),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
