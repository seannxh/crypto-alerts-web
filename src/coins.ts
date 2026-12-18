import type { Coin } from './api'

/** Shown while the real list loads, or if it can't be loaded. Any other id can still be typed. */
export const FALLBACK_COINS: Coin[] = [
  ['bitcoin', 'BTC', 'Bitcoin'],
  ['ethereum', 'ETH', 'Ethereum'],
  ['solana', 'SOL', 'Solana'],
  ['dogecoin', 'DOGE', 'Dogecoin'],
  ['cardano', 'ADA', 'Cardano'],
  ['ripple', 'XRP', 'XRP'],
  ['litecoin', 'LTC', 'Litecoin'],
  ['chainlink', 'LINK', 'Chainlink'],
  ['shiba-inu', 'SHIB', 'Shiba Inu'],
  ['pepe', 'PEPE', 'Pepe'],
].map(([id, symbol, name]) => ({ id, symbol, name }))

/**
 * The coins that match what was typed, best match first: an exact symbol or id, then names that
 * start with it, then names that contain it. With nothing typed, the first few coins are shown
 * (the list is already sorted by market value).
 */
export function filterCoins(coins: Coin[], query: string, limit = 8): Coin[] {
  const q = query.trim().toLowerCase()
  if (q === '') return coins.slice(0, limit)

  const ranked: { coin: Coin; rank: number }[] = []
  for (const coin of coins) {
    const id = coin.id.toLowerCase()
    const symbol = coin.symbol.toLowerCase()
    const name = coin.name.toLowerCase()
    let rank: number | null = null
    if (id === q || symbol === q) rank = 0
    else if (name.startsWith(q) || id.startsWith(q) || symbol.startsWith(q)) rank = 1
    else if (name.includes(q) || id.includes(q)) rank = 2
    if (rank !== null) ranked.push({ coin, rank })
  }
  // sort is stable, so within a rank the biggest coins stay first
  return ranked.sort((a, b) => a.rank - b.rank).slice(0, limit).map((r) => r.coin)
}

/** The coin whose id is exactly this, if the list has it. */
export function findCoin(coins: Coin[], id: string): Coin | undefined {
  const wanted = id.trim().toLowerCase()
  return coins.find((coin) => coin.id === wanted)
}
