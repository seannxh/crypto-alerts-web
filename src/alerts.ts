import type { Alert } from './api'

/** The most active alerts one user may have. The backend enforces the same number. */
export const MAX_ACTIVE_ALERTS = 25

export type StatusFilter = 'all' | 'active' | 'fired'

export function sortNewest(alerts: Alert[]): Alert[] {
  return [...alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function summarize(alerts: Alert[]) {
  const active = alerts.filter((a) => a.status === 'ACTIVE')
  const fired = alerts.filter((a) => a.status === 'TRIGGERED')
  const recentlyFired = [...fired].sort((a, b) => (b.triggeredAt ?? '').localeCompare(a.triggeredAt ?? ''))
  return {
    total: alerts.length,
    active: active.length,
    fired: fired.length,
    coinsWatched: new Set(active.map((a) => a.coin)).size,
    recentlyFired,
  }
}

/** Keeps alerts matching the status tab and the search text (a coin name, or part of one). */
export function filterAlerts(alerts: Alert[], status: StatusFilter, query: string): Alert[] {
  const text = query.trim().toLowerCase()
  return alerts.filter((a) => {
    if (status === 'active' && a.status !== 'ACTIVE') return false
    if (status === 'fired' && a.status !== 'TRIGGERED') return false
    return text === '' || a.coin.includes(text)
  })
}
