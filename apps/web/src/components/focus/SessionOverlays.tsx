'use client'

/**
 * Break and wrap-up panels (AMB-2500, 1600, 1601, 2706), rendered in
 * place on the focus page - never as modals over the ambient screen
 * (1600 rule 3).
 *
 * BreakPanel: the timer is paused by the machine; a fixed-length break
 * shows a countdown, an open-ended one waits for the user; a break that
 * reached its length says so and still waits (2500 rules 3-4). Resume
 * returns to the exact timer position (rule 5, machine-guaranteed).
 *
 * WrapUpPanel: the short wrap-up (length, task, scene, today's total -
 * rule 1), the optional one-line note (1601), and the actions: save
 * note, start a break, start another session, close (rule 2). Under 2
 * minutes it shows the short version with no stats (rule 5). No
 * comparisons, no streak warnings, no countdowns (rule 6). The note
 * field never takes focus by itself (rule 7).
 */

import { useState } from 'react'
import { Coffee, Play, X } from 'lucide-react'
import { formatNumber, type WrapUpSummary } from '@learning-hub/core'
import { useAppTranslator } from '@/lib/use-app-translator'

function mmss(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function BreakPanel({
  breakSecondsLeft,
  lengthReached,
  onResume,
  locale,
}: {
  /** Seconds left for a fixed-length break; null = open ended. */
  breakSecondsLeft: number | null
  /** The fixed length ran out and the user has not resumed yet. */
  lengthReached: boolean
  onResume(): void
  locale: string
}) {
  const { t } = useAppTranslator(locale)
  return (
    <section
      className="panel flex flex-col items-center gap-3 p-10 text-center opacity-90"
      aria-label={t('focus.break.title')}
    >
      <Coffee className="h-6 w-6 text-tertiary" aria-hidden="true" />
      <p className="text-lg font-medium">{t('focus.break.title')}</p>
      {lengthReached ? (
        <p className="text-sm text-tertiary" role="status">
          {t('focus.break.lengthReached')}
        </p>
      ) : breakSecondsLeft !== null ? (
        <p className="text-4xl font-bold tabular-nums" role="status" aria-live="polite">
          {mmss(Math.max(0, breakSecondsLeft))}
        </p>
      ) : (
        <p className="text-sm text-tertiary">{t('focus.break.openEnded')}</p>
      )}
      <button
        type="button"
        onClick={onResume}
        className="inline-flex items-center gap-2 rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        {t('focus.break.resume')}
      </button>
    </section>
  )
}

export function WrapUpPanel({
  wrapUp,
  onSaveNote,
  onStartBreak,
  onStartAnother,
  onClose,
  locale,
  notes = [],
}: {
  /** Plain-time notes about interruptions/restores (AMB-2905): time, never a score. */
  notes?: string[]
  wrapUp: WrapUpSummary
  onSaveNote(text: string): void
  onStartBreak(): void
  onStartAnother(): void
  onClose(): void
  locale: string
}) {
  const { t } = useAppTranslator(locale)
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)
  const minutes = (s: number) => formatNumber(Math.round(s / 60), locale)

  if (wrapUp.shortVersion) {
    // AMB-1600 rule 5: under 2 minutes there is nothing to summarize.
    return (
      <section className="panel space-y-3 p-6 text-center" aria-label={t('focus.wrapup.title')}>
        <p className="text-sm">{t('focus.wrapup.short')}</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-neutral-300 px-4 py-1.5 text-sm dark:border-neutral-700"
        >
          {t('focus.wrapup.close')}
        </button>
      </section>
    )
  }

  return (
    <section
      className="panel space-y-4 p-6 transition-opacity duration-[400ms]"
      aria-label={t('focus.wrapup.title')}
    >
      <h2 className="text-sm font-semibold text-strong">{t('focus.wrapup.title')}</h2>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-tertiary">{t('focus.wrapup.length')}</dt>
          <dd className="font-medium tabular-nums">
            {t('focus.wrapup.minutesValue', { n: minutes(wrapUp.focusedSeconds) })}
          </dd>
        </div>
        <div>
          <dt className="text-tertiary">{t('focus.wrapup.todayTotal')}</dt>
          <dd className="font-medium tabular-nums">
            {t('focus.wrapup.minutesValue', { n: minutes(wrapUp.todayTotalSeconds) })}
          </dd>
        </div>
        {wrapUp.taskLabel && (
          <div className="col-span-2">
            <dt className="text-tertiary">{t('focus.wrapup.task')}</dt>
            <dd className="font-medium">{wrapUp.taskLabel}</dd>
          </div>
        )}
        {wrapUp.sceneName && (
          <div className="col-span-2">
            <dt className="text-tertiary">{t('focus.wrapup.scene')}</dt>
            <dd className="font-medium">{wrapUp.sceneName}</dd>
          </div>
        )}
        {wrapUp.breaks > 0 && (
          <div className="col-span-2 text-xs text-tertiary">
            {t('focus.wrapup.breaksLine', {
              count: formatNumber(wrapUp.breaks, locale),
              minutes: minutes(wrapUp.breakSeconds),
            })}
          </div>
        )}
      </dl>
      {notes.map((n) => (
        <p key={n} className="text-xs text-tertiary">
          {n}
        </p>
      ))}

      <div>
        <label className="mb-1 block text-xs text-tertiary" htmlFor="wrapup-note">
          {t('focus.wrapup.notePrompt')}
        </label>
        <textarea
          id="wrapup-note"
          rows={1}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="input w-full resize-y"
          dir="auto"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={note.trim() === '' || noteSaved}
          onClick={() => {
            onSaveNote(note)
            setNoteSaved(true)
          }}
          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 disabled:opacity-50"
        >
          {noteSaved ? t('focus.wrapup.noteSaved') : t('focus.wrapup.saveNote')}
        </button>
        <button
          type="button"
          onClick={onStartBreak}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
        >
          <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.wrapup.startBreak')}
        </button>
        <button
          type="button"
          onClick={onStartAnother}
          className="inline-flex items-center gap-1.5 rounded-lg bg-hub-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.wrapup.another')}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="ms-auto inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          {t('focus.wrapup.close')}
        </button>
      </div>
    </section>
  )
}
