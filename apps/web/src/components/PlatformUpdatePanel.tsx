'use client'

/**
 * What an update will do, answered from the platform rules (spec 25, T4).
 *
 * The questions after an update prompt are "what did it verify", "when may it apply" and "what can
 * it touch". This panel puts the case in front of `updateFacts` and shows the answer with the rule
 * behind it, then lists the rules that hold whatever the case is. Nothing is stored and nothing is
 * sent: the case is a handful of switches the person sets here.
 *
 * The panel's own words - its title, its headings, the labels of every field - come from the lane
 * catalog through the app translator. The answer lines still take a language code: `updateFacts`
 * carries its own two-language table today, and moving that into the catalog is the second half of
 * this work, tracked on its own.
 */
import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  updateSummary,
  type UpdateCase,
  type UpdateFact,
  type UpdateGroup,
  type UpdateLang,
} from '@/lib/platform-update-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

const GROUPS: Array<{ id: UpdateGroup; titleKey: string }> = [
  { id: 'verify', titleKey: 'chrome.group.verify' },
  { id: 'apply', titleKey: 'chrome.group.apply' },
  { id: 'install', titleKey: 'chrome.group.install' },
  { id: 'release', titleKey: 'chrome.group.release' },
]

const KINDS: Array<{ id: UpdateCase['updateKind']; labelKey: string }> = [
  { id: 'regular', labelKey: 'chrome.kind.regular' },
  { id: 'security', labelKey: 'chrome.kind.security' },
  { id: 'critical-security', labelKey: 'chrome.kind.criticalSecurity' },
]

const CHECKS: Array<{ key: keyof UpdateCase; labelKey: string }> = [
  { key: 'manifestSignatureOk', labelKey: 'chrome.check.manifestSignature' },
  { key: 'fileHashesOk', labelKey: 'chrome.check.fileHashes' },
  { key: 'sessionActive', labelKey: 'chrome.check.sessionActive' },
  { key: 'metered', labelKey: 'chrome.check.metered' },
  { key: 'deltaApplies', labelKey: 'chrome.check.deltaApplies' },
  { key: 'enterpriseDisablesDeferral', labelKey: 'chrome.check.enterpriseDeferral' },
]

const NUMBERS: Array<{ key: keyof UpdateCase; labelKey: string }> = [
  { key: 'runningVersion', labelKey: 'chrome.number.runningVersion' },
  { key: 'offeredVersion', labelKey: 'chrome.number.offeredVersion' },
  { key: 'refetchesSoFar', labelKey: 'chrome.number.refetches' },
  { key: 'failuresInARow', labelKey: 'chrome.number.failures' },
  { key: 'deferralAgeDays', labelKey: 'chrome.number.deferralAge' },
  { key: 'certDaysRemaining', labelKey: 'chrome.number.certDays' },
]

function FactList({
  facts,
  t,
}: {
  facts: UpdateFact[]
  t: (key: string, params?: Record<string, string | number>, options?: { isolate?: boolean }) => string
}) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">{t(fact.labelKey, fact.params, { isolate: false })}</dt>
          <dd>{t(fact.valueKey, fact.params, { isolate: false })}</dd>
          <dd dir="ltr" className="text-start text-xs text-tertiary [overflow-wrap:anywhere]">
            {fact.rule}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PlatformUpdatePanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: UpdateLang = stored === 'ar' ? 'ar' : 'en'
  const { t, dir } = useAppTranslator()
  const [input, setInput] = useState<UpdateCase>(() => defaultUpdateCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => updateFacts(input, t, lang), [input, t, lang])
  const standing = useMemo(() => standingUpdateRules(t, lang), [t, lang])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(updateSummary(input, t, lang))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, t, lang])

  return (
    <Panel
      dir={dir}
      title={t('platform.update.chrome.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.update.chrome.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.update.chrome.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.update.chrome.channel')}</span>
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
            <option value="stable">{t('platform.update.chrome.stable')}</option>
            <option value="nightly">{t('platform.update.chrome.nightly')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.update.chrome.kind')}</span>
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
                {t(`platform.update.${kind.labelKey}`)}
              </option>
            ))}
          </select>
        </label>
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{t(`platform.update.${field.labelKey}`)}</span>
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
          <label key={check.key} className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={Boolean(input[check.key])}
              onChange={(event) =>
                setInput((current) => ({ ...current, [check.key]: event.target.checked }))
              }
            />
            {t(`platform.update.${check.labelKey}`)}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(`platform.update.${group.titleKey}`)}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} t={t} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('platform.update.chrome.always')}
        </h3>
        <FactList facts={standing} t={t} />
      </div>

      {copied === 'copied' ? (
        <Callout tone="success">{t('platform.update.chrome.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.update.chrome.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
