import type { PublicStore } from '@/shared/api/stores'

export function storeSocials(store: PublicStore | null) {
  return [
    { label: 'Instagram', href: store?.instagramUrl },
    { label: 'Facebook', href: store?.facebookUrl },
    { label: 'TikTok', href: store?.tiktokUrl },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href))
}

export function whatsappHref(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}`
}
