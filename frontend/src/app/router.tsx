import { createBrowserRouter, type RouteObject } from 'react-router'
import { adminRoute } from '@/apps/admin/routes'
import { guestRoute } from '@/apps/guest/routes'
import { storefrontRoute } from '@/apps/storefront/routes'
import { PlaceholderPage } from '@/shared/components/placeholder-page'

const notFoundRoute: RouteObject = {
  path: '*',
  element: (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center p-6">
      <PlaceholderPage
        title="Page not found"
        description="This page is not part of Shopfront."
      />
    </main>
  ),
}

export const router = createBrowserRouter([
  storefrontRoute,
  adminRoute,
  guestRoute,
  notFoundRoute,
])
