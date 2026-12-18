import type { UseQueryResult } from '@tanstack/react-query'
import type { Account, Alert, Prices } from './api'
import { AlertList } from './AlertList'
import { MAX_ACTIVE_ALERTS, summarize } from './alerts'
import EmptyState from './EmptyState'
import { coinColor, coinInitials, formatPrice, greeting } from './format'
import { type History, changePercent, formatPercent, trendOf } from './priceHistory'
import { useNow } from './queries'
import type { Tab } from './route'
import Sparkline from './Sparkline'

export default function HomeTab({
  account,
  alerts,
  prices,
  history,
  onSelect,
  onNew,
  go,
}: {
  account: Account
  alerts: UseQueryResult<Alert[], Error>
  prices: Prices | undefined
  history: History
  onSelect: (alert: Alert) => void
  onNew: () => void
  go: (tab: Tab) => void
}) {
  const now = useNow()

  if (alerts.isPending) {
    return (
      <div className="skeleton-stack" aria-busy="true" aria-label="Loading">
        <div className="skeleton" style={{ height: '11rem', borderRadius: '1.5rem' }} />
        <div className="skeleton skeleton-row" />
        <div className="skeleton skeleton-row" />
      </div>
    )
  }
  if (alerts.isError) {
    return (
      <div className="error-card" role="alert">
        <span>{alerts.error.message}</span>
        <button type="button" className="btn btn-secondary" onClick={() => alerts.refetch()}>
          Try again
        </button>
      </div>
    )
  }

  const stats = summarize(alerts.data)
  const coins = Object.keys(prices ?? {}).sort()
  const name = account.email.split('@')[0]

  return (
    <>
      <section className="hero" aria-label="Summary">
        <p className="eyebrow">
          {greeting(new Date(now).getHours())}, <span className="cap">{name}</span>
        </p>
        <p className="big num">{stats.active}</p>
        <p className="sub">
          active {stats.active === 1 ? 'alert' : 'alerts'}
          {stats.coinsWatched > 0 && <> watching {stats.coinsWatched} {stats.coinsWatched === 1 ? 'coin' : 'coins'}</>}
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <b className="num">{stats.fired}</b>
            <span>Fired</span>
          </div>
          <div className="hero-stat">
            <b className="num">{stats.total}</b>
            <span>Total</span>
          </div>
          <div className="hero-stat">
            <b className="num">{MAX_ACTIVE_ALERTS - stats.active}</b>
            <span>Slots left</span>
          </div>
        </div>
      </section>

      {coins.length > 0 && (
        <section aria-labelledby="home-markets">
          <div className="section-head">
            <h2 id="home-markets">Your markets</h2>
            <button type="button" className="link-btn" onClick={() => go('markets')}>
              See all
            </button>
          </div>
          <div className="carousel">
            {coins.map((coin) => {
              const values = history[coin] ?? []
              const change = changePercent(values)
              const trend = trendOf(values)
              return (
                <div key={coin} className="mcard">
                  <div className="mcard-top">
                    <span className="coin-avatar sm" style={{ background: coinColor(coin) }} aria-hidden="true">
                      {coinInitials(coin)}
                    </span>
                    <span className="cap">{coin}</span>
                  </div>
                  <Sparkline values={values} label={`${coin} price`} />
                  <div>
                    <p className="mcard-price num">{formatPrice(prices![coin])}</p>
                    <span className={`pill ${trend === 'flat' ? '' : trend}`}>{formatPercent(change)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="home-activity">
        <div className="section-head">
          <h2 id="home-activity">Recent activity</h2>
          {stats.fired > 3 && (
            <button type="button" className="link-btn" onClick={() => go('alerts')}>
              See all
            </button>
          )}
        </div>
        {stats.recentlyFired.length > 0 ? (
          <AlertList alerts={stats.recentlyFired.slice(0, 3)} onSelect={onSelect} />
        ) : (
          <EmptyState
            icon="bell"
            title={stats.total === 0 ? 'No alerts yet' : 'Nothing has fired yet'}
            action={
              stats.total === 0 ? (
                <button type="button" className="btn" onClick={onNew}>
                  Create your first alert
                </button>
              ) : undefined
            }
          >
            {stats.total === 0
              ? 'Pick a coin and a price, and we will ping you when it gets there.'
              : 'Your alerts are watching. When one fires, it shows up here.'}
          </EmptyState>
        )}
      </section>
    </>
  )
}
