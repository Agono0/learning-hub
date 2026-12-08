'use client'

/**
 * What the browser install and the extension do (spec 25, T4).
 *
 * The questions are "when will it ask me to install", "what does it keep", and "what may the
 * extension see". The panel puts the case in front of `browserFacts` and shows the answer with the
 * rule behind it. Nothing is stored and nothing is sent.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'
import { defaultBrowserCase, type BrowserCase } from '@/lib/platform-browser-facts'
import { browserFactLines, browserSummary, type BrowserLine } from './platform-browser-copy'

const CHECKS: Array<{ key: keyof BrowserCase; labelKey: string }> = [
  { key: 'installed', labelKey: 'platform.browser.check.installed' },
  { key: 'dev', labelKey: 'platform.browser.check.dev' },
  { key: 'unpaired', labelKey: 'platform.browser.check.unpaired' },
]

export function PlatformBrowserPanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState<BrowserCase>(() => defaultBrowserCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => browserFactLines(input, t), [input, t])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(browserSummary(input, t))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, t])

  return (
    <Panel
      title={t('platform.browser.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.copy.summary')}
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
            {t(check.labelKey)}
          </label>
        ))}
      </div>

      <FactList facts={facts} />

      {copied === 'copied' ? <Callout tone="success">{t('platform.copy.done')}</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}

function FactList({ facts }: { facts: BrowserLine[] }) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">{fact.label}</dt>
          <dd>{fact.value}</dd>
          <dd className="text-xs text-tertiary">{fact.rule}</dd>
        </div>
      ))}
    </dl>
  )
}
