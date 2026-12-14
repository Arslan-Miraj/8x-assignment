import { Check } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { readPlacedOrder } from '@/apps/guest/placed-order'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { formatPkr } from '@/apps/guest/money'
import { storeHref } from '@/apps/guest/store-paths'
import { formatOrderNumber } from '@/shared/api/orders'

export function ConfirmationPage() {
  const { slug = '', orderNumber = '' } = useParams()
  const order = readPlacedOrder(slug, orderNumber)

  return (
    <StoreSection>
      <div className="gs-cart-panel">
        <div className="flex size-14 items-center justify-center rounded-full bg-[var(--gs-accent-soft)] text-[var(--gs-success)]">
          <Check aria-hidden="true" className="size-6" />
        </div>
        <h1 className="gs-h1">Order placed</h1>
        {order ? (
          <>
            <p className="gs-body">
              Order <span className="font-['League_Spartan'] font-bold">{formatOrderNumber(order.orderNumber)}</span> is with the store.
              Pay {formatPkr(order.total)} when it arrives.
            </p>
            <ul className="gs-checkout-lines">
              {order.items.map((item) => (
                <li key={item.id} className="gs-checkout-line">
                  <div className="min-w-0">
                    <p className="gs-checkout-line-name">{item.productName}</p>
                    <p className="gs-checkout-meta">
                      {item.variantDescription ? `${item.variantDescription} · ` : ''}× {item.quantity}
                    </p>
                  </div>
                  <p className="gs-checkout-price">{formatPkr(item.subtotal)}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="gs-body text-[var(--gs-muted)]">This order is not on this device.</p>
        )}
        <Link to={storeHref(slug)} className="gs-button w-full">
          Return to store
        </Link>
      </div>
    </StoreSection>
  )
}
