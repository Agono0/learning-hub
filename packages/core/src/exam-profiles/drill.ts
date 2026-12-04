/**
 * A drill on one section of a paper (spec 24/31 ARE-316 targeted weak-topic
 * practice, ARE-230 timed sprint, ARE-317 timed versus untimed). Pure: the
 * source paper, the clock and the seed all come from the caller.
 *
 * A sitting tells the learner which section cost them the most marks. Until now
 * the only thing to do about it was sit the whole paper again, which is an hour
 * of the sections that were fine. A drill is the same section asked again, on
 * its own clock, from the same mix: it is assembled, timed, graded and reviewed
 * by the same code as a sitting, so nothing about it is a special case at
 * grading time.
 *
 * The derived config is a full `ExamProfileConfig` with one section, which is
 * what lets a drill be stored as an ordinary attempt (no schema change: the
 * attempt already snapshots its config). It carries a `drill` mark, so history
 * and the retake rule can tell a drill from a sitting of the paper. A drill has
 * no pass rule and no bands: a practice run that says "failed" is a lie about
 * what it is.
 */
import type { ExamPaper } from './paper'
import type { ExamDrillMark, ExamProfileConfig, ExamSection } from './types'

/** Most questions a drill asks, however long the section was. */
export const MAX_DRILL_QUESTIONS = 20
/** Shortest and longest drill clock, in whole minutes. */
export const MIN_DRILL_MINUTES = 3
export const MAX_DRILL_MINUTES = 60

/** The mark a drill's config carries. Absent on a paper's own config. */
export type DrillMark = ExamDrillMark

/** The drill mark on a config, or null when the config describes a whole paper. */
export function drillMark(config: ExamProfileConfig): DrillMark | null {
  const mark = config.drill
  if (!mark || typeof mark.sectionId !== 'string' || mark.sectionId === '') return null
  return {
    sectionId: mark.sectionId,
    fromAttemptId: typeof mark.fromAttemptId === 'number' ? mark.fromAttemptId : null,
  }
}

export type DrillRefusalCode = 'section_unknown' | 'section_empty'

export interface DrillRefusal {
  code: DrillRefusalCode
  message: string
}

/** Everything a caller needs to open a drill, and the numbers it was derived from. */
export interface DrillPlan {
  config: ExamProfileConfig
  sectionId: string
  nameEn: string
  nameAr: string
  /** Questions the drill asks: the section as it was asked, capped. */
  questionCount: number
  /** The section as it was asked, before the cap. */
  sectionQuestions: number
  minutes: number
  /** Seconds per question the clock came from, for the one-line explanation. */
  paceSecondsPerQuestion: number
  /** True when the learner set the clock instead of the paper's own pace. */
  minutesChosen: boolean
}

export interface DrillPlanInput {
  config: ExamProfileConfig
  /** The source sitting's paper: the drill mirrors the section as it was asked. */
  paper: ExamPaper
  sectionId: string
  /** A clock the learner picked, in whole minutes; clamped to the drill bounds. */
  minutes?: number
}

const clampMinutes = (minutes: number) =>
  Math.min(MAX_DRILL_MINUTES, Math.max(MIN_DRILL_MINUTES, Math.round(minutes)))

/**
 * The single-section config a drill runs on, with the clock it gets.
 *
 * The clock follows the paper's own pace for that section: a section with its
 * own clock gives minutes per question directly, and a section that shares the
 * total clock gives the paper's average pace. A learner can override it, and
 * the override is clamped rather than refused so a stray number cannot open a
 * one-minute or a five-hour drill.
 */
export function deriveDrillPlan(
  input: DrillPlanInput,
): { ok: true; plan: DrillPlan } | { ok: false; refusal: DrillRefusal } {
  const section: ExamSection | undefined = input.config.sections.find(
    (s) => s.id === input.sectionId,
  )
  if (!section) {
    return {
      ok: false,
      refusal: {
        code: 'section_unknown',
        message: 'That section is not part of this paper any more.',
      },
    }
  }
  const asked = input.paper.sections.find((s) => s.id === input.sectionId)
  const sectionQuestions = asked?.questions.length ?? 0
  if (sectionQuestions === 0) {
    return {
      ok: false,
      refusal: {
        code: 'section_empty',
        message: 'This section had no questions in that sitting, so there is nothing to drill.',
      },
    }
  }

  const paperQuestions = input.paper.sections.reduce((n, s) => n + s.questions.length, 0)
  const sectionClock = typeof section.minutes === 'number' ? section.minutes : null
  const paceSecondsPerQuestion =
    sectionClock !== null
      ? (sectionClock * 60) / sectionQuestions
      : paperQuestions > 0
        ? (input.config.timing.totalMinutes * 60) / paperQuestions
        : 60

  const questionCount = Math.min(sectionQuestions, MAX_DRILL_QUESTIONS)
  const derivedMinutes = clampMinutes((questionCount * paceSecondsPerQuestion) / 60)
  const minutesChosen = typeof input.minutes === 'number' && Number.isFinite(input.minutes)
  const minutes = minutesChosen ? clampMinutes(input.minutes as number) : derivedMinutes

  const config: ExamProfileConfig = {
    timing: {
      totalMinutes: minutes,
      // A drill is a short sprint: pausing it would defeat the point of the clock.
      allowPause: false,
      randomSectionOrder: false,
    },
    scoring: {
      ...input.config.scoring,
      // One section: weights would be a single 1, and a pass rule on a drill
      // would turn practice into a verdict.
      sectionWeights: null,
      passFraction: null,
      bands: [],
    },
    sections: [
      {
        ...section,
        count: questionCount,
        // The drill's clock is the total clock above, not a section clock.
        minutes: null,
        lockOnLeave: false,
      },
    ],
    drill: {
      sectionId: section.id,
      fromAttemptId: null,
    },
  }

  return {
    ok: true,
    plan: {
      config,
      sectionId: section.id,
      nameEn: section.nameEn,
      nameAr: section.nameAr,
      questionCount,
      sectionQuestions,
      minutes,
      paceSecondsPerQuestion: Math.round(paceSecondsPerQuestion),
      minutesChosen,
    },
  }
}

/** A section as the review knows it: its id, its latest fraction and how many questions it asked. */
export interface WeakestCandidate {
  id: string
  /** Latest fraction correct, 0 to 1, or null when the section has no result yet. */
  latest: number | null
  /** Questions the section asked in the sitting; a section with none cannot be drilled. */
  questions: number
}

/**
 * The section a one-tap "drill my weakest" starts on: the lowest latest fraction
 * among sections that asked at least one question. A tie goes to the section that
 * comes first in the paper, so the answer never depends on object order. Null when
 * no section has both a result and a question to ask, so the button is not shown
 * rather than guessing.
 */
export function pickWeakestSection(sections: readonly WeakestCandidate[]): string | null {
  let best: WeakestCandidate | null = null
  for (const s of sections) {
    if (s.questions <= 0 || s.latest === null) continue
    if (best === null || s.latest < (best.latest as number)) best = s
  }
  return best?.id ?? null
}
