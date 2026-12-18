import { useId, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Direction } from './api'
import { formatPrice } from './format'
import { tap } from './haptics'
import { Icon } from './icons'
import { useToast } from './toast'

const COIN_PATTERN = /^[A-Za-z0-9-]{1,50}$/

// Ids the price source knows well. Any other id is still allowed.
const SUGGESTIONS = ['bitcoin', 'ethereum', 'solana', 'dogecoin', 'cardano', 'ripple', 'litecoin', 'chainlink', 'shiba-inu', 'pepe']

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

export default function CreateAlertForm({ onCreated }: { onCreated?: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const ids = useId()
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
      toast(`Alert set for ${coin.trim().toLowerCase()}`)
      tap()
      setCoin('')
      setPrice('')
      newKey()
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
      onCreated?.()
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

  // A live sentence, so the person can check the alert says what they mean before saving it.
  const ready = validate(coin, price) === null
  const preview = ready ? (
    <p className="preview" aria-live="polite">
      <span className="faint">Alert me when </span>
      <strong>{coin.trim().toLowerCase()}</strong>
      <span className="faint"> {direction === 'ABOVE' ? 'goes above' : 'falls below'} </span>
      <strong>{formatPrice(Number(price))}</strong>
    </p>
  ) : null

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor={`${ids}-coin`}>Coin id</label>
        <input
          id={`${ids}-coin`}
          className="input"
          list={`${ids}-coins`}
          value={coin}
          onChange={(e) => edit(setCoin)(e.target.value)}
          placeholder="bitcoin"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <datalist id={`${ids}-coins`}>
          {SUGGESTIONS.map((id) => (
            <option key={id} value={id} />
          ))}
        </datalist>
      </div>

      <fieldset className="field">
        <legend>Alert me when the price</legend>
        <div className="segmented">
          <label>
            <input
              type="radio"
              name={`${ids}-direction`}
              checked={direction === 'ABOVE'}
              onChange={() => edit(setDirection)('ABOVE')}
            />
            <Icon name="arrowUp" size={16} />
            Goes above
          </label>
          <label>
            <input
              type="radio"
              name={`${ids}-direction`}
              checked={direction === 'BELOW'}
              onChange={() => edit(setDirection)('BELOW')}
            />
            <Icon name="arrowDown" size={16} />
            Falls below
          </label>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${ids}-price`}>Target price (USD)</label>
        <input
          id={`${ids}-price`}
          className="input num"
          value={price}
          onChange={(e) => edit(setPrice)(e.target.value)}
          inputMode="decimal"
          placeholder="100000"
          autoComplete="off"
        />
      </div>

      {preview}

      {(problem || create.isError) && (
        <p role="alert" className="form-error">
          <Icon name="alert" size={20} />
          <span>{problem ?? create.error?.message}</span>
        </p>
      )}

      <button type="submit" className="btn btn-block" disabled={create.isPending}>
        {create.isPending && <span className="spinner" aria-hidden="true" />}
        {create.isPending ? 'Creating…' : 'Create alert'}
      </button>
    </form>
  )
}
