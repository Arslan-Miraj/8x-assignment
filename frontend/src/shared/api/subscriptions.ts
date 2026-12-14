import { apiRequest } from '@/shared/api/client'

export type SellerSubscription = {
  planName: string
  status: string
  productLimit: number | null
}

export function getMySubscription(token: string, signal?: AbortSignal) {
  return apiRequest<SellerSubscription>('/subscriptions/me', { token, signal })
}

export function hasPaidPlan(subscription: Pick<SellerSubscription, 'planName' | 'status'> | null | undefined) {
  if (!subscription || subscription.status !== 'active') return false
  return subscription.planName === 'Pro' || subscription.planName === 'Enterprise'
}

export function selectPlan(token: string, planName: 'Free' | 'Pro') {
  return apiRequest<SellerSubscription>('/subscriptions/me', {
    method: 'POST',
    token,
    body: { planName },
  })
}
