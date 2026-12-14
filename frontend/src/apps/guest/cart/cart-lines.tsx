import { lineTotal, type CartLine, useCart } from '@/apps/guest/cart/cart-state'
import { formatPkr } from '@/apps/guest/money'

export function CartLines() {
  const { lines, changeQuantity } = useCart()

  if (lines.length === 0) {
    return <p className="gs-body text-[var(--gs-muted)]">Your cart is empty.</p>
  }

  return (
    <ul className="flex flex-col gap-5">
      {lines.map((line) => (
        <li key={line.key} className="flex gap-3">
          {line.imageUrl ? (
            <img src={line.imageUrl} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
          ) : (
            <span className="size-16 shrink-0 rounded-2xl bg-[var(--gs-surface-alt)]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-['League_Spartan'] text-lg leading-tight font-bold">{line.name}</p>
            <LineDetail line={line} />
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="gs-icon-button size-8"
                  aria-label={`Remove one ${line.name}`}
                  onClick={() => changeQuantity(line.key, line.quantity - 1)}
                >
                  −
                </button>
                <span className="gs-body tabular-nums">{line.quantity}</span>
                <button
                  type="button"
                  className="gs-icon-button size-8"
                  aria-label={`Add another ${line.name}`}
                  onClick={() => changeQuantity(line.key, line.quantity + 1)}
                >
                  +
                </button>
              </div>
              <span className="gs-body text-[var(--gs-muted)]">{formatPkr(lineTotal(line))}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function LineDetail({ line }: { line: CartLine }) {
  const details = [
    line.variantName,
    ...line.choices.map((choice) =>
      Number(choice.priceAdjustment) > 0 ? `${choice.name} (${formatPkr(choice.priceAdjustment)})` : choice.name,
    ),
  ].filter(Boolean)
  if (details.length === 0) return null
  return <p className="gs-body mt-1 text-[var(--gs-muted)]">{details.join(' · ')}</p>
}
