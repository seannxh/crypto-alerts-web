export function formatPrice(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString()
}
