import { apiRequest } from '@/shared/api/client'

export type Collection = {
  id: string
  name: string
  slug: string
  description: string | null
  imageUrl: string | null
  parentId: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type CollectionList = {
  items: Collection[]
  page: number
  pageSize: number
  total: number
}

export function listCollections(
  token: string,
  query: { page: number; pageSize?: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(query.page) })
  if (query.pageSize) params.set('pageSize', String(query.pageSize))
  return apiRequest<CollectionList>(`/collections?${params.toString()}`, { token, signal })
}

export function listPublicCollections(slug: string, signal?: AbortSignal) {
  return apiRequest<{ items: Collection[] }>(
    `/public/stores/${encodeURIComponent(slug)}/collections`,
    { signal },
  )
}

export async function listAllCollections(token: string, signal?: AbortSignal) {
  const pageSize = 100
  const first = await listCollections(token, { page: 1, pageSize }, signal)
  if (first.items.length >= first.total) return first.items
  const items = [...first.items]
  const pageCount = Math.ceil(first.total / pageSize)
  for (let page = 2; page <= pageCount; page += 1) {
    const next = await listCollections(token, { page, pageSize }, signal)
    items.push(...next.items)
  }
  return items
}

export function createCollection(token: string, input: { name: string; imageUrl?: string | null }) {
  return apiRequest<Collection>('/collections', {
    token,
    body: {
      name: input.name,
      ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    },
  })
}

export function renameCollection(
  token: string,
  collectionId: string,
  input: { name: string; imageUrl: string | null },
) {
  return apiRequest<Collection>(`/collections/${collectionId}`, {
    method: 'PATCH',
    token,
    body: input,
  })
}

export function deleteCollection(token: string, collectionId: string) {
  return apiRequest<void>(`/collections/${collectionId}`, { method: 'DELETE', token })
}
