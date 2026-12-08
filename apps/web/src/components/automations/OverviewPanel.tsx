'use client'
/**
 * Overview (spec 14.108 notices, 14.119 index). Open failing-rule notices on top, then every
 * rule with its health, trouble first. It only reads: the one action here is turning a rule
 * back on, which goes through the same route the Rules tab uses, so the state is still
 * written in one place (AIX-001 rule 4). Flags are advice and never pause anything.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, EmptyState } from '@/ui'
import { l7, type IndexRuleView, type MessageView, type NoticeView } from '@/lib/l7-api'
import {
  fetchAutomationUsage,
  quotaBanner,
  runsFor,
  type AutomationUsageView,
} from '@/lib/automation-usage-api'
import './automations-lane-catalogs'

const TONE = {
  failing: 'danger',
  paused: 'warning',
  disabled: 'neutral',
  active: 'success',
} as const

/** Look a key up and fall back to a plain label so a new server value never shows a raw key. */
/** The catalog's words, or the fallback when the family did not resolve. */
function resolved(value: string, namespace: string, fallback: string): string {
  return value.startsWith(namespace) ? fallback : value
}

export function OverviewPanel({
  t,
  workspaceId,
  onOpenRules,
}: {
  t: Translator['t']
  /** The workspace whose automation health, notices and messages this panel shows. */
  workspaceId: string
  onOpenRules: () => void
}) {
  const [rules, setRules] = useState<IndexRuleView[] | null>(null)
  const [notices, setNotices] = useState<NoticeView[]>([])
  const [messages, setMessages] = useState<MessageView[]>([])
  const [error, setError] = useState(false)
  // The month's run usage (AUE-009 rules 4 to 9). Its own failure never blanks the panel: the rules
  // and notices above are still true without it.
  const [usage, setUsage] = useState<AutomationUsageView | null>(null)
  const [usageError, setUsageError] = useState(false)

  const load = useCallback(() => {
    setError(false)
    l7.automationIndex(workspaceId).then(setRules, () => setError(true))
    l7.notices(workspaceId).then(setNotices, () => setNotices([]))
    l7.messages(workspaceId).then(setMessages, () => setMessages([]))
    fetchAutomationUsage(workspaceId).then(
      (u) => {
        setUsage(u)
        setUsageError(false)
      },
      () => setUsageError(true),
    )
  }, [])
  useEffect(load, [load])

  const name = (id: string) => rules?.find((r) => r.id === id)?.name ?? ''
  const when = (ms: number | null) =>
    ms === null
      ? t('l7.ov.never')
      : (formatMoment(new Date(ms), currentAppLocale(), 'date-time') ?? '')

  if (error) return <Callout tone="danger">{t('l7.common.error')}</Callout>
  if (rules === null) return <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>
  if (rules.length === 0) {
    return (
      <EmptyState title={t('l7.ov.empty.title')}>
        <div className="space-y-3">
          <p>{t('l7.ov.empty.body')}</p>
          <Button onClick={onOpenRules}>{t('l7.ov.openRules')}</Button>
        </div>
      </EmptyState>
    )
  }

  const banner = quotaBanner(usage)
  const lastDrop = usage?.drops[usage.drops.length - 1]
  const resetDate = usage ? (formatMoment(usage.resetAt, currentAppLocale(), 'date') ?? '') : ''

  return (
    <div className="space-y-4">
      {usage && (
        <section
          aria-label={t('l7.tab.overview')}
          className="space-y-2"
          data-testid="automation-usage"
        >
          <p className="text-sm" data-testid="automation-usage-line">
            {usage.limit === null
              ? usage.unreadable
                ? ''
                : t('automation.usage.lineUnlimited', { used: usage.used })
              : t('automation.usage.line', { used: usage.used, limit: usage.limit })}{' '}
            {banner !== 'over' && usage.resetAt !== null && usage.limit !== null && (
              <span className="text-tertiary">
                {t('automation.usage.reset', { date: resetDate })}
              </span>
            )}
          </p>
          {banner !== null && (
            <Callout tone="info">
              <div data-testid="automation-quota-banner" className="space-y-1">
                <p>
                  {banner === 'over'
                    ? t('automation.quota.banner', { limit: usage.limit ?? 0 })
                    : t('automation.usage.unreadable')}
                </p>
                {banner === 'over' && resetDate !== '' && (
                  <p>{t('automation.quota.bannerReset', { date: resetDate })}</p>
                )}
                <p>{t('automation.usage.dropped', { n: usage.drops.length })}</p>
                {lastDrop && (
                  <p className="text-tertiary">
                    {t('automation.usage.droppedLast', {
                      rule: name(lastDrop.ruleId) || t('l7.msg.unknownRule'),
                      when: when(lastDrop.at),
                    })}
                  </p>
                )}
              </div>
            </Callout>
          )}
        </section>
      )}
      {usageError && usage === null && (
        <p className="text-sm text-tertiary" data-testid="automation-usage-error">
          {t('automation.usage.error')}
        </p>
      )}
      {notices.map((n) => (
        <Callout key={n.id} tone={n.kind === 'paused' ? 'warning' : 'danger'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span data-testid="l7-notice">
              {t(n.kind === 'paused' ? 'l7.ov.notice.paused' : 'l7.ov.notice.failing', {
                name: name(n.ruleId),
                // A number, not `String(n.failures)`: the Arabic notice is an ICU plural.
                n: n.failures,
                reason: resolved(
                  t(`l7.ov.class.${n.errorClass}`),
                  'l7.ov.class.',
                  t('l7.ov.class.unknown'),
                ),
                action: n.actionType,
              })}
            </span>
            <Button
              variant="ghost"
              onClick={() =>
                void l7.dismissNotice(workspaceId, n.id).then(load, () => setError(true))
              }
            >
              {t('l7.ov.notice.dismiss')}
            </Button>
          </div>
        </Callout>
      ))}
      {messages.length > 0 && (
        <section aria-label={t('l7.msg.title')} className="space-y-2" data-testid="l7-messages">
          <h3 className="text-sm font-semibold">{t('l7.msg.title')}</h3>
          <ul className="space-y-2">
            {messages.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <div className="min-w-0">
                  <div className="font-medium" dir="auto">
                    {m.title}
                  </div>
                  {m.body && (
                    <p className="text-sm text-tertiary" dir="auto">
                      {m.body}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-tertiary">
                    {t('l7.msg.from', { name: name(m.ruleId) || t('l7.msg.unknownRule') })}
                    {' · '}
                    <span dir="ltr">
                      {formatMoment(new Date(m.createdAt), currentAppLocale(), 'date-time') ?? ''}
                    </span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  onClick={() =>
                    void l7.dismissMessage(workspaceId, m.id).then(load, () => setError(true))
                  }
                >
                  {t('l7.msg.dismiss')}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs text-tertiary">{t('l7.ov.advice')}</p>
      <ul className="space-y-3">
        {rules.map((r) => (
          <li
            key={r.id}
            data-testid="l7-index-row"
            className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 font-medium" dir="auto">
                {r.name}
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={TONE[r.state]}>{t(`l7.ov.state.${r.state}`)}</Badge>
                {r.flags.map((f) => (
                  <Badge key={f} tone="neutral">
                    {t(`l7.ov.flag.${f}`)}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="mt-1 text-xs text-tertiary" dir="ltr">
              {r.triggerEvent || r.triggerKind}
            </div>
            <div className="mt-1 text-sm text-tertiary">
              {t('l7.ov.lastRun', { when: when(r.lastRunAt) })}
            </div>
            {usage && (
              <div className="text-sm text-tertiary" data-testid="automation-rule-runs">
                {t('automation.usage.perRule', { n: runsFor(usage, r.id) ?? 0 })}
              </div>
            )}
            {r.consecutiveFailures > 0 && (
              <div className="text-sm text-tertiary">
                {t('l7.ov.streak', { n: r.consecutiveFailures })}
              </div>
            )}
            {r.pausedReason !== null && (
              <div className="mt-2 space-y-1">
                <Callout tone="warning">
                  {resolved(
                    t(`l7.ov.paused.${r.pausedReason}`),
                    'l7.ov.paused.',
                    t('l7.ov.state.paused'),
                  )}
                </Callout>
                {r.missedTriggers > 0 && (
                  <p className="text-sm text-tertiary">
                    {t('l7.ov.missed', { n: r.missedTriggers })}
                  </p>
                )}
              </div>
            )}
            {(r.pausedReason !== null || !r.enabled) && (
              <div className="mt-3">
                <Button
                  variant="secondary"
                  onClick={() =>
                    void l7.setRuleEnabled(workspaceId, r.id, true).then(load, () => setError(true))
                  }
                >
                  {t('l7.ov.reenable')}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
