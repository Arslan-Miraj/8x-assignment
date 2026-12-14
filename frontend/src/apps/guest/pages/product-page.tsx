import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { AddToCartButton } from '@/apps/guest/cart/add-to-cart'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { formatPkr } from '@/apps/guest/money'
import { getPublicProduct } from '@/shared/api/products'

export function ProductPage() {
  const { slug = '', productId = '' } = useParams()
  const product = useQuery({
    queryKey: ['public-product', productId],
    queryFn: ({ signal }) => getPublicProduct(productId, signal),
    enabled: Boolean(productId),
  })
  const item = product.data
  const missing =
    product.isError || (item !== undefined && item.storeSlug !== slug)

  return (
    <StoreSection>
      {product.isPending ? (
        <p className="gs-body text-[var(--gs-muted)]">Loading this product.</p>
      ) : missing || !item ? (
        <h1 className="gs-h1">This product is not available yet.</h1>
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt="" className="w-full rounded-[32px] object-cover" />
          ) : (
            <div className="min-h-[420px] rounded-[32px] bg-[var(--gs-surface-alt)] lg:min-h-[640px]" />
          )}
          <div>
            <h1 className="gs-h1">{item.name}</h1>
            <p className="gs-body mt-4 text-[var(--gs-muted)]">{formatPkr(item.price)}</p>
            <AddToCartButton product={item} />
            {item.description ? (
              <p className="gs-body mt-6 max-w-[var(--gs-text-width)]">{item.description}</p>
            ) : null}
            {item.variants.length > 0 ? (
              <ul className="mt-8 grid gap-3">
                {item.variants.map((variant) => (
                  <li key={variant.id} className="flex items-baseline justify-between gap-4">
                    <span className="gs-body">{variant.name}</span>
                    <span className="gs-body text-[var(--gs-muted)]">{formatPkr(variant.price)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {item.groups.length > 0 ? (
              <div className="mt-8 grid gap-6">
                {item.groups.map((group) => (
                  <div key={group.id}>
                    <h2 className="gs-body font-bold">{group.name}</h2>
                    <ul className="mt-2 grid gap-1">
                      {group.choices.map((choice) => (
                        <li key={choice.id} className="gs-body text-[var(--gs-muted)]">
                          {choice.name}
                          {Number(choice.priceAdjustment) > 0
                            ? ` · ${formatPkr(choice.priceAdjustment)}`
                            : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </StoreSection>
  )
}
