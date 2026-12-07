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
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'
import {
  SHELL_PARITY_STATEMENT,
  defaultSurfaceCase,
  standingSurfaceRules,
  surfaceFacts,
  surfaceSummary,
  type SurfaceCase,
  type SurfaceFact,
  type SurfaceGroup,
  type Translate,
} from '@/lib/platform-surface-facts'

const GROUPS: Array<{ id: SurfaceGroup; titleKey: string }> = [
  { id: 'layout', titleKey: 'platform.surface.group.layout' },
  { id: 'window', titleKey: 'platform.surface.group.window' },
  { id: 'desktop', titleKey: 'platform.surface.group.desktop' },
  { id: 'mobile', titleKey: 'platform.surface.group.mobile' },
  { id: 'webview', titleKey: 'platform.surface.group.webview' },
  { id: 'shells', titleKey: 'platform.surface.group.shells' },
]

const PLATFORMS: Array<{ id: SurfaceCase['platform']; labelKey: string }> = [
  { id: 'web', labelKey: 'platform.surface.platform.web' },
  { id: 'android', labelKey: 'platform.surface.platform.android' },
  { id: 'ios', labelKey: 'platform.surface.platform.ios' },
  { id: 'desktop', labelKey: 'platform.surface.platform.desktop' },
]

const SECOND_LAUNCH: Array<{ id: SurfaceCase['secondLaunchState']; labelKey: string }> = [
  { id: 'running-unlocked', labelKey: 'platform.surface.second.running-unlocked' },
  { id: 'running-locked', labelKey: 'platform.surface.second.running-locked' },
  { id: 'stale-marker', labelKey: 'platform.surface.second.stale-marker' },
]

const CHECKS: Array<{ key: keyof SurfaceCase; labelKey: string }> = [
  { key: 'savedWindowOffscreen', labelKey: 'platform.surface.check.savedWindowOffscreen' },
  { key: 'savedFullscreen', labelKey: 'platform.surface.check.savedFullscreen' },
  { key: 'savedDisplayConnected', labelKey: 'platform.surface.check.savedDisplayConnected' },
  { key: 'keepRunningInBackground', labelKey: 'platform.surface.check.keepRunningInBackground' },
  { key: 'sessionOrSyncActive', labelKey: 'platform.surface.check.sessionOrSyncActive' },
  { key: 'modalOpen', labelKey: 'platform.surface.check.modalOpen' },
  { key: 'belowMinimumWebview', labelKey: 'platform.surface.check.belowMinimumWebview' },
  { key: 'overMemoryBudget', labelKey: 'platform.surface.check.overMemoryBudget' },
  { key: 'cachesTrimmable', labelKey: 'platform.surface.check.cachesTrimmable' },
  { key: 'deviceOwner', labelKey: 'platform.surface.check.deviceOwner' },
  { key: 'lockTaskPermitted', labelKey: 'platform.surface.check.lockTaskPermitted' },
  { key: 'sideloadGrant', labelKey: 'platform.surface.check.sideloadGrant' },
  { key: 'hasRealData', labelKey: 'platform.surface.check.hasRealData' },
  { key: 'privateMode', labelKey: 'platform.surface.check.privateMode' },
]

const NUMBERS: Array<{ key: keyof SurfaceCase; labelKey: string }> = [
  { key: 'viewportWidth', labelKey: 'platform.surface.number.viewportWidth' },
  { key: 'screenWidth', labelKey: 'platform.surface.number.screenWidth' },
  { key: 'screenHeight', labelKey: 'platform.surface.number.screenHeight' },
  { key: 'webviewCrashes', labelKey: 'platform.surface.number.webviewCrashes' },
]

function FactList({ facts, t }: { facts: SurfaceFact[]; t: Translate }) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">{renderMessage(fact.label, t)}</dt>
          <dd>{renderMessage(fact.value, t)}</dd>
          <dd className="text-xs text-tertiary">{fact.rule}</dd>
        </div>
      ))}
    </dl>
  )
}

export function PlatformSurfacePanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState<SurfaceCase>(() => defaultSurfaceCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => surfaceFacts(input), [input])
  const standing = useMemo(() => standingSurfaceRules(), [])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(surfaceSummary(input, t))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, t])

  return (
    <Panel
      title={t('platform.surface.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.copy.summary')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.surface.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{t(field.labelKey)}</span>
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
          <span className="text-tertiary">{t('platform.surface.build')}</span>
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
                {t(platform.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.surface.secondLaunch')}</span>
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
                {t(state.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-tertiary">{t('platform.surface.link')}</span>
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
            {t(check.labelKey)}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(group.titleKey)}
          </h3>
          {group.id === 'shells' ? (
            <p className="text-sm text-secondary" data-testid="shell-parity-statement">
              {SHELL_PARITY_STATEMENT}
            </p>
          ) : null}
          <FactList facts={facts.filter((fact) => fact.group === group.id)} t={t} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('platform.surface.standing')}
        </h3>
        <FactList facts={standing} t={t} />
      </div>

      {copied === 'copied' ? <Callout tone="success">{t('platform.copy.done')}</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
