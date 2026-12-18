import { useState } from 'react'
import type { Alert } from './api'
import { coinColor, coinInitials, formatPrice, formatTime, timeAgo } from './format'
import { Icon } from './icons'
import { useNow } from './queries'

function describe(alert: Alert): string {
  return `${alert.direction === 'ABOVE' ? 'Above' : 'Below'} ${formatPrice(alert.targetPrice)}`
}

/** One tappable row per alert. Tapping opens its details. */
export function AlertList({ alerts, onSelect }: { alerts: Alert[]; onSelect: (alert: Alert) => void }) {
  const now = useNow()
  return (
    <ul className="list">
      {alerts.map((alert) => {
        const fired = alert.status === 'TRIGGERED'
        return (
          <li key={alert.id}>
            <button type="button" className="row" onClick={() => onSelect(alert)}>
              <span className="coin-avatar" style={{ background: coinColor(alert.coin) }} aria-hidden="true">
                {coinInitials(alert.coin)}
              </span>
              <span className="row-main">
                <span className="row-title cap">{alert.coin}</span>
                <span className="row-sub num" style={{ display: 'block' }}>
                  {describe(alert)}
                </span>
              </span>
              <span className="row-end">
                <span className={`pill ${fired ? 'fired' : 'active'}`}>
                  <span className="dot" />
                  {fired ? 'Fired' : 'Active'}
                </span>
                <span className="row-sub">
                  {fired && alert.triggeredAt ? timeAgo(alert.triggeredAt, now) : `Set ${timeAgo(alert.createdAt, now)}`}
                </span>
              </span>
              <Icon name="chevronRight" size={18} className="chevron" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** The inside of the sheet that opens when an alert is tapped. Deleting asks to confirm first. */
export function AlertDetail({
  alert,
  onDelete,
  deleting = false,
}: {
  alert: Alert
  onDelete: (id: string) => void
  deleting?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const fired = alert.status === 'TRIGGERED'

  return (
    <>
      <div className="coin-header" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        <span className="coin-avatar" style={{ background: coinColor(alert.coin) }} aria-hidden="true">
          {coinInitials(alert.coin)}
        </span>
        <div>
          <p className="row-title cap">{alert.coin}</p>
          <p className="row-sub">{describe(alert)}</p>
        </div>
        <span className={`pill ${fired ? 'fired' : 'active'}`} style={{ marginLeft: 'auto' }}>
          <span className="dot" />
          {fired ? 'Fired' : 'Active'}
        </span>
      </div>

      <dl className="detail">
        <div>
          <dt>Condition</dt>
          <dd>{describe(alert)}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatTime(alert.createdAt)}</dd>
        </div>
        {fired && alert.triggeredPrice != null && (
          <div>
            <dt>Fired at</dt>
            <dd className="num">{formatPrice(alert.triggeredPrice)}</dd>
          </div>
        )}
        {fired && alert.triggeredAt && (
          <div>
            <dt>Fired on</dt>
            <dd>{formatTime(alert.triggeredAt)}</dd>
          </div>
        )}
        {!fired && (
          <div>
            <dt>Status</dt>
            <dd>Watching the price</dd>
          </div>
        )}
      </dl>

      {confirming ? (
        <div>
          <p className="muted" style={{ marginBottom: '0.7rem' }}>
            Delete this alert?
          </p>
          <div className="button-row">
            <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger-solid" disabled={deleting} onClick={() => onDelete(alert.id)}>
              {deleting && <span className="spinner" aria-hidden="true" />}
              Yes, delete
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
          <Icon name="trash" size={20} />
          Delete alert
        </button>
      )}
    </>
  )
}
