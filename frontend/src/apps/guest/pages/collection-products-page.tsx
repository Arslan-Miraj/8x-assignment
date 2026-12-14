import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ProductCards } from '@/apps/guest/catalog'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { listPublicCollections } from '@/shared/api/collections'
import { listPublicProducts } from '@/shared/api/products'

export function CollectionProductsPage() {
  const { slug = '', collectionSlug = '' } = useParams()
  const collections = useQuery({
    queryKey: ['public-collections', slug],
    queryFn: ({ signal }) => listPublicCollections(slug, signal),
    enabled: Boolean(slug),
  })
  const products = useQuery({
    queryKey: ['public-products', slug],
    queryFn: ({ signal }) => listPublicProducts(slug, signal),
    enabled: Boolean(slug),
  })
  const ready = !collections.isPending && !products.isPending
  const collection = collections.data?.items.find((item) => item.slug === collectionSlug)
  const items = (products.data?.items ?? []).filter((product) => product.collectionId === collection?.id)

  return (
    <StoreSection>
      {!ready ? (
        <p className="gs-body text-[var(--gs-muted)]">Loading products.</p>
      ) : !collection ? (
        <h1 className="gs-h1">That collection is not available.</h1>
      ) : (
        <>
          <h1 className="gs-h1">{collection.name}</h1>
          <ProductCards
            slug={slug}
            products={items}
            ready
            emptyLabel="No products in this collection yet."
          />
        </>
      )}
    </StoreSection>
  )
}
