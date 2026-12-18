import type { CSSProperties } from 'react'

export function formatPrice(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 })
}

/**
 * How far the price still has to move to reach an alert's target, as a percent of the current
 * price. Returns null when the target is already reached.
 */
export function percentToTarget(price: number, target: number, direction: 'ABOVE' | 'BELOW'): number | null {
  if (price <= 0) return null
  const distance = direction === 'ABOVE' ? target - price : price - target
  return distance > 0 ? (distance / price) * 100 : null
}

/** "4.2% to go", or "Target reached" once the price is past it. */
export function describeDistance(price: number, target: number, direction: 'ABOVE' | 'BELOW'): string {
  const percent = percentToTarget(price, target, direction)
  if (percent === null) return 'Target reached'
  return `${percent < 0.1 ? '<0.1' : percent >= 100 ? Math.round(percent).toLocaleString() : percent.toFixed(1)}% to go`
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString()
}

/** "just now", "3 min ago", "2 h ago". The current time is passed in so this stays a pure function. */
export function timeAgo(iso: string, now: number): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.floor(hours / 24)} d ago`
}

/** Two letters for a coin's round badge: bitcoin gives BI. */
export function coinInitials(coin: string): string {
  return coin.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
}

/** The same coin always gets the same colour, so a coin is recognisable at a glance. */
export function coinColor(coin: string): string {
  let hash = 0
  for (const char of coin) hash = (hash * 31 + char.charCodeAt(0)) % 360
  return `hsl(${hash} 58% 56%)`
}

/** Hands the coin's colour to the CSS as --coin, which tints the monogram's ring and glow. */
export function coinStyle(coin: string): CSSProperties {
  return { '--coin': coinColor(coin) } as CSSProperties
}

export function greeting(hour: number): string {
  if (hour < 5) return 'Up late'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}
