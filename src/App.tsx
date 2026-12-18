import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, onLoggedOut } from './api'
import AuthScreen from './AuthScreen'
import Dashboard from './Dashboard'

export default function App() {
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })

  // Any 401 from the API means the session is gone: forget everything, show the login screen.
  useEffect(() => {
    onLoggedOut(() => {
      queryClient.removeQueries({ queryKey: ['alerts'] })
      queryClient.removeQueries({ queryKey: ['prices'] })
      queryClient.setQueryData(['me'], null)
    })
    return () => onLoggedOut(undefined)
  }, [queryClient])

  if (me.isPending) return <p className="center muted">Loading…</p>
  if (me.isError) {
    return (
      <p role="alert" className="center error">
        Could not reach the server: {me.error.message}
      </p>
    )
  }
  return me.data ? <Dashboard account={me.data} /> : <AuthScreen />
}
