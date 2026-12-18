import { useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { Alert, Prices } from './api'
import { AlertList } from './AlertList'
import { filterAlerts, sortNewest, summarize, type StatusFilter } from './alerts'
import EmptyState from './EmptyState'
import { Icon } from './icons'

export default function AlertsTab({
  alerts,
  prices,
  onSelect,
  onNew,
}: {
  alerts: UseQueryResult<Alert[], Error>
  prices?: Prices
  onSelect: (alert: Alert) => void
  onNew: () => void
}) {
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')

  if (alerts.isPending) {
    return (
      <div className="skeleton-stack" aria-busy="true" aria-label="Loading alerts">
        <div className="skeleton" style={{ height: '3.2rem' }} />
        <div className="skeleton skeleton-row" />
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

  if (alerts.data.length === 0) {
    return (
      <EmptyState
        icon="bell"
        title="No alerts yet"
        action={
          <button type="button" className="btn" onClick={onNew}>
            Create an alert
          </button>
        }
      >
        Pick a coin and a price, and we will ping you when it gets there.
      </EmptyState>
    )
  }

  const stats = summarize(alerts.data)
  const shown = sortNewest(filterAlerts(alerts.data, status, query))
  const filters: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'fired', label: 'Fired', count: stats.fired },
  ]

  return (
    <>
      <div className="input-icon">
        <Icon name="search" size={20} />
        <input
          className="input"
          type="search"
          placeholder="Search coins"
          aria-label="Search alerts by coin"
          autoCapitalize="none"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="segmented" role="group" aria-label="Filter alerts">
        {filters.map((f) => (
          <button key={f.id} type="button" aria-pressed={status === f.id} onClick={() => setStatus(f.id)}>
            {f.label}
            <span className="count">{f.count}</span>
          </button>
        ))}
      </div>

      {shown.length > 0 ? (
        <AlertList alerts={shown} onSelect={onSelect} prices={prices} />
      ) : (
        <EmptyState icon="search" title="No matches">
          No alerts match this filter. Try a different tab or search.
        </EmptyState>
      )}
    </>
  )
}
