/**
 * Learning HUB: exam accessibility rules (ARE-120 to ARE-126).
 *
 * What lives here: which aids an exam may offer, what the profile can lock, the
 * results screen, the self-test checklist the accessibility statement points
 * at, what a screen reader says during a sitting (ARE-120), the keyboard model
 * that makes the whole exam completable without a mouse (ARE-121), the paging
 * and expiry answers the one-question-per-screen mode needs (ARE-124), and the
 * five checks a learner can run on their own device before the exam (ARE-126).
 *
 * All pure. The UI renders from these answers rather than deciding them per
 * screen, and the words a learner hears come from the catalog lane
 * `a16-exam-a11y`, never from a string built here.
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

/* ------------------------------------------------------------------------- *
 * ARE-120: what a screen reader says during the exam.
 *
 * The words live in the catalog lane `a16-exam-a11y`; this module decides what
 * is said, in which order, and how urgently. Nothing here returns a finished
 * sentence, so the Arabic reader hears Arabic and the English reader hears
 * English from the same decision.
 * ------------------------------------------------------------------------- */

/**
 * One thing the exam says. `keys` are spoken in order and every key is a
 * catalog entry under `exam.a11y.*`; `params` fill their placeholders.
 */
export interface Announcement {
  keys: readonly string[]
  params: Readonly<Record<string, string | number>>
  /** A time warning or a submission interrupts; a move waits its turn. */
  politeness: 'assertive' | 'polite'
  /** True when an identical announcement was made too recently to repeat. */
  deduped: boolean
}

/** How often the autosave confirmation may be spoken (ARE-120 rule 3). */
export const AUTOSAVE_ANNOUNCE_INTERVAL_MS = 60_000

export interface QuestionGroupLabel {
  role: 'group'
  keys: readonly string[]
  params: Readonly<Record<string, string | number>>
  /** The question itself, learner content and never translated. */
  prompt: string
}

/**
 * The label on one question (ARE-120 rule 1): number of total, then its state,
 * then the flag, then the prompt. The surface speaks this as one group so a
 * screen reader user hears where they are before the answer control.
 */
export function questionGroupLabel(input: {
  index: number
  total: number
  prompt: string
  answered: boolean
  flagged: boolean
}): QuestionGroupLabel {
  return {
    role: 'group',
    keys: [
      'exam.a11y.question.position',
      input.answered ? 'exam.a11y.question.answered' : 'exam.a11y.question.unanswered',
      ...(input.flagged ? ['exam.a11y.question.flagged'] : []),
    ],
    params: { index: input.index, total: input.total },
    prompt: input.prompt,
  }
}

/**
 * A move between questions (ARE-120 rule 2) announces the new question and its
 * state, never the one being left. It is the group label without the prompt:
 * the reader has just asked to go somewhere and does not want the text read
 * again on arrival.
 */
export function navigationAnnouncement(input: {
  index: number
  total: number
  answered: boolean
  flagged: boolean
}): Announcement {
  const label = questionGroupLabel({ ...input, prompt: '' })
  return { keys: label.keys, params: label.params, politeness: 'polite', deduped: false }
}

/**
 * The three events worth interrupting for (ARE-120 rule 3). A time warning is
 * assertive; an autosave confirmation is polite and throttled to one a minute,
 * because a chatty confirmation is worse than none; a submission is assertive
 * and is not repeated.
 */
export function announceEvent(
  kind: 'time_warning' | 'autosave' | 'submitted',
  lastAutosaveAtMs: number | null,
  nowMs: number,
): Announcement {
  if (kind === 'time_warning') {
    return { keys: ['exam.a11y.time.warning'], params: {}, politeness: 'assertive', deduped: false }
  }
  if (kind === 'autosave') {
    const deduped =
      lastAutosaveAtMs !== null && nowMs - lastAutosaveAtMs < AUTOSAVE_ANNOUNCE_INTERVAL_MS
    return {
      keys: deduped ? [] : ['exam.a11y.autosave.saved'],
      params: {},
      politeness: 'polite',
      deduped,
    }
  }
  return {
    keys: ['exam.a11y.submit.submitted'],
    params: {},
    politeness: 'assertive',
    deduped: false,
  }
}

export interface MapStateSummary {
  key: 'exam.a11y.map.summary'
  params: { answered: number; unanswered: number; flagged: number }
  answered: number
  unanswered: number
  flagged: number
}

/**
 * The question map as a sentence (ARE-120 rule 4): answered, unanswered and
 * flagged are counted and spoken, so state never rests on colour alone. The
 * cells themselves come from `buildQuestionMap` in `./timing`.
 */
export function mapStateSummary(
  cells: readonly { answered: boolean; flagged: boolean }[],
): MapStateSummary {
  const answered = cells.filter((cell) => cell.answered).length
  const flagged = cells.filter((cell) => cell.flagged).length
  const unanswered = cells.length - answered
  return {
    key: 'exam.a11y.map.summary',
    params: { answered, unanswered, flagged },
    answered,
    unanswered,
    flagged,
  }
}

/* ------------------------------------------------------------------------- *
 * ARE-121: the whole exam on a keyboard.
 * ------------------------------------------------------------------------- */

export type ExamKeyAction = 'flag' | 'next' | 'previous' | 'open_map' | 'jump' | 'submit' | 'none'

/**
 * The documented keys (ARE-121 rule 2), and nothing that steals a typing key:
 * inside a text answer every one of them belongs to the learner.
 */
export function examKeyAction(
  key: string,
  context: 'question' | 'text_answer' | 'map',
): ExamKeyAction {
  if (context === 'text_answer') return 'none'
  if (key === 'f' || key === 'F') return 'flag'
  if (key === 'ArrowRight' || key === 'ArrowDown') return 'next'
  if (key === 'ArrowLeft' || key === 'ArrowUp') return 'previous'
  if (key === 'm' || key === 'M') return 'open_map'
  if (key === 'Enter' && context === 'map') return 'jump'
  return 'none'
}

/** Submit sits last in the tab order and its shortcut asks before it sends (ARE-121 rule 3). */
export function submitControl(shortcut: string): {
  tabOrder: 'last'
  shortcut: string
  needsConfirm: true
} {
  return { tabOrder: 'last', shortcut, needsConfirm: true }
}

/**
 * A trap is a cycle that never leaves the region (ARE-121 rule 4). A dialog or
 * sheet with no exit fails this, and the surface must not ship it.
 */
export function trapFree(region: { name: string; exits: number }): {
  trapFree: boolean
  reason: string
} {
  return region.exits > 0
    ? { trapFree: true, reason: 'exit_present' }
    : { trapFree: false, reason: `no_exit_in_${region.name}` }
}

/** The focus ring is visible always, and 3 pixels under increased contrast (ARE-121 rule 5). */
export function focusRing(increasedContrast: boolean): { widthPx: number; visible: true } {
  return { widthPx: increasedContrast ? 3 : 2, visible: true }
}

/** In an RTL exam the focus order follows the reading order, so it reverses (ARE-063). */
export function examFocusOrder(
  items: readonly string[],
  direction: 'rtl' | 'ltr',
): { order: string[]; reversed: boolean } {
  return direction === 'rtl'
    ? { order: [...items].reverse(), reversed: true }
    : { order: [...items], reversed: false }
}

/* ------------------------------------------------------------------------- *
 * ARE-124: the cognitive-load reductions the results and paging screens need.
 * `examResultsView` above is the third piece of the same rule.
 * ------------------------------------------------------------------------- */

/**
 * At zero the exam still submits (ARE-124 rule 1). A hidden clock is not a
 * stopped clock, so this reads the remaining time and nothing else.
 */
export function autoSubmitAt(remainingMs: number): {
  submit: boolean
  reason: 'time_expired' | 'time_remaining'
} {
  return remainingMs <= 0
    ? { submit: true, reason: 'time_expired' }
    : { submit: false, reason: 'time_remaining' }
}

/**
 * One question per screen keeps its place (ARE-124 rule 2): the last visited
 * question is where the reader comes back to, and `restored` says whether that
 * is somewhere other than where they asked to be.
 */
export function pagedPosition(
  current: number,
  visited: readonly number[],
): { current: number; restored: boolean } {
  const last = visited.length === 0 ? current : visited[visited.length - 1]!
  return { current: last, restored: last !== current }
}

/* ------------------------------------------------------------------------- *
 * ARE-126 rule 3: the self-check a learner runs on their own device before the
 * exam. Five things they can verify in a minute, each with a fix. The results
 * stay on the device: nothing here is sent anywhere.
 * ------------------------------------------------------------------------- */

export interface ExamSelfCheckItem {
  id: 'screen_reader' | 'keyboard' | 'zoom' | 'tts' | 'reduced_motion'
  /** Catalog key for what is being checked. */
  labelKey: string
  /** Catalog key for what to do when it fails. */
  fixKey: string
}

export const EXAM_SELF_CHECK_ITEMS: readonly ExamSelfCheckItem[] = [
  {
    id: 'screen_reader',
    labelKey: 'exam.a11y.selfcheck.screenReader',
    fixKey: 'exam.a11y.selfcheck.fix.screenReader',
  },
  {
    id: 'keyboard',
    labelKey: 'exam.a11y.selfcheck.keyboard',
    fixKey: 'exam.a11y.selfcheck.fix.keyboard',
  },
  { id: 'zoom', labelKey: 'exam.a11y.selfcheck.zoom', fixKey: 'exam.a11y.selfcheck.fix.zoom' },
  { id: 'tts', labelKey: 'exam.a11y.selfcheck.tts', fixKey: 'exam.a11y.selfcheck.fix.tts' },
  {
    id: 'reduced_motion',
    labelKey: 'exam.a11y.selfcheck.reducedMotion',
    fixKey: 'exam.a11y.selfcheck.fix.reducedMotion',
  },
]

export type ExamSelfCheckId = ExamSelfCheckItem['id']

export interface ExamSelfCheckRun {
  items: Array<{ id: ExamSelfCheckId; pass: boolean | null; fixKey: string | null }>
  /** The run never leaves the device. */
  storedOnDevice: true
}

/**
 * The self-check result (ARE-126 rule 3). A check the learner has not run is
 * `null`, not a pass; a failed check carries the key for its fix and nothing
 * else, so the page can say what to do without inventing advice.
 */
export function runExamSelfCheck(
  results: Partial<Record<ExamSelfCheckId, boolean>> = {},
): ExamSelfCheckRun {
  return {
    items: EXAM_SELF_CHECK_ITEMS.map((item) => {
      const pass = results[item.id] ?? null
      return { id: item.id, pass, fixKey: pass === false ? item.fixKey : null }
    }),
    storedOnDevice: true,
  }
}
