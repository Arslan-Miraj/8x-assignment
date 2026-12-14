import { apiRequest } from '@/shared/api/client'

export type ProductVariantRecord = {
  id: string
  name: string
  price: string
  isAvailable: boolean
  sortOrder: number
}

export type ProductChoiceRecord = {
  id: string
  name: string
  priceAdjustment: string
  isAvailable: boolean
  sortOrder: number
}

export type ProductGroupRecord = {
  id: string
  name: string
  selectionType: 'SINGLE' | 'MULTIPLE'
  isRequired: boolean
  minSelections: number
  maxSelections: number | null
  sortOrder: number
  isActive: boolean
  choices: ProductChoiceRecord[]
}

export type SellerProduct = {
  id: string
  name: string
  slug: string
  description: string
  collectionId: string | null
  isPublished: boolean
  isAvailable: boolean
  featured: boolean
  price: string
  sortOrder: number
  imageUrls: string[]
  variants: ProductVariantRecord[]
  groups: ProductGroupRecord[]
  createdAt: string
  updatedAt: string
}

export type ProductInput = {
  name: string
  description: string
  collectionId: string
  imageUrls: string[]
  isAvailable: boolean
  featured: boolean
  price: string
  variants: Array<{
    name: string
    price: string
    isAvailable: boolean
    sortOrder: number
  }>
  groups: Array<{
    name: string
    selectionType: 'SINGLE' | 'MULTIPLE'
    isRequired: boolean
    minSelections: number
    maxSelections: number | null
    sortOrder: number
    isActive: boolean
    choices: Array<{
      name: string
      priceAdjustment: string
      isAvailable: boolean
      sortOrder: number
    }>
  }>
}

export type ProductList = {
  items: SellerProduct[]
  page: number
  pageSize: number
  total: number
}

export type PublicProduct = {
  id: string
  name: string
  description: string
  collectionId: string | null
  imageUrl: string | null
  price: string
  isAvailable: boolean
  featured: boolean
  storeSlug: string
  variants: Array<{
    id: string
    name: string
    price: string
    isAvailable: boolean
  }>
  groups: Array<{
    id: string
    name: string
    selectionType: 'SINGLE' | 'MULTIPLE'
    isRequired: boolean
    minSelections: number
    maxSelections: number | null
    choices: Array<{ id: string; name: string; priceAdjustment: string }>
  }>
}

export function listProducts(
  token: string,
  query: { page: number; pageSize?: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(query.page) })
  if (query.pageSize) params.set('pageSize', String(query.pageSize))
  return apiRequest<ProductList>(`/products?${params.toString()}`, { token, signal })
}

export async function listAllProducts(token: string, signal?: AbortSignal) {
  const pageSize = 100
  const first = await listProducts(token, { page: 1, pageSize }, signal)
  if (first.items.length >= first.total) return first.items
  const items = [...first.items]
  const pageCount = Math.ceil(first.total / pageSize)
  for (let page = 2; page <= pageCount; page += 1) {
    const next = await listProducts(token, { page, pageSize }, signal)
    items.push(...next.items)
  }
  return items
}

export function createProduct(token: string, body: ProductInput) {
  return apiRequest<SellerProduct>('/products', { method: 'POST', token, body })
}

export function updateProduct(token: string, productId: string, body: ProductInput) {
  return apiRequest<SellerProduct>(`/products/${productId}`, { method: 'PATCH', token, body })
}

export function deleteProduct(token: string, productId: string) {
  return apiRequest<void>(`/products/${productId}`, { method: 'DELETE', token })
}

export function listPublicProducts(slug: string, signal?: AbortSignal) {
  return apiRequest<{ items: PublicProduct[] }>(
    `/public/stores/${encodeURIComponent(slug)}/products`,
    { signal },
  )
}

export function getPublicProduct(productId: string, signal?: AbortSignal) {
  return apiRequest<PublicProduct>(`/public/products/${productId}`, { signal })
}
