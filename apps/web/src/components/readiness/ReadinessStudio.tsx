'use client'

/**
 * Exam readiness: pick an exam (or a date), pick a review scenario, and see
 * how much of your card memory the model expects you to still recall that day.
 * Read-only. Figures are model estimates, and the page says so next to them.
 */
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { AssumptionsBlock } from './AssumptionsBlock'
import { ReadinessGauge } from './ReadinessGauge'
import { ReadinessTable } from './ReadinessTable'
import { formatCalendarDay } from '@/lib/app-locale'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components-readiness--l7e-readiness'
import { pct, type PlanKind, type ReadinessResponse } from './types'

const PLAN_KINDS: PlanKind[] = ['on-schedule', 'capacity', 'none']

export function ReadinessStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const planLabel: Record<PlanKind, string> = {
    'on-schedule': t('readiness.plan.onSchedule'),
    capacity: t('readiness.plan.capacity'),
    none: t('readiness.plan.none'),
  }
  const [examId, setExamId] = useState<string>('')
  const [date, setDate] = useState('')
  const [plan, setPlan] = useState<PlanKind>('on-schedule')
  const [perDay, setPerDay] = useState('20')
  const [target, setTarget] = useState('85')
  const [budget, setBudget] = useState('20')

  const exams = useQuery({
    queryKey: ['readiness', 'exams'],
    queryFn: () => apiGet<ReadinessResponse>('/api/readiness'),
  })

  const chosen = examId !== '' || date !== ''
  const perDayN = Math.min(1000, Math.max(0, Math.floor(Number(perDay) || 0)))
  const targetN = Math.min(99, Math.max(50, Math.floor(Number(target) || 85)))
  const budgetN = Math.min(5000, Math.max(0, Math.floor(Number(budget) || 0)))

  const report = useQuery({
    queryKey: ['readiness', 'report', examId, date, plan, perDayN, targetN, budgetN],
    enabled: chosen,
    queryFn: () =>
      apiGet<ReadinessResponse>('/api/readiness', {
        ...(examId !== '' ? { examId: Number(examId) } : { date, title: 'Exam' }),
        plan,
        perDay: perDayN,
        target: targetN / 100,
        budget: budgetN,
      }),
  })

  const r = report.data?.report
  const review = report.data?.review
  // The date is an ISO day from the API. It goes into an Arabic sentence, so it is formatted here
  // rather than interpolated raw: an unformatted 2026-12-20 inside Arabic reads as data, not a date.
  const examDay = formatCalendarDay(r?.target.date, locale)

  return (
    <div className="space-y-4" data-testid="readiness-studio">
      <Panel title={t('readiness.title')} data-testid="readiness-controls">
        <div className="grid gap-3 sm:grid-cols-2">
          <SelectField
            label={t('readiness.savedExam')}
            value={examId}
            onChange={(e) => {
              setExamId(e.target.value)
              if (e.target.value) setDate('')
            }}
            data-testid="readiness-exam"
          >
            <option value="">{t('readiness.chooseDate')}</option>
            {(exams.data?.exams ?? []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} · {x.date}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('readiness.anyDate')}
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              if (e.target.value) setExamId('')
            }}
            data-testid="readiness-date"
          />
          <SelectField
            label={t('readiness.scenario')}
            value={plan}
            onChange={(e) => setPlan(e.target.value as PlanKind)}
            data-testid="readiness-plan"
          >
            {PLAN_KINDS.map((k) => (
              <option key={k} value={k}>
                {planLabel[k]}
              </option>
            ))}
          </SelectField>
          {plan === 'capacity' && (
            <TextField
              label={t('readiness.cardsPerDay')}
              inputMode="numeric"
              value={perDay}
              onChange={(e) => setPerDay(e.target.value)}
              data-testid="readiness-perday"
            />
          )}
          <TextField
            label={t('readiness.targetRecall')}
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            data-testid="readiness-target"
          />
          <TextField
            label={t('readiness.budget')}
            inputMode="numeric"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            data-testid="readiness-budget"
          />
        </div>
        <p className="mt-2 text-xs opacity-70">{t('readiness.dateNote')}</p>
      </Panel>

      {!chosen && (
        <EmptyState title={t('readiness.empty.title')}>{t('readiness.empty.body')}</EmptyState>
      )}
      {chosen && report.isLoading && <Callout tone="neutral">{t('readiness.loading')}</Callout>}
      {chosen && report.isError && (
        <Callout tone="danger">{t('readiness.error')}</Callout>
      )}

      {r && (
        <>
          <Panel
            title={r.target.title}
            actions={
              <Badge tone={r.expired ? 'danger' : 'accent'}>
                {r.expired ? t('readiness.expired') : t('readiness.daysLeft', { count: r.daysLeft })}
              </Badge>
            }
            data-testid="readiness-summary"
          >
            {r.overall.cards - r.overall.unseen === 0 ? (
              <Callout tone="warning">{t('readiness.noneStudied')}</Callout>
            ) : (
              <ReadinessGauge
                baseline={r.overall.baselineRecall}
                planned={r.overall.plannedRecall}
                target={r.targetRecall}
                unseen={r.overall.unseen}
                cards={r.overall.cards}
              />
            )}
          </Panel>

          <AssumptionsBlock items={r.assumptions} confidence={r.confidence} />

          <ReadinessTable
            title={t('readiness.decks.title')}
            rows={r.decks}
            target={r.targetRecall}
            testid="readiness-decks"
          />
          <ReadinessTable
            title={t('readiness.skills.title')}
            rows={r.skills}
            target={r.targetRecall}
            testid="readiness-skills"
          />

          {review && !r.expired && (
            <Panel title={t('readiness.gains.title')} data-testid="readiness-gains">
              <p className="text-sm" data-testid="readiness-gain-summary">
                {t('readiness.gains.summary', {
                  budget: review.budget,
                  date: examDay,
                  before: pct(review.meanRecallBefore),
                  after: pct(review.meanRecallAfter),
                })}{' '}
                {review.reviewsNeededForTarget === null
                  ? t('readiness.gains.unreachable', { target: pct(r.targetRecall), date: examDay })
                  : review.reviewsNeededForTarget === 0
                    ? t('readiness.gains.already', { target: pct(r.targetRecall), date: examDay })
                    : t('readiness.gains.needed', {
                        needed: review.reviewsNeededForTarget,
                        target: pct(r.targetRecall),
                        date: examDay,
                      })}
              </p>
              <p className="mt-1 text-xs opacity-70">{t('readiness.gains.caveat')}</p>
              <ol className="mt-2 space-y-1 text-sm">
                {review.top.slice(0, 10).map((g) => (
                  <li
                    key={g.cardId}
                    className="flex flex-wrap justify-between gap-2"
                    data-testid="readiness-gain-row"
                  >
                    <span>{t('readiness.gains.card', { id: g.cardId })}</span>
                    <span className="tabular-nums opacity-80">
                      {pct(g.baseline)} → {pct(g.afterReview)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-xs opacity-70">{t('readiness.gains.advice')}</p>
              <div className="mt-3">
                <Button variant="secondary" onClick={() => (window.location.href = '/review')}>
                  {t('readiness.gains.openQueue')}
                </Button>
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}
