/**
 * Card schedule actions: forget a card (spec 10.68 FGT-001, FGT-003) and set its due date by hand
 * (spec 10.51 RSC-001).
 *
 * Both are pure plans over a card's scheduling fields. Nothing here reads a database or a clock:
 * callers pass `now`, and the day a learner means is passed as a day key plus the zone offset the
 * browser reports, so the same input gives the same answer on every device.
 *
 * What each action touches, stated once so the confirm can say it:
 *  - Forget puts the memory state back to a new card. The content, tags, deck, suspended flag and bury
 *    date stay. The review log is never rewritten: the history of the reviews stays on the record.
 *  - Set-due replaces the scheduler's due date for this card only. Stability, difficulty, reps and
 *    lapses stay, so the next grade schedules normally from the card's real memory.
 *
 * Undo is a compare-and-set on the scheduling fields. A snapshot taken before the action goes back only
 * while the card is still exactly as the action left it; a card that was reviewed in between is refused
 * rather than overwritten, because the review is newer than the undo.
 */

/** The scheduling fields an action may change. Everything else on the card is out of reach. */
export interface ScheduleFields {
  /** 0 New, 1 Learning, 2 Review, 3 Relearning. */
  state: number
  /** ISO timestamp. */
  due: string
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  reps: number
  lapses: number
  lastReview: string | null
  learningStep: number
}

export const SCHEDULE_FIELD_KEYS = [
  'state',
  'due',
  'stability',
  'difficulty',
  'elapsedDays',
  'scheduledDays',
  'reps',
  'lapses',
  'lastReview',
  'learningStep',
] as const satisfies readonly (keyof ScheduleFields)[]

export const CARD_STATE_NEW = 0

/** The furthest a hand-set date may sit from today, in days. Ten years, so a typo of a year is refused. */
export const MAX_SET_DUE_DAYS = 3650

export type ScheduleRefusal =
  | 'nothing_to_forget'
  | 'card_is_new'
  | 'bad_date'
  | 'date_in_past'
  | 'date_too_far'
  | 'same_day'
  | 'bad_snapshot'
  | 'card_changed_since'

export interface ForgetPlan {
  ok: true
  before: ScheduleFields
  after: ScheduleFields
  /** What the confirm names as discarded. */
  lost: { reps: number; lapses: number; stabilityDays: number; state: number }
}

export interface SetDuePlan {
  ok: true
  before: ScheduleFields
  after: ScheduleFields
  /** The learner's chosen day, echoed back for the confirm. */
  day: string
  /** Whole days between the old due day and the new one; negative when the card comes sooner. */
  shiftDays: number
  direction: 'later' | 'earlier'
  /** True when the card was not yet due and is being pulled forward before its scheduled day. */
  pulledForward: boolean
}

export interface Refused {
  ok: false
  refusal: ScheduleRefusal
}

export function scheduleFieldsOf(card: ScheduleFields): ScheduleFields {
  return {
    state: card.state,
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsedDays,
    scheduledDays: card.scheduledDays,
    reps: card.reps,
    lapses: card.lapses,
    lastReview: card.lastReview,
    learningStep: card.learningStep,
  }
}

export function sameSchedule(a: ScheduleFields, b: ScheduleFields): boolean {
  return SCHEDULE_FIELD_KEYS.every((key) => a[key] === b[key])
}

const round1 = (n: number): number => Math.round(n * 10) / 10

/**
 * Plan a forget. A card that is new and has never been reviewed has nothing to forget; the refusal
 * says so instead of writing an identical row and calling it a change.
 */
export function planForget(card: ScheduleFields, now: Date): ForgetPlan | Refused {
  const before = scheduleFieldsOf(card)
  if (before.state === CARD_STATE_NEW && before.reps === 0 && before.lapses === 0) {
    return { ok: false, refusal: 'nothing_to_forget' }
  }
  const after: ScheduleFields = {
    state: CARD_STATE_NEW,
    due: now.toISOString(),
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    lastReview: null,
    learningStep: 0,
  }
  return {
    ok: true,
    before,
    after,
    lost: {
      reps: before.reps,
      lapses: before.lapses,
      stabilityDays: round1(before.stability),
      state: before.state,
    },
  }
}

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

/** Parse a `YYYY-MM-DD` key into a calendar day number (days since 1970-01-01), or null if it is not a real date. */
export function scheduleDayNumber(day: string): number | null {
  const m = DAY_KEY.exec(day)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const ms = Date.UTC(y, mo - 1, d)
  const back = new Date(ms)
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    return null
  }
  return Math.round(ms / DAY_MS)
}

/**
 * The learner's day for an instant, from the zone offset a browser reports
 * (`Date.getTimezoneOffset()`: minutes UTC is ahead of local, so UTC+2 is -120).
 */
export function scheduleLocalDayKey(instant: Date, offsetMinutes: number): string {
  const local = new Date(instant.getTime() - offsetMinutes * 60_000)
  return local.toISOString().slice(0, 10)
}

/** The instant a learner's local day starts, as ISO. */
export function localDayStartIso(day: string, offsetMinutes: number): string | null {
  const n = scheduleDayNumber(day)
  if (n === null) return null
  return new Date(n * DAY_MS + offsetMinutes * 60_000).toISOString()
}

/**
 * Plan a hand-set due date. The day is the learner's local day and the card comes due when that day
 * starts, so a card set to "tomorrow" is there when tomorrow opens, not at a UTC midnight that may fall
 * the evening before. A new card has no schedule to replace, so it is refused rather than given a due
 * date for a card with no memory.
 */
export function planSetDue(
  card: ScheduleFields,
  input: { day: string; offsetMinutes: number },
  now: Date,
): SetDuePlan | Refused {
  const before = scheduleFieldsOf(card)
  if (before.state === CARD_STATE_NEW) return { ok: false, refusal: 'card_is_new' }
  const chosen = scheduleDayNumber(input.day)
  if (chosen === null) return { ok: false, refusal: 'bad_date' }
  if (!Number.isFinite(input.offsetMinutes) || Math.abs(input.offsetMinutes) > 14 * 60) {
    return { ok: false, refusal: 'bad_date' }
  }
  const today = scheduleDayNumber(scheduleLocalDayKey(now, input.offsetMinutes))
  if (today === null) return { ok: false, refusal: 'bad_date' }
  if (chosen < today) return { ok: false, refusal: 'date_in_past' }
  if (chosen - today > MAX_SET_DUE_DAYS) return { ok: false, refusal: 'date_too_far' }

  const dueIso = localDayStartIso(input.day, input.offsetMinutes)
  if (dueIso === null) return { ok: false, refusal: 'bad_date' }
  const oldDue = Date.parse(before.due)
  if (Number.isNaN(oldDue)) return { ok: false, refusal: 'bad_date' }
  const oldDay = scheduleDayNumber(scheduleLocalDayKey(new Date(oldDue), input.offsetMinutes))
  if (oldDay === null) return { ok: false, refusal: 'bad_date' }
  if (oldDay === chosen) return { ok: false, refusal: 'same_day' }

  const shiftDays = chosen - oldDay
  return {
    ok: true,
    before,
    after: { ...before, due: dueIso },
    day: input.day,
    shiftDays,
    direction: shiftDays > 0 ? 'later' : 'earlier',
    pulledForward: oldDay > today && chosen < oldDay,
  }
}

/** True for a snapshot with every scheduling field present and of the right type. */
export function isScheduleFields(value: unknown): value is ScheduleFields {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  const num = (k: string) => typeof v[k] === 'number' && Number.isFinite(v[k] as number)
  return (
    num('state') &&
    typeof v.due === 'string' &&
    !Number.isNaN(Date.parse(v.due)) &&
    num('stability') &&
    num('difficulty') &&
    num('elapsedDays') &&
    num('scheduledDays') &&
    num('reps') &&
    num('lapses') &&
    (v.lastReview === null ||
      (typeof v.lastReview === 'string' && !Number.isNaN(Date.parse(v.lastReview)))) &&
    num('learningStep') &&
    (v.state as number) >= 0 &&
    (v.state as number) <= 3
  )
}

/**
 * Plan an undo. `current` is the card as it stands now, `after` the snapshot the action left, and
 * `before` the snapshot to put back. The restore runs only while current equals after.
 */
export function planUndo(
  current: ScheduleFields,
  snapshots: { before: unknown; after: unknown },
): { ok: true; restore: ScheduleFields } | Refused {
  if (!isScheduleFields(snapshots.before) || !isScheduleFields(snapshots.after)) {
    return { ok: false, refusal: 'bad_snapshot' }
  }
  if (!sameSchedule(scheduleFieldsOf(current), snapshots.after)) {
    return { ok: false, refusal: 'card_changed_since' }
  }
  return { ok: true, restore: scheduleFieldsOf(snapshots.before) }
}
