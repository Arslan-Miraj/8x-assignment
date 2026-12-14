import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { CollectionCards } from '@/apps/guest/catalog'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { listPublicCollections } from '@/shared/api/collections'

export function CollectionsPage() {
  const { slug = '' } = useParams()
  const collections = useQuery({
    queryKey: ['public-collections', slug],
    queryFn: ({ signal }) => listPublicCollections(slug, signal),
    enabled: Boolean(slug),
  })

  return (
    <StoreSection>
      <h1 className="gs-h1">Collections</h1>
      <CollectionCards
        slug={slug}
        collections={collections.data?.items ?? []}
        ready={!collections.isPending}
      />
    </StoreSection>
  )
}
