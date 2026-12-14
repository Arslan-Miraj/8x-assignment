import { Menu, ShoppingBag } from 'lucide-react'
import { NavLink } from 'react-router'
import { guestBrandStyle } from '@/apps/guest/brand-style'
import { useCart } from '@/apps/guest/cart/cart-state'
import { StoreFrame } from '@/apps/guest/layout/store-frame'
import { usePublicStore } from '@/apps/guest/public-store'
import { storeHref } from '@/apps/guest/store-paths'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

const navItems = [
  { label: 'Home', section: undefined },
  { label: 'Shop', section: 'shop' as const },
  { label: 'Collections', section: 'collections' as const },
]

export function StoreHeader({
  slug,
  minimal = false,
}: {
  slug: string
  minimal?: boolean
}) {
  const { isOpen, openCart, itemCount } = useCart()
  const store = usePublicStore()
  const storeName = store?.name || slug
  const theme = guestBrandStyle(store?.primaryColor)

  if (minimal) {
    return (
      <>
        <header className="gs-on-accent fixed inset-x-0 top-0 z-40">
          <StoreFrame className="flex h-[var(--gs-header-height)] items-center justify-center">
            <NavLink to={storeHref(slug)} end className="gs-logo flex max-w-[70%] items-center gap-2 truncate">
              {store?.logoUrl ? (
                <img src={store.logoUrl} alt="" className="size-8 shrink-0 rounded-full object-cover" />
              ) : null}
              <span className="truncate">{storeName}</span>
            </NavLink>
          </StoreFrame>
        </header>
        <div aria-hidden="true" className="h-[var(--gs-header-height)] shrink-0" />
      </>
    )
  }

  return (
    <>
      <header className="gs-on-accent fixed inset-x-0 top-0 z-40">
        <StoreFrame className="flex h-[var(--gs-header-height)] items-center gap-2 min-[810px]:grid min-[810px]:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center">
            <nav
              aria-label="Store"
              className="hidden items-center gap-6 min-[810px]:flex"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.label}
                  to={storeHref(slug, item.section)}
                  end={item.section === undefined}
                  className="gs-nav-link"
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <Sheet>
              <SheetTrigger className="gs-icon-button gs-menu-button" aria-label="Menu">
                <Menu aria-hidden="true" className="size-5" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="guest-store gs-on-accent w-full max-w-xs"
                style={theme}
              >
                <SheetHeader>
                  <SheetTitle className="gs-logo text-white">{storeName}</SheetTitle>
                </SheetHeader>
                <nav aria-label="Store" className="flex flex-col gap-5 px-4">
                  {navItems.map((item) => (
                    <SheetClose asChild key={item.label}>
                      <NavLink
                        to={storeHref(slug, item.section)}
                        end={item.section === undefined}
                        className="gs-nav-link w-fit"
                      >
                        {item.label}
                      </NavLink>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
          <NavLink
            to={storeHref(slug)}
            end
            className="gs-logo flex min-w-0 flex-1 items-center justify-center gap-2 truncate text-center min-[810px]:flex-none min-[810px]:justify-self-center"
          >
            {store?.logoUrl ? (
              <img src={store.logoUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
            ) : null}
            <span className="truncate">{storeName}</span>
          </NavLink>
          <div className="flex shrink-0 items-center justify-end">
            <button
              type="button"
              className="gs-icon-button relative"
              aria-label={itemCount > 0 ? `Cart, ${itemCount} items` : 'Cart'}
              aria-expanded={isOpen}
              onClick={openCart}
            >
              <ShoppingBag aria-hidden="true" className="size-5" />
              {itemCount > 0 ? (
                <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-white text-[0.65rem] font-bold text-[var(--gs-ink)]">
                  {itemCount}
                </span>
              ) : null}
            </button>
          </div>
        </StoreFrame>
      </header>
      <div aria-hidden="true" className="h-[var(--gs-header-height)] shrink-0" />
    </>
  )
}
