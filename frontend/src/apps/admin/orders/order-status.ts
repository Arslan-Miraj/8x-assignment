import type { OrderStatus } from '@/shared/api/orders'

export const orderStatusLabels: Record<OrderStatus, string> = {
  new: 'New',
  preparing: 'Preparing',
  ready_to_pick: 'Ready to pick',
  ready_to_deliver: 'Ready to deliver',
  delivered: 'Delivered',
}

export const orderStatusClass: Record<OrderStatus, string> = {
  new: 'bg-sky-100 text-sky-950',
  preparing: 'bg-violet-100 text-violet-950',
  ready_to_pick: 'bg-emerald-100 text-emerald-950',
  ready_to_deliver: 'bg-amber-100 text-amber-950',
  delivered: 'bg-slate-200 text-slate-800',
}
