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
import {
  defaultSurfaceCase,
  standingSurfaceRules,
  surfaceFacts,
  type SurfaceCase,
  type SurfaceFactPart,
  type SurfaceGroup,
} from '@/lib/platform-surface-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

const GROUPS: SurfaceGroup[] = ['layout', 'window', 'desktop', 'mobile', 'webview', 'shells']

const PLATFORMS: Array<{ id: SurfaceCase['platform']; labelKey: string }> = [
  { id: 'web', labelKey: 'chrome.option.web' },
  { id: 'android', labelKey: 'chrome.option.android' },
  { id: 'ios', labelKey: 'chrome.option.ios' },
  { id: 'desktop', labelKey: 'chrome.option.desktop' },
]

const SECOND_LAUNCH: Array<{ id: SurfaceCase['secondLaunchState']; labelKey: string }> = [
  { id: 'running-unlocked', labelKey: 'chrome.option.runningUnlocked' },
  { id: 'running-locked', labelKey: 'chrome.option.runningLocked' },
  { id: 'stale-marker', labelKey: 'chrome.option.staleMarker' },
]

const CHECKS: Array<{ key: keyof SurfaceCase; labelKey: string }> = [
  { key: 'savedWindowOffscreen', labelKey: 'chrome.check.savedWindowOffscreen' },
  { key: 'savedFullscreen', labelKey: 'chrome.check.savedFullscreen' },
  { key: 'savedDisplayConnected', labelKey: 'chrome.check.savedDisplayConnected' },
  { key: 'keepRunningInBackground', labelKey: 'chrome.check.keepRunningInBackground' },
  { key: 'sessionOrSyncActive', labelKey: 'chrome.check.sessionOrSyncActive' },
  { key: 'modalOpen', labelKey: 'chrome.check.modalOpen' },
  { key: 'belowMinimumWebview', labelKey: 'chrome.check.belowMinimumWebview' },
  { key: 'overMemoryBudget', labelKey: 'chrome.check.overMemoryBudget' },
  { key: 'cachesTrimmable', labelKey: 'chrome.check.cachesTrimmable' },
  { key: 'deviceOwner', labelKey: 'chrome.check.deviceOwner' },
  { key: 'lockTaskPermitted', labelKey: 'chrome.check.lockTaskPermitted' },
  { key: 'sideloadGrant', labelKey: 'chrome.check.sideloadGrant' },
  { key: 'hasRealData', labelKey: 'chrome.check.hasRealData' },
  { key: 'privateMode', labelKey: 'chrome.check.privateMode' },
]

const NUMBERS: Array<{ key: keyof SurfaceCase; labelKey: string }> = [
  { key: 'viewportWidth', labelKey: 'chrome.field.viewport' },
  { key: 'screenWidth', labelKey: 'chrome.field.screenWidth' },
  { key: 'screenHeight', labelKey: 'chrome.field.screenHeight' },
  { key: 'webviewCrashes', labelKey: 'chrome.field.crashes' },
]

type Translate = (key: string, values?: Record<string, string | number>) => string

/**
 * A parameter that names another catalog key is translated here; one that is a value a rule
 * returned (an enum token, a count, a width) is passed through untouched, because it is the token
 * the code uses and not prose.
 */
function localize(
  t: Translate,
  params: SurfaceFactPart['valueParams'],
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(params ?? {})) {
    out[name] =
      typeof value === 'string' && /^word\./.test(value) ? t(`platform.surface.${value}`) : value
  }
  return out
}

/** The parameters a line hands its sentence, with every list joined by the separator it names. */
function renderParams(t: Translate, fact: SurfaceFactPart): Record<string, string | number> {
  const out = localize(t, fact.valueParams)
  for (const [name, list] of Object.entries(fact.lists ?? {})) {
    out[name] = list.items
      .map((item) =>
        item.text !== undefined ? item.text : t(`platform.surface.${item.key}`, localize(t, item.params)),
      )
      .join(t(`platform.surface.${list.joinKey}`))
  }
  return out
}

function FactList({
  facts,
  t,
  dir,
}: {
  facts: SurfaceFactPart[]
  t: Translate
  dir: 'ltr' | 'rtl'
}) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2" dir={dir}>
      {facts.map((fact) => {
        const params = renderParams(t, fact)
        return (
          <div key={fact.key} className="flex flex-col gap-0.5">
            <dt className="text-tertiary">
              {t(`platform.surface.${fact.labelKey}`, { ...params, ...localize(t, fact.labelParams) })}
            </dt>
            <dd>{t(`platform.surface.${fact.valueKey}`, params)}</dd>
            <dd className="text-xs text-tertiary" dir="ltr">
              {fact.rule}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export function PlatformSurfacePanel() {
  const [input, setInput] = useState<SurfaceCase>(() => defaultSurfaceCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const { t, dir } = useAppTranslator()
  const facts = useMemo(() => surfaceFacts(input), [input])
  const standing = useMemo(() => standingSurfaceRules(), [])

  const copy = useCallback(async () => {
    try {
      const all = [...facts, ...standing]
      const text = [
        t('platform.surface.chrome.summaryTitle'),
        ...all.map((fact) => {
          const params = renderParams(t, fact)
          const label = t(`platform.surface.${fact.labelKey}`, {
            ...params,
            ...localize(t, fact.labelParams),
          })
          return `${label}: ${t(`platform.surface.${fact.valueKey}`, params)} (${fact.rule})`
        }),
      ].join('\n')
      await navigator.clipboard.writeText(text)
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [facts, standing, t])

  return (
    <Panel
      title={t('platform.surface.chrome.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.surface.chrome.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.surface.chrome.subtitle')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{t(`platform.surface.${field.labelKey}`)}</span>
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
          <span className="text-tertiary">{t('platform.surface.chrome.field.build')}</span>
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
                {t(`platform.surface.${platform.labelKey}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.surface.chrome.field.secondLaunch')}</span>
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
                {t(`platform.surface.${state.labelKey}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-tertiary">{t('platform.surface.chrome.field.link')}</span>
          <input
            className="rounded border px-2 py-1"
            type="url"
            dir="ltr"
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
            {t(`platform.surface.${check.labelKey}`)}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(`platform.surface.chrome.group.${group}`)}
          </h3>
          {group === 'shells' ? (
            <p className="text-sm text-secondary" data-testid="shell-parity-statement">
              {t('platform.surface.chrome.parityStatement')}
            </p>
          ) : null}
          <FactList facts={facts.filter((fact) => fact.group === group)} t={t} dir={dir} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('platform.surface.chrome.whatever')}
        </h3>
        <FactList facts={standing} t={t} dir={dir} />
      </div>

      {copied === 'copied' ? (
        <Callout tone="success">{t('platform.surface.chrome.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.surface.chrome.copyFailed')}</Callout>
      ) : null}
    </Panel>
  )
}
