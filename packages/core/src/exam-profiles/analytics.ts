/**
 * Where a sitting's time and answers actually went (spec 24/31 ARE-145,
 * ARE-407, ARE-409, ARE-412). Pure: every instant is read from the stored
 * attempt, nothing here calls a clock.
 *
 * A sitting stores, per answer, the moment the question first appeared and how
 * many times the answer was changed after it was first saved. From those two
 * numbers and the review's grading this module answers the questions a learner
 * asks after a mock: which section ate the clock, which questions were slow,
 * how much of the sitting has a time against it at all, and how many answers
 * were changed and how they ended.
 *
 * What it deliberately does not claim:
 * - A question time is the gap between two readings of the same device clock,
 *   so clock skew cancels out, but time spent away from the screen while a
 *   question was open counts as time on that question. There is no idle
 *   detection during a timed sitting and none is implied.
 * - The intermediate value of a changed answer is not stored, only that a
 *   change happened, so a change is reported as "ended right" or "ended wrong",
 *   never as "this change helped".
 * - A sitting saved before these fields existed reports `recorded: false`
 *   instead of a zero, so an old attempt never looks like a fast one.
 */
import type { ExamAnswerRecord, ExamPaper } from './paper'
import type { AttemptReview, ReviewLine } from './review'
import type { ExamProfileConfig } from './types'

/** One answer's timing, as stored. */
export interface AnswerTiming {
  cardId: number
  /** Milliseconds between the question first appearing and its last save. */
  ms: number
  /** Times the answer was changed after the first save. */
  changes: number
}

/**
 * The timings a sitting actually recorded. An answer with no first-seen
 * instant, or one saved before it appeared (a clock that moved backwards), is
 * left out rather than counted as zero: a missing time and a fast one are
 * different facts.
 */
export function answerTimings(answers: readonly ExamAnswerRecord[]): Map<number, AnswerTiming> {
  const out = new Map<number, AnswerTiming>()
  for (const answer of answers) {
    const seen = answer.firstSeenAtMs
    if (typeof seen !== 'number' || !Number.isFinite(seen)) continue
    const saved = answer.savedAtMs
    if (!Number.isFinite(saved)) continue
    const ms = saved - seen
    if (ms < 0) continue
    const changes = typeof answer.changes === 'number' && answer.changes > 0 ? answer.changes : 0
    out.set(answer.cardId, { cardId: answer.cardId, ms, changes })
  }
  return out
}

/** One question in the time report. `ms` is null when the sitting did not record it. */
export interface QuestionTimeLine {
  cardId: number
  sectionId: string
  prompt: string
  ms: number | null
  changes: number | null
  answered: boolean
  correct: boolean
  /** The answer arrived after the end instant: kept, never graded. */
  excluded: boolean
}

/**
 * ARE-145 rule 1: a section that used under a fifth of its own clock reads
 * rushed, and one that used over 1.8 times it reads stalled. Both are the
 * spec's proposed lines, named once here rather than written at a call site.
 */
export const RUSHED_SHARE = 0.2
export const STALLED_SHARE = 1.8

/**
 * Where a section's recorded time sat against its own clock. A hint, never a
 * judgment (ARE-145 rule 2): the copy that renders it says what happened, and
 * never why it happened.
 */
export type SectionPace = 'rushed' | 'steady' | 'stalled'

/** One section's share of the clock. */
export interface SectionTimeLine {
  id: string
  nameEn: string
  nameAr: string
  questions: number
  /** Questions with a recorded time. */
  timed: number
  answered: number
  correct: number
  /** Sum of the recorded question times in this section. */
  recordedMs: number
  /** Recorded time on questions answered wrong, and on ones answered right. */
  wrongMs: number
  rightMs: number
  /** The section's own clock in ms, or null when it draws on the total clock. */
  clockMs: number | null
  /**
   * True only when the section has its own clock, every question in it carries a
   * time, and the recorded time is past that clock. A partial recording never
   * claims an overrun.
   */
  overrun: boolean
  /** Mean recorded time per timed question, null when none was recorded. */
  averageMs: number | null
  /**
   * Where the recorded time sat against this section's own clock (ARE-145 rule
   * 1), or null when the section has no clock of its own, recorded nothing, or
   * left a question untimed: a share of a clock nothing was measured against
   * says nothing.
   */
  pace: SectionPace | null
}

export interface AttemptTimeUse {
  /** False when no answer in this sitting carries a first-seen instant. */
  recorded: boolean
  timedQuestions: number
  totalQuestions: number
  recordedMs: number
  /** Wall-clock length of the sitting on the server clock, when both ends are known. */
  elapsedMs: number | null
  /**
   * Recorded time divided by elapsed time, 0 to 1, or null when either is
   * unknown. Below 1 means part of the sitting has no question time against it
   * (reviewing, re-reading the instructions, or time on a question never saved).
   */
  accountedShare: number | null
  sections: SectionTimeLine[]
  /** The five slowest timed questions, slowest first. */
  slowest: QuestionTimeLine[]
}

export interface TimeUseInput {
  review: AttemptReview
  config: ExamProfileConfig
  paper: ExamPaper
  answers: readonly ExamAnswerRecord[]
  startedAtMs: number
  /** When the sitting closed: the submit instant, or the end instant for an expired one. */
  closedAtMs: number
}

const roundMs = (ms: number) => Math.round(ms)

/** Time per question and per section for one closed sitting. */
export function buildAttemptTimeUse(input: TimeUseInput): AttemptTimeUse {
  const timings = answerTimings(input.answers)
  const sectionById = new Map(input.config.sections.map((s) => [s.id, s]))
  const lines: QuestionTimeLine[] = []
  for (const section of input.review.sections) {
    for (const line of section.lines) {
      const timing = timings.get(line.cardId)
      lines.push({
        cardId: line.cardId,
        sectionId: line.sectionId,
        prompt: line.prompt,
        ms: timing ? timing.ms : null,
        changes: timing ? timing.changes : null,
        answered: line.answered,
        correct: line.correct,
        excluded: line.excluded,
      })
    }
  }

  const sections: SectionTimeLine[] = input.review.sections.map((section) => {
    const own = sectionById.get(section.id)
    const ownLines = lines.filter((l) => l.sectionId === section.id)
    const timed = ownLines.filter((l) => l.ms !== null)
    const recordedMs = timed.reduce((acc, l) => acc + (l.ms ?? 0), 0)
    const clockMs = own && typeof own.minutes === 'number' ? own.minutes * 60_000 : null
    const complete = timed.length === ownLines.length && ownLines.length > 0
    const overrun = clockMs !== null && complete ? recordedMs > clockMs : false
    const pace: SectionPace | null =
      clockMs === null || !complete || recordedMs <= 0
        ? null
        : recordedMs < clockMs * RUSHED_SHARE
          ? 'rushed'
          : recordedMs > clockMs * STALLED_SHARE
            ? 'stalled'
            : 'steady'
    return {
      id: section.id,
      nameEn: own?.nameEn ?? section.id,
      nameAr: own?.nameAr ?? own?.nameEn ?? section.id,
      questions: ownLines.length,
      timed: timed.length,
      answered: section.answered,
      correct: section.correct,
      recordedMs: roundMs(recordedMs),
      wrongMs: roundMs(
        timed.reduce((acc, l) => acc + (l.correct || l.excluded ? 0 : (l.ms ?? 0)), 0),
      ),
      rightMs: roundMs(timed.reduce((acc, l) => acc + (l.correct ? (l.ms ?? 0) : 0), 0)),
      clockMs,
      overrun,
      pace,
      averageMs: timed.length > 0 ? roundMs(recordedMs / timed.length) : null,
    }
  })

  const recordedMs = roundMs(lines.reduce((acc, l) => acc + (l.ms ?? 0), 0))
  const timedQuestions = lines.filter((l) => l.ms !== null).length
  const elapsed =
    Number.isFinite(input.startedAtMs) && Number.isFinite(input.closedAtMs)
      ? input.closedAtMs - input.startedAtMs
      : NaN
  const elapsedMs = Number.isFinite(elapsed) && elapsed > 0 ? roundMs(elapsed) : null
  const slowest = lines
    .filter((l): l is QuestionTimeLine & { ms: number } => l.ms !== null)
    .sort((a, b) => b.ms - a.ms || a.cardId - b.cardId)
    .slice(0, 5)

  return {
    recorded: timedQuestions > 0,
    timedQuestions,
    totalQuestions: lines.length,
    recordedMs,
    elapsedMs,
    accountedShare:
      elapsedMs !== null && elapsedMs > 0 ? Math.min(1, recordedMs / elapsedMs) : null,
    sections,
    slowest,
  }
}

/** How the changed answers ended. Intermediate values are not stored, so this says that much only. */
export interface AnswerChangeSummary {
  /** False when no answer in the sitting carries a change count. */
  recorded: boolean
  /** Answers that were changed at least once. */
  changedAnswers: number
  /** Of those, the ones that ended right. */
  endedRight: number
  /** Of those, the ones that ended wrong. */
  endedWrong: number
  /** Of those, the ones that ended blank (cleared after being written). */
  endedBlank: number
  /** Of those, the ones whose answer arrived late and was never graded. */
  endedExcluded: number
  /** Answers that were never changed. */
  untouched: number
}

/** What the sitting recorded about changed answers. */
export function buildAnswerChangeSummary(
  answers: readonly ExamAnswerRecord[],
  review: AttemptReview,
): AnswerChangeSummary {
  const timings = answerTimings(answers)
  const lineByCard = new Map<number, ReviewLine>()
  for (const section of review.sections) {
    for (const line of section.lines) lineByCard.set(line.cardId, line)
  }
  let changedAnswers = 0
  let endedRight = 0
  let endedWrong = 0
  let endedBlank = 0
  let endedExcluded = 0
  let untouched = 0
  for (const [cardId, timing] of timings) {
    if (timing.changes === 0) {
      untouched += 1
      continue
    }
    changedAnswers += 1
    const line = lineByCard.get(cardId)
    if (!line) continue
    if (line.excluded) endedExcluded += 1
    else if (!line.answered) endedBlank += 1
    else if (line.correct) endedRight += 1
    else endedWrong += 1
  }
  return {
    recorded: timings.size > 0,
    changedAnswers,
    endedRight,
    endedWrong,
    endedBlank,
    endedExcluded,
    untouched,
  }
}

/* ---------------------------------------------------------------------- */
/* Item analysis per exam (spec 24.26 ARE-248, ARE-249)                    */
/* ---------------------------------------------------------------------- */

import { buildAttemptReview } from './review'
import type { DiacriticsPolicy } from '../exam-sim/answer-policy'

/**
 * Fewest closed sittings an exam needs before a class figure is shown as a
 * number (ARE-038 rule 1, ARE-248 rule 1). The spec's threshold is 5 attempts
 * from 3 distinct members; a sitting stores no member identity in this tree,
 * so the member half cannot be counted and the attempt half is the guard.
 * The screen states the counts either way.
 */
export const CLASS_SAMPLE_MIN = 5

/** One stored sitting the item analysis reads. */
export interface ItemAnalysisSitting {
  id: number
  status: 'running' | 'submitted' | 'expired'
  config: ExamProfileConfig
  paper: ExamPaper
  answers: readonly ExamAnswerRecord[]
  /** The server instant the sitting closed at; the review refuses a late answer past it. */
  endsAt: string
  diacriticsPolicy?: DiacriticsPolicy | null
}

/** One option's share of the answers to its question (ARE-249 rule 1). */
export interface DistractorLine {
  optionIndex: number
  text: string
  picks: number
  /** Picks over answered questions, 0 to 1; null when nobody answered. */
  rate: number | null
  /** The key option is marked (ARE-249 rule 1). */
  isKey: boolean
  /** A distractor nobody picked is dead (ARE-249 rule 2). The key is never "dead". */
  dead: boolean
}

/** One question across the class's sittings. */
export interface ItemAnalysisQuestion {
  cardId: number
  sectionId: string
  prompt: string
  /** Sittings that presented the question. Always shown (ARE-248 rule 1). */
  asked: number
  answered: number
  /** Asked but not answered (ARE-248). */
  skipped: number
  correct: number
  /** Correct over answered, 0 to 1; null below the sample floor (suppressed). */
  percentCorrect: number | null
  /** Mean recorded time on the question, null when no sitting recorded one. */
  averageMs: number | null
  /** MCQ only: how the class split across the options; null for typed questions. */
  options: DistractorLine[] | null
  /** True when `asked` is under {@link CLASS_SAMPLE_MIN}: the figures render suppressed. */
  suppressed: boolean
}

export interface ItemAnalysis {
  /** Closed sittings the figures were read from; drills and open sittings are not in this. */
  sittings: number
  /** Drill sittings left out: practice never enters class figures (ARE-248 rule 3). */
  drillsExcluded: number
  /** True when there are too few closed sittings for any figure (ARE-038 rule 1). */
  suppressed: boolean
  questions: ItemAnalysisQuestion[]
}

/**
 * Per-question figures for one exam across the workspace's closed sittings
 * (ARE-248, ARE-249). Every number is re-read from the stored sittings
 * through the same review the result page uses, so the board can never
 * disagree with a sitting. A drill sitting is practice and stays out; an
 * answer that arrived late is not graded and counts as skipped, never as a
 * distractor pick.
 */
export function buildItemAnalysis(sittings: readonly ItemAnalysisSitting[]): ItemAnalysis {
  const closed = sittings.filter((s) => s.status !== 'running')
  const classSittings = closed.filter((s) => s.config.drill === undefined)
  const drillsExcluded = closed.length - classSittings.length
  const byQuestion = new Map<
    string,
    {
      cardId: number
      sectionId: string
      prompt: string
      asked: number
      answered: number
      correct: number
      timesMs: number[]
      optionTexts: string[] | null
      correctIndex: number | null
      picks: Map<number, number>
    }
  >()
  for (const sitting of classSittings) {
    const review = buildAttemptReview({
      status: sitting.status,
      config: sitting.config,
      paper: sitting.paper,
      answers: sitting.answers,
      endsAtMs: Date.parse(sitting.endsAt),
      ...(sitting.diacriticsPolicy ? { deckPolicy: sitting.diacriticsPolicy } : {}),
    })
    const timings = answerTimings(sitting.answers)
    for (const section of review.sections) {
      for (const line of section.lines) {
        const key = `${section.id}:${line.cardId}`
        let q = byQuestion.get(key)
        if (!q) {
          q = {
            cardId: line.cardId,
            sectionId: line.sectionId,
            prompt: line.prompt,
            asked: 0,
            answered: 0,
            correct: 0,
            timesMs: [],
            optionTexts: line.options ? [...line.options] : null,
            correctIndex: line.correctIndex,
            picks: new Map(),
          }
          byQuestion.set(key, q)
        }
        q.asked += 1
        if (line.excluded) continue
        const timing = timings.get(line.cardId)
        if (timing) q.timesMs.push(timing.ms)
        if (!line.answered) continue
        q.answered += 1
        if (line.correct) q.correct += 1
        if (typeof line.given === 'number') {
          q.picks.set(line.given, (q.picks.get(line.given) ?? 0) + 1)
        }
      }
    }
  }
  const questions: ItemAnalysisQuestion[] = [...byQuestion.values()].map((q) => {
    const suppressed = q.asked < CLASS_SAMPLE_MIN
    const options: DistractorLine[] | null = q.optionTexts
      ? q.optionTexts.map((text, optionIndex) => {
          const picks = q.picks.get(optionIndex) ?? 0
          const isKey = q.correctIndex === optionIndex
          return {
            optionIndex,
            text,
            picks,
            rate: q.answered > 0 ? picks / q.answered : null,
            isKey,
            dead: !isKey && picks === 0,
          }
        })
      : null
    return {
      cardId: q.cardId,
      sectionId: q.sectionId,
      prompt: q.prompt,
      asked: q.asked,
      answered: q.answered,
      skipped: q.asked - q.answered,
      correct: q.correct,
      percentCorrect: suppressed || q.answered === 0 ? null : q.correct / q.answered,
      averageMs:
        q.timesMs.length > 0
          ? Math.round(q.timesMs.reduce((a, b) => a + b, 0) / q.timesMs.length)
          : null,
      options,
      suppressed,
    }
  })
  return {
    sittings: classSittings.length,
    drillsExcluded,
    suppressed: classSittings.length < CLASS_SAMPLE_MIN,
    questions,
  }
}
