import { useState } from 'react'
import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ProductCards } from '@/apps/guest/catalog'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { listPublicCollections } from '@/shared/api/collections'
import { listPublicProducts } from '@/shared/api/products'

export function ShopPage() {
  const { slug = '' } = useParams()
  const [collectionId, setCollectionId] = useState<string | null>(null)
  const products = useQuery({
    queryKey: ['public-products', slug],
    queryFn: ({ signal }) => listPublicProducts(slug, signal),
    enabled: Boolean(slug),
  })
  const collections = useQuery({
    queryKey: ['public-collections', slug],
    queryFn: ({ signal }) => listPublicCollections(slug, signal),
    enabled: Boolean(slug),
  })
  const items = products.data?.items ?? []
  const filters = collections.data?.items ?? []
  const visible = collectionId ? items.filter((product) => product.collectionId === collectionId) : items

  return (
    <StoreSection>
      <h1 className="gs-h1">Shop</h1>
      {filters.length > 0 ? (
        <div className="gs-pills" role="group" aria-label="Collections">
          <button
            type="button"
            className="gs-pill"
            aria-pressed={collectionId === null}
            onClick={() => setCollectionId(null)}
          >
            All
          </button>
          {filters.map((collection) => (
            <button
              key={collection.id}
              type="button"
              className="gs-pill"
              aria-pressed={collectionId === collection.id}
              onClick={() => setCollectionId(collection.id)}
            >
              {collection.name}
            </button>
          ))}
        </div>
      ) : null}
      <ProductCards
        slug={slug}
        products={visible}
        ready={!products.isPending}
        emptyLabel={collectionId ? 'No products in this collection yet.' : 'No products yet.'}
      />
    </StoreSection>
  )
}
