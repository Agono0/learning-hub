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
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  defaultRefusalCase,
  refusalFactParts,
  type RefusalCase,
  type RefusalFactPart,
  type RefusalGroup,
} from '@/lib/platform-refusal-facts'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

const GROUPS: RefusalGroup[] = ['policy', 'lockdown', 'signin', 'signing']

const CHECKS: Array<{ key: keyof RefusalCase; labelKey: string }> = [
  { key: 'managedNetwork', labelKey: 'check.managedNetwork' },
  { key: 'metered', labelKey: 'check.metered' },
  { key: 'iosLockdown', labelKey: 'check.iosLockdown' },
  { key: 'androidAdvancedProtection', labelKey: 'check.androidProtection' },
  { key: 'definitiveInvalidGrant', labelKey: 'check.invalidGrant' },
]

const SWITCHES: Array<{ key: 'cloudSwitch' | 'deviceSwitch'; labelKey: string }> = [
  { key: 'cloudSwitch', labelKey: 'switch.cloud' },
  { key: 'deviceSwitch', labelKey: 'switch.device' },
]

type Translate = (key: string, values?: Record<string, string | number>) => string

/**
 * A parameter that names another catalog key is translated here; one that is a value a rule
 * returned (an enum token, a count, a channel name) is passed through untouched, because it is the
 * token the code uses and not prose.
 */
function localize(
  t: Translate,
  params: RefusalFactPart['params'],
): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(params)) {
    out[name] =
      typeof value === 'string' && /^word\./.test(value)
        ? t(`platform.refusal.${value}`)
        : value
  }
  return out
}

/** The parameters a line hands its sentence, with every list joined by the separator it names. */
function renderParams(t: Translate, fact: RefusalFactPart): Record<string, string | number> {
  const out = localize(t, fact.params)
  for (const [name, list] of Object.entries(fact.lists)) {
    out[name] = list.items
      .map((item) => t(`platform.refusal.${item.key}`, localize(t, item.params)))
      .join(t(`platform.refusal.${list.joinKey}`))
  }
  return out
}

function FactList({
  facts,
  t,
  dir,
}: {
  facts: RefusalFactPart[]
  t: Translate
  dir: 'ltr' | 'rtl'
}) {
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-2" dir={dir}>
      {facts.map((fact) => {
        const params = renderParams(t, fact)
        return (
          <div key={fact.key} className="flex flex-col gap-0.5">
            <dt className="text-tertiary">{t(`platform.refusal.${fact.labelKey}`, params)}</dt>
            <dd>{t(`platform.refusal.${fact.valueKey}`, params)}</dd>
            <dd className="text-xs text-tertiary" dir="ltr">
              {fact.rule}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export function PlatformRefusalPanel() {
  const [input, setInput] = useState<RefusalCase>(() => defaultRefusalCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const { t, dir } = useAppTranslator()
  const facts = useMemo(() => refusalFactParts(input), [input])

  const copy = useCallback(async () => {
    try {
      const text = [
        t('platform.refusal.summaryTitle'),
        ...facts.map((fact) => {
          const params = renderParams(t, fact)
          return `${t(`platform.refusal.${fact.labelKey}`, params)}: ${t(
            `platform.refusal.${fact.valueKey}`,
            params,
          )} (${fact.rule})`
        }),
      ].join('\n')
      await navigator.clipboard.writeText(text)
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input])

  return (
    <Panel
      title={t('platform.refusal.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.refusal.copy')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.refusal.intro')}</p>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-tertiary">{t('platform.refusal.field.payload')}</span>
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
            <span className="text-tertiary">{t(`platform.refusal.${entry.labelKey}`)}</span>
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
          <span className="text-tertiary">{t('platform.refusal.field.channel')}</span>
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
          <span className="text-tertiary">{t('platform.refusal.field.platform')}</span>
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
            <option value="web">{t('platform.refusal.platform.web')}</option>
            <option value="ios">{t('platform.refusal.platform.ios')}</option>
            <option value="android">{t('platform.refusal.platform.android')}</option>
            <option value="desktop">{t('platform.refusal.platform.desktop')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.refusal.field.biometricDays')}</span>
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
          <span className="text-tertiary">{t('platform.refusal.field.versionCode')}</span>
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
          <span className="text-tertiary">{t('platform.refusal.field.highestPublished')}</span>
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
        <span className="text-tertiary">{t('platform.refusal.field.entitlement')}</span>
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
          <label key={check.key} className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={Boolean(input[check.key])}
              onChange={(event) =>
                setInput((current) => ({ ...current, [check.key]: event.target.checked }))
              }
            />
            {t(`platform.refusal.${check.labelKey}`)}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(`platform.refusal.group.${group}`)}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group)} t={t} dir={dir} />
        </div>
      ))}

      {copied === 'copied' ? (
        <Callout tone="success">{t('platform.refusal.copied')}</Callout>
      ) : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.refusal.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
