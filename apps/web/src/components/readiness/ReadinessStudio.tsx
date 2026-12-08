'use client'

/**
 * Exam readiness: pick an exam (or a date), pick a review scenario, and see
 * how much of your card memory the model expects you to still recall that day.
 * Read-only. Figures are model estimates, and the page says so next to them.
 */
import React, { useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { AssumptionsBlock } from './AssumptionsBlock'
import { ReadinessGauge } from './ReadinessGauge'
import { ReadinessTable } from './ReadinessTable'
import { pct, type PlanKind, type ReadinessResponse } from './types'
// The lanes this studio paints, one subset module per lane rather than the shared registry.
import '@/ui/lane-catalogs/subsets/src-components--failure-what'
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import { useAppTranslator } from '@/lib/use-app-translator'

type Translate = ReturnType<typeof useAppTranslator>['t']

/** One `t('...')` per plan: a label chosen through a map is invisible to the surface subset scan. */
function planLabel(t: Translate, kind: PlanKind): string {
  if (kind === 'on-schedule') return t('s4m.readiness.plan.onSchedule')
  if (kind === 'capacity') return t('s4m.readiness.plan.capacity')
  return t('s4m.readiness.plan.none')
}

export function ReadinessStudio() {
  const { t } = useAppTranslator()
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

  return (
    <div className="space-y-4" data-testid="readiness-studio">
      <Panel title={t('s4m.readiness.exam.panel')} data-testid="readiness-controls">
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Saved exams are the options; "or any date" still works without them, so the failure
              is said here rather than taking the whole panel away. */}
          {exams.isError ? (
            <LocalizedLoadFailure
              error={exams.error}
              what={t('failure.what.examPacks')}
              onRetry={() => void exams.refetch()}
            />
          ) : null}
          <SelectField
            label={t('s4m.readiness.exam.saved')}
            value={examId}
            onChange={(e) => {
              setExamId(e.target.value)
              if (e.target.value) setDate('')
            }}
            data-testid="readiness-exam"
          >
            <option value="">{t('s4m.readiness.exam.choose')}</option>
            {(exams.data?.exams ?? []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} · {x.date}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('s4m.readiness.exam.anyDate')}
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              if (e.target.value) setExamId('')
            }}
            data-testid="readiness-date"
          />
          <SelectField
            label={t('s4m.readiness.scenario.label')}
            value={plan}
            onChange={(e) => setPlan(e.target.value as PlanKind)}
            data-testid="readiness-plan"
          >
            {(Object.keys(PLAN_LABEL) as PlanKind[]).map((k) => (
              <option key={k} value={k}>
                {planLabel(t, k)}
              </option>
            ))}
          </SelectField>
          {plan === 'capacity' && (
            <TextField
              label={t('s4m.readiness.scenario.perDay')}
              inputMode="numeric"
              value={perDay}
              onChange={(e) => setPerDay(e.target.value)}
              data-testid="readiness-perday"
            />
          )}
          <TextField
            label={t('s4m.readiness.scenario.target')}
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            data-testid="readiness-target"
          />
          <TextField
            label={t('s4m.readiness.scenario.budget')}
            inputMode="numeric"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            data-testid="readiness-budget"
          />
        </div>
        <p className="mt-2 text-xs opacity-70">{t('s4m.readiness.exam.note')}</p>
      </Panel>

      {!chosen && (
        <EmptyState title={t('s4m.readiness.empty.title')}>
          {t('s4m.readiness.empty.body')}
        </EmptyState>
      )}
      {chosen && report.isLoading && <Callout tone="neutral">{t('s4m.readiness.loading')}</Callout>}
      {chosen && report.isError && (
        <LocalizedLoadFailure
          error={report.error}
          what={t('failure.what.forecast')}
          onRetry={() => void report.refetch()}
        />
      )}

      {r && (
        <>
          <Panel
            title={r.target.title}
            actions={
              <Badge tone={r.expired ? 'danger' : 'accent'}>
                {r.expired
                  ? t('s4m.readiness.badge.expired')
                  : t('s4m.readiness.badge.daysLeft', { count: r.daysLeft })}
              </Badge>
            }
            data-testid="readiness-summary"
          >
            {r.overall.cards - r.overall.unseen === 0 ? (
              <Callout tone="warning">{t('s4m.readiness.noCards')}</Callout>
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
            title={t('s4m.readiness.table.decks')}
            rows={r.decks}
            target={r.targetRecall}
            testid="readiness-decks"
          />
          <ReadinessTable
            title={t('s4m.readiness.table.skills')}
            rows={r.skills}
            target={r.targetRecall}
            testid="readiness-skills"
          />

          {review && !r.expired && (
            <Panel title={t('s4m.readiness.gains.panel')} data-testid="readiness-gains">
              <p className="text-sm" data-testid="readiness-gain-summary">
                {t('s4m.readiness.gains.summary', {
                  budget: review.budget,
                  date: r.target.date,
                  before: pct(review.meanRecallBefore),
                  after: pct(review.meanRecallAfter),
                })}{' '}
                {review.reviewsNeededForTarget === null
                  ? t('s4m.readiness.gains.unreachable', {
                      target: pct(r.targetRecall),
                      date: r.target.date,
                    })
                  : review.reviewsNeededForTarget === 0
                    ? t('s4m.readiness.gains.alreadyThere', {
                        target: pct(r.targetRecall),
                        date: r.target.date,
                      })
                    : t('s4m.readiness.gains.needed', {
                        count: review.reviewsNeededForTarget,
                        target: pct(r.targetRecall),
                        date: r.target.date,
                      })}
              </p>
              <p className="mt-1 text-xs opacity-70">{t('s4m.readiness.gains.note')}</p>
              <ol className="mt-2 space-y-1 text-sm">
                {review.top.slice(0, 10).map((g) => (
                  <li
                    key={g.cardId}
                    className="flex flex-wrap justify-between gap-2"
                    data-testid="readiness-gain-row"
                  >
                    <span>{t('s4m.readiness.gains.card', { id: g.cardId })}</span>
                    <span className="tabular-nums opacity-80">
                      {pct(g.baseline)} → {pct(g.afterReview)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-xs opacity-70">{t('s4m.readiness.gains.advice')}</p>
              <div className="mt-3">
                <Button variant="secondary" onClick={() => (window.location.href = '/review')}>
                  {t('s4m.readiness.gains.open')}
                </Button>
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}
