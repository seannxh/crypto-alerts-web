import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { appendHistory, type History } from './priceHistory'

const REFRESH_MS = 10_000

/** Refreshed every 10 seconds, so an alert that fires shows up without pulling to refresh. */
export function useAlerts() {
  return useQuery({ queryKey: ['alerts'], queryFn: api.listAlerts, refetchInterval: REFRESH_MS })
}

export function usePrices() {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['prices'],
    queryFn: async () => {
      const prices = await api.prices()
      // Remember each reading, so the app can draw a little chart of what happened while it was open.
      queryClient.setQueryData<History>(['price-history'], (old) => appendHistory(old ?? {}, prices))
      return prices
    },
    refetchInterval: REFRESH_MS,
  })
}

/** The coins to pick from. The list barely changes, so it is kept for an hour and not retried when it fails. */
export function useCoins() {
  return useQuery({ queryKey: ['coins'], queryFn: api.coins, staleTime: 60 * 60 * 1000, retry: false })
}

export function usePriceHistory(): History {
  return useQuery<History>({
    queryKey: ['price-history'],
    queryFn: () => ({}),
    initialData: {},
    staleTime: Infinity,
  }).data
}

/** Forget everything that belongs to the logged-in user. */
export function useForgetData() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of ['alerts', 'prices', 'price-history']) queryClient.removeQueries({ queryKey: [key] })
    queryClient.setQueryData(['me'], null)
  }
}

/** The current time, refreshed now and then, so "3 min ago" labels stay right. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
