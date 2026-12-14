import { useQueryClient } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { AppSidebar } from '@/apps/admin/layout/app-sidebar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { clearAccessToken } from '@/shared/api/session'

const titles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/collections': 'Collections',
  '/admin/products': 'Products',
  '/admin/orders': 'Orders',
  '/admin/pos': 'Point of sale',
  '/admin/analytics': 'Sales analytics',
  '/admin/customers': 'Customers',
  '/admin/subscriptions': 'Subscriptions & billing',
  '/admin/riders': 'Riders management',
  '/admin/settings/store': 'Store customization',
}

export function DashboardLayout() {
  const { pathname } = useLocation()
  const title = titles[pathname] ?? 'Shopfront'
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  function logout() {
    clearAccessToken()
    queryClient.clear()
    navigate('/admin/login', { replace: true })
  }

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to main content
      </a>
      <AppSidebar />
      <SidebarInset id="main-content" className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <h1 className="text-sm font-medium">{title}</h1>
          <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={logout}>
            <LogOut />
            Log out
          </Button>
        </header>
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
