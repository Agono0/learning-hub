/**
 * Learning HUB: the exam-day card (ARE-083).
 *
 * One small surface for the day itself: when to arrive, when it starts, what is
 * allowed in the room, and what to do once it is over. The times come from the
 * date's own stored zone, never the device's, so a learner who travels does not
 * see the exam shift under them.
 */

export type ExamDayState = 'upcoming' | 'post-exam'

export interface ExamDayInput {
  /** The exam start as an instant with its offset, e.g. 2026-12-05T09:00:00+02:00. */
  startInstant: string
  /** The IANA zone the date was stored in, carried for display. */
  zone: string
  /** Minutes before the start to arrive. Default 30. */
  arrivalLeadMinutes?: number
  /** Free text, shown exactly as the learner wrote it (rule 3). */
  materialsNote?: string | null
  /** Now, as an instant. */
  now: string
  /** Whether a prep plan exists for this date, for the final-day state. */
  hasPrepPlan?: boolean
}

export interface ExamDayTimeline {
  zone: string
  startInstant: string
  /** Start minus the arrival lead, computed on the stored instant. */
  arrivalInstant: string
  materialsNote: string | null
  /** Switches at the start instant (rule 4). */
  state: ExamDayState
  /** True in the post-exam state: offer to record the result (ARE-084). */
  offerRecordResult: boolean
  /** True when a plan exists, so the card can show its final-day state. */
  planFinalDay: boolean
}

const DEFAULT_LEAD_MINUTES = 30

function shiftMinutes(instant: string, minutes: number): string {
  const at = Date.parse(instant)
  if (Number.isNaN(at)) return instant
  return new Date(at - minutes * 60_000).toISOString()
}

/**
 * The exam-day timeline (ARE-083). The state flips at the start instant itself,
 * not at midnight, and the post-exam state carries the record-result offer so
 * the card never leaves the learner with nothing to do after the exam.
 */
export function examDayTimeline(input: ExamDayInput): ExamDayTimeline {
  const lead = Number.isFinite(input.arrivalLeadMinutes as number)
    ? Math.max(0, Math.floor(input.arrivalLeadMinutes as number))
    : DEFAULT_LEAD_MINUTES
  const start = Date.parse(input.startInstant)
  const now = Date.parse(input.now)
  const started = !Number.isNaN(start) && !Number.isNaN(now) && now >= start
  const note = input.materialsNote?.trim()
  return {
    zone: input.zone,
    startInstant: input.startInstant,
    arrivalInstant: shiftMinutes(input.startInstant, lead),
    materialsNote: note && note.length > 0 ? (input.materialsNote ?? null) : null,
    state: started ? 'post-exam' : 'upcoming',
    offerRecordResult: started,
    planFinalDay: input.hasPrepPlan === true,
  }
}
