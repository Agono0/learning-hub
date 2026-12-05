/**
 * Deck options: the per-deck scheduling policies of spec folder 10.
 *
 * AS-BUILT before this module: the review queue (`review.ts` buildSession,
 * `fsrs.ts` dueQueueSelector) already orders due cards most-overdue first, deck
 * retention and weights are per-deck, and there was no cap, no easy days, no
 * interval ceiling and no sibling hold. This module adds those as PURE
 * functions. Nothing here reads a database or a clock; callers pass day keys
 * ("YYYY-MM-DD" in the learner's day) and an `rng`, so every rule is testable
 * and identical on every device.
 *
 * Spec: 10/96 DRL-001..003 (review cap), 10/95 MXI-001..002 (max interval),
 * 10/113 EZD-001 (easy days), 10/90 NIO-001 (new card order), 10/91 SNI-001..002
 * (sibling hold).
 */

/** FSRS card states used by the queue (matches `StudyState`). */
export const CARD_NEW = 0
export const CARD_LEARNING = 1
export const CARD_REVIEW = 2
export const CARD_RELEARNING = 3

export const NEW_CARD_ORDERS = ['added', 'random'] as const
export type NewCardOrder = (typeof NEW_CARD_ORDERS)[number]

/** MXI-001 rule 1: the lowest cap a learner can set, so it cannot fight learning steps. */
export const MIN_MAX_INTERVAL_DAYS = 4
/** SNI-001: sibling hold, in learner day keys. 0 turns the hold off. */
export const MIN_SIBLING_HOLD_DAYS = 0
export const MAX_SIBLING_HOLD_DAYS = 30
export const MAX_REVIEW_CAP = 9999

/** The deck option record as stored on the `decks` row. */
export interface DeckOptions {
  /** null = no cap (default). */
  maxReviewsPerDay: number | null
  /** DRL-003: let new cards in even when the review cap is spent. Default false. */
  newCardsIgnoreReviewCap: boolean
  /** null = no ceiling (default). */
  maxIntervalDays: number | null
  newCardOrder: NewCardOrder
  /** 0 = off. Default 1 day. */
  siblingHoldDays: number
  /** Bit i set = JS weekday i (0 Sunday .. 6 Saturday) is an easy day. 0 = none. */
  easyWeekdays: number
}

export const DEFAULT_DECK_OPTIONS: DeckOptions = {
  maxReviewsPerDay: null,
  newCardsIgnoreReviewCap: false,
  maxIntervalDays: null,
  newCardOrder: 'added',
  siblingHoldDays: 1,
  easyWeekdays: 0,
}

export type DeckOptionsResult =
  { ok: true; options: DeckOptions } | { ok: false; error: string; field: keyof DeckOptions }

function isInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v)
}

/**
 * Validate a partial patch against `base` and return the merged record. Every
 * field is checked and the first failure names the field, so the settings form
 * can point at it. Unknown keys are ignored.
 */
export function mergeDeckOptions(base: DeckOptions, patch: unknown): DeckOptionsResult {
  const p = (patch && typeof patch === 'object' ? patch : {}) as Record<string, unknown>
  const next: DeckOptions = { ...base }

  if ('maxReviewsPerDay' in p) {
    const v = p.maxReviewsPerDay
    if (v === null) next.maxReviewsPerDay = null
    else if (isInt(v) && v >= 1 && v <= MAX_REVIEW_CAP) next.maxReviewsPerDay = v
    else return { ok: false, field: 'maxReviewsPerDay', error: 'cap must be 1 to 9999 or off' }
  }
  if ('newCardsIgnoreReviewCap' in p) {
    if (typeof p.newCardsIgnoreReviewCap !== 'boolean')
      return { ok: false, field: 'newCardsIgnoreReviewCap', error: 'must be true or false' }
    next.newCardsIgnoreReviewCap = p.newCardsIgnoreReviewCap
  }
  if ('maxIntervalDays' in p) {
    const v = p.maxIntervalDays
    if (v === null) next.maxIntervalDays = null
    else if (isInt(v) && v >= MIN_MAX_INTERVAL_DAYS) next.maxIntervalDays = v
    else
      return {
        ok: false,
        field: 'maxIntervalDays',
        error: `maximum interval must be at least ${MIN_MAX_INTERVAL_DAYS} days or off`,
      }
  }
  if ('newCardOrder' in p) {
    if (!NEW_CARD_ORDERS.includes(p.newCardOrder as NewCardOrder))
      return { ok: false, field: 'newCardOrder', error: 'order must be added or random' }
    next.newCardOrder = p.newCardOrder as NewCardOrder
  }
  if ('siblingHoldDays' in p) {
    const v = p.siblingHoldDays
    if (!isInt(v) || v < MIN_SIBLING_HOLD_DAYS || v > MAX_SIBLING_HOLD_DAYS)
      return { ok: false, field: 'siblingHoldDays', error: 'hold must be 0 to 30 days' }
    next.siblingHoldDays = v
  }
  if ('easyWeekdays' in p) {
    const v = p.easyWeekdays
    if (!isInt(v) || v < 0 || v > 127)
      return { ok: false, field: 'easyWeekdays', error: 'easy days must be a 7-bit set' }
    // EZD-001: marking all seven days easy leaves nowhere to move to; refuse it.
    if (v === 127)
      return { ok: false, field: 'easyWeekdays', error: 'at least one weekday must stay normal' }
    next.easyWeekdays = v
  }
  return { ok: true, options: next }
}

// ─── Day keys ───────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000

/** Day key to UTC midnight ms. Day keys are calendar labels, so UTC math is exact. */
function keyMs(key: string): number {
  return Date.parse(`${key}T00:00:00Z`)
}

/** Whole days from `a` to `b` (b minus a). */
export function dayDiff(a: string, b: string): number {
  return Math.round((keyMs(b) - keyMs(a)) / DAY_MS)
}

export function addDays(key: string, n: number): string {
  return new Date(keyMs(key) + n * DAY_MS).toISOString().slice(0, 10)
}

/** JS weekday (0 Sunday .. 6 Saturday) of a day key. */
export function weekdayOf(key: string): number {
  return new Date(keyMs(key)).getUTCDay()
}

// ─── Max interval (MXI-001, MXI-002) ────────────────────────────────────────

export interface ClampResult {
  days: number
  clamped: boolean
}

/**
 * Clamp a computed interval to the deck ceiling. Only the interval moves: the
 * caller keeps stability and difficulty as computed (MXI-001 rule 2). A card
 * the learner placed by hand is never clamped (MXI-002); the next computed
 * interval respects the cap again.
 */
export function clampInterval(
  days: number,
  cap: number | null,
  opts: { handPlaced?: boolean } = {},
): ClampResult {
  if (cap == null || opts.handPlaced || days <= cap) return { days, clamped: false }
  return { days: cap, clamped: true }
}

export interface CapTension {
  /** Cards beyond the ceiling because of policy (the cap changed after they were set). */
  policy: number
  /** Cards beyond the ceiling because the learner placed them by hand. */
  hand: number
}

/** MXI-001 rule 6 and MXI-002 rule 2: count cards living beyond the ceiling, split by cause. */
export function countCapTension(
  cards: readonly { scheduledDays: number; handPlaced?: boolean }[],
  cap: number | null,
): CapTension {
  const out: CapTension = { policy: 0, hand: 0 }
  if (cap == null) return out
  for (const c of cards) {
    if (c.scheduledDays <= cap) continue
    if (c.handPlaced) out.hand++
    else out.policy++
  }
  return out
}

// ─── Easy days (EZD-001) ────────────────────────────────────────────────────

/**
 * Slack window in days, same shape as fuzz (SCH-004): no slack for very short
 * intervals, then a share of the interval that grows slowly. An exact short
 * interval beats a lighter weekday (EZD-001 rule 4).
 */
export function slackDays(interval: number): number {
  if (interval < 3) return 0
  if (interval < 7) return 1
  if (interval < 20) return Math.round(interval * 0.15)
  return Math.round(interval * 0.05)
}

export interface EasyDayResult {
  /** Final interval in days. */
  days: number
  /** True when the date was moved off an easy day. */
  moved: boolean
}

/**
 * Move a new due date off an easy weekday, only inside the slack window. It
 * looks for the nearest normal weekday, preferring the earlier day on a tie
 * (reviewing slightly early costs less than late). If every day in the window
 * is easy, or the window is empty, the interval stays exact.
 *
 * `today` is the learner's day key and `intervalDays` the scheduler's output.
 * Only called for intervals computed AFTER the setting is saved (rule 3), so
 * existing due dates are never rewritten.
 */
export function applyEasyDays(
  today: string,
  intervalDays: number,
  easyWeekdays: number,
): EasyDayResult {
  if (easyWeekdays === 0 || intervalDays < 1) return { days: intervalDays, moved: false }
  const isEasy = (offset: number) => (easyWeekdays >> weekdayOf(addDays(today, offset))) & 1
  if (!isEasy(intervalDays)) return { days: intervalDays, moved: false }
  const slack = slackDays(intervalDays)
  for (let d = 1; d <= slack; d++) {
    // The earlier candidate must still be in the future.
    if (intervalDays - d >= 1 && !isEasy(intervalDays - d))
      return { days: intervalDays - d, moved: true }
    if (!isEasy(intervalDays + d)) return { days: intervalDays + d, moved: true }
  }
  return { days: intervalDays, moved: false }
}

/** Order the seven weekdays for display, starting at the learner's week start (0 Sunday .. 6). */
export function weekdayDisplayOrder(weekStart: number): number[] {
  const start = ((Math.trunc(weekStart) % 7) + 7) % 7
  return Array.from({ length: 7 }, (_, i) => (start + i) % 7)
}

export function toggleEasyWeekday(mask: number, weekday: number): number {
  return mask ^ (1 << weekday)
}

// ─── Daily review cap (DRL-001..003) ────────────────────────────────────────

export interface QueueCard {
  id: number
  state: number
  /** Due instant as ISO. Used only for most-overdue-first ordering. */
  due: string
}

/** Learning and relearning cards are mid-step; the cap never counts or blocks them (DRL-001 rule 5). */
export function isInStep(card: { state: number }): boolean {
  return card.state === CARD_LEARNING || card.state === CARD_RELEARNING
}

export type CapState = 'uncapped' | 'open' | 'capped'

export interface ReviewCapPlan {
  /** Cards to serve now: all in-step cards, then reviews up to the remaining budget. */
  serve: number[]
  /** Due reviews held back by the cap. They stay due and unchanged (rule 4). */
  remainder: number
  state: CapState
  /** Reviews still allowed today after this plan. null when uncapped. */
  budgetLeft: number | null
}

/**
 * Apply the deck review cap to today's due cards.
 *
 * `servedToday` is how many cap-counting reviews the learner already did today
 * (review-state answers, not steps). Reviews are served most overdue first so
 * the budget lands where memory risk is highest (rule 3). In-step cards are
 * always served and never counted.
 */
export function planReviewCap(
  due: readonly QueueCard[],
  cap: number | null,
  servedToday: number,
): ReviewCapPlan {
  const steps = due.filter(isInStep)
  const reviews = due
    .filter((c) => c.state === CARD_REVIEW)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id - b.id))
  if (cap == null) {
    return {
      serve: [...steps.map((c) => c.id), ...reviews.map((c) => c.id)],
      remainder: 0,
      state: 'uncapped',
      budgetLeft: null,
    }
  }
  const budget = Math.max(0, cap - Math.max(0, servedToday))
  const served = reviews.slice(0, budget)
  const remainder = reviews.length - served.length
  const budgetLeft = budget - served.length
  return {
    serve: [...steps.map((c) => c.id), ...served.map((c) => c.id)],
    remainder,
    // Capped once the budget is spent, whether or not anything is still waiting.
    state: budgetLeft === 0 ? 'capped' : 'open',
    budgetLeft,
  }
}

/**
 * DRL-003: may new cards be introduced right now? Held at a spent cap unless the
 * deck's toggle is on. The new-card intake cap still applies separately.
 */
export function newCardsAllowed(
  opts: Pick<DeckOptions, 'maxReviewsPerDay' | 'newCardsIgnoreReviewCap'>,
  plan: Pick<ReviewCapPlan, 'state'>,
): boolean {
  if (plan.state !== 'capped') return true
  return opts.newCardsIgnoreReviewCap
}

/** The day-done line (DRL-001 rule 7, DRL-003 rule 4). Says "capped", never "finished". */
export function capStateLine(
  opts: Pick<DeckOptions, 'newCardsIgnoreReviewCap'>,
  plan: Pick<ReviewCapPlan, 'state' | 'remainder'>,
): string | null {
  if (plan.state !== 'capped') return null
  const tail = opts.newCardsIgnoreReviewCap ? 'new cards continue' : 'new cards held'
  const rest =
    plan.remainder > 0
      ? ` ${plan.remainder} review${plan.remainder === 1 ? '' : 's'} wait for tomorrow.`
      : ''
  return `Review cap reached; ${tail}.${rest}`
}

// ─── New card pick (NIO-001) and sibling hold (SNI-001, SNI-002) ────────────

export interface UnseenCard {
  id: number
  noteId: number | null
  /** Insertion sequence of the card. Stable across devices. */
  addedSeq: number
  suspended?: boolean
  /** True for cards the learner placed by hand: they leave the queue (NIO-001 rule 4). */
  handPlaced?: boolean
}

export interface NoteSiblingState {
  /** Day key of the most recent introduction of any sibling in the note, or null. */
  lastIntroDay: string | null
  /** The introduced sibling is suspended: keep the hold while suspended (SNI-002 rule 2). */
  introducedSuspended?: boolean
  /** Every introduced sibling was deleted: the hold releases (SNI-002 rule 1). */
  introducedDeleted?: boolean
}

/** Is a note's next sibling past its hold on `today`? Counts day keys, not hours (SNI-001 rule 8). */
export function siblingEligible(
  state: NoteSiblingState | undefined,
  holdDays: number,
  today: string,
): boolean {
  if (holdDays <= 0 || !state || state.lastIntroDay == null) return true
  if (state.introducedDeleted) return true
  if (state.introducedSuspended) return false
  return dayDiff(state.lastIntroDay, today) >= holdDays
}

export interface PickNewInput {
  unseen: readonly UnseenCard[]
  /** How many new cards the intake cap allows now. */
  count: number
  order: NewCardOrder
  holdDays: number
  today: string
  notes: ReadonlyMap<number, NoteSiblingState>
  /** Uniform [0, 1). Injected so tests are deterministic. */
  rng: () => number
}

export interface PickNewResult {
  picked: number[]
  /** Cards held by the sibling rule. They still count as new for deck counts (SNI-001 rule 4). */
  held: number
}

/**
 * Pick the next new cards. Hand-placed and suspended cards never enter the
 * queue. Added order sorts by insertion sequence; random draws uniformly from
 * the pool at each pick. After a sibling is picked its note is held for the
 * rest of this call, so one fact does not arrive as two questions in a morning.
 */
export function pickNewCards(input: PickNewInput): PickNewResult {
  const pool = input.unseen.filter((c) => !c.suspended && !c.handPlaced)
  const ordered =
    input.order === 'added' ? [...pool].sort((a, b) => a.addedSeq - b.addedSeq) : [...pool]
  const picked: number[] = []
  const pickedNotes = new Set<number>()
  let held = 0
  const remaining = [...ordered]
  while (picked.length < input.count && remaining.length > 0) {
    const i =
      input.order === 'added'
        ? 0
        : Math.min(remaining.length - 1, Math.floor(input.rng() * remaining.length))
    const card = remaining.splice(i, 1)[0]!
    if (card.noteId != null) {
      const blocked =
        pickedNotes.has(card.noteId) && input.holdDays > 0
          ? true
          : !siblingEligible(input.notes.get(card.noteId), input.holdDays, input.today)
      if (blocked) {
        held++
        continue
      }
      pickedNotes.add(card.noteId)
    }
    picked.push(card.id)
  }
  return { picked, held }
}

/**
 * NIO-002: what the queue may tell the learner about what is next. Added order
 * previews the next few in order; random shows the count only.
 */
export function newQueuePreview(
  unseen: readonly UnseenCard[],
  order: NewCardOrder,
  n = 3,
): { kind: 'preview'; ids: number[] } | { kind: 'count'; count: number } {
  const pool = unseen.filter((c) => !c.suspended && !c.handPlaced)
  if (order === 'random') return { kind: 'count', count: pool.length }
  return {
    kind: 'preview',
    ids: [...pool]
      .sort((a, b) => a.addedSeq - b.addedSeq)
      .slice(0, n)
      .map((c) => c.id),
  }
}

// ─── Applying the interval policies to a scheduler result ───────────────────

export interface IntervalPatch {
  /** Card state after the review (2 = Review). Only review-state results are adjusted. */
  state: number
  scheduledDays: number
  /** Due instant as ISO. */
  due: string
}

export interface AdjustedInterval {
  scheduledDays: number
  due: string
  clamped: boolean
  movedOffEasyDay: boolean
}

/**
 * Apply the deck's max interval and easy days to the interval the scheduler just
 * returned. Order matters: clamp first, then move off an easy day, so an easy-day
 * shift can never push a card past the ceiling (the final value is clamped again).
 *
 * Learning and relearning results (minutes-long steps, scheduledDays 0) are left
 * exactly as the scheduler gave them. Stability and difficulty are not inputs and
 * are never changed (MXI-001 rule 2). `nowIso` is the review instant; the day key
 * is its UTC date, which the caller replaces with the learner's day key where it has one.
 */
export function adjustScheduledInterval(
  opts: Pick<DeckOptions, 'maxIntervalDays' | 'easyWeekdays'>,
  patch: IntervalPatch,
  nowIso: string,
  today: string = nowIso.slice(0, 10),
): AdjustedInterval {
  const unchanged: AdjustedInterval = {
    scheduledDays: patch.scheduledDays,
    due: patch.due,
    clamped: false,
    movedOffEasyDay: false,
  }
  if (patch.state !== CARD_REVIEW || patch.scheduledDays < 1) return unchanged
  if (opts.maxIntervalDays == null && opts.easyWeekdays === 0) return unchanged

  let days = patch.scheduledDays
  const clamp = clampInterval(days, opts.maxIntervalDays)
  days = clamp.days
  const easy = applyEasyDays(today, days, opts.easyWeekdays)
  days = easy.days
  const final = clampInterval(days, opts.maxIntervalDays)
  days = final.days
  if (days === patch.scheduledDays) return unchanged
  return {
    scheduledDays: days,
    due: new Date(Date.parse(nowIso) + days * DAY_MS).toISOString(),
    clamped: clamp.clamped || final.clamped,
    movedOffEasyDay: easy.moved,
  }
}
