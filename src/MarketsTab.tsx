import type { UseQueryResult } from '@tanstack/react-query'
import type { Alert, Prices } from './api'
import EmptyState from './EmptyState'
import { coinColor, coinInitials, formatPrice } from './format'
import { type History, changePercent, formatPercent, trendOf } from './priceHistory'
import Sparkline from './Sparkline'

export default function MarketsTab({
  prices,
  alerts,
  history,
  onNew,
}: {
  prices: UseQueryResult<Prices, Error>
  alerts: Alert[] | undefined
  history: History
  onNew: () => void
}) {
  if (prices.isPending) {
    return (
      <div className="skeleton-stack" aria-busy="true" aria-label="Loading prices">
        <div className="skeleton skeleton-row" />
        <div className="skeleton skeleton-row" />
      </div>
    )
  }
  if (prices.isError) {
    return (
      <div className="error-card" role="alert">
        <span>{prices.error.message}</span>
        <button type="button" className="btn btn-secondary" onClick={() => prices.refetch()}>
          Try again
        </button>
      </div>
    )
  }

  const coins = Object.keys(prices.data).sort()
  if (coins.length === 0) {
    return (
      <EmptyState
        icon="trending"
        title="No markets yet"
        action={
          <button type="button" className="btn" onClick={onNew}>
            Create an alert
          </button>
        }
      >
        Prices appear here for every coin that has an active alert.
      </EmptyState>
    )
  }

  const watching = (coin: string) => (alerts ?? []).filter((a) => a.status === 'ACTIVE' && a.coin === coin).length

  return (
    <>
      <ul className="list">
        {coins.map((coin) => {
          const values = history[coin] ?? []
          const trend = trendOf(values)
          const change = changePercent(values)
          const count = watching(coin)
          return (
            <li key={coin} className="market-row">
              <span className="coin-avatar" style={{ background: coinColor(coin) }} aria-hidden="true">
                {coinInitials(coin)}
              </span>
              <span className="row-main">
                <span className="row-title cap">{coin}</span>
                <span className="row-sub" style={{ display: 'block' }}>
                  {count} {count === 1 ? 'alert' : 'alerts'}
                </span>
              </span>
              <Sparkline values={values} label={`${coin} price`} mini />
              <span className="row-end">
                <span className="row-title num">{formatPrice(prices.data[coin])}</span>
                <span className={`pill ${trend === 'flat' ? '' : trend}`}>{formatPercent(change)}</span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="faint small" style={{ textAlign: 'center' }}>
        Charts show the prices seen since you opened the app. Prices refresh every 10 seconds.
      </p>
    </>
  )
}
