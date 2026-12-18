import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { Icon } from './icons'

export default function AuthScreen() {
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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

  const longEnough = password.length >= 8

  return (
    <main className="auth">
      <section className="auth-hero">
        <div className="logo" aria-hidden="true">
          <Icon name="bell" size={30} color="#fff" />
        </div>
        <h1>Never miss a price move.</h1>
        <p>Pick a coin and a price. We ping you the moment it crosses.</p>
        {/* An example of what an alert looks like, not real data. */}
        <div className="sample" aria-hidden="true">
          <span className="tick">
            <Icon name="check" size={18} />
          </span>
          <div>
            <small>Example</small>
            <b>Bitcoin went above $100,000</b>
          </div>
        </div>
      </section>

      <section className="auth-sheet" aria-labelledby="auth-title">
        <div>
          <h2 id="auth-title">{registering ? 'Create your account' : 'Welcome back'}</h2>
          <p className="sub">{registering ? 'It takes a few seconds.' : 'Log in to see your alerts.'}</p>
        </div>

        <form className="form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <input
                id="password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete={registering ? 'new-password' : 'current-password'}
                required
                minLength={registering ? 8 : undefined}
                maxLength={64}
                aria-describedby={registering ? 'pw-rules' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} />
              </button>
            </div>
            {registering && (
              <ul id="pw-rules" className="rules">
                <li className={longEnough ? 'ok' : ''}>
                  <Icon name="check" size={16} />
                  At least 8 characters
                </li>
              </ul>
            )}
          </div>

          {submit.isError && (
            <p role="alert" className="form-error">
              <Icon name="alert" size={20} />
              <span>{submit.error.message}</span>
            </p>
          )}
          {notice && !submit.isError && (
            <p role="status" className="form-note">
              {notice}
            </p>
          )}

          <button type="submit" className="btn btn-block" disabled={submit.isPending}>
            {submit.isPending && <span className="spinner" aria-hidden="true" />}
            {submit.isPending ? 'Please wait…' : registering ? 'Register' : 'Log in'}
          </button>
        </form>

        <p className="switch">
          {registering ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className="link-btn" onClick={switchMode}>
            {registering ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  )
}
