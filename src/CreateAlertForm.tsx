import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Direction } from './api'

const COIN_PATTERN = /^[A-Za-z0-9-]{1,50}$/

/** Returns an error message, or null when the input is fine. */
export function validate(coin: string, price: string): string | null {
  if (!COIN_PATTERN.test(coin.trim())) {
    return 'Coin must be 1 to 50 letters, digits or dashes, like bitcoin or shiba-inu.'
  }
  const n = Number(price)
  if (price.trim() === '' || !Number.isFinite(n) || n <= 0) {
    return 'Target price must be a number greater than 0.'
  }
  return null
}

export default function CreateAlertForm() {
  const queryClient = useQueryClient()
  const [coin, setCoin] = useState('')
  const [direction, setDirection] = useState<Direction>('ABOVE')
  const [price, setPrice] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  // One random key per form submission. A retry of the same input reuses it, so the
  // server can recognise it; changing the input or succeeding starts a new one.
  const keyRef = useRef(crypto.randomUUID())
  const newKey = () => (keyRef.current = crypto.randomUUID())

  const create = useMutation({
    mutationFn: () =>
      api.createAlert(
        { coin: coin.trim().toLowerCase(), direction, targetPrice: Number(price) },
        keyRef.current,
      ),
    onSuccess: () => {
      setCoin('')
      setPrice('')
      newKey()
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const error = validate(coin, price)
    setProblem(error)
    if (!error) create.mutate()
  }

  function edit<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v)
      newKey()
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <label>
        Coin id
        <input
          value={coin}
          onChange={(e) => edit(setCoin)(e.target.value)}
          placeholder="bitcoin"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <label>
        Direction
        <select value={direction} onChange={(e) => edit(setDirection)(e.target.value as Direction)}>
          <option value="ABOVE">Goes above</option>
          <option value="BELOW">Falls below</option>
        </select>
      </label>
      <label>
        Target price (USD)
        <input
          value={price}
          onChange={(e) => edit(setPrice)(e.target.value)}
          inputMode="decimal"
          placeholder="100000"
          autoComplete="off"
        />
      </label>
      {(problem || create.isError) && (
        <p role="alert" className="error">
          {problem ?? create.error?.message}
        </p>
      )}
      <button type="submit" disabled={create.isPending}>
        {create.isPending ? 'Creating…' : 'Create alert'}
      </button>
    </form>
  )
}
