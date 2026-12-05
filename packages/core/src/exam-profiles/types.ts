/**
 * Exam system profiles: the data model (spec 24/01 ARE-001 to ARE-006).
 *
 * A profile is a named, versioned description of one regional exam format:
 * its sections, timing, question mix, scoring and pass rule. Everything the
 * simulator, the prep planner and the countdowns need is read from the same
 * profile, so "practise the real format" is a data problem rather than a code
 * fork per region.
 *
 * Nothing here claims to be an official exam board's rules. Bundled presets
 * (see `presets.ts`) are editable starting points with placeholder numbers.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { MixEntry } from '../exam-sim/assemble'

/** Paper language. Profiles are bilingual for names, but one language is sat. */
export type ExamLanguage = 'en' | 'ar'

/** A question count, fixed, or a range the assembly picks inside. */
export type SectionCount = number | { min: number; max: number }

/** One ordered section of a paper (ARE-002). */
export interface ExamSection {
  /** Stable id inside the profile; section names can change without breaking history. */
  id: string
  nameEn: string
  nameAr: string
  /** Exact count, or a range the assembly resolves once and records. */
  count: SectionCount
  /** Own clock in whole minutes, or null to draw from the shared total clock. */
  minutes: number | null
  /**
   * Allowed question types with relative weights. A type with weight 0 is
   * excluded even when the pool has cards of it.
   */
  mix: readonly MixEntry[]
  /** Answers lock when the learner leaves the section (ARE-002 rule 4). */
  lockOnLeave: boolean
  /**
   * How this section is answered (spec 24/15 ARE-174). Absent means written,
   * which is what every profile stored before this field does. An oral section
   * asks the same assembled questions and the learner answers by speaking; the
   * answer is graded against a rubric by a person (ARE-177).
   */
  answerMode?: ExamAnswerMode
}

/** Written answers, or spoken ones (spec 24/15 ARE-174). */
export type ExamAnswerMode = 'written' | 'oral'

/** How time works for the paper (ARE-003). */
export interface ExamTiming {
  /** Whole minutes, 5 to 600. The total clock always caps the run. */
  totalMinutes: number
  /** Profiles that model a real sitting default this to false. */
  allowPause: boolean
  /** Section order is shuffled per sitting; the order used is recorded. */
  randomSectionOrder: boolean
}

/** One named result band (ARE-005). Fractions of the total, ordered. */
export interface ExamBand {
  nameEn: string
  nameAr: string
  /** Inclusive lower bound, 0 to 1. */
  from: number
  /** Inclusive upper bound, 0 to 1, greater than `from`. */
  to: number
}

/** How raw answers become a score (ARE-004, ARE-042, ARE-043). */
export interface ExamScoring {
  /** Points a fully correct question earns. */
  pointsPerQuestion: number
  /** Fraction subtracted for a fully wrong answered question; 0 to under 1. */
  negativeFraction: number
  /** `per_part` credits each correct part of a multi-part question. */
  partialCredit: 'none' | 'per_part'
  /** Per-section weights that sum to 1, or null for equal weighting by points. */
  sectionWeights: Record<string, number> | null
  /** Fraction of the total needed to pass, or null when the paper has no pass rule. */
  passFraction: number | null
  /** Named bands, empty when the paper shows only a number. */
  bands: readonly ExamBand[]
}

/** Whether and when the same profile can be sat again (ARE-033). */
export type ExamRetakePolicy =
  | { kind: 'unlimited' }
  /** Wait this many whole hours after the last sitting closed. */
  | { kind: 'cooldown'; hours: number }
  /** At most this many sittings started in any rolling 24 hours. */
  | { kind: 'max_per_day'; perDay: number }

/** The mark a drill's config carries (see `drill.ts`). Absent on a paper's own config. */
export interface ExamDrillMark {
  sectionId: string
  /** The sitting the drill came from, null when it was planned by hand. */
  fromAttemptId: number | null
}

/** The part of a profile that changes when someone edits it. */
export interface ExamProfileConfig {
  timing: ExamTiming
  scoring: ExamScoring
  sections: readonly ExamSection[]
  /**
   * False when a shared profile disallows offline runs; pack downloads then
   * refuse with the named reason (ARE-089 rule 4). Absent means allowed.
   */
  offlineAllowed?: boolean
  /** Retake rule (ARE-033). Absent means unlimited, which is what every older profile does. */
  retake?: ExamRetakePolicy
  /**
   * Set only on the config a drill is stored with (ARE-316). A drill is a
   * single-section practice run of the same paper, and this mark is how history,
   * the trend and the retake rule tell it from a sitting of the paper.
   */
  drill?: ExamDrillMark
  /**
   * The exam's integrity options (spec 24/18 ARE-196, 24/72 ARE-540). Absent
   * means the exam collects nothing, which is what every profile stored before
   * this field does. See `integrity.ts` for what may and may not be recorded.
   */
  integrity?: ExamIntegrityConfig
}

/**
 * The integrity block of a profile (spec 24/18 ARE-196, ARE-202).
 *
 * `allow` is the default and collects nothing; `warn` records a leave and tells
 * the learner; `end` closes the sitting on a leave after an explicit
 * acknowledgment. The statement is the teacher's own words, and requiring it is
 * per exam (ARE-202 rule 4).
 */
export interface ExamIntegrityConfig {
  mode: 'allow' | 'warn' | 'end'
  /** Focus loss shorter than this does not count. Five seconds when absent. */
  leaveThresholdMs?: number
  /** The teacher's own honesty statement (ARE-202 rule 1); empty means the default. */
  statement?: string
  /** Whether the statement must be acknowledged before the sitting starts (ARE-202 rule 4). */
  requireStatement?: boolean
}

/** A profile as the user writes it, before it has an id or a version. */
export interface ExamProfileDraft {
  nameEn: string
  nameAr: string
  /** Free text, never an enum, so a new region needs no code change (ARE-001 rule 1). */
  regionTag: string
  language: ExamLanguage
  /** One line on where the numbers came from; presets fill it in for the user. */
  sourceNote: string
  config: ExamProfileConfig
}

/** A stored profile. `version` matches its newest snapshot in `exam_profile_versions`. */
export interface ExamProfile extends ExamProfileDraft {
  id: number
  version: number
  /** `preset` when it was created from a bundled starting point. */
  origin: 'user' | 'preset'
  presetId: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

/** A bundled starting point. Never presented as an official format. */
export interface ExamProfilePreset {
  id: string
  nameEn: string
  nameAr: string
  regionTag: string
  language: ExamLanguage
  /** One line saying what the preset is and that its numbers are placeholders. */
  sourceNote: string
  /**
   * The same line in Arabic, required. An Arabic UI must never render the
   * English note, so a preset without one does not compile rather than falling
   * back to English at the render site.
   */
  sourceNoteAr: string
  config: ExamProfileConfig
}

/** Question outcome in the shape the scoring helpers take (one per question). */
export interface ExamQuestionOutcome {
  /** Unanswered questions never subtract. */
  answered: boolean
  /** Parts answered correctly and parts in all (1 and 1 for a single answer). */
  correctParts: number
  totalParts: number
}
