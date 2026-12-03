/**
 * Learning HUB: exam accessibility rules (ARE-120 to ARE-126).
 *
 * Three things live here: which aids an exam may offer, what the profile can
 * lock, and the self-test checklist the accessibility statement points at. All
 * pure. The UI renders from these answers rather than deciding them per screen.
 */

export const EXAM_AIDS = [
  'extra_time',
  'one_question_per_screen',
  'simplified_results',
  'reading_support',
  'tashkeel_display',
  'screen_reader_mode',
  'motor_accommodation',
  'hearing_accommodation',
] as const
export type ExamAid = (typeof EXAM_AIDS)[number]

const AID_SET: ReadonlySet<string> = new Set(EXAM_AIDS)

export interface AidResolutionInput {
  /** What this exam's profile allows at all (ARE-122). */
  profileAllowed?: readonly string[]
  /** Aids the profile requires for everyone in this sitting. */
  profileLocked?: readonly string[]
  /** The learner's own choices on this device. */
  userPrefs?: readonly string[]
}

export interface AidResolution {
  /** In force: the locked aids plus the learner's choices that the profile allows. */
  active: ExamAid[]
  /** Forced on by the profile; the learner cannot turn these off. */
  locked: ExamAid[]
  /** Allowed but not in force, so the exam may offer them. */
  available: ExamAid[]
  /** Names the exam does not know; reported, never silently dropped. */
  unknown: string[]
}

/**
 * What this exam actually turns on (ARE-122): a learner's preference only counts
 * when the profile allows it, and a locked aid applies whatever the preference
 * says. Unknown names are returned rather than ignored, so a typo in a profile
 * shows up instead of quietly removing an accommodation.
 */
export function resolveExamAids(input: AidResolutionInput = {}): AidResolution {
  const known = (names: readonly string[] | undefined): ExamAid[] =>
    (names ?? []).filter((name): name is ExamAid => AID_SET.has(name))
  const unknown = [
    ...(input.profileAllowed ?? []),
    ...(input.profileLocked ?? []),
    ...(input.userPrefs ?? []),
  ].filter((name) => !AID_SET.has(name))

  const allowed = known(input.profileAllowed)
  const locked = known(input.profileLocked)
  const prefs = known(input.userPrefs)

  const active = [...locked]
  for (const pref of prefs) {
    if (allowed.includes(pref) && !active.includes(pref)) active.push(pref)
  }
  const available = allowed.filter((aid) => !active.includes(aid))

  return { active, locked, available, unknown: [...new Set(unknown)] }
}

export interface ResultsViewInput {
  /** The score as it will be displayed, already formatted for the digit family. */
  score: string
  /** The one line telling the learner what to do next. */
  nextStep: string
  /** The learner asked for the full breakdown (ARE-124 rule 3). */
  wantsFullBreakdown?: boolean
  /** The exam has a breakdown to offer at all. */
  hasBreakdown?: boolean
}

export interface ResultsView {
  /** The simplified screen shows score and next step only. */
  showScore: boolean
  showNextStep: boolean
  /** The full breakdown stays one tap away, never gone. */
  breakdownAvailable: boolean
  /** True when the breakdown should be expanded on arrival. */
  expanded: boolean
}

/**
 * The results screen under the cognitive-load reduction (ARE-124): score and
 * next step on arrival, the full breakdown one tap away. Asking for it opens it;
 * not asking does not remove it.
 */
export function examResultsView(input: ResultsViewInput): ResultsView {
  const hasBreakdown = input.hasBreakdown !== false
  return {
    showScore: true,
    showNextStep: input.nextStep.trim().length > 0,
    breakdownAvailable: hasBreakdown,
    expanded: hasBreakdown && input.wantsFullBreakdown === true,
  }
}

export interface SelfTestCheck {
  id: string
  /** The spec entries this check covers. */
  areIds: readonly string[]
  requirement: string
}

/**
 * The checklist behind the accessibility statement page (ARE-126). Each row is
 * something a person can verify on the exam surface itself, not a claim about
 * intent.
 */
export const EXAM_ACCESSIBILITY_SELF_TEST: readonly SelfTestCheck[] = [
  {
    id: 'screen-reader-flow',
    areIds: ['ARE-120'],
    requirement:
      'A screen reader reaches the question, the options and the submit control in that order.',
  },
  {
    id: 'keyboard-only',
    areIds: ['ARE-121', 'ARE-027'],
    requirement:
      'The whole exam is completable with the keyboard, submit is last in the tab order, and no trap exists.',
  },
  {
    id: 'reading-support',
    areIds: ['ARE-122'],
    requirement:
      'Reading aids the profile allows can be turned on and are announced when they change.',
  },
  {
    id: 'motor-accommodation',
    areIds: ['ARE-123'],
    requirement: 'Targets meet the size rule and no action needs a drag or a timed press.',
  },
  {
    id: 'cognitive-reduction',
    areIds: ['ARE-124', 'ARE-023'],
    requirement:
      'One-question-per-screen keeps its place, and the results screen leads with score and next step.',
  },
  {
    id: 'hearing-accommodation',
    areIds: ['ARE-125'],
    requirement: 'Any spoken prompt has a text equivalent and nothing depends on hearing a sound.',
  },
  {
    id: 'statement-page',
    areIds: ['ARE-126'],
    requirement:
      'This page states what is supported, how to report a barrier, and shows these checks.',
  },
]

export interface SelfTestSummary {
  passed: string[]
  failed: string[]
  unknown: string[]
}

/** The self-test result for the statement page, with unrun checks kept apart. */
export function selfTestSummary(results: Readonly<Record<string, boolean>> = {}): SelfTestSummary {
  const passed: string[] = []
  const failed: string[] = []
  const unknown: string[] = []
  for (const check of EXAM_ACCESSIBILITY_SELF_TEST) {
    const value = results[check.id]
    if (value === true) passed.push(check.id)
    else if (value === false) failed.push(check.id)
    else unknown.push(check.id)
  }
  return { passed, failed, unknown }
}
