import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, onLoggedOut } from './api'
import AppShell from './AppShell'
import AuthScreen from './AuthScreen'
import { useForgetData } from './queries'

export default function App() {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const forget = useForgetData()

  // Any 401 from the API means the session is gone: forget everything, show the login screen.
  useEffect(() => {
    onLoggedOut(forget)
    return () => onLoggedOut(undefined)
  })

  if (me.isPending) {
    return (
      <div className="app">
        <div className="splash" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Loading…</span>
        </div>
      </div>
    )
  }
  if (me.isError) {
    return (
      <div className="app">
        <div className="splash">
          <p role="alert" className="error-card">
            Could not reach the server: {me.error.message}
          </p>
          <button type="button" className="btn" onClick={() => me.refetch()}>
            Try again
          </button>
        </div>
      </div>
    )
  }
  return <div className="app">{me.data ? <AppShell account={me.data} /> : <AuthScreen />}</div>
}
