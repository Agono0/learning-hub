'use client'

/**
 * The theme check (spec 19 MKT-1800, ?lang=): an author pastes their theme tokens, runs the checks and
 * reads the findings before publishing. Nothing is saved, uploaded or published from this page, and it
 * says so: the harness has no path that writes, so a save button here would be a button that does
 * nothing.
 *
 * The tokens are the theme's light and dark maps as the author has them. A paste that is not JSON is
 * answered in place rather than thrown.
 */
import React, { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'

import { HarnessReportPanel, type HarnessReportView } from '@/components/themes/HarnessReport'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../themes-lane-catalogs'

const EXAMPLE = JSON.stringify(
  {
    light: { '--text': '#111111', '--surface': '#ffffff' },
    dark: { '--text': '#f5f5f5', '--surface': '#111111' },
  },
  null,
  2,
)

function Harness() {
  const search = useSearchParams()
  const lang = search.get('lang') === 'ar' ? 'ar' : 'en'
  const t = useAppTranslator(lang)
  const [tokens, setTokens] = useState(EXAMPLE)
  const [report, setReport] = useState<HarnessReportView | null>(null)
  const [running, setRunning] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const run = async () => {
    setProblem(null)
    let parsed: unknown
    try {
      parsed = JSON.parse(tokens)
    } catch {
      setProblem(t.t('l9.harness.badJson'))
      return
    }
    setRunning(true)
    try {
      setReport(
        await apiSend<HarnessReportView>('/api/themes/harness/run', 'POST', {
          theme: parsed,
          offline: true,
        }),
      )
    } catch {
      setProblem(t.t('l9.harness.failed'))
    }
    setRunning(false)
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">{t.t('l9.harness.title')}</h1>
      <textarea
        className="mt-4 h-48 w-full rounded border p-2 font-mono text-xs"
        aria-label={t.t('l9.harness.tokens')}
        value={tokens}
        onChange={(event) => setTokens(event.target.value)}
      />
      {problem ? (
        <p role="alert" className="mt-2 text-sm text-danger-text">
          {problem}
        </p>
      ) : null}
      <HarnessReportPanel report={report} running={running} onRun={() => void run()} t={t} />
    </main>
  )
}

export default function HarnessPage() {
  return (
    <Suspense fallback={null}>
      <Harness />
    </Suspense>
  )
}
