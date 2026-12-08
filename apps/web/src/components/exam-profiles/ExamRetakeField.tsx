'use client'

/**
 * The retake rule of a profile (ARE-033): unlimited, a wait in hours, or sittings per day. Also the
 * wait sentence the start screen shows when the server refuses a start.
 */
import React from 'react'
import {
  MAX_RETAKE_HOURS,
  MAX_RETAKES_PER_DAY,
  MIN_RETAKE_HOURS,
  MIN_RETAKES_PER_DAY,
  type ExamRetakePolicy,
} from '@learning-hub/core/exam-profiles'
import { SelectField, TextField } from '@/ui/Field'
import './exam-profiles-lane-catalogs'

/** The window a per-day limit counts over, named in the field label. */
const RETAKE_DAY_HOURS = 24

type Translate = (key: string, params?: Record<string, string | number>) => string

/** "2 h 5 min" style wait from whole minutes, in the learner's language. */
export function retakeWaitText(t: Translate, minutes: number): string {
  const whole = Math.max(1, Math.ceil(minutes))
  const hours = Math.floor(whole / 60)
  const mins = whole % 60
  return hours === 0
    ? t('exam.retake.wait.minutes', { minutes: mins })
    : t('exam.retake.wait.hours', { hours, minutes: mins })
}

export function ExamRetakeField({
  policy,
  onChange,
  t,
}: {
  policy: ExamRetakePolicy | undefined
  onChange: (next: ExamRetakePolicy) => void
  t: Translate
}) {
  const current = policy ?? { kind: 'unlimited' as const }
  return (
    <div className="grid grid-cols-2 gap-3" data-testid="exam-retake-field">
      <SelectField
        label={t('exam.retake.field')}
        value={current.kind}
        onChange={(e) => {
          const kind = e.target.value
          if (kind === 'cooldown') onChange({ kind, hours: 24 })
          else if (kind === 'max_per_day') onChange({ kind, perDay: 3 })
          else onChange({ kind: 'unlimited' })
        }}
      >
        <option value="unlimited">{t('exam.retake.unlimited')}</option>
        <option value="cooldown">{t('exam.retake.cooldown')}</option>
        <option value="max_per_day">{t('exam.retake.maxPerDay')}</option>
      </SelectField>
      {current.kind === 'cooldown' && (
        <TextField
          label={t('exam.retake.hours')}
          type="number"
          min={MIN_RETAKE_HOURS}
          max={MAX_RETAKE_HOURS}
          value={current.hours}
          onChange={(e) => onChange({ kind: 'cooldown', hours: Number(e.target.value) })}
        />
      )}
      {current.kind === 'max_per_day' && (
        <TextField
          label={t('exam.retake.perDay', { hours: RETAKE_DAY_HOURS })}
          type="number"
          min={MIN_RETAKES_PER_DAY}
          max={MAX_RETAKES_PER_DAY}
          value={current.perDay}
          onChange={(e) => onChange({ kind: 'max_per_day', perDay: Number(e.target.value) })}
        />
      )}
    </div>
  )
}

/** Minutes to wait when the error is the server's retake refusal, otherwise null. */
export function retakeWaitMinutes(err: unknown): number | null {
  const e = err as { status?: number; code?: string; detail?: { retryAfterMinutes?: unknown } }
  if (e?.status !== 429 || e.code !== 'exam_retake_wait') return null
  const m = e.detail?.retryAfterMinutes
  return typeof m === 'number' && Number.isFinite(m) ? m : null
}
