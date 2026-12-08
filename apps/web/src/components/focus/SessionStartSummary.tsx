'use client'

/**
 * Pre-start summary (AMB-2700): one screen states what will happen -
 * length, scene, sound, break rhythm and what is recorded - with every
 * line editable in place. The Start action is the primary control and
 * the first focusable element (rule 5): it sits first in DOM order and
 * is moved to the visual end with `order` classes. The screen never
 * starts on its own (rule 6).
 *
 * The five lines and their order come from the rule module
 * (packages/core/src/focus/start/start-summary.ts SUMMARY_LINE_ORDER): this file supplies the
 * control for each line, and the rule decides which lines exist and where they sit, so a change to
 * the screen's order is a change to the rule and not a rearrangement of this JSX. The break line's
 * shape (no breaks / open ended / fixed) is `breakRhythmText`'s, and the words are the app's own
 * catalog so the screen stays bilingual.
 */

import { Fragment, useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { Play } from 'lucide-react'
import { Toggle } from '@/ui/Toggle'
import {
  BREAK_INTERVALS_MIN,
  BREAK_LENGTHS_MIN,
  COUNTDOWN_OPTIONS,
  type SessionDraft,
} from '@learning-hub/core/focus/session'
import { summaryKey } from '@learning-hub/core/notifications/dnd'
import {
  SUMMARY_LINE_ORDER,
  breakRhythmText,
  type SummaryLineId,
} from '@learning-hub/core/focus/start/start-summary'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

interface Props {
  draft: SessionDraft
  /** Current scene name for the scene line (undefined = none active). */
  sceneName?: string
  /** Current soundscape summary for the sound line. */
  soundSummary?: string
  onChange(next: SessionDraft): void
  /** Keeps the page's own task state in step with the field, so the legacy start carries it. */
  onTask?(task: string): void
  onStart(): void
  starting: boolean
  locale: string
}

export function SessionStartSummary({
  draft,
  sceneName,
  soundSummary,
  onChange,
  onTask,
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

  // The rule states the shape of the break line; the catalog states its words.
  const breakShape = breakRhythmText(draft.breakIntervalMin, draft.breakLengthMin)
  const breakText =
    breakShape === 'No breaks'
      ? t('focus.summary.breaksOff')
      : t('focus.summary.breakRhythm', {
          interval: String(draft.breakIntervalMin),
          length:
            draft.breakLengthMin === null
              ? t('focus.summary.breakOpen')
              : String(draft.breakLengthMin),
        })

  const rows: Record<SummaryLineId, ReactNode> = {
    length: (
      <li key="length" className="flex items-center justify-between gap-3">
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
    ),
    scene: (
      <li key="scene" className="flex items-center justify-between gap-3">
        <span className="text-tertiary">{t('focus.summary.scene')}</span>
        <Link href="/scene" className="text-ac-text underline-offset-2 hover:underline">
          {sceneName ?? t('focus.summary.sceneNone')}
        </Link>
      </li>
    ),
    sound: (
      <li key="sound" className="flex items-center justify-between gap-3">
        <span className="text-tertiary">{t('focus.summary.sound')}</span>
        <Link href="/scene" className="text-ac-text underline-offset-2 hover:underline">
          {soundSummary ?? t('focus.summary.soundDefault')}
        </Link>
      </li>
    ),
    breaks: (
      <li key="breaks" className="flex flex-wrap items-center justify-between gap-2">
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
                {m === 0 ? t('focus.summary.breaksOff') : t('focus.plan.length', { minutes: m })}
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
                  {t('focus.plan.length', { minutes: m })}
                </option>
              ))}
              <option value="open">{t('focus.summary.breakOpen')}</option>
            </select>
          )}
        </span>
      </li>
    ),
    records: (
      <li key="records">
        <Toggle
          label={t('focus.summary.records')}
          description={
            draft.keepRecords ? t('focus.summary.recordsOn') : t('focus.summary.recordsOff')
          }
          checked={draft.keepRecords}
          onChange={(checked) => onChange({ ...draft, keepRecords: checked })}
        />
      </li>
    ),
  }

  return (
    <GlassPanel as="section" radius={18} className="space-y-3 p-4" aria-label={t('focus.summary.title')}>
      <div className="flex flex-col">
        <button
          ref={startRef}
          type="button"
          onClick={onStart}
          disabled={starting}
          className="order-last inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-hub-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {starting ? t('focus.summary.starting') : t('focus.summary.start')}
        </button>

        {/* The one thing the block is for sits with the Start it feeds, not in a panel below it
            (#2256). It stays after the button in DOM order so Start is still the first focusable
            control (rule 5), and takes the visual slot just above it with `order`. */}
        <input
          className="input order-[9998] w-full"
          placeholder={t('focPhone.draft.taskPlaceholder')}
          aria-label={t('focPhone.draft.taskPlaceholder')}
          value={draft.taskLabel ?? ''}
          onChange={(e) => {
            onChange({ ...draft, taskLabel: e.target.value || undefined })
            onTask?.(e.target.value)
          }}
        />

        <ul className="order-first mb-3 space-y-2 text-sm">
          {SUMMARY_LINE_ORDER.map((id) => (
            <Fragment key={id}>
              {rows[id]}
              {/* Settings that belong to a session rather than to the five summary lines, kept
                  between the break rhythm and the record line where they have always been. */}
              {id === 'breaks' && (
                <>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-tertiary">{t('focus.summary.countdown')}</span>
                    <select
                      className="input"
                      aria-label={t('focus.summary.countdown')}
                      value={draft.countdownSeconds}
                      onChange={(e) =>
                        onChange({ ...draft, countdownSeconds: Number(e.target.value) })
                      }
                    >
                      {COUNTDOWN_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s === 0
                            ? t('focus.summary.countdownOff')
                            : t('focPhone.summary.seconds', { seconds: s })}
                        </option>
                      ))}
                    </select>
                  </li>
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
                  <li>
                    <Toggle
                      label={t('focus.dnd.label')}
                      description={t(
                        summaryKey({ dnd: draft.dnd === true, suppressBreakReminders: false }),
                      )}
                      checked={draft.dnd === true}
                      onChange={(checked) => onChange({ ...draft, dnd: checked })}
                    />
                    <p className="mt-1 text-xs text-tertiary">{t('focus.dnd.help')}</p>
                  </li>
                  {/* AMB-2502 rule 1: the movement prompt is a choice per session, offered only
                      when the session actually takes breaks, and off unless it is turned on. */}
                  {draft.breakIntervalMin > 0 && (
                    <li>
                      <Toggle
                        label={t('c4c.movement.toggle')}
                        description={t(
                          draft.movementPrompts === true
                            ? 'c4c.movement.toggleOn'
                            : 'c4c.movement.toggleOff',
                        )}
                        checked={draft.movementPrompts === true}
                        onChange={(checked) => onChange({ ...draft, movementPrompts: checked })}
                      />
                    </li>
                  )}
                </>
              )}
            </Fragment>
          ))}
        </ul>

        {/* Screen-reader summary of the current choices (visible text too,
            one line per AMB-2505 rule 4 for breaks). */}
        <p className="order-first mb-2 text-xs text-tertiary" aria-live="polite">
          {breakText}
        </p>
      </div>
    </GlassPanel>
  )
}
