'use client'

/**
 * What an update will do, answered from the platform rules (spec 25, T4).
 *
 * The questions after an update prompt are "what did it verify", "when may it apply" and "what can
 * it touch". This panel puts the case in front of `updateFacts` and shows the answer with the rule
 * behind it, then lists the rules that hold whatever the case is. Nothing is stored and nothing is
 * sent: the case is a handful of switches the person sets here.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  updateSummary,
  type UpdateCase,
  type UpdateFact,
  type UpdateGroup,
} from '@/lib/platform-update-facts'

const GROUPS: Array<{ id: UpdateGroup; title: string }> = [
  { id: 'verify', title: 'What it verifies' },
  { id: 'apply', title: 'When it may apply' },
  { id: 'install', title: 'What an install or uninstall may touch' },
  { id: 'release', title: 'What a release has to satisfy' },
]

const KINDS: Array<{ id: UpdateCase['updateKind']; label: string }> = [
  { id: 'regular', label: 'Regular' },
  { id: 'security', label: 'Security' },
  { id: 'critical-security', label: 'Critical security' },
]

function FactList({ facts }: { facts: UpdateFact[] }) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{fact.label}</dt>
          <dd>{fact.value}</dd>
          <dd className="text-xs text-muted-foreground">{fact.rule}</dd>
        </div>
      ))}
    </dl>
  )
}

const CHECKS: Array<{ key: keyof UpdateCase; label: string }> = [
  { key: 'manifestSignatureOk', label: 'The manifest signature verified' },
  { key: 'fileHashesOk', label: 'Every file hash matched' },
  { key: 'sessionActive', label: 'A session with unsaved work is open' },
  { key: 'metered', label: 'The connection is metered' },
  { key: 'deltaApplies', label: 'The delta applies' },
  { key: 'enterpriseDisablesDeferral', label: 'A managing policy forbids deferral' },
]

const NUMBERS: Array<{ key: keyof UpdateCase; label: string }> = [
  { key: 'runningVersion', label: 'Running version' },
  { key: 'offeredVersion', label: 'Version on offer' },
  { key: 'refetchesSoFar', label: 'Corrupt downloads re-fetched' },
  { key: 'failuresInARow', label: 'Failures in a row' },
  { key: 'deferralAgeDays', label: 'Deferred for (days)' },
  { key: 'certDaysRemaining', label: 'Signing certificate (days left)' },
]

export function PlatformUpdatePanel() {
  const [input, setInput] = useState<UpdateCase>(() => defaultUpdateCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => updateFacts(input), [input])
  const standing = useMemo(() => standingUpdateRules(), [])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(updateSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="Updates"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        What the platform layer does with an update, and the rule behind each answer. Set the case
        below; nothing here installs anything, stores anything, or leaves the device.
      </p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Channel</span>
          <select
            className="rounded border px-2 py-1"
            value={input.channel}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                channel: event.target.value as UpdateCase['channel'],
              }))
            }
          >
            <option value="stable">stable</option>
            <option value="nightly">nightly</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Kind of update</span>
          <select
            className="rounded border px-2 py-1"
            value={input.updateKind}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                updateKind: event.target.value as UpdateCase['updateKind'],
              }))
            }
          >
            {KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </select>
        </label>
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-muted-foreground">{field.label}</span>
            <input
              className="rounded border px-2 py-1"
              type="number"
              min={0}
              value={String(input[field.key])}
              onChange={(event) => {
                const next = Number(event.target.value)
                setInput((current) => ({
                  ...current,
                  [field.key]: Number.isFinite(next) ? next : 0,
                }))
              }}
            />
          </label>
        ))}
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {CHECKS.map((check) => (
          <label key={check.key} className="flex items-center gap-2">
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

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group.title}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Whatever the case is
        </h3>
        <FactList facts={standing} />
      </div>

      {copied === 'copied' ? <Callout tone="success">Summary copied.</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">
          The clipboard is unavailable here; select the lines above instead.
        </Callout>
      ) : null}
    </Panel>
  )
}
