import {
  Bike,
  ChartColumn,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Folders,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Collapsible } from 'radix-ui'
import { useEffect, useState } from 'react'
import { NavLink, useMatch } from 'react-router'
import { usePaidPlan, useSellerSubscription } from '@/apps/admin/plan/use-paid-plan'
import { listOrders } from '@/shared/api/orders'
import { getAccessToken } from '@/shared/api/session'
import { getMyStore } from '@/shared/api/stores'
import { hasPaidPlan } from '@/shared/api/subscriptions'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from '@/components/ui/sidebar'

const sellerNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/collections', label: 'Collections', icon: Folders },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/pos', label: 'Point of sale', icon: Receipt },
  { to: '/admin/analytics', label: 'Sales analytics', icon: ChartColumn, pro: true },
  { to: '/admin/customers', label: 'Customers', icon: Users, pro: true },
  { to: '/admin/riders', label: 'Riders management', icon: Bike, pro: true },
  { to: '/admin/subscriptions', label: 'Subscriptions & billing', icon: CreditCard },
] as const

const settingsNav = [
  { to: '/admin/settings/store', label: 'Store customization' },
] as const

export function AppSidebar() {
  const subscription = useSellerSubscription()
  const planName = subscription.data?.planName ?? null
  const showProTag = subscription.data ? !hasPaidPlan(subscription.data) : false
  const incomingOrders = useIncomingOrderCount()

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <HeaderBrand />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Seller</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sellerNav.map((item) => (
                <SellerNavItem
                  key={item.to}
                  to={item.to}
                  label={item.label}
                  icon={item.icon}
                  end={'end' in item ? item.end : false}
                  pro={'pro' in item ? item.pro : false}
                  showProTag={showProTag}
                  count={item.to === '/admin/orders' ? incomingOrders : 0}
                />
              ))}
              <ViewStoreItem />
              <SettingsMenu />
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <UpcomingFeatures />
        <StorePlan planName={planName} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function SellerNavItem({
  to,
  label,
  icon: Icon,
  end,
  pro,
  showProTag,
  count,
}: {
  to: string
  label: string
  icon: LucideIcon
  end: boolean
  pro: boolean
  showProTag: boolean
  count: number
}) {
  const match = useMatch({ path: to, end })
  const tagged = pro && showProTag
  const countLabel = count > 99 ? '99+' : String(count)

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={match !== null}
        tooltip={count > 0 ? `${label}, ${countLabel} new` : tagged ? `${label}, Pro` : label}
      >
        <NavLink to={to} end={end}>
          <Icon />
          <span className="truncate">{label}</span>
          {tagged ? (
            <Badge variant="secondary" className="ml-auto h-4 px-1.5 text-[10px] group-data-[collapsible=icon]:hidden">
              Pro
            </Badge>
          ) : null}
        </NavLink>
      </SidebarMenuButton>
      {count > 0 ? (
        <SidebarMenuBadge className="bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-[active=true]/menu-button:text-primary-foreground">
          {countLabel}
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  )
}

function useIncomingOrderCount() {
  const token = getAccessToken()
  const incoming = useQuery({
    queryKey: ['orders', 'incoming'],
    enabled: Boolean(token),
    refetchInterval: 15_000,
    queryFn: ({ signal }) => listOrders(token ?? '', { status: 'new', page: 1, pageSize: 1 }, signal),
  })
  return incoming.data?.total ?? 0
}

const upcoming = [
  {
    title: 'WhatsApp',
    detail: 'Manage your WhatsApp from the dashboard.',
  },
  {
    title: 'WhatsApp marketing',
    detail: 'Send offers and updates to customers on WhatsApp.',
  },
  {
    title: 'Custom domains',
    detail: 'Use your own web address for the store.',
  },
  {
    title: 'Promotions',
    detail: 'Run discounts and offers on your products.',
  },
]

function UpcomingFeatures() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="w-full rounded-xl bg-muted px-3 py-3 text-left text-muted-foreground transition-colors hover:bg-muted/80 group-data-[collapsible=icon]:hidden"
        onClick={() => setOpen(true)}
      >
        <span className="block text-sm font-medium text-foreground">Upcoming features</span>
        <span className="mt-0.5 block text-xs">Upcoming features in Pro</span>
      </button>
      <button
        type="button"
        className="mx-auto hidden size-8 items-center justify-center rounded-xl bg-muted text-muted-foreground group-data-[collapsible=icon]:inline-flex"
        aria-label="Upcoming features"
        onClick={() => setOpen(true)}
      >
        <Sparkles className="size-4" aria-hidden="true" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upcoming features</DialogTitle>
            <DialogDescription>Upcoming features in Pro</DialogDescription>
          </DialogHeader>
          <ul className="grid gap-3">
            {upcoming.map((item) => (
              <li key={item.title}>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}

function HeaderBrand() {
  const token = getAccessToken()
  const paid = usePaidPlan()
  const [brand, setBrand] = useState<{ name: string; logoUrl: string | null }>({
    name: 'Shopfront',
    logoUrl: null,
  })

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    getMyStore(token, controller.signal)
      .then((store) => {
        if (controller.signal.aborted) return
        setBrand({
          name: paid && store.adminName.trim() ? store.adminName.trim() : 'Shopfront',
          logoUrl: paid ? store.adminLogoUrl : null,
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setBrand({ name: 'Shopfront', logoUrl: null })
      })
    return () => controller.abort()
  }, [paid, token])

  return (
    <SidebarMenuButton size="lg" asChild tooltip={brand.name}>
      <NavLink to="/admin" end>
        {brand.logoUrl ? (
          <img src={brand.logoUrl} alt="" className="size-8 rounded-lg object-cover" />
        ) : (
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Store />
          </div>
        )}
        <div className="grid flex-1 text-left text-sm leading-tight">
          <span className="truncate font-semibold">{brand.name}</span>
          <span className="truncate text-xs">Seller</span>
        </div>
      </NavLink>
    </SidebarMenuButton>
  )
}

function StorePlan({ planName }: { planName: string | null }) {
  const token = getAccessToken()
  const [store, setStore] = useState<{ name: string; logoUrl: string | null } | null>(null)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    getMyStore(token, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setStore({ name: value.name, logoUrl: value.logoUrl })
      })
      .catch(() => {
        if (!controller.signal.aborted) setStore(null)
      })
    return () => controller.abort()
  }, [token])

  if (!store) return null
  const plan = planName ? `${planName} plan` : 'Plan'

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" tooltip={`${store.name}, ${plan}`}>
          {store.logoUrl ? (
            <img src={store.logoUrl} alt="" className="size-8 rounded-lg object-cover" />
          ) : (
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <Store />
            </div>
          )}
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">{store.name}</span>
            <span className="truncate text-xs">{plan}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function ViewStoreItem() {
  const token = getAccessToken()
  const [slug, setSlug] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    getMyStore(token, controller.signal)
      .then((store) => {
        if (!controller.signal.aborted) setSlug(store.slug)
      })
      .catch(() => {
        if (!controller.signal.aborted) setSlug(null)
      })
    return () => controller.abort()
  }, [token])

  return (
    <SidebarMenuItem>
      {slug ? (
        <SidebarMenuButton asChild tooltip="View store">
          <a href={`/${encodeURIComponent(slug)}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink />
            <span>View store</span>
          </a>
        </SidebarMenuButton>
      ) : (
        <SidebarMenuButton tooltip="Open your store before viewing it" disabled>
          <ExternalLink />
          <span>View store</span>
        </SidebarMenuButton>
      )}
    </SidebarMenuItem>
  )
}

function SettingsMenu() {
  const settingsActive = useMatch({ path: '/admin/settings', end: false }) !== null
  const [open, setOpen] = useState(settingsActive)
  const [wasActive, setWasActive] = useState(settingsActive)
  if (settingsActive !== wasActive) {
    setWasActive(settingsActive)
    if (settingsActive) setOpen(true)
  }

  return (
    <Collapsible.Root asChild open={open} onOpenChange={setOpen} className="group/collapsible">
      <SidebarMenuItem>
        <Collapsible.Trigger asChild>
          <SidebarMenuButton tooltip="Settings" isActive={settingsActive}>
            <Settings />
            <span>Settings</span>
            <ChevronRight className="ml-auto transition-transform group-data-[collapsible=icon]:hidden group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <SidebarMenuSub>
            {settingsNav.map((item) => (
              <SettingsNavItem key={item.to} to={item.to} label={item.label} />
            ))}
          </SidebarMenuSub>
        </Collapsible.Content>
      </SidebarMenuItem>
    </Collapsible.Root>
  )
}

function SettingsNavItem({ to, label }: { to: string; label: string }) {
  const match = useMatch({ path: to, end: true })

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild isActive={match !== null}>
        <NavLink to={to}>{label}</NavLink>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}
