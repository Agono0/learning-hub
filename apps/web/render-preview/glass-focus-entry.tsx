/**
 * Harness for the focus components the plan-strip fixture does not reach. Four of them take no
 * props at all, so they mount as they are; the transport alias answers their queries with failure,
 * which is a state the real page draws too.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureAllLanes } from '@learning-hub/core/i18n/catalogs/registry'
import { GlassField } from '@/components/ambient/glass-field'
import { SessionReportPanel } from '@/components/focus/SessionReportPanel'
import { SiteBlockList } from '@/components/focus/SiteBlockList'
import { LongSessionStudio } from '@/components/focus/LongSessionStudio'
import { SessionNotesList } from '@/components/focus/SessionNotes'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

function App() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={qc}>
      <GlassField />
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
        <LongSessionStudio />
        <SessionReportPanel />
        <SiteBlockList />
        <SessionNotesList locale={lang} />
      </div>
    </QueryClientProvider>
  )
}

// A surface that names the lanes it paints gets them from its route manifest; a fixture has no
// route, so it asks for all of them.
//
// This does NOT fix the raw key `s4.el.failure.loadTitle` the site-block card paints in this
// frame: the key still paints after `ensureAllLanes()` resolves, so the lane is not the only
// thing missing and the cause is not in the harness. The focus manifest
// (components/focus/focus-lanes.ts) names `failure-what` but not `s4-english-leftovers`, which is
// where that key lives (packages/core/src/i18n/catalogs/lanes/s4-english-leftovers.ts:501). That
// is a separate question from this branch and is not changed here.
void ensureAllLanes().then(() => {
  createRoot(document.getElementById('root')!).render(<App />)
})
