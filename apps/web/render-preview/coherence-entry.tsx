/**
 * Browser harness for the Coherence & Pacer Studio as `/physiology` mounts it, plus the priming
 * history panel that sits under it.
 *
 * The studio is a component, not a route, so the harness renders it inside the same wrapper the page
 * gives it (a `space-y-4` column on the hub surface) and reads the language from `?lang=` before the
 * first render, because the translator reads `language.locale` out of localStorage at mount.
 *
 * `?run=1` presses Begin and lets the pacer run to the end of a two-second session, which is the
 * state that matters here: the completion banner and its record line only exist once a session has
 * finished. `?record=saved|failed` sets what the host reports it did with the session.
 *
 * `?panel=rows|empty|failed` renders `PrimingHistoryPanel` under the studio with fixture rows, its
 * honest empty state, or its load failure.
 */
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BreathingCoherenceStudio } from '@/components/BreathingCoherenceStudio'
import {
  PrimingHistoryPanel,
  type PrimingSessionView,
  type PrimingSummaryView,
} from '@/components/PrimingHistoryPanel'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const run = params.get('run') === '1'
const record = (params.get('record') ?? 'idle') as 'idle' | 'saving' | 'saved' | 'failed'
const panel = params.get('panel')

// A real page gets Arabic from the server's register-catalogs; a harness has no server, so it
// registers the same map itself. Without this the Arabic run renders English in an RTL document.
registerCatalog('ar', arabicCatalog)
window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('language.numerals', JSON.stringify('auto'))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

/** Three recorded sessions, in the shape `/api/physio/priming` returns them. */
const ROWS: PrimingSessionView[] = [
  {
    id: 'prs_harness_1',
    protocol: 'resonance_0_1hz',
    startedAt: '2026-12-07T09:00:00.000Z',
    endedAt: '2026-12-07T09:02:00.000Z',
    localDate: '2026-12-07',
    plannedSeconds: 120,
    practicedSeconds: 120,
    completedCycles: 12,
    taps: 4,
    source: 'physiology',
  },
  {
    id: 'prs_harness_2',
    protocol: 'box_focus',
    startedAt: '2026-12-06T17:30:00.000Z',
    endedAt: '2026-12-06T17:31:36.000Z',
    localDate: '2026-12-06',
    plannedSeconds: 96,
    practicedSeconds: 96,
    completedCycles: 6,
    taps: 0,
    source: 'review',
  },
  {
    id: 'prs_harness_3',
    protocol: 'calm_parasympathetic',
    startedAt: '2026-12-05T08:15:00.000Z',
    endedAt: '2026-12-05T08:20:00.000Z',
    localDate: '2026-12-05',
    plannedSeconds: 300,
    practicedSeconds: 300,
    completedCycles: 21,
    taps: 2,
    source: 'physiology',
  },
]

const SUMMARY: PrimingSummaryView = {
  sessions: ROWS.length,
  pacedSeconds: ROWS.reduce((sum, r) => sum + r.practicedSeconds, 0),
  pacedMinutes: Math.round(ROWS.reduce((sum, r) => sum + r.practicedSeconds, 0) / 60),
  cycles: ROWS.reduce((sum, r) => sum + r.completedCycles, 0),
  lastEndedAt: ROWS[0]?.endedAt ?? null,
  lastProtocol: ROWS[0]?.protocol ?? null,
  todayCount: 1,
}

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
        <BreathingCoherenceStudio
          targetDurationSeconds={run ? 2 : 120}
          recordState={record}
          onSessionComplete={() => undefined}
        />
        {panel ? (
          <PrimingHistoryPanel
            className="panel"
            state={panel === 'failed' ? 'failed' : 'ready'}
            sessions={panel === 'empty' ? [] : ROWS}
            summary={
              panel === 'empty' ? { ...SUMMARY, sessions: 0, pacedMinutes: 0, cycles: 0 } : SUMMARY
            }
          />
        ) : null}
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
