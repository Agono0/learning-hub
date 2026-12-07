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
import './shared-lane-catalogs'
import { renderMessage } from '@learning-hub/core/i18n/message'
import {
  defaultRefusalCase,
  refusalFacts,
  refusalSummary,
  type RefusalCase,
  type RefusalFact,
  type RefusalGroup,
  type Translate,
} from '@/lib/platform-refusal-facts'

const GROUPS: Array<{ id: RefusalGroup; titleKey: string }> = [
  { id: 'policy', titleKey: 'platform.refusal.group.policy' },
  { id: 'lockdown', titleKey: 'platform.refusal.group.lockdown' },
  { id: 'signin', titleKey: 'platform.refusal.group.signin' },
  { id: 'signing', titleKey: 'platform.refusal.group.signing' },
]

const CHECKS: Array<{ key: keyof RefusalCase; labelKey: string }> = [
  { key: 'managedNetwork', labelKey: 'platform.refusal.check.managedNetwork' },
  { key: 'metered', labelKey: 'platform.refusal.check.metered' },
  { key: 'iosLockdown', labelKey: 'platform.refusal.check.iosLockdown' },
  {
    key: 'androidAdvancedProtection',
    labelKey: 'platform.refusal.check.androidAdvancedProtection',
  },
  { key: 'definitiveInvalidGrant', labelKey: 'platform.refusal.check.definitiveInvalidGrant' },
]

const SWITCHES: Array<{ key: 'cloudSwitch' | 'deviceSwitch'; labelKey: string }> = [
  { key: 'cloudSwitch', labelKey: 'platform.refusal.switch.cloudSwitch' },
  { key: 'deviceSwitch', labelKey: 'platform.refusal.switch.deviceSwitch' },
]

function FactList({ facts, t }: { facts: RefusalFact[]; t: Translate }) {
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

export function PlatformRefusalPanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState<RefusalCase>(() => defaultRefusalCase())
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  const facts = useMemo(() => refusalFacts(input), [input])

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(refusalSummary(input, t))
      setCopied('copied')
    } catch {
      setCopied('failed')
    }
  }, [input, t])

  return (
    <Panel
      title={t('platform.refusal.title')}
      actions={
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy aria-hidden className="size-4" />
          {t('platform.copy.summary')}
        </Button>
      }
    >
      <p className="text-sm text-tertiary">{t('platform.refusal.intro')}</p>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-tertiary">{t('platform.refusal.payload')}</span>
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
            <span className="text-tertiary">{t(entry.labelKey)}</span>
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
              <option value="unset">{t('platform.refusal.value.unset')}</option>
              <option value="on">{t('platform.refusal.value.on')}</option>
              <option value="off">{t('platform.refusal.value.off')}</option>
            </select>
          </label>
        ))}
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.refusal.channel')}</span>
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
            <option value="stable">{t('platform.refusal.channelOption.stable')}</option>
            <option value="beta">{t('platform.refusal.channelOption.beta')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.refusal.signInOn')}</span>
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
            <option value="web">{t('platform.refusal.authPlatform.web')}</option>
            <option value="ios">iOS</option>
            <option value="android">Android</option>
            <option value="desktop">{t('platform.refusal.authPlatform.desktop')}</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('platform.refusal.biometricDays')}</span>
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
          <span className="text-tertiary">{t('platform.refusal.versionCode')}</span>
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
          <span className="text-tertiary">{t('platform.refusal.highestPublished')}</span>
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
        <span className="text-tertiary">{t('platform.refusal.entitlement')}</span>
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
            {t(check.labelKey)}
          </label>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t(group.titleKey)}
          </h3>
          <FactList facts={facts.filter((fact) => fact.group === group.id)} t={t} />
        </div>
      ))}

      {copied === 'copied' ? <Callout tone="success">{t('platform.copy.done')}</Callout> : null}
      {copied === 'failed' ? (
        <Callout tone="warning">{t('platform.copy.clipboard')}</Callout>
      ) : null}
    </Panel>
  )
}
