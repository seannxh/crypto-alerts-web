import { useCallback, useEffect, useState } from 'react'

export type Tab = 'home' | 'alerts' | 'markets' | 'account'

const TABS: readonly Tab[] = ['home', 'alerts', 'markets', 'account']

/** "#/alerts" gives "alerts". Anything unknown gives the home tab. */
export function parseTab(hash: string): Tab {
  const name = hash.replace(/^#\/?/, '')
  return (TABS as readonly string[]).includes(name) ? (name as Tab) : 'home'
}

/** The current tab lives in the URL hash, so the browser's back button and a refresh both work. */
export function useTab(): [Tab, (tab: Tab) => void] {
  const [tab, setTab] = useState<Tab>(() => parseTab(window.location.hash))

  useEffect(() => {
    const onChange = () => setTab(parseTab(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const go = useCallback((next: Tab) => {
    window.location.hash = `/${next}`
  }, [])

  return [tab, go]
}
