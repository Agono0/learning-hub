'use client'

/**
 * The plain statements shown before a learner asks a tutor (spec SOC-1101, SOC-1105): tutor details
 * are self-declared, the app checks no qualification, takes no payment and claims no safety. It sits
 * above the tutor list so it comes before the request action. Logical CSS and dir mirror it in Arabic.
 */
import React, { useEffect, useState } from 'react'
import { Panel } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9c-tutor-counter'

export const STATEMENT_KEYS = [
  'l9.statement.selfDeclared',
  'l9.statement.noVerification',
  'l9.statement.noPayment',
  'l9.statement.safeguarding',
] as const

/** The four sentences, rendered from the same keys wherever the spec puts them (SOC-1108 rules 1 and 6). */
export function StatementList({ locale }: { locale: string }) {
  const t = useAppTranslator(locale)
  return (
    <ul className="list-disc space-y-1 ps-5 text-xs text-faint" data-testid="tutor-statement-list">
      {STATEMENT_KEYS.map((k) => (
        <li key={k}>{t.t(k)}</li>
      ))}
    </ul>
  )
}

export interface PauseView {
  paused: boolean
  until?: number
  count?: number
}

export function TutorStatements({ locale, pause }: { locale: string; pause?: PauseView | null }) {
  const t = useAppTranslator(locale)
  return (
    <Panel className="space-y-2 rounded-3xl" dir={t.dir} data-testid="tutor-statements">
      <h2 className="text-base font-semibold">{t.t('l9.statement.title')}</h2>
      {pause?.paused && pause.until ? (
        <p role="status" className="text-sm" data-testid="request-pause">
          {t.t('l9.statement.paused', { window: 90, pause: 14,
            until: new Date(pause.until).toLocaleDateString(locale === 'ar' ? 'ar' : 'en'),
            count: pause.count ?? 0,
          })}
        </p>
      ) : null}
      <StatementList locale={locale} />
    </Panel>
  )
}

export function TutorStatementsNote({ locale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const [pause, setPause] = useState<PauseView | null>(null)
  useEffect(() => {
    apiGet<{ pause: PauseView }>('/api/social/tutor-attendance?pause=1')
      .then((r) => setPause(r.pause))
      .catch(() => setPause(null))
  }, [])
  return <TutorStatements locale={locale ?? stored ?? 'en'} pause={pause} />
}
