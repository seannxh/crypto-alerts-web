import { useCallback, useState } from 'react'

export type ThemePreference = 'system' | 'light' | 'dark'

const KEY = 'crypto-alerts-theme'

/** Storage can be blocked (private windows, strict settings), so every access is guarded. */
export function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function savePreference(preference: ThemePreference) {
  try {
    if (preference === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, preference)
  } catch {
    // Not being able to remember the choice is fine.
  }
}

/** "system" removes the attribute, so the CSS falls back to the device's own setting. */
export function applyPreference(preference: ThemePreference) {
  const root = document.documentElement
  if (preference === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', preference)
}

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference)

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next)
    savePreference(next)
    applyPreference(next)
  }, [])

  return { preference, setPreference }
}
