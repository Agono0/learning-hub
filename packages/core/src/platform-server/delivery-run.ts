/**
 * One weekly-digest run, planned end to end (spec PLAT-1772 and PLAT-1774).
 *
 * `apps/server/src/digest.ts` is the implementation of record, and it is a
 * one-shot process: it reads a week out of the database, POSTs a summary to
 * every URL in `LEARNING_HUB_WEBHOOKS`, and pushes when VAPID keys exist. Each
 * of those decisions already has a rule module next to this one (`digest.ts`,
 * `delivery-plan.ts`, `retry.ts`, `push.ts`). What none of them answers is the
 * question a screen has to answer before the job runs: given this week's
 * numbers and this configuration, what exactly will happen, to whom, in what
 * order, and what will a failure look like.
 *
 * This composes those rules into that answer. It stays pure: the week's numbers
 * and the parsed targets are inputs, so a test can pin the plan without a
 * database or a socket, and the screen that shows it is reading the same
 * function the run uses rather than a second opinion about it.
 */

import {
  buildDigestSummary,
  digestPushBody,
  digestPushLogLine,
  digestWindow,
  planDigest,
  NO_TARGETS_LINE,
  type DigestPlan,
  type DigestSummary,
  type DigestWindow,
  type WeeklyNumbers,
} from './digest'
import { planDelivery, type SkipReason } from './delivery-plan'
import { buildPushPayload, isPushConfigured, vapidSubject } from './push'
import { DEFAULT_RETRY_POLICY, retrySchedule, totalWaitMs, type RetryPolicy } from './retry'

/** One `event=url` entry from `LEARNING_HUB_WEBHOOKS`, already split. */
export interface WebhookTarget {
  event: string
  url: string
}

/** The event type the weekly digest carries. */
export const DIGEST_EVENT_TYPE = 'weekly-digest'

/** Title the digest push carries, word for word from the implementation. */
export const DIGEST_PUSH_TITLE = 'Learning HUB — weekly digest'

/** Where the push sends the reader. */
export const DIGEST_PUSH_URL = '/weekly'

/** Tag the push service collapses repeats under. */
export const DIGEST_PUSH_TAG = 'lh-digest'

/**
 * A stable id for a webhook target that is not its URL.
 *
 * A webhook URL is a capability: anyone holding it can post into the
 * subscriber's endpoint. A screen that lists targets, and any log line about a
 * delivery, therefore cannot carry the URL, so the id is a hash of it: two
 * entries pointing at the same endpoint collide on purpose, and nothing can be
 * reversed out of it.
 */
export function subscriberId(url: string): string {
  let hash = 5381
  for (let i = 0; i < url.length; i++) hash = ((hash << 5) + hash + url.charCodeAt(i)) >>> 0
  return `sub-${hash.toString(16).padStart(8, '0')}`
}

export interface DigestRunInput {
  /** When the run is being planned. */
  now: Date
  /** The week's numbers, as the job would read them. */
  week: WeeklyNumbers
  /** Parsed `LEARNING_HUB_WEBHOOKS` entries. */
  targets: readonly WebhookTarget[]
  /** The environment, for the VAPID pair and its subject. */
  env: Record<string, string | undefined>
  policy?: RetryPolicy
}

export interface DigestRunPlan {
  /** The rolling seven days the digest covers. */
  window: DigestWindow
  /** The object the webhook POST body carries. */
  summary: DigestSummary
  /** The push body, rounded the one way the implementation rounds it. */
  pushBody: string
  /** Whether the run posts, pushes, or only logs. */
  plan: DigestPlan
  push: { configured: boolean; subject: string; payload: Record<string, string> }
  /** Every configured target, named by id rather than by URL. */
  subscribers: Array<{ id: string; eventType: string; critical: boolean }>
  /** Which of them this event reaches, and why the rest do not. */
  delivery: {
    targets: string[]
    skipped: Array<{ id: string; reason: SkipReason }>
    fatalOnFailure: boolean
  }
  /** What a failure costs: attempts, delays and the ceiling on waiting. */
  retry: { maxAttempts: number; schedule: number[]; totalWaitMs: number }
  /** The two log lines the run writes, so a screen can show them verbatim. */
  lines: { push: string; noTargets: string }
}

/**
 * Plan a digest run.
 *
 * The order is the implementation's: build the window and the summary, decide
 * the routes, then the push. A run with no route at all is not an error - the
 * job is scheduled externally, so an unset variable must not page anyone - and
 * the plan says `silent` so the screen can say the same thing.
 */
export function planDigestRun(input: DigestRunInput): DigestRunPlan {
  const policy = input.policy ?? DEFAULT_RETRY_POLICY
  const window = digestWindow(input.now)
  const summary = buildDigestSummary(input.now, input.week)
  const pushBody = digestPushBody(input.week)

  const subscribers = input.targets.map((target) => ({
    id: subscriberId(target.url),
    eventType: target.event,
    critical: false,
    accepts: undefined,
    url: target.url,
  }))

  const event = {
    type: DIGEST_EVENT_TYPE,
    payload: {
      generatedAt: summary.generatedAt,
      reviews: input.week.reviews,
      xp: input.week.xp,
      focusMinutes: input.week.focusMinutes,
    },
  }
  const delivery = planDelivery(subscribers, event)

  return {
    window,
    summary,
    pushBody,
    plan: planDigest({
      webhookTargets: input.targets.length,
      pushConfigured: isPushConfigured(input.env),
    }),
    push: {
      configured: isPushConfigured(input.env),
      subject: vapidSubject(input.env),
      payload: buildPushPayload({
        title: DIGEST_PUSH_TITLE,
        body: pushBody,
        url: DIGEST_PUSH_URL,
        tag: DIGEST_PUSH_TAG,
      }),
    },
    subscribers: subscribers.map(({ id, eventType, critical }) => ({ id, eventType, critical })),
    delivery: {
      targets: delivery.targets.map((target) => target.id),
      skipped: delivery.skipped,
      fatalOnFailure: delivery.fatalOnFailure,
    },
    retry: {
      maxAttempts: policy.maxAttempts,
      schedule: retrySchedule(policy),
      totalWaitMs: totalWaitMs(policy),
    },
    lines: {
      push: digestPushLogLine(0),
      noTargets: NO_TARGETS_LINE,
    },
  }
}

/**
 * The log line a finished run writes about its push leg.
 *
 * Kept as a function rather than a template in the caller so the device count
 * is formatted in one place, which is what `digestPushLogLine` already does.
 */
export function pushLogLine(devices: number): string {
  return digestPushLogLine(devices)
}
