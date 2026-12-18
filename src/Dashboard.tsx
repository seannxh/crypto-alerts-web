import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, type Account } from './api'
import CreateAlertForm from './CreateAlertForm'
import AlertList from './AlertList'
import PricesPanel from './PricesPanel'

export default function Dashboard({ account }: { account: Account }) {
  const queryClient = useQueryClient()
  const logout = useMutation({
    mutationFn: api.logout,
    // Even if logout fails (session already gone), the screen should go back to login.
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ['alerts'] })
      queryClient.removeQueries({ queryKey: ['prices'] })
      queryClient.setQueryData(['me'], null)
    },
  })

  return (
    <>
      <header className="topbar">
        <h1>Crypto Alerts</h1>
        <div className="who">
          <span>{account.email}</span>
          <button type="button" className="secondary" onClick={() => logout.mutate()}>
            Log out
          </button>
        </div>
      </header>
      <main className="dashboard">
        <section className="card" aria-labelledby="create-h">
          <h2 id="create-h">Create alert</h2>
          <CreateAlertForm />
        </section>
        <section className="card" aria-labelledby="prices-h">
          <h2 id="prices-h">Latest prices</h2>
          <PricesPanel />
        </section>
        <section className="card wide" aria-labelledby="alerts-h">
          <h2 id="alerts-h">Your alerts</h2>
          <AlertList />
        </section>
      </main>
    </>
  )
}
