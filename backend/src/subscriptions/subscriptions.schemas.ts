import { z } from 'zod';

export const selectPlanSchema = z.strictObject({
  planName: z.enum(['Free', 'Pro']),
});

export type SelectPlanInput = z.infer<typeof selectPlanSchema>;
