import { Link } from 'react-router'
import { CartLines } from '@/apps/guest/cart/cart-lines'
import { useCart } from '@/apps/guest/cart/cart-state'
import { guestBrandStyle } from '@/apps/guest/brand-style'
import { formatPkr } from '@/apps/guest/money'
import { usePublicStore } from '@/apps/guest/public-store'
import { storeHref } from '@/apps/guest/store-paths'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

export function CartDrawer({ slug }: { slug: string }) {
  const { lines, subtotal, isOpen, openCart, closeCart } = useCart()
  const store = usePublicStore()
  const theme = guestBrandStyle(store?.primaryColor)
  const closed = store?.isOpen === false

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (open) openCart()
        else closeCart()
      }}
    >
      <SheetContent
        side="right"
        className="guest-store flex w-screen max-w-none flex-col bg-[var(--gs-surface)] text-[var(--gs-ink)] sm:w-[440px] sm:max-w-[440px]"
        style={theme}
      >
        <SheetHeader className="px-6 pt-6">
          <SheetTitle className="gs-h2">Cart</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6">
          <CartLines />
        </div>
        <SheetFooter className="gap-4 border-t border-[var(--gs-border)] px-6 py-6">
          <div className="flex items-center justify-between">
            <span className="gs-body">Subtotal</span>
            <span className="gs-body">{lines.length === 0 ? formatPkr(0) : formatPkr(subtotal)}</span>
          </div>
          {closed ? (
            <p className="gs-body text-center">This store is closed.</p>
          ) : (
            <Link
              to={storeHref(slug, 'checkout')}
              className="gs-button w-full"
              onClick={closeCart}
            >
              Checkout
            </Link>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
