/**
 * The weekly digest, run from the app (unit C6, spec PLAT-1772 and PLAT-1774).
 *
 * `apps/server/src/digest.ts` is the implementation of record: a one-shot process, scheduled with cron
 * or Task Scheduler, that reads a week's numbers out of the local database, POSTs a summary to every
 * URL in `LEARNING_HUB_WEBHOOKS`, and pushes when VAPID keys exist. Nothing in the app could see any
 * of that, so `/inbox/digest` could not answer the two questions a person actually has - what will
 * this week's digest say, and did last week's go out - and `/diagnostics` could not show a failed
 * delivery at all.
 *
 * This is the app's side of it. The decisions are the rule modules in `@learning-hub/core`
 * (`planDigestRun` composes them); what is here is the I/O the rules are not allowed to do: the
 * database reads for the week, the POST attempts, the notification decision, and the ledger.
 */
import { getPinnedSender } from '@/server/pinned-sender'
import { sql } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import {
  countNotificationsOnDay,
  getNotificationPrefs,
  listNotificationLog,
  logNotification,
} from '@learning-hub/db/repos/notification-center'
import { listPushSubscriptions } from '@learning-hub/db/repos/reminders'
import {
  DIGEST_EVENT_TYPE,
  planDigestRun,
  subscriberId,
  type DigestRunPlan,
  type WebhookTarget,
} from '@learning-hub/core/platform-server/delivery-run'
import { DIGEST_WINDOW_MS } from '@learning-hub/core/platform-server'
import type { WeeklyNumbers } from '@learning-hub/core/platform-server/digest'
import { DEFAULT_RETRY_POLICY, afterAttempt } from '@learning-hub/core/platform-server/retry'
import {
  DELIVERY_TIMEOUT_MS,
  describeFailure,
  isRedirectStatus,
  redirectHost,
} from '@learning-hub/core/platform-server/delivery'
import { endpointLogPrefix, summarizePush } from '@learning-hub/core/platform-server/push'
import { evaluateDelivery } from '@learning-hub/core/notification-center'
import { appendRecords, readLedger, dueRetries, type DeliveryRecord } from './ledger'

/** The channel the weekly digest is filed under: it is the weekly review, arriving on time. */
export const DIGEST_CHANNEL = 'review_due' as const

/**
 * The week's numbers, read the way the job reads them.
 *
 * Each read is guarded on its own: a build whose database predates one of these tables still shows a
 * digest with the numbers it does have, and names the read that failed rather than reporting a zero
 * that looks like a real week of nothing.
 */
export function weeklyNumbers(now: Date = new Date()): {
  week: WeeklyNumbers
  failed: string[]
} {
  const db = getDb()
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const failed: string[] = []

  const count = (name: string, statement: ReturnType<typeof sql>, fallback: number): number => {
    try {
      const rows = db.all<{ c: number | null }>(statement)
      const value = rows[0]?.c
      return typeof value === 'number' ? value : fallback
    } catch {
      failed.push(name)
      return fallback
    }
  }

  const reviews = count(
    'reviews',
    sql`SELECT count(*) AS c FROM revlog WHERE reviewed_at >= ${since}`,
    0,
  )
  const xp = count(
    'xp',
    sql`SELECT coalesce(sum(amount), 0) AS c FROM xp_events WHERE created_at >= ${since}`,
    0,
  )
  const focusMinutes = count(
    'focus',
    sql`SELECT coalesce(sum(coalesce(actual_minutes, planned_minutes)), 0) AS c FROM focus_sessions WHERE coalesce(ended_at, started_at) >= ${since}`,
    0,
  )
  const trees = count(
    'trees',
    sql`SELECT count(*) AS c FROM forest_plots WHERE created_at >= ${since}`,
    0,
  )

  let trueRetention: number | null = null
  try {
    const rows = db.all<{ r: number | null }>(sql`SELECT retention_pct AS r FROM v_true_retention`)
    trueRetention = rows[0]?.r ?? null
  } catch {
    failed.push('retention')
  }

  return { week: { reviews, xp, focusMinutes, trees, trueRetention }, failed }
}

/**
 * Parse `LEARNING_HUB_WEBHOOKS`: comma-separated `event=url` entries.
 *
 * A malformed entry is dropped, and the drop is counted rather than echoed: the entry may hold a
 * secret, so the message says how many were ignored and never which.
 */
export function parseTargets(spec: string | undefined): {
  targets: WebhookTarget[]
  ignored: number
} {
  if (!spec || !spec.trim()) return { targets: [], ignored: 0 }
  const targets: WebhookTarget[] = []
  let ignored = 0
  for (const part of spec.split(',')) {
    const entry = part.trim()
    if (!entry) continue
    const eq = entry.indexOf('=')
    if (eq <= 0 || eq === entry.length - 1) {
      ignored++
      continue
    }
    const event = entry.slice(0, eq).trim()
    const url = entry.slice(eq + 1).trim()
    if (!/^https?:\/\//i.test(url) || !/^[\w.:*-]{1,64}$/.test(event)) {
      ignored++
      continue
    }
    targets.push({ event, url })
  }
  return { targets, ignored }
}

/** The plan the screens show, with the configuration it was derived from. */
export interface DigestStatus {
  generatedAt: string
  /** The window the digest covers, from the barrel that publishes the surface as a whole. */
  windowMs: number
  plan: DigestRunPlan
  targets: { configured: number; ignored: number }
  devices: { total: number; endpoints: string[] }
  failedReads: string[]
  ledger: {
    records: number
    lastRunAt: string | null
    delivered: number
    givenUp: number
    /** Attempts the policy told to try again: the records the other three counts leave over. */
    awaitingRetry: number
    dueRetries: number
  }
}

/** Everything `/inbox/digest` and `/diagnostics` need to describe the digest. */
export async function digestStatus(env: Record<string, string | undefined>): Promise<DigestStatus> {
  const now = new Date()
  const { week, failed } = weeklyNumbers(now)
  const { targets, ignored } = parseTargets(env['LEARNING_HUB_WEBHOOKS'])
  const plan = planDigestRun({ now, week, targets, env })

  let devices: { total: number; endpoints: string[] } = { total: 0, endpoints: [] }
  try {
    const subscriptions = listPushSubscriptions()
    devices = {
      total: subscriptions.length,
      endpoints: subscriptions.map((subscription) => endpointLogPrefix(subscription.endpoint)),
    }
  } catch {
    devices = { total: 0, endpoints: [] }
  }

  const records = await readLedger()
  const lastRunAt = records.length > 0 ? records[records.length - 1]!.at : null

  return {
    generatedAt: now.toISOString(),
    windowMs: DIGEST_WINDOW_MS,
    plan,
    targets: { configured: targets.length, ignored },
    devices,
    failedReads: failed,
    ledger: {
      records: records.length,
      lastRunAt,
      delivered: records.filter((record) => record.outcome === 'delivered').length,
      givenUp: records.filter((record) => record.outcome === 'give-up').length,
      awaitingRetry: records.filter((record) => record.outcome === 'retry').length,
      dueRetries: dueRetries(records, now.getTime()).length,
    },
  }
}

export interface DigestRunResult {
  runId: string
  at: string
  attempted: number
  delivered: number
  scheduled: number
  givenUp: number
  push: { decision: string; devices: number; sent: number; pruned: number }
  records: DeliveryRecord[]
}

/** One POST attempt, with the delivery timeout the implementation uses. */
export async function attemptDelivery(
  url: string,
): Promise<{ status?: number; error?: unknown; redirectHost?: string }> {
  // The subscriber URL is stored, so the send goes through the address-pinned transport and is
  // refused with none registered rather than sent with the global fetch (#2752).
  const pinned = getPinnedSender()
  if (!pinned) return { error: 'blocked' }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS)
  try {
    const response = await pinned(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'weekly-digest' }),
      signal: controller.signal,
      redirect: 'manual',
    })
    if (isRedirectStatus(response.status)) {
      return {
        status: response.status,
        redirectHost: redirectHost(response.headers.get('location'), url),
      }
    }
    return { status: response.status }
  } catch (error) {
    // A refused address reads as blocked, so the delivery record does not blame the subscriber.
    return {
      error: error instanceof Error && error.name === 'AddressRefusedError' ? 'blocked' : error,
    }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Run the digest now: one attempt per subscriber the event reaches, plus a retry pass for anything
 * the ledger says is due. Retries are scheduled, not slept on - a request that waited fifteen seconds
 * of backoff would be a timeout, and the policy's delays are meant to be observed, not spent inside
 * somebody's HTTP call.
 */
export async function runDigest(
  env: Record<string, string | undefined>,
  options: { now?: Date; retryOnly?: boolean; path?: string } = {},
): Promise<DigestRunResult> {
  const now = options.now ?? new Date()
  const { week } = weeklyNumbers(now)
  const { targets } = parseTargets(env['LEARNING_HUB_WEBHOOKS'])
  const plan = planDigestRun({ now, week, targets, env })
  const runId = `digest-${now.getTime().toString(36)}`

  const urlById = new Map(targets.map((target) => [subscriberId(target.url), target.url]))
  const existing = await readLedger(options.path)
  const records: DeliveryRecord[] = []

  const work: Array<{ target: string; attempt: number }> = []
  if (options.retryOnly) {
    for (const record of dueRetries(existing, now.getTime())) {
      if (urlById.has(record.target))
        work.push({ target: record.target, attempt: record.attempt + 1 })
    }
  } else {
    for (const target of plan.delivery.targets) work.push({ target, attempt: 1 })
  }

  for (const item of work) {
    const url = urlById.get(item.target)!
    const result = await attemptDelivery(url)
    const outcome = afterAttempt(result.status, item.attempt, DEFAULT_RETRY_POLICY)
    const record: DeliveryRecord = {
      id: `${runId}:${item.target}:${item.attempt}`,
      at: now.toISOString(),
      runId,
      target: item.target,
      attempt: item.attempt,
      outcome: outcome.kind,
      ...(result.status !== undefined ? { status: result.status } : {}),
      ...(outcome.kind === 'retry' ? { nextAttemptAt: now.getTime() + outcome.delayMs } : {}),
      ...(outcome.kind === 'give-up' ? { reason: outcome.reason } : {}),
      ...(result.error !== undefined ? { message: describeFailure(result.error, url) } : {}),
      ...(result.redirectHost ? { redirectHost: result.redirectHost } : {}),
    }
    records.push(record)
  }

  // The push leg: the app decides, with the user's own policy, whether this may surface at all. The
  // OS delivery itself belongs to the client and to the headless job, so what is recorded here is
  // the decision, which is what `/notifications` shows.
  const prefs = getNotificationPrefs()
  const dayStart = `${now.toISOString().slice(0, 10)}T00:00:00.000Z`
  const dayEnd = `${now.toISOString().slice(0, 10)}T23:59:59.999Z`
  const deliveredToday = countNotificationsOnDay(dayStart, dayEnd, 'deliver')
  const decision = evaluateDelivery(DIGEST_CHANNEL, prefs, { now, deliveredToday })
  const devices = listPushSubscriptionsSafely()
  if (!options.retryOnly && plan.push.configured) {
    logNotification({
      channel: DIGEST_CHANNEL,
      title: 'Learning HUB — weekly digest',
      body: plan.pushBody,
      actionUrl: '/weekly',
      decision,
      createdAt: now.toISOString(),
    })
  }
  // A device is only pruned when the push service answers 404 or 410 for its endpoint, and nothing
  // is sent from here, so this run prunes nothing. Reported rather than implied.
  const pruned = 0
  const pushSummary = summarizePush(decision === 'deliver' ? ['sent'] : [])

  await appendRecords(records, options.path)

  return {
    runId,
    at: now.toISOString(),
    attempted: records.length,
    delivered: records.filter((record) => record.outcome === 'delivered').length,
    scheduled: records.filter((record) => record.outcome === 'retry').length,
    givenUp: records.filter((record) => record.outcome === 'give-up').length,
    push: { decision, devices: devices.length, sent: pushSummary.sent, pruned },
    records,
  }
}

/** Stored push subscriptions, or none when the table is not there yet. */
function listPushSubscriptionsSafely(): Array<{ endpoint: string }> {
  try {
    return listPushSubscriptions()
  } catch {
    return []
  }
}

/** The digest entries already in the notification log, newest first. */
export function recentDigestNotifications(limit = 10) {
  try {
    return listNotificationLog(limit, undefined, [DIGEST_CHANNEL])
  } catch {
    return []
  }
}

/** True when this event type is the one the digest carries, for a caller building a filter. */
export function isDigestEvent(type: string): boolean {
  return type === DIGEST_EVENT_TYPE
}
