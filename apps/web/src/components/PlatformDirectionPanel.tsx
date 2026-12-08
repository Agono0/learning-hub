'use client'

/**
 * How a right-to-left locale is handled (spec 25, T4).
 *
 * The questions are "which digits will this show", "what mirrors", and "what does changing the
 * language cost". The panel puts the case in front of `directionFacts` and shows the answer with
 * the rule behind it. Nothing is stored and nothing is sent.
 *
 * Every sentence here is one literal `t()` call with the key written out in full (#2743). The facts
 * module answers with values and flags and no words at all, and this file is the only place that
 * turns them into sentences - so the panel reads in either interface language, and
 * `gen-surface-catalogs` can see every key, which it cannot do for a key held in a variable.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  defaultDirectionCase,
  directionSummary,
  type DirectionCase,
} from '@/lib/platform-direction-facts'
import { CONTEXTS, directionLines } from './platform-direction-copy'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--c6-platform-server'
import type { DigitContext } from '@learning-hub/core/platform-rtl'

export function PlatformDirectionPanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState<DirectionCase>(() => defaultDirectionCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const lines = useMemo(() => directionLines(input, t), [input, t])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(
        directionSummary(t('c6.direction.summary.title'), lines),
      )
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [lines, t])

  return (
    <Panel
      title={t('c6.direction.title')}
      description={t('c6.direction.subtitle')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('c6.direction.copy')}
        </Button>
      }
    >
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('c6.direction.field.context')}</span>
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
              <option key={context} value={context}>
                {context === 'user-content'
                  ? t('c6.direction.context.user-content')
                  : context === 'ui-counter'
                    ? t('c6.direction.context.ui-counter')
                    : t('c6.direction.context.code-or-id')}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('c6.direction.field.numerals')}</span>
          <input
            className="rounded border px-2 py-1"
            value={input.localeNumerals}
            onChange={(event) =>
              setInput((current) => ({ ...current, localeNumerals: event.target.value }))
            }
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('c6.direction.field.number')}</span>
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
        {lines.map((line) => (
          <div key={line.rule} className="flex flex-col gap-0.5">
            <dt className="text-tertiary">{line.label}</dt>
            <dd>{line.value}</dd>
            <dd className="text-xs text-tertiary">{line.rule}</dd>
          </div>
        ))}
      </dl>

      {copied === 'copied' ? (
        <Callout tone="success">{t('c6.direction.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('c6.direction.copyFailed')}</Callout>
      ) : null}
    </Panel>
  )
}
