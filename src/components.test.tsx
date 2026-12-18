import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { api, ApiError, type Alert } from './api'
import AuthScreen from './AuthScreen'
import CreateAlertForm from './CreateAlertForm'
import { AlertTable } from './AlertList'

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('login form', () => {
  it("shows the server's error message", async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new ApiError(401, 'Wrong email or password.'))
    wrap(<AuthScreen />)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'password1')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.')
  })

  it('switches to the register form', async () => {
    wrap(<AuthScreen />)
    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument()
  })
})

describe('create alert form', () => {
  it('rejects a bad coin id without calling the API', async () => {
    const create = vi.spyOn(api, 'createAlert')
    wrap(<CreateAlertForm />)
    await userEvent.type(screen.getByLabelText('Coin id'), 'bit coin!')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '10')
    await userEvent.click(screen.getByRole('button', { name: 'Create alert' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/letters, digits or dashes/)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects a price of zero or text', async () => {
    const create = vi.spyOn(api, 'createAlert')
    wrap(<CreateAlertForm />)
    await userEvent.type(screen.getByLabelText('Coin id'), 'bitcoin')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Create alert' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/greater than 0/)
    expect(create).not.toHaveBeenCalled()
  })

  it('sends valid input with an idempotency key and shows API errors', async () => {
    const create = vi
      .spyOn(api, 'createAlert')
      .mockRejectedValue(new ApiError(422, 'You already have 25 active alerts.'))
    wrap(<CreateAlertForm />)
    await userEvent.type(screen.getByLabelText('Coin id'), 'Bitcoin')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '100000')
    await userEvent.click(screen.getByRole('button', { name: 'Create alert' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('25 active alerts')
    expect(create).toHaveBeenCalledWith(
      { coin: 'bitcoin', direction: 'ABOVE', targetPrice: 100000 },
      expect.any(String),
    )
  })
})

describe('alert list', () => {
  it('shows an empty state', () => {
    render(<AlertTable alerts={[]} onDelete={() => {}} />)
    expect(screen.getByText(/No alerts yet/)).toBeInTheDocument()
  })

  it('shows active and fired alerts with a delete button', async () => {
    const base = { userId: 'u', direction: 'ABOVE' as const, createdAt: '2026-01-01T00:00:00Z' }
    const alerts: Alert[] = [
      { ...base, id: '1', coin: 'bitcoin', targetPrice: 1, status: 'TRIGGERED',
        triggeredAt: '2026-01-01T00:01:00Z', triggeredPrice: 90000 },
      { ...base, id: '2', coin: 'ethereum', targetPrice: 5000, status: 'ACTIVE',
        triggeredAt: null, triggeredPrice: null },
    ]
    const onDelete = vi.fn()
    render(<AlertTable alerts={alerts} onDelete={onDelete} />)
    expect(screen.getByText('Fired')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Delete ethereum alert' }))
    expect(onDelete).toHaveBeenCalledWith('2')
  })
})
