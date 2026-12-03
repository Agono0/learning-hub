'use client'

/**
 * Pre-start summary (AMB-2700): one screen states what will happen -
 * length, scene, sound, break rhythm and what is recorded - with every
 * line editable in place. The Start action is the primary control and
 * the first focusable element (rule 5): it sits first in DOM order and
 * is moved to the visual end with `order` classes. The screen never
 * starts on its own (rule 6).
 */

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Play } from 'lucide-react'
import { Toggle } from '@/ui/Toggle'
import {
  BREAK_INTERVALS_MIN,
  BREAK_LENGTHS_MIN,
  COUNTDOWN_OPTIONS,
  dndStatementKey,
  type SessionDraft,
} from '@learning-hub/core'
import { useAppTranslator } from '@/lib/use-app-translator'

interface Props {
  draft: SessionDraft
  /** Current scene name for the scene line (undefined = none active). */
  sceneName?: string
  /** Current soundscape summary for the sound line. */
  soundSummary?: string
  onChange(next: SessionDraft): void
  onStart(): void
  starting: boolean
  locale: string
}

export function SessionStartSummary({
  draft,
  sceneName,
  soundSummary,
  onChange,
  onStart,
  starting,
  locale,
}: Props) {
  const { t } = useAppTranslator(locale)
  // Focus the start control after mount (no autoFocus attribute; the
  // server HTML must match).
  const startRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    startRef.current?.focus()
  }, [])

  const breakText =
    draft.breakIntervalMin === 0
      ? t('focus.summary.breaksOff')
      : t('focus.summary.breakRhythm', {
          interval: String(draft.breakIntervalMin),
          length:
            draft.breakLengthMin === null
              ? t('focus.summary.breakOpen')
              : String(draft.breakLengthMin),
        })

  return (
    <section className="panel space-y-3 p-4" aria-label={t('focus.summary.title')}>
      <div className="flex flex-col">
        <button
          ref={startRef}
          type="button"
          onClick={onStart}
          disabled={starting}
          className="order-last inline-flex items-center justify-center gap-2 rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {starting ? t('focus.summary.starting') : t('focus.summary.start')}
        </button>

        <ul className="order-first mb-3 space-y-2 text-sm">
          {/* Length */}
          <li className="flex items-center justify-between gap-3">
            <span className="text-tertiary">{t('focus.summary.length')}</span>
            <label className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                max={180}
                value={draft.plannedMinutes}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    plannedMinutes: Math.min(180, Math.max(5, Number(e.target.value) || 5)),
                  })
                }
                className="input w-20"
                aria-label={t('focus.summary.length')}
              />
              <span className="text-tertiary">{t('focus.summary.minutes')}</span>
            </label>
          </li>

          {/* Scene (edited on the scene screen; linked, not duplicated) */}
          <li className="flex items-center justify-between gap-3">
            <span className="text-tertiary">{t('focus.summary.scene')}</span>
            <Link href="/scene" className="text-ac-text underline-offset-2 hover:underline">
              {sceneName ?? t('focus.summary.sceneNone')}
            </Link>
          </li>

          {/* Sound */}
          <li className="flex items-center justify-between gap-3">
            <span className="text-tertiary">{t('focus.summary.sound')}</span>
            <Link href="/scene" className="text-ac-text underline-offset-2 hover:underline">
              {soundSummary ?? t('focus.summary.soundDefault')}
            </Link>
          </li>

          {/* Break rhythm: interval + length, edited in place */}
          <li className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-tertiary">{t('focus.summary.breaks')}</span>
            <span className="flex items-center gap-1.5">
              <select
                className="input"
                aria-label={t('focus.summary.breakInterval')}
                value={draft.breakIntervalMin}
                onChange={(e) => onChange({ ...draft, breakIntervalMin: Number(e.target.value) })}
              >
                {BREAK_INTERVALS_MIN.map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? t('focus.summary.breaksOff') : `${m} min`}
                  </option>
                ))}
              </select>
              {draft.breakIntervalMin > 0 && (
                <select
                  className="input"
                  aria-label={t('focus.summary.breakLength')}
                  value={draft.breakLengthMin === null ? 'open' : draft.breakLengthMin}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      breakLengthMin: e.target.value === 'open' ? null : Number(e.target.value),
                    })
                  }
                >
                  {BREAK_LENGTHS_MIN.map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                  <option value="open">{t('focus.summary.breakOpen')}</option>
                </select>
              )}
            </span>
          </li>

          {/* Countdown */}
          <li className="flex items-center justify-between gap-3">
            <span className="text-tertiary">{t('focus.summary.countdown')}</span>
            <select
              className="input"
              aria-label={t('focus.summary.countdown')}
              value={draft.countdownSeconds}
              onChange={(e) => onChange({ ...draft, countdownSeconds: Number(e.target.value) })}
            >
              {COUNTDOWN_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === 0 ? t('focus.summary.countdownOff') : `${s} s`}
                </option>
              ))}
            </select>
          </li>

          {/* Automatic pause on interruptions (AMB-2906): per session, shown here,
              never claimed to be more accurate either way. */}
          <li>
            <Toggle
              label={t('focus.summary.autoPause')}
              description={
                draft.autoPause === false
                  ? t('focus.summary.autoPauseOff')
                  : t('focus.summary.autoPauseOn')
              }
              checked={draft.autoPause !== false}
              onChange={(checked) => onChange({ ...draft, autoPause: checked })}
            />
          </li>

          {/* Do not disturb for this session (AMB-3200): off by default, never
              remembered, one line saying exactly what it quiets. It quiets the
              app only; the help line says the device decides the rest. */}
          <li>
            <Toggle
              label={t('focus.dnd.label')}
              description={t(
                dndStatementKey({ on: draft.dnd === true, quietBreakReminders: false }),
              )}
              checked={draft.dnd === true}
              onChange={(checked) => onChange({ ...draft, dnd: checked })}
            />
            <p className="mt-1 text-xs text-tertiary">{t('focus.dnd.help')}</p>
          </li>

          {/* Records: plain words, never "tracking" (AMB-2700 rule 7) */}
          <li>
            <Toggle
              label={t('focus.summary.records')}
              description={
                draft.keepRecords ? t('focus.summary.recordsOn') : t('focus.summary.recordsOff')
              }
              checked={draft.keepRecords}
              onChange={(checked) => onChange({ ...draft, keepRecords: checked })}
            />
          </li>
        </ul>

        {/* Screen-reader summary of the current choices (visible text too,
            one line per AMB-2505 rule 4 for breaks). */}
        <p className="order-first mb-2 text-xs text-tertiary" aria-live="polite">
          {breakText}
        </p>
      </div>
    </section>
  )
}
