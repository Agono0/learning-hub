'use client'

/**
 * How a right-to-left locale is handled (spec 25, T4).
 *
 * The questions are "which digits will this show", "what mirrors", and "what does changing the
 * language cost". The panel puts the case in front of `directionFacts` and shows the answer with
 * the rule behind it. Nothing is stored and nothing is sent.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'
import {
  defaultDirectionCase,
  directionFacts,
  directionSummary,
  type DirectionCase,
} from '@/lib/platform-direction-facts'
import type { DigitContext } from '@learning-hub/core/platform-rtl'
import { renderMessage } from '@learning-hub/core/i18n/message'

const CONTEXTS: Array<{ id: DigitContext; labelKey: string }> = [
  { id: 'user-content', labelKey: 'platform.direction.context.user-content' },
  { id: 'ui-counter', labelKey: 'platform.direction.context.ui-counter' },
  { id: 'code-or-id', labelKey: 'platform.direction.context.code-or-id' },
]

export function PlatformDirectionPanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState<DirectionCase>(() => defaultDirectionCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => directionFacts(input), [input])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(directionSummary(input, t))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, t])

  return (
    <Panel
      title={t('platform.direction.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.copy.summary')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.direction.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.direction.digitsFor')}</span>
          <select
            className="rounded border px-2 py-1"
            value={input.context}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                context: event.target.value as DigitContext,
              }))
            }
          >
            {CONTEXTS.map((context) => (
              <option key={context.id} value={context.id}>
                {t(context.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.direction.localeNumerals')}</span>
          <input
            className="rounded border px-2 py-1"
            value={input.localeNumerals}
            onChange={(event) =>
              setInput((current) => ({ ...current, localeNumerals: event.target.value }))
            }
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.direction.numberInput')}</span>
          <input
            className="rounded border px-2 py-1"
            value={input.numberInput}
            onChange={(event) =>
              setInput((current) => ({ ...current, numberInput: event.target.value }))
            }
          />
        </label>
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.key} className="flex flex-col gap-0.5">
            <dt className="text-tertiary">{renderMessage(fact.label, t)}</dt>
            <dd>{renderMessage(fact.value, t)}</dd>
            <dd className="text-xs text-tertiary">{fact.rule}</dd>
          </div>
        ))}
      </dl>

      {copied === 'copied' ? <Callout tone="success">{t('platform.copy.done')}</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
