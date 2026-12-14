import { useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { CollectionCards, ProductCards } from '@/apps/guest/catalog'
import beanieFries from '@/apps/guest/characters/beanie-fries.webp'
import bucketBurger from '@/apps/guest/characters/bucket-burger.webp'
import bunShake from '@/apps/guest/characters/bun-shake.webp'
import capBurger from '@/apps/guest/characters/cap-burger.webp'
import curlsFries from '@/apps/guest/characters/curls-fries.webp'
import kidBurger from '@/apps/guest/characters/kid-burger.webp'
import mustacheShake from '@/apps/guest/characters/mustache-shake.webp'
import { BrandStory } from '@/apps/guest/brand-story'
import { StoreFrame, StoreSection } from '@/apps/guest/layout/store-frame'
import { usePublicStore } from '@/apps/guest/public-store'
import { listPublicCollections } from '@/shared/api/collections'
import { listPublicProducts } from '@/shared/api/products'

const heroCharacters = [
  { src: kidBurger, alt: 'Illustrated kid eating a burger', wideOnly: true },
  { src: bunShake, alt: 'Illustrated guest drinking a shake', wideOnly: false },
  { src: beanieFries, alt: 'Illustrated guest eating fries', wideOnly: false },
  { src: capBurger, alt: 'Illustrated guest eating a burger', wideOnly: true },
  { src: mustacheShake, alt: 'Illustrated guest drinking a shake', wideOnly: false },
  { src: curlsFries, alt: 'Illustrated guest eating fries', wideOnly: false },
  { src: bucketBurger, alt: 'Illustrated guest eating a burger', wideOnly: true },
]

export function HomePage() {
  const { slug = '' } = useParams()
  const store = usePublicStore()
  const heading = store?.heroHeading.trim() || store?.name || slug
  const subtext = store?.heroSubtext.trim() ?? ''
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

  return (
    <>
      <section className="gs-on-accent flex min-h-[calc(100svh-var(--gs-header-height))] flex-col">
        <StoreFrame className="flex flex-1 flex-col justify-center py-16">
          <h1 className="gs-display-xl max-w-[12ch]">{heading}</h1>
          {subtext ? <p className="gs-body-large mt-6 max-w-[var(--gs-text-width)]">{subtext}</p> : null}
        </StoreFrame>
        <div className="flex items-end justify-center gap-1 overflow-hidden">
          {heroCharacters.map((character) => (
            <img
              key={character.src}
              src={character.src}
              alt={character.alt}
              className={
                character.wideOnly
                  ? 'hidden h-44 w-auto shrink-0 object-contain object-bottom min-[810px]:block min-[810px]:h-56 lg:h-72'
                  : 'h-40 w-auto shrink-0 object-contain object-bottom min-[810px]:h-56 lg:h-72'
              }
            />
          ))}
        </div>
      </section>
      <StoreSection>
        <h2 className="gs-h2">Featured</h2>
        <ProductCards
          slug={slug}
          products={(products.data?.items ?? []).filter((product) => product.featured)}
          ready={!products.isPending}
          emptyLabel="No featured products yet."
        />
      </StoreSection>
      <StoreSection>
        <h2 className="gs-h2">Collections</h2>
        <CollectionCards
          slug={slug}
          collections={collections.data?.items ?? []}
          ready={!collections.isPending}
        />
      </StoreSection>
      <BrandStory source={store?.brandStory ?? ''} />
    </>
  )
}
