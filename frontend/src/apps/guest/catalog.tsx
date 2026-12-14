import { Link } from 'react-router'
import type { Collection } from '@/shared/api/collections'
import type { PublicProduct } from '@/shared/api/products'
import { AddToCartButton } from '@/apps/guest/cart/add-to-cart'
import { formatPkr } from '@/apps/guest/money'
import { collectionHref, productHref } from '@/apps/guest/store-paths'

export function ProductCards({
  slug,
  products,
  ready,
  emptyLabel = 'No products yet.',
}: {
  slug: string
  products: PublicProduct[]
  ready: boolean
  emptyLabel?: string
}) {
  if (!ready) {
    return <p className="gs-body mt-10 text-[var(--gs-muted)]">Loading products.</p>
  }
  if (products.length === 0) {
    return <p className="gs-body mt-10 text-[var(--gs-muted)]">{emptyLabel}</p>
  }

  return (
    <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product) => (
        <article key={product.id} className="group">
          <div className="relative">
            <Link to={productHref(slug, product.id)} className="block">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt=""
                  className="aspect-[3/2] w-full rounded-[32px] object-cover"
                />
              ) : (
                <div className="aspect-[3/2] w-full rounded-[32px] bg-[var(--gs-surface-alt)]" />
              )}
            </Link>
            <AddToCartButton product={product} hover />
          </div>
          <Link to={productHref(slug, product.id)} className="mt-3 flex items-baseline justify-between gap-2">
            <h3 className="font-['League_Spartan'] text-[1.05rem] leading-tight font-bold">
              {product.name}
            </h3>
            <p className="gs-body shrink-0 text-[var(--gs-muted)]">{formatPkr(product.price)}</p>
          </Link>
        </article>
      ))}
    </div>
  )
}

export function CollectionCards({
  slug,
  collections,
  ready,
}: {
  slug: string
  collections: Collection[]
  ready: boolean
}) {
  if (!ready) {
    return <p className="gs-body mt-10 text-[var(--gs-muted)]">Loading collections.</p>
  }
  if (collections.length === 0) {
    return <p className="gs-body mt-10 text-[var(--gs-muted)]">No collections yet.</p>
  }

  return (
    <div className="mt-10 grid grid-cols-3 gap-3 lg:gap-6">
      {collections.map((collection) => (
        <Link key={collection.id} to={collectionHref(slug, collection.slug)} className="group block">
          {collection.imageUrl ? (
            <img
              src={collection.imageUrl}
              alt=""
              className="aspect-[4/5] w-full rounded-[32px] object-cover md:aspect-[3/4]"
            />
          ) : (
            <div className="aspect-[4/5] w-full rounded-[32px] bg-[var(--gs-surface-alt)] md:aspect-[3/4]" />
          )}
          <h3 className="gs-h2 mt-4">{collection.name}</h3>
        </Link>
      ))}
    </div>
  )
}
