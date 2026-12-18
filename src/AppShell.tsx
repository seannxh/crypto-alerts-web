import { useEffect, useState } from 'react'
import { useIsFetching, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Account, type Alert } from './api'
import AccountTab from './AccountTab'
import { AlertDetail } from './AlertList'
import AlertsTab from './AlertsTab'
import { summarize } from './alerts'
import CreateAlertForm from './CreateAlertForm'
import { tap } from './haptics'
import HomeTab from './HomeTab'
import { Icon, type IconName } from './icons'
import MarketsTab from './MarketsTab'
import { useAlerts, useForgetData, usePriceHistory, usePrices } from './queries'
import { useTab, type Tab } from './route'
import Sheet from './Sheet'
import { useToast } from './toast'

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
  { id: 'markets', label: 'Markets', icon: 'trending' },
  { id: 'account', label: 'Account', icon: 'user' },
]

const TITLES: Record<Tab, string> = { home: 'Home', alerts: 'Alerts', markets: 'Markets', account: 'Account' }

/** The logged-in app: a title bar, one screen at a time, and a tab bar at the bottom. */
export default function AppShell({ account }: { account: Account }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [tab, go] = useTab()
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const alerts = useAlerts()
  const prices = usePrices()
  const history = usePriceHistory()
  const refreshing = useIsFetching() > 0
  const forget = useForgetData()

  // Even if logout fails (session already gone), the screen should go back to login.
  const logout = useMutation({ mutationFn: api.logout, onSettled: forget })

  const remove = useMutation({
    mutationFn: api.deleteAlert,
    onSuccess: () => {
      toast('Alert deleted')
      tap()
      setSelectedId(null)
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
    onError: (error) => toast(error.message, 'error'),
  })

  // Look the alert up again on every refresh, so an open sheet never shows stale data.
  const selected: Alert | null = alerts.data?.find((a) => a.id === selectedId) ?? null
  const firedCount = alerts.data ? summarize(alerts.data).fired : 0
  const openAlert = (alert: Alert) => setSelectedId(alert.id)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="appbar">
        <h1>{TITLES[tab]}</h1>
        <button
          type="button"
          className={`icon-btn${refreshing ? ' refresh-spin' : ''}`}
          aria-label="Refresh"
          onClick={() => queryClient.invalidateQueries()}
        >
          <Icon name="refresh" />
        </button>
      </header>

      <main id="main" className="page">
        {tab === 'home' && (
          <HomeTab
            account={account}
            alerts={alerts}
            prices={prices.data}
            history={history}
            onSelect={openAlert}
            onNew={() => setCreating(true)}
            go={go}
          />
        )}
        {tab === 'alerts' && <AlertsTab alerts={alerts} prices={prices.data} onSelect={openAlert} onNew={() => setCreating(true)} />}
        {tab === 'markets' && (
          <MarketsTab prices={prices} alerts={alerts.data} history={history} onNew={() => setCreating(true)} />
        )}
        {tab === 'account' && (
          <AccountTab account={account} onLogout={() => logout.mutate()} loggingOut={logout.isPending} />
        )}
      </main>

      {/* With no alerts yet, the empty screen already has its own "create" button. */}
      {(tab === 'home' || tab === 'alerts') && alerts.data?.length !== 0 && (
        <button type="button" className="fab" onClick={() => setCreating(true)}>
          <Icon name="plus" size={24} />
          New alert
        </button>
      )}

      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tab"
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => go(t.id)}
          >
            <span className="tab-icon">
              <Icon name={t.icon} />
            </span>
            {t.label}
            {t.id === 'alerts' && firedCount > 0 && (
              <span className="tab-badge" aria-label={`${firedCount} fired`}>
                {firedCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      <Sheet open={creating} title="New alert" subtitle="We'll ping you when the price crosses." onClose={() => setCreating(false)}>
        <CreateAlertForm onCreated={() => setCreating(false)} />
      </Sheet>

      <Sheet open={selected !== null} title="Alert" onClose={() => setSelectedId(null)}>
        {selected && <AlertDetail
            alert={selected}
            onDelete={(id) => remove.mutate(id)}
            deleting={remove.isPending}
            prices={prices.data}
          />}
      </Sheet>
    </div>
  )
}
