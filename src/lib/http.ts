const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS', 'TRACE']
const DEFAULT_TIMEOUT_MS = 10000
const DEFAULT_RETRY_DELAY_MS = 200

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

let csrfToken: string | null = null
let csrfFetching: Promise<string | null> | null = null

class ApiError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type ApiFetchOptions = {
  method?: string
  body?: unknown
  headers?: HeadersInit
  retries?: number
  timeoutMs?: number
  csrf?: boolean
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function shouldAttachCsrf(method: string) {
  return !SAFE_METHODS.includes(method.toUpperCase())
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  if (!timeoutMs || timeoutMs <= 0) {
    return fetch(url, { ...init, credentials: 'include' })
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'include'
    })
  } finally {
    clearTimeout(timeout)
  }
}

async function ensureCsrfToken(): Promise<string | null> {
  if (csrfToken) return csrfToken
  if (csrfFetching) return csrfFetching

  const url = `${API_BASE_URL}/api/csrf-token`
  csrfFetching = fetchWithTimeout(url, { method: 'GET' }, DEFAULT_TIMEOUT_MS)
    .then(async (res) => {
      if (!res.ok) return null
      const data = await res.json().catch(() => null)
      return typeof data?.token === 'string' ? data.token : null
    })
    .catch(() => null)
    .finally(() => {
      csrfFetching = null
    })

  csrfToken = await csrfFetching
  return csrfToken
}

function resolveUrl(path: string) {
  if (/^https?:/i.test(path)) return path
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function invalidateCsrfToken() {
  csrfToken = null
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    headers,
    retries = 1,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    csrf = true
  } = options
  const upperMethod = method.toUpperCase()
  const baseHeaders = new Headers(headers ?? {})
  const url = resolveUrl(path)

  let attempt = 0
  let lastError: unknown = null

  while (attempt <= retries) {
    try {
      const requestHeaders = new Headers(baseHeaders)
      let payload: BodyInit | undefined

      if (body instanceof FormData || body instanceof URLSearchParams) {
        payload = body
      } else if (body !== undefined && body !== null && upperMethod !== 'GET') {
        requestHeaders.set('Content-Type', 'application/json')
        payload = JSON.stringify(body)
      }

      if (csrf && shouldAttachCsrf(upperMethod)) {
        const token = await ensureCsrfToken()
        if (token) {
          requestHeaders.set('X-CSRF-Token', token)
        }
      }

      const response = await fetchWithTimeout(
        url,
        { method: upperMethod, headers: requestHeaders, body: payload },
        timeoutMs
      )

      const hasBody = response.status !== 204 && response.status !== 205
      const contentType = response.headers.get('content-type') || ''
      const isJson = hasBody && contentType.includes('application/json')
      const data = hasBody
        ? isJson
          ? await response.json().catch(() => ({}))
          : await response.text()
        : null

      if (!response.ok) {
        const dataObj =
          typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null
        const errorMessage = typeof dataObj?.error === 'string' ? dataObj.error : null
        const hasCsrfCode = typeof dataObj?.code === 'string' && dataObj.code === 'EBADCSRFTOKEN'
        const isCsrfError =
          response.status === 403 &&
          csrf &&
          shouldAttachCsrf(upperMethod) &&
          (hasCsrfCode || errorMessage?.toLowerCase().includes('sessão inválida'))

        if (isCsrfError) {
          invalidateCsrfToken()
          if (attempt < retries) {
            attempt += 1
            await sleep(DEFAULT_RETRY_DELAY_MS * attempt)
            continue
          }
        }
        const message = errorMessage ?? (response.statusText || 'Erro na API')
        throw new ApiError(message, response.status, data)
      }

      return (data as T) ?? (null as T)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      lastError = error
      if (attempt >= retries) {
        throw error
      }
      attempt += 1
      await sleep(DEFAULT_RETRY_DELAY_MS * attempt)
    }
  }

  throw lastError ?? new Error('Falha na requisição')
}

export { ApiError }

// Convenience wrapper for common HTTP methods
export const http = {
  get: <T = unknown>(path: string, options?: Omit<ApiFetchOptions, 'method'>) =>
    apiFetch<T>(path, { ...options, method: 'GET' }),

  post: <T = unknown>(path: string, body?: unknown, options?: Omit<ApiFetchOptions, 'method' | 'body'>) =>
    apiFetch<T>(path, { ...options, method: 'POST', body }),

  put: <T = unknown>(path: string, body?: unknown, options?: Omit<ApiFetchOptions, 'method' | 'body'>) =>
    apiFetch<T>(path, { ...options, method: 'PUT', body }),

  delete: <T = unknown>(path: string, options?: Omit<ApiFetchOptions, 'method'>) =>
    apiFetch<T>(path, { ...options, method: 'DELETE' }),

  patch: <T = unknown>(path: string, body?: unknown, options?: Omit<ApiFetchOptions, 'method' | 'body'>) =>
    apiFetch<T>(path, { ...options, method: 'PATCH', body })
}
