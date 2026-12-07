'use client'

/**
 * How a right-to-left locale is handled (spec 25, T4).
 *
 * The questions are "which digits will this show", "what mirrors", and "what does changing the
 * language cost". The panel puts the case in front of `directionFactParts` and shows the answer
 * with the rule behind it. Every sentence comes from the `l8d-platform` lane in the reader's
 * language; this file composes no English of its own. Nothing is stored and nothing is sent.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  contextKey,
  defaultDirectionCase,
  directionFactParts,
  type DirectionCase,
  type DirectionFactPart,
} from '@/lib/platform-direction-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'
import type { DigitContext } from '@learning-hub/core/platform-rtl'

const CONTEXTS: DigitContext[] = ['user-content', 'ui-counter', 'code-or-id']

/**
 * A parameter that names another catalog key is translated here; one that is a value the rule
 * returned (a locale, a format, a number) is passed through untouched.
 */
function localize(
  t: (key: string, values?: Record<string, string | number>) => string,
  params: DirectionFactPart['params'],
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(params)) {
    out[name] =
      typeof value === 'string' && /^(word|fact|context)\./.test(value)
        ? t(`platform.direction.${value}`)
        : value
  }
  return out
}

export function PlatformDirectionPanel() {
  const { t, dir } = useAppTranslator()
  const [input, setInput] = useState<DirectionCase>(() => defaultDirectionCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const parts = useMemo(() => directionFactParts(input), [input])

  const label = useCallback(
    (part: DirectionFactPart) =>
      t(`platform.direction.${part.labelKey}`, localize(t, part.params)),
    [t],
  )
  const value = useCallback(
    (part: DirectionFactPart) =>
      t(`platform.direction.${part.valueKey}`, localize(t, part.params)),
    [t],
  )

  const copy = useCallback(async () => {
    const text = [
      t('platform.direction.summaryTitle'),
      ...parts.map((part) => `${label(part)}: ${value(part)} (${part.rule})`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [parts, label, value, t])

  return (
    <Panel
      title={t('platform.direction.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.direction.copy')}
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
              <option key={context} value={context}>
                {t(`platform.direction.context.${contextKey(context)}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.direction.numerals')}</span>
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

      <dl className="grid gap-2 text-sm sm:grid-cols-2" dir={dir}>
        {parts.map((part) => (
          <div key={part.key} className="flex flex-col gap-0.5">
            <dt className="text-tertiary">{label(part)}</dt>
            <dd>{value(part)}</dd>
            <dd className="text-xs text-tertiary" dir="ltr">
              {part.rule}
            </dd>
          </div>
        ))}
      </dl>

      {copied === 'copied' ? (
        <Callout tone="success">{t('platform.direction.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.direction.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
