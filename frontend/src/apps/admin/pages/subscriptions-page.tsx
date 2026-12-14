import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ApiError } from '@/shared/api/client'
import { getAccessToken } from '@/shared/api/session'
import { getMySubscription, selectPlan } from '@/shared/api/subscriptions'

const customWhatsApp =
  'https://wa.me/923259854427?text=' + encodeURIComponent('Hi, I want the custom Shopfront plan.')

const plans = [
  {
    name: 'Free',
    description: 'For a first store. Publish products and take orders. Start with no monthly fee.',
    price: 'Rs 0',
    period: 'Per month',
    cta: 'Get Started',
    features: [
      'One storefront',
      'Up to 10 published products',
      'Basic order management',
      'Guest checkout',
      'Cash on delivery',
      'Shopfront branding',
    ],
  },
  {
    name: 'Pro',
    description: 'For stores that need more room. Everything in Free, plus analytics and your own branding.',
    price: 'Rs 3,999',
    period: 'Per month',
    cta: 'Buy Now',
    features: [
      'Unlimited published products',
      'Custom storefront branding',
      'Sales analytics',
      'Customer management',
      'CSV order export',
      'Remove Shopfront branding',
    ],
  },
  {
    name: 'Enterprise',
    description: 'Everything in Pro, plus priority support and a hands-on rollout.',
    price: 'Custom',
    period: 'Talk to us',
    cta: 'Contact sales',
    features: [
      'Everything in Pro',
      'Priority support',
      'Dedicated onboarding',
      'Hands-on rollout',
      'Custom integrations',
      'Custom setup',
    ],
  },
]

export function SubscriptionsPage() {
  const token = getAccessToken()
  const queryClient = useQueryClient()
  const subscription = useQuery({
    queryKey: ['subscription', 'me'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => getMySubscription(token ?? '', signal),
  })
  const planName = subscription.data?.planName ?? null
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [proNotice, setProNotice] = useState(false)
  const loadNotice = !token
    ? 'Sign in to see your plan.'
    : subscription.isError
      ? subscription.error instanceof ApiError
        ? subscription.error.message
        : 'The plan could not be loaded.'
      : ''

  async function choose(name: 'Free' | 'Pro') {
    if (!token || saving || name === planName) return
    setSaving(true)
    setNotice('')
    try {
      const next = await selectPlan(token, name)
      queryClient.setQueryData(['subscription', 'me'], next)
      if (name === 'Pro') setProNotice(true)
    } catch (reason) {
      setNotice(reason instanceof ApiError ? reason.message : 'The plan could not be changed.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Plans</h2>
        <p className="text-sm text-muted-foreground">
          {planName ? `Your plan is ${planName}.` : loadNotice || 'Loading your plan.'}
          {notice ? ` ${notice}` : ''}
        </p>
      </div>
      <div className="grid grid-cols-3 items-start gap-4">
        {plans.map((plan) => {
          const current = plan.name === planName
          const custom = plan.name === 'Enterprise'
          return (
            <Card key={plan.name} className={current ? 'border-primary ring-1 ring-primary' : undefined}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle>{plan.name}</CardTitle>
                  {current ? <Badge>Current plan</Badge> : null}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">{plan.price}</p>
                  <p className="text-sm text-muted-foreground">{plan.period}</p>
                </div>
                <ul className="grid gap-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {custom ? (
                  <Button type="button" className="w-full" variant="outline" asChild>
                    <a href={customWhatsApp} target="_blank" rel="noopener noreferrer">
                      {plan.cta}
                    </a>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="w-full"
                    variant={current ? 'default' : 'outline'}
                    disabled={!token || current || saving}
                    onClick={() => void choose(plan.name === 'Pro' ? 'Pro' : 'Free')}
                  >
                    {current ? 'Current plan' : plan.cta}
                  </Button>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </div>
      <Dialog open={proNotice} onOpenChange={setProNotice}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pro is selected</DialogTitle>
            <DialogDescription>
              Payment still needs to be configured. Until then, enjoy Pro for free.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  )
}
