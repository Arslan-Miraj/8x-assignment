import { useEffect, useState } from 'react'
import { Outlet, useMatch, useParams } from 'react-router'
import { CartDrawer } from '@/apps/guest/cart/cart-drawer'
import { CartProvider } from '@/apps/guest/cart/cart-context'
import { StoreFooter } from '@/apps/guest/layout/store-footer'
import { StoreHeader } from '@/apps/guest/layout/store-header'
import { PublicStoreProvider } from '@/apps/guest/public-store'
import { guestBrandStyle } from '@/apps/guest/brand-style'
import { getPublicStore, type PublicStore } from '@/shared/api/stores'
import '@/apps/guest/guest.css'

export function StoreLayout() {
  const { slug = '' } = useParams()
  const checkout = useMatch('/:slug/checkout')
  const [seenSlug, setSeenSlug] = useState(slug)
  const [store, setStore] = useState<PublicStore | null>(() => readGuestStore(slug))
  const [pending, setPending] = useState(() => readGuestStore(slug) === null)

  if (slug !== seenSlug) {
    const remembered = readGuestStore(slug)
    setSeenSlug(slug)
    setStore(remembered)
    setPending(remembered === null)
  }

  useEffect(() => {
    if (!store?.faviconUrl) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    const previous = link.href
    link.href = store.faviconUrl
    return () => {
      link.href = previous
    }
  }, [store?.faviconUrl])

  useEffect(() => {
    const remembered = readGuestStore(slug)
    setStore(remembered)
    setPending(remembered === null)
    const controller = new AbortController()
    getPublicStore(slug, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return
        writeGuestStore(slug, value)
        setStore(value)
        setPending(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        if (!remembered) setStore(null)
        setPending(false)
      })
    return () => controller.abort()
  }, [slug])

  if (pending && !store) {
    return <div className="min-h-svh bg-white" />
  }

  return (
    <CartProvider slug={slug}>
      <PublicStoreProvider store={store}>
      <div
        className="guest-store flex min-h-svh flex-col bg-[var(--gs-paper)]"
        style={guestBrandStyle(store?.primaryColor)}
      >
        <StoreHeader slug={slug} minimal={Boolean(checkout)} />
        {store?.isOpen === false ? (
          <p className="gs-closed" role="status">
            This store is closed.
          </p>
        ) : null}
        <main className="flex-1">
          <Outlet />
        </main>
        <StoreFooter slug={slug} />
        <CartDrawer slug={slug} />
      </div>
      </PublicStoreProvider>
    </CartProvider>
  )
}

function guestStoreKey(slug: string) {
  return `shopfront.guest-store.${slug}`
}

function readGuestStore(slug: string): PublicStore | null {
  if (!slug) return null
  try {
    const raw = sessionStorage.getItem(guestStoreKey(slug))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRememberedStore(parsed, slug)) return null
    return parsed
  } catch {
    return null
  }
}

function writeGuestStore(slug: string, store: PublicStore) {
  try {
    sessionStorage.setItem(guestStoreKey(slug), JSON.stringify(store))
  } catch {
    // The tab can still load the color from the request.
  }
}

function isRememberedStore(value: unknown, slug: string): value is PublicStore {
  if (!value || typeof value !== 'object') return false
  const store = value as PublicStore
  if (store.slug !== slug || typeof store.name !== 'string') return false
  if (store.primaryColor != null && !/^#[0-9a-fA-F]{6}$/.test(store.primaryColor)) return false
  return true
}

