import { apiRequest } from '@/shared/api/client'

export type Rider = {
  id: string
  name: string
  phone: string
  availability: 'available' | 'busy' | 'inactive'
  accountStatus: 'active' | 'inactive'
  createdAt: string
}

export function listRiders(token: string, signal?: AbortSignal) {
  return apiRequest<{ items: Rider[] }>('/riders', { token, signal })
}

export function createRider(token: string, input: { name: string; phone: string }) {
  return apiRequest<Rider>('/riders', { token, body: input })
}

export function updateRider(
  token: string,
  id: string,
  input: { name: string; phone: string; availability: Rider['availability'] },
) {
  return apiRequest<Rider>(`/riders/${id}`, { method: 'PATCH', token, body: input })
}
