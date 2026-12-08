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
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'
import {
  defaultFailureCase,
  failureFacts,
  failureSummary,
  standingFailureRules,
  type FailureCase,
  type FailureFact,
  type FailureGroup,
  type FailurePlatform,
  type VersionSupportCopy,
} from '@/lib/platform-failure-facts'
import { readerTodayKey } from '@/lib/reader-day'

/**
 * The three answers a reader meets before naming a device.
 *
 * `failureFacts` decides them and takes the words from the copy this component hands it. The map is
 * here rather than in that file because a key built by a ternary or held in a bare variable is
 * invisible to `scripts/gen-surface-catalogs.mjs`, and a key that reaches no subset is painted as
 * the dotted key itself - in English too, because the fallback chain ends at the key.
 */
const VERSION_SUPPORT_KEY = {
  noPlatform: 'platform.failure.fact.versionSupport.value.noPlatform',
  noVersion: 'platform.failure.fact.versionSupport.value.noVersion',
  unreported: 'platform.failure.fact.versionSupport.value.unreported',
} as const

const GROUPS: Array<{ id: FailureGroup; titleKey: string }> = [
  { id: 'permission', titleKey: 'platform.failure.group.permission' },
  { id: 'crash', titleKey: 'platform.failure.group.crash' },
  { id: 'recovery', titleKey: 'platform.failure.group.recovery' },
  { id: 'version', titleKey: 'platform.failure.group.version' },
]

const PLATFORMS: Array<{ id: FailurePlatform; labelKey: string }> = [
  { id: 'android', labelKey: 'platform.failure.option.android' },
  { id: 'ios', labelKey: 'platform.failure.option.ios' },
  { id: 'macos', labelKey: 'platform.failure.option.macos' },
  { id: 'windows', labelKey: 'platform.failure.option.windows' },
  { id: 'browser', labelKey: 'platform.failure.option.browser' },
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
  const { t } = useAppTranslator()
  const [input, setInput] = useState<FailureCase>(() => defaultFailureCase(todayIso()))
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  // "Today" is read at render, not captured when the panel mounted: a page left open past midnight
  // used to answer the banner question about yesterday while the label still said today.
  const today = todayIso()
  const versionCopy = useMemo<VersionSupportCopy>(
    () => ({
      noPlatform: t(VERSION_SUPPORT_KEY.noPlatform),
      noVersion: (platform) =>
        t(VERSION_SUPPORT_KEY.noVersion, { platform: t(`platform.failure.option.${platform}`) }),
      unreported: t(VERSION_SUPPORT_KEY.unreported),
    }),
    [t],
  )
  const facts = useMemo(
    () => failureFacts({ ...input, today }, versionCopy),
    [input, today, versionCopy],
  )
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
      await navigator.clipboard.writeText(failureSummary(input, versionCopy))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, versionCopy])

  return (
    <Panel
      title={t('platform.failure.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.copy.summary')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.failure.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.failure.platform')}</span>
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
            <option value="">{t('platform.failure.platform.unset')}</option>
            {PLATFORMS.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {t(platform.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.failure.version')}</span>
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
          <span className="text-tertiary">{t('platform.failure.ble')}</span>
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
          <span className="text-tertiary">{t('platform.failure.crashesFive')}</span>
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
          <span className="text-tertiary">{t('platform.failure.launchCrashes')}</span>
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
          <span className="text-tertiary">{t('platform.failure.backgroundFailures')}</span>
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
        {t('platform.failure.bannerShown')}
      </label>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(group.titleKey)}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('platform.failure.standing')}
        </h3>
        <FactList facts={standing} />
      </div>

      {copied === 'copied' ? <Callout tone="success">{t('platform.copy.done')}</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
