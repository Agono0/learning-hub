'use client'

/**
 * The plain statements shown before a learner asks a tutor (spec SOC-1101, SOC-1105): tutor details
 * are self-declared, the app checks no qualification, takes no payment and claims no safety. It sits
 * above the tutor list so it comes before the request action. Logical CSS and dir mirror it in Arabic.
 */
import React from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Panel } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'

export const STATEMENT_KEYS = [
  'l9.statement.selfDeclared',
  'l9.statement.noVerification',
  'l9.statement.noPayment',
  'l9.statement.safeguarding',
] as const

export function TutorStatements({ locale }: { locale: string }) {
  const t = createTranslator(locale)
  return (
    <Panel className="space-y-2 rounded-3xl" dir={t.dir} data-testid="tutor-statements">
      <h2 className="text-base font-semibold">{t.t('l9.statement.title')}</h2>
      <ul className="list-disc space-y-1 ps-5 text-xs text-faint">
        {STATEMENT_KEYS.map((k) => (
          <li key={k}>{t.t(k)}</li>
        ))}
      </ul>
    </Panel>
  )
}

export function TutorStatementsNote({ locale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  return <TutorStatements locale={locale ?? stored ?? 'en'} />
}
