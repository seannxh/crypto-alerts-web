import type { Account } from './api'
import { Icon } from './icons'
import { useTheme, type ThemePreference } from './theme'

const THEMES: { id: ThemePreference; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

export default function AccountTab({
  account,
  onLogout,
  loggingOut,
}: {
  account: Account
  onLogout: () => void
  loggingOut: boolean
}) {
  const { preference, setPreference } = useTheme()

  return (
    <>
      <section className="list" aria-label="Profile">
        <div className="profile">
          <span className="avatar" aria-hidden="true">
            {account.email.slice(0, 1)}
          </span>
          <div>
            <b>{account.email}</b>
            <span className="row-sub">Signed in</span>
          </div>
        </div>
      </section>

      <section className="list setting" aria-labelledby="appearance">
        <div className="setting-title" id="appearance">
          Appearance
        </div>
        <div className="segmented" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} type="button" aria-pressed={preference === t.id} onClick={() => setPreference(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="list setting" aria-labelledby="security">
        <div className="setting-title" id="security" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Icon name="shield" size={20} />
          Security
        </div>
        <p className="muted small">
          You stay signed in with a private cookie that page scripts can't read. Logging out ends the session
          on the server straight away.
        </p>
      </section>

      <button type="button" className="btn btn-danger btn-block" onClick={onLogout} disabled={loggingOut}>
        {loggingOut ? <span className="spinner" aria-hidden="true" /> : <Icon name="logout" size={20} />}
        Log out
      </button>

      <footer className="about">
        <span>Crypto Alerts</span>
        <span>Prices from CoinGecko. Not financial advice.</span>
      </footer>
    </>
  )
}
