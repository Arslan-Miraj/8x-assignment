export const accessTokenKey = 'shopfront.accessToken'

export function getAccessToken() {
  return localStorage.getItem(accessTokenKey) ?? sessionStorage.getItem(accessTokenKey)
}

export function setAccessToken(token: string) {
  localStorage.setItem(accessTokenKey, token)
  sessionStorage.removeItem(accessTokenKey)
}

export function clearAccessToken() {
  localStorage.removeItem(accessTokenKey)
  sessionStorage.removeItem(accessTokenKey)
}
