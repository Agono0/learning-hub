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
import {
  browserFacts,
  browserSummary,
  defaultBrowserCase,
  type BrowserCase,
  type BrowserFact,
} from '@/lib/platform-browser-facts'

const CHECKS: Array<{ key: keyof BrowserCase; label: string }> = [
  { key: 'installed', label: 'The app is already installed' },
  { key: 'dev', label: 'This is a development build' },
  { key: 'unpaired', label: 'The extension is unpaired' },
]

export function PlatformBrowserPanel() {
  const [input, setInput] = useState<BrowserCase>(() => defaultBrowserCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => browserFacts(input), [input])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(browserSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="The browser install"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-tertiary">
        What the install and the extension do, and the rule behind each answer. Set the case below;
        nothing here installs anything, stores anything, or leaves the device.
      </p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Visits</span>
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
          <span className="text-tertiary">Prompt dismissed, days ago</span>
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
          <label key={check.key} className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={Boolean(input[check.key])}
              onChange={(event) =>
                setInput((current) => ({ ...current, [check.key]: event.target.checked }))
              }
            />
            {check.label}
          </label>
        ))}
      </div>

      <FactList facts={facts} />

      {copied === 'copied' ? <Callout tone="success">Summary copied.</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">
          The clipboard is unavailable here; select the lines above instead.
        </Callout>
      ) : null}
    </Panel>
  )
}

function FactList({ facts }: { facts: BrowserFact[] }) {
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
