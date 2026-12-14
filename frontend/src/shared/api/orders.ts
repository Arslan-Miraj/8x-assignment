import { apiRequest } from '@/shared/api/client'

export const orderStatuses = [
  'new',
  'preparing',
  'ready_to_pick',
  'ready_to_deliver',
  'delivered',
] as const

export type OrderStatus = (typeof orderStatuses)[number]

export function formatOrderNumber(value: string) {
  const trimmed = value.trim()
  const prefixed = trimmed.match(/^ord#(\d+)$/i)
  const digits = prefixed?.[1] ?? trimmed.match(/^\d+$/)?.[0]
  if (!digits) return trimmed
  return `ord#${digits.padStart(5, '0')}`
}

export type OrderItem = {
  id: string
  productId: string
  productName: string
  variantDescription: string | null
  unitPrice: string
  quantity: number
  subtotal: string
}

export type OrderSummary = {
  id: string
  orderNumber: string
  storeName: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  subtotal: string
  total: string
  paymentMethod: string
  paymentStatus: string
  orderType?: 'delivery' | 'pickup'
  status: OrderStatus
  rider?: { id: string; name: string; phone: string } | null
  createdAt: string
  updatedAt: string
}

export type OrderDetail = OrderSummary & {
  items: OrderItem[]
}

export type OrderList = {
  items: OrderSummary[]
  page: number
  pageSize: number
  total: number
}

export function listOrders(
  token: string,
  query: { status?: OrderStatus; page: number; pageSize?: number },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(query.page) })
  if (query.status) params.set('status', query.status)
  if (query.pageSize) params.set('pageSize', String(query.pageSize))
  return apiRequest<OrderList>(`/orders?${params.toString()}`, { token, signal })
}

export function getOrder(token: string, orderId: string, signal?: AbortSignal) {
  return apiRequest<OrderDetail>(`/orders/${orderId}`, { token, signal })
}

export type PlaceOrderInput = {
  slug: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  items: Array<{
    productId: string
    variantId: string | null
    choiceIds: string[]
    quantity: number
  }>
}

export function placeOrder(input: PlaceOrderInput) {
  return apiRequest<OrderDetail>('/public/orders', { method: 'POST', body: input })
}

export type SellerOrderInput = {
  customerName: string
  customerPhone: string
  deliveryAddress: string
  customerAddress?: string
  orderType: 'delivery' | 'pickup'
  paymentStatus: 'paid' | 'unpaid'
  items: Array<{
    productId: string
    variantId: string | null
    choiceIds: string[]
    quantity: number
  }>
}

export function createSellerOrder(token: string, body: SellerOrderInput) {
  return apiRequest<OrderDetail>('/orders', { method: 'POST', token, body })
}

export function updateOrderStatus(token: string, orderId: string, status: OrderStatus) {
  return apiRequest<OrderDetail>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  })
}

export function listAvailableRiders(token: string, signal?: AbortSignal) {
  return apiRequest<{ items: Array<{ id: string; name: string; phone: string; availability: string }> }>(
    '/orders/available-riders',
    { token, signal },
  )
}

export function assignOrderRider(token: string, orderId: string, riderId: string) {
  return apiRequest<OrderDetail>(`/orders/${orderId}/rider`, {
    method: 'PATCH',
    token,
    body: { riderId },
  })
}
