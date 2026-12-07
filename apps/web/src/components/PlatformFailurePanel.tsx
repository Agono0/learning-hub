'use client'

/**
 * What happens when something fails, answered from the platform rules (spec 25, T4).
 *
 * The questions a person actually asks after a failure are "did I lose anything" and "what will it
 * do to me next". This panel puts the case in front of `failureFacts` and shows the answer with the
 * rule that produced it, then lists the rules that hold whatever the case is. Nothing is stored,
 * nothing is sent: the case is a handful of numbers the person sets, and the answers are computed
 * from the same core modules the app runs on.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  defaultFailureCase,
  failureFacts,
  failureSummary,
  standingFailureRules,
  type FailureCase,
  type FailureFact,
  type FailureGroup,
  type FailurePlatform,
} from '@/lib/platform-failure-facts'
import { readerTodayKey } from '@/lib/reader-day'

const GROUPS: Array<{ id: FailureGroup; title: string }> = [
  { id: 'permission', title: 'A permission is refused' },
  { id: 'crash', title: 'Something crashes' },
  { id: 'recovery', title: 'What survives the crash' },
  { id: 'version', title: 'This platform is too old' },
]

const PLATFORMS: Array<{ id: FailurePlatform; label: string }> = [
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
  { id: 'macos', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'browser', label: 'Browser' },
]

function todayIso(): string {
  return readerTodayKey()
}

function FactList({ facts }: { facts: FailureFact[] }) {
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

export function PlatformFailurePanel() {
  const [input, setInput] = useState<FailureCase>(() => defaultFailureCase(todayIso()))
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  // "Today" is read at render, not captured when the panel mounted: a page left open past midnight
  // used to answer the banner question about yesterday while the label still said today.
  const today = todayIso()
  const facts = useMemo(() => failureFacts({ ...input, today }), [input, today])
  const standing = useMemo(() => standingFailureRules(), [])

  const setNumber = useCallback(
    (key: keyof FailureCase) => (event: { target: { value: string } }) => {
      const next = Number(event.target.value)
      setInput((current) => ({ ...current, [key]: Number.isFinite(next) ? next : 0 }))
    },
    [],
  )

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(failureSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="When something fails"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-tertiary">
        What the platform layer does in each case, and the rule behind it. Set the case below; the
        answers come from the app&apos;s own rules, computed here and not sent anywhere.
      </p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Platform</span>
          <select
            className="rounded border px-2 py-1"
            value={input.platform ?? ''}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                platform: (event.target.value || null) as FailurePlatform | null,
              }))
            }
          >
            <option value="">Not set</option>
            {PLATFORMS.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Version</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.version ?? ''}
            onChange={(event) => {
              const next = Number(event.target.value)
              setInput((current) => ({
                ...current,
                version: event.target.value === '' || !Number.isFinite(next) ? null : next,
              }))
            }}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Bluetooth refusals this session</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            max={5}
            value={input.bleDenialsThisSession}
            onChange={setNumber('bleDenialsThisSession')}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Crashes in five minutes</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            max={9}
            value={input.crashesLastFiveMinutes}
            onChange={setNumber('crashesLastFiveMinutes')}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Crashes within a minute of launch</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            max={9}
            value={input.launchCrashesLastMinute}
            onChange={setNumber('launchCrashesLastMinute')}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Background failures in a row</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            max={9}
            value={input.backgroundFailuresInARow}
            onChange={setNumber('backgroundFailuresInARow')}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={input.iosBannerLastShownDay === today}
          onChange={(event) =>
            setInput((current) => ({
              ...current,
              iosBannerLastShownDay: event.target.checked ? today : null,
            }))
          }
        />
        The local-network banner already showed today
      </label>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {group.title}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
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
