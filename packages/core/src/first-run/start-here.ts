/**
 * First run after the wizard: what the account has actually done, and the one next thing.
 *
 * The onboarding wizard (`apps/web/src/components/OnboardingWizard.tsx`) ends at set-up: theme,
 * profile, starters, import. After it, a new learner lands on Today with a zero on every tile and
 * dozens of surfaces in the sidebar, and nothing says which of them comes first. This module is
 * the rule layer for a short welcome list that reads real account state: a step is done when the
 * data says it is done, never because someone clicked through a tour, and the list stops showing
 * itself when the account is no longer new.
 *
 * Pure by construction: the caller reads the counts and passes them in. Nothing here touches a
 * clock, storage or the network, so every rule below is testable without a database.
 */

/** The five first-week steps, in the order a person actually does them. */
export type FirstRunStepId = 'deck' | 'cards' | 'review' | 'session' | 'course'

/** What the account holds right now. Every field is a current count, never a stored flag. */
export interface FirstRunFacts {
  /** Decks in the account (a starter deck or an import both count). */
  decks: number
  /** Cards across every deck. */
  cards: number
  /** Graded reviews ever, undone ones excluded (ADR 0004: revlog minus revlog_undos). */
  reviews: number
  /** Focus sessions that were finished, not abandoned. */
  focusSessions: number
  /** Courses the learner is following. */
  courses: number
}

export interface FirstRunStep {
  id: FirstRunStepId
  /** Where the step is actually done. Every one is a page that exists on main today. */
  href: string
  /** The count the step needs (1 for a single event, 10 for a usable card pile). */
  target: number
  /** What the account holds for this step now, clamped to the target for display. */
  have: number
  done: boolean
}

/** Why the list is not shown. `null` while it is shown. */
export type FirstRunHiddenReason = 'dismissed' | 'complete' | 'veteran' | 'unknown'

export interface FirstRunPlan {
  show: boolean
  reason: FirstRunHiddenReason | null
  steps: FirstRunStep[]
  /** The first step that is not done, or null when there is nothing left to do. */
  next: FirstRunStep | null
  done: number
  total: number
}

/**
 * Ten cards is the point where the review loop has something to space: fewer and the first
 * session is over before the schedule means anything.
 */
export const CARDS_TO_START = 10

/**
 * Past this many reviews the learner knows the loop, so the list stops nagging: a veteran who
 * never opened a course should not be told to finish a course by a first-week list.
 */
export const VETERAN_REVIEWS = 40

/** The fixed order and targets. Hrefs are real routes, checked against `apps/web/app/`. */
export const FIRST_RUN_STEPS: readonly { id: FirstRunStepId; href: string; target: number }[] = [
  { id: 'deck', href: '/decks', target: 1 },
  { id: 'cards', href: '/decks', target: CARDS_TO_START },
  { id: 'review', href: '/review', target: 1 },
  { id: 'session', href: '/focus', target: 1 },
  { id: 'course', href: '/courses', target: 1 },
]

/** A count that is a real, finite, non-negative integer — or null when it is not. */
function count(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(0, Math.floor(value))
}

/**
 * The steps for these facts, or null when any fact is unusable.
 *
 * A missing or non-numeric count means the read failed, and a failed read must never be shown as
 * a zero: "0 of 10 cards" on a full account is a lie the person cannot tell from the truth.
 */
export function firstRunSteps(facts: FirstRunFacts | null | undefined): FirstRunStep[] | null {
  if (!facts) return null
  const decks = count(facts.decks)
  const cards = count(facts.cards)
  const reviews = count(facts.reviews)
  const focusSessions = count(facts.focusSessions)
  const courses = count(facts.courses)
  if (decks === null || cards === null || reviews === null) return null
  if (focusSessions === null || courses === null) return null

  const have: Record<FirstRunStepId, number> = {
    deck: decks,
    cards,
    review: reviews,
    session: focusSessions,
    course: courses,
  }

  return FIRST_RUN_STEPS.map((step) => ({
    id: step.id,
    href: step.href,
    target: step.target,
    have: Math.min(have[step.id], step.target),
    done: have[step.id] >= step.target,
  }))
}

/**
 * The plan the Today page renders: whether to show the list at all, which step is next, and how
 * far along the account is.
 *
 * Order of the hide rules matters and is tested: a failed read hides first (there is nothing
 * honest to show), then an explicit dismissal (the person's own choice wins over our opinion),
 * then a finished list, then the veteran rule.
 */
export function startHerePlan(
  facts: FirstRunFacts | null | undefined,
  options: { dismissed?: boolean } = {},
): FirstRunPlan {
  const steps = firstRunSteps(facts)
  if (!steps) {
    return { show: false, reason: 'unknown', steps: [], next: null, done: 0, total: 0 }
  }

  const done = steps.filter((s) => s.done).length
  const total = steps.length
  const next = steps.find((s) => !s.done) ?? null
  const base = { steps, next, done, total }

  if (options.dismissed) return { ...base, show: false, reason: 'dismissed' }
  if (!next) return { ...base, show: false, reason: 'complete' }
  // `firstRunSteps` already proved every count is usable, so this one is too.
  const reviews = count(facts?.reviews ?? null) ?? 0
  if (reviews >= VETERAN_REVIEWS) return { ...base, show: false, reason: 'veteran' }

  return { ...base, show: true, reason: null }
}
