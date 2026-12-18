import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

export default function AuthScreen() {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const registering = mode === 'register'

  const submit = useMutation({
    mutationFn: async () => {
      if (registering) {
        await api.register(email, password)
        setNotice('Account created. Logging you in…')
      }
      return api.login(email, password)
    },
    onSuccess: (account) => queryClient.setQueryData(['me'], account),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setNotice('')
    submit.mutate()
  }

  function switchMode() {
    setMode(registering ? 'login' : 'register')
    setNotice('')
    submit.reset()
  }

  return (
    <main className="auth card">
      <h1>Crypto Alerts</h1>
      <h2>{registering ? 'Create an account' : 'Log in'}</h2>
      <form onSubmit={onSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            required
            minLength={registering ? 8 : undefined}
            maxLength={64}
            aria-describedby={registering ? 'pw-hint' : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {registering && (
          <p id="pw-hint" className="muted small">
            8 to 64 characters.
          </p>
        )}
        {submit.isError && (
          <p role="alert" className="error">
            {submit.error.message}
          </p>
        )}
        {notice && !submit.isError && <p role="status" className="muted">{notice}</p>}
        <button type="submit" disabled={submit.isPending}>
          {submit.isPending ? 'Please wait…' : registering ? 'Register' : 'Log in'}
        </button>
      </form>
      <p className="muted">
        {registering ? 'Already have an account?' : 'New here?'}{' '}
        <button type="button" className="link" onClick={switchMode}>
          {registering ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </main>
  )
}
