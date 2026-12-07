'use client'

/**
 * What the browser install and the extension do (spec 25, T4).
 *
 * The questions are "when will it ask me to install", "what does it keep", and "what may the
 * extension see". The panel puts the case in front of `browserFactParts` and shows the answer with
 * the rule behind it. Every sentence comes from the `l8d-platform` lane in the reader's language;
 * this file composes no English of its own. Nothing is stored and nothing is sent.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  browserFactParts,
  defaultBrowserCase,
  type BrowserCase,
  type BrowserFactPart,
} from '@/lib/platform-browser-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

type Translate = (key: string, values?: Record<string, string | number>) => string

const CHECKS: Array<{ key: 'installed' | 'dev' | 'unpaired'; labelKey: string }> = [
  { key: 'installed', labelKey: 'check.installed' },
  { key: 'dev', labelKey: 'check.dev' },
  { key: 'unpaired', labelKey: 'check.unpaired' },
]

/**
 * A parameter that names another catalog key is translated here; one that is a value the rule
 * returned (a count, a surface, a locale) is passed through untouched.
 */
function localize(
  t: Translate,
  params: BrowserFactPart['params'],
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(params)) {
    out[name] =
      typeof value === 'string' && /^(word|fact|reason)\./.test(value)
        ? t(`platform.browser.${value}`)
        : value
  }
  return out
}

export function PlatformBrowserPanel() {
  const { t, dir } = useAppTranslator()
  const [input, setInput] = useState<BrowserCase>(() => defaultBrowserCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const parts = useMemo(() => browserFactParts(input), [input])

  const label = useCallback(
    (part: BrowserFactPart) => t(`platform.browser.${part.labelKey}`, localize(t, part.params)),
    [t],
  )
  const value = useCallback(
    (part: BrowserFactPart) => t(`platform.browser.${part.valueKey}`, localize(t, part.params)),
    [t],
  )

  const copy = useCallback(async () => {
    const text = [
      t('platform.browser.summaryTitle'),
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
      title={t('platform.browser.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.browser.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.browser.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.browser.visits')}</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.visits}
            onChange={(event) => {
              const next = Number(event.target.value)
              setInput((current) => ({
                ...current,
                visits: Number.isFinite(next) ? next : 0,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.browser.dismissed')}</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.dismissedDaysAgo ?? ''}
            onChange={(event) => {
              const raw = event.target.value
              const next = Number(raw)
              setInput((current) => ({
                ...current,
                dismissedDaysAgo: raw === '' || !Number.isFinite(next) ? null : next,
              }))
            }}
          />
        </label>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {CHECKS.map((check) => (
          <label
            key={check.key}
            className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11"
          >
            <input
              type="checkbox"
              checked={Boolean(input[check.key])}
              onChange={(event) =>
                setInput((current) => ({ ...current, [check.key]: event.target.checked }))
              }
            />
            {t(`platform.browser.${check.labelKey}`)}
          </label>
        ))}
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
        <Callout tone="success">{t('platform.browser.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.browser.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
