/**
 * A dormant workspace (DOR-001 to DOR-003, spec 15.40).
 *
 * The long quiet: a workspace nobody has touched for months, what the product says
 * before it acts, and what acting means.
 *
 * The rules this module holds:
 *
 * - Activity is any signed-in action by any member, and the signal is the most
 *   recent one, with the definition written next to the mark (rule 1).
 * - The threshold is one stated number of days, the same for every plan, because
 *   "how long before we call it dormant" should never be a pricing lever
 *   (rule 2).
 * - The mark shows with the last-activity date in plain words, never as a scare
 *   banner (rule 3).
 * - Any member's activity clears the mark at once (rule 4): dormancy is a
 *   description, not a penalty.
 * - A paid workspace can be dormant; the mark is about use, not money (rule 5).
 */

/** One threshold for every plan (rule 2). */
export const DORMANT_AFTER_DAYS = 120

export const ACTIVITY_KINDS = [
  'edit',
  'review',
  'submission-received',
  'member-automation-run',
  'sign-in',
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

const DAY_MS = 24 * 60 * 60 * 1000

export type DormancyState =
  | {
      dormant: false
      lastActivityOn: string
      daysQuiet: number
      mark: null
    }
  | {
      dormant: true
      lastActivityOn: string
      daysQuiet: number
      /** Rule 3: plain words, with the date and the definition. */
      mark: { line: string; definition: string }
      /** Rule 4: nothing is taken away by the mark. */
      restrictsAnything: false
    }

/** Compute the mark from the latest activity (rules 1, 3 and 4). */
export function dormancyState(input: {
  lastActivityOn: string | null
  today: string
  thresholdDays?: number
}): DormancyState {
  const threshold = input.thresholdDays ?? DORMANT_AFTER_DAYS
  if (input.lastActivityOn === null) {
    return { dormant: false, lastActivityOn: '', daysQuiet: 0, mark: null }
  }
  const daysQuiet = Math.floor(
    (new Date(`${input.today}T00:00:00.000Z`).getTime() -
      new Date(`${input.lastActivityOn}T00:00:00.000Z`).getTime()) /
      DAY_MS,
  )
  if (daysQuiet < threshold) {
    return { dormant: false, lastActivityOn: input.lastActivityOn, daysQuiet, mark: null }
  }
  return {
    dormant: true,
    lastActivityOn: input.lastActivityOn,
    daysQuiet,
    mark: {
      line: `No member has done anything here since ${input.lastActivityOn}.`,
      definition:
        'Activity is any signed-in action by any member: an edit, a review, a submission, or an automation they set up.',
    },
    restrictsAnything: false,
  }
}

/** Rule 1: the most recent activity wins. */
export function latestActivity(
  events: ReadonlyArray<{ kind: ActivityKind; on: string }>,
): string | null {
  let latest: string | null = null
  for (const event of events) {
    if (latest === null || event.on > latest) latest = event.on
  }
  return latest
}

/** Rule 5: the mark never mixes with money. */
export function dormancyAndPlan(): {
  paidWorkspacesCanBeDormant: true
  changesPlanState: false
  shownInBillingUi: false
  shortensRetention: false
} {
  return {
    paidWorkspacesCanBeDormant: true,
    changesPlanState: false,
    shownInBillingUi: false,
    shortensRetention: false,
  }
}
