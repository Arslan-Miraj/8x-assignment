import type { ReactNode } from 'react'
import { useSellerSubscription } from '@/apps/admin/plan/use-paid-plan'
import { ProFeaturePage } from '@/apps/admin/pages/pro-feature-page'
import { Skeleton } from '@/components/ui/skeleton'
import { getAccessToken } from '@/shared/api/session'
import { hasPaidPlan } from '@/shared/api/subscriptions'

export function ProGate({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  const token = getAccessToken()
  const subscription = useSellerSubscription()

  if (token && subscription.isPending) {
    return <Skeleton className="h-28" />
  }
  if (!hasPaidPlan(subscription.data)) {
    return <ProFeaturePage title={title} description={description} />
  }
  return children
}
