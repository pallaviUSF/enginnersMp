export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'
).replace(/\/+$/, '')

export function apiUrl(endpoint = '') {
  if (/^https?:\/\//i.test(endpoint)) return endpoint
  const path = endpoint.replace(/^\/+/, '')
  return path ? `${API_BASE_URL}/${path}` : API_BASE_URL
}

export function resolveApiAssetUrl(value) {
  if (!value) return ''
  if (/^(?:https?:)?\/\//i.test(value)) return value
  const apiOrigin = new URL(API_BASE_URL, window.location.origin).origin
  return new URL(value, `${apiOrigin}/`).toString()
}

export const AUTH_API_URL = apiUrl('auth')
export const PROJECTS_API_URL = apiUrl('projects')

const TOKEN_KEY = 'engineer_auth_token'
const AUTH_CHANGE_EVENT = 'engineer-auth-change'
export const PROFILE_UPDATED_EVENT = 'engineer-profile-updated'

function requestBodyHeaders(body) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  return body && !isFormData ? { 'content-type': 'application/json' } : {}
}

export function notifyProfileUpdated(profile) {
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: profile }))
}

export function getAuthToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function saveAuthToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token)
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export function clearAuthToken() {
  sessionStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export function subscribeToAuthChanges(listener) {
  window.addEventListener(AUTH_CHANGE_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

export async function parseApiResponse(response) {
  const body = await response.text()
  let result = {}

  if (body.trim()) {
    try {
      result = JSON.parse(body)
    } catch {
      throw new Error(
        `The API returned an invalid response (HTTP ${response.status}). Check that the backend is running and its URL is correct.`,
      )
    }
  } else if (!response.ok) {
    throw new Error(
      `The API returned an empty response (HTTP ${response.status}). Check that the backend is running and VITE_API_BASE_URL is correct.`,
    )
  }

  return result
}

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken()
  const url = apiUrl(endpoint)
  const response = await fetch(url, {
    ...options,
    headers: {
      ...requestBodyHeaders(options.body),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const result = await parseApiResponse(response)
  if (!response.ok) {
    if (response.status === 401) clearAuthToken()
    const fallback = bodyMessage(response, result)
    const requestError = new Error(result.message || result.error || fallback)
    requestError.errors = Array.isArray(result.errors) ? result.errors : []
    throw requestError
  }
  return result
}

export async function publicApiRequest(endpoint, options = {}) {
  const response = await fetch(apiUrl(endpoint), {
    ...options,
    headers: {
      ...requestBodyHeaders(options.body),
      ...options.headers,
    },
  })
  const result = await parseApiResponse(response)
  if (!response.ok) {
    const fallback = bodyMessage(response, result)
    const requestError = new Error(result.message || result.error || fallback)
    requestError.errors = Array.isArray(result.errors) ? result.errors : []
    throw requestError
  }
  return result
}

export async function authRequest(path, options = {}) {
  const token = getAuthToken()
  const authPath = path.startsWith('/') ? `auth${path}` : `auth/${path}`
  const response = await fetch(apiUrl(authPath), {
    ...options,
    headers: {
      ...requestBodyHeaders(options.body),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const result = await parseApiResponse(response)
  if (!response.ok) {
    if (response.status === 401) clearAuthToken()
    const fallback = bodyMessage(response, result)
    const requestError = new Error(result.message || result.error || fallback)
    requestError.errors = Array.isArray(result.errors) ? result.errors : []
    throw requestError
  }

  // Handle standardized data wrapper if present
  if (result && typeof result === 'object' && result.data && typeof result.data === 'object' && result.data.profile) {
    return {
      ...result.data.profile,
      token: result.data.token || result.token,
      ...result.data,
      ...result,
    }
  }

  return result
}

function bodyMessage(response, result) {
  if (result && (result.message || result.error)) return result.message || result.error
  if (response.statusText) return response.statusText
  return `The request failed (HTTP ${response.status}). Check the backend service and URL.`
}
