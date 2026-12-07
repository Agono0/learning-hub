/**
 * Validation for exam dates and academic calendars (spec 24/06 ARE-080,
 * ARE-081). The shape mirrors the exam-profile validator: every violation
 * carries the path that failed and a stable code, so the editor can point at
 * the row and the catalog can name the problem in the reader's language.
 */
import { isIsoDayKey, isValidZone, isWallClock, periodsOverlap } from './dates'
import type { AcademicCalendarDraft, ExamDateDraft } from './types'

export interface ExamDateViolation {
  path: string
  code: string
  details?: Record<string, unknown>
}

function violation(
  path: string,
  code: string,
  details?: Record<string, unknown>,
): ExamDateViolation {
  return { path, code, ...(details ? { details } : {}) }
}

const isBlank = (s: string | null | undefined): boolean => (s ?? '').trim() === ''

/** The weight bounds the refusal names; the check below applies these same numbers. */
const WEIGHT_MIN = 0
const WEIGHT_MAX = 100

/** Every problem with an exam date draft, or an empty list. */
export function validateExamDate(draft: ExamDateDraft): ExamDateViolation[] {
  const out: ExamDateViolation[] = []
  if (isBlank(draft.title)) out.push(violation('title', 'title_missing'))
  if (!isIsoDayKey(draft.date)) out.push(violation('date', 'date_invalid'))
  if (draft.time !== null && !isWallClock(draft.time))
    out.push(violation('time', 'time_invalid', { time: draft.time }))
  if (draft.zoneId !== null && !isValidZone(draft.zoneId))
    out.push(violation('zoneId', 'zone_unknown', { zoneId: draft.zoneId }))
  if (
    typeof draft.weight !== 'number' ||
    !Number.isFinite(draft.weight) ||
    draft.weight < WEIGHT_MIN ||
    draft.weight > WEIGHT_MAX
  )
    out.push(violation('weight', 'weight_invalid', { min: WEIGHT_MIN, max: WEIGHT_MAX }))
  return out
}

/** Every problem with an academic calendar draft, or an empty list. */
export function validateAcademicCalendar(draft: AcademicCalendarDraft): ExamDateViolation[] {
  const out: ExamDateViolation[] = []
  // A calendar needs a name in at least one language; both blank is unusable.
  if (isBlank(draft.nameEn) && isBlank(draft.nameAr))
    out.push(violation('nameEn', 'calendar_name_missing'))
  if (draft.periods.length === 0) out.push(violation('periods', 'calendar_no_periods'))
  if (draft.periods.length > 60)
    out.push(violation('periods', 'calendar_too_many_periods', { count: draft.periods.length }))
  draft.periods.forEach((period, i) => {
    const base = `periods.${i}`
    if (isBlank(period.nameEn) && isBlank(period.nameAr))
      out.push(violation(`${base}.nameEn`, 'period_name_missing'))
    if (!isIsoDayKey(period.startDate)) out.push(violation(`${base}.startDate`, 'date_invalid'))
    if (!isIsoDayKey(period.endDate)) out.push(violation(`${base}.endDate`, 'date_invalid'))
    if (
      isIsoDayKey(period.startDate) &&
      isIsoDayKey(period.endDate) &&
      period.startDate > period.endDate
    )
      out.push(violation(`${base}.endDate`, 'period_inverted'))
  })
  // Periods of one calendar never overlap; a day belongs to one named span.
  const sorted = [...draft.periods].sort((a, b) => a.startDate.localeCompare(b.startDate))
  for (let i = 1; i < sorted.length; i++) {
    if (periodsOverlap(sorted[i - 1]!, sorted[i]!)) {
      out.push(
        violation('periods', 'period_overlap', {
          first: sorted[i - 1]!.nameEn || sorted[i - 1]!.nameAr,
          second: sorted[i]!.nameEn || sorted[i]!.nameAr,
        }),
      )
      break
    }
  }
  return out
}
