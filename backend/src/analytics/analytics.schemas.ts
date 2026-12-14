import { z } from 'zod';

export const analyticsPresets = ['today', '7d', '30d', '90d', 'custom'] as const;
export const analyticsBuckets = ['day', 'week', 'month'] as const;

export const analyticsQuerySchema = z.strictObject({
  preset: z.enum(analyticsPresets).default('7d'),
  bucket: z.enum(analyticsBuckets).default('day'),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
export type AnalyticsPreset = (typeof analyticsPresets)[number];
export type AnalyticsBucket = (typeof analyticsBuckets)[number];
