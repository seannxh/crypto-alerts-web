import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { api, ApiError, type Alert } from './api'
import AuthScreen from './AuthScreen'
import CreateAlertForm from './CreateAlertForm'
import { AlertDetail, AlertList } from './AlertList'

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

const base = { userId: 'u', direction: 'ABOVE' as const, createdAt: '2026-01-01T00:00:00Z' }
const fired: Alert = {
  ...base, id: '1', coin: 'bitcoin', targetPrice: 1, status: 'TRIGGERED',
  triggeredAt: '2026-01-01T00:01:00Z', triggeredPrice: 90000,
}
const waiting: Alert = {
  ...base, id: '2', coin: 'ethereum', targetPrice: 5000, status: 'ACTIVE',
  triggeredAt: null, triggeredPrice: null,
}

describe('alert list', () => {
  it('shows active and fired alerts, and opens one when tapped', async () => {
    const onSelect = vi.fn()
    render(<AlertList alerts={[fired, waiting]} onSelect={onSelect} />)
    expect(screen.getByText('Fired')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /ethereum/ }))
    expect(onSelect).toHaveBeenCalledWith(waiting)
  })
})

describe('current price on alerts', () => {
  it('shows the price now and the distance on an active alert, and nothing for a fired one', () => {
    render(<AlertList alerts={[fired, waiting]} onSelect={() => {}} prices={{ bitcoin: 45000, ethereum: 4000 }} />)
    expect(screen.getByText(/Now \$4,000\.00 · 25\.0% to go/)).toBeInTheDocument()
    expect(screen.queryByText(/45,000/)).not.toBeInTheDocument()
  })

  it('shows no price line when prices are not known yet', () => {
    render(<AlertList alerts={[waiting]} onSelect={() => {}} />)
    expect(screen.queryByText(/Now /)).not.toBeInTheDocument()
  })

  it('shows the price now in the details of an active alert', () => {
    render(<AlertDetail alert={waiting} onDelete={() => {}} prices={{ ethereum: 4000 }} />)
    expect(screen.getByText('Price now')).toBeInTheDocument()
    expect(screen.getByText('25.0% to go')).toBeInTheDocument()
  })
})

describe('alert details', () => {
  it('asks before deleting, and only then deletes', async () => {
    const onDelete = vi.fn()
    render(<AlertDetail alert={waiting} onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete alert' }))
    expect(onDelete).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
    expect(onDelete).toHaveBeenCalledWith('2')
  })

  it('lets the person back out of a delete', async () => {
    const onDelete = vi.fn()
    render(<AlertDetail alert={waiting} onDelete={onDelete} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete alert' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Delete alert' })).toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('shows the price a fired alert fired at', () => {
    render(<AlertDetail alert={fired} onDelete={() => {}} />)
    expect(screen.getByText('Fired at')).toBeInTheDocument()
    expect(screen.getByText(/90,000/)).toBeInTheDocument()
  })
})

describe('password field', () => {
  it('can show and hide the password', async () => {
    wrap(<AuthScreen />)
    const field = screen.getByLabelText('Password')
    expect(field).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(field).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(field).toHaveAttribute('type', 'password')
  })

  it('shows the length rule only when registering', async () => {
    wrap(<AuthScreen />)
    expect(screen.queryByText('At least 8 characters')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByText('At least 8 characters')).toBeInTheDocument()
  })
})

describe('create alert preview', () => {
  it('reads the alert back as a sentence once the input is valid', async () => {
    wrap(<CreateAlertForm />)
    // The sentence is its own element, so match it exactly (the form's legend also starts "Alert me when").
    expect(screen.queryByText('Alert me when')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Coin id'), 'Bitcoin')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '100000')
    expect(screen.getByText('Alert me when')).toBeInTheDocument()
    expect(screen.getByText('bitcoin')).toBeInTheDocument()
    expect(screen.getByText(/goes above/)).toBeInTheDocument()
  })
})
