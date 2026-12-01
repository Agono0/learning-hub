'use client'

/**
 * Why this card is due (spec 10.36 DBG-003): the panel that renders the chain the core builds.
 *
 * It shows the steps in order and nothing else - no verdict badge, no colour, no advice. The chain is
 * the answer, and every line names the field it came from, so a learner can learn the model instead
 * of trusting a number.
 */
import { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, Skeleton } from '@/ui'

interface Step {
  key: string
  field: string | null
  values: Record<string, string | number>
}

interface Explanation {
  verdict: string
  dueDay: string | null
  steps: Step[]
}

export function CardExplanation({ cardId }: { cardId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale ?? 'en'), [locale])
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'ready'; data: Explanation } | { kind: 'failed' }
  >({ kind: 'loading' })

  useEffect(() => {
    let live = true
    const offset = new Date().getTimezoneOffset()
    apiGet<Explanation>(`/api/cards/${cardId}/explanation?offsetMinutes=${offset}`)
      .then((data) => live && setState({ kind: 'ready', data }))
      .catch(() => live && setState({ kind: 'failed' }))
    return () => {
      live = false
    }
  }, [cardId])

  if (state.kind === 'loading') return <Skeleton className="h-24 w-full" />
  if (state.kind === 'failed') {
    return <Callout tone="warning">{t('l6.explain.unavailable')}</Callout>
  }

  return (
    <div dir={dir} className="space-y-2 text-sm">
      <ol className="space-y-1.5">
        {state.data.steps.map((step, index) => (
          <li key={`${step.key}-${index}`} className="flex items-start gap-2">
            <span className="mt-0.5 font-mono text-xs text-tertiary">{index + 1}</span>
            <span>
              {t(step.key, step.values)}
              {step.field && (
                <span className="ms-1 font-mono text-xs text-tertiary">{step.field}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
