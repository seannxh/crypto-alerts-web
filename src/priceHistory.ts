import type { Prices } from './api'

/** Every price seen since the app was opened, per coin, oldest first. The server keeps no history. */
export type History = Record<string, number[]>

const MAX_POINTS = 40

export function appendHistory(history: History, prices: Prices, max = MAX_POINTS): History {
  const next: History = { ...history }
  for (const [coin, price] of Object.entries(prices)) {
    next[coin] = [...(next[coin] ?? []), price].slice(-max)
  }
  return next
}

export type Trend = 'up' | 'down' | 'flat'

/** The change from the first to the latest price, in percent. Null until there are two prices. */
export function changePercent(values: number[]): number | null {
  if (values.length < 2 || values[0] === 0) return null
  return ((values[values.length - 1] - values[0]) / values[0]) * 100
}

export function trendOf(values: number[]): Trend {
  const change = changePercent(values)
  if (change === null || Math.abs(change) < 0.005) return 'flat'
  return change > 0 ? 'up' : 'down'
}

export function formatPercent(change: number | null): string {
  if (change === null) return 'new'
  const sign = change > 0 ? '+' : change < 0 ? '-' : ''
  return `${sign}${Math.abs(change).toFixed(2)}%`
}
