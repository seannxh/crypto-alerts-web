import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, onLoggedOut } from './api'

const fetchMock = vi.fn()

function json(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
}

function setCsrfCookie(value: string | null) {
  document.cookie = `XSRF-TOKEN=${value ?? ''}; path=/${value === null ? '; max-age=0' : ''}`
}

function headersOf(call: number): Headers {
  return new Headers((fetchMock.mock.calls[call][1] as RequestInit).headers)
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  setCsrfCookie(null)
  onLoggedOut(undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CSRF header', () => {
  it('is sent on POST', async () => {
    setCsrfCookie('abc123')
    fetchMock.mockResolvedValue(json(201, { id: '1', email: 'a@b.c' }))
    await api.register('a@b.c', 'password1')
    expect(headersOf(0).get('X-XSRF-TOKEN')).toBe('abc123')
  })

  it('is sent on DELETE', async () => {
    setCsrfCookie('abc123')
    fetchMock.mockResolvedValue(json(204))
    await api.deleteAlert('42')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/alerts/42')
    expect(headersOf(0).get('X-XSRF-TOKEN')).toBe('abc123')
  })

  it('is not sent on GET', async () => {
    setCsrfCookie('abc123')
    fetchMock.mockResolvedValue(json(200, []))
    await api.listAlerts()
    expect(headersOf(0).has('X-XSRF-TOKEN')).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('is fetched from /api/auth/csrf first when the cookie is missing', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url === '/api/auth/csrf') {
        setCsrfCookie('fresh-token')
        return json(204)
      }
      return json(200, { id: '1', email: 'a@b.c' })
    })
    await api.login('a@b.c', 'password1')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/csrf')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/login')
    expect(headersOf(1).get('X-XSRF-TOKEN')).toBe('fresh-token')
  })

  it('is read from the cookie on every request, never cached (login rotates it)', async () => {
    fetchMock.mockResolvedValue(json(204))
    setCsrfCookie('before-login')
    await api.deleteAlert('1')
    setCsrfCookie('after-login')
    await api.deleteAlert('2')
    expect(headersOf(0).get('X-XSRF-TOKEN')).toBe('before-login')
    expect(headersOf(1).get('X-XSRF-TOKEN')).toBe('after-login')
    // No extra /api/auth/csrf call was needed.
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('is refreshed and the request retried once after a 403', async () => {
    setCsrfCookie('old')
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url === '/api/auth/csrf') {
        setCsrfCookie('new')
        return json(204)
      }
      const token = new Headers(init.headers).get('X-XSRF-TOKEN')
      return token === 'new' ? json(204) : json(403, {})
    })
    await api.deleteAlert('1')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})

describe('requests', () => {
  it('include credentials so the session cookie travels', async () => {
    setCsrfCookie('t')
    fetchMock.mockImplementation(async () => json(200, {}))
    await api.prices()
    await api.login('a@b.c', 'password1')
    for (const call of fetchMock.mock.calls) {
      expect((call[1] as RequestInit).credentials).toBe('include')
    }
  })

  it('send the Idempotency-Key header when creating an alert', async () => {
    setCsrfCookie('t')
    fetchMock.mockResolvedValue(json(201, {}))
    await api.createAlert({ coin: 'bitcoin', direction: 'ABOVE', targetPrice: 1 }, 'key-1')
    expect(headersOf(0).get('Idempotency-Key')).toBe('key-1')
  })
})

describe('401', () => {
  it('signals "logged out" and throws', async () => {
    const loggedOut = vi.fn()
    onLoggedOut(loggedOut)
    fetchMock.mockResolvedValue(json(401, {}))
    await expect(api.listAlerts()).rejects.toMatchObject({ status: 401 })
    expect(loggedOut).toHaveBeenCalledTimes(1)
  })

  it('does not signal for a wrong password on login', async () => {
    const loggedOut = vi.fn()
    onLoggedOut(loggedOut)
    setCsrfCookie('t')
    fetchMock.mockResolvedValue(json(401, {}))
    await expect(api.login('a@b.c', 'nope')).rejects.toThrow('Wrong email or password.')
    expect(loggedOut).not.toHaveBeenCalled()
  })

  it('makes me() return null instead of raising', async () => {
    const loggedOut = vi.fn()
    onLoggedOut(loggedOut)
    fetchMock.mockResolvedValue(json(401, {}))
    expect(await api.me()).toBeNull()
    expect(loggedOut).not.toHaveBeenCalled()
  })
})

describe('error messages', () => {
  it('uses the server message when there is one', async () => {
    setCsrfCookie('t')
    fetchMock.mockResolvedValue(json(400, { message: 'coin must be letters, digits or dashes' }))
    await expect(
      api.createAlert({ coin: '!', direction: 'ABOVE', targetPrice: 1 }, 'k'),
    ).rejects.toThrow('coin must be letters, digits or dashes')
  })

  it('joins validation errors', async () => {
    setCsrfCookie('t')
    fetchMock.mockResolvedValue(
      json(400, { errors: [{ defaultMessage: 'email must be a valid address' }, 'password is required'] }),
    )
    await expect(api.register('x', '')).rejects.toThrow(
      'email must be a valid address. password is required',
    )
  })

  it('falls back to a readable sentence by status', async () => {
    setCsrfCookie('t')
    fetchMock.mockResolvedValue(json(422))
    await expect(
      api.createAlert({ coin: 'bitcoin', direction: 'ABOVE', targetPrice: 1 }, 'k'),
    ).rejects.toThrow(/refused/)
  })
})
