/**
 * The weekly digest, as rules rather than as a job (spec PLAT-1772).
 *
 * The implementation of record is `apps/server/src/digest.ts`: a one-shot
 * process, scheduled externally with cron or Task Scheduler, that reads a
 * week's numbers out of the local database, POSTs a summary to every URL in
 * `LEARNING_HUB_WEBHOOKS`, and adds a web-push leg when VAPID keys exist.
 *
 * The database reads and the HTTP posts stay in the server. What is here is the
 * part that decides: the window a digest covers, the summary's shape, the push
 * body's wording, and what a run does when it has no delivery route at all.
 */

/** The digest covers a rolling seven days. */
export const DIGEST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

export interface DigestWindow {
  /** ISO timestamp the window opens at. */
  since: string
  /** ISO timestamp the run happened at. */
  until: string
}

/** The rolling window a digest built at `now` covers. */
export function digestWindow(now: Date): DigestWindow {
  return {
    since: new Date(now.getTime() - DIGEST_WINDOW_MS).toISOString(),
    until: now.toISOString(),
  }
}

export interface WeeklyNumbers {
  reviews: number
  xp: number
  focusMinutes: number
  trees: number
  /** Null when the retention view has no row yet; the implementation keeps it null. */
  trueRetention: number | null
}

export interface DigestSummary {
  kind: 'weekly-digest'
  generatedAt: string
  week: WeeklyNumbers
}

/** The summary object the webhook POST body carries. */
export function buildDigestSummary(now: Date, week: WeeklyNumbers): DigestSummary {
  return { kind: 'weekly-digest', generatedAt: now.toISOString(), week }
}

/**
 * The push body, word for word from the implementation: focus minutes are
 * rounded here and only here, and the call to action points at the weekly
 * review.
 */
export function digestPushBody(week: WeeklyNumbers): string {
  return (
    `${week.reviews} reviews · ${week.xp} XP · ${Math.round(week.focusMinutes)} focus minutes this week. ` +
    'Open Weekly Review for the full picture.'
  )
}

/** The push leg's log line, with the device count the send returned. */
export function digestPushLogLine(sent: number): string {
  return `[digest] push sent to ${sent} device(s)`
}

/** The line a run logs when no webhook target is configured. */
export const NO_TARGETS_LINE = '[digest] no LEARNING_HUB_WEBHOOKS targets configured — nothing sent'

/**
 * The line a run logs when it has no webhook target but will still push. `NO_TARGETS_LINE` says
 * "nothing sent", which is a false record of a run that then pushes, so the push-only run gets its
 * own line.
 */
export const NO_WEBHOOK_TARGETS_PUSH_LINE =
  '[digest] no LEARNING_HUB_WEBHOOKS targets configured — web push only'

export interface DigestPlanInput {
  /** Number of configured webhook targets, already parsed. */
  webhookTargets: number
  /** True when both VAPID keys are present. */
  pushConfigured: boolean
}

export interface DigestPlan {
  /** How many webhook deliveries the run will attempt. */
  webhookDeliveries: number
  /** Whether the web-push leg runs. */
  push: boolean
  /** True when the run has no delivery route and will only log. */
  silent: boolean
}

/**
 * What a digest run will do, given its routes.
 *
 * A digest with no targets is a no-op rather than an error: the job is
 * scheduled externally, so an unset env var must not page anyone. The
 * implementation says so with NO_TARGETS_LINE and carries on.
 */
export function planDigest(input: DigestPlanInput): DigestPlan {
  return {
    webhookDeliveries: input.webhookTargets,
    push: input.pushConfigured,
    silent: input.webhookTargets === 0 && !input.pushConfigured,
  }
}

/**
 * The notice lines a run logs before it delivers anything, given its plan.
 *
 * One rule, because a run must never describe itself as sending nothing while it sends: a plan with
 * no route at all says nothing was sent, a push-only plan says push only, and a plan with webhook
 * targets says neither.
 */
export function digestNoticeLines(plan: DigestPlan): string[] {
  if (plan.silent) return [NO_TARGETS_LINE]
  if (plan.webhookDeliveries === 0) return [NO_WEBHOOK_TARGETS_PUSH_LINE]
  return []
}
