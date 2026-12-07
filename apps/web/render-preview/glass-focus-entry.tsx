/**
 * Harness for the focus components the plan-strip fixture does not reach. Four of them take no
 * props at all, so they mount as they are; the transport alias answers their queries with failure,
 * which is a state the real page draws too.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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

createRoot(document.getElementById('root')!).render(<App />)
