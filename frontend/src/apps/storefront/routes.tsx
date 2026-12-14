import type { RouteObject } from 'react-router'
import { LandingPage } from '@/apps/storefront/pages/landing-page'

export const storefrontRoute: RouteObject = {
  path: '/',
  element: <LandingPage />,
}
