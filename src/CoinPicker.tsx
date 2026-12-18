import { useId, useState, type KeyboardEvent } from 'react'
import type { Coin } from './api'
import { filterCoins, findCoin } from './coins'

/**
 * A coin field with a list under it. Typing narrows the list to matching names and symbols, and
 * picking one fills in its id. Any other id can still be typed, because the price source knows
 * more coins than the list shows.
 */
export default function CoinPicker({
  id,
  value,
  onChange,
  coins,
}: {
  id: string
  value: string
  onChange: (id: string) => void
  coins: Coin[]
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const matches = filterCoins(coins, value)
  const showing = open && matches.length > 0
  const chosen = findCoin(coins, value)

  function choose(coin: Coin) {
    onChange(coin.id)
    setOpen(false)
    setActive(-1)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((current) => (current + step + matches.length) % matches.length)
    } else if (e.key === 'Enter' && showing && active >= 0) {
      // Pick the highlighted coin, and don't submit the form yet.
      e.preventDefault()
      choose(matches[active])
    } else if (e.key === 'Escape' && showing) {
      // Close the list only. Without this, Escape would also close the sheet around the form.
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <div className="picker">
      <input
        id={id}
        className="input"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder="Search coins, like bitcoin or SOL"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      {showing && (
        <ul className="picker-list" id={listId} role="listbox" aria-label="Coins">
          {matches.map((coin, index) => (
            <li
              key={coin.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className="picker-option"
              // Keep focus in the input, so picking a coin doesn't close the list before the click lands.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(coin)}
            >
              <span>{coin.name}</span>
              <span className="faint">{coin.symbol}</span>
            </li>
          ))}
        </ul>
      )}
      {chosen && !showing && (
        <p className="faint picker-hint">
          {chosen.name} ({chosen.symbol})
        </p>
      )}
    </div>
  )
}
