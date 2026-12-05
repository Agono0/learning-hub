/**
 * Browser harness for the Coherence & Pacer Studio as `/physiology` mounts it.
 *
 * The studio is a component, not a route, so the harness renders it inside the same wrapper the page
 * gives it (a `space-y-4` column on the hub surface) and reads the language from `?lang=` before the
 * first render, because the translator reads `language.locale` out of localStorage at mount.
 *
 * `?run=1` presses Begin and lets the pacer run, which is the state the studio was first photographed
 * in: the tiles are only interesting once they hold numbers.
 */
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BreathingCoherenceStudio } from '@/components/coherence/BreathingCoherenceStudio'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const run = params.get('run') === '1'

// A real page gets Arabic from the server's register-catalogs; a harness has no server, so it
// registers the same map itself. Without this the Arabic run renders English in an RTL document.
registerCatalog('ar', arabicCatalog)
window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('language.numerals', JSON.stringify('auto'))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

function Harness() {
  const [begun, setBegun] = useState(false)
  useEffect(() => {
    if (!run || begun) return
    const id = window.setTimeout(() => {
      const begin = [...document.querySelectorAll('button')].find((b) =>
        /Begin resonance|ابدأ الرنين/.test(b.textContent || ''),
      )
      begin?.click()
      setBegun(true)
    }, 400)
    return () => window.clearTimeout(id)
  }, [begun])
  return (
    <div className="min-h-screen bg-surface p-4 text-strong">
      <div className="mx-auto max-w-5xl space-y-4">
        <BreathingCoherenceStudio />
      </div>
    </div>
  )
}

const qc = new QueryClient()
createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={qc}>
    <Harness />
  </QueryClientProvider>,
)
