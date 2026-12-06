'use client'

/**
 * CloseOutCard: the end-of-study-day check-in (spec 19.4, PLN-134). After the study day boundary it shows
 * what was planned, what was done and how many reviews were done for the day that just ended, then asks one
 * optional question. No score, no grade, no streak warning. Skipping keeps only the skip time. Nothing here
 * changes a review date or the plan.
 *
 * The ledger (planned, done, reviews per study day, and the records) comes from GET /api/study-days and the close-out
 * is saved with POST, so it syncs between devices (migration 186). Minutes are bucketed in the learner zone on the
 * server. The journal entry and per-block move actions are not built yet.
 */
import React, { useMemo, useState } from 'react'
import { MoonStar } from 'lucide-react'
import {
  MAX_ANSWER_LENGTH,
  nextPrompt,
  pendingCloseOut,
  unfinishedMinutes,
} from '@learning-hub/core/planner/close-out'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, TextArea } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'
import { currentAppLocale, formatCalendarDay } from '@/lib/app-locale'

export function CloseOutCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { ledger, close } = useStudyDays()
  const [answer, setAnswer] = useState('')

  const data = ledger.data
  // The sweep's fetch stub can answer `{ data: {} }`: an envelope with no arrays in it. Guarding
  // only `data` let `pendingCloseOut` call `.map` on undefined, which is the crash #2325 reports.
  const pending =
    data && data.snapshots && data.records
      ? pendingCloseOut(data.snapshots, data.records, data.today)
      : null
  const prompt = useMemo(() => nextPrompt(data?.records ?? []), [data?.records])
  if (!pending) return null

  const finish = (skipped: boolean) => {
    close.mutate({
      day: pending.dayKey,
      status: skipped ? 'skipped' : 'closed',
      promptId: prompt,
      answer: skipped ? undefined : answer,
    })
    setAnswer('')
  }

  const [before = '', after = ''] = t('l6.closeOut.day', { day: '\u0000' }).split('\u0000')
  const dayParts = [before, after]
  const left = unfinishedMinutes(pending)
  const stat = (label: string, value: number) => (
    <div className="rounded-2xl bg-black/5 px-3 py-2 dark:bg-white/5">
      <div className="text-lg font-semibold tabular-nums text-strong">{value}</div>
      <div className="text-xs text-tertiary">{label}</div>
    </div>
  )

  return (
    <section
      dir={dir}
      aria-label={t('l6.closeOut.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <MoonStar className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('l6.closeOut.title')}
      </h2>
      <p className="mb-3 text-xs text-tertiary">
        {dayParts[0]}
        {/* A calendar day, through the one rule that carries the Arabic order marks. */}
        {formatCalendarDay(pending.dayKey, currentAppLocale())}
        {dayParts[1]}
      </p>
      <div className="mb-3 grid grid-cols-3 gap-2">
        {stat(t('l6.closeOut.planned'), pending.plannedMinutes)}
        {stat(t('l6.closeOut.done'), pending.doneMinutes)}
        {stat(t('l6.closeOut.reviews'), pending.reviewsDone)}
      </div>
      {left > 0 && (
        <p className="mb-3 text-xs text-secondary">{t('l6.closeOut.left', { min: left })}</p>
      )}
      <TextArea
        label={t(`l6.closeOut.prompt.${prompt}`)}
        hint={t('l6.closeOut.optional')}
        rows={2}
        maxLength={MAX_ANSWER_LENGTH}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" disabled={close.isPending} onClick={() => finish(true)}>
          {t('l6.closeOut.skip')}
        </Button>
        <Button disabled={close.isPending} onClick={() => finish(false)}>
          {t('l6.closeOut.done.button')}
        </Button>
      </div>
      {close.isError && (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {t('l6.closeOut.error')}
        </p>
      )}
      <p className="mt-2 text-xs text-tertiary">
        {t('l6.closeOut.note')} {t('l6.closeOut.once')}
      </p>
    </section>
  )
}
