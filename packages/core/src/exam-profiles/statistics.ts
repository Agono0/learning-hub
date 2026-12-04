/**
 * Exam statistics (spec 24/11 ARE-142 to ARE-149). Pure: the caller passes the
 * stored sittings, nothing here reads a clock or a database.
 *
 * A learner's question after a mock is not "what did I score" but "what am I
 * weak at, and is it getting better". Every number here is read off the rows a
 * sitting already stores: its config snapshot, its paper, its answers and the
 * score written when it closed. There is no second count kept beside the
 * sittings, so a number can never disagree with the sitting it came from.
 *
 * Question-level outcomes come from `buildAttemptReview`, the same review the
 * result page reads, so the screen and the statistics can never disagree about
 * what was asked or what was right. That review re-applies the stored grading
 * rule to the stored answers; it is the one grading path, not a second one.
 *
 * Two measures are kept apart on purpose:
 * - topic accuracy is questions answered right over questions asked (ARE-143);
 * - the trend is the stored score fraction per sitting (ARE-146), so a paper
 *   with negative marking or section weights trends on its own scale, never on
 *   a forced 0..100.
 *
 * Small samples are stated, not shown as numbers: a topic with fewer than
 * `TOPIC_CONFIDENCE_MIN` asked questions is marked low-confidence (ARE-143 rule
 * 2), and a single sitting has no trend to draw (ARE-146 rule 1).
 */
import { weaknessRadar } from '../weakness'
import type { DiacriticsPolicy } from '../exam-sim/answer-policy'
import type { ExamAnswerRecord, ExamPaper } from './paper'
import { buildAttemptReview, collectMissedPractice, type AttemptReview } from './review'
import { buildAttemptTrend, type AttemptTrend } from './trend'
import type { ExamProfileConfig } from './types'

/**
 * Fewest asked questions a topic needs before its accuracy is shown as a number
 * (ARE-143 rule 2). Below it the screen says the sample is small instead.
 */
export const TOPIC_CONFIDENCE_MIN = 10

/** Most repeated-miss questions the payload lists; the rest are counted (ARE-144 rule 4). */
export const REPEATED_MISS_CAP = 20

/** One stored sitting, in the shape the statistics read. */
export interface StatisticsSittingInput {
  id: number
  startedAt: string
  status: 'running' | 'submitted' | 'expired'
  /** The server instant the sitting closes at; the review refuses a late answer past it. */
  endsAt: string
  submittedAt: string | null
  /** The config the sitting was assembled and graded under (ARE-006). */
  config: ExamProfileConfig
  paper: ExamPaper
  answers: readonly ExamAnswerRecord[]
  /** The stored score fraction, or null while the sitting is open. */
  fraction: number | null
  passed: boolean | null
  /** Per-section fractions as the score wrote them. */
  perSection: readonly { id: string; fraction: number }[]
  diacriticsPolicy?: DiacriticsPolicy | null
}

/** One closed sitting the numbers were read from, so every figure is traceable. */
export interface StatisticsSittingRow {
  attemptId: number
  startedAt: string
  fraction: number | null
  passed: boolean | null
}

/** One topic's line in one sitting. */
export interface TopicSittingLine {
  attemptId: number
  questions: number
  answered: number
  correct: number
}

/** What one topic (a paper section) looks like across the sittings it appeared in. */
export interface TopicAccuracy {
  /** The profile's section id; names can change, the id is what history holds. */
  id: string
  nameEn: string
  nameAr: string
  questions: number
  answered: number
  correct: number
  /** Correct over asked, 0 to 1, or null when the topic was never asked. */
  accuracy: number | null
  /** True when the topic has fewer than `TOPIC_CONFIDENCE_MIN` asked questions. */
  lowConfidence: boolean
  /** How many closed sittings asked this topic. */
  sittings: number
  /** The stored score fraction of the newest sitting that asked it (ARE-146 rule 3). */
  latestFraction: number | null
  /** Every sitting that asked it, oldest first, so the total can be re-added by hand. */
  bySitting: TopicSittingLine[]
}

/** A question the learner keeps missing, with the sittings that missed it. */
export interface RepeatedMiss {
  cardId: number
  sectionId: string
  /** The prompt as the newest sitting asked it. */
  prompt: string
  /** Sittings this card was missed in, oldest first (ARE-144 rule 3: never a single one). */
  missedIn: number[]
  /** Sittings this card was asked in at all. */
  askedIn: number
}

export interface ExamStatistics {
  /** Closed sittings the numbers came from, oldest first. */
  sittings: StatisticsSittingRow[]
  closedSittings: number
  /** Sittings still open, counted so the screen can say why they are not in the numbers. */
  runningSittings: number
  /** `no_sittings` is a stated empty state, never a page of zeros (ARE-142 rule 3). */
  state: 'no_sittings' | 'ready'
  topics: TopicAccuracy[]
  repeated: { items: RepeatedMiss[]; total: number; capped: boolean }
  /** The paper's own series; `comparable` is false with fewer than two sittings (ARE-146). */
  trend: AttemptTrend
  /** The topic the weakness radar ranks first, among topics with enough answers. */
  weakestTopicId: string | null
  confidenceMin: number
  repeatedCap: number
}

/** A closed sitting with its review, built once and read by every number below. */
interface ClosedSitting {
  input: StatisticsSittingInput
  review: AttemptReview
}

const byStart = (a: StatisticsSittingInput, b: StatisticsSittingInput) =>
  a.startedAt.localeCompare(b.startedAt) || a.id - b.id

/** The review of a closed sitting, in the shape this module reads it. */
function reviewOf(input: StatisticsSittingInput): AttemptReview {
  const endsAtMs = new Date(input.endsAt).getTime()
  return buildAttemptReview({
    status: input.status === 'running' ? 'submitted' : input.status,
    config: input.config,
    paper: input.paper,
    answers: input.answers,
    endsAtMs,
    ...(input.diacriticsPolicy ? { deckPolicy: input.diacriticsPolicy } : {}),
  })
}

/** Section names, newest config first, so a renamed section reads as it is now. */
function sectionNames(closed: readonly ClosedSitting[]): Map<string, { en: string; ar: string }> {
  const names = new Map<string, { en: string; ar: string }>()
  for (let i = closed.length - 1; i >= 0; i--) {
    for (const section of closed[i]!.input.config.sections) {
      if (!names.has(section.id)) names.set(section.id, { en: section.nameEn, ar: section.nameAr })
    }
  }
  return names
}

/** Per-topic accuracy across every closed sitting that asked the topic (ARE-143). */
function topicAccuracies(
  closed: readonly ClosedSitting[],
  names: Map<string, { en: string; ar: string }>,
): TopicAccuracy[] {
  const order: string[] = []
  const lines = new Map<string, TopicSittingLine[]>()
  const latest = new Map<string, number>()
  for (const { input, review } of closed) {
    const stored = new Map(input.perSection.map((s) => [s.id, s.fraction]))
    for (const section of review.sections) {
      if (!lines.has(section.id)) {
        lines.set(section.id, [])
        order.push(section.id)
      }
      lines.get(section.id)!.push({
        attemptId: input.id,
        questions: section.total,
        answered: section.answered,
        correct: section.correct,
      })
      const fraction = stored.get(section.id)
      if (typeof fraction === 'number') latest.set(section.id, fraction)
    }
  }
  return order.map((id) => {
    const rows = lines.get(id) ?? []
    const questions = rows.reduce((n, r) => n + r.questions, 0)
    const answered = rows.reduce((n, r) => n + r.answered, 0)
    const correct = rows.reduce((n, r) => n + r.correct, 0)
    const named = names.get(id)
    return {
      id,
      nameEn: named?.en ?? id,
      nameAr: named?.ar ?? named?.en ?? id,
      questions,
      answered,
      correct,
      accuracy: questions > 0 ? Math.round((correct / questions) * 1000) / 1000 : null,
      lowConfidence: questions < TOPIC_CONFIDENCE_MIN,
      sittings: rows.length,
      latestFraction: latest.get(id) ?? null,
      bySitting: rows,
    }
  })
}

/**
 * Questions missed in more than one sitting (ARE-144). A card missed once is a
 * mistake; a card missed in two sittings or more is a pattern, which is why the
 * single-occurrence case never appears here.
 */
function repeatedMisses(closed: readonly ClosedSitting[]): ExamStatistics['repeated'] {
  const missed = new Map<number, { sectionId: string; prompt: string; missedIn: number[] }>()
  const asked = new Map<number, number>()
  for (const { input, review } of closed) {
    for (const section of review.sections) {
      for (const line of section.lines) asked.set(line.cardId, (asked.get(line.cardId) ?? 0) + 1)
    }
    for (const card of collectMissedPractice(review).cards) {
      const line = review.sections.flatMap((s) => s.lines).find((l) => l.cardId === card.cardId)
      const hit = missed.get(card.cardId)
      if (hit) {
        hit.missedIn.push(input.id)
        if (line) hit.prompt = line.prompt
        continue
      }
      missed.set(card.cardId, {
        sectionId: card.sectionId,
        prompt: line?.prompt ?? '',
        missedIn: [input.id],
      })
    }
  }
  const all: RepeatedMiss[] = [...missed.entries()]
    .filter(([, hit]) => hit.missedIn.length > 1)
    .map(([cardId, hit]) => ({
      cardId,
      sectionId: hit.sectionId,
      prompt: hit.prompt,
      missedIn: hit.missedIn,
      askedIn: asked.get(cardId) ?? hit.missedIn.length,
    }))
    .sort(
      (a, b) =>
        b.missedIn.length - a.missedIn.length || b.askedIn - a.askedIn || a.cardId - b.cardId,
    )
  return {
    items: all.slice(0, REPEATED_MISS_CAP),
    total: all.length,
    capped: all.length > REPEATED_MISS_CAP,
  }
}

/**
 * Every number the statistics screen shows, from the stored sittings.
 *
 * The caller passes what the database holds, in any order: a running sitting is
 * counted and left out of the figures (it has no result yet), and the rest are
 * ordered by when they started.
 */
export function buildExamStatistics(sittings: readonly StatisticsSittingInput[]): ExamStatistics {
  const running = sittings.filter((s) => s.status === 'running').length
  const closedInputs = sittings.filter((s) => s.status !== 'running').sort(byStart)
  const closed: ClosedSitting[] = closedInputs.map((input) => ({
    input,
    review: reviewOf(input),
  }))
  const names = sectionNames(closed)
  const topics = topicAccuracies(closed, names)
  const repeated = repeatedMisses(closed)
  const trend = buildAttemptTrend(
    closedInputs.map((input) => ({
      id: input.id,
      startedAt: input.startedAt,
      status: input.status,
      config: input.config,
      fraction: input.fraction,
      passed: input.passed,
      perSection: input.perSection.map((s) => ({ id: s.id, fraction: s.fraction })),
      answers: input.answers,
    })),
  )

  // The radar ranks what to practise next; it is the same module the weakness
  // screen reads, so the exam never grows a second weakness model (ARE-143).
  // Its `minAttempts` is the confidence floor: a topic under it is not ranked
  // and is already marked low-confidence above.
  const radar = weaknessRadar({
    skills: topics.map((topic, index) => ({
      skillId: index,
      name: topic.nameEn,
      pKnown: topic.accuracy ?? 0,
      attempts: topic.questions,
    })),
    leeches: repeated.items.map((item) => ({
      cardId: item.cardId,
      lapses: item.missedIn.length,
      preview: item.prompt,
    })),
    overconfidentCards: 0,
    minAttempts: TOPIC_CONFIDENCE_MIN,
    cap: Math.max(1, topics.length),
  })
  const weakest = radar.skills[0]
  const weakestTopicId = weakest ? (topics[weakest.skillId]?.id ?? null) : null

  return {
    sittings: closedInputs.map((input) => ({
      attemptId: input.id,
      startedAt: input.startedAt,
      fraction: input.fraction,
      passed: input.passed,
    })),
    closedSittings: closedInputs.length,
    runningSittings: running,
    state: closedInputs.length === 0 ? 'no_sittings' : 'ready',
    topics,
    repeated,
    trend,
    weakestTopicId,
    confidenceMin: TOPIC_CONFIDENCE_MIN,
    repeatedCap: REPEATED_MISS_CAP,
  }
}
