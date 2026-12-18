import { trendOf } from './priceHistory'

const WIDTH = 120
const HEIGHT = 40
const PAD = 3

/** A tiny line chart of recent prices. Green when up, red when down, grey when flat. */
export default function Sparkline({ values, label, mini = false }: { values: number[]; label: string; mini?: boolean }) {
  const trend = trendOf(values)
  const className = `spark ${trend}${mini ? ' mini' : ''}`

  if (values.length < 2) {
    // Not enough readings yet: a dashed baseline says "waiting for data".
    return (
      <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${label}: not enough readings yet`}>
        <line x1={PAD} x2={WIDTH - PAD} y1={HEIGHT / 2} y2={HEIGHT / 2} className="spark-line" strokeDasharray="3 5" />
      </svg>
    )
  }

  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((value, i) => {
    const x = PAD + (i / (values.length - 1)) * (WIDTH - 2 * PAD)
    const y = PAD + (1 - (value - min) / span) * (HEIGHT - 2 * PAD)
    return [x, y] as const
  })
  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const [firstX] = points[0]
  const [lastX] = points[points.length - 1]

  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={`${line}L${lastX.toFixed(1)} ${HEIGHT}L${firstX.toFixed(1)} ${HEIGHT}Z`} className="spark-area" />
      <path d={line} className="spark-line" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
