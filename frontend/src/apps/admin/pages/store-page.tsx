import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { Collapsible } from 'radix-ui'
import { BrandColorField } from '@/apps/admin/brand/color-field'
import { StoryEditor } from '@/apps/admin/brand/story-editor'
import { usePaidPlan } from '@/apps/admin/plan/use-paid-plan'
import { ImagePicker } from '@/apps/admin/images/image-picker'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/shared/api/client'
import { getAccessToken } from '@/shared/api/session'
import { checkStoreSlug, getMyStore, updateStore, type StoreProfile } from '@/shared/api/stores'
import { cn } from '@/lib/utils'

const categories = ['Restaurants']
const colors = ['#0C0C10', '#3D4BE8', '#123D83', '#B45309', '#9F1239', '#047857']
const reserved = new Set(['admin', 'api', 'assets'])
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type Draft = {
  name: string
  businessName: string
  category: string
  description: string
  slug: string
  primaryColor: string
  logoUrl: string | null
  faviconUrl: string | null
  adminName: string
  adminLogoUrl: string | null
  heroHeading: string
  heroSubtext: string
  brandStory: string
  whatsappNumber: string
  address: string
  operatingHours: string
  pickupAvailable: boolean
  deliveryAvailable: boolean
  instagramUrl: string
  facebookUrl: string
  tiktokUrl: string
  isOpen: boolean
}

type SlugCheck = { slug: string; available: boolean | null }

export function StorePage() {
  const token = getAccessToken()
  const paid = usePaidPlan()
  const [store, setStore] = useState<StoreProfile | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [notice, setNotice] = useState(token ? 'Loading your store.' : 'Sign in to see your store.')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [logoPending, setLogoPending] = useState(false)
  const [checked, setChecked] = useState<SlugCheck | null>(null)
  const [openCards, setOpenCards] = useState({
    store: false,
    brand: false,
    story: false,
    branding: false,
    hours: false,
    social: false,
  })

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    getMyStore(token, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return
        setStore(value)
        setDraft(draftFrom(value))
        setNotice('')
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 404) {
          setNotice('You have not opened a store yet.')
          return
        }
        setNotice(reason instanceof ApiError ? reason.message : 'The store could not be loaded.')
      })
    return () => controller.abort()
  }, [token])

  const slug = draft ? usableSlug(draft.slug) : ''

  useEffect(() => {
    if (!token || !store || !slug || slug === store.slug || reserved.has(slug) || !slugPattern.test(slug)) {
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      checkStoreSlug(token, slug, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setChecked({ slug, available: result.available })
        })
        .catch(() => {
          if (!controller.signal.aborted) setChecked({ slug, available: null })
        })
    }, 350)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [token, store, slug])

  if (!store || !draft) {
    return <p className="text-sm text-muted-foreground">{notice}</p>
  }

  const link = slugState(store.slug, slug, checked)
  const categoryOptions = categories.includes(draft.category)
    ? categories
    : [draft.category, ...categories]
  function patch(next: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...next } : current))
    setError('')
    setSaved(false)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || !draft || !store) return
    const message = problem(draft, link)
    setError(message)
    setSaved(false)
    if (message || saving || logoPending || link === 'checking') return
    setSaving(true)
    try {
      const updated = await updateStore(token, {
        name: draft.name.trim(),
        businessName: draft.businessName.trim(),
        category: draft.category,
        description: draft.description.trim(),
        logoUrl: draft.logoUrl,
        faviconUrl: paid ? draft.faviconUrl : store.faviconUrl,
        adminName: paid ? draft.adminName.trim() : store.adminName,
        adminLogoUrl: paid ? draft.adminLogoUrl : store.adminLogoUrl,
        primaryColor: draft.primaryColor || null,
        slug,
        heroHeading: draft.heroHeading.trim(),
        heroSubtext: draft.heroSubtext.trim(),
        brandStory: draft.brandStory.trim(),
        whatsappNumber: draft.whatsappNumber.trim(),
        address: draft.address.trim(),
        operatingHours: draft.operatingHours.trim(),
        pickupAvailable: draft.pickupAvailable,
        deliveryAvailable: draft.deliveryAvailable,
        instagramUrl: draft.instagramUrl.trim(),
        facebookUrl: draft.facebookUrl.trim(),
        tiktokUrl: draft.tiktokUrl.trim(),
        isOpen: draft.isOpen,
      })
      setStore(updated)
      setDraft(draftFrom(updated))
      setChecked(null)
      setSaved(true)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The store could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="grid items-start gap-4 lg:grid-cols-2" onSubmit={(event) => void save(event)}>
      <SettingCard
        title="Store"
        description="Saving publishes the store for guests."
        open={openCards.store}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, store: open }))}
        aside={
          <Badge variant="secondary" className="ml-auto">
            {store.isPublished ? 'Published' : 'Unpublished'}
          </Badge>
        }
      >
        <div className="grid gap-4">
          <Field label="Store name" id="store-name">
            <Input
              id="store-name"
              value={draft.name}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </Field>
          <Field label="Business name" id="business-name">
            <Input
              id="business-name"
              value={draft.businessName}
              onChange={(event) => patch({ businessName: event.target.value })}
            />
          </Field>
          <Field label="Category" id="store-category">
            <Select value={draft.category} onValueChange={(value) => patch({ category: value })}>
              <SelectTrigger id="store-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Store link" id="store-slug">
            <Input
              id="store-slug"
              value={draft.slug}
              onChange={(event) => patch({ slug: normalizeSlug(event.target.value) })}
              aria-describedby="store-slug-status"
            />
            <p id="store-slug-status" className="text-sm text-muted-foreground" aria-live="polite">
              {linkLabel(link, slug)}
            </p>
          </Field>
          <Field label="Description" id="store-description" wide>
            <Textarea
              id="store-description"
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </Field>
          <Field label="WhatsApp number" id="store-whatsapp">
            <Input
              id="store-whatsapp"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0300 1234567"
              value={draft.whatsappNumber}
              onChange={(event) => patch({ whatsappNumber: event.target.value })}
            />
          </Field>
          <Field label="Address" id="store-address">
            <Textarea
              id="store-address"
              value={draft.address}
              onChange={(event) => patch({ address: event.target.value })}
            />
          </Field>
        </div>
      </SettingCard>

      <SettingCard
        title="Brand"
        description="Logo, color, and the hero guests see first."
        open={openCards.brand}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, brand: open }))}
      >
        <div className="grid gap-6">
          <ImagePicker
            id="store-logo"
            label="Logo"
            hint="JPEG, PNG, WEBP, or GIF up to 5 MB."
            images={draft.logoUrl ? [draft.logoUrl] : []}
            onChange={(images) => patch({ logoUrl: images[0] ?? null })}
            onPending={setLogoPending}
          />
          <div className="flex flex-col gap-2">
            <Label>Primary color</Label>
            <p className="text-sm text-muted-foreground">
              One click selects a color. Save to show it on the store header, hero, and footer.
            </p>
            <BrandColorField
              variant="settings"
              colors={colors}
              value={draft.primaryColor}
              onChange={(primaryColor) => patch({ primaryColor })}
            />
          </div>
          <Field label="Hero heading" id="hero-heading">
            <Input
              id="hero-heading"
              value={draft.heroHeading}
              onChange={(event) => patch({ heroHeading: event.target.value })}
            />
          </Field>
          <Field label="Hero subtext" id="hero-subtext">
            <Textarea
              id="hero-subtext"
              value={draft.heroSubtext}
              onChange={(event) => patch({ heroSubtext: event.target.value })}
            />
          </Field>
        </div>
      </SettingCard>

      <SettingCard
        title="Branding"
        description="Favicon for the public store, and the name and logo in this admin panel."
        className="lg:col-span-2"
        open={openCards.branding}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, branding: open }))}
        aside={paid ? undefined : <Badge>Pro</Badge>}
      >
        {paid ? (
        <div className="grid gap-6">
          <ImagePicker
            id="store-favicon"
            label="Favicon"
            hint="Shown on the browser tab. JPEG, PNG, WEBP, or GIF up to 5 MB."
            images={draft.faviconUrl ? [draft.faviconUrl] : []}
            onChange={(images) => patch({ faviconUrl: images[0] ?? null })}
            onPending={setLogoPending}
          />
          <Field label="Admin panel name" id="admin-name">
            <Input
              id="admin-name"
              value={draft.adminName}
              placeholder="Shopfront"
              onChange={(event) => patch({ adminName: event.target.value })}
            />
          </Field>
          <ImagePicker
            id="admin-logo"
            label="Admin panel logo"
            hint="Shown at the top of the sidebar. JPEG, PNG, WEBP, or GIF up to 5 MB."
            images={draft.adminLogoUrl ? [draft.adminLogoUrl] : []}
            onChange={(images) => patch({ adminLogoUrl: images[0] ?? null })}
            onPending={setLogoPending}
          />
        </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">Included in Pro. Not part of the Free plan.</p>
            <Button variant="outline" asChild>
              <Link to="/admin/subscriptions">View plans</Link>
            </Button>
          </div>
        )}
      </SettingCard>

      <SettingCard
        title="Brand story"
        description="The story guests read on your store."
        className="lg:col-span-2"
        open={openCards.story}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, story: open }))}
      >
        <StoryEditor value={draft.brandStory} onChange={(brandStory) => patch({ brandStory })} />
      </SettingCard>

      <SettingCard
        title="Hours & availability"
        description="When the store is open, and whether guests can pick up or get delivery."
        className="lg:col-span-2"
        open={openCards.hours}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, hours: open }))}
      >
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Store status</p>
              <p className="text-sm text-muted-foreground">
                {draft.isOpen ? 'Guests can order.' : 'Guests can browse, and orders are paused.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.isOpen}
              aria-label={draft.isOpen ? 'Store is open' : 'Store is closed'}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${draft.isOpen ? 'bg-primary' : 'bg-input'}`}
              onClick={() => patch({ isOpen: !draft.isOpen })}
            >
              <span
                className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-background transition-transform ${draft.isOpen ? 'translate-x-5' : ''}`}
              />
            </button>
          </div>
          <Field label="Operating hours" id="store-hours">
            <Textarea
              id="store-hours"
              placeholder="Mon–Sun, 11:00 AM – 11:00 PM"
              value={draft.operatingHours}
              onChange={(event) => patch({ operatingHours: event.target.value })}
            />
          </Field>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm" htmlFor="store-pickup">
              <Checkbox
                id="store-pickup"
                checked={draft.pickupAvailable}
                onCheckedChange={(value) => patch({ pickupAvailable: value === true })}
              />
              Pickup available
            </label>
            <label className="flex items-center gap-2 text-sm" htmlFor="store-delivery">
              <Checkbox
                id="store-delivery"
                checked={draft.deliveryAvailable}
                onCheckedChange={(value) => patch({ deliveryAvailable: value === true })}
              />
              Delivery available
            </label>
          </div>
        </div>
      </SettingCard>

      <SettingCard
        title="Social links"
        description="Optional links shown in the guest footer."
        className="lg:col-span-2"
        open={openCards.social}
        onOpenChange={(open) => setOpenCards((current) => ({ ...current, social: open }))}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Instagram" id="store-instagram">
            <Input
              id="store-instagram"
              inputMode="url"
              placeholder="https://instagram.com/yourstore"
              value={draft.instagramUrl}
              onChange={(event) => patch({ instagramUrl: event.target.value })}
            />
          </Field>
          <Field label="Facebook" id="store-facebook">
            <Input
              id="store-facebook"
              inputMode="url"
              placeholder="https://facebook.com/yourstore"
              value={draft.facebookUrl}
              onChange={(event) => patch({ facebookUrl: event.target.value })}
            />
          </Field>
          <Field label="TikTok" id="store-tiktok">
            <Input
              id="store-tiktok"
              inputMode="url"
              placeholder="https://tiktok.com/@yourstore"
              value={draft.tiktokUrl}
              onChange={(event) => patch({ tiktokUrl: event.target.value })}
            />
          </Field>
        </div>
      </SettingCard>

      {error ? <p className="text-sm text-destructive lg:col-span-2">{error}</p> : null}
      {saved ? <p className="text-sm text-muted-foreground lg:col-span-2">Saved. The store is published.</p> : null}
      <div className="lg:col-span-2">
        <Button type="submit" disabled={saving || logoPending || link === 'checking'}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}

function SettingCard({
  title,
  description,
  open,
  onOpenChange,
  aside,
  className,
  children,
}: {
  title: string
  description: string
  open: boolean
  onOpenChange: (open: boolean) => void
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange} className={className}>
      <Card className="gap-0 py-0">
        <Collapsible.Trigger
          type="button"
          className="flex w-full items-start gap-3 px-6 py-6 text-left"
        >
          <span className="min-w-0 flex-1 space-y-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </span>
          {aside}
          <ChevronDown
            className={cn('mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          />
        </Collapsible.Trigger>
        <Collapsible.Content className="data-[state=closed]:hidden">
          <CardContent className="border-t pt-6 pb-6">{children}</CardContent>
        </Collapsible.Content>
      </Card>
    </Collapsible.Root>
  )
}

function Field({
  label,
  id,
  wide,
  children,
}: {
  label: string
  id: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div className={`flex flex-col gap-2 ${wide ? 'sm:col-span-2' : ''}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

function draftFrom(store: StoreProfile): Draft {
  return {
    name: store.name,
    businessName: store.businessName,
    category: store.category,
    description: store.description,
    slug: store.slug,
    primaryColor: store.primaryColor ?? '',
    logoUrl: store.logoUrl,
    faviconUrl: store.faviconUrl,
    adminName: store.adminName,
    adminLogoUrl: store.adminLogoUrl,
    heroHeading: store.heroHeading,
    heroSubtext: store.heroSubtext,
    brandStory: store.brandStory,
    whatsappNumber: store.whatsappNumber,
    address: store.address,
    operatingHours: store.operatingHours,
    pickupAvailable: store.pickupAvailable,
    deliveryAvailable: store.deliveryAvailable,
    instagramUrl: store.instagramUrl ?? '',
    facebookUrl: store.facebookUrl ?? '',
    tiktokUrl: store.tiktokUrl ?? '',
    isOpen: store.isOpen,
  }
}

function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, 60)
}

function usableSlug(value: string) {
  return value.replace(/-+$/g, '')
}

function slugState(current: string, slug: string, checked: SlugCheck | null) {
  if (!slug || !slugPattern.test(slug)) return 'invalid' as const
  if (reserved.has(slug)) return 'reserved' as const
  if (slug === current) return 'available' as const
  if (checked?.slug === slug) {
    if (checked.available === null) return 'error' as const
    return checked.available ? ('available' as const) : ('taken' as const)
  }
  return 'checking' as const
}

function linkLabel(link: ReturnType<typeof slugState>, slug: string) {
  if (!slug) return 'Enter a store link.'
  if (link === 'invalid') return 'Use letters, numbers, and hyphens.'
  if (link === 'reserved') return 'That link is reserved.'
  if (link === 'checking') return 'Checking…'
  if (link === 'taken') return 'That link is already used.'
  if (link === 'error') return 'The link could not be checked.'
  return `/${slug} is available.`
}

function linkProblem(value: string) {
  const link = value.trim()
  if (!link) return ''
  try {
    const url = new URL(link)
    if (url.protocol === 'http:' || url.protocol === 'https:') return ''
  } catch {
    return 'Use a full link.'
  }
  return 'Use a full link.'
}

function phoneProblem(value: string) {
  const phone = value.trim()
  if (!phone) return ''
  if (!/^\+?[0-9][0-9\s-]{6,18}$/.test(phone)) return 'Enter a WhatsApp number.'
  return ''
}

function problem(draft: Draft, link: ReturnType<typeof slugState>) {
  if (!draft.name.trim()) return 'Enter the store name.'
  if (!draft.businessName.trim()) return 'Enter the business name.'
  if (!draft.category) return 'Choose a category.'
  if (draft.description.trim().length > 2000) return 'Use a shorter description.'
  if (draft.heroHeading.trim().length > 80) return 'Use a shorter hero heading.'
  if (draft.heroSubtext.trim().length > 240) return 'Use a shorter hero subtext.'
  if (draft.adminName.trim().length > 80) return 'Use a shorter admin panel name.'
  if (draft.brandStory.trim().length > 4000) return 'Use a shorter brand story.'
  if (phoneProblem(draft.whatsappNumber)) return 'Enter a WhatsApp number.'
  if (draft.address.trim().length > 300) return 'Use a shorter address.'
  if (draft.operatingHours.trim().length > 240) return 'Use shorter operating hours.'
  if (linkProblem(draft.instagramUrl) || linkProblem(draft.facebookUrl) || linkProblem(draft.tiktokUrl)) {
    return 'Use a full link, starting with http:// or https://.'
  }
  if (link === 'invalid') return 'Use letters, numbers, and hyphens.'
  if (link === 'reserved') return 'That link is reserved.'
  if (link === 'taken') return 'That link is already used.'
  if (link === 'error') return 'The link could not be checked.'
  if (link === 'checking') return 'Wait until the store link is checked.'
  return ''
}
