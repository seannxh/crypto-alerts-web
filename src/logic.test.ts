import { afterEach, describe, expect, it } from 'vitest'
import type { Alert } from './api'
import { filterAlerts, sortNewest, summarize } from './alerts'
import { filterCoins, findCoin } from './coins'
import { coinColor, coinInitials, coinStyle, greeting, timeAgo } from './format'
import { appendHistory, changePercent, formatPercent, trendOf } from './priceHistory'
import { parseTab } from './route'
import { applyPreference, readPreference, savePreference } from './theme'

const base = { userId: 'u', direction: 'ABOVE' as const, targetPrice: 1, triggeredAt: null, triggeredPrice: null }
const alert = (over: Partial<Alert>): Alert => ({
  ...base, id: 'x', coin: 'bitcoin', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', ...over,
})

describe('alert helpers', () => {
  const alerts = [
    alert({ id: '1', coin: 'bitcoin', status: 'TRIGGERED', triggeredAt: '2026-01-02T00:00:00Z', createdAt: '2026-01-01T00:00:00Z' }),
    alert({ id: '2', coin: 'ethereum', createdAt: '2026-01-03T00:00:00Z' }),
    alert({ id: '3', coin: 'ethereum', createdAt: '2026-01-02T00:00:00Z' }),
    alert({ id: '4', coin: 'solana', status: 'TRIGGERED', triggeredAt: '2026-01-05T00:00:00Z' }),
  ]

  it('counts alerts and distinct coins being watched', () => {
    const s = summarize(alerts)
    expect(s).toMatchObject({ total: 4, active: 2, fired: 2, coinsWatched: 1 })
  })

  it('lists the most recently fired alert first', () => {
    expect(summarize(alerts).recentlyFired.map((a) => a.id)).toEqual(['4', '1'])
  })

  it('filters by status and by coin text', () => {
    expect(filterAlerts(alerts, 'active', '').map((a) => a.id)).toEqual(['2', '3'])
    expect(filterAlerts(alerts, 'fired', '').map((a) => a.id)).toEqual(['1', '4'])
    expect(filterAlerts(alerts, 'all', ' ETH ').map((a) => a.id)).toEqual(['2', '3'])
    expect(filterAlerts(alerts, 'fired', 'eth')).toEqual([])
  })

  it('sorts the newest first without changing the original list', () => {
    const copy = [...alerts]
    expect(sortNewest(alerts)[0].id).toBe('2')
    expect(alerts).toEqual(copy)
  })
})

describe('price history', () => {
  it('appends each reading per coin and keeps only the latest few', () => {
    let history = appendHistory({}, { bitcoin: 1, ethereum: 10 }, 3)
    history = appendHistory(history, { bitcoin: 2 }, 3)
    history = appendHistory(history, { bitcoin: 3 }, 3)
    history = appendHistory(history, { bitcoin: 4 }, 3)
    expect(history.bitcoin).toEqual([2, 3, 4])
    expect(history.ethereum).toEqual([10])
  })

  it('does not change the history it was given', () => {
    const before = { bitcoin: [1] }
    appendHistory(before, { bitcoin: 2 })
    expect(before).toEqual({ bitcoin: [1] })
  })

  it('works out the change and the trend', () => {
    expect(changePercent([100])).toBeNull()
    expect(changePercent([100, 110])).toBeCloseTo(10)
    expect(changePercent([0, 5])).toBeNull()
    expect(trendOf([100, 110])).toBe('up')
    expect(trendOf([100, 90])).toBe('down')
    expect(trendOf([100, 100])).toBe('flat')
    expect(trendOf([100])).toBe('flat')
  })

  it('formats a change with its sign', () => {
    expect(formatPercent(1.234)).toBe('+1.23%')
    expect(formatPercent(-0.5)).toBe('-0.50%')
    expect(formatPercent(0)).toBe('0.00%')
    expect(formatPercent(null)).toBe('new')
  })
})

describe('filtering coins', () => {
  const coins = [
    { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
    { id: 'wrapped-bitcoin', symbol: 'WBTC', name: 'Wrapped Bitcoin' },
    { id: 'bitcoin-cash', symbol: 'BCH', name: 'Bitcoin Cash' },
    { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  ]

  it('shows the first coins when nothing is typed', () => {
    expect(filterCoins(coins, '', 2).map((c) => c.id)).toEqual(['bitcoin', 'wrapped-bitcoin'])
  })

  it('ranks an exact symbol first, then names that start with it, then names that contain it', () => {
    expect(filterCoins(coins, 'btc').map((c) => c.id)).toEqual(['bitcoin'])
    expect(filterCoins(coins, 'bitcoin').map((c) => c.id)).toEqual(['bitcoin', 'bitcoin-cash', 'wrapped-bitcoin'])
  })

  it('ignores case and spaces around the text, and finds nothing for an unknown coin', () => {
    expect(filterCoins(coins, '  ETH ').map((c) => c.id)).toEqual(['ethereum'])
    expect(filterCoins(coins, 'zzz')).toEqual([])
  })

  it('finds a coin by its exact id only', () => {
    expect(findCoin(coins, ' Ethereum ')?.symbol).toBe('ETH')
    expect(findCoin(coins, 'eth')).toBeUndefined()
  })
})

describe('format helpers', () => {
  const now = new Date('2026-01-01T12:00:00Z').getTime()

  it('says how long ago something happened', () => {
    expect(timeAgo('2026-01-01T11:59:58Z', now)).toBe('just now')
    expect(timeAgo('2026-01-01T11:59:30Z', now)).toBe('30s ago')
    expect(timeAgo('2026-01-01T11:55:00Z', now)).toBe('5 min ago')
    expect(timeAgo('2026-01-01T09:00:00Z', now)).toBe('3 h ago')
    expect(timeAgo('2025-12-29T12:00:00Z', now)).toBe('3 d ago')
  })

  it('gives a coin two letters and a steady colour', () => {
    expect(coinInitials('bitcoin')).toBe('BI')
    expect(coinInitials('shiba-inu')).toBe('SH')
    expect(coinInitials('')).toBe('?')
    expect(coinColor('bitcoin')).toBe(coinColor('bitcoin'))
    expect(coinColor('bitcoin')).not.toBe(coinColor('ethereum'))
  })

  it('hands the coin colour to the CSS as --coin', () => {
    expect(coinStyle('bitcoin')).toEqual({ '--coin': coinColor('bitcoin') })
  })

  it('greets by the time of day', () => {
    expect(greeting(3)).toBe('Up late')
    expect(greeting(9)).toBe('Good morning')
    expect(greeting(14)).toBe('Good afternoon')
    expect(greeting(21)).toBe('Good evening')
  })
})

describe('tabs', () => {
  it('reads the tab from the URL hash and falls back to home', () => {
    expect(parseTab('#/alerts')).toBe('alerts')
    expect(parseTab('#markets')).toBe('markets')
    expect(parseTab('#/account')).toBe('account')
    expect(parseTab('')).toBe('home')
    expect(parseTab('#/nonsense')).toBe('home')
  })
})

describe('theme preference', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('defaults to the system setting', () => {
    expect(readPreference()).toBe('system')
  })

  it('remembers a chosen theme and forgets it when set back to system', () => {
    savePreference('dark')
    expect(readPreference()).toBe('dark')
    savePreference('system')
    expect(readPreference()).toBe('system')
  })

  it('ignores a value it does not know', () => {
    localStorage.setItem('crypto-alerts-theme', 'purple')
    expect(readPreference()).toBe('system')
  })

  it('sets and clears the theme on the page', () => {
    applyPreference('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    applyPreference('system')
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })
})
