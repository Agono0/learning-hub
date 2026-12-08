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
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/settings-updates'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/settings-updates.ar'

/** The two languages this file's own maps hold, until its copy moves to the translator. */
type Lang = 'en' | 'ar'

type Words = Record<Lang, string>

const PREFIX = 'settingsUpdates.'

/** A lane map with the lane prefix off, which is the name this file's maps index by. */
const short = (map: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )

const EN = short(laneEn)
const AR = short(laneAr)

/** The lane's words for one name, in the two-language shape this file's maps are written in. */
const words = (name: string): Words => ({ en: EN[name] ?? name, ar: AR[name] ?? name })

const GROUPS: Array<{ id: UpdateGroup; title: Words }> = [
  { id: 'verify', title: words('group.verify') },
  { id: 'apply', title: words('group.apply') },
  {
    id: 'install',
    title: words('group.install'),
  },
  {
    id: 'release',
    title: words('group.release'),
  },
]

const KINDS: Array<{ id: UpdateCase['updateKind']; label: Words }> = [
  { id: 'regular', label: words('kind.regular') },
  { id: 'security', label: words('kind.security') },
  { id: 'critical-security', label: words('kind.critical-security') },
]

const COPY: Record<string, Words> = {
  title: words('copy.title'),
  copy: words('copy.copy'),
  intro: words('copy.intro'),
  channel: words('copy.channel'),
  stable: words('copy.stable'),
  nightly: words('copy.nightly'),
  kind: words('copy.kind'),
  always: words('copy.always'),
  copied: words('copy.copied'),
  clipboard: words('copy.clipboard'),
}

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

const CHECKS: Array<{ key: keyof UpdateCase; label: Words }> = [
  {
    key: 'manifestSignatureOk',
    label: words('check.manifestSignatureOk'),
  },
  { key: 'fileHashesOk', label: words('check.fileHashesOk') },
  {
    key: 'sessionActive',
    label: words('check.sessionActive'),
  },
  { key: 'metered', label: words('check.metered') },
  { key: 'deltaApplies', label: words('check.deltaApplies') },
  {
    key: 'enterpriseDisablesDeferral',
    label: words('check.enterpriseDisablesDeferral'),
  },
]

const NUMBERS: Array<{ key: keyof UpdateCase; label: Words }> = [
  { key: 'runningVersion', label: words('number.runningVersion') },
  { key: 'offeredVersion', label: words('number.offeredVersion') },
  {
    key: 'refetchesSoFar',
    label: words('number.refetchesSoFar'),
  },
  { key: 'failuresInARow', label: words('number.failuresInARow') },
  { key: 'deferralAgeDays', label: words('number.deferralAgeDays') },
  {
    key: 'certDaysRemaining',
    label: words('number.certDaysRemaining'),
  },
]

export function PlatformUpdatePanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: Lang = stored === 'ar' ? 'ar' : 'en'
  // The facts module speaks through the translator: it reads `locale` off it and nothing else, so
  // the panel stops handing it a language name and hands it the thing the rest of the app uses.
  const translator = useAppTranslator(stored)
  const w = (key: string) => COPY[key]![lang]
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
  }, [input, lang])

  return (
    <Panel
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      title={w('title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {w('copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{w('intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{w('channel')}</span>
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
            <option value="stable">{w('stable')}</option>
            <option value="nightly">{w('nightly')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{w('kind')}</span>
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
                {kind.label[lang]}
              </option>
            ))}
          </select>
        </label>
        {NUMBERS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1">
            <span className="text-tertiary">{field.label[lang]}</span>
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
            {check.label[lang]}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {group.title[lang]}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} />
        </div>
      ))}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {w('always')}
        </h3>
        <FactList facts={standing} />
      </div>

      {copied === 'copied' ? <Callout tone="success">{w('copied')}</Callout> : null}
      {copied === 'failed' ? <Callout tone="warning">{w('clipboard')}</Callout> : null}
    </Panel>
  )
}
