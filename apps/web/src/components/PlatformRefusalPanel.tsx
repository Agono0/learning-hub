'use client'

/**
 * What this install refuses, and what still works (spec 25, T4).
 *
 * Every rule on this page says no to something: a managed policy, a hardened mode, a session that
 * expired, a release that is not signed the way it must be. The panel puts the case in front of
 * `refusalFacts` and shows the answer with the rule behind it. Nothing is stored and nothing is
 * sent; the payload is a text box, not a connection.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  defaultRefusalCase,
  refusalFacts,
  refusalSummary,
  type RefusalCase,
  type RefusalFact,
  type RefusalGroup,
} from '@/lib/platform-refusal-facts'

const GROUPS: Array<{ id: RefusalGroup; title: string }> = [
  { id: 'policy', title: 'A managed device' },
  { id: 'lockdown', title: 'A hardened mode' },
  { id: 'signin', title: 'A session' },
  { id: 'signing', title: 'A release' },
]

const CHECKS: Array<{ key: keyof RefusalCase; label: string }> = [
  { key: 'managedNetwork', label: 'The network is managed' },
  { key: 'metered', label: 'The connection is metered' },
  { key: 'iosLockdown', label: 'iOS Lockdown Mode is on' },
  { key: 'androidAdvancedProtection', label: 'Android Advanced Protection is on' },
  { key: 'definitiveInvalidGrant', label: 'The refresh failed with an invalid grant' },
]

const SWITCHES: Array<{ key: 'cloudSwitch' | 'deviceSwitch'; label: string }> = [
  { key: 'cloudSwitch', label: 'Cloud says export' },
  { key: 'deviceSwitch', label: 'Device says export' },
]

function FactList({ facts }: { facts: RefusalFact[] }) {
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

export function PlatformRefusalPanel() {
  const [input, setInput] = useState<RefusalCase>(() => defaultRefusalCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => refusalFacts(input), [input])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(refusalSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="What this install refuses"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        What a managed policy, a hardened mode, an expired session and a release each refuse, and
        what still works when they do. Set the case below; nothing here is applied, stored or sent.
      </p>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground">A pushed policy payload</span>
        <textarea
          className="min-h-24 rounded border px-2 py-1 font-mono text-xs"
          value={input.payloadJson}
          onChange={(event) =>
            setInput((current) => ({ ...current, payloadJson: event.target.value }))
          }
        />
      </label>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {SWITCHES.map((entry) => (
          <label key={entry.key} className="flex flex-col gap-1">
            <span className="text-muted-foreground">{entry.label}</span>
            <select
              className="rounded border px-2 py-1"
              value={input[entry.key]}
              onChange={(event) =>
                setInput((current) => ({
                  ...current,
                  [entry.key]: event.target.value as RefusalCase['cloudSwitch'],
                }))
              }
            >
              <option value="unset">unset</option>
              <option value="on">on</option>
              <option value="off">off</option>
            </select>
          </label>
        ))}
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Channel you chose</span>
          <select
            className="rounded border px-2 py-1"
            value={input.userChannel}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                userChannel: event.target.value as RefusalCase['userChannel'],
              }))
            }
          >
            <option value="stable">stable</option>
            <option value="beta">beta</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Signing in on</span>
          <select
            className="rounded border px-2 py-1"
            value={input.authPlatform}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                authPlatform: event.target.value as RefusalCase['authPlatform'],
              }))
            }
          >
            <option value="web">web</option>
            <option value="ios">iOS</option>
            <option value="android">Android</option>
            <option value="desktop">desktop</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Days since a biometric unlock</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.daysSinceBiometric}
            onChange={(event) => {
              const next = Number(event.target.value)
              setInput((current) => ({
                ...current,
                daysSinceBiometric: Number.isFinite(next) ? next : 0,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Version code</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.versionCodeCandidate}
            onChange={(event) => {
              const next = Number(event.target.value)
              setInput((current) => ({
                ...current,
                versionCodeCandidate: Number.isFinite(next) ? next : 0,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Highest published</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.previousMaxVersionCode}
            onChange={(event) => {
              const next = Number(event.target.value)
              setInput((current) => ({
                ...current,
                previousMaxVersionCode: Number.isFinite(next) ? next : 0,
              }))
            }}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground">An entitlement justification</span>
        <input
          className="rounded border px-2 py-1"
          value={input.entitlementComment}
          onChange={(event) =>
            setInput((current) => ({ ...current, entitlementComment: event.target.value }))
          }
        />
      </label>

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

      {copied === 'copied' ? <Callout tone="success">Summary copied.</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">
          The clipboard is unavailable here; select the lines above instead.
        </Callout>
      ) : null}
    </Panel>
  )
}
