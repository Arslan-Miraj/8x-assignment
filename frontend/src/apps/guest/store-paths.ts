export function storeHref(
  slug: string,
  section?: 'shop' | 'collections' | 'checkout',
) {
  const base = `/${encodeURIComponent(slug)}`
  return section ? `${base}/${section}` : base
}

export function productHref(slug: string, productId: string) {
  return `/${encodeURIComponent(slug)}/products/${productId}`
}

export function collectionHref(slug: string, collectionSlug: string) {
  return `/${encodeURIComponent(slug)}/collections/${encodeURIComponent(collectionSlug)}`
}
