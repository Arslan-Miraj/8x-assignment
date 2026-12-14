import { apiRequest } from '@/shared/api/client'
import type { OrderStatus } from '@/shared/api/orders'

export type AnalyticsPreset = 'today' | '7d' | '30d' | '90d' | 'custom'
export type AnalyticsBucket = 'day' | 'week' | 'month'

export type AnalyticsMetric = {
  value: string
  previous: string
  changePercent: number | null
}

export type AnalyticsReport = {
  timezone: 'UTC'
  range: {
    from: string
    to: string
    previousFrom: string
    previousTo: string
  }
  kpis: {
    revenue: AnalyticsMetric
    orders: AnalyticsMetric
    averageOrderValue: AnalyticsMetric
    deliveredOrders: AnalyticsMetric
  }
  revenueSeries: {
    bucket: AnalyticsBucket
    points: Array<{
      start: string
      label: string
      revenue: string
      previousRevenue: string
    }>
  }
  orders: {
    delivered: number
    statusCounts: Record<OrderStatus, number>
    averagePerDay: number
  }
  products: Array<{
    rank: number
    productId: string
    name: string
    imageUrl: string | null
    units: number
    revenue: string
  }>
  collections: Array<{
    collectionId: string | null
    name: string
    revenue: string
  }>
  customers:
    | {
        identifiable: true
        totalUnique: number
        newCustomers: number
        returningCustomers: number
        repeatPurchaseRate: number
      }
    | { identifiable: false }
  trends: {
    byWeekday: Array<{ weekday: string; orders: number }>
    byHour: Array<{ hour: number; orders: number }>
    peakWeekday: string | null
    peakHour: number | null
  }
}

export function getAnalytics(
  query: { preset: AnalyticsPreset; bucket: AnalyticsBucket; from?: string; to?: string },
  token: string,
) {
  const params = new URLSearchParams({ preset: query.preset, bucket: query.bucket })
  if (query.preset === 'custom' && query.from && query.to) {
    params.set('from', query.from)
    params.set('to', query.to)
  }
  return apiRequest<AnalyticsReport>(`/analytics?${params.toString()}`, { token })
}
