'use client'

/**
 * SharedPlanView — what a plan share link shows (spec 19.14, PLN-232 and PLN-235).
 *
 * Pure: payload in, markup out, no hooks beyond the translator, so the render test can put both
 * locales through `react-dom/server` and see the same markup the browser gets. It renders only the
 * fields the payload carries; the payload is already the named subset the core built, so a field the
 * owner left out simply is not here and the "left out" list says so in words.
 *
 * Two modes, and the difference is the point: a countdown shows coverage and nothing else, a full
 * plan shows the block titles, the completion totals and (only when the owner allowed it) the exam
 * date and the per-day targets.
 */
import React from 'react'
import { Badge, Button, Panel } from '@/ui'
import type { SharedPlanPayload } from '@learning-hub/core/share/plan-view'
import { useAppTranslator } from '@/lib/use-app-translator'

/** The field names a payload can list as left out, in the order the screen shows them. */
const EXCLUDED_ORDER = [
  'noteText',
  'cardContents',
  'answerHistory',
  'lapseCounts',
  'deviceIds',
  'otherPlans',
  'learnerNames',
  'viewerCounts',
  'examDate',
  'dayTargets',
  'title',
  'blockTitles',
  'completionTotals',
] as const

export type CopyState = 'idle' | 'busy' | 'done' | 'off' | 'error'

/** A timestamp as the reader's calendar day, or an em dash when the value is not a date. */
function formatDay(at: number): string {
  const d = new Date(at)
  if (Number.isNaN(d.getTime())) return '—'
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function SharedPlanView({
  payload,
  locale,
  onCopy,
  copyState = 'idle',
}: {
  payload: SharedPlanPayload
  locale?: string | null
  /** Copy this plan into the reader's account. Shown only when the owner allowed copying. */
  onCopy?: () => void
  copyState?: CopyState
}) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  const excluded = [...payload.excluded].sort(
    (a, b) =>
      (EXCLUDED_ORDER.indexOf(a as (typeof EXCLUDED_ORDER)[number]) === -1
        ? EXCLUDED_ORDER.length
        : EXCLUDED_ORDER.indexOf(a as (typeof EXCLUDED_ORDER)[number])) -
      (EXCLUDED_ORDER.indexOf(b as (typeof EXCLUDED_ORDER)[number]) === -1
        ? EXCLUDED_ORDER.length
        : EXCLUDED_ORDER.indexOf(b as (typeof EXCLUDED_ORDER)[number])),
  )

  return (
    <div dir={dir} className="mx-auto max-w-xl space-y-4 p-4" data-testid="shared-plan">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">{t('planShare.view.title')}</h1>
        {payload.title ? (
          <p dir="auto" className="text-base font-medium">
            {payload.title}
          </p>
        ) : null}
        {payload.courseName ? (
          <p dir="auto" className="text-sm text-secondary">
            {payload.courseName}
          </p>
        ) : null}
        <p className="text-xs text-tertiary">
          {t('planShare.view.publishedAt', {
            // The publish date in the reader's own day, not in UTC. A plan published at 00:30 in
            // Cairo is 21:30 the day before in UTC, and `toISOString().slice(0, 10)` told that
            // reader the plan went out yesterday.
            date: formatDay(payload.publishedAt),
          })}
        </p>
      </header>

      {payload.mode === 'countdown' ? (
        <Panel title={t('planShare.view.mode.countdown')}>
          <p className="text-sm" data-testid="shared-plan-coverage">
            {payload.coverage && payload.coverage.percent !== null
              ? t('planShare.view.coverage', {
                  percent: payload.coverage.percent,
                  covered: payload.coverage.covered,
                  total: payload.coverage.total,
                })
              : t('planShare.view.coverageUnknown')}
          </p>
          <p className="text-xs text-tertiary">{t('planShare.view.coverageNotPrediction')}</p>
        </Panel>
      ) : (
        <Panel title={t('planShare.view.mode.plan')}>
          {payload.completion ? (
            <p className="text-sm" data-testid="shared-plan-completion">
              {t('planShare.view.completion', {
                done: payload.completion.done,
                total: payload.completion.total,
              })}
            </p>
          ) : null}
          {payload.blocks && payload.blocks.length > 0 ? (
            <div className="space-y-1">
              <h2 className="text-sm font-medium">{t('planShare.view.blocks')}</h2>
              <ul className="space-y-0.5">
                {payload.blocks.map((b, i) => (
                  <li key={`${b.title}-${i}`} className="flex flex-wrap gap-x-2 text-sm">
                    <span dir="auto">{b.title}</span>
                    {typeof b.dailyTarget === 'number' ? (
                      <span className="text-tertiary">
                        {t('planShare.view.dailyTarget', { minutes: b.dailyTarget })}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-tertiary">{t('planShare.view.noBlocks')}</p>
          )}
          {payload.minimal ? (
            <p className="text-xs text-tertiary">{t('planShare.view.minimal')}</p>
          ) : null}
        </Panel>
      )}

      {payload.examDate ? (
        <Panel title={t('planShare.view.exam')}>
          <p className="text-sm" dir="auto">
            {payload.examDate}
            {typeof payload.daysRemaining === 'number'
              ? ` · ${t('planShare.view.daysRemaining', { days: payload.daysRemaining })}`
              : ''}
          </p>
        </Panel>
      ) : null}

      {payload.notes.includes('anyoneWithLink') ? (
        <p className="text-xs text-tertiary">{t('planShare.view.anyoneWithLink')}</p>
      ) : null}

      <Panel title={t('planShare.view.excluded')}>
        <ul className="flex flex-wrap gap-1.5">
          {excluded.map((field) => (
            <li key={field}>
              <Badge tone="neutral">{t(`planShare.field.${field}`)}</Badge>
            </li>
          ))}
        </ul>
        <p className="text-xs text-tertiary">{t('planShare.view.excludedNote')}</p>
      </Panel>

      {payload.copyAllowed && onCopy ? (
        <Panel title={t('planShare.copy.title')}>
          <p className="text-sm">{t('planShare.copy.body')}</p>
          <Button
            onClick={onCopy}
            disabled={copyState === 'busy' || copyState === 'done'}
            data-testid="shared-plan-copy"
          >
            {copyState === 'busy' ? t('planShare.copy.busy') : t('planShare.copy.action')}
          </Button>
          <p className="text-xs text-secondary" role="status" data-testid="shared-plan-copy-status">
            {copyState === 'done'
              ? t('planShare.copy.done')
              : copyState === 'off'
                ? t('planShare.copy.off')
                : copyState === 'error'
                  ? t('planShare.copy.error')
                  : ''}
          </p>
        </Panel>
      ) : null}

      <p className="text-xs text-secondary">{t('planShare.view.readOnly')}</p>
    </div>
  )
}
