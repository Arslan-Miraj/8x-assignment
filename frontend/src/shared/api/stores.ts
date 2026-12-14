import { apiRequest } from '@/shared/api/client'

export type StoreProfile = {
  id: string
  name: string
  businessName: string
  category: string
  description: string
  slug: string
  logoUrl: string | null
  faviconUrl: string | null
  adminName: string
  adminLogoUrl: string | null
  primaryColor: string | null
  bannerUrl: string | null
  heroHeading: string
  heroSubtext: string
  brandStory: string
  whatsappNumber: string
  address: string
  operatingHours: string
  pickupAvailable: boolean
  deliveryAvailable: boolean
  instagramUrl: string | null
  facebookUrl: string | null
  tiktokUrl: string | null
  isOpen: boolean
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export type CreateStoreInput = {
  name: string
  businessName: string
  category: string
  description?: string
  logoUrl?: string
  primaryColor?: string
  slug: string
}

export function createStore(token: string, body: CreateStoreInput) {
  return apiRequest<StoreProfile>('/stores', { method: 'POST', token, body })
}

export function getMyStore(token: string, signal?: AbortSignal) {
  return apiRequest<StoreProfile>('/stores/me', { token, signal })
}

export type UpdateStoreInput = {
  name: string
  businessName: string
  category: string
  description: string
  logoUrl: string | null
  faviconUrl: string | null
  adminName: string
  adminLogoUrl: string | null
  primaryColor: string | null
  slug: string
  heroHeading: string
  heroSubtext: string
  brandStory: string
  whatsappNumber: string
  address: string
  operatingHours: string
  pickupAvailable: boolean
  deliveryAvailable: boolean
  instagramUrl: string
  facebookUrl: string
  tiktokUrl: string
  isOpen: boolean
}

export type PublicStore = {
  name: string
  slug: string
  description: string
  logoUrl: string | null
  faviconUrl: string | null
  primaryColor: string | null
  heroHeading: string
  heroSubtext: string
  brandStory: string
  whatsappNumber: string
  address: string
  operatingHours: string
  pickupAvailable: boolean
  deliveryAvailable: boolean
  instagramUrl: string | null
  facebookUrl: string | null
  tiktokUrl: string | null
  isOpen: boolean
}

export function updateStore(token: string, body: UpdateStoreInput) {
  return apiRequest<StoreProfile>('/stores/me', { method: 'PATCH', token, body })
}

export function getPublicStore(slug: string, signal?: AbortSignal) {
  return apiRequest<PublicStore>(`/public/stores/${encodeURIComponent(slug)}`, { signal })
}

export function checkStoreSlug(token: string, slug: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ slug })
  return apiRequest<{ available: boolean }>(`/stores/slug-availability?${params}`, { token, signal })
}
