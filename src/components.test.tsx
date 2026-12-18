import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

const COINS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
]

beforeEach(() => {
  vi.spyOn(api, 'coins').mockResolvedValue(COINS)
})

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
    await userEvent.type(screen.getByLabelText('Coin'), 'bit coin!')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '10')
    await userEvent.click(screen.getByRole('button', { name: 'Create alert' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/letters, digits or dashes/)
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects a price of zero or text', async () => {
    const create = vi.spyOn(api, 'createAlert')
    wrap(<CreateAlertForm />)
    await userEvent.type(screen.getByLabelText('Coin'), 'bitcoin')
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
    await userEvent.type(screen.getByLabelText('Coin'), 'Bitcoin')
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

describe('coin picker', () => {
  it('lists the coins from the server, narrows them as you type, and fills in the id you pick', async () => {
    wrap(<CreateAlertForm />)
    const field = screen.getByLabelText('Coin')
    await userEvent.click(field)
    expect(await screen.findByRole('option', { name: /Solana/ })).toBeInTheDocument()

    await userEvent.type(field, 'eth')
    expect(screen.getAllByRole('option')).toHaveLength(1)

    await userEvent.click(screen.getByRole('option', { name: /Ethereum/ }))
    expect(field).toHaveValue('ethereum')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByText('Ethereum (ETH)')).toBeInTheDocument()
  })

  it('works from the keyboard: arrows to move, Enter to pick, without submitting the form', async () => {
    const create = vi.spyOn(api, 'createAlert')
    wrap(<CreateAlertForm />)
    const field = screen.getByLabelText('Coin')
    await screen.findByText('Bitcoin', { exact: false }).catch(() => undefined)
    await userEvent.click(field)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(field).toHaveValue('ethereum')
    expect(create).not.toHaveBeenCalled()
  })

  it('still lets you type a coin that is not in the list', async () => {
    wrap(<CreateAlertForm />)
    await userEvent.type(screen.getByLabelText('Coin'), 'some-new-coin')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '5')
    expect(screen.getByText('some-new-coin')).toBeInTheDocument()
  })

  it('offers a short built-in list when the server list cannot be loaded', async () => {
    vi.spyOn(api, 'coins').mockRejectedValue(new ApiError(503, 'not available'))
    wrap(<CreateAlertForm />)
    await userEvent.click(screen.getByLabelText('Coin'))
    expect(await screen.findByRole('option', { name: /Bitcoin/ })).toBeInTheDocument()
  })
})

describe('create alert preview', () => {
  it('reads the alert back as a sentence once the input is valid', async () => {
    wrap(<CreateAlertForm />)
    // The sentence is its own element, so match it exactly (the form's legend also starts "Alert me when").
    expect(screen.queryByText('Alert me when')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Coin'), 'Bitcoin')
    await userEvent.type(screen.getByLabelText('Target price (USD)'), '100000')
    expect(screen.getByText('Alert me when')).toBeInTheDocument()
    expect(screen.getByText('bitcoin')).toBeInTheDocument()
    expect(screen.getByText(/goes above/)).toBeInTheDocument()
  })
})
