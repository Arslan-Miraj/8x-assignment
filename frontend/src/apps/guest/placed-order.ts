import type { OrderDetail } from '@/shared/api/orders'

export function placedOrderKey(slug: string, orderNumber: string) {
  return `shopfront.order.${slug}.${orderNumber}`
}

export function readPlacedOrder(slug: string, orderNumber: string): OrderDetail | null {
  try {
    const raw = sessionStorage.getItem(placedOrderKey(slug, orderNumber))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const order = parsed as Partial<OrderDetail>
    if (order.orderNumber !== orderNumber || !Array.isArray(order.items)) return null
    return order as OrderDetail
  } catch {
    return null
  }
}
