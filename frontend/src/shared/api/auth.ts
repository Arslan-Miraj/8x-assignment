import { apiRequest, type AuthSession } from '@/shared/api/client'

export function login(email: string, password: string) {
  return apiRequest<AuthSession>('/auth/login', { body: { email, password } })
}

export function registerAccount(name: string, email: string, password: string) {
  return apiRequest<AuthSession>('/auth/register', { body: { name, email, password } })
}

export function sendEmailCode(email: string) {
  return apiRequest<void>('/auth/email-code', { body: { email } })
}

export function verifyEmailCode(email: string, code: string) {
  return apiRequest<void>('/auth/email-code/verify', { body: { email, code } })
}

export function sendPasswordCode(email: string) {
  return apiRequest<void>('/auth/password-code', { body: { email } })
}

export function resetPassword(email: string, password: string) {
  return apiRequest<AuthSession>('/auth/password', { body: { email, password } })
}
