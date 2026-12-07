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
import {
  defaultFailureCase,
  failureFactParts,
  standingFailureRuleParts,
  type FailureCase,
  type FailureFactPart,
  type FailureGroup,
} from '@/lib/platform-failure-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'
import { readerTodayKey } from '@/lib/reader-day'

const GROUPS: FailureGroup[] = ['permission', 'crash', 'recovery', 'version']

const PLATFORMS: Array<{ id: FailureCase['platform']; labelKey: string }> = [
  { id: 'android', labelKey: 'platform.android' },
  { id: 'ios', labelKey: 'platform.ios' },
  { id: 'macos', labelKey: 'platform.macos' },
  { id: 'windows', labelKey: 'platform.windows' },
  { id: 'browser', labelKey: 'platform.browser' },
]

type Translate = (key: string, values?: Record<string, string | number>) => string

/**
 * A parameter that names another catalog key is translated here; one that is a value a rule
 * returned (a count, a strategy, a date) is passed through untouched.
 */
function localize(
  t: Translate,
  params: FailureFactPart['params'],
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(params)) {
    out[name] =
      typeof value === 'string' && /^(word|fact|standing)\./.test(value)
        ? t(`platform.failure.${value}`)
        : value
  }
  return out
}

function todayIso(): string {
  return readerTodayKey()
}

function FactList({
  facts,
  t,
  dir,
}: {
  facts: FailureFactPart[]
  t: Translate
  dir: 'ltr' | 'rtl'
}) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2" dir={dir}>
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">
            {t(`platform.failure.${fact.labelKey}`, localize(t, fact.params))}
          </dt>
          <dd>{t(`platform.failure.${fact.valueKey}`, localize(t, fact.params))}</dd>
          <dd className="text-xs text-tertiary" dir="ltr">
            {fact.rule}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PlatformFailurePanel() {
  const [input, setInput] = useState<FailureCase>(() => defaultFailureCase(todayIso()))
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const { t, dir } = useAppTranslator()
  const facts = useMemo(() => failureFactParts(input), [input])
  const standing = useMemo(() => standingFailureRuleParts(), [])

  const setNumber = useCallback(
    (key: keyof FailureCase) => (event: { target: { value: string } }) => {
      const next = Number(event.target.value)
      setInput((current) => ({ ...current, [key]: Number.isFinite(next) ? next : 0 }))
    },
    [],
  )

  const copy = useCallback(async () => {
    const text = [
      t('platform.failure.summaryTitle'),
      ...[...facts, ...standing].map(
        (fact) =>
          `${t(`platform.failure.${fact.labelKey}`, localize(t, fact.params))}: ${t(
            `platform.failure.${fact.valueKey}`,
            localize(t, fact.params),
          )} (${fact.rule})`,
      ),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [facts, standing, t])

  return (
    <Panel
      title={t('platform.failure.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.failure.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.failure.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.failure.field.platform')}</span>
          <select
            className="rounded border px-2 py-1"
            value={input.platform}
            onChange={(event) =>
              setInput((current) => ({
                ...current,
                platform: event.target.value as FailureCase['platform'],
              }))
            }
          >
            {PLATFORMS.map((platform) => (
              <option key={platform.id} value={platform.id}>
                {t(`platform.failure.${platform.labelKey}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.failure.field.version')}</span>
          <input
            className="rounded border px-2 py-1"
            type="number"
            min={0}
            value={input.version}
            onChange={setNumber('version')}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.failure.field.ble')}</span>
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
          <span className="text-tertiary">{t('platform.failure.field.crashes')}</span>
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
          <span className="text-tertiary">{t('platform.failure.field.launchCrashes')}</span>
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
          <span className="text-tertiary">{t('platform.failure.field.backgroundFailures')}</span>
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
          checked={input.iosBannerLastShownDay === input.today}
          onChange={(event) =>
            setInput((current) => ({
              ...current,
              iosBannerLastShownDay: event.target.checked ? current.today : null,
            }))
          }
        />
        {t('platform.failure.field.banner')}
      </label>

      {GROUPS.map((group) => (
        <div key={group} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(`platform.failure.group.${group}`)}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group)} t={t} dir={dir} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('platform.failure.group.standing')}
        </h3>
        <FactList facts={standing} t={t} dir={dir} />
      </div>

      {copied === 'copied' ? (
        <Callout tone="success">{t('platform.failure.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.failure.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
