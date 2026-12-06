'use client'

/**
 * How the app behaves on this screen and in this window (spec 25, T4).
 *
 * The questions behind this page are "what does the layout do at this width", "what will this
 * window remember", and "what will the shell let a page do". The panel puts the case in front of
 * `surfaceFacts` and shows the answer with the rule behind it, then lists the rules that hold
 * whatever the case is. Nothing is stored and nothing is sent.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import {
  SHELL_PARITY_STATEMENT,
  defaultSurfaceCase,
  standingSurfaceRules,
  surfaceFacts,
  surfaceSummary,
  type SurfaceCase,
  type SurfaceFact,
  type SurfaceGroup,
} from '@/lib/platform-surface-facts'

const GROUPS: Array<{ id: SurfaceGroup; title: string }> = [
  { id: 'layout', title: 'On this screen' },
  { id: 'window', title: 'In this window' },
  { id: 'desktop', title: 'On the desktop build' },
  { id: 'mobile', title: 'On the mobile builds' },
  { id: 'webview', title: 'Inside the shell' },
  { id: 'shells', title: 'Across the three shells' },
]

const PLATFORMS: Array<{ id: SurfaceCase['platform']; label: string }> = [
  { id: 'web', label: 'Web' },
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
  { id: 'desktop', label: 'Desktop' },
]

const SECOND_LAUNCH: Array<{ id: SurfaceCase['secondLaunchState']; label: string }> = [
  { id: 'running-unlocked', label: 'Already running, unlocked' },
  { id: 'running-locked', label: 'Already running, locked' },
  { id: 'stale-marker', label: 'A stale marker after a crash' },
]

const CHECKS: Array<{ key: keyof SurfaceCase; label: string }> = [
  { key: 'savedWindowOffscreen', label: 'The saved window position is off every display' },
  { key: 'savedFullscreen', label: 'The saved window mode was fullscreen' },
  { key: 'savedDisplayConnected', label: 'That display is still connected' },
  { key: 'keepRunningInBackground', label: 'Keep running in the tray when closed' },
  { key: 'sessionOrSyncActive', label: 'A session or sync is running' },
  { key: 'modalOpen', label: 'A modal is open' },
  { key: 'belowMinimumWebview', label: 'The webview is below the minimum version' },
  { key: 'overMemoryBudget', label: 'The webview is over its memory budget' },
  { key: 'cachesTrimmable', label: 'Caches can still be trimmed' },
  { key: 'deviceOwner', label: 'This device is the device owner' },
  { key: 'lockTaskPermitted', label: 'Lock-task mode is permitted' },
  { key: 'sideloadGrant', label: 'The sideload grant is present' },
  { key: 'hasRealData', label: 'Real data exists' },
  { key: 'privateMode', label: 'Private mode' },
]

const NUMBERS: Array<{ key: keyof SurfaceCase; label: string }> = [
  { key: 'viewportWidth', label: 'Viewport width (logical px)' },
  { key: 'screenWidth', label: 'Display width' },
  { key: 'screenHeight', label: 'Display height' },
  { key: 'webviewCrashes', label: 'Webview crashes in a minute' },
]

function FactList({ facts }: { facts: SurfaceFact[] }) {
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

export function PlatformSurfacePanel() {
  const [input, setInput] = useState<SurfaceCase>(() => defaultSurfaceCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => surfaceFacts(input), [input])
  const standing = useMemo(() => standingSurfaceRules(), [])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(surfaceSummary(input))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title="Screens and windows"
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          Copy summary
        </Button>
      }
    >
      <p className="text-sm text-tertiary">
        What the platform layer does with the screen it is on, the window it is in, and the shell
        around the page. Set the case below; nothing here is stored, sent, or changed.
      </p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{field.label}</span>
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
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Build</span>
          <select
            className="rounded border px-2 py-1"
            value={input.platform}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                platform: event.target.value as SurfaceCase['platform'],
              }))
            }
          >
            {PLATFORMS.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {platform.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">Second launch</span>
          <select
            className="rounded border px-2 py-1"
            value={input.secondLaunchState}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                secondLaunchState: event.target.value as SurfaceCase['secondLaunchState'],
              }))
            }
          >
            {SECOND_LAUNCH.map((state) => (
              <option key={state.id} value={state.id}>
                {state.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-tertiary">A link to open</span>
          <input
            className="rounded border px-2 py-1"
            type="url"
            value={input.linkUrl}
            onChange={(event) =>
              setInput((current) => ({ ...current, linkUrl: event.target.value }))
            }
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

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {group.title}
          </h3>
          {group.id === 'shells' ? (
            <p className="text-sm text-secondary" data-testid="shell-parity-statement">
              {SHELL_PARITY_STATEMENT}
            </p>
          ) : null}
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
