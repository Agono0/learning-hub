/**
 * One digest run, end to end (spec 09 COL-039): read the period's events, drop what an earlier
 * digest carried, group them with the core rules, record the run and mark the events delivered.
 * The route and the scheduler both call this, so they cannot drift apart.
 */
import {
  buildDigest,
  nextDigestAt,
  shiftForQuietHours,
  type DigestFrequency,
  type DigestView,
} from '@learning-hub/core/notification-center/digest'
import { getDb, type LearningHubDB } from '../client'
import { deliveredDigestKeys, markDigestDelivered } from './digest-deliveries'
import { listDigestEvents } from './digest-feed'
import { digestPeriodStart, recordDigestRun, type DigestRun } from './digest-runs'
import { getDigestSettings, type DigestSettings } from './digest-settings'
import { listStoredPages } from './pages'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export type DigestRunResult =
  | { sent: false; reason: 'digest.off' | 'digest.empty'; settings: DigestSettings }
  | {
      sent: true
      run: DigestRun
      digest: DigestView
      settings: DigestSettings
      deliveredAt: number
      nextAt: number
    }

/** Minutes from midnight at one instant, in the server's local time. */
export function minutesOfDay(at: number): number {
  const date = new Date(at)
  return date.getHours() * 60 + date.getMinutes()
}

/** The end of the quiet window when `at` falls inside it, or null when it is not quiet. */
export function quietUntil(at: number, settings: DigestSettings): number | null {
  const { quietStart, quietEnd } = settings
  if (quietStart === null || quietEnd === null) return null
  const minutes = minutesOfDay(at)
  const inside =
    quietStart <= quietEnd
      ? minutes >= quietStart && minutes < quietEnd
      : minutes >= quietStart || minutes < quietEnd
  if (!inside) return null
  const date = new Date(at)
  const end = new Date(date)
  end.setHours(Math.floor(quietEnd / 60), quietEnd % 60, 0, 0)
  if (end.getTime() <= at) end.setDate(end.getDate() + 1)
  return end.getTime()
}

/** Run one person's digest for the period that starts where their last run ended. */
export function runDigestFor(
  input: { userId: string; workspaceId: string; now?: number; since?: number; until?: number },
  opts: { db?: LearningHubDB } = {},
): DigestRunResult {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const settings = getDigestSettings(input.userId, { db })
  if (!settings.frequency) return { sent: false, reason: 'digest.off', settings }
  const until = input.until ?? now
  const span = settings.frequency === 'hourly' ? HOUR : DAY
  const since = input.since ?? digestPeriodStart(input.userId, until - span, { db })
  const pageIds = listStoredPages(input.workspaceId, true, db).map((page) => page.id)
  const events = listDigestEvents(
    { userId: input.userId, visiblePageIds: pageIds, since, until },
    { db },
  )
  const already = deliveredDigestKeys(
    input.userId,
    events.map((event) => event.id),
    { db },
  )
  const digest = buildDigest({
    events: events.filter((event) => !already.has(event.id)),
    visiblePageIds: new Set(pageIds),
    periodStart: since,
    periodEnd: until,
  })
  if (!digest) return { sent: false, reason: 'digest.empty', settings }
  const runId = `digest-${input.userId}-${until}`
  const run = recordDigestRun(
    {
      id: runId,
      userId: input.userId,
      periodStart: since,
      periodEnd: until,
      eventCount: digest.deliveredIds.length,
    },
    { db, now },
  )
  if (!run) return { sent: false, reason: 'digest.empty', settings }
  markDigestDelivered({ userId: input.userId, runId, keys: digest.deliveredIds }, { db, now })
  const deliveredAt = shiftForQuietHours({ at: now, quietUntil: quietUntil(now, settings) })
  const nextAt = nextDigestAt({
    frequency: settings.frequency as DigestFrequency,
    localHour: settings.localHour,
    now,
    lastRunAt: run.periodEnd,
  })
  return { sent: true, run, digest, settings, deliveredAt, nextAt }
}
