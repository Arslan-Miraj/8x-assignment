import { clearAccessToken } from '@/shared/api/session'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/$/, '')

export type AuthUser = {
  id: string
  name: string
  email: string
  createdAt: string
  updatedAt: string
}

export type AuthSession = {
  accessToken: string
  expiresIn: number
  user: AuthUser
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiRequestOptions = {
  method?: string
  body?: unknown
  token?: string | null
  signal?: AbortSignal
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }

  const response = await fetch(`${API_BASE_URL}${normalizePath(path)}`, {
    method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && options.token) {
      endExpiredSession()
    }
    throw new ApiError(readErrorMessage(payload, response.statusText), response.status)
  }

  return payload as T
}

export async function apiUpload<T>(path: string, file: File): Promise<T> {
  const body = new FormData()
  body.set('file', file)
  const headers = new Headers({ Accept: 'application/json' })

  const response = await fetch(`${API_BASE_URL}${normalizePath(path)}`, {
    method: 'POST',
    headers,
    body,
  })

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(readErrorMessage(payload, response.statusText), response.status)
  }

  return payload as T
}

function endExpiredSession() {
  clearAccessToken()
  if (window.location.pathname.startsWith('/admin/login')) return
  window.location.assign('/admin/login')
}

function normalizePath(path: string) {
  return path.startsWith('/') ? path : `/${path}`
}

function readErrorMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback || 'Request failed'
  }

  const message = payload.message
  if (typeof message === 'string' && message.length > 0) {
    return message
  }
  if (Array.isArray(message)) {
    const parts = message.filter((item) => typeof item === 'string')
    if (parts.length > 0) return parts.join(', ')
  }

  return fallback || 'Request failed'
}
