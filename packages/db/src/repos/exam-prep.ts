/**
 * Exam prep repository: one read-only pipeline for the API, CLI and MCP.
 * It loads cards, runs core's pure planner and labels the result. It never
 * writes a review, a schedule or a card.
 */
import { and, desc, inArray, sql } from 'drizzle-orm'
import { notUndoneReview } from './cards'
import { parseExamDate } from '@learning-hub/core/readiness/report'
import { planCramPrep, type CramTiming } from '@learning-hub/core/exam-prep/cram'
import { planExamPrep } from '@learning-hub/core/exam-prep/plan'
import { type PrepPlan } from '@learning-hub/core/exam-prep/model'
import { getDb, type LearningHubDB } from '../client'
import { cards, revlog } from '../schema'
import { getReadinessExam, loadReadinessInputs } from './readiness'

export interface ExamPrepQuery {
  examId?: number
  date?: string
  title?: string
  target: number
  perDay: number
  minGain: number
  maxReviewsPerCard: number
  restWeekdays?: readonly number[]
  deckIds?: readonly number[]
  /** Whose workspace may label the plan's cards. Omit for the install's own. */
  workspaceId?: string | null
  /** 'cram' ranks by gain per minute and is refused outside its window (PLN-124). Default 'normal'. */
  mode?: 'normal' | 'cram'
  /** The learner's cram window in days. Default 3, capped at 14. */
  cramWindowDays?: number
}

export interface LabeledReview {
  cardId: number
  deckId: number
  deck: string
  label: string
  recallBefore: number
  examRecallAfter: number
  gain: number
  nth: number
}

export interface LabeledDay {
  date: string
  rest: boolean
  reviews: LabeledReview[]
  meanExamRecallAfter: number
}

export interface ExamPrepRun {
  title: string
  plan: Omit<PrepPlan, 'days'> & { days: LabeledDay[] }
  /** Real reviews are made by the learner in the review queue. */
  note: string
}

export type ExamPrepResult =
  { ok: true; value: ExamPrepRun } | { ok: false; status: 400 | 404 | 422; error: string }

export const EXAM_PREP_NOTE =
  'This is a read-only model scenario. Nothing is scheduled or reviewed for you. Open a day in the review queue and answer the cards yourself.'

/** A short human label for a card from its JSON content (flat or nested one level). Never throws. */
export function cardLabel(content: unknown): string {
  const keys = ['front', 'question', 'prompt', 'text', 'term', 'title']
  const find = (o: unknown, depth: number): string | null => {
    if (!o || typeof o !== 'object') return null
    const c = o as Record<string, unknown>
    for (const k of keys) {
      const v = c[k]
      if (typeof v === 'string' && v.trim()) return clip(v)
    }
    if (depth > 0)
      for (const v of Object.values(c)) {
        const r = find(v, depth - 1)
        if (r) return r
      }
    return null
  }
  return find(content, 2) ?? 'Card'
}

function clip(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > 90 ? `${t.slice(0, 89)}…` : t
}

export async function runExamPrep(
  q: ExamPrepQuery,
  opts: { db?: LearningHubDB; now?: Date } = {},
): Promise<ExamPrepResult> {
  const db = opts.db ?? getDb()
  let target: { title: string; date: string }
  if (q.examId !== undefined) {
    const exam = getReadinessExam(q.examId, db)
    if (!exam) return { ok: false, status: 404, error: 'exam not found' }
    target = { title: exam.title, date: exam.date }
  } else if (q.date !== undefined) {
    target = { title: q.title ?? 'Exam', date: q.date }
  } else {
    return { ok: false, status: 400, error: 'examId or date is required' }
  }
  const exam = parseExamDate(target.date)
  if (!exam) {
    return q.examId !== undefined
      ? { ok: false, status: 422, error: 'exam date is not a valid date' }
      : { ok: false, status: 400, error: 'date must be YYYY-MM-DD or an ISO timestamp' }
  }
  const now = opts.now ?? new Date()
  const inputs = loadReadinessInputs({ deckIds: q.deckIds, workspaceId: q.workspaceId }, db)
  const shared = {
    perDay: q.perDay,
    minGain: q.minGain,
    maxReviewsPerCard: q.maxReviewsPerCard,
    restWeekdays: q.restWeekdays,
  }
  let plan: PrepPlan | null
  if (q.mode === 'cram') {
    const crammed = await planCramPrep(inputs.cards, now, exam, q.target, {
      ...shared,
      windowDays: q.cramWindowDays,
      timing: loadCardTiming(
        inputs.cards.map((c) => c.id),
        db,
      ),
    })
    if (!crammed.ok) return { ok: false, status: 422, error: crammed.message }
    plan = crammed.plan
  } else {
    plan = await planExamPrep(inputs.cards, now, exam, q.target, shared)
  }
  if (!plan)
    return { ok: false, status: 422, error: 'exam date is invalid or more than 366 days away' }

  const ids = [...new Set(plan.days.flatMap((d) => d.reviews.map((r) => r.cardId)))]
  const labels = new Map<number, string>()
  for (let i = 0; i < ids.length; i += 500) {
    const rows = db
      .select({ id: cards.id, content: cards.content })
      .from(cards)
      .where(inArray(cards.id, ids.slice(i, i + 500)))
      .all()
    for (const r of rows) labels.set(r.id, cardLabel(r.content))
  }
  const days: LabeledDay[] = plan.days.map((d) => ({
    ...d,
    reviews: d.reviews.map((r) => ({
      ...r,
      deck: inputs.deckNames.get(r.deckId) ?? `Deck ${r.deckId}`,
      label: labels.get(r.cardId) ?? 'Card',
    })),
  }))
  return { ok: true, value: { title: target.title, plan: { ...plan, days }, note: EXAM_PREP_NOTE } }
}

/** Median of a list, 0 for an empty one. Local so this repo does not depend on core's export list. */
function median(values: number[]): number {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2)
}

/** Review times core's timing model would keep: 0.5 s to 180 s, undone reviews excluded. */
const MIN_REVIEW_MS = 500
const MAX_REVIEW_MS = 180_000
/** Newest reviews read per batch of cards. Older history is not needed for a median. */
const TIMING_ROW_LIMIT = 20_000

/**
 * Median answer seconds per card from the review log, for cram mode's gain-per-minute ranking
 * (PLN-124 rule 2). A card with no usable time is simply absent, and the planner ranks it on the
 * overall median and says how many cards that was (rule 3).
 */
export function loadCardTiming(
  cardIds: readonly number[],
  db: LearningHubDB = getDb(),
): CramTiming[] {
  const ids = [...new Set(cardIds)]
  const out: CramTiming[] = []
  if (!ids.length) return out
  const byCard = new Map<number, number[]>()
  for (let i = 0; i < ids.length; i += 500) {
    const rows = db
      .select({ cardId: revlog.cardId, timeMs: revlog.timeMs })
      .from(revlog)
      .where(
        and(
          inArray(revlog.cardId, ids.slice(i, i + 500)),
          notUndoneReview(revlog.id),
        ),
      )
      .orderBy(desc(revlog.id))
      .limit(TIMING_ROW_LIMIT)
      .all()
    for (const r of rows) {
      if (r.timeMs < MIN_REVIEW_MS || r.timeMs > MAX_REVIEW_MS) continue
      const list = byCard.get(r.cardId)
      if (list) list.push(r.timeMs)
      else byCard.set(r.cardId, [r.timeMs])
    }
  }
  for (const [cardId, times] of byCard) out.push({ cardId, medianSeconds: median(times) / 1000 })
  return out
}
