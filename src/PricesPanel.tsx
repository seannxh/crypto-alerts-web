import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { formatPrice } from './format'

export default function PricesPanel() {
  const prices = useQuery({ queryKey: ['prices'], queryFn: api.prices, refetchInterval: 10_000 })

  if (prices.isPending) return <p className="muted">Loading prices…</p>
  if (prices.isError) return <p role="alert" className="error">{prices.error.message}</p>

  const entries = Object.entries(prices.data).sort(([a], [b]) => a.localeCompare(b))
  if (entries.length === 0) {
    return <p className="muted">No prices yet. Prices appear for coins that have an active alert.</p>
  }
  return (
    <>
      <dl className="prices">
        {entries.map(([coin, price]) => (
          <div key={coin}>
            <dt>{coin}</dt>
            <dd>{formatPrice(price)}</dd>
          </div>
        ))}
      </dl>
      <p className="muted small">Updates every 10 seconds.</p>
    </>
  )
}
