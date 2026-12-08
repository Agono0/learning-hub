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
import { useStoredSetting } from '@/lib/settings-store'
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
import { useAppTranslator } from '@/lib/use-app-translator'

function FactList({ facts }: { facts: UpdateFact[] }) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2">
      {facts.map((fact) => (
        <div key={fact.key} className="flex flex-col gap-0.5">
          <dt className="text-tertiary">{fact.label}</dt>
          <dd>{fact.value}</dd>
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
  // The facts module speaks through the translator: it reads `locale` off it and nothing else, so
  // the panel stops handing it a language name and hands it the thing the rest of the app uses.
  const translator = useAppTranslator(stored)
  const t = translator.t
  // Every key is a literal `t('...')` at the site that paints it, so the copy tooling sees the lane
  // keys this screen uses instead of a name it cannot follow.
  const groups: Array<{ id: UpdateGroup; title: string }> = [
    { id: 'verify', title: t('settingsUpdates.group.verify') },
    { id: 'apply', title: t('settingsUpdates.group.apply') },
    { id: 'install', title: t('settingsUpdates.group.install') },
    { id: 'release', title: t('settingsUpdates.group.release') },
  ]
  const kinds: Array<{ id: UpdateCase['updateKind']; title: string }> = [
    { id: 'regular', title: t('settingsUpdates.kind.regular') },
    { id: 'security', title: t('settingsUpdates.kind.security') },
    { id: 'critical-security', title: t('settingsUpdates.kind.critical-security') },
  ]
  const checks: Array<{ key: keyof UpdateCase; label: string }> = [
    { key: 'manifestSignatureOk', label: t('settingsUpdates.check.manifestSignatureOk') },
    { key: 'fileHashesOk', label: t('settingsUpdates.check.fileHashesOk') },
    { key: 'sessionActive', label: t('settingsUpdates.check.sessionActive') },
    { key: 'metered', label: t('settingsUpdates.check.metered') },
    { key: 'deltaApplies', label: t('settingsUpdates.check.deltaApplies') },
    {
      key: 'enterpriseDisablesDeferral',
      label: t('settingsUpdates.check.enterpriseDisablesDeferral'),
    },
  ]
  const numbers: Array<{ key: keyof UpdateCase; label: string }> = [
    { key: 'runningVersion', label: t('settingsUpdates.number.runningVersion') },
    { key: 'offeredVersion', label: t('settingsUpdates.number.offeredVersion') },
    { key: 'refetchesSoFar', label: t('settingsUpdates.number.refetchesSoFar') },
    { key: 'failuresInARow', label: t('settingsUpdates.number.failuresInARow') },
    { key: 'deferralAgeDays', label: t('settingsUpdates.number.deferralAgeDays') },
    { key: 'certDaysRemaining', label: t('settingsUpdates.number.certDaysRemaining') },
  ]
  const [input, setInput] = useState<UpdateCase>(() => defaultUpdateCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => updateFacts(input, translator), [input, translator])
  const standing = useMemo(() => standingUpdateRules(translator), [translator])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(updateSummary(input, translator))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, translator])

  return (
    <Panel
      dir={translator.dir}
      title={t('settingsUpdates.copy.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('settingsUpdates.copy.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('settingsUpdates.copy.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('settingsUpdates.copy.channel')}</span>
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
            <option value="stable">{t('settingsUpdates.copy.stable')}</option>
            <option value="nightly">{t('settingsUpdates.copy.nightly')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('settingsUpdates.copy.kind')}</span>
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
            {kinds.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.title}
              </option>
            ))}
          </select>
        </label>
        {numbers.map((field) => (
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
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {checks.map((check) => (
          <label
            key={check.key}
            className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11"
          >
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

      {groups.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {group.title}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('settingsUpdates.copy.always')}
        </h3>
        <FactList facts={standing} />
      </div>

      {copied === 'copied' ? (
        <Callout tone="success">{t('settingsUpdates.copy.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('settingsUpdates.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
