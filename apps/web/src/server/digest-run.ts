/**
 * The collaboration digest, run for one reader (spec 09 COL-039). Reads the reader's
 * unread comment threads, asks the engine for the digest of the period since the last
 * one, and records the run so nothing goes out twice. Delivery is the caller's: the
 * client scheduler shows the notice, the Notification Center shows the preview.
 */
import {
  buildDigest,
  digestDue,
  digestNotice,
  inboxToDigestEvents,
  type DigestView,
} from '@learning-hub/core/notification-center/digest'
import { dndRemainingMs } from '@learning-hub/core/notification-center'
import { isQuietHours } from '@learning-hub/core/reminders'
import {
  digestPeriodStart,
  getNotificationPrefs,
  latestDigestRun,
  listAllInboxEntries,
  recordDigestRun,
} from '@learning-hub/db'

/** A digest never reaches back further than this, so a long absence is not a wall of items. */
const LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000

export interface DigestStatus {
  frequency: 'off' | 'hourly' | 'daily'
  hour: number
  lastRunAt: number | null
  nextAt: number | null
  /** True while quiet hours, Do-Not-Disturb or the master switch hold a due digest back. */
  held: boolean
  /** What the next digest would carry, or null when nothing is waiting. */
  preview: { sections: DigestView['sections']; lines: string[] } | null
}

function toView(workspaceId: string, viewerId: string, now: number): DigestView | null {
  const entries = listAllInboxEntries(workspaceId, viewerId)
  const events = inboxToDigestEvents(
    entries.map((entry) => ({
      threadId: entry.facts.threadId,
      pageId: entry.facts.pageId,
      pageTitle: entry.pageTitle,
      commentCount: entry.commentCount,
      resolved: entry.facts.resolvedAt !== null,
      unread: entry.unread,
      lastActivityAt: entry.facts.lastActivityAt,
      memberships: entry.memberships,
      preview: entry.preview,
    })),
  )
  return buildDigest({
    events,
    // The inbox only lists pages the reader can still open (deleted pages are dropped).
    visiblePageIds: new Set(entries.map((entry) => entry.facts.pageId)),
    periodStart: digestPeriodStart(viewerId, now - LOOKBACK_MS),
    periodEnd: now + 1,
  })
}

function isHeld(now: number): boolean {
  const prefs = getNotificationPrefs()
  if (!prefs.masterEnabled) return true
  if (dndRemainingMs(prefs, new Date(now)) > 0) return true
  if (!prefs.quietHours.enabled) return false
  const at = new Date(now)
  const hhmm = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
  return isQuietHours(hhmm, prefs.quietHours.start, prefs.quietHours.end)
}

export function digestStatus(
  workspaceId: string,
  viewerId: string,
  now = Date.now(),
): DigestStatus {
  const { digest } = getNotificationPrefs()
  const last = latestDigestRun(viewerId)
  const held = isHeld(now)
  const { nextAt } = digestDue({ prefs: digest, now, lastRunAt: last?.sentAt ?? null, held })
  const view = digest.frequency === 'off' ? null : toView(workspaceId, viewerId, now)
  return {
    frequency: digest.frequency,
    hour: digest.hour,
    lastRunAt: last?.sentAt ?? null,
    nextAt,
    held,
    preview: view ? { sections: view.sections, lines: view.lines } : null,
  }
}

/**
 * Send the digest. `force` is the "send now" button: it skips the schedule but not the
 * holds. Returns the notice to show, or null when nothing was due or nothing was waiting.
 */
export function runDigest(
  workspaceId: string,
  viewerId: string,
  opts: { force: boolean; now?: number },
): { notice: { title: string; body: string }; eventCount: number } | null {
  const now = opts.now ?? Date.now()
  const { digest } = getNotificationPrefs()
  if (digest.frequency === 'off') return null
  const held = isHeld(now)
  if (held) return null
  const last = latestDigestRun(viewerId)
  if (!opts.force && !digestDue({ prefs: digest, now, lastRunAt: last?.sentAt ?? null, held }).due)
    return null
  const view = toView(workspaceId, viewerId, now)
  if (!view) return null
  const run = recordDigestRun(
    {
      id: `digest-${viewerId}-${now}`,
      userId: viewerId,
      periodStart: view.periodStart,
      periodEnd: view.periodEnd,
      eventCount: view.deliveredIds.length,
    },
    { now },
  )
  if (!run) return null
  return { notice: digestNotice(view), eventCount: run.eventCount }
}
