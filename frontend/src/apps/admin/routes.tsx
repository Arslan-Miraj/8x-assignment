import { Navigate, type RouteObject } from 'react-router'
import { DashboardLayout } from '@/apps/admin/layout/dashboard-layout'
import { ProGate } from '@/apps/admin/layout/pro-gate'
import { CollectionsPage } from '@/apps/admin/pages/collections-page'
import { SalesAnalyticsPage } from '@/apps/admin/pages/sales-analytics-page'
import { CustomersPage } from '@/apps/admin/pages/customers-page'
import { DashboardPage } from '@/apps/admin/pages/dashboard-page'
import { LoginPage } from '@/apps/admin/pages/login-page'
import { OrdersPage } from '@/apps/admin/pages/orders-page'
import { PosPage } from '@/apps/admin/pages/pos-page'
import { ProductsPage } from '@/apps/admin/pages/products-page'
import { RegisterPage } from '@/apps/admin/pages/register-page'
import { RidersPage } from '@/apps/admin/pages/riders-page'
import { StorePage } from '@/apps/admin/pages/store-page'
import { SubscriptionsPage } from '@/apps/admin/pages/subscriptions-page'
import { PlaceholderPage } from '@/shared/components/placeholder-page'

export const adminRoute: RouteObject = {
  path: '/admin',
  children: [
    { path: 'register', element: <RegisterPage /> },
    { path: 'login', element: <LoginPage /> },
    {
      element: <DashboardLayout />,
      children: [
        { index: true, element: <DashboardPage /> },
        { path: 'menu', element: <Navigate to="/admin/products" replace /> },
        { path: 'collections', element: <CollectionsPage /> },
        { path: 'products', element: <ProductsPage /> },
        { path: 'orders', element: <OrdersPage /> },
        { path: 'pos', element: <PosPage /> },
        {
          path: 'analytics',
          element: (
            <ProGate title="Sales analytics" description="Sales analytics is included in Pro.">
              <SalesAnalyticsPage />
            </ProGate>
          ),
        },
        {
          path: 'customers',
          element: (
            <ProGate title="Customers" description="Customer management is included in Pro.">
              <CustomersPage />
            </ProGate>
          ),
        },
        { path: 'subscriptions', element: <SubscriptionsPage /> },
        {
          path: 'riders',
          element: (
            <ProGate title="Riders management" description="Rider management is included in Pro.">
              <RidersPage />
            </ProGate>
          ),
        },
        { path: 'store', element: <Navigate to="/admin/settings/store" replace /> },
        { path: 'plan', element: <Navigate to="/admin/subscriptions" replace /> },
        { path: 'settings/store', element: <StorePage /> },
        {
          path: '*',
          element: (
            <PlaceholderPage
              title="Page not found"
              description="This page is not part of the seller dashboard."
            />
          ),
        },
      ],
    },
  ],
}
