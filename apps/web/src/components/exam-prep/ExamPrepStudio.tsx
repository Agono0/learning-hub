'use client'

/**
 * Exam prep: pick an exam (or a date) and see a day-by-day review schedule the
 * memory model suggests. Read-only: nothing is scheduled or answered for you.
 * Every number sits next to its assumptions, and the baseline stays apart
 * from the scenario.
 */
import React, { useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { Button, Badge, Callout, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { AssumptionsBlock } from '@/components/readiness/AssumptionsBlock'
import { cramLine, cramWindowHint } from '@/lib/cram-line'
import { PrepDay } from './PrepDay'
import { ExamPrepWizard } from './ExamPrepWizard'
import { headline, pct, type ExamPrepResponse } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-prep-lane-catalogs'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ExamPrepStudio() {
  const { t } = useAppTranslator()
  const [mode, setMode] = useState<'guided' | 'advanced'>('guided')
  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={t('exam.profiles.planningMode')}
      >
        <Button
          variant={mode === 'guided' ? 'primary' : 'secondary'}
          aria-pressed={mode === 'guided'}
          onClick={() => setMode('guided')}
        >
          {t('exam.prep.mode.guided')}
        </Button>
        <Button
          variant={mode === 'advanced' ? 'primary' : 'secondary'}
          aria-pressed={mode === 'advanced'}
          onClick={() => setMode('advanced')}
        >
          {t('exam.prep.mode.advanced')}
        </Button>
      </div>
      {mode === 'guided' ? (
        <ExamPrepWizard renderPreview={(result) => <PrepPreview result={result} />} />
      ) : (
        <AdvancedPrepStudio />
      )}
    </div>
  )
}

function AdvancedPrepStudio() {
  const { t } = useAppTranslator()
  const [examId, setExamId] = useState('')
  const [date, setDate] = useState('')
  const [perDay, setPerDay] = useState('30')
  const [target, setTarget] = useState('85')
  const [rest, setRest] = useState<number[]>([])
  const [cram, setCram] = useState(false)
  const [cramWindow, setCramWindow] = useState('3')

  const exams = useQuery({
    queryKey: ['exam-prep', 'exams'],
    queryFn: () => apiGet<ExamPrepResponse>('/api/readiness'),
  })

  const chosen = examId !== '' || date !== ''
  const perDayN = Math.min(100, Math.max(0, Math.floor(Number(perDay) || 0)))
  const targetN = Math.min(99, Math.max(50, Math.floor(Number(target) || 85)))
  const cramWindowN = Math.min(14, Math.max(1, Math.floor(Number(cramWindow) || 3)))

  const prep = useQuery({
    queryKey: ['exam-prep', 'plan', examId, date, perDayN, targetN, rest, cram, cramWindowN],
    enabled: chosen,
    queryFn: () =>
      apiGet<ExamPrepResponse>('/api/exam-prep', {
        ...(examId !== '' ? { examId: Number(examId) } : { date, title: 'Exam' }),
        perDay: perDayN,
        target: targetN / 100,
        ...(rest.length ? { rest: rest.join(',') } : {}),
        ...(cram ? { mode: 'cram', cramWindow: cramWindowN } : {}),
      }),
  })

  return (
    <div className="space-y-4" data-testid="exam-prep-studio">
      <Panel title={t('exam.prep.controls.title')} data-testid="prep-controls">
        <div className="grid gap-3 sm:grid-cols-2">
          {/* The saved exams are the options here. A read that failed left the select holding only
              "choose a date", so the learner read it as "I have no saved exams". */}
          {exams.isError ? (
            <LocalizedLoadFailure
              error={exams.error}
              what={t('failure.what.examPacks')}
              onRetry={() => void exams.refetch()}
            />
          ) : null}
          <SelectField
            label={t('exam.prep.savedExam')}
            value={examId}
            onChange={(e) => {
              setExamId(e.target.value)
              if (e.target.value) setDate('')
            }}
            data-testid="prep-exam"
          >
            <option value="">{t('exam.prep.chooseDate')}</option>
            {(exams.data?.exams ?? []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} · {x.date}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('exam.prep.anyDate')}
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              if (e.target.value) setExamId('')
            }}
            data-testid="prep-date"
          />
          <TextField
            label={t('exam.prep.perDay')}
            inputMode="numeric"
            value={perDay}
            onChange={(e) => setPerDay(e.target.value)}
            data-testid="prep-perday"
          />
          <TextField
            label={t('exam.prep.targetRecall')}
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            data-testid="prep-target"
          />
        </div>
        <fieldset className="mt-3">
          <legend className="text-sm font-medium">{t('exam.prep.restDays')}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {DAYS.map((name, i) => (
              <label
                key={name}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-black/15 px-3 py-0.5 text-sm dark:border-white/20 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="checkbox"
                  checked={rest.includes(i)}
                  onChange={(e) =>
                    setRest(e.target.checked ? [...rest, i].sort() : rest.filter((d) => d !== i))
                  }
                  data-testid={`prep-rest-${i}`}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-3" data-testid="prep-cram">
          <legend className="text-sm font-medium">{t('exam.prep.cramMode')}</legend>
          <label className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={cram}
              onChange={(e) => setCram(e.target.checked)}
              data-testid="prep-cram-toggle"
            />
            {t('exam.prep.rankByGain')}
          </label>
          <div className="mt-2 max-w-56">
            <TextField
              label={t('exam.prep.cramWindow')}
              inputMode="numeric"
              value={cramWindow}
              onChange={(e) => setCramWindow(e.target.value)}
              data-testid="prep-cram-window"
            />
          </div>
          <p className="mt-1 text-xs opacity-70">{cramWindowHint(cramWindowN)}</p>
        </fieldset>
        <p className="mt-2 text-xs opacity-70">{t('exam.prep.dateNote')}</p>
      </Panel>

      {!chosen && (
        <EmptyState title={t('exam.prep.empty.title')}>{t('exam.prep.empty.body')}</EmptyState>
      )}
      {chosen && prep.isLoading && <Callout tone="neutral">{t('exam.prep.working')}</Callout>}
      {chosen && prep.isError && (
        <LocalizedLoadFailure
          error={prep.error}
          what={t('failure.what.examSchedule')}
          onRetry={() => void prep.refetch()}
        />
      )}

      {prep.data && <PrepPreview result={prep.data} />}
    </div>
  )
}

function PrepPreview({ result }: { result: ExamPrepResponse }) {
  const { t } = useAppTranslator()
  const plan = result?.plan
  // The read's own guard. `/api/exam-prep` answers `{ plan, title }`, and the body reaches the
  // schedule renderer directly. A 200 carrying `{}` (a proxy, a partial deploy) would otherwise
  // throw on `plan.summary`, so a payload without a plan is treated as the same failure as a
  // rejected request and says so with the page's own words. `exam` is checked too: a body that
  // carries the summary and the days but not the exam date is still not a plan, and `plan.exam`
  // is sliced below, so a guard that stops at the other two fields lets the throw through.
  if (!plan || !plan.summary || !Array.isArray(plan.days) || typeof plan.exam !== 'string') {
    return <Callout tone="danger">{t('exam.prep.buildFailed')}</Callout>
  }
  const cram = cramLine(plan)
  const examDay = plan?.exam?.slice(0, 10) ?? ''
  const todayKey = plan?.from ?? ''
  return (
    <div className="space-y-4">
      {plan && (
        <>
          <Panel
            title={result.title ?? 'Exam'}
            actions={
              <Badge tone={plan.expired ? 'danger' : 'accent'}>
                {plan.expired ? 'Date has passed' : `${plan.days.length} days before the exam`}
              </Badge>
            }
            data-testid="prep-summary"
          >
            {plan.summary.seenCards === 0 ? (
              <Callout tone="warning">{t('exam.prep.nothingStudied')}</Callout>
            ) : plan.expired ? (
              <Callout tone="warning">{t('exam.prep.datePassed')}</Callout>
            ) : (
              <div className="space-y-2">
                <p className="text-sm" data-testid="prep-headline">
                  {headline(plan, examDay)}
                </p>
                <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs opacity-70">{t('exam.prep.baseline')}</dt>
                    <dd className="tabular-nums" data-testid="prep-baseline">
                      {pct(plan.summary.baseline)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-70">{t('exam.prep.planned')}</dt>
                    <dd className="tabular-nums" data-testid="prep-planned">
                      {pct(plan.summary.planned)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-70">{t('exam.prep.plannedReviews')}</dt>
                    <dd className="tabular-nums">{plan.summary.plannedReviews}</dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-70">
                      {t('exam.prep.belowTarget', { target: pct(plan.targetRecall) })}
                    </dt>
                    <dd className="tabular-nums">{plan.summary.belowTarget}</dd>
                  </div>
                </dl>
                {plan.summary.unseenCards > 0 && (
                  <p className="text-xs opacity-70">
                    {plan.summary.unseenCards} new cards you have not studied are not in these
                    figures and not in the schedule.
                  </p>
                )}
                {plan.summary.truncated && (
                  <Callout tone="neutral">
                    You have a very large collection. The schedule only considers the{' '}
                    {plan.summary.consideredCards} cards the model expects you to remember least on
                    exam day, which is a prioritization and not a full-collection optimal plan. The
                    other {plan.summary.seenCards - plan.summary.consideredCards} cards are counted
                    at their no-review figure.
                  </Callout>
                )}
                {plan.summary.capacityBound && (
                  <Callout tone="neutral">{t('exam.prep.overLimit')}</Callout>
                )}
              </div>
            )}
          </Panel>

          {cram && (
            <Panel title={t('exam.prep.cram.title')} data-testid="prep-cram-line">
              <p className="text-sm">{cram.text}</p>
              <p className="mt-1 text-xs opacity-70">{cram.detail}</p>
              <Callout tone="neutral">{cram.honestLine}</Callout>
            </Panel>
          )}

          <AssumptionsBlock items={plan.assumptions} confidence={plan.confidence} />

          {plan.days.length > 0 && (
            <Panel title={t('exam.prep.days.title')} data-testid="prep-days">
              <p className="mb-2 text-xs opacity-70">{t('exam.prep.days.note')}</p>
              <ol className="space-y-2">
                {plan.days.map((d) => (
                  <PrepDay key={d.date} day={d} today={d.date === todayKey} />
                ))}
              </ol>
            </Panel>
          )}
        </>
      )}
    </div>
  )
}
