'use client'

/**
 * Break and wrap-up panels (AMB-2500, 1600, 1601, 2706), rendered in
 * place on the focus page - never as modals over the ambient screen
 * (1600 rule 3).
 *
 * Both panels render from the core rule modules rather than keeping a second copy of the rules
 * (packages/core/src/focus/breaks/*, .../end/*):
 *
 * BreakPanel takes the break's own state (break-state.ts `startBreak`), so the countdown it shows
 * is the state's `remainingSeconds`, "time is up" is `endsOnItsOwn`, and the scene it dims to is
 * `dimsScene()`. A fixed-length break says its length is up and still waits for the user; an
 * open-ended one never ends by itself. The optional movement prompt is the one the user opted into
 * (movement.ts), and it is absent unless they did.
 *
 * WrapUpPanel takes its structure from wrap-up.ts `wrapUpView`: which lines exist, the short
 * version under two minutes, and the four actions in their stated order. The note is
 * end-note.ts: one plain-text line, capped at END_NOTE_MAX_CHARS, saved on a deliberate press, with
 * a rotating prompt while prompts are on. The break it offers is break-offer.ts's length - a fifth
 * of the session, capped - and the panel carries nothing from wrap-up-limits.ts's prohibited list.
 */

import { useState } from 'react'
import { Coffee, Play, X } from 'lucide-react'
import { type WrapUpSummary } from '@learning-hub/core/focus/session'
import {
  WRAP_UP_ACTIONS,
  type WrapUpAction,
  wrapUpView,
} from '@learning-hub/core/focus/end/wrap-up'
import { END_NOTE_MAX_CHARS, clampNote, nextPrompt } from '@learning-hub/core/focus/end/end-note'
import { breakLengthMinutes } from '@learning-hub/core/focus/end/break-offer'
import { wrapUpWording } from '@learning-hub/core/focus/end/interrupted-end'
import {
  type BreakState,
  dimsScene,
  endsOnItsOwn,
} from '@learning-hub/core/focus/breaks/break-state'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

function mmss(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function BreakPanel({
  state,
  announceLengthReached,
  onResume,
  locale,
  movementPrompt = null,
}: {
  /** The break's state, built by break-state.ts `startBreak` and ticked by the caller. */
  state: BreakState
  /**
   * Whether the "time is up" line may be shown. The reminder obeys the notice switch and quiet
   * hours, so the length is reached by the rule while the line is withheld by the notice policy.
   */
  announceLengthReached: boolean
  onResume(): void
  locale: string
  /**
   * AMB-2502: the prompt the user opted into, rotated by movement.ts `nextPrompt` and handed over
   * as catalog keys. Null (the default) means they did not opt in, and nothing is shown.
   */
  movementPrompt?: { text: string; seated: string } | null
}) {
  const { t } = useAppTranslator(locale)
  const lengthReached = endsOnItsOwn(state) && announceLengthReached
  return (
    <section
      className="panel flex flex-col items-center gap-3 p-10 text-center opacity-90"
      aria-label={t('focus.break.title')}
      data-testid="focus-break-panel"
      data-break-scene={dimsScene()}
    >
      <Coffee className="h-6 w-6 text-tertiary" aria-hidden="true" />
      <p className="text-lg font-medium">{t('focus.break.title')}</p>
      {lengthReached ? (
        <p className="text-sm text-tertiary" role="status">
          {t('focus.break.lengthReached')}
        </p>
      ) : state.remainingSeconds !== null ? (
        <p className="text-4xl font-bold tabular-nums" role="status" aria-live="polite">
          {mmss(Math.max(0, state.remainingSeconds))}
        </p>
      ) : (
        <p className="text-sm text-tertiary">{t('focus.break.openEnded')}</p>
      )}
      <button
        type="button"
        onClick={onResume}
        className="inline-flex items-center gap-2 rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 [@media(pointer:coarse)]:min-h-11"
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        {t('focus.break.resume')}
      </button>
      {/* AMB-2502 rules 2 and 5: one plain sentence, and the seated alternative always with it. */}
      {movementPrompt && (
        <div className="space-y-1" data-movement-prompt="">
          <p className="text-sm">{t(movementPrompt.text)}</p>
          <p className="text-xs text-tertiary">
            {t('c4c.movement.seatedLabel')}: {t(movementPrompt.seated)}
          </p>
        </div>
      )}
    </section>
  )
}

/** Which wrap-up line a core view-model line is, so the app's own words and digits are used. */
const LINE_KEYS: Record<string, string> = {
  Length: 'focus.wrapup.length',
  Task: 'focus.wrapup.task',
  Scene: 'focus.wrapup.scene',
  Today: 'focus.wrapup.todayTotal',
}

const ACTION_LABELS: Record<WrapUpAction, string> = {
  'add-note': 'focus.wrapup.saveNote',
  'start-break': 'c4c.end.startBreakMinutes',
  'start-another': 'focus.wrapup.another',
  close: 'focus.wrapup.close',
}

export function WrapUpPanel({
  wrapUp,
  onSaveNote,
  onStartBreak,
  onStartAnother,
  onClose,
  locale,
  notes = [],
  promptsEnabled = true,
  interrupted = false,
  continueMinutes = null,
  onContinue,
}: {
  /** Plain-time notes about interruptions/restores (AMB-2905): time, never a score. */
  notes?: string[]
  wrapUp: WrapUpSummary
  onSaveNote(text: string): void
  onStartBreak(): void
  onStartAnother(): void
  onClose(): void
  locale: string
  /** The note prompts are the user's to turn off (end-note.ts rule 2). */
  promptsEnabled?: boolean
  /**
   * AMB-1605 rule 2: the session ended because the app closed and came back past the restore
   * window, so the wrap up says that rather than claiming the session finished.
   */
  interrupted?: boolean
  /**
   * AMB-1605 rule 5: the minutes the session did not use, offered as a new session. Null means no
   * offer. It is never preselected or focused, and the action row below stays the same.
   */
  continueMinutes?: number | null
  onContinue?(minutes: number): void
}) {
  const { t } = useAppTranslator(locale)
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)
  // A plural message formats its own argument, so a count goes in as a number.
  const minutesCount = (s: number) => Math.round(s / 60)
  const view = wrapUpView({
    focusedSeconds: wrapUp.focusedSeconds,
    plannedMinutes: wrapUp.plannedMinutes,
    taskLabel: wrapUp.taskLabel,
    sceneName: wrapUp.sceneName,
    todayTotalSeconds: wrapUp.todayTotalSeconds,
  })
  const prompt = nextPrompt(0, promptsEnabled)
  const breakMinutes = breakLengthMinutes(null, wrapUp.plannedMinutes)

  if (view.shortVersion) {
    // AMB-1600 rule 5: under 2 minutes there is nothing to summarize.
    return (
      <GlassPanel
        as="section"
        radius={18}
        className="space-y-3 p-6 text-center"
        aria-label={t('focus.wrapup.title')}
      >
        <p className="text-sm">{t('focus.wrapup.short')}</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-neutral-300 px-4 py-1.5 text-sm dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
        >
          {t('focus.wrapup.close')}
        </button>
      </GlassPanel>
    )
  }

  const value = (label: string): string => {
    if (label === 'Length')
      return t('focus.wrapup.minutesValue', { n: minutesCount(wrapUp.focusedSeconds) })
    if (label === 'Today')
      return t('focus.wrapup.minutesValue', { n: minutesCount(wrapUp.todayTotalSeconds) })
    return ''
  }

  return (
    <section
      className="panel space-y-4 p-6 transition-opacity"
      style={{ transitionDuration: `${view.fadeMs}ms` }}
      aria-label={t('focus.wrapup.title')}
      data-testid="focus-wrapup"
    >
      <h2 className="text-sm font-semibold text-strong">{t('focus.wrapup.title')}</h2>
      <p className="text-sm" data-wrap-up-wording="">
        {t(wrapUpWording(interrupted))}
      </p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {view.lines.map((line) => (
          <div key={line.label} className={LINE_KEYS[line.label] === undefined ? 'col-span-2' : ''}>
            <dt className="text-tertiary">{t(LINE_KEYS[line.label] ?? line.label)}</dt>
            <dd className="font-medium tabular-nums">
              {value(line.label) === '' ? line.value : value(line.label)}
            </dd>
          </div>
        ))}
        {wrapUp.breaks > 0 && (
          <div className="col-span-2 text-xs text-tertiary">
            {t('focus.wrapup.breaksLine', {
              count: wrapUp.breaks,
              minutes: minutesCount(wrapUp.breakSeconds),
            })}
          </div>
        )}
      </dl>
      {notes.map((n) => (
        <p key={n} className="text-xs text-tertiary">
          {n}
        </p>
      ))}

      {/* The note field belongs to the first action in WRAP_UP_ACTIONS. */}
      <div>
        <label className="mb-1 block text-xs text-tertiary" htmlFor="wrapup-note">
          {t('focus.wrapup.notePrompt')}
        </label>
        <textarea
          id="wrapup-note"
          rows={1}
          maxLength={END_NOTE_MAX_CHARS}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={prompt ?? undefined}
          className="input w-full resize-y"
          dir="auto"
        />
      </div>

      {continueMinutes !== null && onContinue && (
        <div className="space-y-2" data-continue-offer="">
          <p className="text-sm">{t('focEnd.offer.line', { n: continueMinutes })}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onContinue(continueMinutes)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
            >
              {t('focEnd.offer.start', { n: continueMinutes })}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
            >
              {t('focEnd.offer.no')}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {WRAP_UP_ACTIONS.map((action) => {
          if (action === 'add-note')
            return (
              <button
                key={action}
                type="button"
                disabled={note.trim() === '' || noteSaved}
                onClick={() => {
                  onSaveNote(clampNote(note))
                  setNoteSaved(true)
                }}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 disabled:opacity-50 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center"
              >
                {noteSaved ? t('focus.wrapup.noteSaved') : t('focus.wrapup.saveNote')}
              </button>
            )
          if (action === 'start-break')
            return (
              <button
                key={action}
                type="button"
                onClick={onStartBreak}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
              >
                <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                {t(ACTION_LABELS[action], { n: breakMinutes })}
              </button>
            )
          if (action === 'start-another')
            return (
              <button
                key={action}
                type="button"
                onClick={onStartAnother}
                className="inline-flex items-center gap-1.5 rounded-lg bg-hub-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 [@media(pointer:coarse)]:min-h-11"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {t(ACTION_LABELS[action])}
              </button>
            )
          return (
            <button
              key={action}
              type="button"
              onClick={onClose}
              className="ms-auto inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 [@media(pointer:coarse)]:min-h-11"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t(ACTION_LABELS[action])}
            </button>
          )
        })}
      </div>
    </section>
  )
}
