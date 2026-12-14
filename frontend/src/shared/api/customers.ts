import { apiRequest } from '@/shared/api/client'

export type Customer = {
  id: string
  name: string
  whatsappNumber: string
  address: string
  orderCount: number
  createdAt: string
}

export function listCustomers(token: string, signal?: AbortSignal) {
  return apiRequest<{ items: Customer[] }>('/customers', { token, signal })
}

export function createCustomer(
  token: string,
  input: { name: string; whatsappNumber: string; address: string },
) {
  return apiRequest<Customer>('/customers', { token, body: input })
}

export function updateCustomer(
  token: string,
  id: string,
  input: { name: string; whatsappNumber: string; address: string },
) {
  return apiRequest<Customer>(`/customers/${id}`, { method: 'PATCH', token, body: input })
}

export type CustomerMatch = {
  id: string
  name: string
  whatsappNumber: string
  address: string
}

export function findCustomerByPhone(token: string, phone: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ phone })
  return apiRequest<CustomerMatch>(`/customers/by-phone?${params.toString()}`, { token, signal })
}
