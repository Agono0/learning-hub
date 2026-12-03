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
import {
  defaultDirectionCase,
  directionFacts,
  directionSummary,
  type DirectionCase,
} from '@/lib/platform-direction-facts'
import type { DigitContext } from '@learning-hub/core/platform-rtl'

const CONTEXTS: Array<{ id: DigitContext; label: string }> = [
  { id: 'user-content', label: 'Text the person typed' },
  { id: 'ui-counter', label: 'An interface counter' },
  { id: 'code-or-id', label: 'A code, an ID or a pairing string' },
]

export function PlatformDirectionPanel() {
  const [input, setInput] = useState<DirectionCase>(() => defaultDirectionCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => directionFacts(input), [input])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(directionSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="A right-to-left interface"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        What the platform layer does with direction, digits and a language change, and the rule
        behind each answer. Nothing here is stored, sent, or changed.
      </p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Digits for</span>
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
                {context.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Interface numerals</span>
          <input
            className="rounded border px-2 py-1"
            value={input.localeNumerals}
            onChange={(event) =>
              setInput((current) => ({ ...current, localeNumerals: event.target.value }))
            }
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">A number, as typed</span>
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
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd>{fact.value}</dd>
            <dd className="text-xs text-muted-foreground">{fact.rule}</dd>
          </div>
        ))}
      </dl>

      {copied === 'copied' ? <Callout tone="success">Summary copied.</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">
          The clipboard is unavailable here; select the lines above instead.
        </Callout>
      ) : null}
    </Panel>
  )
}
