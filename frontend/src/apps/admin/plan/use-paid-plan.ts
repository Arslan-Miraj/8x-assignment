import { useQuery } from '@tanstack/react-query'
import { getAccessToken } from '@/shared/api/session'
import { getMySubscription, hasPaidPlan } from '@/shared/api/subscriptions'

export function useSellerSubscription() {
  const token = getAccessToken()
  return useQuery({
    queryKey: ['subscription', 'me'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => getMySubscription(token ?? '', signal),
  })
}

export function usePaidPlan() {
  const subscription = useSellerSubscription()
  return hasPaidPlan(subscription.data)
}
