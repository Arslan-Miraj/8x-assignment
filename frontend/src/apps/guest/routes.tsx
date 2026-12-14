import type { RouteObject } from 'react-router'
import { StoreLayout } from '@/apps/guest/layout/store-layout'
import { CheckoutPage } from '@/apps/guest/pages/checkout-page'
import { CollectionProductsPage } from '@/apps/guest/pages/collection-products-page'
import { CollectionsPage } from '@/apps/guest/pages/collections-page'
import { ConfirmationPage } from '@/apps/guest/pages/confirmation-page'
import { HomePage } from '@/apps/guest/pages/home-page'
import { GuestNotFoundPage } from '@/apps/guest/pages/not-found-page'
import { ProductPage } from '@/apps/guest/pages/product-page'
import { ShopPage } from '@/apps/guest/pages/shop-page'

export const guestRoute: RouteObject = {
  path: '/:slug',
  element: <StoreLayout />,
  children: [
    { index: true, element: <HomePage /> },
    { path: 'shop', element: <ShopPage /> },
    { path: 'collections', element: <CollectionsPage /> },
    { path: 'collections/:collectionSlug', element: <CollectionProductsPage /> },
    { path: 'products/:productId', element: <ProductPage /> },
    { path: 'checkout', element: <CheckoutPage /> },
    { path: 'orders/:orderNumber', element: <ConfirmationPage /> },
    { path: '*', element: <GuestNotFoundPage /> },
  ],
}
