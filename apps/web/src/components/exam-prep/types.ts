/** Shapes returned by GET /api/exam-prep (mirrors db's ExamPrepRun, JSON-safe). */
export interface PrepReviewDto {
  cardId: number
  deckId: number
  deck: string
  label: string
  recallBefore: number
  examRecallAfter: number
  gain: number
  nth: number
}

export interface PrepDayDto {
  date: string
  rest: boolean
  reviews: PrepReviewDto[]
  meanExamRecallAfter: number
}

export interface PrepPlanDto {
  exam: string
  from: string
  targetRecall: number
  days: PrepDayDto[]
  summary: {
    studyDays: number
    restDays: number
    plannedReviews: number
    distinctCards: number
    baseline: number
    planned: number
    belowTarget: number
    seenCards: number
    unseenCards: number
    capacityBound: boolean
    truncated: boolean
    consideredCards: number
  }
  confidence: { level: 'insufficient' | 'low' | 'moderate' | 'good'; reason: string }
  options: {
    perDay: number
    minGain: number
    maxReviewsPerCard: number
    maxCards: number
    restWeekdays: number[]
  }
  expired: boolean
  assumptions: string[]
  /** 'cram' when the plan was built in cram mode (PLN-124); absent on a normal plan. */
  mode?: 'normal' | 'cram'
  cram?: {
    windowDays: number
    daysToExam: number | null
    rankedBy: 'gain-per-minute'
    estimatedCards: number
    fallbackSeconds: number
    perDay: number
    honestLine: string
  }
}

export interface ExamPrepResponse {
  ok: boolean
  title?: string
  plan?: PrepPlanDto
  note?: string
  exams?: { id: number; title: string; date: string; courseId: number | null }[]
}

export const pct = (n: number): string => `${Math.round(n * 100)}%`

/** The most cards the review page accepts in one explicit list. */
export const MAX_LIST = 100

/** Link that opens the review queue on exactly these cards, in this order. */
export function reviewHref(cardIds: readonly number[]): string {
  return `/review?cardIds=${cardIds.slice(0, MAX_LIST).join(',')}`
}

/**
 * The headline sentence. The model name, the "if every review is made and
 * remembered" condition, both dates and the baseline sit inside the sentence so
 * a screenshot of it cannot be read as a forecast or a promise.
 */
export function headline(plan: PrepPlanDto, examDate: string): string {
  const s = plan.summary
  return `The model estimates, as of ${plan.from}, that average recall on ${examDate} would move from ${pct(s.baseline)} if you review nothing more to ${pct(s.planned)} if you make all ${s.plannedReviews} planned reviews and remember each card.`
}

/** Local wizard inputs. A course is a deadline association, never a deck filter. */
export interface GuidedPrepInput {
  examId: string
  date: string
  title: string
  deckIds: number[]
  perDay: string
  target: string
  rest: number[]
}

export interface PrepDeck {
  id: number
  name: string
}
export interface PrepCourse {
  id: number
  title: string
}

function wholeNumber(value: string, min: number, max: number): number {
  if (!value.trim()) throw new Error('Enter a whole number.')
  const n = Number(value)
  if (!Number.isInteger(n) || n < min || n > max)
    throw new Error(`Enter a whole number from ${min} to ${max}.`)
  return n
}

/** Explicit empty selection must never fall through to API's all-decks default. */
export function guidedPrepQuery(input: GuidedPrepInput): Record<string, string | number> {
  const ids = [...new Set(input.deckIds)].sort((a, b) => a - b)
  if (!ids.length) throw new Error('Choose at least one deck.')
  if (ids.length > 200 || ids.some((id) => !Number.isSafeInteger(id) || id < 1))
    throw new Error('Choose up to 200 valid decks.')
  const rest = [...new Set(input.rest)].sort()
  if (rest.some((d) => !Number.isInteger(d) || d < 0 || d > 6) || rest.length === 7)
    throw new Error('Leave at least one study day in the week.')
  const target = wholeNumber(input.target, 50, 99) / 100
  const perDay = wholeNumber(input.perDay, 1, 100)
  const scope = { target, perDay, deckIds: ids.join(','), rest: rest.join(',') }
  if (input.examId)
    return { ...scope, examId: wholeNumber(input.examId, 1, Number.MAX_SAFE_INTEGER) }
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    !Number.isFinite(Date.parse(`${input.date}T00:00:00Z`)) ||
    new Date(`${input.date}T00:00:00Z`).toISOString().slice(0, 10) !== input.date
  )
    throw new Error('Choose a valid exam date.')
  if (!input.title.trim() || input.title.trim().length > 120)
    throw new Error('Enter an exam title of 1 to 120 characters.')
  return { ...scope, date: input.date, title: input.title.trim() }
}

/** Weekly template budget is independent of card count. Supports one rest day only. */
export function weeklyTemplateInput(minutes: string, restDay: string) {
  return {
    weeklyMinutes: wholeNumber(minutes, 30, 3000),
    restDay: restDay === '' ? null : wholeNumber(restDay, 0, 6),
  }
}
