// All talking to the backend lives here. The tricky parts are:
//  - the session cookie (HttpOnly, so we only ask the browser to send it: credentials)
//  - CSRF: POST and DELETE must carry the XSRF-TOKEN cookie value in X-XSRF-TOKEN
//  - 401 means "log in again", which we announce through onLoggedOut()

export type Account = { id: string; email: string }
export type Direction = 'ABOVE' | 'BELOW'
export type Alert = {
  id: string
  userId: string
  coin: string
  direction: Direction
  targetPrice: number
  status: 'ACTIVE' | 'TRIGGERED'
  createdAt: string
  triggeredAt: string | null
  triggeredPrice: number | null
}
export type NewAlert = { coin: string; direction: Direction; targetPrice: number }
export type Prices = Record<string, number>

/** A coin to pick for an alert. The id is what alerts use, like "bitcoin". */
export type Coin = { id: string; symbol: string; name: string }

/** Any non-2xx answer. `message` is already fit to show to the user. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

// --- "logged out" signal ---------------------------------------------------

let loggedOutListener: (() => void) | undefined

/** Register the one function to call when the server says 401 (session gone). */
export function onLoggedOut(listener: (() => void) | undefined) {
  loggedOutListener = listener
}

// --- CSRF ------------------------------------------------------------------

function readCsrfCookie(): string | undefined {
  const entry = document.cookie.split('; ').find((c) => c.startsWith(CSRF_COOKIE + '='))
  return entry ? decodeURIComponent(entry.slice(CSRF_COOKIE.length + 1)) : undefined
}

async function ensureCsrfToken(forceRefresh = false): Promise<string | undefined> {
  if (!forceRefresh) {
    const existing = readCsrfCookie()
    if (existing) return existing
  }
  // The server answers 204 and sets the XSRF-TOKEN cookie.
  await fetch('/api/auth/csrf', { credentials: 'include' })
  return readCsrfCookie()
}

// --- errors ----------------------------------------------------------------

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'The server did not accept that input. Check the email and the password length (8 to 64).',
  401: 'Please log in again.',
  403: 'The request was rejected (CSRF check). Please try again.',
  404: 'Not found.',
  409: 'That already exists, or the same request is still running.',
  422: 'The server refused this request.',
  429: 'Too many requests. Please wait a moment.',
  503: 'The service is temporarily unavailable.',
}

/** Turn an error response into one readable sentence. */
async function errorFrom(res: Response): Promise<ApiError> {
  let detail = ''
  try {
    const body = await res.json()
    const parts: string[] = []
    if (Array.isArray(body?.errors)) {
      for (const e of body.errors) {
        const text = typeof e === 'string' ? e : e?.defaultMessage ?? e?.message
        if (text) parts.push(String(text))
      }
    }
    if (parts.length === 0 && typeof body?.message === 'string') parts.push(body.message)
    if (parts.length === 0 && typeof body?.detail === 'string') parts.push(body.detail)
    detail = parts.join('. ')
  } catch {
    // Not JSON (or empty): use the fallback below.
  }
  const message =
    detail || FALLBACK_MESSAGES[res.status] || `Something went wrong (HTTP ${res.status}).`
  return new ApiError(res.status, message)
}

// --- the one request function ------------------------------------------------

type Options = {
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  headers?: Record<string, string>
  /** A 401 here is an ordinary answer (wrong password), not "session expired". */
  quiet401?: boolean
}

async function send(path: string, opts: Options, csrf: string | undefined): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (csrf) headers[CSRF_HEADER] = csrf
  return fetch(path, {
    method: opts.method ?? 'GET',
    credentials: 'include',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  })
}

async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const changes = (opts.method ?? 'GET') !== 'GET'
  let res = await send(path, opts, changes ? await ensureCsrfToken() : undefined)

  // A stale or missing token gives 403. Fetch a fresh one and try once more.
  if (changes && res.status === 403) {
    res = await send(path, opts, await ensureCsrfToken(true))
  }

  if (!res.ok) {
    if (res.status === 401 && !opts.quiet401) loggedOutListener?.()
    throw await errorFrom(res)
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

// --- endpoints -----------------------------------------------------------------

export const api = {
  register: (email: string, password: string) =>
    request<Account>('/api/auth/register', { method: 'POST', body: { email, password } }),

  async login(email: string, password: string): Promise<Account> {
    try {
      return await request<Account>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        quiet401: true,
      })
    } catch (e) {
      // The server sends 401 with no text for a wrong email or password.
      if (e instanceof ApiError && e.status === 401) throw new ApiError(401, 'Wrong email or password.')
      throw e
    }
  },

  /** The logged-in account, or null when there is no session. Never raises the signal. */
  async me(): Promise<Account | null> {
    try {
      return await request<Account>('/api/auth/me', { quiet401: true })
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null
      throw e
    }
  },

  /** After this the CSRF cookie is gone; the next POST fetches a new one on its own. */
  logout: () => request<void>('/api/auth/logout', { method: 'POST', quiet401: true }),

  listAlerts: () => request<Alert[]>('/api/alerts'),

  /** Reuse the same idempotencyKey if you retry the same form submission. */
  createAlert: (alert: NewAlert, idempotencyKey: string) =>
    request<Alert>('/api/alerts', {
      method: 'POST',
      body: alert,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  deleteAlert: (id: string) =>
    request<void>(`/api/alerts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  prices: () => request<Prices>('/api/prices'),
  coins: () => request<Coin[]>('/api/coins'),
}
